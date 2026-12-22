"""تمام تست‌های مرورگر (Playwright) در یک فایل؛ هر تست یک بخش مستقل با نشانگر `#=== نام ===` است.
اجرا (بعد از `npm run build:test`):
  python3 tests/browser_smoke.py            # همه‌ی تست‌های پیش‌فرض
  python3 tests/browser_smoke.py xss_smoke  # فقط یک یا چند تست؛ a11y_audit فقط با نام صریح اجرا می‌شود
هر بخش در فضای نام جداگانه اجرا می‌شود (همان رفتار فایل‌های جدا). تست تازه: بخشی با نشانگر خودش اضافه کنید و نامش را به DEFAULT بدهید."""
import os, re, subprocess, sys, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT = ['ui_smoke', 'journey_smoke', 'prefs_ui_smoke', 'street_ui_smoke', 'offline_ui_smoke', 'extras_ui_smoke', 'viz_ui_smoke', 'xss_smoke', 'bus_ui_smoke', 'companion_ui_smoke', 'home_ui_smoke', 'robustness_smoke', 'assistant_ui_smoke']
def sections():
    parts = re.split(r'^#=== (\w+) ===\n', open(os.path.abspath(__file__), encoding='utf-8').read(), flags=re.M)
    return dict(zip(parts[1::2], parts[2::2]))
def run_one(name, code):
    g = {'__name__': '__main__', '__file__': os.path.abspath(__file__)}
    try:
        exec(compile(code, 'browser_smoke:' + name, 'exec'), g)
    except SystemExit as e:
        return e.code if isinstance(e.code, int) else (0 if e.code is None else 1)
    return 0
def main():
    secs = sections(); names = sys.argv[1:] or DEFAULT
    bad = [n for n in names if n not in secs]
    if bad: print('تست ناشناخته:', bad, '| موجود:', sorted(secs)); return 2
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765', '--directory', os.path.join(ROOT, 'dist-test')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1); rc = 0
    try:
        for n in names:
            print('==', n); rc |= run_one(n, secs[n])
    finally:
        srv.terminate()
    return rc
if __name__ == '__main__':
    sys.exit(main())

#=== ui_smoke ===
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

#=== journey_smoke ===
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

#=== prefs_ui_smoke ===
from playwright.sync_api import sync_playwright
errs = []; fails = 0
def ev(pg, c): return pg.evaluate("c=>window.__aztaEval(c)", c)
def chk(n, c, info=''):
    global fails
    print(('PASS ' if c else 'FAIL ') + n, info)
    if not c: fails += 1
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'])
    ctx = b.new_context(locale='fa-IR', viewport={'width': 400, 'height': 800}); pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith('http://localhost') else r.abort())
    for attempt in range(3):   # لود نقشه در sandbox گاهی کند است؛ تا ۳ بار تلاش
        try:
            pg.goto('http://localhost:8765/index.html'); pg.wait_for_function("window.__aztaEval&&window.__aztaEval(\"!!(map.getSource('rtw')&&map.getSource('rt'))\")",timeout=45000); pg.wait_for_timeout(500); break
        except Exception:
            if attempt == 2: raise
    ev(pg, "document.querySelector('#perm')&&document.querySelector('#perm').remove()")
    chk('personal section present', pg.evaluate("!!document.querySelector('#pz')"))
    ev(pg, "AztaApp.go(ST.findIndex(s=>s[0]==='تجریش'),ST.findIndex(s=>s[0]==='قیطریه'))"); pg.wait_for_timeout(500)
    chk('history recorded', pg.evaluate("JSON.parse(localStorage.getItem('azta:prefs:v1')).hist.length")==1)
    pg.evaluate("[...document.querySelectorAll('#pz button')].find(b=>b.textContent==='ثبت از مقصد').click()"); pg.wait_for_timeout(200)
    pg.evaluate("[...document.querySelectorAll('#pz button')].find(b=>b.textContent.startsWith('افزودن مقصد')).click()"); pg.wait_for_timeout(200)
    s = pg.evaluate("JSON.parse(localStorage.getItem('azta:prefs:v1'))")
    chk('home + favourite saved', s['home'] and s['home']['n']=='قیطریه' and len(s['fav'])==1)
    pg.evaluate("[...document.querySelectorAll('#setm button')].find(b=>b.textContent==='بزرگ‌تر').click()")
    pg.evaluate("[...document.querySelectorAll('#setm [aria-label=\"کنتراست بالا\"] button')].find(b=>b.textContent==='روشن').click()")
    chk('font scale + high contrast applied', pg.evaluate("[getComputedStyle(document.documentElement).getPropertyValue('--fs').trim(),document.documentElement.classList.contains('hc')]")==['1.5',True])
    pg.reload(); pg.wait_for_timeout(2500)
    chk('persist after reload', pg.evaluate("[document.documentElement.classList.contains('hc'),document.querySelector('#pz').textContent.includes('قیطریه')]")==[True,True])
    chk('no unnamed controls', pg.evaluate("[...document.querySelectorAll('button,input,select')].filter(e=>!(e.getAttribute('aria-label')||e.textContent||e.placeholder||e.title||'').trim()).length")==0)
    pg.evaluate("window.confirm=()=>true;[...document.querySelectorAll('#setm button')].find(b=>b.textContent==='پاک‌کردن همه').click()")
    chk('clear all', pg.evaluate("localStorage.getItem('azta:prefs:v1')===null"))
    b.close()
