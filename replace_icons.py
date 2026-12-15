# Premium re-skin: replace emoji with SVG icons + category photography across the web suite
import sys, os
from collections import defaultdict

from pathlib import Path
base = str(Path(__file__).resolve().parent / 'web' / 'src')
R = []
def add(f, old, new, n=1): R.append((f, old, new, n))

# ---------------- main.jsx ----------------
add('main.jsx', "import { Header, Logo, inr } from './shared.jsx'",
       "import { Header, Logo, inr, Ico } from './shared.jsx'")
add('main.jsx', "{ to: '/customer', emoji: '🛍️', t:", "{ to: '/customer', ico: 'bag', t:")
add('main.jsx', "{ to: '/shopper', emoji: '🧑‍🌾', t:", "{ to: '/shopper', ico: 'scooter', t:")
add('main.jsx', "{ to: '/store', emoji: '🏪', t:", "{ to: '/store', ico: 'store', t:")
add('main.jsx', "{ to: '/admin', emoji: '🎛️', t:", "{ to: '/admin', ico: 'chart', t:")
add('main.jsx', '<div className="mod-emoji">{m.emoji}</div>',
       '<div className="mod-ico"><Ico n={m.ico} s={26} /></div>')
add('main.jsx', 'to="/customer">🛍️ Start as Customer</Link>',
       'to="/customer"><Ico n="bag" s={17} /> Start as Customer</Link>')
add('main.jsx', 'to="/shopper">🧑‍🌾 Start as Shopper</Link>',
       'to="/shopper"><Ico n="scooter" s={17} /> Start as Shopper</Link>')

# ---------------- shared.jsx ----------------
add('shared.jsx', '🛍 Cart {count > 0',
       '<Ico n="cart" s={15} c="#1B5E36" /> Cart {count > 0')
add('shared.jsx', '<span className="acc-chip">👤 You</span>',
       '<span className="acc-chip"><Ico n="user" s={14} c="#1B5E36" /> You</span>')
add('shared.jsx', '<div className="chat-hd">💬 Chat · {otherName}</div>',
       '<div className="chat-hd"><Ico n="chat" s={14} c="#1B5E36" /> Chat · {otherName}</div>')
add('shared.jsx', 'x2={hx} y2={hy} stroke="#108910"', 'x2={hx} y2={hy} stroke="#1b5e36"')
add('shared.jsx', '''          <circle cx={sx} cy={sy} r="4.6" fill="#108910" />
          <text x={sx} y={sy + 1.7} fontSize="5" textAnchor="middle">🏪</text>''',
'''          <circle cx={sx} cy={sy} r="4.6" fill="#1b5e36" />
          <g transform={`translate(${sx} ${sy})`} fill="#fff">
            <path d="M-2.8 -1.1 L-2.1 -3 H2.1 L2.8 -1.1 Z" />
            <rect x="-2.3" y="-1.1" width="4.6" height="3.5" rx=".4" />
            <rect x="-.6" y=".5" width="1.2" height="1.9" fill="#1b5e36" />
          </g>''')
add('shared.jsx', '''          <circle cx={hx} cy={hy} r="4.6" fill="#ff7009" />
          <text x={hx} y={hy + 1.7} fontSize="5" textAnchor="middle">🏠</text>''',
'''          <circle cx={hx} cy={hy} r="4.6" fill="#e8710a" />
          <g transform={`translate(${hx} ${hy})`} fill="#fff">
            <path d="M0 -3.2 L2.9 -0.6 H2 V2.6 H-2 V-0.6 H-2.9 Z" />
          </g>''')
