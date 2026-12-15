import json, os, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
BASE = 'http://localhost:5173'
SHOTS = os.path.join(ROOT, 'web', 'shots')
os.makedirs(SHOTS, exist_ok=True)

ROUTES = [
    ('/',            '.mod-card', 4),
    ('/customer',    '.store-card', 1),
    ('/customer/store/s1', '.prod-card', 10),
    ('/shopper',     '.sh-status', 1),
    ('/store',       '.kpi', 5),
    ('/admin',       '.side-link', 6),
]

report = []
with sync_playwright() as p:
    browser = p.chromium.launch()
    for path, sel, min_count in ROUTES:
        page = browser.new_page(viewport={'width': 1440, 'height': 950})
        errors, page_errors, bad_responses = [], [], []
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: page_errors.append(str(e)))
        page.on('response', lambda r: bad_responses.append(f'{r.status} {r.url}') if r.status >= 400 else None)
        try:
            page.goto(BASE + path, wait_until='networkidle', timeout=15000)
            page.wait_for_timeout(1200)
            count = page.locator(sel).count()
            body_len = len(page.locator('body').inner_text())
            shot = os.path.join(SHOTS, path.strip('/').replace('/', '_') or 'home') + '.png'
            page.screenshot(path=shot, full_page=False)
            ok = count >= min_count and not page_errors
            report.append({
                'route': path, 'pass': ok, 'selector': sel, 'found': count, 'need': min_count,
                'body_chars': body_len, 'page_errors': page_errors,
                'console_errors': errors[:5], 'bad_responses': bad_responses[:5],
                'shot': shot,
            })
        except Exception as e:
            report.append({'route': path, 'pass': False, 'fatal': str(e)[:300]})
        page.close()
    browser.close()

print(json.dumps(report, indent=1, ensure_ascii=False))