print('PAGE ERRORS:', errs or 'none'); raise SystemExit(1 if fails or errs else 0)

#=== street_ui_smoke ===
import json
from playwright.sync_api import sync_playwright
def ev(pg, c): return pg.evaluate("c=>window.__aztaEval(c)", c)
def enc(pts):
    out='';la=lo=0
    def e(v):
        v=~(v<<1) if v<0 else v<<1; o=''
        while v>=32: o+=chr((32|(v&31))+63); v>>=5
        return o+chr(v+63)
    for x,y in pts:
        a,b=round(y*1e6),round(x*1e6); out+=e(a-la)+e(b-lo); la,lo=a,b
    return out
fails=0
def chk(n,c,i=''):
    global fails; print(('PASS ' if c else 'FAIL ')+n,i); fails+= (not c)
shape=[(51.4335,35.8046),(51.435,35.806),(51.44,35.8)]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']); pg = b.new_context(locale='fa-IR', service_workers='block', viewport={'width':400,'height':800}).new_page()
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
    pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://localhost') else r.abort())
    def city(r):
        r.fulfill(json=dict(json.loads(open('dist-test/data/tehran.json',encoding='utf8').read()),services={'street':{'type':'valhalla','url':'http://localhost:8002'}}))
    pg.route('**/data/tehran.json',city)
    pg.route('http://localhost:8002/route',lambda r:r.fulfill(json={'trip':{'summary':{'length':3.0,'time':2400},'legs':[{'shape':enc(shape)}]}},headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'}) if r.request.method=='POST' else r.fulfill(status=204,headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST'}))
    for attempt in range(3):   # لود نقشه در sandbox گاهی کند است؛ تا ۳ بار تلاش
        try:
            pg.goto('http://localhost:8765/index.html'); pg.wait_for_function("window.__aztaEval&&window.__aztaEval(\"!!(map.getSource('rtw')&&map.getSource('rt'))\")",timeout=45000); pg.wait_for_timeout(500); break
        except Exception:
            if attempt == 2: raise
    ev(pg,"document.querySelector('#perm')&&document.querySelector('#perm').remove()")
    ev(pg,"O=ST.findIndex(s=>s[0]==='تجریش');D=ST.findIndex(s=>s[0]==='قیطریه');mmMode='walk';plan()"); 
    try: pg.wait_for_function("window.__aztaEval('mmAlt[0]&&mmAlt[0].estimated===false')",timeout=30000)
    except Exception: pass
    r=ev(pg,"({m:Math.round(mmAlt[0].distanceM),est:mmAlt[0].estimated,pts:mmAlt[0].legs[0].coords.length,src:map.getSource('rt').serialize().data.features.some(f=>f.geometry.coordinates.length===3)})")
    chk('walk leg replaced by street geometry',r['m']==3000 and r['pts']==3 and r['est']==False,r)
    b.close()
print('PAGE ERRORS:',errs or 'none'); raise SystemExit(1 if fails or errs else 0)

#=== offline_ui_smoke ===
from playwright.sync_api import sync_playwright
fails=0
def chk(n,c,i=''):
    global fails; print(('PASS ' if c else 'FAIL ')+n,i); fails+=(not c)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']); pg=b.new_page(locale='fa-IR', viewport={'width':400,'height':800}); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)[:200])); pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://localhost') else r.abort())
    pg.goto('http://localhost:8765/index.html'); pg.wait_for_timeout(2500)
    pg.evaluate("document.querySelector('#perm')&&document.querySelector('#perm').remove()")
    pg.evaluate("new Promise(r=>{const q=indexedDB.open('mt',1);q.onsuccess=()=>{const t=q.result.transaction('t','readwrite');t.objectStore('t').put(new ArrayBuffer(2048),'1/1/1');t.oncomplete=()=>r()}})")
    pg.evaluate("document.querySelector('#ofl').click()"); pg.wait_for_timeout(800)
    t=pg.evaluate("document.querySelector('#offinfo').textContent"); chk('size estimate + stored shown','کاشی' in t and 'برآوردی' in t,t[:120])
    pg.evaluate("window.confirm=()=>true;[...document.querySelectorAll('#offm button')].find(x=>x.textContent.startsWith('حذف')).click()"); pg.wait_for_timeout(800)
    n=pg.evaluate("new Promise(r=>{const q=indexedDB.open('mt',1);q.onsuccess=()=>{const c=q.result.transaction('t').objectStore('t').count();c.onsuccess=()=>r(c.result)}})"); chk('delete clears tiles',n==0,n)
    b.close()
