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
