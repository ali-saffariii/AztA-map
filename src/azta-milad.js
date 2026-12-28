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
let card,view,input,blob;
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
function confirm(){ open(); }
function url(){ if(!window.AZTA_MILAD)return AztaMilad.src; return blob=blob||URL.createObjectURL(new Blob([window.AZTA_MILAD],{type:'text/html'})) }
function open(){
 if(view)return;
 view=el('div','position:fixed;inset:0;z-index:10000;background:var(--bg,#414B69)');
 const f=el('iframe','width:100%;height:100%;border:0');f.title='برج میلاد';f.src=url();
 view.append(f);document.body.append(view);
}
/* با بستن، iframe حذف می‌شود و حافظه‌ی مدل آزاد می‌شود */
function close(){view?.remove();view=null}
function attach(sel){
 input=typeof sel==='string'?document.querySelector(sel):sel;
 if(!input)return console.warn('AztaMilad: کادر جست‌وجو پیدا نشد',sel);
 input.addEventListener('input',suggest);input.addEventListener('focus',suggest);
 input.addEventListener('keydown',e=>{if(e.key==='Enter'&&match(input.value)){e.preventDefault();hide();confirm()}});
}
window.AztaMilad={src:'./milad.html',match,attach,confirm,open,close};
})();