print('PAGE ERRORS:',errs or 'none'); raise SystemExit(1 if fails or errs else 0)

#=== extras_ui_smoke ===
import json
from playwright.sync_api import sync_playwright
def ev(pg,c): return pg.evaluate("c=>window.__aztaEval(c)",c)
fails=0
def chk(n,c,i=''):
    global fails; print(('PASS ' if c else 'FAIL ')+n,i); fails+=(not c)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']); pg = b.new_context(locale='fa-IR', service_workers='block', viewport={'width':400,'height':800}).new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
    pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://localhost') else r.abort())
    def city(r):
        d=json.loads(open('dist-test/data/tehran.json',encoding='utf8').read()); d['metro']['stations'][0]['facilities']={'elevator':True,'wheelchair':None,'toilet':False,'parking':None};d['metro']['stations'][0]['facilitiesMeta']={'status':'reported_unverified','verified':False,'source':'منبع آزمون','source_url':'https://example.org/s','license':'ODbL-1.0','retrieved_on':'2026-12-03'}; d['metro']['stations'][0]['entrances']=[{'n':'<b>ورودی</b> شمالی','lat':35.8,'lon':51.43}]; r.fulfill(json=d)
    pg.route('**/data/tehran.json',city)
    for attempt in range(3):   # لود نقشه در sandbox گاهی کند است؛ تا ۳ بار تلاش
        try:
            pg.goto('http://localhost:8765/index.html'); pg.wait_for_function("window.__aztaEval&&window.__aztaEval(\"!!(map.getSource('rtw')&&map.getSource('rt'))\")",timeout=45000); pg.wait_for_timeout(500); break
        except Exception:
            if attempt == 2: raise
    ev(pg,"document.querySelector('#perm')&&document.querySelector('#perm').remove()")
    ev(pg,"selectSt(0)"); pg.wait_for_timeout(800)
    chk('profile button appears',pg.evaluate("!!document.querySelector('#stbtn')"))
    pg.evaluate("document.querySelector('#stbtn').click()"); pg.wait_for_timeout(300)
    t=pg.evaluate("document.querySelector('#stpb').innerHTML")
    chk('true shown as reported, false as unverified claim, null as unknown, wheelchair unknown, html escaped','آسانسور: <b>دارد (طبق منبع)</b>' in t and 'ندارد (ادعای تأییدنشده‌ی منبع)' in t and 'پارکینگ خودرو: <b>نامعلوم</b>' in t and 'دسترسی ویلچر: <b>نامعلوم</b>' in t and '&lt;b&gt;' in t)
    chk('source, license and "not verified" disclosure shown','منبع آزمون' in t and 'ODbL-1.0' in t and 'تأیید میدانی نشده' in t and 'گزارش مخزن عمومی، تأییدنشده' in t and 'https://example.org/s' in t)
    pg.evaluate("document.querySelector('#stpx').click()")
    ev(pg,"selectSt(null)") if False else None
    ev(pg,"sel=null;O=ST.findIndex(s=>s[0]==='تجریش');D=ST.findIndex(s=>s[0]==='قیطریه');mmMode='combined';plan()"); pg.wait_for_timeout(1200)
    chk('eco estimate labelled',pg.evaluate("(document.querySelector('#eco')||{textContent:''}).textContent.includes('تخمینی')"))
    b.close()
print('PAGE ERRORS:',errs or 'none'); raise SystemExit(1 if fails or errs else 0)

#=== viz_ui_smoke ===
from playwright.sync_api import sync_playwright
def ev(pg,c): return pg.evaluate("c=>window.__aztaEval(c)",c)
fails=0
def chk(n,c,i=''):
    global fails; print(('PASS ' if c else 'FAIL ')+n,i); fails+=(not c)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']); pg=b.new_page(locale='fa-IR', viewport={'width':400,'height':800}); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)[:200])); pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://localhost') else r.abort())
    for attempt in range(3):   # لود نقشه در sandbox گاهی کند است؛ تا ۳ بار تلاش
        try:
            pg.goto('http://localhost:8765/index.html'); pg.wait_for_function("window.__aztaEval&&window.__aztaEval(\"!!(map.getSource('rtw')&&map.getSource('rt'))\")",timeout=45000); pg.wait_for_timeout(500); break
        except Exception:
            if attempt == 2: raise
    pg.evaluate("document.querySelector('#perm')&&document.querySelector('#perm').remove()")
    pg.evaluate("document.querySelector('#densbtn').click()"); pg.wait_for_timeout(500)
    chk('density on, labelled estimate',ev(pg,"[map.getLayoutProperty('dens','visibility'),document.querySelector('#densb').textContent.includes('تخمینی')]")==['visible',True])
    pg.evaluate("document.querySelector('#densbtn').click()"); chk('density off',ev(pg,"map.getLayoutProperty('dens','visibility')")=='none')
    ev(pg,"O=ST.findIndex(s=>s[0]==='تجریش');D=ST.findIndex(s=>s[0]==='قیطریه');mmMode='combined';plan()"); pg.wait_for_timeout(1200)
    chk('animation button present',pg.evaluate("!!document.querySelector('#animbtn')"))
    pg.evaluate("document.querySelector('#animbtn').click()"); pg.wait_for_timeout(1500)
    n=pg.evaluate("window.__aztaEval(\"map.getSource('anim').serialize().data.features.length\")"); chk('animated marker moving',n==1,n)
    pg.evaluate("document.documentElement.classList.add('rm');document.querySelector('#animbtn').click()"); pg.wait_for_timeout(500)
    chk('reduced motion: no marker',pg.evaluate("window.__aztaEval(\"map.getSource('anim').serialize().data.features.length\")")==0)
    pg.evaluate("document.querySelector('#ofl').click()"); pg.wait_for_timeout(400); chk('custom region button',pg.evaluate("!!document.querySelector('#offregion')"))
    b.close()
