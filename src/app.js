const ST=CITYD.ST,ED=CITYD.ED;
'use strict';
const $=s=>document.querySelector(s),nf=n=>Math.round(n).toLocaleString('fa-IR'),pd=n=>String(n).padStart(2,'0').replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
const C=CITYD.C;
const Ic=(p,w=22)=>`<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const IC={loc:'<circle cx="12" cy="12" r="3.5"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',swp:'<path d="M7 4v16M7 20l-3-3M7 20l3-3M17 20V4M17 4l-3 3M17 4l3 3"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',lay:'<path d="M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5"/>',dl:'<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',nav:'<path d="M12 2l7 19-7-4-7 4 7-19z"/>',cmp:'<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>'};
$('#gps').innerHTML=Ic(IC.loc,20);const tb=(id,ic,l)=>{$(id).innerHTML=Ic(ic,20)+'<span>'+l+'</span>'};tb('#fol',IC.nav,'دنبال کردن');tb('#ofl',IC.dl,'نقشه آفلاین');tb('#cmp',IC.cmp,'جهت شمال');tb('#aut','<path d="M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4"/>','تمام‌صفحه خودکار: روشن');
/* ---------- گراف ---------- */
const nm=i=>ST[i][0],adj=ST.map(()=>[]);ED.forEach(([a,b])=>{adj[a].push(b);adj[b].push(a)});
const hav=(a,b,c,d)=>Math.hypot((a-c)*111320,(b-d)*Math.cos(a*Math.PI/180)*111320);
const dst=(i,j)=>hav(ST[i][1],ST[i][2],ST[j][1],ST[j][2]);
const has=(i,l)=>ST[i][3].includes(l);
function term(l,from,cur){let best=cur,bd=-1;const seen=new Set([from,cur]),q=[[cur,0]];while(q.length){const[x,d]=q.shift();if(d>bd){bd=d;best=x}adj[x].forEach(y=>{if(!seen.has(y)&&has(y,l)){seen.add(y);q.push([y,d+1])}})}return best}
/* ---------- زمان‌بندی (تخمینی) ---------- */
const CW=[0,0,0,0,0,12,38,78,96,72,46,40,44,50,52,56,76,97,92,62,36,20,10,0];
const crowdAt=(h,fri)=>CW[h]*(fri?.4:1);
function hw(l,d){const h=d.getHours()+d.getMinutes()/60,fri=d.getDay()===5;if(h<5.5||h>=22.5)return 0;const pk=!fri&&(h>=6.5&&h<9.5||h>=16&&h<20),b=l>=5?1.6:1;return Math.round((fri?11:pk?4.5:8)*b)}
function nextWait(l,d){const h=hw(l,d);if(!h)return null;const m=d.getHours()*60+d.getMinutes()+d.getSeconds()/60-330;return h-(m%h)}
/* ---------- نقشه و کش آفلاین ---------- */
const db=new Promise(r=>{try{const q=indexedDB.open('mt',1);q.onupgradeneeded=()=>q.result.createObjectStore('t');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch{r(null)}});
const tget=async k=>{const d=await db;return d?new Promise(r=>{const q=d.transaction('t').objectStore('t').get(k);q.onsuccess=()=>r(q.result);q.onerror=()=>r()}):void 0};
const tput=async(k,v)=>{const d=await db;if(d)try{d.transaction('t','readwrite').objectStore('t').put(v,k)}catch{}};
const tcount=async()=>{const d=await db;return d?new Promise(r=>{const q=d.transaction('t').objectStore('t').count();q.onsuccess=()=>r(q.result);q.onerror=()=>r(0)}):0};
let TPL=localStorage.getItem('tpl'),tplP=null,tplFail=0,tileWarned=false;
/* قالب آدرس کاشی؛ هم‌زمان یک درخواست بیشتر نیست و پس از شکست ۳۰ ثانیه دوباره تلاش نمی‌شود (جلوگیری از سیل درخواست و خطای تکراری) */
async function tpl(){if(TPL)return TPL;if(Date.now()-tplFail<30000)return null;
 if(!tplP)tplP=(async()=>{try{const r=await fetch('https://tiles.openfreemap.org/planet');if(!r.ok)throw new Error('HTTP '+r.status);TPL=(await r.json()).tiles[0];localStorage.setItem('tpl',TPL);tplFail=0}catch{tplFail=Date.now();if(!tileWarned){tileWarned=true;try{toast('نقشه بارگذاری نشد؛ اتصال اینترنت را بررسی کنید. نقشه‌ی ذخیره‌شده‌ی آفلاین نمایش داده می‌شود.')}catch{}}}tplP=null;return TPL})();
 return tplP}
addEventListener('online',()=>{tplFail=0;tileWarned=false;try{const src=map.getSource('o');src&&src.reload&&src.reload()}catch{}});
tpl();
maplibregl.addProtocol('tc',async(p,ac)=>{const m=p.url.match(/tc:\/\/(\d+)\/(\d+)\/(\d+)/),k=m.slice(1).join('/');let b=await tget(k);
 if(!b){const t=await tpl();if(!t)throw new Error('offline');const r=await fetch(t.replace('{z}',m[1]).replace('{x}',m[2]).replace('{y}',m[3]),{signal:ac&&ac.signal});if(!r.ok)throw new Error('tile '+r.status);b=await r.arrayBuffer();tput(k,b)}
 return{data:b}});
const rw=(a,b,c,d)=>['match',['get','class'],['motorway','trunk'],a,['primary'],b,['secondary','tertiary'],c,d];
const o='o',sl=(id,type,l,paint,extra={})=>({id,type,source:o,'source-layer':l,paint,...extra});
const CITY=['lc','pk','wt','ww','rd','bd'],OPK={lc:'fill-opacity',pk:'fill-opacity',wt:'fill-opacity',ww:'line-opacity',rd:'line-opacity',bd:'fill-extrusion-opacity'},OPV={lc:.9,pk:1,wt:1,ww:1,rd:1,bd:.94};
try{maplibregl.setRTLTextPlugin(window.AZTA_RTL_PLUGIN,true)}catch{}
const map=new maplibregl.Map({container:'map',center:CITYD.center,zoom:CITYD.zoom,maxZoom:18,minZoom:8,maxPitch:75,pixelRatio:Math.min(devicePixelRatio||1,2),fadeDuration:0,attributionControl:{compact:true,customAttribution:'<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> داده‌ی <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'},
 style:{version:8,glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',light:{anchor:'viewport',color:'#9FB3FF',intensity:.35,position:[1.4,210,45]},sources:{o:{type:'vector',tiles:['tc://{z}/{x}/{y}'],minzoom:0,maxzoom:14}},layers:[
 {id:'bg',type:'background',paint:{'background-color':'#0B1020'}},
 sl('lc','fill','landcover',{'fill-color':'#0F1D2B','fill-opacity':.9}),sl('pk','fill','park',{'fill-color':'#10263A'}),
 sl('wt','fill','water',{'fill-color':'#0A2C4A'}),sl('ww','line','waterway',{'line-color':'#0A2C4A','line-width':1}),
 sl('rd','line','transportation',{'line-color':['match',['get','class'],['motorway','trunk'],'#42548F',['primary'],'#364780',['secondary','tertiary'],'#2D3B6C','#222E55'],'line-width':['interpolate',['exponential',1.5],['zoom'],8,rw(1,.6,.3,.1),12,rw(3,2.2,1.6,.8),15,rw(8,6.5,5,3),18,rw(30,24,18,10)]},{filter:['all',['==',['geometry-type'],'LineString'],['in',['get','class'],['literal',['motorway','trunk','primary','secondary','tertiary','minor','service']]],['!=',['get','brunnel'],'tunnel']],layout:{'line-cap':'round','line-join':'round'}}),
 sl('bd','fill-extrusion','building',{'fill-extrusion-color':['interpolate',['linear'],['coalesce',['get','render_height'],6],0,'#1B2442',40,'#2B3A6C',120,'#4A5FA6'],'fill-extrusion-height':['coalesce',['get','render_height'],6],'fill-extrusion-base':['coalesce',['get','render_min_height'],0],'fill-extrusion-opacity':.94},{minzoom:14})]}});
/* ---------- لایه‌های مترو ---------- */
const lineFeats=[];ED.forEach(([a,b])=>{const cm=ST[a][3].filter(l=>has(b,l));cm.forEach((l,k)=>lineFeats.push({type:'Feature',properties:{c:C[l],l,o:k-(cm.length-1)/2},geometry:{type:'LineString',coordinates:AztaCity.edgeGeometry(CITYD.tracks,a,b,[[ST[a][2],ST[a][1]],[ST[b][2],ST[b][1]]])}}))});
const stFeats=ST.map((s,i)=>({type:'Feature',id:i,properties:{i,ic:s[3].length>1?1:0},geometry:{type:'Point',coordinates:[s[2],s[1]]}}));
const FC=f=>({type:'FeatureCollection',features:f});
let tapForce=null,OP=null,DP=null;const TAPMAX=5000;
let O=null,D=null,J=null,ride=false,rp=0,sel=null,viewK='top',focusM=false,me=null;
map.on('load',()=>{
 map.addSource('ml',{type:'geojson',data:FC(lineFeats)});map.addSource('sts',{type:'geojson',data:FC(stFeats)});map.addSource('rt',{type:'geojson',data:FC([])});map.addSource('pn',{type:'geojson',data:FC([])});map.addSource('acc',{type:'geojson',data:FC([])});map.addSource('pp',{type:'geojson',data:FC([])});
 const wf=(a,b,c)=>['interpolate',['linear'],['zoom'],9,a,13,b,16,c],of=k=>['interpolate',['linear'],['zoom'],10,['*',['get','o'],2*k],16,['*',['get','o'],10*k]];
 map.addLayer({id:'mc',type:'line',source:'ml',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#0B1020','line-width':wf(5,8,12),'line-offset':of(1)}});
 map.addLayer({id:'mm',type:'line',source:'ml',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['get','c'],'line-width':wf(2,5,9),'line-offset':of(1)}});
 map.addLayer({id:'rg',type:'line',source:'rt',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#fff','line-opacity':.28,'line-width':wf(11,14,18)}});
 map.addLayer({id:'rl',type:'line',source:'rt',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['get','c'],'line-width':wf(4,7,11)}});
 map.addLayer({id:'ac',type:'fill',source:'acc',paint:{'fill-color':'#4DA3FF','fill-opacity':.16}});
 map.addLayer({id:'sc',type:'circle',source:'sts',paint:{'circle-radius':['interpolate',['linear'],['zoom'],9,['case',['==',['get','ic'],1],3,1.8],14,['case',['==',['get','ic'],1],8,5.5],17,['case',['==',['get','ic'],1],12,8]],'circle-color':'#fff','circle-stroke-color':'#0B1020','circle-stroke-width':['interpolate',['linear'],['zoom'],9,1,15,3]}});
 map.addLayer({id:'ppl',type:'line',source:'pp',filter:['==',['geometry-type'],'LineString'],layout:{'line-cap':'round'},paint:{'line-color':['get','c'],'line-width':2.5,'line-dasharray':[1.5,1.5]}});
 map.addLayer({id:'ppp',type:'circle',source:'pp',filter:['==',['geometry-type'],'Point'],paint:{'circle-radius':['interpolate',['linear'],['zoom'],9,4,15,7],'circle-color':['get','c'],'circle-stroke-color':'#fff','circle-stroke-width':2}});
 map.addLayer({id:'pnl',type:'circle',source:'pn',paint:{'circle-radius':['interpolate',['linear'],['zoom'],9,6,15,13],'circle-color':['get','c'],'circle-stroke-color':'#fff','circle-stroke-width':3}});
 map.addLayer({id:'hit',type:'circle',source:'sts',paint:{'circle-radius':18,'circle-opacity':0}});
 updLabels();map.on('moveend',updLabels);
 
 map.on('mouseenter','hit',()=>map.getCanvas().style.cursor='pointer');map.on('mouseleave','hit',()=>map.getCanvas().style.cursor='');
 map.on('click',e=>{drawer(false);if(lpFired){lpFired=false;return}mapTap(e.lngLat,e.point)});
map.on('rotate',()=>$('#cmp svg').style.transform=`rotate(${-map.getBearing()}deg)`);
 map.on('dragstart',()=>{if(fol){fol=0;fb()}});
 map.on('moveend',()=>{const p=map.getPitch(),b=((map.getBearing()%90)+90)%90,k=p<8?'top':(p>38&&p<62&&Math.abs(b-45)<14)?'iso':'d3';viewK=k;document.querySelectorAll('#seg button').forEach(x=>x.classList.toggle('on',x.dataset.v===k))});
 map.on('error',e=>{const m=(e&&e.error&&e.error.message)||'';if(!/tile|fetch|offline|Failed|abort/i.test(m))console.warn(m)});
 show();
});
const zc=()=>{const z=map.getZoom();document.body.classList.toggle('z1',z>=11.4);document.body.classList.toggle('z2',z>=13)};
const lbS=new Map();
function updLabels(){const z=map.getZoom(),want=new Set();if(LS.metro&&z>=11.4){const b=map.getBounds();ST.forEach((s,i)=>{if(z<13&&s[3].length<2)return;if(b.contains([s[2],s[1]]))want.add(i)})}
 lbS.forEach((m,i)=>{if(!want.has(i)){m.remove();lbS.delete(i)}});
 want.forEach(i=>{if(lbS.has(i))return;const s=ST[i],e=document.createElement('div');e.className='lbl';e.textContent=s[0];lbS.set(i,new maplibregl.Marker({element:e,anchor:'top'}).setLngLat([s[2],s[1]]).addTo(map))})}
/* ---------- نمایش‌ها ---------- */
const VW={top:{pitch:0,bearing:0},d3:{pitch:64,bearing:-18},iso:{pitch:54,bearing:45}};
function setView(k){viewK=k;document.querySelectorAll('#seg button').forEach(b=>b.classList.toggle('on',b.dataset.v===k));const z=map.getZoom();map.easeTo({...VW[k],zoom:k==='top'?z:Math.max(z,14.2),duration:1000})}
document.querySelectorAll('#seg button').forEach(b=>b.onclick=()=>setView(b.dataset.v));
$('#seg [data-v=top]').classList.add('on');
$('#cmp').onclick=()=>map.easeTo({bearing:0,duration:500});
/* ---------- جستجو ---------- */
const nz=s=>s.replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\u064B-\u065F\u200c\s]/g,'').toLowerCase();
const IDX=ST.map((s,i)=>[nz(s[0]),i]),pill=$('#fb'),sh=$('#sheet');let autoHide=true,mvT=null,prevSS=null,mode='d',ds=null,lastShow=0,ss='peek',H=0,cy=0,supp=false;
const hap=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch{}};
let tt;const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2400)};
$('#clr').innerHTML=Ic(IC.x,18);
function setMode(m){mode=m;tapForce=m;pill.placeholder=m==='o'?'ایستگاه مبدأ را جستجو کنید':'کجا می‌روید؟';pill.value=m==='o'?'':(D!=null?nm(D):'');pill.focus()}
function sug(q){const el=$('#sug'),n=nz(q);let r=IDX.filter(x=>!n||x[0].includes(n)).map(x=>x[1]);if(!n&&me)r.sort((a,b)=>dm(a)-dm(b));r=r.slice(0,8);
 if(!r.length){el.style.display='none';return}
 el.innerHTML=r.map(i=>`<button class="sg" data-i="${i}">${ST[i][3].map(lchip).join('')}<span>${esc(ST[i][0])}</span>${me?`<small>${dtxt(dm(i))}</small>`:''}</button>`).join('');el.style.display='block';
 el.querySelectorAll('.sg').forEach(b=>b.onclick=()=>pick(+b.dataset.i,mode))}
pill.oninput=()=>sug(pill.value);pill.onfocus=()=>{pill.select();sug('')};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#top')){$('#sug').style.display='none';if(mode==='o'&&document.activeElement!==pill){mode='d';pill.placeholder='کجا می‌روید؟'}}});
function pick(i,t,pt){mtS=null;tapForce=null;hap(18);if(t==='o'){O=i;OP=pt||null;toast('مبدأ: '+nm(i))}else{D=i;DP=pt||null}mode='d';pill.placeholder='کجا می‌روید؟';pill.value=D!=null?nm(D):'';pill.blur();$('#sug').style.display='none';$('#clr').hidden=D==null;sel=null;plan()}
$('#clr').onclick=()=>{D=null;O=null;OP=DP=null;tapForce=null;pill.value='';$('#clr').hidden=true;sel=null;plan()};
$('#gps').onclick=()=>{startLoc(true);if(me){hap(10);map.easeTo({center:[me.lo,me.la],zoom:Math.max(map.getZoom(),14.5),duration:700,padding:{bottom:pb()}})}else toast('در حال دریافت موقعیت…')};
function selectSt(i){mtS=null;if(mode==='o'){pick(i,'o');return}sel=i;paintPins();show();snap('peek');map.easeTo({center:[ST[i][2],ST[i][1]],padding:{bottom:pb()},duration:500})}
/* ---------- لمس نقشه: اول مبدأ، بعد مقصد (هرجای نقشه؛ نزدیک‌ترین ایستگاه انتخاب می‌شود) ---------- */
function mapTap(ll,pt){
  if(LS.mt){/* حالت مسیر کوه: رفتار قبلی */
    const f=map.getLayer('hit')?map.queryRenderedFeatures(pt,{layers:['hit']}):[];
    if(f.length)selectSt(f[0].properties.i);else if(sel!==null){sel=null;paintPins();show()}
    return}
  let i=null,dd=0;const f=map.getLayer('hit')?map.queryRenderedFeatures(pt,{layers:['hit']}):[];
  if(f.length)i=f[0].properties.i;
  else{let b=1e9;ST.forEach((s,k)=>{const d=hav(ll.lat,ll.lng,s[1],s[2]);if(d<b){b=d;i=k}});if(b>TAPMAX){toast('ایستگاه مترو در این اطراف نیست');return}dd=b}
  const role=tapForce||(O==null?'o':D==null?'d':'o');
  if(role==='o'&&!tapForce&&O!=null&&D!=null)D=null;/* لمس سوم: شروع دوباره با مبدأ تازه */
  if(i===(role==='o'?D:O)){toast('مبدأ و مقصد نباید یکی باشند');return}
  const p=dd>=60?{lo:ll.lng,la:ll.lat}:null;
  pick(i,role,p);
  toast((role==='o'?'مبدأ: ':'مقصد: ')+nm(i)+(p?' · '+dtxt(dd)+' فاصله':''))}
/* ---------- مسیر ---------- */
function plan(){ride=false;J=null;window.Companion&&Companion.hidePopup();rp=0;if(D!=null&&O==null&&me){O=nearest();toast('مبدأ: '+nm(O)+' (نزدیک‌ترین به شما)')}
 ;
 const g=[];
 mmCompute(g);map.setPaintProperty('mm','line-opacity',mmAlt.length?.3:1);paintPins();navBar();show();snap('peek');}
function paintPins(){const f=[],pp=[];if(O==null)OP=null;if(D==null)DP=null;
  [[O,'#5EEAD4',OP],[D,'#FF7A8A',DP],[sel,'#ffffff',null]].forEach(([i,c,p])=>{if(i==null)return;f.push({type:'Feature',properties:{c},geometry:{type:'Point',coordinates:[ST[i][2],ST[i][1]]}});
   if(p){pp.push({type:'Feature',properties:{c},geometry:{type:'Point',coordinates:[p.lo,p.la]}},{type:'Feature',properties:{c},geometry:{type:'LineString',coordinates:[[p.lo,p.la],[ST[i][2],ST[i][1]]]}})}});
  map.getSource('pn')&&map.getSource('pn').setData(FC(f));map.getSource('pp')&&map.getSource('pp').setData(FC(pp))}
/* ---------- پنل ---------- */
const lchip=l=>`<span class="ch" style="background:${C[l]}">${nf(l)}</span>`;
const dtxt=m=>m<1000?nf(m)+' متر':(Math.round(m/100)/10).toLocaleString('fa-IR')+' کیلومتر';
const dm=i=>me?hav(me.la,me.lo,ST[i][1],ST[i][2]):0;
const nearest=()=>ST.reduce((m,_,i)=>dm(i)<dm(m)?i:m,0);
const DN=['شمال','شمال شرق','شرق','جنوب شرق','جنوب','جنوب غرب','غرب','شمال غرب'],dname=b=>DN[Math.round(b/45)%8];
const brg=(a,b,c,d)=>(Math.atan2((d-b)*Math.cos(a*Math.PI/180),c-a)*180/Math.PI+360)%360;
function crowdHtml(){const n=new Date,h=n.getHours(),f=n.getDay()===5;return`<div class="st" style="margin-top:12px">شلوغی مترو در طول امروز (تخمینی)</div><div class="bars">${CW.map((_,k)=>`<i class="${k===h?'c':''}" style="height:${Math.max(6,crowdAt(k,f))}%"></i>`).join('')}</div><div class="ax"><span>۰</span><span>۶</span><span>۱۲</span><span>۱۸</span><span>۲۳</span></div>`}
function statusIn(){if(!me)return'موقعیت شما هنوز فعال نیست';return`<b>دقت ${nf(me.acc)} متر</b>${me.hdg!=null?' · رو به <b>'+dname(me.hdg)+'</b>':dev.R?'':' · جهت‌یاب فعال نیست'} · ${me.spd>1?'در حرکت، '+nf(me.spd*3.6)+' کیلومتر بر ساعت':'ایستاده'}`}
function show(){if(ds&&ds.m)return;const sc=$('#sc'),sT=sc.scrollTop,now=new Date;lastShow=performance.now();
 let hd=`<div id="grab"></div><div class="st" id="stt">${statusIn()}</div>`,bd='';
 if(ride&&J){hd+=`<div class="od" style="margin-bottom:6px"><small>${J.pts[rp].kind==='stop'?'ایستگاه فعلی':'نقطه‌ی فعلی'}</small><b>${esc(J.pts[rp].n)}</b></div>`;bd=jHtml()}
 else if(mmOn()){const m=mmHtml();hd+=m[0];bd=m[1]}
 else if(mtS){const m=mtHtml();hd+=m[0];bd=m[1]}
 else if(D!=null||O!=null){hd+=`<div class="rt"><button class="od" id="eo"><small>از</small><b>${O!=null?esc(nm(O)):'انتخاب کنید'}</b></button><button class="od" id="ed"><small>به</small><b>${D!=null?esc(nm(D)):'انتخاب کنید'}</b></button></div><div class="st">${O!=null?'مقصد را جستجو کنید، یا هرجای نقشه را لمس کنید.':'مبدأ را انتخاب کنید، هرجای نقشه را لمس کنید، یا موقعیت خود را فعال کنید.'}</div>${me?'':'<button class="btn s" id="en" style="margin-bottom:8px">فعال‌سازی موقعیت</button>'}`;bd=crowdHtml()}
 else if(sel!=null){const i=sel;hd+=`<div class="od" data-n="${i}"><b style="font-size:17px;white-space:normal">${esc(nm(i))}</b><div style="display:flex;gap:6px;margin:6px 0">${ST[i][3].map(lchip).join('')}</div><small>${me?dtxt(dm(i))+' از شما، '+dname(brg(me.la,me.lo,ST[i][1],ST[i][2]))+' · حدود '+nf(Math.max(1,dm(i)/80))+' دقیقه پیاده':'برای دیدن فاصله، موقعیت را فعال کنید'}</small><small style="margin-top:4px">برای مبدأ به راست و برای مقصد به چپ بکشید</small></div>`;bd=`<div class="row" style="margin-top:8px"><button class="btn s" id="so">مبدأ</button><button class="btn s" id="sd" style="background:var(--ac);color:var(--ac2)">مقصد</button></div>`+schedHtml(i)+crowdHtml()}
 else{const h1=hw(1,now);hd+=`<h3>AztA</h3><div class="st">${h1?'فاصله‌ی قطارها در این ساعت حدود <b>'+nf(h1)+' دقیقه</b>':'خارج از ساعت سرویس'} · ${nf(ST.length)} ایستگاه، ۷ خط</div><div class="st"><b>برای شروع:</b> هرجای نقشه را لمس کنید تا مبدأ ثبت شود، سپس مقصد را لمس کنید.</div>`;
  if(me)bd='<div class="st">نزدیک‌ترین ایستگاه‌ها (برای مبدأ به راست، برای مقصد به چپ بکشید)</div>'+ST.map((_,i)=>i).sort((a,b)=>dm(a)-dm(b)).slice(0,4).map(i=>`<button class="sg" data-n="${i}">${ST[i][3].map(lchip).join('')}<span>${esc(nm(i))}</span><small>${dtxt(dm(i))}</small></button>`).join('');
  bd+=crowdHtml()}
 if(!ride&&!mtS&&O!=null&&D!=null)hd+=mmChips();$('#hd').innerHTML=hd;sc.innerHTML=bd;sc.scrollTop=sT;
 const b=(id,f)=>{const e=$(id);if(e)e.onclick=f};b('#go',startRide);b('#mtgo',mtPlan);b('#mtx',()=>{mtClear();show()});b('#arb2',openAR);b('#eo',()=>setMode('o'));b('#ed',()=>setMode('d'));b('#sw2',()=>{[O,D]=[D,O];[OP,DP]=[DP,OP];pill.value=nm(D);plan()});b('#en',()=>{startLoc(true);toast('در حال دریافت موقعیت…')});b('#so',()=>pick(sel,'o'));b('#sd',()=>pick(sel,'d'));
 if(ss==='peek')setY(snaps().peek,true)}
$('#sc').addEventListener('click',e=>{const k=e.target.closest('[data-k]');if(k&&ride){rp=+k.dataset.k;show();focusRp();return}const n=e.target.closest('[data-n]');if(n)selectSt(+n.dataset.n)});
/* ---------- حرکات پنل ---------- */
const snaps=()=>{const p=Math.min($('#hd').offsetHeight+Math.max(14,parseInt(getComputedStyle(sh).paddingBottom)||0)+6,innerHeight*.55);return{min:50,peek:p,half:Math.max(p+60,innerHeight*.5),full:H}};
const pb=()=>Math.min(snaps()[ss],innerHeight*.5);
function setY(h,a){cy=Math.max(40,Math.min(H,h));sh.style.transition=a?'transform .32s cubic-bezier(.2,.8,.2,1)':'none';sh.style.transform=`translateY(${H-cy}px)`}
function snap(k){ss=k;setY(snaps()[k],true);sh.classList.toggle('full',k==='full')}
function sizeSheet(){H=Math.round(innerHeight*.86);sh.style.height=H+'px';setY(snaps()[ss],false)}
addEventListener('resize',sizeSheet);sizeSheet();
sh.addEventListener('pointerdown',e=>{prevSS=null;clearTimeout(mvT);document.body.classList.remove('mv');ds={x:e.clientX,y:e.clientY,ly:e.clientY,lt:e.timeStamp,v:0,m:null,y0:cy,id:e.pointerId,el:e.target.closest('[data-n]'),hd:!!e.target.closest('#hd')}});
sh.addEventListener('pointermove',e=>{if(!ds)return;const dx=e.clientX-ds.x,dy=e.clientY-ds.y;
 if(!ds.m){if(Math.abs(dx)<10&&Math.abs(dy)<10)return;if(ds.el&&Math.abs(dx)>Math.abs(dy))ds.m='x';else if(ss!=='full'||ds.hd)ds.m='y';else{ds=null;return}try{sh.setPointerCapture(ds.id)}catch{}}
 if(ds.m==='y'){const dt=e.timeStamp-ds.lt;if(dt>0)ds.v=(e.clientY-ds.ly)/dt;ds.ly=e.clientY;ds.lt=e.timeStamp;setY(ds.y0-dy,false)}
 else{ds.el.style.transform=`translateX(${dx}px)`;ds.el.dataset.lab=Math.abs(dx)>20?(dx>0?'مبدأ':'مقصد'):'';ds.el.dataset.side=dx>0?'r':'l';ds.el.style.background=Math.abs(dx)>70?(dx>0?'#5EEAD433':'#FF7A8A33'):''}});
const endDrag=e=>{if(!ds)return;const d=ds;ds=null;if(!d.m)return;supp=true;setTimeout(()=>supp=false,60);
 if(d.m==='y'){const O3=['min','peek','half','full'],S=snaps();let k;if(Math.abs(d.v)>.45)k=O3[Math.max(0,Math.min(3,O3.indexOf(ss)+(d.v<0?1:-1)))];else k=O3.reduce((m,x)=>Math.abs(S[x]-cy)<Math.abs(S[m]-cy)?x:m,'peek');snap(k)}
 else{const dx=e.clientX-d.x,el=d.el;el.style.transform='';el.style.background='';delete el.dataset.lab;if(Math.abs(dx)>80)pick(+el.dataset.n,dx>0?'o':'d')}};
sh.addEventListener('pointerup',endDrag);sh.addEventListener('pointercancel',endDrag);
sh.addEventListener('click',e=>{if(supp){e.stopPropagation();e.preventDefault()}},true);
/* ---------- لمس طولانی روی نقشه = مقصد ---------- */
let lpT=null,lpFired=false;const lpClear=()=>{clearTimeout(lpT);lpT=null};
const lpStart=e=>{lpClear();if(e.originalEvent&&e.originalEvent.touches&&e.originalEvent.touches.length>1)return;const pt=e.point,ll=e.lngLat;
 lpT=setTimeout(()=>{if(LS.mt){lpFired=true;setTimeout(()=>lpFired=false,800);hap(30);mtPoint(ll);return}const f=map.queryRenderedFeatures(pt,{layers:['hit']});let i,b=1e9;if(f.length)i=f[0].properties.i;else{ST.forEach((s,k)=>{const d=hav(ll.lat,ll.lng,s[1],s[2]);if(d<b){b=d;i=k}});if(b>2500){toast('ایستگاهی در این اطراف نیست');return}}
  lpFired=true;setTimeout(()=>lpFired=false,800);hap(30);pick(i,'d')},520)};
map.on('mousedown',lpStart);map.on('touchstart',lpStart);['mouseup','touchend','touchcancel','move','zoomstart','rotatestart','pitchstart'].forEach(v=>map.on(v,lpClear));
/* ---------- مسیریابی چندوجهی (AztaRouter) ---------- */
const MMN={metro:'مترو',brt:'BRT',bus:'اتوبوس',combined:'ترکیبی',walk:'پیاده',bike:'دوچرخه'},MCN={fastest:'سریع‌ترین',fewest_transfers:'کم‌تعویض',least_walk:'کم‌پیاده‌روی'};
let mmMode='metro',mmAlt=[],mmI=0,mmNetC=null;const mmBrtC={};
try{const s=localStorage.getItem('pm');if(MMN[s])mmMode=s}catch{}
setTimeout(()=>{if(mmMode==='bus'||mmMode==='combined')ensureBus()},0);
const mmBid=(r,i)=>'B'+((r.n.match(/BRT (\d+)/)||[0,i])[1]);
function mmNet(){if(mmNetC)return mmNetC;if(!window.AztaRouter)return null;const br=BRT.map((r,i)=>({n:r.n,c:r.c,s:r.s,id:mmBid(r,i)}));br.forEach(r=>mmBrtC[r.id]=r.c);mmNetC=AztaRouter.buildNetwork({metro:{stations:ST,edges:ED},brt:br},busData);return mmNetC}
/* داده‌ی اتوبوس (≈۳۷۰KB) فقط وقتی لازم شود بارگذاری می‌شود: حالت «اتوبوس» یا «ترکیبی» */
let busData=null,busState='idle';
function ensureBus(){if(busState!=='idle')return;const u=window.CITYD&&CITYD.data.files&&CITYD.data.files.bus;if(!u){busState='none';return}busState='loading';
 fetch(u,{credentials:'same-origin'}).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}).then(b=>{busData=AztaCity.validateBus(b);busState='ok';mmNetC=null;if(mmOn()&&(mmMode==='bus'||mmMode==='combined'))plan();else if(mmMode==='bus')show()}).catch(e=>{console.warn('bus',e);busState='error';if(mmMode==='bus')show()})}
const mmPt=(i,p)=>p?{lat:p.la,lon:p.lo}:{lat:ST[i][1],lon:ST[i][2]};
const mmOn=()=>O!=null&&D!=null&&O!==D;
const mmColor=l=>l.type==='metro'?C[+l.line.slice(1)]:l.type==='brt'?(mmBrtC[l.line]||'#E5484D'):l.type==='bus'?'#F5A524':'#34C38F';
function mmCompute(g){const rt=map.getSource('rt'),rw=map.getSource('rtw');mmAlt=[];mmI=0;
 if(!mmOn()){rt&&rt.setData(FC(g));rw&&rw.setData(FC([]));return}
 const net=mmNet();if(net){try{mmAlt=AztaRouter.alternatives(net,mmPt(O,OP),mmPt(D,DP),{mode:mmMode})}catch(e){console.warn(e)}if(mmAlt.length&&O!=null&&D!=null&&O!==D&&window.AztaPrefs_ui)AztaPrefs_ui.record(O,D)}
 mmDraw(true);window.AztaStreetRefine&&AztaStreetRefine()}
function mmDraw(fit){const rt=map.getSource('rt'),rw=map.getSource('rtw');if(!rt||!rw)return;const r=mmAlt[mmI];
 if(!r){rt.setData(FC([]));rw.setData(FC([]));return}
 const A=[],W=[];let bb=null;
 r.legs.forEach(l=>{const co=l.coords;if(!co||co.length<2)return;co.forEach(c=>{bb=bb?bb.extend(c):new maplibregl.LngLatBounds(c,c)});
  const f={type:'Feature',properties:{c:mmColor(l)},geometry:{type:'LineString',coordinates:co}};(l.type==='walk'?W:A).push(f)});
 rt.setData(FC(A));rw.setData(FC(W));
 if(fit&&bb)map.fitBounds(bb,{padding:{top:110,left:40,right:40,bottom:snaps().peek+30},maxZoom:15,duration:900})}
function mmHtml(){const top=`<div class="rt"><button class="od" id="eo"><small>از</small><b>${esc(nm(O))}</b></button><button class="ib" id="sw2">${Ic(IC.swp,18)}</button><button class="od" id="ed"><small>به</small><b>${esc(nm(D))}</b></button></div>`;
 if(!mmNet())return[top+'<div class="st">موتور مسیریابی بارگذاری نشد (فایل engine/router.js).</div>',''];
 const r=mmAlt[mmI];
 if(!r&&mmMode==='bus'&&busState!=='ok')return[top+`<div class="st">${busState==='error'?'داده‌ی اتوبوس بارگذاری نشد؛ اتصال را بررسی کنید.':busState==='none'?'برای این شهر داده‌ی اتوبوس ثبت نشده است.':'در حال بارگذاری داده‌ی اتوبوس…'}</div>`,''];
 if(!r)return[top+`<div class="st">با «${MMN[mmMode]}» مسیری پیدا نشد. مبدأ یا مقصد بیش از ۱٫۲ کیلومتر از ایستگاه‌ها فاصله دارد یا به هم متصل نیستند؛ وسیله‌ی دیگری را امتحان کنید.</div>`,''];
 const solo=r.mode==='walk'||r.mode==='bike',arr=new Date(Date.now()+r.totalMin*6e4);
 let hd=top+`<div class="kps"><div class="kp"><b>${nf(Math.round(r.totalMin))}</b><span>دقیقه</span></div>`+(solo?`<div class="kp"><b>${dtxt(r.distanceM)}</b><span>مسافت</span></div>`:`<div class="kp"><b>${dtxt(r.walkM)}</b><span>پیاده‌روی</span></div><div class="kp"><b>${nf(r.transfers)}</b><span>تعویض</span></div>`)+`<div class="kp"><b>${arr.toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit'})}</b><span>رسیدن</span></div></div>`;
 if(mmAlt.length>1)hd+=`<div class="kps" style="margin-top:6px">`+mmAlt.map((a,k)=>`<button class="kp" data-alt="${k}" style="${k===mmI?'background:var(--ac);color:var(--ac2)':''}"><b>${nf(Math.round(a.totalMin))} د</b><span style="font-size:11px">${MCN[a.criteria]}</span></button>`).join('')+`</div>`;
 let bd=r.legs.map(l=>{const col=mmColor(l),ch=l.type==='walk'||l.type==='bike'?`<span class="ch" style="background:${col==='#34C38F'?col:'#4DA3FF'};padding:0 9px">${l.type==='bike'?'دوچرخه':'پیاده'}</span>`:l.type==='metro'?lchip(+l.line.slice(1)):`<span class="ch" style="background:${col};padding:0 9px">${l.type==='bus'?'اتوبوس '+nf(+l.code):'BRT '+nf(+l.line.slice(1))}</span>`;
  const tx=l.type==='metro'||l.type==='brt'||l.type==='bus'?`${nf(l.stops.length-1)} ایستگاه · ${nf(Math.max(1,Math.round(l.min)))} دقیقه · انتظار حدود ${nf(l.wait)} دقیقه`:`${dtxt(l.m)} · حدود ${nf(Math.max(1,Math.round(l.min)))} دقیقه`;
  const st=l.stops?l.stops.map(s=>`<div class="stp" style="--c:${col}"><i></i>${esc(s)}</div>`).join(''):'';
  return`<div class="leg"><div class="hd">${ch}<span>${tx}</span></div>${st}</div>`}).join('')+`<div class="st">زمان‌ها برآوردی‌اند: فاصله‌ی هوایی، سرعت ثابت و انتظار ثابت${solo?'؛ مسیر پیاده/دوچرخه هنوز روی خیابان واقعی نیست (خط مستقیم × ۱٫۳)':''}.</div>`;
 hd+=`<button class="btn" id="go">شروع مسیر</button>`+(window.Companion?Companion.html(Math.round(r.totalMin)):'');bd=`<button class="btn s" id="arb2" style="margin-bottom:6px">راهنمای AR تا ابتدای مسیر</button>`+bd;
 return[hd,bd]}
