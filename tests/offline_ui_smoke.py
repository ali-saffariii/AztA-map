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