add('shared.jsx', '''            <circle cx={px} cy={py} r="4.2" fill="#fff" stroke="#108910" strokeWidth="1.2" />
            <text x={px} y={py + 1.7} fontSize="4.6" textAnchor="middle">🛵</text>''',
'''            <circle cx={px} cy={py} r="4.2" fill="#fff" stroke="#1b5e36" strokeWidth="1.2" />
            <g transform={`translate(${px} ${py})`} stroke="#1b5e36" strokeWidth=".75" fill="none" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="-1.7" cy="1.4" r=".95" fill="#1b5e36" stroke="none" />
              <circle cx="1.7" cy="1.4" r=".95" fill="#1b5e36" stroke="none" />
              <path d="M-.7 1.4 H.6 M1.7 1.4 L.6 -1.3 H-.9 M.6 -1.3 H1.9 L2.4 .5" />
            </g>''', 1)
add('shared.jsx', 'fontWeight="700" fill="#333"', 'fontWeight="700" fill="#15402a"', 2)

# ---------------- customer.jsx ----------------
add('customer.jsx', '''  StatusPill, Stars, MapView, ChatBox, act, api
} from './shared.jsx\'''',
'''  StatusPill, Stars, MapView, ChatBox, act, api, Ico, catImg, CAT_IMG, STORE_COVER
} from './shared.jsx\'''')
add('customer.jsx', """const CAT_EMOJI = {
  'Fruits & Vegetables': '🥕', 'Dairy & Eggs': '🥚', 'Bakery': '🥖', 'Meat & Seafood': '🥩',
  'Pantry': '🥫', 'Snacks': '🍫', 'Beverages': '🥤', 'Frozen': '🧊',
  'Household': '🧻', 'Personal Care': '🧴'
}""",
"""const CATS = ['Fruits & Vegetables', 'Dairy & Eggs', 'Bakery', 'Meat & Seafood',
  'Pantry', 'Snacks', 'Beverages', 'Frozen', 'Household', 'Personal Care']""")
add('customer.jsx', 'const cats = Object.keys(CAT_EMOJI)', 'const cats = CATS')
add('customer.jsx', '<span className="ct-e">{CAT_EMOJI[c]}</span>',
       '<img className="cat-img" src={catImg(c)} alt="" />')
add('customer.jsx', '<h2>🔁 Buy it again</h2>',
       '<h2 className="hico"><Ico n="refresh" s={19} c="#1B5E36" /> Buy it again</h2>')
add('customer.jsx', '<h2>🔥 Deals today</h2>',
       '<h2 className="hico"><Ico n="fire" s={19} c="#E8710A" /> Deals today</h2>')
add('customer.jsx', '<div className="prod-emoji">{p.emoji}</div>',
       '<img className="pimg" src={catImg(p.category)} alt="" />', 3)
add('customer.jsx', '<Header sub={<>📍 <b>221B, HSR Layout, Bengaluru 560102</b> · Delivery in 45 min</>} />',
       '<Header sub={<><Ico n="pin" s={13} c="#1B5E36" /> <b>221B, HSR Layout, Bengaluru 560102</b> · Delivery in 45 min</>} />')
add('customer.jsx', '<div className="deliver-chip">📍 Deliver to · <b>221B, HSR Layout, Bengaluru 560102</b> ▾</div>',
       '<div className="deliver-chip"><Ico n="pin" s={14} c="#1B5E36" /> Deliver to · <b>221B, HSR Layout, Bengaluru 560102</b> ▾</div>')
add('customer.jsx', '<span className="hchip">⚡ 30-min express</span>',
       '<span className="hchip"><Ico n="bolt" s={13} c="#E8710A" /> 30-min express</span>')
add('customer.jsx', '<span className="hchip">🆓 Free delivery over ₹699</span>',
       '<span className="hchip"><Ico n="shield" s={13} c="#1B5E36" /> Free delivery over ₹699</span>')
add('customer.jsx', '<span className="hchip">🔁 100% substitution approval</span>',
       '<span className="hchip"><Ico n="refresh" s={13} c="#1B5E36" /> 100% substitution approval</span>')
add('customer.jsx', '<span>⭐ {s.rating} ({(s.reviews / 1000).toFixed(1)}k)</span>',
       '<span><Ico n="starF" s={13} c="#E8710A" /> {s.rating} ({(s.reviews / 1000).toFixed(1)}k)</span>')
