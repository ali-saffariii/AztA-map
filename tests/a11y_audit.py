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
