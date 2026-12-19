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