const mmChips=()=>`<div class="chips" style="margin:6px 0 0;grid-template-columns:repeat(6,1fr)">${Object.keys(MMN).map(k=>`<button data-pm="${k}" class="${k===mmMode?'on':''}" style="padding:8px 2px;font-size:11.5px">${MMN[k]}</button>`).join('')}</div>`;
function mmSync(){document.querySelectorAll('#pmd [data-pm]').forEach(b=>b.classList.toggle('on',b.dataset.pm===mmMode))}
function mmSet(k){if(!MMN[k]||k===mmMode)return;mmMode=k;if(k==='bus'||k==='combined')ensureBus();try{localStorage.setItem('pm',k)}catch{}hap(8);mmSync();if(O!=null&&D!=null)plan();else show()}
$('#pmd').innerHTML=Object.keys(MMN).map(k=>`<button data-pm="${k}">${MMN[k]}</button>`).join('');mmSync();
document.addEventListener('click',e=>{const b=e.target.closest('[data-pm]');if(b){mmSet(b.dataset.pm);return}const a=e.target.closest('[data-alt]');if(a){mmI=+a.dataset.alt;mmDraw(false);show()}});
/* ---------- حالت سفر ---------- */
/* ---------- حالت سفر یکپارچه (مترو، BRT، ترکیبی، پیاده، دوچرخه) ---------- */
/* J = {pts:[{n,la,lo,kind,leg,c}], legs:[{type,line,color,s,e,from,to,min,m,wait,coords,exact}]}؛ rp = اندیس نقطه‌ی فعلی در pts */
let voiceOn=false,lastSpoken='',offRoute=false,offN=0;
try{voiceOn=localStorage.getItem('voice')==='1'}catch{}
const jNear=(a,b)=>hav(a.la,a.lo,b.la,b.lo)<45;
const jTr=L=>L.type==='metro'||L.type==='brt'||L.type==='bus';
const jLine=L=>L.type==='metro'?'خط '+nf(+L.line.slice(1)):L.type==='brt'?'BRT '+nf(+L.line.slice(1)):L.type==='bus'?'اتوبوس '+nf(+L.code):L.type==='bike'?'دوچرخه':'پیاده';
const jChip=L=>L.type==='metro'?lchip(+L.line.slice(1)):`<span class="ch" style="background:${L.type==='walk'||L.type==='bike'?'#4DA3FF':L.color};padding:0 9px">${L.type==='walk'?'پیاده':L.type==='bike'?'دوچرخه':jLine(L)}</span>`;
function jBuild(r){
  const pts=[],legs=[],f=r.legs[0].coords[0];
  pts.push({n:'مبدأ',la:f[1],lo:f[0],kind:'origin',leg:0});
  r.legs.forEach((l,li)=>{const c=l.coords,s=pts.length-1;
    if(jTr(l)){l.stops.forEach((n,k)=>{const q={n,la:c[k][1],lo:c[k][0],kind:'stop',leg:li};
      if(k===0){const p=pts[pts.length-1];if(jNear(p,q)){p.n=n;p.kind='stop';return}}
      pts.push(q)})}
    else{const e=c[c.length-1],dest=l.to==='مقصد';pts.push({n:l.to,la:e[1],lo:e[0],kind:dest?'dest':'stop',leg:li})}
    legs.push({type:l.type,line:l.line,code:l.code,color:mmColor(l),s,e:pts.length-1,from:l.from,to:l.to,min:l.min,m:l.m,wait:l.wait||0,coords:c,
      exact:jTr(l)?l.type==='brt':!r.estimated});/* مسیر پیاده/دوچرخه فقط با گراف خیابان دقیق است */
  });
  pts.forEach(p=>{p.c=legs[Math.min(p.leg,legs.length-1)].color});
  return{pts,legs,totalMin:r.totalMin,distanceM:r.distanceM,estimated:!!r.estimated}}