print('PAGE ERRORS:',errs or 'none'); raise SystemExit(1 if fails or errs else 0)

#=== xss_smoke ===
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

#=== bus_ui_smoke ===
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

#=== companion_ui_smoke ===
"""همراه سفر: پیش‌فرض بسته (فقط دکمه)، با لمس باز می‌شود، با شروع مسیر خودکار باز نمی‌شود."""
import sys
from playwright.sync_api import sync_playwright
def ev(pg, c): return pg.evaluate("c=>window.__aztaEval(c)", c)
fails = 0
def chk(n, c, i=''):
    global fails; print(('PASS ' if c else 'FAIL ') + n, i); fails += (not c)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox']); pg = b.new_context(locale='fa-IR', service_workers='block', viewport={'width': 400, 'height': 800}).new_page()
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith('http://localhost') else r.abort())
    pg.goto('http://localhost:8765/index.html'); pg.wait_for_function("window.__aztaEval&&window.__aztaEval(\"!!map.getSource('rt')\")", timeout=90000); pg.wait_for_timeout(800)
    ev(pg, "document.querySelector('#perm')&&document.querySelector('#perm').remove()")
    ev(pg, "O=0;D=ST.length-1;mmMode='combined';plan()"); pg.wait_for_timeout(1200)
    q = lambda s: pg.evaluate(f"document.querySelectorAll('{s}').length")
    chk('toggle button present', q('#tc-slot [data-tc=toggle]') == 1)
    chk('collapsed by default (aria-expanded=false)', pg.evaluate("document.querySelector('#tc-slot [data-tc=toggle]').getAttribute('aria-expanded')") == 'false')
    chk('no suggestions visible before tap', q('#tc-slot .tc-mc') == 0)
    pg.evaluate("document.querySelector('#tc-slot [data-tc=toggle]').click()"); pg.wait_for_timeout(500)
    chk('tap opens suggestions', q('#tc-slot .tc-mc') > 0 and pg.evaluate("document.querySelector('#tc-slot [data-tc=toggle]').getAttribute('aria-expanded')") == 'true', q('#tc-slot .tc-mc'))
    pg.evaluate("document.querySelector('#tc-slot [data-tc=toggle]').click()"); pg.wait_for_timeout(400)
    chk('tap again collapses', q('#tc-slot .tc-mc') == 0)
    # --- جلد و پخش‌کننده (داده‌ی پیش‌فرض audio ندارد، پس دکمه‌ی پخش نباید باشد) ---
    pg.evaluate("document.querySelector('#tc-slot [data-tc=toggle]').click()"); pg.wait_for_timeout(400)
    chk('items without audio have no play button', q('#tc-slot .tc-pb') == 0)
    chk('items without audio keep platform link', q('#tc-slot .tc-lk') > 0)
    chk('cover tiles have no gradient', pg.evaluate("[...document.querySelectorAll('.tc-cv')].every(e=>!/gradient/.test(getComputedStyle(e).backgroundImage))"))
    chk('player bar hidden until something plays', pg.evaluate("!document.querySelector('.tc-bar')||!document.querySelector('.tc-bar').classList.contains('on')"))
    pg.evaluate("document.querySelector('#tc-slot [data-tc=toggle]').click()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('#go').click()"); pg.wait_for_timeout(800)
    chk('starting the ride does NOT pop up suggestions', q('.tc-pop') == 0)
    chk('no page errors', not errs, errs)
    b.close()
sys.exit(1 if fails else 0)

#=== home_ui_smoke ===
"""صفحه‌ی اصلی: میانبرها، دکمه‌ی اشتراک مسیر، باز کردن لینک اشتراک، هشدار نزدیک‌شدن به پیاده‌شدن."""
import sys, json
from playwright.sync_api import sync_playwright
def ev(pg, c): return pg.evaluate("c=>window.__aztaEval(c)", c)
fails = 0
def chk(n, c, i=''):
    global fails; print(('PASS ' if c else 'FAIL ') + n, i); fails += (not c)
