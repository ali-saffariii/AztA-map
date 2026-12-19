"""اتوبوس در رابط: بارگذاری تنبل داده، مسیر فقط-اتوبوس، شروع سفر و پیشروی با GPS شبیه‌سازی‌شده، بدون خطا."""
import sys
from playwright.sync_api import sync_playwright
def ev(pg, c): return pg.evaluate("c=>window.__aztaEval(c)", c)
fails = 0
def chk(n, c, i=''):
    global fails; print(('PASS ' if c else 'FAIL ') + n, i); fails += (not c)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox']); pg = b.new_page(locale='fa-IR', viewport={'width': 400, 'height': 800})
    errs = []; reqs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.on('request', lambda r: reqs.append(r.url))
    pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith('http://localhost') else r.abort())
    pg.goto('http://localhost:8765/index.html'); pg.wait_for_function("window.__aztaEval&&window.__aztaEval(\"!!map.getSource('rt')\")", timeout=90000); pg.wait_for_timeout(500)
    ev(pg, "document.querySelector('#perm')&&document.querySelector('#perm').remove()")
    chk('bus file NOT fetched before needed (lazy)', not any('tehran-bus' in u for u in reqs))
    ev(pg, "O=0;OP={la:35.70,lo:51.34};D=1;DP={la:35.73,lo:51.45};mmMode='metro';plan()")
    ev(pg, "mmSet('bus')")
    pg.wait_for_function("window.__aztaEval(\"busState==='ok'\")", timeout=45000)
    chk('bus file fetched after choosing bus mode', any('tehran-bus' in u for u in reqs))
    pg.wait_for_timeout(500)
    st = ev(pg, "({n:mmAlt.length,legs:mmAlt[0]&&mmAlt[0].legs.map(l=>l.type+(l.code||'')).join('>'),min:mmAlt[0]&&Math.round(mmAlt[0].totalMin),est:mmAlt[0]&&mmAlt[0].estimated,chips:document.querySelectorAll('#pmd [data-pm]').length})")
    chk('bus route found and labelled estimated', st['n'] > 0 and 'bus' in st['legs'] and st['est'] is True, st)
    chk('mode chooser has 7 modes', st['chips'] == 7, st['chips'])
    html = pg.evaluate("document.querySelector('#sc').innerText")
    chk('panel shows Persian bus label', 'اتوبوس' in html)
    ev(pg, "document.querySelector('#go').click()"); pg.wait_for_timeout(200)
    ev(pg, "(()=>{for(let k=1;k<J.pts.length;k++){const p=J.pts[k];me={la:p.la,lo:p.lo,acc:8,hdg:null,spd:0};jAdvance()}})()")
    r = ev(pg, "({rp,end:J.pts.length-1,leg:J.legs.some(l=>l.type==='bus')})")
    chk('journey follows a bus leg to the end', r['leg'] and r['rp'] >= r['end'] - 1, r)
    ev(pg, "endRide();mmSet('combined')"); pg.wait_for_timeout(300)
    chk('combined still routes', ev(pg, "mmAlt.length>0"))
    chk('no page errors', not errs, errs)
    b.close()
sys.exit(1 if fails else 0)