const jLegIdx=()=>J?J.legs.findIndex(L=>rp<L.e):-1;
function jLeft(){const k=jLegIdx();if(k<0)return 0;let t=0;J.legs.forEach((L,i)=>{if(i<k)return;const f=i===k&&L.e>L.s?(rp-L.s)/(L.e-L.s):0;t+=(L.min+(i===k&&rp>L.s?0:L.wait))*(1-f)});return Math.max(0,Math.round(t))}
function jMsg(){const k=jLegIdx();if(k<0)return['به مقصد رسیدید','سفر خوشی داشته باشید'];
  const L=J.legs[k],left=L.e-rp,P=J.pts[L.e],end=P.n;
  if(!jTr(L)){const d=me?hav(me.la,me.lo,P.la,P.lo):L.m;return[(L.type==='bike'?'با دوچرخه':'پیاده')+' تا '+end,dtxt(d)+' مانده']}
  if(rp===L.s)return['در ایستگاه '+J.pts[rp].n+' سوار '+jLine(L)+' شوید','تا ایستگاه '+end+' · '+nf(left)+' ایستگاه'];
  if(left===1)return['ایستگاه بعد پیاده شوید',end];
  return[nf(left)+' ایستگاه تا '+end,'در '+(L.type==='brt'||L.type==='bus'?'اتوبوس':'قطار')+' بمانید · '+jLine(L)]}
