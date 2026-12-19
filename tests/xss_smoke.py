"""امنیت: داده‌ی شهرِ واردشده با نام‌های مخرب نباید هیچ عنصر/رویدادی در صفحه بسازد.
اجرا بعد از `npm run build:test` و سرو dist-test روی 8765 (run_browser_tests.py این کار را می‌کند)."""
import json, sys
from playwright.sync_api import sync_playwright
def ev(pg, c): return pg.evaluate("c=>window.__aztaEval(c)", c)
P = '<img src=x onerror="window.__pwn=1">'
fails = 0
def chk(n, c, i=''):
    global fails; print(('PASS ' if c else 'FAIL ') + n, i); fails += (not c)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox']); pg = b.new_context(locale='fa-IR', service_workers='block', viewport={'width': 400, 'height': 800}).new_page()
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith('http://localhost') else r.abort())
    def city(r):
        d = json.loads(open('dist-test/data/tehran.json', encoding='utf8').read())
        for s in d['metro']['stations'][:40]: s['n'] = P + s['n']
        d['metro']['stations'][0]['facilitiesMeta'] = {'status': 'reported_unverified', 'verified': False, 'source': P, 'source_url': 'https://example.org/' + P.replace('"', ''), 'license': P, 'retrieved_on': '2026-12-03'}
        d['metro']['stations'][0]['facilities'] = {'elevator': True}
        d['metro']['stations'][0]['entrances'] = [{'n': P, 'lat': 35.8, 'lon': 51.4}]
        for t in d['brt']:
            t['n'] = P + t['n']
            for x in t['s']: x[0] = P + x[0]
        r.fulfill(json=d)
    pg.route('**/data/tehran.json', city)
    pg.goto('http://localhost:8765/index.html'); pg.wait_for_function("window.__aztaEval&&window.__aztaEval(\"!!map.getSource('rt')\")", timeout=90000); pg.wait_for_timeout(500)
    ev(pg, "document.querySelector('#perm')&&document.querySelector('#perm').remove()")
    def imgs(): return pg.evaluate("document.querySelectorAll('img[src=\"x\"]').length")
    def state(name, js):
        ev(pg, js); pg.wait_for_timeout(250)
        n = imgs(); chk('no injected <img> in: ' + name, n == 0, n)
    state('station sheet', "endRide();mtClear&&0;O=null;D=null;sel=0;plan&&0;show()")
    state('station profile (facilities/meta/entrances)', "endRide();O=null;D=null;sel=0;show();document.querySelector('#stbtn')&&document.querySelector('#stbtn').click()")
    state('search suggestions', "endRide();sel=null;O=null;D=null;sug('img');")
    state('origin picked, destination pending', "sel=null;O=0;D=null;show()")
    for mode in ('metro', 'combined'):
        state(mode + ' route panel', f"endRide();sel=null;O=0;D=ST.length-1;mmMode='{mode}';plan()")
        state(mode + ' ride panel', "document.querySelector('#go').click()")
        state(mode + ' ride step', "stepRide(1)")
    state('brt route panel', "endRide();(()=>{const s=BRT[0].s;const nn=(la,lo)=>ST.map((x,i)=>[Math.hypot(x[1]-la,x[2]-lo),i]).sort((a,b)=>a[0]-b[0])[0][1];O=nn(s[0][1],s[0][2]);D=nn(s[s.length-1][1],s[s.length-1][2]);mmMode='brt';plan()})()")
    state('brt ride panel', "document.querySelector('#go').click()")
    chk('payload shown as text', pg.evaluate("document.body.innerText.includes('<img src=x')"))
    chk('no handler executed', pg.evaluate("window.__pwn===undefined"))
    chk('no page errors', not errs, errs)
    b.close()
sys.exit(1 if fails else 0)
