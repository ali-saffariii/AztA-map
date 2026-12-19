"""تست مرورگر: حالت سفر برای همه‌ی وسایل، پیشروی با GPS شبیه‌سازی‌شده، خروج از مسیر، AR و صدا.
اجرا: python3 -m http.server 8765  سپس  python3 tests/journey_smoke.py"""
import json, sys
from playwright.sync_api import sync_playwright

def ev(pg, code):
    # کد داخل دامنه‌ی ماژول app.js اجرا می‌شود (فقط build تست)
    return pg.evaluate("c=>window.__aztaEval(c)", code)

errs, fails = [], []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name + (' ' + str(info) if info != '' else ''))
    if not ok: fails.append(name)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'])
    pg = b.new_page(locale='fa-IR', viewport={'width': 400, 'height': 800})
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith('http://localhost') else r.abort())
    for attempt in range(3):   # لود نقشه در sandbox گاهی کند است؛ تا ۳ بار تلاش
        try:
            pg.goto('http://localhost:8765/index.html'); pg.wait_for_function("window.__aztaEval&&window.__aztaEval(\"!!(map.getSource('rtw')&&map.getSource('rt'))\")",timeout=45000); pg.wait_for_timeout(500); break
        except Exception:
            if attempt == 2: raise
    ev(pg,"document.querySelector('#perm')&&document.querySelector('#perm').remove()")
    nn = "(la,lo)=>ST.map((s,i)=>[Math.hypot(s[1]-la,s[2]-lo),i]).sort((a,b)=>a[0]-b[0])[0][1]"
    # مبدأ/مقصد: تجریش -> میدان آزادی (مترو)، و BRT 101 اول -> آخر
    cases = {'metro': ('تجریش', 'میدان آزادی'), 'combined': ('تجریش', 'میدان آزادی'), 'brt': (None, None), 'walk': ('تجریش', 'قیطریه'), 'bike': ('تجریش', 'دکتر شریعتی')}
    for mode, (a, d) in cases.items():
        if mode == 'brt':
            ev(pg,f"(()=>{{const s=BRT[0].s;const nn={nn};O=nn(s[0][1],s[0][2]);D=nn(s[s.length-1][1],s[s.length-1][2])}})()")
        else:
            ev(pg,f"(()=>{{O=ST.findIndex(s=>s[0]==={json.dumps(a)});D=ST.findIndex(s=>s[0]==={json.dumps(d)})}})()")
        ev(pg,f"mmMode='{mode}';plan()"); pg.wait_for_timeout(300)
        n = ev(pg,"mmAlt.length"); check(f'{mode}: route found', n > 0, n)
        check(f'{mode}: start button', ev(pg,"!!document.querySelector('#go')"))
        ev(pg,"document.querySelector('#go').click()"); pg.wait_for_timeout(200)
        st = ev(pg,"({ride,rp,pts:J&&J.pts.length,legs:J&&J.legs.map(l=>l.type+(l.line||'')).join('>'),nav:document.querySelector('#nav').innerText.slice(0,60)})")
        check(f'{mode}: ride started', st['ride'] and st['pts'] >= 2, st['legs'])
        # AR هدف
        tg = ev(pg,"(()=>{const t=arTarget();return t&&typeof t==='object'?t.n:'idx'+t})()"); check(f'{mode}: AR target is next point', tg and not str(tg).startswith('idx'), tg)
        # پیشروی با GPS شبیه‌سازی‌شده روی هر نقطه
        total = st['pts']
        for k in range(1, total):
            ev(pg,f"(()=>{{const p=J.pts[{k}];me={{la:p.la,lo:p.lo,acc:8,hdg:null,spd:0}};jAdvance()}})()")
        done = ev(pg,"({rp,end:J.pts.length-1,nav:document.querySelector('#nav').innerText.split('\\n')[0]})")
        check(f'{mode}: GPS advance reaches destination', done['rp'] == done['end'] or done['rp'] >= done['end'] - 1, done)
        ev(pg,"document.querySelector('#en2').click()"); pg.wait_for_timeout(100)
        check(f'{mode}: end ride', ev(pg,"!ride&&J===null"))
    # دستی: قدم‌به‌قدم
    ev(pg,"O=ST.findIndex(s=>s[0]==='تجریش');D=ST.findIndex(s=>s[0]==='میدان آزادی');mmMode='metro';plan();document.querySelector('#go').click()")
    ev(pg,"stepRide(1);stepRide(1)"); check('manual stepRide', ev(pg,"rp===2"))
    ev(pg,"stepRide(-1)"); check('manual back', ev(pg,"rp===1"))
    # صدا
    has = ev(pg,"hasTTS()"); print('INFO speechSynthesis available:', has)
    if has:
        ev(pg,"voiceOn=false;toggleVoice()"); check('voice toggles on', ev(pg,"voiceOn===true"))
        ev(pg,"toggleVoice()"); check('voice toggles off', ev(pg,"voiceOn===false"))
    ev(pg,"endRide()")
    # خروج از مسیر روی BRT (هندسه‌ی exact)
    ev(pg,f"(()=>{{const s=BRT[0].s;const nn={nn};O=nn(s[0][1],s[0][2]);D=nn(s[s.length-1][1],s[s.length-1][2]);mmMode='brt';plan();document.querySelector('#go').click()}})()")
    ib = ev(pg,"(()=>{const k=J.legs.findIndex(l=>l.type==='brt');const L=J.legs[k];rp=L.s;const p=J.pts[L.s+3];me={la:p.la+0.004,lo:p.lo,acc:10,hdg:null,spd:0};for(let i=0;i<4;i++)jAdvance();return {off:offRoute,banner:!!document.querySelector('#nav .off'),exact:L.exact}})()")
    check('off-route warning on BRT leg', ib['off'] and ib['banner'], ib)
    ev(pg,"(()=>{const L=J.legs.find(l=>l.type==='brt');const p=J.pts[L.s+3];me={la:p.la,lo:p.lo,acc:10,hdg:null,spd:0};jAdvance();jAdvance()})()")
    check('warning clears when back on route', ev(pg,"offRoute===false"))
    ev(pg,"(()=>{const L=J.legs.find(l=>l.type==='brt');const p=J.pts[L.s+3];me={la:p.la+0.004,lo:p.lo,acc:10,hdg:null,spd:0};for(let i=0;i<4;i++)jAdvance();})()")
    ev(pg,"document.querySelector('#rr').click()"); pg.wait_for_timeout(300)
    check('reroute from current position', ev(pg,"ride&&J&&OP&&Math.abs(OP.la-me.la)<1e-9"))
    # فرار HTML در نام ایستگاه
    check('esc() escapes markup', ev(pg,"esc('<img src=x onerror=1>&\"')==='&lt;img src=x onerror=1&gt;&amp;&quot;'"))
    b.close()
print('PAGE ERRORS:', errs if errs else 'none')
sys.exit(1 if (fails or errs) else 0)