function jHtml(){return J.legs.map((L,li)=>{const tr=jTr(L);
  const hd=`<div class="leg"><div class="hd">${jChip(L)}<span>${tr?(li?'تعویض و سوار شوید':'سوار شوید')+' · تا '+esc(L.to):(L.type==='bike'?'با دوچرخه':'پیاده')+' تا '+esc(L.to)+' · '+dtxt(L.m)}</span></div>`;
  const rows=tr?J.pts.slice(L.s,L.e+1).map((p,q)=>{const k=L.s+q;return`<button class="stp ${k<rp?'d':k===rp?'n':''}" data-k="${k}" style="--c:${L.color}"><i></i>${esc(p.n)}</button>`}).join(''):'';
  return hd+rows+'</div>'}).join('')}
/* ---------- راهنمای صوتی فارسی (Web Speech؛ بسته به صدای نصب‌شده‌ی دستگاه) ---------- */
const hasTTS=()=>'speechSynthesis'in window&&typeof SpeechSynthesisUtterance!=='undefined';
const faVoice=()=>{try{return speechSynthesis.getVoices().find(v=>/^fa/i.test(v.lang))||null}catch{return null}};
function speak(t){if(!voiceOn||!hasTTS())return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='fa-IR';const v=faVoice();if(v)u.voice=v;u.rate=.95;speechSynthesis.speak(u)}catch{}}
function speakMsg(t){if(t===lastSpoken)return;lastSpoken=t;speak(t)}
function stopSpeech(){lastSpoken='';try{hasTTS()&&speechSynthesis.cancel()}catch{}}
function toggleVoice(){if(!voiceOn&&!hasTTS()){toast('این مرورگر خواندن صدا را پشتیبانی نمی‌کند');return}
  voiceOn=!voiceOn;try{localStorage.setItem('voice',voiceOn?'1':'0')}catch{}
  if(voiceOn){if(!faVoice())toast('صدای فارسی روی این دستگاه نصب نیست؛ ممکن است با صدای دیگری خوانده شود');lastSpoken=''}else stopSpeech();navBar()}
/* ---------- هشدار خروج از مسیر ---------- */
function distToLine(la,lo,c){const k=Math.cos(la*Math.PI/180),X=lo*111320*k,Y=la*110540;let best=1e12;
  for(let i=1;i<c.length;i++){const ax=c[i-1][0]*111320*k,ay=c[i-1][1]*110540,dx=c[i][0]*111320*k-ax,dy=c[i][1]*110540-ay,l2=dx*dx+dy*dy;let t=l2?((X-ax)*dx+(Y-ay)*dy)/l2:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(X-(ax+t*dx),Y-(ay+t*dy));if(d<best)best=d}return best}
function checkOff(){const k=jLegIdx();if(k<0||!me)return;const L=J.legs[k];
  if(L.type==='metro'||!L.exact||me.acc>80){offN=0;return}   /* داخل مترو GPS نیست؛ مسیر پیاده‌ی تخمینی خط مستقیم است و هشدارش کاذب می‌شد */
  const d=distToLine(me.la,me.lo,L.coords),lim=Math.max(L.type==='brt'?250:70,me.acc*2);
  if(d>lim){if(++offN>=3&&!offRoute){offRoute=true;hap([60,80,60]);speak('از مسیر خارج شدید');navBar()}}
  else{offN=0;if(offRoute){offRoute=false;navBar()}}}
function reroute(){if(!me||D==null)return;O=nearest();OP={lo:me.lo,la:me.la};offRoute=false;offN=0;plan();if(mmAlt.length)startRide();else toast('از موقعیت فعلی مسیری پیدا نشد؛ به ایستگاه‌ها نزدیک‌تر شوید')}
/* ---------- پیشروی ---------- */
function jAdvance(){if(!J||!me||me.acc>=150)return;let moved=false;
  for(let j=rp+1;j<=Math.min(rp+3,J.pts.length-1);j++){const p=J.pts[j],L=J.legs.find(g=>j>g.s&&j<=g.e),near=jTr(L)?Math.max(150,me.acc*1.3):Math.max(35,me.acc*1.3);
    if(hav(me.la,me.lo,p.la,p.lo)<near){rp=j;moved=true;break}}
  if(moved){hap(15);navBar();focusRp()}else checkOff()}
function startRide(){const r=mmAlt[mmI];if(!r)return;J=jBuild(r);ride=true;rp=0;offRoute=false;offN=0;lastSpoken='';startLoc(true);navBar();show();snap('peek');setView('d3');lockScreen();hap(25)}
function endRide(){ride=false;J=null;offRoute=false;stopSpeech();window.Companion&&Companion.hidePopup();navBar();show();wl&&wl.release()}
function navBar(){const el=$('#nav');if(!ride||!J){el.style.display='none';$('#top').style.display='';return}$('#top').style.display='none';
  const[a,b]=jMsg(),T=jLeft(),k=jLegIdx();
  el.style.display='block';el.setAttribute('role','status');el.setAttribute('aria-live','polite');
  el.innerHTML=(offRoute?`<div class="off" role="alert"><b>از مسیر خارج شده‌اید</b><button id="rr">مسیر جدید از اینجا</button></div>`:'')+`<b>${esc(a)}</b><span>${esc(b)} · حدود ${nf(T)} دقیقه تا مقصد</span><div class="row"><button id="nx" aria-label="نقطه‌ی بعد">بعدی</button><button id="vo" aria-pressed="${voiceOn}" aria-label="راهنمای صوتی">${voiceOn?'صدا: روشن':'صدا: خاموش'}</button><button id="en2">پایان سفر</button></div><div class="mu" style="font-size:11px;margin-top:8px;opacity:.7;color:inherit">برای جلو یا عقب رفتن، بنر را به چپ یا راست بکشید</div>`;
  $('#nx').onclick=()=>stepRide(1);$('#vo').onclick=toggleVoice;$('#en2').onclick=endRide;if(offRoute)$('#rr').onclick=reroute;
  speakMsg(k>=0&&!jTr(J.legs[k])?a:a+'. '+b)}