BASE = 'http://localhost:8765/index.html'
def boot(ctx, url):
    pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith('http://localhost') else r.abort())
    pg.goto(url); pg.wait_for_function("window.__aztaEval&&window.__aztaEval(\"!!map.getSource('rt')\")", timeout=90000); pg.wait_for_timeout(1500)
    ev(pg, "document.querySelector('#perm')&&document.querySelector('#perm').remove()")
    return pg, errs
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'])
    ctx = b.new_context(locale='fa-IR', service_workers='block', viewport={'width': 400, 'height': 800})
    ctx.grant_permissions([], origin='http://localhost:8765')
    pg, errs = boot(ctx, BASE)
    q = lambda s: pg.evaluate(f"document.querySelectorAll('{s}').length")
    txt = lambda: pg.evaluate("[...document.querySelectorAll('#qk .qkb')].map(b=>b.textContent)")
    chk('quick row exists and visible', q('#qk') == 1 and pg.evaluate("!document.querySelector('#qk').hidden"))
    t = txt(); chk('nearest-station chip present', any('نزدیک‌ترین' in x for x in t), t)
    chk('setup chip when no home/work', any('تعیین خانه' in x for x in t), t)
    # خانه و کار و تاریخچه از prefs
    pg.evaluate("""localStorage.setItem('azta:prefs:v1', JSON.stringify({v:1,home:{n:'خانه‌ی تست',la:35.70,lo:51.40},work:null,fav:[],hist:[{a:{n:'الف',la:35.7,lo:51.33},b:{n:'ب',la:35.75,lo:51.45},t:1}],saved:[],a11y:{fs:1,hc:false,rm:false}}))""")
    pg.wait_for_timeout(900)
    t = txt(); chk('home chip appears from prefs', any('خانه: خانه‌ی تست' in x for x in t), t)
    chk('last-route chip appears', any('آخرین مسیر: ب' in x for x in t), t)
    pg.evaluate("[...document.querySelectorAll('#qk .qkb')].find(b=>b.textContent.startsWith('خانه')).click()"); pg.wait_for_timeout(1500)
    chk('home chip sets destination', ev(pg, "D!=null"))
    chk('chips hidden once destination set', pg.evaluate("document.querySelector('#qk').hidden"))
    # اشتراک
    ev(pg, "O=0;D=ST.length-1;OP=null;DP=null;mmMode='combined';plan()"); pg.wait_for_timeout(1200)
    chk('share button injected in route panel', q('#shr') == 1)
    pg.evaluate("window.__u=null;navigator.share=async(d)=>{window.__u=d.url};0")
    pg.evaluate("document.querySelector('#shr').click()"); pg.wait_for_timeout(400)
    url = pg.evaluate("window.__u"); chk('share builds o/d link', bool(url) and 'o=' in url and 'd=' in url, url)
    chk('no extra share button after re-render', q('#shr') == 1)
    # باز کردن لینک
    if url:
        pg2, errs2 = boot(ctx, url)
        pg2.wait_for_timeout(2500)
        chk('shared link plans a route', ev(pg2, "O!=null&&D!=null"))
        chk('o/d stripped from URL', 'o=' not in pg2.url and 'd=' not in pg2.url, pg2.url)
        chk('no page errors (link)', not errs2, errs2)
        pg3, errs3 = boot(ctx, BASE + '?o=48.8,2.3&d=48.9,2.4'); pg3.wait_for_timeout(1500)
        chk('out-of-city link ignored', ev(pg3, "O==null&&D==null"))
        pg4, errs4 = boot(ctx, BASE + '?o=zz&d=<script>'); pg4.wait_for_timeout(1000)
        chk('garbage link ignored', ev(pg4, "O==null&&D==null") and not errs4, errs4)
    # دکمه‌ی همراه سفر کنار «شروع»
    chk('companion button next to start', q('#cmpb') == 1)
    pg.evaluate("document.querySelector('#cmpb').click()"); pg.wait_for_timeout(600)
    chk('companion overlay opens from button', pg.evaluate("!!document.querySelector('.tc-ov, #tc-ov, [class*=tc-ov]')"))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    # کشیدن پنل از هر نقطه: در حالت کامل، کشیدن روی محتوا باید پنل را پایین بیاورد
    ev(pg, "snap('full')"); pg.wait_for_timeout(600)
    box = pg.evaluate("(()=>{const r=document.querySelector('#sc').getBoundingClientRect();return [r.left+r.width/2,r.top+60]})()")
    pg.mouse.move(box[0], box[1]); pg.mouse.down(); pg.mouse.move(box[0], box[1] + 60, steps=4); pg.mouse.move(box[0], box[1] + 260, steps=8); pg.mouse.up(); pg.wait_for_timeout(700)
    chk('drag on content (not header) lowers a full sheet', ev(pg, "ss") != 'full', ev(pg, "ss"))
    # بازشدن همراه سفر پنل را کامل می‌کند و همه‌ی دکمه‌ها با اسکرول قابل‌دسترس‌اند
    pg.set_viewport_size({'width': 375, 'height': 764}); pg.wait_for_timeout(400)
    ev(pg, "snap('half')"); pg.wait_for_timeout(500)
    tg = pg.evaluate("!!document.querySelector('#tc-slot [data-tc=toggle]')")
    if tg:
        pg.evaluate("document.querySelector('#tc-slot [data-tc=toggle]').click()"); pg.wait_for_timeout(900)
        chk('expanding companion opens the sheet fully', ev(pg, "ss") == 'full', ev(pg, "ss"))
    pg.evaluate("document.querySelector('#sheet').scrollTop=99999"); pg.wait_for_timeout(300)
    low = pg.evaluate("""(()=>{const vh=innerHeight;return [...document.querySelectorAll('#sheet button')].filter(e=>e.offsetParent).map(e=>e.getBoundingClientRect().bottom).reduce((a,b)=>Math.max(a,b),0)<=vh+0.5})()""")
    chk('lowest sheet button is inside the screen after scrolling', low)
    pg.evaluate("document.querySelector('#sheet').scrollTop=0")
    # هشدار نزدیک‌شدن
    ev(pg, "O=0;D=ST.length-1;mmMode='metro';plan()"); pg.wait_for_timeout(1000)
    pg.evaluate("document.querySelector('#go').click()"); pg.wait_for_timeout(600)
    pg.evaluate("window.__vib=[];navigator.vibrate=(x)=>{window.__vib.push(x);return true};0")
    ev(pg, "(()=>{const L=J.legs.find(jTr);rp=L.e-3;navBar();rp=L.e-2;navBar();rp=L.e-2;navBar();rp=L.e-1;navBar()})()")
    v = pg.evaluate("window.__vib"); chk('vibration alerts fire once at 2 and once at 1 stops', len(v) == 2, v)
    chk('no page errors', not errs, errs)
    b.close()