add('customer.jsx', '<span>🛵 {inr(s.deliveryFee)}</span>',
       '<span><Ico n="scooter" s={14} c="#6D7A6F" /> {inr(s.deliveryFee)}</span>')
add('customer.jsx', '<Header sub={<>{store.emoji} {store.name} · {products.length} products</>} />',
       '<Header sub={<><img className="sthumb" src={STORE_COVER[store.id]} alt="" /> {store.name} · {products.length} products</>} />')
add('customer.jsx', '<div className="store-emoji">{store.emoji}</div>',
       '<div className="store-emoji" style={{ backgroundImage: `url(${STORE_COVER[store.id]})` }} />')
add('customer.jsx', '<span>· 🛵 {inr(store.deliveryFee)}</span>',
       '<span>· <Ico n="scooter" s={14} c="#6D7A6F" /> {inr(store.deliveryFee)}</span>')
add('customer.jsx', '<Header sub={`Checkout · ${store.emoji} ${store.name}`} />',
       '<Header sub={`Checkout · ${store.name}`} />')
add('customer.jsx', '<h3>🛒 Your items ({lines.length})</h3>',
       '<h3 className="hico"><Ico n="cart" s={17} c="#1B5E36" /> Your items ({lines.length})</h3>')
add('customer.jsx', '<h3>🕐 Choose a delivery slot</h3>',
       '<h3 className="hico"><Ico n="clock" s={17} c="#1B5E36" /> Choose a delivery slot</h3>')
add('customer.jsx', '<h3>🔁 If an item is out of stock</h3>',
       '<h3 className="hico"><Ico n="refresh" s={17} c="#1B5E36" /> If an item is out of stock</h3>')
add('customer.jsx', '<h3>💳 Payment</h3>',
       '<h3 className="hico"><Ico n="card" s={17} c="#1B5E36" /> Payment</h3>')
add('customer.jsx', """            {[['UPI · ok@upi', '📱 UPI — Google Pay / PhonePe / Paytm'],
              ['Card', '💳 Card •••• 4242 (Visa)'],
              ['COD', '💵 Cash on delivery']].map(([v, t]) => (""",
"""            {[['UPI · ok@upi', 'UPI — Google Pay / PhonePe / Paytm'],
              ['Card', 'Card •••• 4242 (Visa)'],
              ['COD', 'Cash on delivery']].map(([v, t]) => (""")
add('customer.jsx', '<h3>📍 Deliver to</h3>',
       '<h3 className="hico"><Ico n="pin" s={17} c="#1B5E36" /> Deliver to</h3>')
add('customer.jsx', '<h3>🧑‍🌾 Tip your shopper</h3>',
       '<h3 className="hico"><Ico n="sprout" s={17} c="#1B5E36" /> Tip your shopper</h3>')
add('customer.jsx', """  const headline = {
    placed: '🔍 Finding a shopper for your order…',
    shopping: `${shopper?.emoji || '🧑‍🌾'} ${shopper?.name || 'Shopper'} is shopping your order`,
    ready: '📦 Packed & ready — shopper heading to checkout',
    en_route: '🛵 Your order is on the way!',
    delivered: '✅ Delivered — enjoy your groceries!',
    cancelled: '❌ Order cancelled'
  }[o.status]""",
"""  const headline = {
    placed: <><Ico n="search" s={20} c="#b45309" /> Finding a shopper for your order…</>,
    shopping: <><Ico n="sprout" s={20} c="#1a73e8" /> {shopper?.name || 'Shopper'} is shopping your order</>,
    ready: <><Ico n="box" s={20} c="#6d46c9" /> Packed — shopper heading to checkout</>,
    en_route: <><Ico n="scooter" s={20} c="#e8710a" /> Your order is on the way!</>,
    delivered: <><Ico n="checkC" s={20} c="#1b5e36" /> Delivered — enjoy your groceries!</>,
    cancelled: <><Ico n="x" s={20} c="#d93025" /> Order cancelled</>,
  }[o.status]""")
