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
