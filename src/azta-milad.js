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
let card,sheet,view,input,blob;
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
 const yes=el('button',BTN+'background:#ddab70;color:#3e4b6c;font-weight:700','باز کردن برج میلاد');
 const no=el('button',BTN+'background:transparent;color:#f9efdc','انصراف');
 yes.onclick=()=>{sheet.remove();sheet=null;open()};
 no.onclick=()=>{sheet.remove();sheet=null};
 box.append(el('b','font-size:18px','برج میلاد'),el('span','font-size:13px','محیط سه‌بعدی برج باز می‌شود. ساختن آن چند ثانیه طول می‌کشد.'),yes,no);
 sheet.append(box);document.body.append(sheet);
}
function open(){
 if(view)return;
 view=el('div','position:fixed;inset:0;z-index:10000;background:#7483a5');
 const f=el('iframe','width:100%;height:100%;border:0');f.src=window.AZTA_MILAD?(blob=blob||URL.createObjectURL(new Blob([window.AZTA_MILAD],{type:'text/html'}))):AztaMilad.src;f.title='برج میلاد';
 const back=el('button','position:absolute;left:10px;top:30%;z-index:1;'+BTN+'background:#ddab70;color:#3e4b6c;font-weight:700','بازگشت به ازتا');
 back.onclick=close;view.append(f,back);document.body.append(view);
}
/* با بستن، iframe حذف می‌شود و حافظه‌ی مدل آزاد می‌شود */
function close(){view?.remove();view=null}
function attach(sel){
 input=typeof sel==='string'?document.querySelector(sel):sel;
 if(!input)return console.warn('AztaMilad: کادر جست‌وجو پیدا نشد',sel);
 input.addEventListener('input',suggest);input.addEventListener('focus',suggest);
 input.addEventListener('keydown',e=>{if(e.key==='Enter'&&match(input.value)){e.preventDefault();hide();confirm()}});
}
window.AztaMilad={src:'./milad/index.html',match,attach,confirm,open,close};
})();