sys.exit(1 if fails else 0)

#=== robustness_smoke ===
"""پایداری: برنامه در شرایط بد (نبود مجوز GPS/دوربین، localStorage خراب، بدون speechSynthesis، قطع شبکه) باید بالا بیاید و خطای صفحه/promise رد‌شده‌ی مدیریت‌نشده نداشته باشد.
اجرا روی dist-test با سرور 8765 (run_browser_tests.py)."""
import sys, time
from playwright.sync_api import sync_playwright
URL='http://localhost:8765/index.html'
fails=0
def run(name, ctx_kw={}, init=None, actions=None):
    perr=[]; rej=[]
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
        ctx=b.new_context(locale='fa-IR', viewport={'width':400,'height':800},**ctx_kw); pg=ctx.new_page()
        pg.on('pageerror',lambda e: perr.append(str(e)[:160]))
        pg.on('console',lambda m: rej.append(m.text[:160]) if 'UNHANDLED' in m.text else None)
        pg.add_init_script("window.addEventListener('unhandledrejection',e=>console.error('UNHANDLED '+String(e.reason).slice(0,120)))")
        if init: pg.add_init_script(init)
        pg.goto(URL)
        booted=False
        for _ in range(90):
            pg.wait_for_timeout(500)
            try:
                if pg.evaluate("window.__aztaEval?window.__aztaEval('!!map.getSource(\"rt\")'):false"): booted=True; break
            except Exception: pass
        pg.wait_for_timeout(500)
        ev=lambda c: pg.evaluate("c=>window.__aztaEval&&window.__aztaEval(c)",c)
        res=['BOOTED='+str(booted)]
        if actions and booted: res+=actions(pg,ev)
        pg.wait_for_timeout(1500); b.close()
    global fails
    ok=not perr and not rej and booted; fails+=(not ok)
    print(('PASS ' if ok else 'FAIL ')+name, 'pageerrors=',perr, 'unhandled=',rej, res or '')
def gps_ar(pg,ev):
    out=[]
    for sel in ('#gps','#arb','#fol'):
        try: pg.click(sel,timeout=2000)
        except Exception as e: out.append(sel+':noclick'); continue
        pg.wait_for_timeout(1500)
    out.append('toast='+str(pg.evaluate("document.querySelector('#toast')&&document.querySelector('#toast').textContent")))
    return out
def routes_all(pg,ev):
    for m in ('metro','brt','bus','combined','walk','bike'):
        ev(f"O=0;D=ST.length-1;mmMode='{m}';plan()"); pg.wait_for_timeout(500)
    ev("document.querySelector('#go')&&document.querySelector('#go').click()"); pg.wait_for_timeout(500)
    return ['ride='+str(ev('ride'))]
