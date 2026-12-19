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
