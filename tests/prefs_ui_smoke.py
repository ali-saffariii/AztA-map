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
