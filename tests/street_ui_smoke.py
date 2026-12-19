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