function stepRide(d){if(!J)return;rp=Math.max(0,Math.min(J.pts.length-1,rp+d));hap(15);navBar();show();focusRp()}
function focusRp(){if(!fol&&J){const p=J.pts[rp];map.easeTo({center:[p.lo,p.la],padding:{bottom:snaps().peek+30},duration:600})}}
let nsx=null;const nv=$('#nav');nv.addEventListener('pointerdown',e=>{if(!e.target.closest('button'))nsx=e.clientX});
nv.addEventListener('pointerup',e=>{if(nsx==null)return;const dx=e.clientX-nsx;nsx=null;if(dx<-60)stepRide(1);else if(dx>60)stepRide(-1)});
let wl=null;async function lockScreen(){try{wl=await navigator.wakeLock.request('screen')}catch{}}
/* ---------- منوی کناری و تمام‌صفحه‌ی خودکار ---------- */
const dr=$('#drawer'),ed=$('#edge');let eg=null,dgs=null;
try{autoHide=localStorage.getItem('ah')!=='0'}catch{}
$('#aut span').textContent='تمام‌صفحه خودکار: '+(autoHide?'روشن':'خاموش');$('#aut').classList.toggle('on',autoHide);
function drawer(o){dr.style.visibility='';dr.style.transition='';dr.style.transform='';dr.classList.toggle('open',o);ed.classList.toggle('hid',o);if(o){hap(8);clearTimeout(mvT)}}
ed.addEventListener('pointerdown',e=>{dr.style.visibility='visible';eg={x:e.clientX,dx:0};try{ed.setPointerCapture(e.pointerId)}catch{}dr.style.transition='none'});
ed.addEventListener('pointermove',e=>{if(!eg)return;eg.dx=e.clientX-eg.x;dr.style.transform=`translateX(${Math.min(0,-(dr.offsetWidth+24)+eg.dx*1.15)}px)`});
ed.addEventListener('pointerup',()=>{if(!eg)return;const d=eg.dx;eg=null;drawer(d>45||Math.abs(d)<6)});ed.addEventListener('pointercancel',()=>{eg=null;drawer(false)});
dr.addEventListener('pointerdown',e=>{dgs={x:e.clientX,dx:0,id:e.pointerId,m:false}});
dr.addEventListener('pointermove',e=>{if(!dgs)return;dgs.dx=e.clientX-dgs.x;if(!dgs.m&&Math.abs(dgs.dx)>10){dgs.m=true;try{dr.setPointerCapture(dgs.id)}catch{}dr.style.transition='none'}if(dgs.m)dr.style.transform=`translateX(${Math.min(0,dgs.dx)}px)`});
const dEnd=()=>{if(!dgs)return;const d=dgs;dgs=null;if(!d.m)return;supp=true;setTimeout(()=>supp=false,60);drawer(d.dx>-70)};
dr.addEventListener('pointerup',dEnd);dr.addEventListener('pointercancel',dEnd);
dr.addEventListener('click',e=>{if(supp){e.stopPropagation();e.preventDefault();return}if(e.target.closest('button')&&!e.target.closest('#aut'))setTimeout(()=>drawer(false),120)},true);
$('#aut').onclick=()=>{autoHide=!autoHide;try{localStorage.setItem('ah',autoHide?'1':'0')}catch{}$('#aut span').textContent='تمام‌صفحه خودکار: '+(autoHide?'روشن':'خاموش');$('#aut').classList.toggle('on',autoHide);if(!autoHide){document.body.classList.remove('mv');if(prevSS){snap(prevSS);prevSS=null}}};
const mvOn=e=>{if(!autoHide||!e.originalEvent)return;clearTimeout(mvT);document.body.classList.add('mv');drawer(false);if(prevSS==null&&ss!=='min'){prevSS=ss;snap('min')}};
const mvOff=()=>{if(!document.body.classList.contains('mv'))return;clearTimeout(mvT);mvT=setTimeout(()=>{document.body.classList.remove('mv');if(prevSS!=null){snap(prevSS);prevSS=null}},1700)};
map.on('movestart',mvOn);map.on('moveend',mvOff);
const maybeGuide=()=>{};
/* ---------- موقعیت، جهت، حرکت ---------- */
let wid=null,fol=0,mk=null,lp=null,kf=null;
const fb=()=>{$('#fol').classList.toggle('on',fol>0);$('#fol span').textContent=['دنبال کردن','دنبال: شمال بالا','دنبال: جهت من'][fol]};
function meEl(){const e=document.createElement('div');e.className='me';e.innerHTML=`<svg viewBox="-32 -32 64 64" width="64" height="64"><defs><radialGradient id="cg" cx="0" cy="0" r="30" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4DA3FF" stop-opacity=".95"/><stop offset="1" stop-color="#4DA3FF" stop-opacity="0"/></radialGradient></defs><path class="cone" d="M0 0L-17-29A34 34 0 0 1 17-29Z"/><circle class="dt" r="8"/></svg>`;return e}
function circ(lo,la,r){const c=[];for(let i=0;i<=48;i++){const t=i/48*2*Math.PI;c.push([lo+r*Math.sin(t)/(111320*Math.cos(la*Math.PI/180)),la+r*Math.cos(t)/111320])}return{type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[c]}}}
function setHd(v){me.hdg=me.hdg==null?v:(me.hdg+((v-me.hdg+540)%360-180)*.3+360)%360;if(mk)mk.setRotation(me.hdg);if(mk)mk.getElement().querySelector('.cone').style.display=''}
function fuse(c,t){const ac=Math.max(c.accuracy,3);if(!kf){kf={la:c.latitude,lo:c.longitude,v:ac*ac,t};return}const dt=Math.max(0,(t-kf.t)/1e3);kf.v+=dt*9;const K=kf.v/(kf.v+ac*ac);kf.la+=K*(c.latitude-kf.la);kf.lo+=K*(c.longitude-kf.lo);kf.v*=1-K;kf.t=t}
function onPos(p){const c=p.coords,t=p.timestamp,prev=me;if(prev&&c.accuracy>250)return;me=prev||{hdg:null,spd:0};fuse(c,t);me.la=kf.la;me.lo=kf.lo;me.acc=Math.max(c.accuracy*.6,Math.sqrt(kf.v));
 let s=c.speed;if((s==null||isNaN(s))&&lp){const dt=(t-lp.t)/1e3;s=dt>0?hav(me.la,me.lo,lp.la,lp.lo)/dt:0}me.spd=s>0?s:0;lp={la:me.la,lo:me.lo,t};
 if(me.spd>1.5&&c.heading!=null&&!isNaN(c.heading)){setHd(c.heading);if(dev.src==='rel'&&dev.R){const hr=headOf(dev.R,sa()),tg=(c.heading-hr+360)%360;dev.decl=(dev.decl+((tg-dev.decl+540)%360-180)*.3+360)%360}}
 if(!mk){mk=new maplibregl.Marker({element:meEl(),rotationAlignment:'map',pitchAlignment:'map'});if(me.hdg==null)mk.getElement().querySelector('.cone').style.display='none'}
 mk.setLngLat([me.lo,me.la]).addTo(map);map.getSource('acc')&&map.getSource('acc').setData(FC([circ(me.lo,me.la,Math.max(me.acc,4))]));
 if(!prev){if(!sel)map.easeTo({center:[me.lo,me.la],zoom:Math.max(map.getZoom(),13.5),duration:900})}
 if(D!=null&&O==null){O=nearest();plan()}
 if(ride&&J)jAdvance();
 if(fol)map.easeTo({center:[me.lo,me.la],zoom:Math.max(map.getZoom(),15),duration:600,...(fol===2&&me.hdg!=null?{bearing:me.hdg}:{})});
 if(ride||(!mtS&&performance.now()-lastShow>5000))show();else{const t=$('#stt');if(t)t.innerHTML=statusIn()}}
const gerr=e=>{const t=$('#stt');if(t)t.innerHTML='<span style="color:#FF9AA5">'+(e.code===1?'دسترسی به موقعیت رد شد. از تنظیمات مرورگر یا گوشی، «موقعیت مکانی» را برای این صفحه مجاز کنید.':e.code===2?'موقعیت در دسترس نیست. GPS را روشن کنید.':'در انتظار سیگنال GPS…')+'</span>'};
function startLoc(g){if(!navigator.geolocation)return;if(g)startCompass();if(wid!==null)return;try{navigator.geolocation.getCurrentPosition(onPos,()=>{},{enableHighAccuracy:false,timeout:8000,maximumAge:60000})}catch{}wid=navigator.geolocation.watchPosition(onPos,gerr,{enableHighAccuracy:true,maximumAge:0,timeout:20000})}
const D2R=Math.PI/180,DECL=CITYD.declination;/* انحراف مغناطیسی (شرقی) — از داده‌ی شهر */
const mul=(A,B)=>A.map(r=>[0,1,2].map(j=>r[0]*B[0][j]+r[1]*B[1][j]+r[2]*B[2][j]));
const Rz=a=>[[Math.cos(a),-Math.sin(a),0],[Math.sin(a),Math.cos(a),0],[0,0,1]],Rx=a=>[[1,0,0],[0,Math.cos(a),-Math.sin(a)],[0,Math.sin(a),Math.cos(a)]],Ry=a=>[[Math.cos(a),0,Math.sin(a)],[0,1,0],[-Math.sin(a),0,Math.cos(a)]];
const eulR=(a,b,g)=>mul(mul(Rz(a*D2R),Rx(b*D2R)),Ry(g*D2R));
const quatR=q=>{const x=q[0],y=q[1],z=q[2],w=q[3];return[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]};
const nrm=v=>{const m=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/m,v[1]/m,v[2]/m]},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const ortho=M=>{const c0=[M[0][0],M[1][0],M[2][0]],z=nrm([M[0][2],M[1][2],M[2][2]]),k=dot(c0,z),x=nrm([c0[0]-k*z[0],c0[1]-k*z[1],c0[2]-k*z[2]]),y=crs(z,x);return[[x[0],y[0],z[0]],[x[1],y[1],z[1]],[x[2],y[2],z[2]]]};
const sa=()=>{const a=(screen.orientation&&screen.orientation.angle!=null)?screen.orientation.angle:(window.orientation||0);return((a%360)+360)%360};
function headOf(R,ang){const b=[-R[0][2],-R[1][2]],a=ang*D2R,u=[R[0][0]*Math.sin(a)+R[0][1]*Math.cos(a),R[1][0]*Math.sin(a)+R[1][1]*Math.cos(a)],v=Math.hypot(b[0],b[1])>.5?b:u;return(Math.atan2(v[0],v[1])/D2R+360)%360}
const dev={R:null,h:null,t:0,src:'',decl:DECL,lock:false};let sensOn=false,fusionOk=false,lastHd=0;
function feed(R){dev.R=dev.R?ortho(dev.R.map((r,i)=>r.map((v,j)=>v*.65+R[i][j]*.35))):R;dev.t=performance.now();dev.h=(headOf(dev.R,sa())+dev.decl+360)%360;
 if(me&&me.spd<=1.5){const n=performance.now();if(n-lastHd>150){lastHd=n;setHd(dev.h);if(fol===2)map.setBearing(me.hdg);const t=$('#stt');if(t)t.innerHTML=statusIn()}}}
