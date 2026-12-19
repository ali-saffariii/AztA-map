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