add('customer.jsx', '<span className="e">{p.emoji}</span>',
       '<img className="ethumb" src={catImg(p.category)} alt="" />')
add('customer.jsx', '<span className="e">{it.emoji}</span>',
       '<img className="ethumb" src={catImg(data.products.find(x => x.id === it.productId)?.category)} alt="" />')
add('customer.jsx', '<span style={{ fontSize: 26 }}>{it.replacement?.emoji}</span>',
       '<img className="ethumb" src={catImg(data.products.find(x => x.id === it.replacement?.productId)?.category)} alt="" />')
add('customer.jsx', '<h4>🔁 Substitution proposed for {it.name}</h4>',
       '<h4 className="hico"><Ico n="refresh" s={15} c="#c25700" /> Substitution proposed for {it.name}</h4>')
add('customer.jsx', '<h3>⭐ Rate your delivery</h3>',
       '<h3 className="hico"><Ico n="starF" s={17} c="#E8710A" /> Rate your delivery</h3>')
add('customer.jsx', "<span key={n} className={rate && n <= rate ? 'on' : ''} onClick={() => setRate(n)}>★</span>",
       "<span key={n} className={rate && n <= rate ? 'on' : ''} onClick={() => setRate(n)}><Ico n={rate && n <= rate ? 'starF' : 'star'} s={32} c={rate && n <= rate ? '#E8710A' : '#d9d7cf'} /></span>")
add('customer.jsx', '<h3>🧾 Receipt</h3>',
       '<h3 className="hico"><Ico n="receipt" s={17} c="#1B5E36" /> Receipt</h3>')
add('customer.jsx', "'📷 Doorstep photo'", "'Doorstep photo'")
add('customer.jsx', '<h3>📅 Timeline</h3>',
       '<h3 className="hico"><Ico n="calendar" s={17} c="#1B5E36" /> Timeline</h3>')
add('customer.jsx', '<div className="batch-store">{store?.emoji} {store?.name} <StatusPill s={o.status} /></div>',
       '<div className="batch-store">{store && <img className="sthumb sm" src={STORE_COVER[store.id]} alt="" />} {store?.name} <StatusPill s={o.status} /></div>')
add('customer.jsx', '{o.rating && <span>⭐ {o.rating}</span>}',
       '{o.rating && <span><Ico n="starF" s={13} c="#E8710A" /> {o.rating}</span>}')

# ---------------- shopper.jsx ----------------
add('shopper.jsx', '''  MapView, ChatBox, act, api
} from './shared.jsx\'''',
'''  MapView, ChatBox, act, api, Ico, STORE_COVER, catImg
} from './shared.jsx\'''')
add('shopper.jsx', '<div className="sh-avatar">{me.emoji}</div>',
       '<div className="sh-avatar"><Ico n="user" s={26} c="#1B5E36" /></div>')
add('shopper.jsx', '<span className="heat-chip">📡 Strong GPS · batches visible near stores</span>',
       '<span className="heat-chip"><Ico n="nav" s={13} c="#1b5e36" /> Strong GPS · batches visible near stores</span>')
add('shopper.jsx', '<div style={{ fontSize: 44 }}>🌙</div>',
       '<div style={{ padding: 8 }}><Ico n="moon" s={42} c="#6d7a6f" /></div>')
add('shopper.jsx', '>🔥 Open batches <span',
       '><Ico n="fire" s={19} c="#E8710A" /> Open batches <span')
add('shopper.jsx', '<div className="batch-store">{store?.emoji} {store?.name}</div>',
       '<div className="batch-store">{store && <img className="sthumb sm" src={STORE_COVER[store.id]} alt="" />} {store?.name}</div>')
add('shopper.jsx', '<span>🛍 {o.items.length} items</span>',
       '<span><Ico n="bag" s={14} c="#6D7A6F" /> {o.items.length} items</span>')
add('shopper.jsx', '<span>📍 {km(o.id)} km · {store?.address}</span>',
       '<span><Ico n="pin" s={14} c="#6D7A6F" /> {km(o.id)} km · {store?.address}</span>')