run('baseline, all routes', actions=routes_all)
run('geolocation denied + camera denied (GPS/AR/follow)', ctx_kw={'permissions':[]}, actions=gps_ar)
run('localStorage/indexedDB throwing (private mode)', init="Storage.prototype.setItem=function(){throw new DOMException('quota','QuotaExceededError')};Storage.prototype.getItem=function(){throw new DOMException('denied','SecurityError')};", actions=routes_all)
run('speechSynthesis missing', init="delete window.speechSynthesis;", actions=routes_all)
def go_offline(pg,ev):
    pg.context.set_offline(True); pg.wait_for_timeout(500); r=routes_all(pg,ev)
    ev("map.panBy([200,100],{duration:0});map.zoomTo(13,{duration:0})"); pg.wait_for_timeout(1500); return r
run('network lost after load (offline mid-session)', actions=go_offline)

sys.exit(1 if fails else 0)

#=== a11y_audit ===
"""ممیزی خودکار (نه جایگزین ممیزی انسانی/دستگاه واقعی): کنتراست متن (WCAG AA 4.5) و اندازه‌ی هدف لمسی (حداقل 44 پیکسل) در حالت عادی و کنتراست بالا."""
import json, sys
from playwright.sync_api import sync_playwright
JS = """() => {
 const lum=c=>{const [r,g,b]=c.map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b};
 const parse=s=>{const m=s.match(/rgba?\\(([^)]+)\\)/);if(!m)return null;const p=m[1].split(',').map(Number);return {c:p.slice(0,3),a:p[3]===undefined?1:p[3]}};
 const bg=e=>{while(e){const p=parse(getComputedStyle(e).backgroundColor);if(p&&p.a>.9)return p.c;e=e.parentElement}return [255,255,255]};
 const bad=[],small=[];
 document.querySelectorAll('button,a,input,[role=button],h1,h2,h3,p,span,label,small,li,b').forEach(e=>{
  const r=e.getBoundingClientRect(); if(!r.width||!r.height||getComputedStyle(e).visibility==='hidden'||getComputedStyle(e).display==='none')return;
  if(/^(BUTTON|A|INPUT)$/.test(e.tagName)||e.getAttribute('role')==='button'){ if(r.width<44||r.height<44) small.push((e.id||e.className||e.tagName)+':'+Math.round(r.width)+'x'+Math.round(r.height)); }
  if(!(e.textContent||'').trim()||e.children.length>0&&e.tagName!=='BUTTON')return;
  const fg=parse(getComputedStyle(e).color); if(!fg)return; const L1=lum(fg.c),L2=lum(bg(e)),cr=(Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);
  const fs=parseFloat(getComputedStyle(e).fontSize),bold=+getComputedStyle(e).fontWeight>=700,need=(fs>=24||(fs>=18.66&&bold))?3:4.5;
  if(cr<need)bad.push((e.id||e.className||e.tagName)+' '+cr.toFixed(2)+' '+(e.textContent||'').trim().slice(0,18));
 });
 return {bad:[...new Set(bad)].slice(0,25),small:[...new Set(small)].slice(0,25)};}"""
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox']); pg = b.new_page(locale='fa-IR', viewport={'width': 400, 'height': 800})
    pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith('http://localhost') else r.abort())
    pg.goto('http://localhost:8765/index.html'); pg.wait_for_function("window.__aztaEval&&window.__aztaEval(\"!!map.getSource('rt')\")", timeout=30000); pg.wait_for_timeout(800)
    pg.evaluate("document.querySelector('#perm')&&document.querySelector('#perm').remove()")
    for name, cls in (('normal', ''), ('high-contrast', 'hc')):
        pg.evaluate("c=>{document.documentElement.className=c}", cls); pg.wait_for_timeout(300); r = pg.evaluate(JS)
        print(name, 'contrast failures:', len(r['bad']), 'small targets:', len(r['small'])); print(' ', r['bad'][:12]); print(' ', r['small'][:12])
    b.close()

#=== assistant_ui_smoke ===
import json
from playwright.sync_api import sync_playwright
def ev(pg,c): return pg.evaluate("c=>window.__aztaEval(c)",c)
fails=0
def chk(n,c,i=''):
    global fails; print(('PASS ' if c else 'FAIL ')+n,i); fails+=(not c)
