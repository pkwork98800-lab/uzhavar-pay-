#!/usr/bin/env python3
"""Fetch locally hosted, openly licensed product photographs from Openverse.
The manifest records attribution/license data; review the generated contact sheet before release.
"""
import json, re, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from PIL import Image
from io import BytesIO
ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'server/data.json'; OUT=ROOT/'web/public/products'; OUT.mkdir(parents=True,exist_ok=True)
UA='UzhavarPay catalog image build/1.0 (local demo asset fetch)'
QUERIES={
'Bananas':'fresh bananas fruit','Tomatoes':'fresh tomatoes produce','Avocado':'avocado fruit halved','Spinach':'fresh spinach leaves','Apples':'red apples fruit','Onions':'fresh onions vegetable',
'Whole Milk':'milk bottle dairy','Greek Yogurt':'plain greek yogurt tub','Large Eggs (12)':'eggs in carton dozen','Salted Butter':'butter block dairy','Cheddar Cheese':'cheddar cheese block','Fresh Cream':'fresh cream carton dairy',
'Sourdough Bread':'sourdough bread loaf','Croissants (4)':'croissant pastry','Bagels (6)':'bagel bread','Chocolate Muffins (2)':'chocolate muffin bakery','Pita Bread':'pita bread flatbread',
'Chicken Breast':'raw chicken breast fillet','Salmon Fillet':'salmon fillet fish','Minced Beef':'ground beef minced raw','Prawns':'raw prawns shrimp seafood',
'Basmati Rice':'basmati rice grains','Pasta':'dry pasta spaghetti','Olive Oil':'olive oil bottle','Tomato Sauce':'tomato sauce jar','Peanut Butter':'peanut butter jar','Coffee Beans':'coffee beans roasted',
'Potato Chips':'potato chips snack bag','Dark Chocolate':'dark chocolate bar','Mixed Nuts':'mixed nuts snack bowl','Popcorn':'popcorn snack bowl',
'Orange Juice':'orange juice carton','Sparkling Water':'sparkling water bottle','Green Tea (20)':'green tea teabags box','Cola (6)':'cola cans six pack',
'Vanilla Ice Cream':'vanilla ice cream tub','Frozen Peas':'frozen peas bowl','Pizza Margherita':'margherita pizza','Fish Fingers (12)':'breaded fish fingers',
'Dish Soap':'dishwashing liquid soap bottle','Paper Towels (2)':'paper towel roll','Laundry Detergent':'laundry detergent bottle','Trash Bags (30)':'garbage trash bags roll',
'Shampoo':'shampoo bottle','Toothpaste':'toothpaste tube','Hand Soap':'hand soap bottle','Deodorant':'deodorant stick'}
BAD=re.compile(r'insect|pest|disease|diagram|logo|icon|clip.?art|drawing|cartoon|recipe|cake|restaurant|menu|damage|rot|rotten|mold|mould|caterpillar|plant anatomy|field|farmers market|harvested|illustration',re.I)
def slug(s): return re.sub(r'[^a-z0-9]+','-',s.lower()).strip('-')
def get_json(url):
 req=urllib.request.Request(url,headers={'User-Agent':UA,'Accept':'application/json'})
 with urllib.request.urlopen(req,timeout=25) as r:return json.loads(r.read())
def search(name):
 q=QUERIES[name]
 url='https://api.openverse.org/v1/images/?'+urllib.parse.urlencode({'q':q,'license':'by,by-sa,cc0,pdm','page_size':20})
 for n in range(5):
  try:return get_json(url).get('results',[])
  except Exception as e:
   if n==4:return []
   time.sleep(2+n*2)
def score(item,name):
 title=(item.get('title') or '').lower(); words=[w for w in re.findall(r'[a-z0-9]+',QUERIES[name].lower()) if len(w)>2 and w not in {'fresh','food','photo','product'}]
 pts=sum(3 for w in words if w in title)
 if BAD.search(title):pts-=15
 if item.get('license') in ('cc0','pdm'):pts+=2
 return pts
def process(name):
 results=search(name)
 if not results:return {'name':name,'error':'No openly-licensed search result'}
 candidates=sorted(results,key=lambda x:score(x,name),reverse=True)
 chosen=candidates[0]
 url=chosen.get('thumbnail') or chosen.get('url')
 if not url:return {'name':name,'error':'No thumbnail URL','candidates':len(candidates)}
 try:
  req=urllib.request.Request(url,headers={'User-Agent':UA})
  with urllib.request.urlopen(req,timeout=30) as r: blob=r.read()
  im=Image.open(BytesIO(blob)).convert('RGB')
  im.thumbnail((1000,1000),Image.Resampling.LANCZOS)
  dest=OUT/(slug(name)+'.jpg'); im.save(dest,'JPEG',quality=88,optimize=True)
  return {'name':name,'file':str(dest.relative_to(ROOT)),'title':chosen.get('title'),'source':chosen.get('foreign_landing_url'),'image_source':chosen.get('url'),'license':chosen.get('license'),'license_version':chosen.get('license_version'),'license_url':chosen.get('license_url'),'creator':chosen.get('creator'),'attribution':chosen.get('attribution'),'width':im.width,'height':im.height,'score':score(chosen,name),'alternatives':[{'title':x.get('title'),'url':x.get('foreign_landing_url'),'license':x.get('license'),'score':score(x,name)} for x in candidates[:5]]}
 except Exception as e:return {'name':name,'error':str(e),'source':url}
products=json.loads(DATA.read_text())['products']; names=list(dict.fromkeys(p['name'] for p in products)); rows=[]
# honor source rate limits: low concurrency and small spacing
for start in range(0,len(names),3):
 group=names[start:start+3]
 with ThreadPoolExecutor(max_workers=2) as pool:
  for f in as_completed([pool.submit(process,n) for n in group]):
   row=f.result();rows.append(row); print(('OK ' if row.get('file') else 'MISS ')+row['name']+' — '+row.get('title',row.get('error','')))
 time.sleep(1.2)
rows.sort(key=lambda x:names.index(x['name']))
(ROOT/'product_image_sources.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
print(f'\nSaved {sum(bool(x.get("file")) for x in rows)}/{len(names)} images; see product_image_sources.json')