add('shopper.jsx', '<span>🕐 {o.slot.date} {o.slot.label}</span>',
       '<span><Ico n="clock" s={14} c="#6D7A6F" /> {o.slot.date} {o.slot.label}</span>')
add('shopper.jsx', '<span>💵 {inr(o.fees.tip)} tip</span>',
       '<span><Ico n="dollar" s={14} c="#6D7A6F" /> {inr(o.fees.tip)} tip</span>')
add('shopper.jsx', '`${i.emoji}${i.name}`', '`${i.name}`')
add('shopper.jsx', 'hang tight 👀', 'hang tight')
add('shopper.jsx', '>📦 My active orders <span',
       '><Ico n="box" s={19} c="#1B5E36" /> My active orders <span')
add('shopper.jsx', '<div className="batch-store">{store?.emoji} {store?.name} <StatusPill s={o.status} /></div>',
       '<div className="batch-store">{store && <img className="sthumb sm" src={STORE_COVER[store.id]} alt="" />} {store?.name} <StatusPill s={o.status} /></div>')
add('shopper.jsx', '<Header sub={<>{o.id} · {store?.emoji} {store?.name}</>} />',
       '<Header sub={<>{o.id} · {store?.name}</>} />')
add('shopper.jsx', """              <h2>{o.status === 'shopping' ? `🛍 Shopping for ${o.customerName}`
                : o.status === 'ready' ? '📦 Packed — head to checkout & deliver'
                : o.status === 'en_route' ? '🛵 Navigating to customer' : '✅ Delivered'}</h2>""",
"""              <h2>{o.status === 'shopping' ? <><Ico n="bag" s={20} c="#1b5e36" /> Shopping for {o.customerName}</>
                : o.status === 'ready' ? <><Ico n="box" s={20} c="#6d46c9" /> Packed — head to checkout & deliver</>
                : o.status === 'en_route' ? <><Ico n="scooter" s={20} c="#e8710a" /> Navigating to customer</> : <><Ico n="checkC" s={20} c="#1b5e36" /> Delivered</>}</h2>""")
add('shopper.jsx', '<span className="small muted">📍 {store?.address} → {o.address.line}</span>',
       '<span className="small muted"><Ico n="pin" s={13} c="#6d7a6f" /> {store?.address} → {o.address.line}</span>')
add('shopper.jsx', '>🛒 Pick list <span',
       '><Ico n="cart" s={17} c="#1B5E36" /> Pick list <span')
add('shopper.jsx', '<span className="e">{it.emoji}</span>',
       '<img className="ethumb" src={catImg(orig?.category)} alt="" />')
add('shopper.jsx', '{s.emoji} {s.name} <b>{inr(s.price)}</b>',
       '<img className="ethumb xs" src={catImg(s.category)} alt="" /> {s.name} <b>{inr(s.price)}</b>')
add('shopper.jsx', '<h3>📷 Proof of delivery</h3>',
       '<h3 className="hico"><Ico n="camera" s={17} c="#1B5E36" /> Proof of delivery</h3>')
add('shopper.jsx', '>📷 Photo at door</button>',
       '><Ico n="camera" s={14} c="#1B5E36" /> Photo at door</button>')
add('shopper.jsx', '>🔑 OTP handoff</button>',
       '><Ico n="key" s={14} c="#1B5E36" /> OTP handoff</button>')
add('shopper.jsx', '📸 Capture photo & mark delivered</button>',
       '<Ico n="camera" s={16} c="#fff" /> Capture photo & mark delivered</button>')
add('shopper.jsx', '<div style={{ fontSize: 44 }}>🎉</div>',
       '<div style={{ padding: 8 }}><Ico n="checkC" s={44} c="#1b5e36" /></div>')
add('shopper.jsx', "'📷 doorstep photo'", "'doorstep photo'")
add('shopper.jsx', '<h3>🧾 Batch details</h3>',
       '<h3 className="hico"><Ico n="receipt" s={17} c="#1B5E36" /> Batch details</h3>')
