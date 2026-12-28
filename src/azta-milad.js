/* ازتا × برج میلاد: جست‌وجو ← تأیید ← باز شدن محیط برج
   استفاده:
     <script src="azta-milad.js"></script>
     <script>AztaMilad.attach('#search');</script>   // سلکتور کادر جست‌وجوی ازتا
   فایل milad-voxel-walk.html باید کنار همین فایل باشد (یا مسیرش را در AztaMilad.src بگذارید). */
(()=>{
const norm=q=>String(q||'').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\u200c\s]+/g,' ').trim().toLowerCase();
const match=q=>/برج ?میل|^میلاد|milad ?tower|borj[- ]?e? ?milad/.test(norm(q));
const el=(tag,css,text)=>{const e=document.createElement(tag);e.style.cssText=css;if(text)e.textContent=text;if(tag==='button')e.type='button';return e};
const BTN='border:0;border-radius:22px;padding:11px 18px;font:inherit;cursor:pointer;';
let card,sheet,view,input,blobs={};
const hide=()=>{card?.remove();card=null};
function suggest(){
 if(!match(input.value))return hide();
 if(card)return;
 card=el('button','position:fixed;z-index:9998;text-align:right;direction:rtl;background:#516089;color:#f9efdc;'+BTN,'برج میلاد · مشاهده‌ی محیط سه‌بعدی');
 const r=input.getBoundingClientRect();
 Object.assign(card.style,{top:r.bottom+6+'px',left:r.left+'px',width:r.width+'px'});
 card.onclick=()=>{hide();input.blur();AztaMilad.confirm()};
 document.body.append(card);
}
function confirm(){
 if(sheet||view)return;
 sheet=el('div','position:fixed;inset:0;z-index:9999;display:grid;place-items:end center;background:#0008;padding:12px;direction:rtl');
 const box=el('div','width:100%;max-width:460px;background:#516089;color:#f9efdc;border-radius:22px;padding:18px;display:grid;gap:10px');
 const yes=el('button',BTN+'background:#ddab70;color:#3e4b6c;font-weight:700','سبک واکسل‌آرت (با گشت داخل برج)');
 const no=el('button',BTN+'background:transparent;color:#f9efdc','انصراف');
 yes.onclick=()=>{sheet.remove();sheet=null;open('voxel')};
 const vec=el('button',BTN+'background:#f9efdc;color:#3e4b6c;font-weight:700','سبک وکتور ایزومتریک (سبک و سریع)');
 vec.onclick=()=>{sheet.remove();sheet=null;open('vector')};
 no.onclick=()=>{sheet.remove();sheet=null};
 box.append(el('b','font-size:18px','برج میلاد'),el('span','font-size:13px','سبک نمایش را انتخاب کنید.'),yes,vec,no);
 sheet.append(box);document.body.append(sheet);
}
function url(st){const inline=st==='vector'?window.AZTA_MILAD_VEC:window.AZTA_MILAD;if(!inline)return st==='vector'?AztaMilad.vectorSrc:AztaMilad.src;
 return blobs[st]=blobs[st]||URL.createObjectURL(new Blob([inline],{type:'text/html'}))}
function open(style='voxel'){
 if(view)return;
 view=el('div','position:fixed;inset:0;z-index:10000;background:#7483a5');
 const f=el('iframe','width:100%;height:100%;border:0');f.title='برج میلاد';
 const top=el('div','position:absolute;left:10px;top:30%;z-index:1;display:grid;gap:8px;direction:rtl');
 const back=el('button',BTN+'background:#ddab70;color:#3e4b6c;font-weight:700','بازگشت به ازتا'),sw=el('button',BTN+'background:#516089;color:#f9efdc');
 const set=st=>{style=st;f.src=url(st);sw.textContent=st==='vector'?'سبک: وکتور ⇄':'سبک: واکسل ⇄'};
 back.onclick=close;sw.onclick=()=>set(style==='vector'?'voxel':'vector');
 top.append(back,sw);view.append(f,top);document.body.append(view);set(style);
}
/* با بستن، iframe حذف می‌شود و حافظه‌ی مدل آزاد می‌شود */
function close(){view?.remove();view=null}
function attach(sel){
 input=typeof sel==='string'?document.querySelector(sel):sel;
 if(!input)return console.warn('AztaMilad: کادر جست‌وجو پیدا نشد',sel);
 input.addEventListener('input',suggest);input.addEventListener('focus',suggest);
 input.addEventListener('keydown',e=>{if(e.key==='Enter'&&match(input.value)){e.preventDefault();hide();confirm()}});
}
window.AztaMilad={src:'./milad.html',vectorSrc:'./milad-vector.html',match,attach,confirm,open,close};
})();