async function startCompass(){if(sensOn)return;sensOn=true;
 try{if(window.DeviceOrientationEvent&&DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted'){sensOn=false;return}}catch{sensOn=false;return}
 if('AbsoluteOrientationSensor'in window){try{const ps=await Promise.all(['accelerometer','magnetometer','gyroscope'].map(n=>navigator.permissions.query({name:n}).then(p=>p.state,()=>'granted')));
  if(ps.every(s=>s!=='denied')){const s=new AbsoluteOrientationSensor({frequency:30});s.onreading=()=>{if(!s.quaternion)return;fusionOk=true;dev.src='fusion';dev.lock=true;feed(quatR(s.quaternion))};s.onerror=()=>{fusionOk=false};s.start()}}catch{}}
 const ev=e=>{if(fusionOk||e.beta==null)return;let R;
  if(e.webkitCompassHeading!=null&&!isNaN(e.webkitCompassHeading)){dev.src='ios';dev.lock=true;const g=e.gamma||0,a0=headOf(eulR(0,e.beta,g),sa());R=eulR(a0-e.webkitCompassHeading,e.beta,g)}
  else if(e.alpha!=null&&(e.absolute||e.type==='deviceorientationabsolute')){dev.src='abs';dev.lock=true;R=eulR(e.alpha,e.beta,e.gamma||0)}
  else if(e.alpha!=null){if(dev.lock||window.ondeviceorientationabsolute!==undefined)return;dev.src='rel';R=eulR(e.alpha,e.beta,e.gamma||0)}
  else return;feed(R)};
 addEventListener('deviceorientationabsolute',ev,true);addEventListener('deviceorientation',ev,true)}

$('#fol').onclick=()=>{startLoc(true);fol=(fol+1)%3;fb();if(fol&&me)map.easeTo({center:[me.lo,me.la],zoom:Math.max(map.getZoom(),15),bearing:fol===2&&me.hdg!=null?me.hdg:map.getBearing(),duration:700})};
$('#pok').onclick=()=>{$('#perm').style.display='none';startLoc(true);maybeGuide()};$('#pno').onclick=()=>{$('#perm').style.display='none';maybeGuide()};
(async()=>{let st='prompt';try{st=(await navigator.permissions.query({name:'geolocation'})).state}catch{}
 if(st==='granted'){startLoc(false);addEventListener('pointerdown',()=>startCompass(),{once:true});maybeGuide()}else if(st==='prompt')$('#perm').style.display='flex';else maybeGuide()})();
/* ---------- AR ---------- */
const arE=$('#ar'),arV=$('#arv'),arL=$('#arl'),arI=$('#arinfo'),arC=$('#arch'),arR=$('#rad');let arOn=false,arS=null,arF=0,arT=null,arLt=0,arK='';
tb('#arb','<path d="M3 8a2 2 0 012-2h2l1.5-2h7L17 6h2a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V8z"/><circle cx="12" cy="12.5" r="3.5"/>','واقعیت افزوده');
function arTarget(){if(ride&&J)return J.pts[Math.min(rp+1,J.pts.length-1)];if(mmOn())return O;if(sel!=null)return sel;if(arT!=null)return arT;if(D!=null)return D;return me?nearest():null}
async function cam(){const tries=[{video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false},{video:{facingMode:'environment'},audio:false},{video:true,audio:false}];let er;
 for(const c of tries){try{return await navigator.mediaDevices.getUserMedia(c)}catch(e){er=e;if(e&&(e.name==='NotAllowedError'||e.name==='SecurityError'))break}}throw er}
async function openAR(){drawer(false);startLoc(true);
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){toast(isSecureContext?'دوربین در این مرورگر در دسترس نیست':'دوربین فقط روی HTTPS کار می‌کند');return}
 try{arS=await cam();arV.setAttribute('playsinline','');arV.muted=true;arV.srcObject=arS;await arV.play().catch(()=>{})}catch(e){toast(e&&e.name==='NotAllowedError'?'اجازه‌ی دوربین داده نشد؛ از تنظیمات مرورگر مجاز کنید':'دوربین در دسترس نیست');return}
 arOn=true;arK='';arE.style.display='block';hap(15);lockScreen();arLoop()}
function closeAR(){arOn=false;cancelAnimationFrame(arF);if(arS)arS.getTracks().forEach(t=>t.stop());arS=null;arV.srcObject=null;arE.style.display='none'}
$('#arb').onclick=openAR;$('#arx').onclick=closeAR;
function arLoop(t){if(!arOn)return;arF=requestAnimationFrame(arLoop);if(t-arLt<50)return;arLt=t;try{arDraw()}catch(e){console.warn(e)}}
function arDraw(){const W=arL.clientWidth||360,Hh=arL.clientHeight||640,dg=Math.hypot(W,Hh),td=Math.tan(34*D2R),th=td*W/dg,tv=td*Hh/dg,ang=sa()*D2R,ca=Math.cos(ang),sn=Math.sin(ang);
 if(!me){arI.innerHTML='<div><b>در انتظار موقعیت GPS…</b><span>بیرون از ساختمان و با مجوز موقعیت امتحان کنید</span></div>';arL.innerHTML='';return}
 let R=dev.R&&performance.now()-dev.t<3000?dev.R:null,decl=dev.decl;const live=!!R;let fb=false;
 if(!R&&me.hdg!=null){const q=me.hdg*D2R;R=[[Math.cos(q),0,-Math.sin(q)],[-Math.sin(q),0,-Math.cos(q)],[0,1,0]];decl=0;fb=true}
 if(!R){arL.innerHTML='';arI.innerHTML='<div><b>جهت‌یاب در دسترس نیست</b><span>چند قدم راه بروید تا جهت از حرکت شما تشخیص داده شود</span></div>';return}
 const P=(E,N,U)=>{const d0=R[0][0]*E+R[1][0]*N+R[2][0]*U,d1=R[0][1]*E+R[1][1]*N+R[2][1]*U,dp=-(R[0][2]*E+R[1][2]*N+R[2][2]*U);if(dp<.4)return null;const xs=d0*ca-d1*sn,ys=d0*sn+d1*ca;return[.5+(xs/dp)/th*.5,.5-(ys/dp)/tv*.5]};
 const bt=(la,lo)=>brg(me.la,me.lo,la,lo),hT=(headOf(R,sa())+decl+360)%360,t=arTarget(),TP=t==null?null:typeof t==='object'?t:{n:nm(t),la:ST[t][1],lo:ST[t][2],kind:'stop'};let h='';
 ST.forEach((s,i)=>{const d=dm(i);if(d>2000&&i!==t)return;const b=(bt(s[1],s[2])-decl)*D2R,p=P(d*Math.sin(b),d*Math.cos(b),d*.1+4);
  if(!p||p[0]<-.1||p[0]>1.1||p[1]<.02||p[1]>.98)return;const T=i===t;
  h+=`<div class="arl${T?' t':''}" style="left:${p[0]*100}%;top:${p[1]*100}%;font-size:${T?15:12}px"><div class="arc" style="background:${C[s[3][0]]}"></div><b>${esc(s[0])}</b><span>${dtxt(d)}</span></div>`});
 if(TP&&typeof t==='object'){const d0=hav(me.la,me.lo,TP.la,TP.lo),b0=(bt(TP.la,TP.lo)-decl)*D2R,p0=P(d0*Math.sin(b0),d0*Math.cos(b0),d0*.1+4);if(p0&&p0[0]>-.1&&p0[0]<1.1&&p0[1]>.02&&p0[1]<.98)h+=`<div class="arl t" style="left:${p0[0]*100}%;top:${p0[1]*100}%;font-size:15px"><div class="arc" style="background:${TP.c||'#5EEAD4'}"></div><b>${esc(TP.n)}</b><span>${dtxt(d0)}</span></div>`}
 if(TP){const d=hav(me.la,me.lo,TP.la,TP.lo),bb=bt(TP.la,TP.lo),b=(bb-decl)*D2R;
  for(let k=1;k<=7;k++){const dd=k*5;if(dd>d)break;const p=P(dd*Math.sin(b),dd*Math.cos(b),-1.5);if(!p||p[1]>.97||p[1]<.25||p[0]<-.1||p[0]>1.1)continue;const sc=Math.max(.35,Math.min(1.4,24/dd));
   h+=`<svg class="chv" viewBox="0 0 24 24" style="left:${p[0]*100}%;top:${p[1]*100}%;width:${56*sc}px;height:${56*sc}px;opacity:${1-k*.1}"><path d="M4 16l8-9 8 9" fill="none" stroke="#5EEAD4" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`}
  const rd=(bb-hT+540)%360-180,walk=Math.max(1,Math.round(d*1.25/80)),msg=d<35?(TP.kind==='stop'?'رسیدید؛ وارد ورودی ایستگاه شوید':'رسیدید'):Math.abs(rd)<15?'مستقیم بروید':Math.abs(rd)>140?'برگردید':rd>0?'به راست بچرخید':'به چپ بچرخید';
  arI.innerHTML=`<svg class="arr" viewBox="0 0 24 24" style="transform:rotate(${rd}deg)"><path d="M12 2l7 19-7-4-7 4z" fill="#5EEAD4"/></svg><div><b>${msg}</b><span>${esc(TP.n)} · ${dtxt(d)} · حدود ${nf(walk)} دقیقه پیاده${ride?' · نقطه‌ی بعد':''}</span></div>`}
 arL.innerHTML=h;
 const w=[],elv=Math.asin(Math.max(-1,Math.min(1,-R[2][2])));if(fb)w.push('جهت از حرکت شما تخمین زده می‌شود');else if(!live)w.push('جهت‌یاب در دسترس نیست');if(me.acc>60)w.push('دقت GPS پایین است؛ فاصله و جهت تقریبی‌اند');if(elv<-.6)w.push('گوشی را کمی بالا بیاورید');
 $('#arw').textContent=w.join(' · ');
 let rd='<circle cx="48" cy="48" r="46" fill="#0B1020cc" stroke="#ffffff30"/><circle cx="48" cy="48" r="23" fill="none" stroke="#ffffff20"/><path d="M48 48L27 5A50 50 0 0 1 69 5Z" fill="#ffffff18"/>';
 ST.forEach((s,i)=>{const d=dm(i);if(d>1500)return;const a=(bt(s[1],s[2])-hT)*D2R;rd+=`<circle cx="${48+Math.sin(a)*d/1500*44}" cy="${48-Math.cos(a)*d/1500*44}" r="${i===t?4.5:2.6}" fill="${i===t?'#5EEAD4':C[s[3][0]]}"/>`});
 if(TP&&typeof t==='object'){const d1=hav(me.la,me.lo,TP.la,TP.lo);if(d1<=1500){const a1=(bt(TP.la,TP.lo)-hT)*D2R;rd+=`<circle cx="${48+Math.sin(a1)*d1/1500*44}" cy="${48-Math.cos(a1)*d1/1500*44}" r="4.5" fill="#5EEAD4"/>`}}
  arR.innerHTML=rd+'<path d="M48 41l5 10H43z" fill="#fff"/>';
 const ns=(ride||sel!=null)?[]:ST.map((_,i)=>i).sort((a,b)=>dm(a)-dm(b)).slice(0,3),key=ns.join();
 if(key!==arK){arK=key;arC.innerHTML=ns.map(i=>`<button class="btn s" data-a="${i}">${esc(nm(i))}</button>`).join('');arC.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{arT=+b.dataset.a;hap(10)})}}
addEventListener('scroll',()=>{scrollTo(0,0);document.documentElement.scrollLeft=0},true);
/* ---------- زمان‌بندی قطارها ---------- */
const HWT={1:[4,7,10],2:[4,7,10],3:[6,9,12],4:[5,8,12],5:[10,12,15],6:[7,10,14],7:[8,11,15]};
const lineEnds=l=>ST.map((_,i)=>i).filter(i=>has(i,l)&&adj[i].filter(j=>has(j,l)).length===1);
const hwAt=(l,m,fri)=>{const h=HWT[l]||[8,10,12];return fri?h[2]:((m>=390&&m<570)||(m>=960&&m<1200))?h[0]:h[1]};
const SV=(l,fri)=>fri?[360,1320]:[l>=5?360:330,1350];
const bfsC=new Map();
function bfsLine(l,T){const k=l+'|'+T;if(bfsC.has(k))return bfsC.get(k);const off=new Map([[T,0]]),par=new Map(),q=[T];while(q.length){const x=q.shift();adj[x].forEach(y=>{if(has(y,l)&&!off.has(y)){off.set(y,off.get(x)+dst(x,y)/600+.6);par.set(y,x);q.push(y)}})}const r={off,par};bfsC.set(k,r);return r}
const onPath=(r,E,i)=>{for(let x=E;x!==undefined;x=r.par.get(x))if(x===i)return true;return false};
const farTerm=(l,from,cur)=>term(l,from,cur);
function trains(i,l,now){const fri=now.getDay()===5,mid=new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime(),E=lineEnds(l),out=new Map();
 E.forEach(T=>{const others=E.filter(e=>e!==T),m=others.length,hwk=(m===1&&E.length>2)?E.length-1:1,r=bfsLine(l,T);if(T!==i&&!r.off.has(i))return;
  const[f,la]=SV(l,fri);let k=0;for(let t=f;t<=la;t+=hwAt(l,t,fri)*hwk,k++){let dir,off;
   if(T===i){const n=adj[i].find(j=>has(j,l));dir=term(l,i,n);off=0}
   else{const Ej=others[k%m];if(Ej===i||!onPath(r,Ej,i))continue;dir=Ej;off=r.off.get(i)}
   const at=mid+(t+off)*60000;if(at<now.getTime()-20000)continue;if(!out.has(dir))out.set(dir,[]);const a=out.get(dir);if(a.length<3)a.push(at)}});
 return out}
function nextTrainMin(i,l,dir){const now=new Date,m=trains(i,l,now);let best=null;m.forEach((a,d)=>{if(dir!=null&&d!==dir)return;if(a[0]!=null&&(best==null||a[0]<best))best=a[0]});if(best==null&&dir!=null){m.forEach(a=>{if(best==null||a[0]<best)best=a[0]})}return best==null?null:Math.max(0,(best-now.getTime())/60000)}
const hm=ms=>{const d=new Date(ms);return pd(d.getHours())+':'+pd(d.getMinutes())};
function schedHtml(i){const now=new Date,fri=now.getDay()===5;let h='<div class="st" style="margin-top:12px"><b>برنامه‌ی حرکت قطارها</b> (برآورد بر اساس ساعت سرویس و فاصله‌ی معمول قطارها؛ جدول رسمی هر قطار منتشر نمی‌شود)</div>';
 ST[i][3].forEach(l=>{const[f,la]=SV(l,fri),m=trains(i,l,now);h+=`<div class="leg"><div class="hd">${lchip(l)}<span>اولین ${hm(new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime()+f*6e4)} · آخرین ${hm(new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime()+la*6e4)}</span></div>`;
  if(!m.size)h+='<div class="st">امروز قطار دیگری نیست</div>';
  m.forEach((a,d)=>{h+=`<div class="sr"><span>به سمت ${esc(nm(d))}</span><b data-at="${a[0]}">—</b><small>${a.slice(1).map(hm).join(' ، ')}</small></div>`});h+='</div>'});return h}