SNOW={'elevation':1900,'current':{'temperature_2m':-2,'weather_code':73},'daily':{'time':['2026-12-22','2026-12-23','2026-12-24'],'weather_code':[73,73,3],'temperature_2m_max':[1,0,5],'temperature_2m_min':[-6,-7,-2],'precipitation_sum':[4,6,0],'snowfall_sum':[5,6,0],'precipitation_probability_max':[80,90,10],'wind_gusts_10m_max':[40,45,20]}}
PHOTON={'features':[{'geometry':{'coordinates':[51.41,35.72]},'properties':{'name':'ولیعصر','street':'خیابان ولیعصر','housenumber':'120','city':'تهران'}},{'geometry':{'coordinates':[51.42,35.73]},'properties':{'name':'ولیعصر','city':'تهران'}}]}
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']); ctx=b.new_context(locale='fa-IR', service_workers='block', viewport={'width':400,'height':800}); pg=ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
    pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://localhost') else r.abort())
    pg.route('https://api.open-meteo.com/**',lambda r:r.fulfill(json=SNOW))
    pg.route('https://photon.komoot.io/**',lambda r:r.fulfill(json=PHOTON))
    pg.add_init_script("""window.SpeechRecognition=window.webkitSpeechRecognition=class{constructor(){this.lang='';}start(){setTimeout(()=>{const mk=t=>({transcript:t});const a=[mk('برو به میدان فرادی'),mk('برو به میدان آزادی')];const r=a;r.isFinal=true;this.onresult&&this.onresult({results:[r]});this.onend&&this.onend();},50)}abort(){}};""")
    for attempt in range(3):
        try:
            pg.goto('http://localhost:8765/index.html'); pg.wait_for_function("window.__aztaEval&&window.__aztaEval(\"!!(map.getSource('rtw')&&map.getSource('rt'))\")",timeout=45000); pg.wait_for_timeout(600); break
        except Exception:
            if attempt == 2: raise
    ev(pg,"document.querySelector('#perm')&&document.querySelector('#perm').remove()")
    pg.wait_for_function("!!document.querySelector('#asb')",timeout=15000)
    chk('assistant icon is a small button next to search',pg.evaluate("(()=>{const b=document.querySelector('#asb');return !!b&&b.closest('#top')&&b.getAttribute('aria-label')&&b.querySelector('svg')&&!/[\\u{1F300}-\\u{1FAFF}]/u.test(b.textContent)})()"))
    chk('panel is closed and does nothing until tapped',pg.evaluate("!document.querySelector('#asx').classList.contains('on')"))
    pg.click('#asb'); pg.wait_for_timeout(400)
    chk('panel opens as a labelled dialog',pg.evaluate("(()=>{const d=document.querySelector('#asx');return d.classList.contains('on')&&d.getAttribute('role')==='dialog'&&!!document.querySelector('.as-q').getAttribute('aria-label')})()"))
    pg.fill('.as-q','برو میدان ازادی'); pg.keyboard.press('Enter'); pg.wait_for_timeout(1800)
    chk('typed Persian destination (misspelled) sets the route destination',ev(pg,"D!=null&&ST[D][0].includes('آزادی')"),ev(pg,"D!=null?ST[D][0]:null"))
    chk('panel steps aside after applying the route',pg.evaluate("!document.querySelector('#asx').classList.contains('on')"))
    pg.click('#asb'); pg.wait_for_timeout(300)
    pg.fill('.as-q','فردا با ماشین میخوام برم مشهد'); pg.keyboard.press('Enter'); pg.wait_for_timeout(2500)
    t=pg.evaluate("document.querySelector('.as-log').innerText")
    chk('intercity car trip: weather, snow alert and chains + inspection checklist',('برف' in t) and ('زنجیر' in t) and ('معاینه' in t) and ('Open-Meteo' in t),t[-300:])
    chk('intercity trip does not move the city route',ev(pg,"ST[D][0].includes('آزادی')"))
    pg.evaluate("document.querySelector('.as-it').click()"); pg.wait_for_timeout(100)
    chk('checklist item can be ticked',pg.evaluate("document.querySelector('.as-it').getAttribute('aria-checked')==='true'"))
    pg.fill('.as-q','آزادی'); pg.keyboard.press('Enter'); pg.wait_for_timeout(1500)
    chk('ambiguous name asks instead of guessing',pg.evaluate("document.querySelectorAll('.as-cd').length>=2"))
    pg.fill('.as-q','خیابان ولیعصر پلاک ۱۲۰'); pg.keyboard.press('Enter'); pg.wait_for_timeout(2000)
    chk('address is found through the geocoder and needs confirmation',pg.evaluate("document.querySelectorAll('.as-cd').length>=1"))
    pg.evaluate("[...document.querySelectorAll('.as-cd')].pop().click()"); pg.wait_for_timeout(1500)
    chk('confirmed address becomes an exact destination point',ev(pg,"DP!=null"),ev(pg,"JSON.stringify(DP)"))
    pg.click('#asb'); pg.wait_for_timeout(300)
    pg.click('.as-mic'); pg.wait_for_timeout(2500)
    chk('voice: best recognition alternative is used',ev(pg,"D!=null&&ST[D][0].includes('آزادی')&&DP==null"),ev(pg,"D!=null?ST[D][0]:null"))
    pg.click('#asb'); pg.wait_for_timeout(300)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    chk('Escape closes the panel',pg.evaluate("!document.querySelector('#asx').classList.contains('on')"))
    b.close()
print('PAGE ERRORS:',errs or 'none'); raise SystemExit(1 if fails or errs else 0)

