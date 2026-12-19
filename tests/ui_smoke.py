import json
from playwright.sync_api import sync_playwright

def ev(pg, code):
    # کد داخل دامنه‌ی ماژول app.js اجرا می‌شود (فقط build تست)
    return pg.evaluate("c=>window.__aztaEval(c)", code)

errs = []
SETOD = ("(()=>{const nn=(la,lo)=>ST.map((s,i)=>[Math.hypot(s[1]-la,s[2]-lo),i]).sort((a,b)=>a[0]-b[0])[0][1];"
         "const s=BRT[0].s;O=nn(s[0][1],s[0][2]);D=nn(s[s.length-1][1],s[s.length-1][2])})()")
STATE = ("({alts:mmAlt.length,min:mmAlt[0]&&Math.round(mmAlt[0].totalMin),"
         "legs:mmAlt[0]&&mmAlt[0].legs.map(l=>l.type+(l.line||'')).join('>'),"
         "rt:map.getSource('rt').serialize().data.features.length,rw:map.getSource('rtw').serialize().data.features.length,"
         "chips:document.querySelectorAll('#hd [data-pm]').length})")
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'])
    pg = b.new_page(locale='fa-IR', viewport={'width': 400, 'height': 800})
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:200]))
    pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith('http://localhost') else r.abort())
    for attempt in range(3):   # لود نقشه در sandbox گاهی کند است؛ تا ۳ بار تلاش
        try:
            pg.goto('http://localhost:8765/index.html'); pg.wait_for_function("window.__aztaEval&&window.__aztaEval(\"!!(map.getSource('rtw')&&map.getSource('rt'))\")",timeout=45000); pg.wait_for_timeout(500); break
        except Exception:
            if attempt == 2: raise
    ev(pg,"document.querySelector('#perm')&&document.querySelector('#perm').remove()")
    print('router loaded:', ev(pg,'!!window.AztaRouter'))
    print('layers rn/hn/rwl:', ev(pg,"[!!map.getLayer('rn'),!!map.getLayer('hn'),!!map.getLayer('rwl')]"))
    ev(pg,SETOD); print('O/D:', ev(pg,"nm(O)+' -> '+nm(D)"))
    for m in ['metro', 'brt', 'combined', 'walk', 'bike']:
        ev(pg,f"mmMode='{m}';plan()"); pg.wait_for_timeout(400)
        print(m, json.dumps(ev(pg,STATE), ensure_ascii=False))
    ev(pg,"mmMode='combined';plan()"); pg.wait_for_timeout(300)
    n = ev(pg,"document.querySelectorAll('#hd [data-alt]').length"); print('alt cards:', n)
    if n > 1:
        pg.click('#hd [data-alt="1"]'); pg.wait_for_timeout(200); print('after alt click mmI =', ev(pg,'mmI'))
    pg.click('#hd [data-pm="walk"]'); pg.wait_for_timeout(300); print('chip click -> mode', ev(pg,'mmMode'))
    pg.screenshot(path='/tmp/ui_walk.png')
    ev(pg,"mmMode='brt';plan()"); pg.wait_for_timeout(1500); pg.screenshot(path='/tmp/ui_brt.png')
    ev(pg,"clr&&0"); 
    b.close()
print('ERRORS:', errs if errs else 'none')