function tickSched(){const n=Date.now();let re=false;document.querySelectorAll('[data-at]').forEach(e=>{const s=Math.round((+e.dataset.at-n)/1000);if(s<-5)re=true;const q=Math.max(0,s),mm=Math.floor(q/60);e.textContent=mm?nf(mm)+' دقیقه و '+nf(q%60)+' ثانیه':nf(q)+' ثانیه'});if(re&&!(ds&&ds.m))show()}
setInterval(tickSched,1000);
/* ---------- لایه‌ها، سبک‌ها، BRT و اتوبوس ---------- */
const BRT=CITYD.BRT;
const LAY={metro:['mc','mm','sc','hit'],brt:['brc','brl','brs'],bus:['bus','exl','exs'],mt:['trl','pk2']};
let LS={metro:true,brt:false,bus:false,mt:false},th='night',extLb=[];
try{Object.assign(LS,JSON.parse(localStorage.getItem('ly')||'{}'));th=localStorage.getItem('th')||'night'}catch{}
const rdx=r=>['match',['get','class'],['motorway','trunk'],r[0],['primary'],r[1],['secondary','tertiary'],r[2],r[3]];
const TH={
 night:{bg:'#0B1020',lc:'#0F1D2B',pk:'#10263A',wt:'#0A2C4A',rd:['#42548F','#364780','#2D3B6C','#222E55'],bd:['#1B2442','#2B3A6C','#4A5FA6'],op:.94,ui:'d'},
 neon:{bg:'#06080D',lc:'#0A0D14',pk:'#0B1018',wt:'#07131F',rd:['#2B3340','#242B37','#1D232D','#171C25'],bd:['#20242B','#2D323B','#3F4551'],op:.8,bo:1,boc:'#9AA3B5',rc:'#3B82F6',ui:'d'},
 light:{bg:'#E4E4E1',lc:'#DDDDD9',pk:'#D4D4CF',wt:'#7FA9D8',rd:['#FFFFFF','#FFFFFF','#FAFAF8','#F4F4F1'],bd:['#FFFFFF','#F4F4F1','#E5E5E0'],op:1,ui:'l'},
 nature:{bg:'#E7E0CF',lc:'#CBD6B0',pk:'#B7CC98',wt:'#9CC4DD',rd:['#FFFFFF','#FFFFFF','#F7F4EA','#EFEADB'],bd:['#EAE4D6','#DDD6C5','#CFC7B2'],op:.9,rc:'#E5322D',ui:'l'}};
const vis=(ids,on)=>ids.forEach(i=>map.getLayer(i)&&map.setLayoutProperty(i,'visibility',on?'visible':'none'));
const PP=(i,p,v)=>{if(map.getLayer(i))map.setPaintProperty(i,p,v)};
function applyLayers(){if(!map.getSource('dem'))return;for(const k in LAY)vis(LAY[k],LS[k]);
 const B=document.body.classList;B.toggle('nometro',!LS.metro);B.toggle('sbrt',LS.brt);B.toggle('smt',LS.mt);
 document.querySelectorAll('#lyr button').forEach(b=>b.classList.toggle('on',!!LS[b.dataset.l]));
 const relief=LS.mt;vis(['hs'],relief);try{map.setTerrain(relief?{source:'dem',exaggeration:1.3}:null)}catch{}
 vis(['bo'],!!TH[th].bo);try{localStorage.setItem('ly',JSON.stringify(LS))}catch{}if(LS.mt)updPeaks();updLabels();syncB()}
function syncB(){const p=map.getPitch()>6;vis(['bd'],p);vis(['bd2'],!p)}
map.on('moveend',()=>{if(map.getSource('dem'))syncB()});
function applyTheme(k,auto){th=k;const t=TH[k];if(!map.getSource('dem'))return;
 PP('bg','background-color',t.bg);{const lt=t.ui==='l';PP('rn','text-color',lt?'#3A4256':'#B8C2E6');PP('rn','text-halo-color',lt?'#FFFFFF':t.bg);PP('hn','text-color',lt?'#667090':'#8E99B8');PP('hn','text-halo-color',lt?'#FFFFFF':t.bg)}PP('lc','fill-color',t.lc);PP('pk','fill-color',t.pk);PP('wt','fill-color',t.wt);PP('ww','line-color',t.wt);PP('rd','line-color',rdx(t.rd));
 PP('bd','fill-extrusion-color',['interpolate',['linear'],['coalesce',['get','render_height'],6],0,t.bd[0],40,t.bd[1],120,t.bd[2]]);PP('bd','fill-extrusion-opacity',t.op);PP('bd2','fill-color',t.bd[1]);PP('bd2','fill-opacity',t.op);
 if(t.boc)PP('bo','line-color',t.boc);PP('rl','line-color',t.rc||['get','c']);PP('rg','line-color',t.rc||'#ffffff');PP('mc','line-color',t.ui==='l'?'#FFFFFF':'#0B1020');
 document.documentElement.classList.toggle('lt',t.ui==='l');document.querySelectorAll('#thm button').forEach(b=>b.classList.toggle('on',b.dataset.t===k));
 try{localStorage.setItem('th',k)}catch{}applyLayers();if(auto){if(k==='light')setView('iso');else if(k==='nature'||k==='neon')setView('d3');else setView('top')}}
function brtData(){const L=[],P=[];BRT.forEach(r=>{L.push({type:'Feature',properties:{c:r.c},geometry:{type:'LineString',coordinates:r.s.map(s=>[s[2],s[1]])}});r.s.forEach(s=>P.push({type:'Feature',properties:{c:r.c},geometry:{type:'Point',coordinates:[s[2],s[1]]}}))});return[FC(L),FC(P)]}
function loadExt(d){const L=[],P=[];(d&&d.lines||[]).forEach(r=>{const c=r.c||'#F7B538',s=(r.s||[]).filter(x=>x.length>=3);if(s.length>1)L.push({type:'Feature',properties:{c},geometry:{type:'LineString',coordinates:s.map(x=>[x[2],x[1]])}});
  s.forEach(x=>P.push({type:'Feature',properties:{c},geometry:{type:'Point',coordinates:[x[2],x[1]]}}))});
 map.getSource('exl').setData(FC(L));map.getSource('exs').setData(FC(P))}