add('shopper.jsx', '<h3>📅 Timeline</h3>',
       '<h3 className="hico"><Ico n="calendar" s={17} c="#1B5E36" /> Timeline</h3>')
add('shopper.jsx', '>⏳ waiting for customer</span>', '>waiting for customer</span>')

# ---------------- store.jsx ----------------
add('store.jsx', "import { Header, Loading, useData, inr, StatusPill, api } from './shared.jsx'",
       "import { Header, Loading, useData, inr, StatusPill, api, Ico, STORE_COVER, catImg } from './shared.jsx'")
add('store.jsx', """const COLS = [
  ['placed', '🕐 Incoming'], ['shopping', '🛍 Shopping'], ['ready', '📦 Ready'],
  ['en_route', '🛵 En route'], ['delivered', '✅ Delivered']
]""",
"""const COLS = [
  ['placed', 'Incoming', 'clock'], ['shopping', 'Shopping', 'bag'], ['ready', 'Ready', 'box'],
  ['en_route', 'En route', 'scooter'], ['delivered', 'Delivered', 'checkC']
]""")
add('store.jsx', '<Header sub={<>{store.emoji} {store.name} — partner portal</>} />',
       '<Header sub={<><img className="sthumb" src={STORE_COVER[store.id]} alt="" /> {store.name} — partner portal</>} />')
add('store.jsx', '<option key={s.id} value={s.id}>🏪 {s.name}</option>',
       '<option key={s.id} value={s.id}>{s.name}</option>')
add('store.jsx', """          {[['orders', '📋 Live orders'], ['catalog', '🗂 Catalog'], ['info', '🏪 Store info']].map(([k, l]) => (
            <button key={k} className={`tab${tab === k ? ' on' : ''}`} onClick={() => setTab(k)}>{l}</button>
          ))}""",
"""          {[['orders', 'Live orders', 'list'], ['catalog', 'Catalog', 'grid'], ['info', 'Store info', 'store']].map(([k, l, ico]) => (
            <button key={k} className={`tab${tab === k ? ' on' : ''}`} onClick={() => setTab(k)}><Ico n={ico} s={15} /> {l}</button>
          ))}""")
add('store.jsx', '{COLS.map(([st, label]) => {', '{COLS.map(([st, label, ico]) => {')
add('store.jsx', '<h4>{label}<span>', '<h4><Ico n={ico} s={14} c="#6d7a6f" /> {label}<span>')
add('store.jsx', '`${i.emoji} ${i.name} ×${i.qty}`', '`${i.name} ×${i.qty}`')
add('store.jsx', '<td><b>{p.emoji} {p.name}</b></td>',
       '<td><b><img className="ethumb xs" src={catImg(p.category)} alt="" /> {p.name}</b></td>')
add('store.jsx', '<b>{store.name} {store.emoji}</b>', '<b>{store.name}</b>')
add('store.jsx', '<span>⭐ {store.rating} ({(store.reviews / 1000).toFixed(1)}k)</span>',
       '<span><Ico n="starF" s={13} c="#E8710A" /> {store.rating} ({(store.reviews / 1000).toFixed(1)}k)</span>')

# ---------------- admin.jsx ----------------
add('admin.jsx', '''  Header, Loading, useData, useLive, inr, StatusPill, Stars, MapView, act, api
} from './shared.jsx\'''',
'''  Header, Loading, useData, useLive, inr, StatusPill, Stars, MapView, act, api, Ico, STORE_COVER
} from './shared.jsx\'''')
add('admin.jsx', """const SECTIONS = [
  ['dash', '📊 Dashboard'], ['orders', '🧾 Orders'], ['dispatch', '🛰 Dispatch'],
  ['shoppers', '🧑‍🌾 Shoppers'], ['stores', '🏪 Stores'], ['system', '⚙️ System']
]""",
"""const SECTIONS = [
  ['dash', 'Dashboard', 'chart'], ['orders', 'Orders', 'receipt'], ['dispatch', 'Dispatch', 'send'],
  ['shoppers', 'Shoppers', 'sprout'], ['stores', 'Stores', 'store'], ['system', 'System', 'gear']
]""")
add('admin.jsx', """          {SECTIONS.map(([k, l]) => (
            <button key={k} className={`side-link${sec === k ? ' on' : ''}`} onClick={() => setSec(k)}>{l}</button>
          ))}""",
"""          {SECTIONS.map(([k, l, ico]) => (
            <button key={k} className={`side-link${sec === k ? ' on' : ''}`} onClick={() => setSec(k)}><Ico n={ico} s={16} /> {l}</button>
          ))}""")