map.on('load',()=>{
 map.addSource('dem',{type:'raster-dem',tiles:['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],tileSize:256,maxzoom:14,encoding:'terrarium'});
 const[bl,bp]=brtData();['br','brp','exl','exs','mtr','rtw'].forEach(i=>map.addSource(i,{type:'geojson',data:FC([])}));map.getSource('br').setData(bl);map.getSource('brp').setData(bp);
 const A=(l,b)=>map.addLayer(Object.assign({layout:{}},l,{layout:Object.assign({visibility:'none'},l.layout||{})}),b);
 A({id:'hs',type:'hillshade',source:'dem',paint:{'hillshade-exaggeration':.55,'hillshade-shadow-color':'#6b5d45','hillshade-highlight-color':'#ffffff','hillshade-accent-color':'#8c7b5a'}},'wt');
 A({id:'bd2',type:'fill',source:o,'source-layer':'building',minzoom:14,layout:{visibility:'visible'},paint:{'fill-color':'#2B3A6C','fill-opacity':.9}},'mc');
 A({id:'bo',type:'line',source:o,'source-layer':'building',minzoom:15,paint:{'line-color':'#9AA3B5','line-width':.7,'line-opacity':.85}},'mc');
 A({id:'trl',type:'line',source:o,'source-layer':'transportation',minzoom:11,filter:['in',['get','class'],['literal',['path','track']]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#D9822B','line-width':['interpolate',['linear'],['zoom'],11,1.2,16,3.6],'line-dasharray':[2,1.2]}},'mc');
 A({id:'pk2',type:'circle',source:o,'source-layer':'mountain_peak',paint:{'circle-radius':7,'circle-color':'#E5322D','circle-stroke-color':'#fff','circle-stroke-width':2}},'mc');
 A({id:'bus',type:'circle',source:o,'source-layer':'poi',minzoom:14,filter:['==',['get','class'],'bus'],paint:{'circle-radius':['interpolate',['linear'],['zoom'],14,2,18,5],'circle-color':'#F7B538','circle-stroke-color':'#0B1020','circle-stroke-width':1}},'mc');
 A({id:'exl',type:'line',source:'exl',layout:{'line-cap':'round'},paint:{'line-color':['get','c'],'line-width':3,'line-dasharray':[3,1.5]}},'mc');
 A({id:'exs',type:'circle',source:'exs',paint:{'circle-radius':3.5,'circle-color':['get','c'],'circle-stroke-color':'#fff','circle-stroke-width':1}},'mc');
 A({id:'brc',type:'line',source:'br',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#0B1020','line-width':['interpolate',['linear'],['zoom'],9,3,16,9]}},'mc');
 A({id:'brl',type:'line',source:'br',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['get','c'],'line-width':['interpolate',['linear'],['zoom'],9,1.8,16,5.5]}},'mc');
 A({id:'brs',type:'circle',source:'brp',paint:{'circle-radius':['interpolate',['linear'],['zoom'],9,1.8,16,5],'circle-color':'#fff','circle-stroke-color':['get','c'],'circle-stroke-width':2}},'mc');
 map.addLayer({id:'rwl',type:'line',source:'rtw',layout:{'line-cap':'round'},paint:{'line-color':'#4DA3FF','line-width':4.5,'line-dasharray':[1.1,1.7]}},'ac');
 map.addLayer({id:'rdot',type:'line',source:'rt',layout:{'line-cap':'round'},paint:{'line-color':'#fff','line-width':2.6,'line-dasharray':[.01,2.2]}},'ac');
 map.addLayer({id:'mtc',type:'line',source:'mtr',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#fff','line-width':9}},'ac');
 map.addLayer({id:'mtl',type:'line',source:'mtr',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#E5322D','line-width':5}},'ac');
 /* نام خیابان/کوچه و پلاک */
  const NM=['coalesce',['get','name:fa'],['get','name'],['get','name_en']],FN=['Noto Sans Regular'];
  map.addLayer({id:'rn',type:'symbol',source:o,'source-layer':'transportation_name',minzoom:13.5,layout:{'symbol-placement':'line','text-field':NM,'text-font':FN,'text-size':['interpolate',['linear'],['zoom'],13.5,10,17,14],'text-max-angle':35,'symbol-spacing':260},paint:{'text-color':'#B8C2E6','text-halo-color':'#0B1020','text-halo-width':1.6}});
  map.addLayer({id:'hn',type:'symbol',source:o,'source-layer':'housenumber',minzoom:16.5,layout:{'text-field':['get','housenumber'],'text-font':FN,'text-size':['interpolate',['linear'],['zoom'],16.5,10,19,13]},paint:{'text-color':'#8E99B8','text-halo-color':'#0B1020','text-halo-width':1.4}});
  try{loadExt(JSON.parse(localStorage.getItem('ext')||'null'))}catch{}
 applyTheme(th,false);
 map.on('click','pk2',e=>{const f=e.features[0],p=f.properties;if(lpFired)return;mtPick({name:p.name||p['name:latin']||p.name_en||'قله',ele:p.ele,lng:f.geometry.coordinates[0],lat:f.geometry.coordinates[1]})});
});
document.querySelectorAll('#lyr button').forEach(b=>b.onclick=()=>{LS[b.dataset.l]=!LS[b.dataset.l];applyLayers();hap(8)});
document.querySelectorAll('#thm button').forEach(b=>b.onclick=()=>{applyTheme(b.dataset.t,true);hap(8)});
$('#only').onclick=()=>{LS={metro:false,brt:false,bus:false,mt:false};applyLayers();toast('فقط نقشه‌ی شهر');hap(12)};
$('#extb').onclick=()=>$('#extf').click();
$('#extf').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const d=JSON.parse(await f.text());if(!d.lines)throw 0;localStorage.setItem('ext',JSON.stringify(d));loadExt(d);LS.bus=true;applyLayers();toast('داده‌ی خطوط بارگذاری شد')}catch{toast('فرمت فایل درست نیست')}};
/* ---------- مسیر کوه ---------- */
let mtS=null,mtNum=[];const pkMk=new Map();let pkT=null;
function updPeaks(){clearTimeout(pkT);pkT=setTimeout(()=>{if(!LS.mt||!map.getSource('o')||map.getZoom()<9)return;
 const c=map.getCenter(),seen=new Set(),L=[];map.querySourceFeatures('o',{sourceLayer:'mountain_peak'}).forEach(f=>{const p=f.properties,g=f.geometry.coordinates,n=p.name||p['name:latin']||p.name_en;if(!n)return;const k=n+g[0].toFixed(3);if(seen.has(k))return;seen.add(k);L.push({k,n,e:p.ele,g,d:hav(c.lat,c.lng,g[1],g[0])})});
 L.sort((a,b)=>a.d-b.d);const top=L.slice(0,45),keep=new Set(top.map(x=>x.k));pkMk.forEach((m,k)=>{if(!keep.has(k)){m.remove();pkMk.delete(k)}});
 top.forEach(x=>{if(pkMk.has(x.k))return;const e=document.createElement('div');e.className='lbl pkl';e.textContent=x.n+(x.e?' · '+nf(x.e)+' م':'');pkMk.set(x.k,new maplibregl.Marker({element:e,anchor:'top'}).setLngLat(x.g).addTo(map))})},500)}
map.on('moveend',updPeaks);
function mtClear(){mtS=null;mtNum.forEach(m=>m.remove());mtNum=[];if(map.getSource('mtr'))map.getSource('mtr').setData(FC([]))}
function mtPick(p){D=null;O=null;pill.value='';$('#clr').hidden=true;sel=null;if(mmAlt.length||ride){mmAlt=[];J=null;ride=false;navBar();map.getSource('rt').setData(FC([]));map.setPaintProperty('mm','line-opacity',1);paintPins()}
 mtClear();mtS={p,res:null};show();snap('peek');map.easeTo({center:[p.lng,p.lat],padding:{bottom:pb()},duration:500});hap(20)}
function mtPoint(ll){mtPick({name:'نقطه‌ی انتخابی',ele:null,lng:ll.lng,lat:ll.lat});elev(ll.lng,ll.lat).then(v=>{if(mtS&&mtS.p.lng===ll.lng){mtS.p.ele=Math.round(v);show()}}).catch(()=>{})}
const demC=new Map();
function demTile(z,x,y){const k=z+'/'+x+'/'+y;if(!demC.has(k))demC.set(k,(async()=>{const r=await fetch('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'+k+'.png');if(!r.ok)throw 0;const b=await createImageBitmap(await r.blob()),c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(b,0,0);return g.getImageData(0,0,256,256).data})());return demC.get(k)}
async function elev(lo,la){const z=12,n=2**z,fx=(lo+180)/360*n,r=la*Math.PI/180,fy=(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n,x=Math.floor(fx),y=Math.floor(fy),d=await demTile(z,x,y),i=(Math.min(255,Math.floor((fy-y)*256))*256+Math.min(255,Math.floor((fx-x)*256)))*4;return d[i]*256+d[i+1]+d[i+2]/256-32768}
class Heap{constructor(){this.a=[]}push(x){const a=this.a;a.push(x);let i=a.length-1;while(i>0){const p=(i-1)>>1;if(a[p][0]<=a[i][0])break;[a[p],a[i]]=[a[i],a[p]];i=p}}pop(){const a=this.a,t=a[0],l=a.pop();if(a.length){a[0]=l;let i=0;for(;;){let m=i;const c=2*i+1,d=c+1;if(c<a.length&&a[c][0]<a[m][0])m=c;if(d<a.length&&a[d][0]<a[m][0])m=d;if(m===i)break;[a[m],a[i]]=[a[i],a[m]];i=m}}return t}get n(){return this.a.length}}
function trailGraph(){const N=[],A=[],ix=new Map(),K=2e4;
 const get=(lo,la)=>{const kx=Math.round(lo*K),ky=Math.round(la*K);for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const v=ix.get((kx+dx)+','+(ky+dy));if(v!=null)return v}const id=N.length;N.push([lo,la]);A.push([]);ix.set(kx+','+ky,id);return id};
 const fs=map.querySourceFeatures('o',{sourceLayer:'transportation',filter:['in',['get','class'],['literal',['path','track','minor','service','tertiary','secondary','primary','pedestrian']]]});
 fs.forEach(f=>{const g=f.geometry,m=(f.properties.class==='path'||f.properties.class==='track')?1:1.4,ls=g.type==='MultiLineString'?g.coordinates:g.type==='LineString'?[g.coordinates]:[];
  ls.forEach(c=>{let p=null;c.forEach(q=>{const n=get(q[0],q[1]);if(p!=null&&p!==n){const d=hav(N[p][1],N[p][0],q[1],q[0]);A[p].push([n,d,m]);A[n].push([p,d,m])}p=n})})});return{N,A,c:fs.length}}
const nearN=(N,lo,la)=>{let b=-1,bd=1e9;N.forEach((n,i)=>{const d=hav(la,lo,n[1],n[0]);if(d<bd){bd=d;b=i}});return[b,bd]};
async function mtPlan(){if(!mtS)return;const t=mtS.p,c0=map.getCenter(),s=me?[me.lo,me.la]:[c0.lng,c0.lat],sd=hav(s[1],s[0],t.lat,t.lng);
 if(sd>14000){toast('فاصله زیاد است؛ مقصدی نزدیک‌تر (زیر ۱۴ کیلومتر) انتخاب کنید');return}
 toast('در حال تحلیل مسیرهای پیاده‌روی…');LS.mt=true;applyLayers();
 map.fitBounds(new maplibregl.LngLatBounds(s,s).extend([t.lng,t.lat]),{padding:{top:120,left:40,right:40,bottom:snaps().peek+40},maxZoom:13.6,duration:600});
 await new Promise(r=>{const f=()=>{map.off('idle',f);r()};setTimeout(()=>map.once('idle',r),700)});await new Promise(r=>setTimeout(r,400));
 const G=trailGraph(),[a,da]=nearN(G.N,s[0],s[1]),[b,db]=nearN(G.N,t.lng,t.lat);
 if(!G.N.length||da>1500||db>800){toast('مسیر پیاده‌روی نزدیک پیدا نشد؛ نقشه را روی منطقه ببرید و بزرگ‌نمایی کنید');return}
 const D=new Float64Array(G.N.length).fill(1e18),P=new Int32Array(G.N.length).fill(-1),H=new Heap;D[a]=0;H.push([0,a]);
 while(H.n){const[d,u]=H.pop();if(d>D[u])continue;if(u===b)break;for(const[v,w,m]of G.A[u]){const nd=d+w*m;if(nd<D[v]){D[v]=nd;P[v]=u;H.push([nd,v])}}}
 if(P[b]<0&&a!==b){toast('اتصالی بین مبدأ و مقصد در داده‌های این ناحیه پیدا نشد');return}
 const co=[];for(let v=b;v!==-1;v=P[v])co.push(G.N[v]);co.reverse();co.unshift(s);co.push([t.lng,t.lat]);
 let tot=0;const cum=[0];for(let i=1;i<co.length;i++){tot+=hav(co[i-1][1],co[i-1][0],co[i][1],co[i][0]);cum.push(tot)}
 const step=Math.max(25,tot/160),pts=[];for(let d=0,i=1;d<=tot;d+=step){while(i<co.length-1&&cum[i]<d)i++;const f=(d-cum[i-1])/((cum[i]-cum[i-1])||1);pts.push([co[i-1][0]+(co[i][0]-co[i-1][0])*f,co[i-1][1]+(co[i][1]-co[i-1][1])*f,d])}
 let prof=null,asc=0,des=0;try{const el=await Promise.all(pts.map(p=>elev(p[0],p[1])));prof=el.map((e,i)=>[pts[i][2],e]);for(let i=1;i<el.length;i++){const dz=el[i]-el[i-1];if(Math.abs(dz)<40){if(dz>0)asc+=dz;else des-=dz}}}catch{}
 mtS.res={tot,asc,des,prof,time:tot/1000/4.8*60+asc/600*60+des/1800*60};
 map.getSource('mtr').setData(FC([{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:co}}]));
 mtNum.forEach(m=>m.remove());mtNum=[];for(let k=1;k*1000<tot&&k<40;k++){let i=1;while(cum[i]<k*1000)i++;const f=(k*1000-cum[i-1])/((cum[i]-cum[i-1])||1),e=document.createElement('div');e.className='num';e.textContent=nf(k);mtNum.push(new maplibregl.Marker({element:e}).setLngLat([co[i-1][0]+(co[i][0]-co[i-1][0])*f,co[i-1][1]+(co[i][1]-co[i-1][1])*f]).addTo(map))}
 hap(25);show();snap('half')}
function profSvg(p){if(!p||p.length<2)return'<div class="st">نیمرخ ارتفاعی در دسترس نیست (اینترنت لازم است)</div>';const es=p.map(x=>x[1]),mn=Math.min(...es),mx=Math.max(...es),T=p[p.length-1][0],X=d=>d/T*300,Y=e=>74-(e-mn)/((mx-mn)||1)*64;
 return`<svg viewBox="0 0 300 84" width="100%" style="margin:6px 0"><path d="M0 84L${p.map(x=>X(x[0]).toFixed(1)+' '+Y(x[1]).toFixed(1)).join('L')}L300 84Z" fill="var(--ac)" opacity=".28"/><path d="M${p.map(x=>X(x[0]).toFixed(1)+' '+Y(x[1]).toFixed(1)).join('L')}" fill="none" stroke="var(--ac)" stroke-width="2"/></svg><div class="ax"><span>${nf(mn)} م</span><span>ارتفاع (متر)</span><span>${nf(mx)} م</span></div>`}
function mtHtml(){const p=mtS.p,r=mtS.res;let h=`<div class="od"><small>مقصد کوهنوردی</small><b style="white-space:normal">${p.name}</b><small>${p.ele?'ارتفاع '+nf(p.ele)+' متر':''}${me?(p.ele?' · ':'')+dtxt(hav(me.la,me.lo,p.lat,p.lng))+' فاصله‌ی مستقیم از شما':''}</small></div>`,b='';
 if(r){h+=`<div class="kps" style="margin-top:8px"><div class="kp"><b>${(r.tot/1000).toLocaleString('fa-IR',{maximumFractionDigits:1})} کیلومتر</b><span>طول مسیر</span></div><div class="kp"><b>${nf(r.asc)} متر</b><span>صعود</span></div><div class="kp"><b>${Math.floor(r.time/60)?nf(Math.floor(r.time/60))+' ساعت ':''}${nf(r.time%60)} دقیقه</b><span>زمان تخمینی</span></div></div><button class="btn s" id="mtx" style="margin-top:8px">بستن مسیر</button>`;
  b=profSvg(r.prof)+`<div class="st" style="margin-top:10px">مسیر از داده‌های OpenStreetMap و ارتفاع از مدل رقومی زمین محاسبه شده و تقریبی است. قبل از صعود وضعیت هوا و مسیر را بررسی کنید و با هم‌گروهی و تجهیزات مناسب بروید. عدد روی خط، کیلومتر مسیر است.</div>`}
 else h+=`<div class="row" style="margin-top:8px"><button class="btn" id="mtgo" style="margin:0">مسیر کوهنوردی ${me?'از موقعیت من':'از مرکز نقشه'}</button><button class="btn s" id="mtx" style="flex:none;width:80px">بستن</button></div>`;
 return[h,b]}
/* ---------- آفلاین ---------- */
const lx=(g,z)=>Math.floor((g+180)/360*2**z),ly=(a,z)=>{const r=a*Math.PI/180;return Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*2**z)};
$('#ofl').onclick=async()=>{$('#offm').style.display='flex';$('#offt').textContent='تعداد کاشی‌های ذخیره‌شده: '+nf(await tcount())+'. با ذخیره‌ی نقشه '+CITYD.offline.label+' (تا بزرگنمایی '+nf(CITYD.offline.maxZoom)+') برنامه بدون اینترنت هم کار می‌کند.'};
$('#offc').onclick=()=>$('#offm').style.display='none';
$('#offg').onclick=async()=>{const T=await tpl();if(!T){$('#offt').textContent='برای دانلود به اینترنت نیاز است.';return}
 const bb=CITYD.offline.bbox,L=[];for(let z=0;z<=CITYD.offline.maxZoom;z++)for(let x=lx(bb[0],z);x<=lx(bb[2],z);x++)for(let y=ly(bb[3],z);y<=ly(bb[1],z);y++)L.push([z,x,y]);
 const tot=L.length;let n=0;$('#offg').disabled=true;
 const w=async()=>{while(L.length){const[z,x,y]=L.pop(),k=z+'/'+x+'/'+y;if(!await tget(k)){try{const r=await fetch(T.replace('{z}',z).replace('{x}',x).replace('{y}',y));if(r.ok)await tput(k,await r.arrayBuffer())}catch{}}n++;if(n%8===0){$('#offp').style.width=n/tot*100+'%';$('#offt').textContent='در حال ذخیره: '+nf(n)+' از '+nf(tot)}}};
 await Promise.all([w(),w(),w(),w(),w(),w()]);$('#offp').style.width='100%';$('#offt').textContent=CITYD.offline.label+' ذخیره شد و آفلاین در دسترس است.';$('#offg').disabled=false};
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
/* companion.js از window.show استفاده می‌کند؛ در ماژول، توابع سطح بالا global نیستند */
window.show=show;
/* فقط در build تست: دسترسی تست‌های مرورگر به وضعیت داخلی ماژول (در build تولید حذف می‌شود) */
if(import.meta.env.MODE==='test')window.__aztaEval=c=>eval(c);
/* پل کوچک برای ماژول‌های جانبی (شخصی‌سازی): فقط خواندن داده و فرمان مسیریابی */
window.AztaApp={map,crowd:crowdAt,mode:()=>mode,pickPoint:(la,lo)=>{let i=null,b=1e9;ST.forEach((s,k)=>{const d=hav(la,lo,s[1],s[2]);if(d<b){b=d;i=k}});if(i!=null)pick(i,mode,{lo,la})},sel:()=>sel,alt:()=>[mmAlt,mmI],setAlt:(i,r)=>{mmAlt[i]=r},redraw:()=>mmDraw(false),st:()=>ST,od:()=>[O,D],toast,go:(o,d)=>{if(o!=null){O=o;OP=null}if(d!=null){D=d;DP=null}plan()}};
import('./prefs-ui.js');import('./street-ui.js');import('./offline-ui.js');import('./extras-ui.js');import('./geo-ui.js');import('./viz-ui.js');