add('admin.jsx', 'Nothing pending — all clear ✅', 'Nothing pending — all clear')
add('admin.jsx', '<span>🕐 {o.id} — waiting for a shopper ({data.stores.find(s => s.id === o.storeId)?.name})</span>',
       '<span><Ico n="clock" s={14} c="#6d7a6f" /> {o.id} — waiting for a shopper ({data.stores.find(s => s.id === o.storeId)?.name})</span>')
add('admin.jsx', '<span>🧑‍🌾 {s.name} — pending approval</span>',
       '<span><Ico n="sprout" s={14} c="#6d7a6f" /> {s.name} — pending approval</span>')
add('admin.jsx', '<td>{sh ? `${sh.emoji} ${sh.name}` : <span className="muted">—</span>}</td>',
       '<td>{sh ? sh.name : <span className="muted">—</span>}</td>')
add('admin.jsx', '<span key={i.key}>{i.emoji} {i.name} ×{i.qty} — <b>{i.state}</b>',
       '<span key={i.key}>{i.name} ×{i.qty} — <b>{i.state}</b>')
add('admin.jsx', '{data.stores.find(s => s.id === o.storeId)?.emoji} {o.id}',
       '{data.stores.find(s => s.id === o.storeId)?.name} · {o.id}')
add('admin.jsx', "{s.emoji} {s.name.split(' ')[0]} {s.online ? '●' : '○'}",
       '<Ico n="user" s={13} /> {s.name.split(\' \')[0]} {s.online ? \'●\' : \'○\'}')
add('admin.jsx', '🎉 No unassigned orders', 'No unassigned orders')
add('admin.jsx', '<span>{s.emoji} {s.name} <Stars n={s.rating} /></span>',
       '<span><Ico n="user" s={14} c="#6d7a6f" /> {s.name} <Stars n={s.rating} /></span>')
add('admin.jsx', '<div className="sh-avatar">{s.emoji}</div>',
       '<div className="sh-avatar"><Ico n="user" s={26} c="#1B5E36" /></div>')
add('admin.jsx', """<div className="sh-avatar" style={{ fontSize: 26 }}>{s.emoji}</div>""",
       '<div className="sh-avatar" style={{ backgroundImage: `url(${STORE_COVER[s.id]})`, backgroundSize: \'cover\', backgroundPosition: \'center\' }} />')
add('admin.jsx', '<div className="meta">{s.address} · {s.hours} · ⭐ {s.rating}</div>',
       '<div className="meta">{s.address} · {s.hours} · <Ico n="starF" s={12} c="#E8710A" /> {s.rating}</div>')
add('admin.jsx', '⚠️ Danger zone', '<Ico n="alert" s={16} c="#d93025" /> Danger zone')

# ---------------- apply ----------------
per = defaultdict(list)
for f, o, n, c in R:
    per[f].append((o, n, c))

failed = False
for f, items in per.items():
    p = os.path.join(base, f)
    s = open(p, encoding='utf8').read()
    for i, (o, n, c) in enumerate(items):
        got = s.count(o)
        if got != c:
            failed = True
            print(f'FAIL {f} #{i}: expected {c}, got {got}\n  old: {o[:160]!r}')
            continue
        s = s.replace(o, n)
    if not failed:
        open(p, 'w', encoding='utf8').write(s)
        print(f'OK {f}: {len(items)} replacements applied')
if failed:
    sys.exit(1)
print('ALL DONE')
