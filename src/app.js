const ST=CITYD.ST,ED=CITYD.ED;
'use strict';
const $=s=>document.querySelector(s),nf=n=>Math.round(n).toLocaleString('fa-IR'),pd=n=>String(n).padStart(2,'0').replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
const C=CITYD.C;
const Ic=(p,w=22)=>`<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const IC={walk:'<circle cx="13" cy="4.5" r="2"/><path d="M9 21l2-6 3 1 1 5M11 15l-1-4 3-2 3 3 3 1M10 11l-3 3"/>',bike:'<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-8h5l3 8M10 8l2 8M13 5h3"/>',car:'<path d="M4 17v-4l2-5.2A2 2 0 018 6.5h8a2 2 0 011.9 1.3L20 13v4M3 13h18"/><path d="M4 17h2v2H4zM18 17h2v2h-2z"/><circle cx="7.5" cy="15" r=".5"/><circle cx="16.5" cy="15" r=".5"/>',metro:'<rect x="5" y="3" width="14" height="15" rx="4"/><path d="M5 12h14M9 21l2-3M15 21l-2-3"/><circle cx="9" cy="15" r=".7"/><circle cx="15" cy="15" r=".7"/>',bus:'<rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16M7 21v-3M17 21v-3"/><circle cx="8" cy="14.5" r=".7"/><circle cx="16" cy="14.5" r=".7"/>',brt:'<rect x="3" y="5" width="18" height="11" rx="3"/><path d="M3 11h18M7 19h.01M17 19h.01M8 5V3M16 5V3"/>',multi:'<path d="M4 7h9M4 17h9M13 7l7 5-7 5"/>',play:'<path d="M7 4.5v15l12-7.5-12-7.5z"/>',home:'<path d="M4 11l8-7 8 7M6 10v10h12V10"/>',work:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M3 13h18"/>',up:'<path d="M5 15l7-7 7 7"/>',flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',ar:'<path d="M4 8V6a2 2 0 012-2h2M16 4h2a2 2 0 012 2v2M20 16v2a2 2 0 01-2 2h-2M8 20H6a2 2 0 01-2-2v-2"/><circle cx="12" cy="12" r="3"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',turn:'<path d="M12 20V8M6 14l6-6 6 6"/>',stop:'<path d="M6 6l12 12M18 6L6 18"/>',loc:'<circle cx="12" cy="12" r="3.5"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',swp:'<path d="M7 4v16M7 20l-3-3M7 20l3-3M17 20V4M17 4l-3 3M17 4l3 3"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',lay:'<path d="M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5"/>',dl:'<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',nav:'<path d="M12 2l7 19-7-4-7 4 7-19z"/>',cmp:'<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>'};
for (const k of 'walk bike car metro bus brt multi play home work up clock turn stop swp dl nav'.split(' ')) if (IC[k] !== undefined) IC[k] = window.AztaSolid[k];
Object.assign(IC,((a)=>({x:a.close,ar:a.ar,cmp:a.compass,lay:a.layers,loc:a.front,flag:a.origin}))(window.AztaIcons));
$('#gps').innerHTML=Ic(IC.loc,20);const tb=(id,ic,l)=>{$(id).innerHTML=Ic(ic,20)+'<span>'+l+'</span>'};tb('#fol',IC.nav,'دنبال کردن');tb('#ofl',IC.dl,'نقشه آفلاین');tb('#cmp',IC.cmp,'جهت شمال');tb('#arb',IC.ar,'واقعیت افزوده');tb('#aut',window.AztaSolid.full,'تمام‌صفحه خودکار: روشن');
/* ---------- گراف ---------- */
const nm=i=>ST[i][0],lab=(i,p)=>p?'نزدیک '+ST[i][0]:ST[i][0],pillTxt=(i,p)=>window.AztaLang?AztaLang.tr(lab(i,p)):lab(i,p),adj=ST.map(()=>[]);ED.forEach(([a,b])=>{adj[a].push(b);adj[b].push(a)});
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
 if(!tplP)tplP=(async()=>{try{const r=await fetch('https://tiles.openfreemap.org/planet');if(!r.ok)throw new Error('HTTP '+r.status);TPL=(await r.json()).tiles[0];localStorage.setItem('tpl',TPL);tplFail=0}catch{tplFail=Date.now();if(!tileWarned){tileWarned=true;try{toast('اتصال اینترنت برقرار نیست')}catch{}}}tplP=null;return TPL})();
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
const LITE=!!((navigator.deviceMemory&&navigator.deviceMemory<=2)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4)||(navigator.connection&&navigator.connection.saveData));window.AZTA_LITE=LITE; /* گوشی ضعیف یا «صرفه‌جویی در داده»: کیفیت پیش‌فرض پایین‌تر */ const map=new maplibregl.Map({container:'map',center:CITYD.center,zoom:CITYD.zoom,maxZoom:21,minZoom:8,maxPitch:85,pixelRatio:Math.min(devicePixelRatio||1,LITE?1.5:2),fadeDuration:0,transformRequest:(u,t)=>{if(t==='Glyphs'){const m=/\/(\d+)-\d+\.pbf$/.exec(u);if(m&&![0,1536,8192,64256,65024].includes(+m[1]))return{url:u.replace(/\/\d+-\d+\.pbf$/,'/8192-8447.pbf')}}},attributionControl:{compact:true,customAttribution:'<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> داده‌ی <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'},
 style:{version:8,glyphs:new URL('./',location.href).href+'glyphs/{fontstack}/{range}.pbf',light:{anchor:'viewport',color:'#9FB3FF',intensity:.35,position:[1.4,210,45]},sources:{o:{type:'vector',tiles:['tc://{z}/{x}/{y}'],minzoom:0,maxzoom:14}},layers:[
 {id:'bg',type:'background',paint:{'background-color':'#0B1020'}},
 sl('lc','fill','landcover',{'fill-color':'#0F1D2B','fill-opacity':.9}),sl('pk','fill','park',{'fill-color':'#10263A'}),
 sl('wt','fill','water',{'fill-color':'#0A2C4A'}),sl('ww','line','waterway',{'line-color':'#0A2C4A','line-width':1}),
 sl('rd','line','transportation',{'line-color':['match',['get','class'],['motorway','trunk'],'#42548F',['primary'],'#364780',['secondary','tertiary'],'#2D3B6C','#222E55'],'line-width':['interpolate',['exponential',1.5],['zoom'],8,rw(1,.6,.3,.1),12,rw(3,2.2,1.6,.8),15,rw(8,6.5,5,3),18,rw(30,24,18,10)]},{filter:['all',['==',['geometry-type'],'LineString'],['in',['get','class'],['literal',['motorway','trunk','primary','secondary','tertiary','minor','service']]]],layout:{'line-cap':'round','line-join':'round'}}),
 sl('bd','fill-extrusion','building',{'fill-extrusion-color':['interpolate',['linear'],['coalesce',['get','render_height'],6],0,'#1B2442',40,'#2B3A6C',120,'#4A5FA6'],'fill-extrusion-height':['coalesce',['get','render_height'],6],'fill-extrusion-base':['coalesce',['get','render_min_height'],0],'fill-extrusion-opacity':.94},{minzoom:14})]}});
/* ---------- لایه‌های مترو ---------- */
const lineFeats=[];ED.forEach(([a,b])=>{const cm=ST[a][3].filter(l=>has(b,l));cm.forEach((l,k)=>lineFeats.push({type:'Feature',properties:{c:C[l],l,o:k-(cm.length-1)/2},geometry:{type:'LineString',coordinates:AztaCity.edgeGeometry(CITYD.tracks,a,b,[[ST[a][2],ST[a][1]],[ST[b][2],ST[b][1]]])}}))});
const stFeats=ST.map((s,i)=>({type:'Feature',id:i,properties:{i,ic:s[3].length>1?1:0},geometry:{type:'Point',coordinates:[s[2],s[1]]}}));
const FC=f=>({type:'FeatureCollection',features:f});
let tapForce=null,OP=null,DP=null,oMan=false;const TAPMAX=5000;
let O=null,D=null,J=null,ride=false,rp=0,sel=null,viewK='top',focusM=false,me=null;
map.on('load',()=>{ if(map.getSource('ml'))return;
 map.addSource('ml',{type:'geojson',data:FC(lineFeats)});map.addSource('sts',{type:'geojson',data:FC(stFeats)});map.addSource('rt',{type:'geojson',data:FC([])});map.addSource('pn',{type:'geojson',data:FC([])});map.addSource('acc',{type:'geojson',data:FC([])});map.addSource('pp',{type:'geojson',data:FC([])});
 const wf=(a,b,c)=>['interpolate',['linear'],['zoom'],9,a,13,b,16,c],of=k=>['interpolate',['linear'],['zoom'],10,['*',['get','o'],2*k],16,['*',['get','o'],10*k]];
 map.addLayer({id:'mc',type:'line',source:'ml',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#0B1020','line-width':wf(5.5,9,13),'line-offset':of(1)}});
 map.addLayer({id:'mm',type:'line',source:'ml',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['get','c'],'line-width':wf(3,6,10),'line-offset':of(1)}});
 map.addLayer({id:'rg',type:'line',source:'rt',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#fff','line-opacity':.28,'line-width':wf(11,14,18)}});
 map.addLayer({id:'rl',type:'line',source:'rt',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['get','c'],'line-width':wf(4,7,11)}});
 map.addLayer({id:'ac',type:'fill',source:'acc',paint:{'fill-color':'#D9A441','fill-opacity':.16}});
 map.addLayer({id:'sc',type:'circle',source:'sts',paint:{'circle-radius':['interpolate',['linear'],['zoom'],9,['case',['==',['get','ic'],1],3,1.8],14,['case',['==',['get','ic'],1],8,5.5],17,['case',['==',['get','ic'],1],12,8]],'circle-color':'#fff','circle-stroke-color':'#0B1020','circle-stroke-width':['interpolate',['linear'],['zoom'],9,1,15,3]}});
 map.addLayer({id:'ppl',type:'line',source:'pp',filter:['==',['geometry-type'],'LineString'],layout:{'line-cap':'round'},paint:{'line-color':['get','c'],'line-width':2.5,'line-dasharray':[1.5,1.5]}});
 map.addLayer({id:'ppp',type:'circle',source:'pp',filter:['==',['geometry-type'],'Point'],paint:{'circle-radius':['interpolate',['linear'],['zoom'],9,4,15,7],'circle-color':['get','c'],'circle-stroke-color':'#fff','circle-stroke-width':2}});
 map.addLayer({id:'pnl',type:'circle',source:'pn',paint:{'circle-radius':['interpolate',['linear'],['zoom'],9,6,15,13],'circle-color':['get','c'],'circle-stroke-color':'#2B2119','circle-stroke-width':3}});
 map.addLayer({id:'hit',type:'circle',source:'sts',paint:{'circle-radius':18,'circle-opacity':0}});
 updLabels();map.on('moveend',updLabels);
 
 map.on('mouseenter','hit',()=>map.getCanvas().style.cursor='pointer');map.on('mouseleave','hit',()=>map.getCanvas().style.cursor='');
 map.on('click',e=>{drawer(false);if(lpFired){lpFired=false;return}mapTap(e.lngLat,e.point)});
map.on('rotate',()=>{const r=`rotate(${-map.getBearing()}deg)`;$('#cmp svg').style.transform=r;const rs=$('#rose svg');if(rs)rs.style.transform=r});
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
const nz=s=>s.replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\u064B-\u065F\u200c\s'’.-]/g,'').toLowerCase();
const IDX=ST.map((s,i)=>[nz(s[0]),i]).concat(ST.map((s,i)=>{const e=CITYD.data.metro.stations[i]&&CITYD.data.metro.stations[i].en;return e?[nz(e),i]:null}).filter(Boolean)),pill=$('#fb'),sh=$('#sheet');let autoHide=true,mvT=null,prevSS=null,mode='d',ds=null,lastShow=0,ss='peek',H=0,cy=0,supp=false;
const hap=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch{}};
/* اگر سرور کاشی در دسترس نباشد MapLibre ممکن است هرگز «load» نفرستد؛ لایه‌های خودِ برنامه (مترو، مسیر) نباید به آن وابسته باشند */
const loadFallback=()=>{if(!map.getSource('ml')&&map.isStyleLoaded())map.fire('load')};setTimeout(loadFallback,2500);setTimeout(loadFallback,6000);map.on('styledata',()=>{if(!map.getSource('ml')&&map.isStyleLoaded())setTimeout(loadFallback,1500)});
let tt;const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2400)};
$('#clr').innerHTML=Ic(IC.x,18);
function setMode(m){mode=m;tapForce=m;pill.placeholder=m==='o'?'ایستگاه مبدأ را جستجو کنید':'کجا می‌روید؟';pill.value=m==='o'?'':(D!=null?pillTxt(D,DP):'');pill.focus()}
function sug(q){const el=$('#sug'),n=nz(q);let r=[...new Set(IDX.filter(x=>!n||x[0].includes(n)).map(x=>x[1]))];if(!n&&me)r.sort((a,b)=>dm(a)-dm(b));r=r.slice(0,8);
 if(!r.length){if(n){el.innerHTML=`<div class="sg-empty" role="status"><b>ایستگاهی با «${esc(q.trim())}» پیدا نشد</b><small>املای دیگری را امتحان کنید یا نام ایستگاه یا میدان نزدیک را بنویسید.</small></div>`;el.style.display='block'}else el.style.display='none';return}
 el.innerHTML=r.map(i=>`<button class="sg" data-i="${i}">${ST[i][3].map(lchip).join('')}<span>${esc(ST[i][0])}</span>${me?`<small>${dtxt(dm(i))}</small>`:''}</button>`).join('');el.style.display='block';
 el.querySelectorAll('.sg').forEach(b=>b.onclick=()=>pick(+b.dataset.i,mode))}
pill.oninput=()=>sug(pill.value);pill.onfocus=()=>{pill.select();sug('')};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#top')){$('#sug').style.display='none';if(mode==='o'&&document.activeElement!==pill){mode='d';pill.placeholder='کجا می‌روید؟'}}});
function pick(i,t,pt){mtS=null;if(t==='o'&&tapForce==='o')oMan=true;tapForce=null;hap(18);if(t==='o'){O=i;OP=pt||null;toast('مبدأ: '+nm(i))}else{D=i;DP=pt||null}mode='d';pill.placeholder='کجا می‌روید؟';pill.value=D!=null?pillTxt(D,DP):'';pill.blur();$('#sug').style.display='none';$('#clr').hidden=D==null;sel=null;plan()}
$('#clr').onclick=()=>{oMan=false;D=null;O=null;OP=DP=null;tapForce=null;pill.value='';$('#clr').hidden=true;sel=null;plan()};
$('#gps').onclick=()=>{startLoc(true);if(me){hap(10);map.easeTo({center:[me.lo,me.la],zoom:Math.max(map.getZoom(),14.5),duration:700,padding:{bottom:pb()}})}else toast('در حال دریافت موقعیت…')};
function selectSt(i){mtS=null;if(mode==='o'){pick(i,'o');return}sel=i;paintPins();show();snap('peek');map.easeTo({center:[ST[i][2],ST[i][1]],padding:{bottom:pb()},duration:500})}
/* ---------- لمس نقشه: اول مبدأ، بعد مقصد (هرجای نقشه؛ نزدیک‌ترین ایستگاه انتخاب می‌شود) ---------- */
/* فقط وقتی دو نقطه عملاً یکی باشند (کمتر از ۱۵ متر) رد می‌شود؛ نقطه‌های نزدیک ولی متفاوت مجازند و مسیر پیاده ساخته می‌شود */
function tooClose(role,i,pt){const oth=role==='o'?(DP||(D!=null?{lo:ST[D][2],la:ST[D][1]}:null)):(OP||(O!=null?{lo:ST[O][2],la:ST[O][1]}:null));return !!oth&&hav(pt.la,pt.lo,oth.la,oth.lo)<15}
function mapTap(ll,pt){
  const f=map.getLayer('hit')?map.queryRenderedFeatures(pt,{layers:['hit']}):[];
  if(!tapForce||LS.mt){/* لمس سریع فقط اطلاعات ایستگاه را نشان می‌دهد؛ مبدأ/مقصد با نگه‌داشتن ۱ ثانیه‌ای ثبت می‌شود و مسیر را به‌هم نمی‌زند */
    if(f.length){if((O!=null&&D!=null)||ride||mmAlt.length){if(!mapTap.hinted){mapTap.hinted=1;toast('برای انتخاب مبدأ یا مقصد جدید، ۱ ثانیه روی نقشه نگه دارید')}return}selectSt(f[0].properties.i)}
    else if(sel!==null){sel=null;paintPins();show()}
    return}
  let i=null,dd=0;
  if(f.length)i=f[0].properties.i;
  else{let b=1e9;ST.forEach((s,k)=>{const d=hav(ll.lat,ll.lng,s[1],s[2]);if(d<b){b=d;i=k}});dd=b}
  const role=tapForce||(O==null?'o':D==null?'d':'o');
  if(role==='o'&&!tapForce&&O!=null&&D!=null)D=null;/* لمس سوم: شروع دوباره با مبدأ تازه */
  const p=dd>=12?{lo:ll.lng,la:ll.lat}:null;
  if(tooClose(role,i,p||{lo:ST[i][2],la:ST[i][1]})){toast('مبدأ و مقصد خیلی به هم نزدیک‌اند');return}
  pick(i,role,p);
  toast((role==='o'?'مبدأ: ':'مقصد: ')+lab(i,p)+(p?' · '+dtxt(dd)+' تا ایستگاه':''))}
/* ---------- مسیر ---------- */
function plan(){ride=false;J=null;window.Companion&&Companion.hidePopup();rp=0;if(D!=null&&O==null&&me){O=nearest();OP={lo:me.lo,la:me.la};toast('مبدأ: موقعیت شما · مسیریاب بهترین ایستگاه را انتخاب می‌کند')}
 ;
 const g=[];
 mmCompute(g);['mm','mc'].forEach(x=>map.setPaintProperty(x,'line-opacity',mmAlt.length?.8:1));paintPins();navBar();show();snap('peek');}
var azPins=[];
function paintPins(){(azPins||(azPins=[])).splice(0).forEach(m=>m.remove());
  [[D,DP,'pinO']].forEach(([i,p,k])=>{if(i==null)return;const e=document.createElement('div');e.innerHTML=window.AztaIcons[k].replace(/Z[^"Z]*Z"/,'Z"').replace('var(--pinO)','var(--pinD)');azPins.push(new maplibregl.Marker({element:e,anchor:'bottom'}).setLngLat(p?[p.lo,p.la]:[ST[i][2],ST[i][1]]).addTo(map))});const f=[],pp=[];if(O==null)OP=null;if(D==null)DP=null;
  [[O,'#D9A441',OP],[D,'#A7402B',DP],[sel,'#ffffff',null]].forEach(([i,c,p])=>{if(i==null)return;if(c==='#ffffff')f.push({type:'Feature',properties:{c},geometry:{type:'Point',coordinates:[ST[i][2],ST[i][1]]}});
   if(p){pp.push({type:'Feature',properties:{c},geometry:{type:'LineString',coordinates:[[p.lo,p.la],[ST[i][2],ST[i][1]]]}})}});
  map.getSource('pn')&&map.getSource('pn').setData(FC(f));map.getSource('pp')&&map.getSource('pp').setData(FC(pp))}
/* ---------- پنل ---------- */
const lchip=l=>`<span class="ch" style="background:${C[l]}">${nf(l)}</span>`;
const dtxt=m=>m<1000?nf(m)+' متر':(Math.round(m/100)/10).toLocaleString('fa-IR')+' کیلومتر';
const dm=i=>me?hav(me.la,me.lo,ST[i][1],ST[i][2]):0;
const nearest=()=>ST.reduce((m,_,i)=>dm(i)<dm(m)?i:m,0);
const DN=['شمال','شمال شرق','شرق','جنوب شرق','جنوب','جنوب غرب','غرب','شمال غرب'],dname=b=>DN[Math.round(b/45)%8];
const brg=(a,b,c,d)=>(Math.atan2((d-b)*Math.cos(a*Math.PI/180),c-a)*180/Math.PI+360)%360;
function crowdHtml(){const n=new Date,h=n.getHours(),f=n.getDay()===5;return`<div class="st" style="margin-top:12px">شلوغی امروز</div><div class="bars">${CW.map((_,k)=>`<i class="${k===h?'c':''}" style="height:${Math.max(6,crowdAt(k,f))}%"></i>`).join('')}</div><div class="ax"><span>۰</span><span>۶</span><span>۱۲</span><span>۱۸</span><span>۲۳</span></div>`}
function statusIn(){if(!me)return'موقعیت شما هنوز فعال نیست';return`<b>دقت ${nf(me.acc)} متر</b>${me.hdg!=null?' · رو به <b>'+dname(me.hdg)+'</b>':dev.R?'':' · جهت‌یاب فعال نیست'} · ${me.spd>1?'در حرکت، '+nf(me.spd*3.6)+' کیلومتر بر ساعت':'ایستاده'}`}
function show(){if(ds&&ds.m)return;const sc=$('#sc'),sT=sc.scrollTop,sT2=sh.scrollTop,now=new Date;lastShow=performance.now();
 let hd=`<div id="grab"></div><div class="st" id="stt" hidden>${statusIn()}</div>`,bd='';
 if(ride&&J){bd=jHtml()}
 else if(mmOn()){const m=mmHtml();hd+=m[0];bd=m[1]}
 else if(mtS){const m=mtHtml();hd+=m[0];bd=m[1]}
 else if(D!=null||O!=null){hd+=`<div class="rt2"><div class="pts" aria-hidden="true"><i class="dot"></i><i class="ln"></i><i class="dot b"></i></div><div class="names"><button class="nm ${O==null?'ph':''}" id="eo" aria-label="مبدأ">${O!=null?esc(lab(O,OP)):'مبدأ را انتخاب کنید'}</button><button class="nm ${D==null?'ph':''}" id="ed" aria-label="مقصد">${D!=null?esc(lab(D,DP)):'مقصد را انتخاب کنید'}</button></div></div>${me?'':`<button class="btn s loc" id="en">${Ic(IC.loc,18)}<span>موقعیت من</span></button>`}`;bd=''}
 else if(sel!=null){const i=sel;hd+=`<div class="stn" data-n="${i}"><div class="ttl"><b>${esc(nm(i))}</b><div class="lns">${ST[i][3].map(lchip).join('')}</div></div>${me?`<small>${Ic(IC.walk,14)}${dtxt(dm(i))} · ${nf(Math.max(1,Math.round(dm(i)/80)))} دقیقه</small>`:''}</div><div class="acts"><button class="btn s" id="so">${Ic(IC.flag,18)}<span>مبدأ</span></button><button class="btn go" id="sd">${Ic(IC.nav,18)}<span>مقصد</span></button></div>`;bd=schedHtml(i)+crowdHtml()}
 else{hd+=`<div class="homeh"><b>AztA</b></div>`;
  if(me)bd='<div class="sec">نزدیک شما</div>'+ST.map((_,i)=>i).sort((a,b)=>dm(a)-dm(b)).slice(0,4).map(i=>`<button class="sg" data-n="${i}">${ST[i][3].map(lchip).join('')}<span>${esc(nm(i))}</span><small>${dtxt(dm(i))}</small></button>`).join('');
  else bd=`<button class="btn s loc" id="en">${Ic(IC.loc,18)}<span>موقعیت من</span></button>`;
  bd+=crowdHtml()}
 if(!ride&&!mtS&&O!=null&&D!=null&&!mmOn())hd+=mmChips();$('#hd').innerHTML=hd;sc.innerHTML=bd;sc.scrollTop=sT;sh.scrollTop=sT2;
 const b=(id,f)=>{const e=$(id);if(e)e.onclick=f};b('#go',startRide);b('#mtgo',mtPlan);b('#mtx',()=>{mtClear();show()});b('#arb2',openAR);b('#eo',()=>setMode('o'));b('#ed',()=>setMode('d'));b('#sw2',()=>{[O,D]=[D,O];[OP,DP]=[DP,OP];pill.value=D!=null?pillTxt(D,DP):'';plan()});b('#en',()=>{startLoc(true)});b('#so',()=>pick(sel,'o'));b('#sd',()=>pick(sel,'d'));
 if(ss==='peek')setY(snaps().peek,true)}
$('#sc').addEventListener('click',e=>{const k=e.target.closest('[data-k]');if(k&&ride){rp=+k.dataset.k;show();focusRp();return}const n=e.target.closest('[data-n]');if(n)selectSt(+n.dataset.n)});
/* ---------- حرکات پنل ---------- */
/* ارتفاعی که پخش‌کننده‌ی «همراه سفر» از پایین صفحه می‌گیرد (۰ اگر باز نیست)؛ پنل بالاتر می‌ایستد تا زیر آن نماند */
const bh=()=>{try{return window.Companion&&Companion.barH?Companion.barH():0}catch{return 0}};
const snaps=()=>{const b=bh(),p=Math.min($('#hd').offsetHeight+Math.max(14,parseInt(getComputedStyle(sh).paddingBottom)||0)+6,innerHeight*.55);return{min:50+b,peek:p+b,half:Math.max(p+60,innerHeight*.5)+b,full:H}};
const pb=()=>Math.min(snaps()[ss],innerHeight*.5);
function setY(h,a){cy=Math.max(40,Math.min(H,h));sh.style.transition=a?'transform .32s cubic-bezier(.2,.8,.2,1)':'none';sh.style.transform=`translateY(${H-cy}px)`}
function snap(k){ss=k;setY(snaps()[k],true);sh.classList.toggle('full',k==='full')}
/* پنل در حالت کامل نباید زیر نوار جست‌وجوی بالا برود (قبلاً ۸۶٪ ارتفاع ثابت بود و به نوار می‌چسبید/روی آن می‌افتاد) */
function sizeSheet(){let cap=innerHeight*.86;const tb=$('#top');if(tb&&tb.offsetHeight){const bt=tb.getBoundingClientRect().bottom;if(bt>0)cap=Math.min(cap,innerHeight-bt-14)}
 H=Math.round(Math.max(cap,innerHeight*.5));sh.style.height=H+'px';setY(snaps()[ss],false)}
addEventListener('resize',sizeSheet);sizeSheet();try{if(window.ResizeObserver&&$('#top'))new ResizeObserver(sizeSheet).observe($('#top'),{box:'border-box'})}catch{}
const scEl=sh,freeSc=()=>{sh.style.touchAction=''};/* در حالت کامل کل پنل (سرپنل + فهرست) اسکرول می‌شود */
/* کشیدن پنل از هر نقطه: در حالت کامل اگر محتوا بالاست (scrollTop=0) و انگشت پایین برود، پنل پایین می‌آید؛ اگر بالا برود، محتوا اسکرول می‌شود. */
sh.addEventListener('pointerdown',e=>{prevSS=null;clearTimeout(mvT);document.body.classList.remove('mv');const hd=e.clientY-sh.getBoundingClientRect().top<44,top=ss==='full'&&!hd&&sh.scrollTop<=0;if(top)sh.style.touchAction='none';ds={x:e.clientX,y:e.clientY,ly:e.clientY,lt:e.timeStamp,v:0,m:null,y0:cy,id:e.pointerId,el:e.target.closest('[data-n]'),hd,top,s0:0}});
sh.addEventListener('pointermove',e=>{if(!ds)return;const dx=e.clientX-ds.x,dy=e.clientY-ds.y;
 if(!ds.m){if(Math.abs(dx)<10&&Math.abs(dy)<10)return;if(ds.el&&Math.abs(dx)>Math.abs(dy))ds.m='x';else if(ss!=='full'||ds.hd)ds.m='y';else if(ds.top){if(dy>0)ds.m='y';else{ds.m='s';ds.s0=scEl.scrollTop}}else{ds=null;return}try{sh.setPointerCapture(ds.id)}catch{}}
 if(ds.m==='s'){scEl.scrollTop=ds.s0-dy;if(scEl.scrollTop<=0&&dy>0){ds.m='y';ds.y0=cy;ds.y=e.clientY-0;ds.x=e.clientX;ds.ly=e.clientY;ds.lt=e.timeStamp;ds.v=0}else return}
 if(ds.m==='y'){const dt=e.timeStamp-ds.lt;if(dt>0)ds.v=(e.clientY-ds.ly)/dt;ds.ly=e.clientY;ds.lt=e.timeStamp;setY(ds.y0-(e.clientY-ds.y),false)}
 else{ds.el.style.transform=`translateX(${dx}px)`;ds.el.dataset.lab=Math.abs(dx)>20?(dx>0?'مبدأ':'مقصد'):'';ds.el.dataset.side=dx>0?'r':'l';ds.el.style.background=Math.abs(dx)>70?(dx>0?'#D9A44133':'#A7402B33'):''}});
const endDrag=e=>{freeSc();if(!ds)return;const d=ds;ds=null;if(!d.m)return;supp=true;setTimeout(()=>supp=false,60);if(d.m==='s')return;
 if(d.m==='y'){const O3=['min','peek','half','full'],S=snaps();let k;if(Math.abs(d.v)>.45)k=O3[Math.max(0,Math.min(3,O3.indexOf(ss)+(d.v<0?1:-1)))];else k=O3.reduce((m,x)=>Math.abs(S[x]-cy)<Math.abs(S[m]-cy)?x:m,'peek');snap(k)}
 else{const dx=e.clientX-d.x,el=d.el;el.style.transform='';el.style.background='';delete el.dataset.lab;if(Math.abs(dx)>80)pick(+el.dataset.n,dx>0?'o':'d')}};
sh.addEventListener('pointerup',endDrag);sh.addEventListener('pointercancel',endDrag);
sh.addEventListener('click',e=>{if(supp){e.stopPropagation();e.preventDefault()}},true);
/* ---------- لمس طولانی (۱ ثانیه) روی نقشه = پین ---------- */
let lpT=null,lpFired=false,lpRing=null;const LP_MS=1000;
const lpClear=()=>{clearTimeout(lpT);lpT=null;if(lpRing){lpRing.remove();lpRing=null}};
const lpStart=e=>{lpClear();if(e.originalEvent&&e.originalEvent.touches&&e.originalEvent.touches.length>1)return;const pt=e.point,ll=e.lngLat;
 lpRing=document.createElement('div');lpRing.className='lpr';lpRing.style.left=pt.x+'px';lpRing.style.top=pt.y+'px';document.getElementById('map').appendChild(lpRing);
 lpT=setTimeout(()=>{if(lpRing){lpRing.remove();lpRing=null}
  const fire=()=>{lpFired=true;setTimeout(()=>lpFired=false,800);hap(30)};
  if(LS.mt){fire();mtPoint(ll);return}
  let i=null,b=1e9;const f=map.getLayer('hit')?map.queryRenderedFeatures(pt,{layers:['hit']}):[];
  if(f.length){i=f[0].properties.i;b=hav(ll.lat,ll.lng,ST[i][1],ST[i][2])}else{ST.forEach((s,k)=>{const d=hav(ll.lat,ll.lng,s[1],s[2]);if(d<b){b=d;i=k}})}
  fire();
  const role=tapForce||'d';/* پین = مقصد؛ مبدأ به‌طور پیش‌فرض موقعیت فعلی است */
  if(role==='d'&&!oMan){O=null;OP=null}
  const p=b>=12?{lo:ll.lng,la:ll.lat}:null;
  if(tooClose(role,i,p||{lo:ST[i][2],la:ST[i][1]})){toast('مبدأ و مقصد خیلی به هم نزدیک‌اند');return}
  pick(i,role,p);
  toast((role==='o'?'مبدأ: ':'مقصد: ')+lab(i,p)+(p?' · '+dtxt(b)+' تا ایستگاه':''));
  if(role==='d'&&O==null&&!me){startLoc();toast('برای مبدأ، اجازه‌ی موقعیت را بدهید');let n=0;const w=setInterval(()=>{if(O!=null||D==null||++n>40)clearInterval(w);else if(me){clearInterval(w);plan()}},500)}},LP_MS)};
map.on('mousedown',lpStart);map.on('touchstart',lpStart);['mouseup','touchend','touchcancel','move','dragstart','zoomstart','rotatestart','pitchstart'].forEach(v=>map.on(v,lpClear));
/* ---------- مسیریابی چندوجهی (AztaRouter) ---------- */
const MMN={combined:'ترکیبی',metro:'مترو',bus:'اتوبوس',brt:'BRT',car:'ماشین',bike:'دوچرخه',walk:'پیاده'},MMI={combined:'multi',metro:'metro',bus:'bus',brt:'brt',car:'car',bike:'bike',walk:'walk'},MCN={fastest:'سریع‌ترین',fewest_transfers:'کم‌تعویض',least_walk:'کم‌پیاده‌روی'};
let mmMode='combined',mmAlt=[],mmI=0,mmNetC=null;const mmBrtC={};
try{const s=localStorage.getItem('pm');if(MMN[s])mmMode=s}catch{}

const mmBid=(r,i)=>'B'+((r.n.match(/BRT (\d+)/)||[0,i])[1]);
function mmNet(){if(mmNetC)return mmNetC;if(!window.AztaRouter)return null;const br=BRT.map((r,i)=>({n:r.n,c:r.c,s:r.s,id:mmBid(r,i)}));br.forEach(r=>mmBrtC[r.id]=r.c);mmNetC=AztaRouter.buildNetwork({metro:{stations:ST,edges:ED},brt:br},busData);return mmNetC}
/* داده‌ی اتوبوس (≈۳۷۰KB) فقط وقتی لازم شود بارگذاری می‌شود: حالت «اتوبوس» یا «ترکیبی» */
let busData=null,busState='idle';
function ensureBus(){if(busState!=='idle')return;const u=window.CITYD&&CITYD.data.files&&CITYD.data.files.bus;if(!u){busState='none';return}busState='loading';
 fetch(u,{credentials:'same-origin'}).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}).then(b=>{busData=AztaCity.validateBus(b);busState='ok';mmNetC=null;if(mmOn()&&(mmMode==='bus'||mmMode==='combined'))plan();else if(mmMode==='bus')show()}).catch(e=>{console.warn('bus',e);busState='error';if(mmMode==='bus')show()})}
const mmPt=(i,p)=>p?{lat:p.la,lon:p.lo}:{lat:ST[i][1],lon:ST[i][2]};
const mmOn=()=>O!=null&&D!=null&&(O!==D||!!(OP&&DP&&hav(OP.la,OP.lo,DP.la,DP.lo)>=15));
const mmColor=l=>l.type==='metro'?C[+l.line.slice(1)]:l.type==='brt'?(mmBrtC[l.line]||'#A7402B'):l.type==='bus'?'#F5A524':'#B09A6E';
function mmCompute(g){if(mmOn()&&(mmMode==='bus'||mmMode==='combined'))ensureBus();const rt=map.getSource('rt'),rw=map.getSource('rtw');mmAlt=[];mmI=0;
 if(!mmOn()){rt&&rt.setData(FC(g));rw&&rw.setData(FC([]));return}
 const net=mmNet();if(net){try{mmAlt=AztaRouter.alternatives(net,mmPt(O,OP),mmPt(D,DP),{mode:mmMode})}catch(e){console.warn(e)}if(mmAlt.length&&O!=null&&D!=null&&O!==D&&window.AztaPrefs_ui)AztaPrefs_ui.record(O,D)}
 mmDraw(true);window.AztaStreetRefine&&AztaStreetRefine()}
/* رنگ نگاتیو: مسیر روی خط مترو با عکس رنگ همان خط دیده می‌شود */
const azNeg=h=>'#'+(0xffffff^parseInt(String(h).slice(1),16)).toString(16).padStart(6,'0');
function mmDraw(fit){const rt=map.getSource('rt'),rw=map.getSource('rtw');if(!rt||!rw)return;const r=mmAlt[mmI];
 if(!r){rt.setData(FC([]));rw.setData(FC([]));return}
 const A=[],W=[];let bb=null;
 r.legs.forEach(l=>{const co=l.coords;if(!co||co.length<2)return;co.forEach(c=>{bb=bb?bb.extend(c):new maplibregl.LngLatBounds(c,c)});
  const m=l.type==='metro',f={type:'Feature',properties:m?{c:azNeg(mmColor(l)),neg:1}:{c:mmColor(l)},geometry:{type:'LineString',coordinates:co}};(l.type==='walk'||m?W:A).push(f)});
 azHook(rt,rw);rt.setData(FC(A));rw.setData(FC(W));map.getLayer('ppl')&&map.setLayoutProperty('ppl','visibility',W.length?'none':'visible');
 if(fit&&bb)map.fitBounds(bb,{padding:{top:110,left:40,right:40,bottom:snaps().peek+30},maxZoom:15,duration:900})}
function mmHtml(){
 const top=`<div class="rt2"><div class="pts" aria-hidden="true"><i class="dot"></i><i class="ln"></i><i class="dot b"></i></div><div class="names"><button class="nm" id="eo" aria-label="مبدأ">${esc(lab(O,OP))}</button><button class="nm" id="ed" aria-label="مقصد">${esc(lab(D,DP))}</button></div><button class="ib" id="sw2" aria-label="جابه‌جایی مبدأ و مقصد"><svg viewBox="0 0 37.77 37.77" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M5.53,5.53h0a18.89,18.89,0,0,0,0,26.7h0a3.74,3.74,0,0,0,5.27,0h0a3.74,3.74,0,0,0,0-5.27h0a11.43,11.43,0,0,1,0-16.17h0A3.73,3.73,0,0,0,5.53,5.53Z"/><path d="M32.24,32.24h0a18.89,18.89,0,0,0,0-26.7h0a3.74,3.74,0,0,0-5.27,0h0a3.74,3.74,0,0,0,0,5.27h0A11.43,11.43,0,0,1,27,27h0a3.73,3.73,0,0,0,5.27,5.27Z"/><rect x="15.16" y="30.32" width="7.45" height="7.45" rx="3.73" transform="translate(52.93 15.16) rotate(90)"/><rect x="15.16" width="7.45" height="7.45" rx="3.73" transform="translate(22.61 -15.16) rotate(90)"/></svg></button></div>${mmChips()}`;
 if(!mmNet())return[top+'<div class="empty">'+Ic(IC.stop,22)+'<span>مسیریاب بارگذاری نشد</span></div>',''];
 const r=mmAlt[mmI];
 if(!r&&mmMode==='bus'&&busState!=='ok')return[top+`<div class="empty">${busState==='loading'||busState==='idle'?'<i class="spin"></i>':Ic(IC.stop,22)}<span>${busState==='error'?'داده‌ی اتوبوس بارگذاری نشد':busState==='none'?'اتوبوس برای این شهر ثبت نشده':'در حال بارگذاری'}</span></div>`,''];
 if(!r){let why='وسیله‌ی دیگری را امتحان کنید';
  if(['metro','brt','bus'].includes(mmMode)&&window.AztaRouter){const n=mmNet(),a=n&&AztaRouter.nearestStop(n,mmPt(O,OP),mmMode),b=n&&AztaRouter.nearestStop(n,mmPt(D,DP),mmMode);
   if(a&&b)why=`نزدیک‌ترین ایستگاه به مبدأ: ${esc(a.name)} (${dtxt(a.m)}) · به مقصد: ${esc(b.name)} (${dtxt(b.m)}). اگر فاصله زیاد است یا دو ایستگاه به هم وصل نیستند، حالت «ترکیبی» یا «پیاده» را امتحان کنید.`}
  return[top+`<div class="empty">${Ic(IC.stop,22)}<span>با ${MMN[mmMode]} مسیری پیدا نشد</span><small>${why}</small><div class="acts"><button class="btn" data-pm="combined">ترکیبی</button><button class="btn" data-pm="walk">پیاده</button></div></div>`,'']}
 const solo=r.mode==='walk'||r.mode==='bike'||r.mode==='car',arr=new Date(Date.now()+r.totalMin*6e4),mins=Math.max(1,Math.round(r.totalMin));
 const meta=[`<span>${Ic(IC.clock,14)}${arr.toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit'})}</span>`,`<span>${dtxt(r.distanceM)}</span>`];
 if(!solo&&r.transfers)meta.push(`<span>${nf(r.transfers)} تعویض</span>`);
 if(r.ascent!=null)meta.push(`<span>${Ic(IC.up,14)}${nf(r.ascent)} متر</span>`);
 const seq=r.legs.map(l=>{const t=Math.max(1,Math.round(l.min+(l.wait||0)));const c=mmColor(l);return`<span class="sq" style="--c:${c}">${l.type==='metro'?lchip(+l.line.slice(1)):`<span class="ch" style="background:${l.type==='walk'||l.type==='bike'||l.type==='car'?'var(--f2)':c};${l.type==='walk'||l.type==='bike'||l.type==='car'?'color:var(--tx)':''}">${Ic(IC[l.type==='brt'?'brt':l.type],14)}${l.type==='bus'?'<span class="vh">اتوبوس </span>'+nf(+l.code):l.type==='brt'?'<span class="vh">BRT </span>'+nf(+l.line.slice(1)):''}</span>`}<small>${nf(t)}</small></span>`}).join('<i class="gt">›</i>');
 let hd=top+`<div class="sum" role="status" aria-label="مدت مسیر تقریبی"><div class="big"><small>حدود</small><b>${nf(mins)}</b><span>دقیقه</span></div><div class="meta">${meta.join('')}</div></div><div class="seq" aria-hidden="true">${seq}</div>`;
  const hm=t=>new Date(t).toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit'}),wk=x=>nf(Math.max(1,Math.round(x.min)));
  if(r.access){const t0=Date.now()+r.access.min*6e4;hd+=`<div class="acc" role="note">${Ic(IC.walk,16)}<span>پیاده تا ایستگاه <b>${esc(r.access.station)}</b>: ${wk(r.access)} دقیقه (${dtxt(r.access.m)}) · حدود ساعت ${hm(t0)} به ایستگاه می‌رسید</span></div>`}
  if(r.egress)hd+=`<div class="acc" role="note">${Ic(IC.walk,16)}<span>از ایستگاه <b>${esc(r.egress.station)}</b> تا مقصد: ${wk(r.egress)} دقیقه پیاده (${dtxt(r.egress.m)})</span></div>`;
  if(r.longAccess)hd+=`<div class="acc warn" role="note"><span>ایستگاه از شما دور است؛ برای فاصله‌ی کم شاید «دوچرخه» یا «ماشین» به‌صرفه‌تر باشد.</span></div>`;
 if(mmAlt.length>1)hd+=`<div class="alts">`+mmAlt.map((a,k)=>`<button data-alt="${k}" class="${k===mmI?'on':''}" aria-label="${MCN[a.criteria]}"><b>${nf(Math.round(a.totalMin))}</b><span>${MCN[a.criteria]}</span></button>`).join('')+`</div>`;
 hd+=`<div class="acts"><button class="btn go" id="go">${Ic(IC.play,18)}<span>شروع</span></button><button class="ib sq2" id="arb2" aria-label="راهنمای واقعیت افزوده">${Ic(IC.ar,22)}</button></div>`+(window.Companion?Companion.html(mins):'');
 const bd=r.legs.map(l=>{const col=mmColor(l),tr=l.stops,tm=nf(Math.max(1,Math.round(l.min)));
  const ico=l.type==='metro'?lchip(+l.line.slice(1)):`<span class="ch" style="background:${l.type==='walk'||l.type==='bike'||l.type==='car'?'var(--f2)':col};${l.type==='walk'||l.type==='bike'||l.type==='car'?'color:var(--tx)':''}">${Ic(IC[l.type==='brt'?'brt':l.type],14)}${l.type==='bus'?'<span class="vh">اتوبوس </span>'+nf(+l.code):l.type==='brt'?'<span class="vh">BRT </span>'+nf(+l.line.slice(1)):''}</span>`;
  const sub=tr?`${nf(l.stops.length-1)} ایستگاه`:dtxt(l.m);
  const head=`<span class="lg">${ico}<b>${esc(l.to==='مقصد'?lab(D,DP):l.to)}</b></span><span class="lm">${sub} · ${tm} د</span>`;
  return tr?`<details class="leg"><summary>${head}</summary>${l.stops.map(x=>`<div class="stp" style="--c:${col}"><i></i>${esc(x)}</div>`).join('')}</details>`:`<div class="leg"><div class="sm">${head}</div></div>`}).join('');
 return[hd,bd]}
const mmChips=()=>`<div class="modes" role="tablist" aria-label="وسیله">${Object.keys(MMN).map(k=>`<button role="tab" aria-selected="${k===mmMode}" aria-label="${MMN[k]}" data-pm="${k}" class="${k===mmMode?'on':''}">${Ic(IC[MMI[k]],20)}<span>${MMN[k]}</span></button>`).join('')}</div>`;
function mmSync(){document.querySelectorAll('#pmd [data-pm]').forEach(b=>b.classList.toggle('on',b.dataset.pm===mmMode))}
function mmSet(k){if(!MMN[k]||k===mmMode)return;mmMode=k;if(k==='bus'||k==='combined')ensureBus();try{localStorage.setItem('pm',k)}catch{}hap(8);mmSync();if(O!=null&&D!=null)plan();else show()}
$('#pmd').innerHTML=Object.keys(MMN).map(k=>`<button data-pm="${k}">${MMN[k]}</button>`).join('');mmSync();
document.addEventListener('click',e=>{const b=e.target.closest('[data-pm]');if(b){mmSet(b.dataset.pm);return}const a=e.target.closest('[data-alt]');if(a){mmI=+a.dataset.alt;mmDraw(false);show()}});
/* ---------- حالت سفر ---------- */
/* ---------- حالت سفر یکپارچه (مترو، BRT، ترکیبی، پیاده، دوچرخه) ---------- */
/* J = {pts:[{n,la,lo,kind,leg,c}], legs:[{type,line,color,s,e,from,to,min,m,wait,coords,exact}]}؛ rp = اندیس نقطه‌ی فعلی در pts */
let offRoute=false,offN=0;
const jNear=(a,b)=>hav(a.la,a.lo,b.la,b.lo)<45;
const jTr=L=>L.type==='metro'||L.type==='brt'||L.type==='bus';
const jLine=L=>L.type==='metro'?'خط '+nf(+L.line.slice(1)):L.type==='brt'?'BRT '+nf(+L.line.slice(1)):L.type==='bus'?'اتوبوس '+nf(+L.code):L.type==='bike'?'دوچرخه':L.type==='car'?'ماشین':'پیاده';
const jChip=L=>L.type==='metro'?lchip(+L.line.slice(1)):`<span class="ch" style="background:${L.type==='walk'||L.type==='bike'?'#B09A6E':L.color};padding:0 9px">${L.type==='walk'?'پیاده':L.type==='bike'?'دوچرخه':jLine(L)}</span>`;
function jBuild(r){
  const pts=[],legs=[],f=r.legs[0].coords[0];
  pts.push({n:'مبدأ',la:f[1],lo:f[0],kind:'origin',leg:0});
  r.legs.forEach((l,li)=>{const c=l.coords,s=pts.length-1;
    if(jTr(l)){l.stops.forEach((n,k)=>{const q={n,la:c[k][1],lo:c[k][0],kind:'stop',leg:li};
      if(k===0){const p=pts[pts.length-1];if(jNear(p,q)){p.n=n;p.kind='stop';return}}
      pts.push(q)})}
    else{const e=c[c.length-1],dest=l.to==='مقصد';pts.push({n:l.to,la:e[1],lo:e[0],kind:dest?'dest':'stop',leg:li})}
    legs.push({type:l.type,line:l.line,code:l.code,color:mmColor(l),s,e:pts.length-1,from:l.from,to:l.to,min:l.min,m:l.m,wait:l.wait||0,coords:c,steps:l.steps,
      exact:jTr(l)?l.type==='brt':!r.estimated});/* مسیر پیاده/دوچرخه فقط با گراف خیابان دقیق است */
  });
  pts.forEach(p=>{p.c=legs[Math.min(p.leg,legs.length-1)].color});
  return{pts,legs,totalMin:r.totalMin,distanceM:r.distanceM,estimated:!!r.estimated}}
const jLegIdx=()=>J?J.legs.findIndex(L=>rp<L.e):-1;
function jLeft(){const k=jLegIdx();if(k<0)return 0;let t=0;J.legs.forEach((L,i)=>{if(i<k)return;const f=i===k&&L.e>L.s?(rp-L.s)/(L.e-L.s):0;t+=(L.min+(i===k&&rp>L.s?0:L.wait))*(1-f)});return Math.max(0,Math.round(t))}
const MODF={left:'به چپ بپیچید','slight left':'کمی به چپ بپیچید','sharp left':'تند به چپ بپیچید',right:'به راست بپیچید','slight right':'کمی به راست بپیچید','sharp right':'تند به راست بپیچید',straight:'مستقیم بروید',uturn:'دور بزنید'};
function stepFa(s){const t=s.type,m=s.mod||'';if(t==='arrive')return'به مقصد می‌رسید';if(t==='depart')return'حرکت کنید';if(/roundabout|rotary/.test(t))return'وارد میدان شوید';if(t==='merge')return'به مسیر ملحق شوید';if(t==='fork'||t==='on ramp'||t==='off ramp')return(m.includes('left')?'سمت چپ':'سمت راست')+' بمانید';return MODF[m]||'مستقیم بروید'}
function alongP(c,lo,la){const k=Math.cos(la*Math.PI/180);let acc=0,best=1e12,bs=0;for(let i=1;i<c.length;i++){const ax=c[i-1][0]*111320*k,ay=c[i-1][1]*110540,bx=c[i][0]*111320*k,by=c[i][1]*110540,dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy,l=Math.sqrt(l2),X=lo*111320*k,Y=la*110540;let t=l2?((X-ax)*dx+(Y-ay)*dy)/l2:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(X-(ax+t*dx),Y-(ay+t*dy));if(d<best){best=d;bs=acc+t*l}acc+=l}return bs}
function nextStep(L){if(!L.steps||!me)return null;const sm=alongP(L.coords,me.lo,me.la);for(const st of L.steps){if(st.type==='depart')continue;if(st.s==null)st.s=alongP(L.coords,st.loc[0],st.loc[1]);if(st.s>sm+6)return{st,dist:st.s-sm}}return null}
function jMsg(){const k=jLegIdx();if(k<0)return['به مقصد رسیدید',''];
  const L=J.legs[k],left=L.e-rp,P=J.pts[L.e],end=P.n;
  if(!jTr(L)&&me&&L.steps&&L.steps.length){const ns=nextStep(L);if(ns)return[stepFa(ns.st)+(ns.st.name?' · '+ns.st.name:''),'پس از '+dtxt(ns.dist)+' · '+(L.type==='car'?'رانندگی':L.type==='bike'?'دوچرخه‌سواری':'پیاده‌روی')+' تا '+end]}
  if(!jTr(L)){const d=me?hav(me.la,me.lo,P.la,P.lo):L.m;return[(L.type==='bike'?'دوچرخه‌سواری':L.type==='car'?'رانندگی':'پیاده‌روی')+' تا '+end,dtxt(d)]}
  if(rp===L.s)return['سوار '+jLine(L)+' شوید',J.pts[rp].n+' ← '+end];
  if(left===1)return['ایستگاه بعد پیاده شوید',end];
  return[nf(left)+' ایستگاه تا '+end,jLine(L)]}
function jHtml(){return J.legs.map((L,li)=>{const tr=jTr(L),solo=L.type==='walk'||L.type==='bike'||L.type==='car';
  const ico=L.type==='metro'?lchip(+L.line.slice(1)):`<span class="ch" style="background:${solo?'var(--f2)':L.color};${solo?'color:var(--tx)':''}">${Ic(IC[L.type==='brt'?'brt':L.type],14)}${L.type==='bus'?nf(+L.code):L.type==='brt'?nf(+L.line.slice(1)):''}</span>`;
  const act=li===jLegIdx(),head=`<span class="lg">${ico}<b>${esc(L.to==='مقصد'?lab(D,DP):L.to)}</b></span><span class="lm">${tr?nf(L.e-L.s)+' ایستگاه':dtxt(L.m)}</span>`;
  const rows=tr?J.pts.slice(L.s,L.e+1).map((p,q)=>{const k=L.s+q;return`<button class="stp ${k<rp?'d':k===rp?'n':''}" data-k="${k}" style="--c:${L.color}"><i></i>${esc(p.n)}</button>`}).join(''):'';
  return tr?`<details class="leg" ${act?'open':''}><summary>${head}</summary>${rows}</details>`:`<div class="leg"><div class="sm">${head}</div></div>`}).join('')}
/* ---------- هشدار خروج از مسیر ---------- */
function distToLine(la,lo,c){const k=Math.cos(la*Math.PI/180),X=lo*111320*k,Y=la*110540;let best=1e12;
  for(let i=1;i<c.length;i++){const ax=c[i-1][0]*111320*k,ay=c[i-1][1]*110540,dx=c[i][0]*111320*k-ax,dy=c[i][1]*110540-ay,l2=dx*dx+dy*dy;let t=l2?((X-ax)*dx+(Y-ay)*dy)/l2:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(X-(ax+t*dx),Y-(ay+t*dy));if(d<best)best=d}return best}
function checkOff(){const k=jLegIdx();if(k<0||!me)return;const L=J.legs[k];
  if(L.type==='metro'||!L.exact||me.acc>80){offN=0;return}   /* داخل مترو GPS نیست؛ مسیر پیاده‌ی تخمینی خط مستقیم است و هشدارش کاذب می‌شد */
  const d=distToLine(me.la,me.lo,L.coords),lim=Math.max(L.type==='brt'?250:70,me.acc*2);
  if(d>lim){if(++offN>=3&&!offRoute){offRoute=true;hap([60,80,60]);navBar()}}
  else{offN=0;if(offRoute){offRoute=false;navBar()}}}
function reroute(){if(!me||D==null)return;O=nearest();OP={lo:me.lo,la:me.la};offRoute=false;offN=0;plan();if(mmAlt.length)startRide();else toast('از موقعیت فعلی مسیری پیدا نشد؛ به ایستگاه‌ها نزدیک‌تر شوید')}
/* ---------- پیشروی ---------- */
function jAdvance(){if(!J||!me||me.acc>=150)return;let moved=false;
  for(let j=rp+1;j<=Math.min(rp+3,J.pts.length-1);j++){const p=J.pts[j],L=J.legs.find(g=>j>g.s&&j<=g.e),near=jTr(L)?Math.max(150,me.acc*1.3):Math.max(35,me.acc*1.3);
    if(hav(me.la,me.lo,p.la,p.lo)<near){rp=j;moved=true;break}}
  if(moved){hap(15);navBar();focusRp()}else checkOff()}
function startRide(){const r=mmAlt[mmI];if(!r)return;apr=new Set();lastSpoken='';J=jBuild(r);ride=true;rp=0;offRoute=false;offN=0;startLoc(true);navBar();show();snap('peek');setView('d3');lockScreen();hap(25)}
function endRide(){try{hasTTS()&&speechSynthesis.cancel()}catch{}lastSpoken='';ride=false;J=null;offRoute=false;window.Companion&&Companion.hidePopup();navBar();show();unlockScreen()}
/* راهنمای صوتی فارسی (Web Speech): اختیاری و پیش‌فرض خاموش؛ به صدای فارسیِ نصب‌شده روی دستگاه بستگی دارد. */
let voiceOn=false,lastSpoken='';
const hasTTS=()=>{try{return 'speechSynthesis' in window&&typeof SpeechSynthesisUtterance!=='undefined'}catch{return false}};
const spk=t=>window.AztaLang?AztaLang.speech(t):{text:t,lang:'fa-IR',re:/^fa/i};
function say(t){if(!voiceOn||!hasTTS()||!t)return;try{speechSynthesis.cancel();const k=spk(t),u=new SpeechSynthesisUtterance(k.text);u.lang=k.lang;const v=speechSynthesis.getVoices().find(x=>k.re.test(x.lang));if(v)u.voice=v;u.rate=window.AztaLang&&AztaLang.isEn()?.92:1;speechSynthesis.speak(u)}catch{}}
function toggleVoice(){if(!hasTTS()){toast('این دستگاه از خواندن صدا پشتیبانی نمی‌کند');return}voiceOn=!voiceOn;lastSpoken='';if(!voiceOn){try{speechSynthesis.cancel()}catch{}toast('راهنمای صوتی خاموش شد')}else{let fa=true;try{const vs=speechSynthesis.getVoices();fa=!vs.length||vs.some(x=>spk('').re.test(x.lang))}catch{}toast(fa?'راهنمای صوتی روشن شد':'صدای فارسی روی این دستگاه نصب نیست؛ ممکن است متن درست خوانده نشود')}if(ride)navBar()}
let apr=new Set();/* هشدار نزدیک‌شدن به پیاده‌شدن: لرزش و پیام، بدون صدای ناخواسته؛ برای هر پا فقط یک بار در ۲ و ۱ ایستگاه مانده */
function approach(k,L){if(!L||!jTr(L))return;const left=L.e-rp;if(left!==2&&left!==1)return;const key=k+':'+L.e+':'+left;if(apr.has(key))return;apr.add(key);const end=J.pts[L.e].n;toast(left===2?'دو ایستگاه تا '+end:'ایستگاه بعد پیاده شوید: '+end);hap(left===2?[180,90,180]:[300,120,300,120,300]);say(left===2?'دو ایستگاه تا '+end:'ایستگاه بعد پیاده شوید')}
function navBar(){const el=$('#nav');if(!ride||!J){el.style.display='none';$('#top').style.display='';return}$('#top').style.display='none';
  const[a,b]=jMsg(),T=jLeft(),k=jLegIdx(),L=k>=0?J.legs[k]:null,ic=L?(L.type==='brt'?'brt':L.type):'flag';approach(k,L);if(voiceOn&&a!==lastSpoken){lastSpoken=a;if(!(L&&jTr(L)&&(L.e-rp===2||L.e-rp===1)))say(a)}
  el.style.display='block';el.setAttribute('role','status');el.setAttribute('aria-live','polite');
  el.innerHTML=(offRoute?`<div class="off" role="alert"><b>از مسیر خارج شده‌اید</b><button id="rr">مسیر جدید</button></div>`:'')+`<div class="nv"><div class="ic" style="--c:${L?L.color:'var(--ac)'}">${Ic(IC[ic]||IC.flag,26)}</div><div class="tx"><b>${esc(a)}</b><span>${esc(b)}</span></div></div><div class="nb"><div class="eta"><b>${nf(T)}</b><span>دقیقه</span></div><button id="vo" class="ib${voiceOn?' on':''}" aria-pressed="${voiceOn}" aria-label="راهنمای صوتی">${Ic(window.AztaSolid.speaker,22)}</button><button id="nx" class="ib" aria-label="نقطه‌ی بعد">${Ic('<path d=\"M9 6l6 6-6 6\"/>',22)}</button><button id="ar3" class="ib" aria-label="واقعیت افزوده">${Ic(IC.ar,22)}</button><button id="en2" class="ib end" aria-label="پایان سفر">${Ic(IC.x,22)}</button></div>`;
  $('#nx').onclick=()=>stepRide(1);$('#vo').onclick=toggleVoice;$('#ar3').onclick=openAR;$('#en2').onclick=endRide;if(offRoute)$('#rr').onclick=reroute}
function stepRide(d){if(!J)return;rp=Math.max(0,Math.min(J.pts.length-1,rp+d));hap(15);navBar();show();focusRp()}
function focusRp(){if(!fol&&J){const p=J.pts[rp];map.easeTo({center:[p.lo,p.la],padding:{bottom:snaps().peek+30},duration:600})}}
let nsx=null;const nv=$('#nav');nv.addEventListener('pointerdown',e=>{if(!e.target.closest('button'))nsx=e.clientX});
nv.addEventListener('pointerup',e=>{if(nsx==null)return;const dx=e.clientX-nsx;nsx=null;if(dx<-60)stepRide(1);else if(dx>60)stepRide(-1)});
let wl=null,wlBusy=false;
/* قفل روشن‌ماندن صفحه: مرورگر قفل را وقتی صفحه پنهان می‌شود خودش رها می‌کند؛ پس با برگشتن دوباره می‌گیریم. فقط تا وقتی سفر یا AR فعال است نگه داشته می‌شود. */
const lockWanted=()=>!!(ride||arOn);
async function lockScreen(){if(wlBusy||!navigator.wakeLock||document.hidden||(wl&&!wl.released))return;wlBusy=true;try{wl=await navigator.wakeLock.request('screen');wl.addEventListener('release',()=>{wl=null});if(!lockWanted()){wl.release();wl=null}}catch{}wlBusy=false}
function unlockScreen(){if(lockWanted())return;try{wl&&wl.release()}catch{}wl=null}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&lockWanted())lockScreen()});
/* ---------- منوی کناری و تمام‌صفحه‌ی خودکار ---------- */
const dr=$('#drawer'),ed=$('#edge');let eg=null,dgs=null;
try{autoHide=localStorage.getItem('ah')!=='0'}catch{}
$('#aut span').textContent='تمام‌صفحه خودکار: '+(autoHide?'روشن':'خاموش');$('#aut').classList.toggle('on',autoHide);
function drawer(o){dr.style.visibility='';dr.style.transition='';dr.style.transform='';dr.classList.toggle('open',o);ed.classList.toggle('hid',o);if(o){hap(8);clearTimeout(mvT)}}
ed.addEventListener('pointerdown',e=>{dr.style.visibility='visible';eg={x:e.clientX,dx:0};try{ed.setPointerCapture(e.pointerId)}catch{}dr.style.transition='none'});
ed.addEventListener('pointermove',e=>{if(!eg)return;eg.dx=e.clientX-eg.x;dr.style.transform=`translateX(${Math.max(0,(dr.offsetWidth+24)+eg.dx*1.15)}px)`});
ed.addEventListener('pointerup',()=>{if(!eg)return;const d=eg.dx;eg=null;drawer(d<-45||Math.abs(d)<6)});ed.addEventListener('pointercancel',()=>{eg=null;drawer(false)});
dr.addEventListener('pointerdown',e=>{dgs={x:e.clientX,y:e.clientY,dx:0,id:e.pointerId,m:false,t:e.timeStamp}});
dr.addEventListener('pointermove',e=>{if(!dgs)return;const dx=e.clientX-dgs.x,dy=e.clientY-dgs.y;dgs.dx=dx;
 if(!dgs.m){if(dx>12&&Math.abs(dx)>Math.abs(dy)*1.1){dgs.m=true;try{dr.setPointerCapture(dgs.id)}catch{}dr.style.transition='none'}else{if(Math.abs(dy)>14)dgs=null;return}}
 dr.style.transform=`translateX(${Math.max(0,dx)}px)`});
const dEnd=e=>{if(!dgs)return;const d=dgs;dgs=null;if(!d.m)return;supp=true;setTimeout(()=>supp=false,60);const v=d.dx/Math.max(1,(e.timeStamp||0)-d.t);drawer(!(d.dx>60||v>.5))};
dr.addEventListener('pointerup',dEnd);dr.addEventListener('pointercancel',dEnd);
/* کشیدن از هر نقطه‌ی لبه‌ی چپ صفحه (از جمله گوشه‌ی پایین‌چپ) منو را باز می‌کند */
let eg2=null;
addEventListener('pointerdown',e=>{if(dr.classList.contains('open')||e.clientX<innerWidth-30||e.clientY<innerHeight*.1||ed.contains(e.target)||(e.target.closest&&e.target.closest('.md,#ar')))return;eg2={x:e.clientX,y:e.clientY,id:e.pointerId,dx:0,on:false}},true);
addEventListener('pointermove',e=>{if(!eg2||e.pointerId!==eg2.id)return;const dx=e.clientX-eg2.x,dy=e.clientY-eg2.y;
 if(!eg2.on){if(dx<-14&&-dx>Math.abs(dy)*1.2){eg2.on=true;try{map.dragPan.disable()}catch{}dr.style.visibility='visible';dr.style.transition='none'}else{if(Math.abs(dy)>20||dx>10)eg2=null;return}}
 eg2.dx=dx;dr.style.transform=`translateX(${Math.max(0,(dr.offsetWidth+24)+dx*1.15)}px)`},true);
const eg2End=()=>{if(!eg2)return;const g=eg2;eg2=null;if(g.on){try{map.dragPan.enable()}catch{}supp=true;setTimeout(()=>supp=false,60);drawer(-g.dx>45)}};
addEventListener('pointerup',eg2End,true);addEventListener('pointercancel',eg2End,true);
dr.addEventListener('click',e=>{if(supp){e.stopPropagation();e.preventDefault();return}if(e.target.closest('button')&&!e.target.closest('#aut'))setTimeout(()=>drawer(false),120)},true);
$('#aut').onclick=()=>{autoHide=!autoHide;try{localStorage.setItem('ah',autoHide?'1':'0')}catch{}$('#aut span').textContent='تمام‌صفحه خودکار: '+(autoHide?'روشن':'خاموش');$('#aut').classList.toggle('on',autoHide);if(!autoHide){document.body.classList.remove('mv');if(prevSS){snap(prevSS);prevSS=null}}};
const mvOn=e=>{if(!autoHide||!e.originalEvent)return;clearTimeout(mvT);document.body.classList.add('mv');drawer(false);if(prevSS==null&&ss!=='min'){prevSS=ss;snap('min')}};
const mvOff=()=>{if(!document.body.classList.contains('mv'))return;clearTimeout(mvT);mvT=setTimeout(()=>{document.body.classList.remove('mv');if(prevSS!=null){snap(prevSS);prevSS=null}},1700)};
map.on('movestart',mvOn);map.on('moveend',mvOff);
const maybeGuide=()=>{};
/* ---------- موقعیت، جهت، حرکت ---------- */
let wid=null,fol=0,mk=null,lp=null,kf=null;
const fb=()=>{$('#fol').classList.toggle('on',fol>0);$('#fol span').textContent=['دنبال کردن','دنبال: شمال بالا','دنبال: جهت من'][fol]};
function meEl(){const e=document.createElement('div');e.className='me';e.innerHTML=window.AztaIcons.me;return e}
function circ(lo,la,r){const c=[];for(let i=0;i<=48;i++){const t=i/48*2*Math.PI;c.push([lo+r*Math.sin(t)/(111320*Math.cos(la*Math.PI/180)),la+r*Math.cos(t)/111320])}return{type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[c]}}}
function setHd(v){me.hdg=me.hdg==null?v:(me.hdg+((v-me.hdg+540)%360-180)*.3+360)%360;if(mk)mk.setRotation(me.hdg);if(mk)mk.getElement().querySelector('.cone').style.display=''}
function fuse(c,t){const ac=Math.max(c.accuracy,3);if(!kf){kf={la:c.latitude,lo:c.longitude,v:ac*ac,t};return}const dt=Math.max(0,(t-kf.t)/1e3);kf.v+=dt*9;const K=kf.v/(kf.v+ac*ac);kf.la+=K*(c.latitude-kf.la);kf.lo+=K*(c.longitude-kf.lo);kf.v*=1-K;kf.t=t}
function onPos(p){const c=p.coords,t=p.timestamp,prev=me;if(prev&&c.accuracy>250)return;me=prev||{hdg:null,spd:0};fuse(c,t);me.la=kf.la;me.lo=kf.lo;me.acc=Math.max(c.accuracy*.6,Math.sqrt(kf.v));
 let s=c.speed;if((s==null||isNaN(s))&&lp){const dt=(t-lp.t)/1e3;s=dt>0?hav(me.la,me.lo,lp.la,lp.lo)/dt:0}me.spd=s>0?s:0;lp={la:me.la,lo:me.lo,t};
 if(me.spd>.7&&c.heading!=null&&!isNaN(c.heading)){setHd(c.heading);if(dev.src==='rel'&&dev.R){const hr=headOf(dev.R,sa()),tg=(c.heading-hr+360)%360;dev.decl=(dev.decl+((tg-dev.decl+540)%360-180)*.3+360)%360}}
 if(!mk){mk=new maplibregl.Marker({element:meEl(),rotationAlignment:'map',pitchAlignment:'map'});if(me.hdg==null)mk.getElement().querySelector('.cone').style.display='none'}
 mk.setLngLat([me.lo,me.la]).addTo(map);map.getSource('acc')&&map.getSource('acc').setData(FC([circ(me.lo,me.la,Math.max(me.acc,4))]));
 if(!prev){if(!sel)map.easeTo({center:[me.lo,me.la],zoom:Math.max(map.getZoom(),13.5),duration:900})}
 if(D!=null&&O==null){O=nearest();plan()}
 if(ride&&J)jAdvance();
 if(fol)map.easeTo({center:[me.lo,me.la],zoom:Math.max(map.getZoom(),15),duration:600,...(fol===2&&me.hdg!=null?{bearing:me.hdg}:{})});
 if(ride||(!mtS&&performance.now()-lastShow>5000))show();else{const t=$('#stt');if(t)t.innerHTML=statusIn()}}
let gdn=false;const gerr=e=>{if(e.code===1&&!gdn){gdn=true;try{toast('موقعیت مکانی مجاز نیست؛ مبدأ را با جست‌وجوی ایستگاه انتخاب کنید')}catch{}}const t=$('#stt');if(t)t.innerHTML='<span style="color:#E0A090">'+(e.code===1?'دسترسی به موقعیت رد شد. مبدأ را با جست‌وجوی ایستگاه انتخاب کنید یا از تنظیمات مرورگر، «موقعیت مکانی» را مجاز کنید.':e.code===2?'موقعیت در دسترس نیست. GPS را روشن کنید.':'در انتظار سیگنال GPS…')+'</span>'};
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
let iosOff=null,iosBad=0,iosN=0;
async function startCompass(){if(sensOn)return;sensOn=true;
 try{if(window.DeviceOrientationEvent&&DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted'){sensOn=false;if(arOn)toast('اجازه‌ی حرکت و جهت داده نشده؛ برنامه را کامل ببندید و دوباره باز کنید');return}}catch{sensOn=false;return}
 if('AbsoluteOrientationSensor'in window){try{const ps=await Promise.all(['accelerometer','magnetometer','gyroscope'].map(n=>navigator.permissions.query({name:n}).then(p=>p.state,()=>'granted')));
  if(ps.every(s=>s!=='denied')){const s=new AbsoluteOrientationSensor({frequency:30});s.onreading=()=>{if(!s.quaternion)return;fusionOk=true;dev.src='fusion';dev.lock=true;feed(quatR(s.quaternion))};s.onerror=()=>{fusionOk=false};s.start()}}catch{}}
 const ev=e=>{if(fusionOk||e.beta==null)return;let R;
  if(e.webkitCompassHeading!=null&&!isNaN(e.webkitCompassHeading)){dev.src='ios';dev.lock=true;const g=e.gamma||0,a0=headOf(eulR(0,e.beta,g),sa());R=eulR(a0-e.webkitCompassHeading,e.beta,g)}
  else if(e.alpha!=null&&(e.absolute||e.type==='deviceorientationabsolute')){dev.src='abs';dev.lock=true;R=eulR(e.alpha,e.beta,e.gamma||0)}
  else if(e.alpha!=null){if(dev.lock||window.ondeviceorientationabsolute!==undefined)return;dev.src='rel';R=eulR(e.alpha,e.beta,e.gamma||0)}
  else return;feed(R)};
 ['deviceorientationabsolute','deviceorientation'].forEach(n=>{removeEventListener(n,window._aztaEv,true);addEventListener(n,ev,true)});window._aztaEv=ev}

$('#fol').onclick=()=>{startLoc(true);fol=(fol+1)%3;fb();if(fol&&me)map.easeTo({center:[me.lo,me.la],zoom:Math.max(map.getZoom(),15),bearing:fol===2&&me.hdg!=null?me.hdg:map.getBearing(),duration:700})};
$('#pok').onclick=()=>{$('#perm').style.display='none';startLoc(true);maybeGuide()};$('#pno').onclick=()=>{$('#perm').style.display='none';maybeGuide()};
(async()=>{let st='prompt';try{st=(await navigator.permissions.query({name:'geolocation'})).state}catch{}
 if(st==='granted'){startLoc(false);['click','touchend'].forEach(t=>addEventListener(t,()=>startCompass(),{once:true,passive:true}));maybeGuide()}else if(st==='prompt')$('#perm').style.display='flex';else maybeGuide()})();
/* ---------- AR ---------- */
const arE=$('#ar'),arV=$('#arv'),arL=$('#arl'),arI=$('#arinfo'),arC=$('#arch'),arR=$('#rad');let arOn=false,arS=null,arF=0,arT=null,arLt=0,arK='';
const arCp=document.createElement('button');arCp.textContent='فعال‌سازی قطب‌نما';arCp.style.cssText='position:absolute;z-index:3;left:50%;top:56%;transform:translateX(-50%);display:none;padding:14px 22px;border:0;border-radius:999px;background:#F2C46B;color:#2A1E08;font:inherit;font-weight:700';
arCp.onclick=()=>{sensOn=false;startCompass()};arE.appendChild(arCp);
/* مسیر پیاده‌ی خیابانی تا مقصد AR وقتی مسیر آماده‌ای نیست */
let arRt=null,arRtK='',arAsk='',arAskT=0;
function arRoute(){const fn=window.AztaStreetFn,t=arTarget();if(!fn||!me||t==null)return null;
 const la=typeof t==='object'?t.la:ST[t][1],lo=typeof t==='object'?t.lo:ST[t][2],k=la+','+lo,now=performance.now(),same=arRtK===k&&arRt;
 if(k!==arAsk||((!same||arRt.stale)&&now-arAskT>8000)){arAsk=k;arAskT=now;fn({lat:me.la,lon:me.lo},{lat:la,lon:lo},'walk').then(r=>{if(r&&arAsk===k){arRtK=k;arRt={type:'walk',coords:r.coords,m:r.m,min:r.min}}})}
 return same?arRt:null}
/* به‌روزرسانی هوشمند DOM: عناصر قبلی دوباره استفاده می‌شوند و فقط موقعیتشان عوض می‌شود (حرکت نرم، بدون پرش) */
function morphInto(el,html){const t=document.createElement('template');t.innerHTML=html;const nu=[...t.content.children],old=new Map(),keep=new Set();
 [...el.children].forEach((c,i)=>old.set(c.dataset.k||('i'+i),c));
 nu.forEach((n,i)=>{const k=n.dataset.k||('i'+i),o=old.get(k);let x=n;
  if(o&&o.tagName===n.tagName){x=o;[...n.attributes].forEach(a=>{if(o.getAttribute(a.name)!==a.value)o.setAttribute(a.name,a.value)});[...o.attributes].forEach(a=>{if(!n.hasAttribute(a.name))o.removeAttribute(a.name)});if(o.innerHTML!==n.innerHTML)o.innerHTML=n.innerHTML;old.delete(k)}
  keep.add(x);if(el.children[i]!==x)el.insertBefore(x,el.children[i]||null)});
 [...el.children].forEach(c=>{if(!keep.has(c))c.remove()})}
try{const d0=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');if(d0&&d0.set){const mk=(el,fn)=>Object.defineProperty(el,'innerHTML',{configurable:true,get(){return d0.get.call(this)},set(v){if(this._h===v)return;this._h=v;fn(this,v)}});mk(arL,morphInto);mk(arI,morphInto);mk(arR,(e,v)=>d0.set.call(e,v))}}catch{}
function arTarget(){if(ride&&J)return J.pts[Math.min(rp+1,J.pts.length-1)];if(mmOn())return O;if(sel!=null)return sel;if(arT!=null)return arT;if(D!=null)return D;return me?nearest():null}
async function cam(){const tries=[{video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false},{video:{facingMode:'environment'},audio:false},{video:true,audio:false}];let er;
 for(const c of tries){try{return await navigator.mediaDevices.getUserMedia(c)}catch(e){er=e;if(e&&(e.name==='NotAllowedError'||e.name==='SecurityError'))break}}throw er}
async function openAR(){drawer(false);if(dev.R==null)sensOn=false;startLoc(true);setTimeout(()=>{if(arOn&&dev.R==null&&!(me&&me.hdg!=null))toast('جهت‌یاب پاسخ نمی‌دهد؛ مجوز حرکت و جهت را بدهید یا چند قدم راه بروید')},3500);
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){toast(isSecureContext?'دوربین در این مرورگر در دسترس نیست':'دوربین فقط روی HTTPS کار می‌کند');return}
 try{arS=await cam();arV.setAttribute('playsinline','');arV.muted=true;arV.srcObject=arS;await arV.play().catch(()=>{})}catch(e){toast(e&&e.name==='NotAllowedError'?'اجازه‌ی دوربین داده نشد؛ از تنظیمات مرورگر مجاز کنید':'دوربین در دسترس نیست');return}
 arOn=true;arK='';arE.style.display='block';hap(15);lockScreen();arLoop()}
function closeAR(){arOn=false;cancelAnimationFrame(arF);if(arS)arS.getTracks().forEach(t=>t.stop());arS=null;arV.srcObject=null;arE.style.display='none';unlockScreen()}
$('#arb').onclick=openAR;$('#arx').onclick=closeAR;document.addEventListener('visibilitychange',()=>{if(arOn&&!document.hidden)arV.play().catch(()=>{})});addEventListener('orientationchange',()=>{if(arOn)arL._h=null});
function arLoop(t){if(!arOn)return;arF=requestAnimationFrame(arLoop);if(t-arLt<50)return;arLt=t;try{arDraw()}catch(e){console.warn(e)}}
/* مسیر زمینی در AR: پای پیاده/دوچرخه/ماشین‌ِ فعلی روی خیابان، به‌صورت نوار روی زمین و فلش‌های جهت */
function arPathLeg(){let L=null;
  if(ride&&J){const k=jLegIdx(),l=k>=0?J.legs[k]:null;if(l&&!jTr(l))L=l}
  else if(mmOn()&&mmAlt[mmI]){const l=mmAlt[mmI].legs[0];if(l&&(l.type==='walk'||l.type==='bike'||l.type==='car'))L=l}
  return L&&L.coords&&L.coords.length>1?L:ride?null:arRoute()}
function arPath(){const L=arPathLeg();if(!L||!me)return null;
  const k=Math.cos(me.la*D2R),pts=L.coords.map(c=>[(c[0]-me.lo)*111320*k,(c[1]-me.la)*110540]);
  let bi=1,bt=0,bd=1e12;
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dy=b[1]-a[1],l2=dx*dx+dy*dy;let t=l2?(-a[0]*dx-a[1]*dy)/l2:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(a[0]+t*dx,a[1]+t*dy);if(d<bd){bd=d;bi=i;bt=t}}
  if(bd>40){L.stale=true;return{far:true,off:bd,L}}
  const a=pts[bi-1],b=pts[bi],sx=a[0]+bt*(b[0]-a[0]),sy=a[1]+bt*(b[1]-a[1]),out=[[0,0]];
  /* مسیر طوری جابه‌جا می‌شود که نقطه‌ی روی مسیر زیر پای کاربر باشد؛ خطای جانبی GPS نوار را کج نمی‌کند */
  for(let i=bi;i<pts.length;i++){const q=[pts[i][0]-sx,pts[i][1]-sy];const l=out[out.length-1];if(Math.hypot(q[0]-l[0],q[1]-l[1])>.5)out.push(q)}
  return out.length<2?null:{pts:out,L,off:bd}}
function arDraw(){const W=arL.clientWidth||360,Hh=arL.clientHeight||640,dg=Math.hypot(W,Hh),td=Math.tan(34*D2R),th=td*W/dg,tv=td*Hh/dg,ang=sa()*D2R,ca=Math.cos(ang),sn=Math.sin(ang);
 if(!me){arI.innerHTML='<div><b>در انتظار موقعیت GPS…</b><span>بیرون از ساختمان و با مجوز موقعیت امتحان کنید</span></div>';arL.innerHTML='';return}
 let R=dev.R&&performance.now()-dev.t<3000?dev.R:null,decl=dev.decl;const live=!!R;let fb=false;arCp.style.display=live?'none':'block';
 if(!R&&me.hdg!=null){const q=me.hdg*D2R;R=[[Math.cos(q),0,-Math.sin(q)],[-Math.sin(q),0,-Math.cos(q)],[0,1,0]];decl=0;fb=true}
 if(!R){arL.innerHTML='';arI.innerHTML='<div><b>جهت‌یاب در دسترس نیست</b><span>چند قدم راه بروید تا جهت از حرکت شما تشخیص داده شود</span></div>';return}
 const P=(E,N,U)=>{const d0=R[0][0]*E+R[1][0]*N+R[2][0]*U,d1=R[0][1]*E+R[1][1]*N+R[2][1]*U,dp=-(R[0][2]*E+R[1][2]*N+R[2][2]*U);if(dp<.4)return null;const xs=d0*ca-d1*sn,ys=d0*sn+d1*ca;return[.5+(xs/dp)/th*.5,.5-(ys/dp)/tv*.5]};
 const bt=(la,lo)=>brg(me.la,me.lo,la,lo),hT=(headOf(R,sa())+decl+360)%360,t=arTarget(),TP=t==null?null:typeof t==='object'?t:{n:nm(t),la:ST[t][1],lo:ST[t][2],kind:'stop'};let h='';
  {const items=[];ST.forEach((s,i)=>{const d=dm(i);if(d>2000&&i!==t)return;const b=(bt(s[1],s[2])-decl)*D2R,p=P(d*Math.sin(b),d*Math.cos(b),d*.1+4);
   if(!p||p[0]<-.1||p[0]>1.1||p[1]<.02||p[1]>.98)return;items.push({i,s,d,p,T:i===t})});
   items.sort((x,y)=>(y.T-x.T)||(x.d-y.d));const placed=[];
   items.forEach(it=>{if(!it.T&&(placed.length>=9||placed.some(q=>Math.abs(q.p[0]-it.p[0])<.24&&Math.abs(q.p[1]-it.p[1])<.075)))return;placed.push(it);
    h+=`<div class="arl${it.T?' t':''}" data-k="s${it.i}" style="left:${(it.p[0]*100).toFixed(2)}%;top:${(it.p[1]*100).toFixed(2)}%;--c:${C[it.s[3][0]]}"><b>${esc(it.s[0])}</b><span>${dtxt(it.d)}</span></div>`})}
 if(TP&&typeof t==='object'){const d0=hav(me.la,me.lo,TP.la,TP.lo),b0=(bt(TP.la,TP.lo)-decl)*D2R,p0=P(d0*Math.sin(b0),d0*Math.cos(b0),d0*.1+4);if(p0&&p0[0]>-.1&&p0[0]<1.1&&p0[1]>.02&&p0[1]<.98)h+=`<div class="arl t" style="left:${p0[0]*100}%;top:${p0[1]*100}%;font-size:15px"><div class="arc" style="background:${TP.c||'#F2C46B'}"></div><b>${esc(TP.n)}</b><span>${dtxt(d0)}</span></div>`}
  let apW='',apDone=false,apRd=null;const AP=arPath();
  if(AP&&!AP.far){const LT=AP.L.type,car=LT==='car',cy=car?1.3:1.5,hw=car?1.1:.6,stp=car?7:2.5,maxS=car?170:75,pp=AP.pts,cl=Math.cos(decl*D2R),sl=Math.sin(decl*D2R);
   const cum=[0];for(let i=1;i<pp.length;i++)cum.push(cum[i-1]+Math.hypot(pp[i][0]-pp[i-1][0],pp[i][1]-pp[i-1][1]));const tot=cum[cum.length-1];
   const at=q=>{q=Math.max(0,Math.min(q,tot));let i=1;while(i<pp.length-1&&cum[i]<q)i++;const a=pp[i-1],b=pp[i],l=(cum[i]-cum[i-1])||1,t=(q-cum[i-1])/l;return[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),(b[0]-a[0])/l,(b[1]-a[1])/l]};
   const pr=(e,n)=>P(e*cl-n*sl,e*sl+n*cl,-cy),XY=p=>(p[0]*W).toFixed(1)+','+(p[1]*Hh).toFixed(1),lim=Math.min(maxS,tot);
   const Lp=[],Rp=[];
   for(let q=.8;q<=lim+.01;q+=stp){const A=at(q),nx=-A[3]*hw,ny=A[2]*hw,l=pr(A[0]+nx,A[1]+ny),r=pr(A[0]-nx,A[1]-ny);if(!l||!r){if(Lp.length)break;continue}Lp.push(l);Rp.push(r)}
   let svg='';
   if(Lp.length>1){svg+=`<defs><linearGradient id="arg" gradientUnits="userSpaceOnUse" x1="0" y1="${Hh*.3}" x2="0" y2="${Hh}"><stop offset="0" stop-color="#F2C46B" stop-opacity=".12"/><stop offset="1" stop-color="#F2C46B" stop-opacity=".7"/></linearGradient></defs><polygon points="${Lp.map(XY).join(' ')} ${Rp.slice().reverse().map(XY).join(' ')}" fill="url(#arg)" stroke="#F2C46B" stroke-opacity=".55" stroke-width="1.5" stroke-linejoin="round"/>`;
    for(let q=4;q<lim-1;q+=car?15:5){const A=at(q),T=at(q+(car?5:1.1)),nx=-A[3]*hw*.75,ny=A[2]*hw*.75,c=[pr(A[0]+nx,A[1]+ny),pr(T[0],T[1]),pr(A[0]-nx,A[1]-ny)];if(c.some(z=>!z))continue;svg+=`<polygon points="${c.map(XY).join(' ')}" fill="#fff" fill-opacity="${Math.max(.3,.95-q/maxS).toFixed(2)}"/>`}}
   h+=`<svg class="arp" data-k="arp" width="${W}" height="${Hh}" viewBox="0 0 ${W} ${Hh}" aria-hidden="true">${svg}</svg>`;
   let turn=null;for(let i=1;i<pp.length-1;i++){const l1=Math.hypot(pp[i][0]-pp[i-1][0],pp[i][1]-pp[i-1][1]),l2=Math.hypot(pp[i+1][0]-pp[i][0],pp[i+1][1]-pp[i][1]);if(l1<3||l2<3)continue;const h1=Math.atan2(pp[i][0]-pp[i-1][0],pp[i][1]-pp[i-1][1])/D2R,h2=Math.atan2(pp[i+1][0]-pp[i][0],pp[i+1][1]-pp[i][1])/D2R,df=((h2-h1+540)%360)-180;if(Math.abs(df)>30){turn={d:cum[i],df};break}}
   const A8=at(Math.min(10,tot)),pathHd=(Math.atan2(A8[0],A8[1])/D2R+360)%360,rd=(pathHd-hT+540)%360-180,mn=AP.L.m>0&&AP.L.min?Math.max(1,Math.round(AP.L.min*Math.min(1,tot/AP.L.m))):Math.max(1,Math.round(tot/(car?450:80)));
   let msg,rot;
   if(tot<12){msg=TP&&TP.kind==='stop'?'رسیدید؛ وارد ایستگاه شوید':'رسیدید';rot=0}
   else if(Math.abs(rd)>40){msg=Math.abs(rd)>140?'برگردید':rd>0?'به راست بچرخید تا مسیر روبه‌رو شود':'به چپ بچرخید تا مسیر روبه‌رو شود';rot=rd}
   else if(turn&&turn.d<150){msg=`پس از ${dtxt(turn.d)} ${turn.df>0?'به راست':'به چپ'} بپیچید`;rot=Math.max(-135,Math.min(135,turn.df))}
   else{msg='مستقیم بروید';rot=0}
   arI.innerHTML=`<svg class="arr" viewBox="0 0 24 24" style="transform:rotate(${rot}deg)"><path d="M12 2l7 19-7-4-7 4z" fill="#F2C46B"/></svg><div><b>${msg}</b><span>${TP?esc(TP.n)+' · ':''}${dtxt(tot)} باقی‌مانده · حدود ${nf(mn)} دقیقه${car?' با ماشین':LT==='bike'?' با دوچرخه':' پیاده'}</span></div>`;
   if(AP.off>12)apW='GPS چند متر جابه‌جاست؛ مسیر به موقعیت شما چسبانده شد';
   apRd=rd;apDone=true}
  else if(AP&&AP.far)apW='از مسیر دور شده‌اید؛ به‌سمت نزدیک‌ترین نقطه‌ی مسیر بروید';
 if(!apDone&&TP){const d=hav(me.la,me.lo,TP.la,TP.lo),bb=bt(TP.la,TP.lo),b=(bb-decl)*D2R;
  for(let k=1;k<=7;k++){const dd=k*5;if(dd>d)break;const p=P(dd*Math.sin(b),dd*Math.cos(b),-1.5);if(!p||p[1]>.97||p[1]<.25||p[0]<-.1||p[0]>1.1)continue;const sc=Math.max(.35,Math.min(1.4,24/dd));
   h+=`<svg class="chv" data-k="c${k}" viewBox="0 0 24 24" style="left:${p[0]*100}%;top:${p[1]*100}%;width:${56*sc}px;height:${56*sc}px;opacity:${1-k*.1}"><path d="M4 16l8-9 8 9" fill="none" stroke="#F2C46B" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`}
  const rd=(bb-hT+540)%360-180,walk=Math.max(1,Math.round(d*1.25/80)),msg=d<35?(TP.kind==='stop'?'رسیدید؛ وارد ورودی ایستگاه شوید':'رسیدید'):Math.abs(rd)<15?'مستقیم بروید':Math.abs(rd)>140?'برگردید':rd>0?'به راست بچرخید':'به چپ بچرخید';
  arI.innerHTML=`<svg class="arr" viewBox="0 0 24 24" style="transform:rotate(${rd}deg)"><path d="M12 2l7 19-7-4-7 4z" fill="#F2C46B"/></svg><div><b>${msg}</b><span>${esc(TP.n)} · ${dtxt(d)} · حدود ${nf(walk)} دقیقه پیاده${ride?' · نقطه‌ی بعد':''}</span></div>`}
 if(TP){const rd2=apRd??((bt(TP.la,TP.lo)-hT+540)%360-180);
  if(!apDone||Math.abs(rd2)>25)h+=`<svg data-k="go" viewBox="0 0 24 24" style="position:absolute;left:50%;top:60%;width:130px;height:130px;pointer-events:none;filter:drop-shadow(0 3px 6px #000a);transform:translate(-50%,-50%) perspective(320px) rotateX(52deg) rotate(${Math.round(rd2)}deg)"><path d="M12 2l8 19-8-5-8 5z" fill="#F2C46B" stroke="#fff" stroke-width="1"/></svg>`;if(Math.abs(rd2)>32){const dd2=hav(me.la,me.lo,TP.la,TP.lo);h+=`<div class="arside ${rd2>0?'r':'l'}" data-k="side"><svg viewBox="0 0 24 24" width="26" height="26"><path d="${rd2>0?'M9 5l7 7-7 7':'M15 5l-7 7 7 7'}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg><b>${esc(TP.n)}</b><span>${dtxt(dd2)}</span></div>`}}
 arL.innerHTML=h;
 const w=apW?[apW]:[],elv=Math.asin(Math.max(-1,Math.min(1,-R[2][2])));if(!AP&&TP&&!ride)w.push('مسیر خیابانی هنوز دریافت نشده؛ فلش فقط جهت مستقیم است');if(fb)w.push('جهت از حرکت شما تخمین زده می‌شود');else if(!live)w.push('جهت‌یاب در دسترس نیست');if(me.acc>25)w.push('دقت GPS پایین است؛ فاصله و جهت تقریبی‌اند');if(elv<-.6)w.push('گوشی را کمی بالا بیاورید');
 $('#arw').textContent=w.join(' · ');
 let rd='<circle cx="48" cy="48" r="46" fill="#0B1020cc" stroke="#ffffff30"/><circle cx="48" cy="48" r="23" fill="none" stroke="#ffffff20"/><path d="M48 48L27 5A50 50 0 0 1 69 5Z" fill="#ffffff18"/>';
 ST.forEach((s,i)=>{const d=dm(i);if(d>1500)return;const a=(bt(s[1],s[2])-hT)*D2R;rd+=`<circle cx="${48+Math.sin(a)*d/1500*44}" cy="${48-Math.cos(a)*d/1500*44}" r="${i===t?4.5:2.6}" fill="${i===t?'#F2C46B':C[s[3][0]]}"/>`});
 if(TP&&typeof t==='object'){const d1=hav(me.la,me.lo,TP.la,TP.lo);if(d1<=1500){const a1=(bt(TP.la,TP.lo)-hT)*D2R;rd+=`<circle cx="${48+Math.sin(a1)*d1/1500*44}" cy="${48-Math.cos(a1)*d1/1500*44}" r="4.5" fill="#F2C46B"/>`}}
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
function schedHtml(i){const now=new Date,fri=now.getDay()===5;let h='<div class="st" style="margin-top:12px"><b>قطار بعدی</b></div>';
 ST[i][3].forEach(l=>{const[f,la]=SV(l,fri),m=trains(i,l,now);h+=`<div class="leg"><div class="hd">${lchip(l)}<span>اولین ${hm(new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime()+f*6e4)} · آخرین ${hm(new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime()+la*6e4)}</span></div>`;
  if(!m.size)h+='<div class="st">امروز قطار دیگری نیست</div>';
  m.forEach((a,d)=>{h+=`<div class="sr"><span>به سمت ${esc(nm(d))}</span><b data-at="${a[0]}">—</b><small>${a.slice(1).map(hm).join(' ، ')}</small></div>`});h+='</div>'});return h}
function tickSched(){const n=Date.now();let re=false;document.querySelectorAll('[data-at]').forEach(e=>{const s=Math.round((+e.dataset.at-n)/1000);if(s<-5)re=true;const q=Math.max(0,s),mm=Math.floor(q/60);e.textContent=mm?nf(mm)+' دقیقه و '+nf(q%60)+' ثانیه':nf(q)+' ثانیه'});if(re&&!(ds&&ds.m))show()}
setInterval(tickSched,1000);
/* ---------- لایه‌ها، سبک‌ها، BRT و اتوبوس ---------- */
const BRT=CITYD.BRT;
const LAY={metro:['mc','mm','sc','hit'],brt:['brc','brl','brs'],bus:['bus','exl','exs'],mt:['trlc','trl','pk2']};
let LS={metro:true,brt:false,bus:false,mt:false},th='night',extLb=[];
try{Object.assign(LS,JSON.parse(localStorage.getItem('ly')||'{}'));th=localStorage.getItem('th')||'night';if(th==='neon')th='vintage';}catch{}if(!['night','light','nature'].includes(th))th='night';
const rdx=r=>['match',['get','class'],['motorway','trunk'],r[0],['primary'],r[1],['secondary','tertiary'],r[2],r[3]];
const TH={
 night:{bg:'#17120E',lc:'#1D1711',pk:'#222616',wt:'#1D2A2C',rd:['#7A6849','#65563D','#52452F','#3E3427'],bd:['#241D16','#32281D','#4B3C2A'],op:.94,ui:'d',rc:'#D9A441'},
 vintage:{bg:'#E5D3A4',lc:'#E1CE9C',pk:'#CDC28C',wt:'#B7C9C0',rd:['#4E3620','#5E4329','#6E5234','#7F6341'],bd:['#D9C48F','#CDB77C','#BFA66B'],op:.9,bo:1,boc:'#5E4329',rc:'#8E2F1C',ui:'l',vt:1},
 light:{bg:'#E9DFC8',lc:'#E1D7BD',pk:'#D5D8B0',wt:'#A9C2C4',rd:['#FBF6E6','#FBF6E6','#F6EFD9','#F1E9D0'],bd:['#F4ECD6','#E9DFC4','#D9CDAD'],op:1,ui:'l',rc:'#8E3B28'},
 nature:{bg:'#E3D9BF',lc:'#C9CFA2',pk:'#B4C08C',wt:'#9DBBBF',rd:['#FBF6E6','#FBF6E6','#F3ECD6','#EBE2C8'],bd:['#E9E0C8','#DDD2B6','#CFC3A3'],op:.9,rc:'#A7402B',ui:'l'}};
TH.earth={bg:'#D6CFBA',lc:'#CBD0A8',pk:'#A3C58B',wt:'#7DB2D8',rd:['#FFFFFF','#FFFFFF','#F7F3E8','#F0EADA'],bd:['#D6D0C4','#E7E2D6','#F6F3EC'],op:1,ui:'l',rc:'#C0392B',earth:1};
/* پالت‌ها: «شب» مینیمال و تک‌رنگ (فقط خطوط رنگی و نقطه‌های سفید)، «طبیعت» خاکی با خطوط تراز سفید، «زمین سه‌بعدی» تصویری یا واقعی */
Object.assign(TH.night,{bg:'#0B0B0C',lc:'#161617',pk:'#1B1B1C',wt:'#050506',rd:['#34343A','#2B2B30','#242428','#1E1E22'],bd:['#18181A','#222225','#303034'],op:.94,ui:'d',rc:'#38E1C6'});
Object.assign(TH.nature,{bg:'#C99578',lc:'#C48D70',pk:'#B9906D',wt:'#E8D2C6',rd:['#F6E6DA','#F6E6DA','#EFDCCD','#E8D2C2'],bd:['#A05E45','#B46F55','#CC8D70'],op:1,ui:'l',rc:'#A7402B',cr:1,cc:'#FFFFFF'});
const ILL={bg:'#F1E6C8',lc:'#EBDFBD',pk:'#D5DDA9',wt:'#BBD5D2',rd:['#FBF5E2','#FBF5E2','#F8F0D6','#F4EACB'],bd:['#EADFBF','#F2E8CA','#FAF3DB'],op:1,ui:'l',rc:'#A7402B',earth:1,il:1,bo:1,boc:'#3A2814'};
const REAL={bg:'#D6CFBA',lc:'#CBD0A8',pk:'#A3C58B',wt:'#7DB2D8',rd:['#FFFFFF','#FFFFFF','#F7F3E8','#F0EADA'],bd:['#D6D0C4','#E7E2D6','#F6F3EC'],op:1,ui:'l',rc:'#C0392B',earth:1,il:0,bo:0};
let ES='illus';try{ES=localStorage.getItem('es')||'illus'}catch{}if(ES!=='real')ES='illus';
Object.assign(TH.earth,ES==='real'?REAL:ILL);
TH.neon=TH.vintage;
/* «شهر ایزومتریک»: روز = ماکت سفید گِلی، شب = شهر آبی با پنجره‌های روشن؛ پالتش در applyTheme از روی ساعت واقعی شهر گرفته می‌شود */
Object.assign(TH.night,{bg:'#414B69',lc:'#414B69',pk:'#414B69',wt:'#2C3656',rd:['#7688BC','#6275AE','#56689F','#4E5E8D'],bd:['#46537A','#4A5880','#52608A'],op:1,ui:'d',rc:'#D6AE79',tx:'#F8F0DF',cs:'#383A40'});
Object.assign(TH.light,{bg:'#F8F0DF',lc:'#F8F0DF',pk:'#F8F0DF',wt:'#AFAEB0',rd:['#A7A49C','#B7B2A9','#CAC4B9','#D7D1C4'],bd:['#EBE3D4','#E1DACC','#D5CFC2'],op:1,ui:'l',rc:'#A06A5B',tx:'#383A40',cs:'#383A40'});
Object.assign(TH.nature,{bg:'#A06A5B',lc:'#A06A5B',pk:'#A06A5B',wt:'#414B69',rd:['#DEC8B7','#D0B4A4','#C3A090','#BA9283'],bd:['#A67364','#AB7A6B','#B08273'],op:1,ui:'d',rc:'#D6AE79',tx:'#F8F0DF',cs:'#F8F0DF',cr:1,cc:'#F8F0DF'});
const KEEP=['night','light','nature'];
let IM='auto';try{IM=localStorage.getItem('im')||'auto'}catch{}if(!['auto','day','night'].includes(IM))IM='auto';
const isoNow=()=>window.AztaIso?AztaIso.state(IM,CITYD.center[1],CITYD.center[0]):'day';let isoLast=null;
TH.iso=Object.assign({},window.AztaIso?AztaIso.palette('day'):{bg:'#E8E8E5',lc:'#ECECE9',pk:'#E1E4DE',wt:'#6A9FCD',rd:['#CBCBC7','#D0D0CC','#D5D5D1','#DADAD6'],bd:['#EEEEEB','#F5F5F2','#FFFFFF'],op:1,ui:'l',rc:'#D9482B'});
const SKY={light:['#F8F0DF','#F8F0DF'],night:['#2C3656','#414B69'],vintage:['#D8C59A','#E5D3A4'],nature:['#A06A5B','#A06A5B'],earth:['#7DB6EC','#F2F6FA']};
function skyFx(k){if(k==='iso'&&window.AztaIso){AztaIso.setSky(map,isoLast||'day',CITYD.center[1],CITYD.center[0]);return}const c=(k==='earth'&&TH.earth.il)?['#EFDDB0','#F8F1DC']:(SKY[k]||SKY.night);try{map.setSky({'sky-color':c[0],'horizon-color':c[1],'fog-color':c[1],'sky-horizon-blend':.6,'horizon-fog-blend':.6,'fog-ground-blend':k==='earth'?.18:.3})}catch{}
 try{map.setLight(k==='earth'?{anchor:'viewport',color:'#fff',intensity:.42,position:[1.3,210,45]}:{anchor:'viewport',color:'#fff',intensity:.5,position:[1.15,210,30]})}catch{}}
/* حالت «زمین سه‌بعدی»: هیچ لایه‌ی مسیریابی نمایش داده نمی‌شود؛ فقط شهر و زمین */
const EH=['azdots','rl','rt','rdot','rwl','pnl','ppl','ppp','mtc','mtl','mtp','mm','mc','sc','hit','brc','brl','brs','bus','exl','exs','ac'];let ehS=null;
function earthHide(on){if(on){if(!ehS){ehS={};EH.forEach(i=>{if(map.getLayer(i))ehS[i]=map.getLayoutProperty(i,'visibility')||'visible'})}EH.forEach(i=>map.getLayer(i)&&map.setLayoutProperty(i,'visibility','none'))}else if(ehS){Object.keys(ehS).forEach(i=>map.getLayer(i)&&map.setLayoutProperty(i,'visibility',ehS[i]));ehS=null}}
let Q3=LITE?'low':'mid';try{Q3=localStorage.getItem('q3')||Q3}catch{}if(!['low','mid','high'].includes(Q3))Q3='mid';
const PR0=Math.min(devicePixelRatio||1,2);
/* کیفیت زمین سه‌بعدی: کم = روان‌ترین، زیاد = همراه با ناهمواری زمین و حجم پارک‌ها */
function applyQ(E){try{map.setPixelRatio(E?(Q3==='low'?1:Q3==='mid'?Math.min(PR0,1.5):PR0):PR0)}catch{}
 if(map.getLayer('bd'))map.setLayerZoomRange('bd',E?(Q3==='low'?14.5:Q3==='mid'?13.5:12.5):th==='iso'?13.2:14,24)}
/* خطوط تراز فقط وقتی نمای کوه/طبیعت لازم است ساخته می‌شوند (کتابخانه هم همان لحظه بارگذاری می‌شود) */
let ctrBusy=false;
async function ensureContours(){if(ctrBusy||map.getSource('ctrs')||!map.getLayer('mc'))return;ctrBusy=true;
 try{if(!window.mlcontour)window.mlcontour=(await import('maplibre-contour')).default;
  const cs=new mlcontour.DemSource({url:'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',encoding:'terrarium',maxzoom:14,worker:false,cacheSize:64});cs.setupMaplibre(maplibregl);
  map.addSource('ctrs',{type:'vector',minzoom:8,maxzoom:15,tiles:[cs.contourProtocolUrl({thresholds:{8:[200,1000],10:[100,500],12:[50,250],13:[20,100],15:[10,50]},contourLayer:'contours',elevationKey:'ele',levelKey:'level',extent:4096,buffer:1})]});
  const cc=TH[th].cc;
  map.addLayer({id:'ctr',type:'line',source:'ctrs','source-layer':'contours',layout:{'line-join':'round'},paint:{'line-color':cc||'#8A6B43','line-opacity':cc?.85:.6,'line-width':['match',['get','level'],1,1.3,.5]}},'mc');
  map.addLayer({id:'ctl',type:'symbol',source:'ctrs','source-layer':'contours',filter:['>',['get','level'],0],layout:{'symbol-placement':'line','text-field':['concat',['to-string',['get','ele']],window.AztaLang&&AztaLang.isEn()?' m':' م'],'text-font':['Gramophone'],'text-size':10},paint:{'text-color':cc||'#6B4F2C','text-halo-color':cc?'#7A3F2E':'#ffffff','text-halo-width':1.4}},'mc');
  vis(['ctr','ctl'],LS.mt||th==='nature')}catch(e){console.warn('contours',e);ctrBusy=false}}
function illFx(on){if(window.AztaIllus)vis(AztaIllus.LAYERS,on);if(on)vis(['vtw','vtp','vtf'],true);
 PP('bd','fill-extrusion-pattern',on&&map.hasImage('il-win')?'il-win':null);PP('bd','fill-extrusion-vertical-gradient',!on)}
function earthView(k){const z=map.getZoom();if(k==='street')map.easeTo({pitch:68,zoom:Math.max(z,18.2),duration:1600});else map.easeTo({pitch:58,bearing:45,zoom:Math.min(Math.max(z,15.2),16.2),duration:1400});document.querySelectorAll('#e3b button').forEach(b=>b.classList.toggle('on',b.dataset.e===k))}
const vis=(ids,on)=>ids.forEach(i=>map.getLayer(i)&&map.setLayoutProperty(i,'visibility',on?'visible':'none'));
const PP=(i,p,v)=>{if(map.getLayer(i))map.setPaintProperty(i,p,v)};
function applyLayers(){if(!map.getSource('dem'))return;const E=th==='earth';if(!E)earthHide(false);for(const k in LAY)vis(LAY[k],LS[k]);const NAT=th==='nature';if(LS.mt||NAT)ensureContours();vis(['ctr','ctl'],LS.mt||NAT);vis(['pk2'],LS.mt||NAT);vis(['ep'],E&&Q3==='high');document.body.classList.toggle('earth',E);
 const B=document.body.classList;B.toggle('nometro',!LS.metro);B.toggle('sbrt',LS.brt);B.toggle('smt',LS.mt||th==='nature');
 document.querySelectorAll('#lyr button').forEach(b=>b.classList.toggle('on',!!LS[b.dataset.l]));
 const relief=LS.mt||NAT||(E&&Q3==='high');vis(['hs'],E||NAT);try{map.setTerrain(relief?{source:'dem',exaggeration:E?1.15:NAT?1.5:1.3}:null)}catch{}if(E)earthHide(true);applyQ(E);
 vis(['bo'],!!TH[th].bo);try{localStorage.setItem('ly',JSON.stringify(LS))}catch{}if(LS.mt||th==='nature')updPeaks();updLabels();syncB()}
function syncB(){const p=map.getPitch()>6||th==='earth'||th==='iso';vis(['bd'],p);vis(['bd2'],!p)}
map.on('moveend',()=>{if(map.getSource('dem'))syncB()});
function vintageFx(on,t){/* سبک نقشه‌ی قدیمی: مسیر نقطه‌چین جوهری، قاب کاغذی و لرزش دست‌کش */
 document.documentElement.classList.toggle('vt',on);const el=document.getElementById('map');el&&el.classList.toggle('vt',on);
 PP('rl','line-color',on?t.rc:['get','c']);PP('rl','line-dasharray',on?[.01,2.2]:null);PP('rl','line-width',on?['interpolate',['linear'],['zoom'],9,3,13,5,16,8]:['interpolate',['linear'],['zoom'],9,4,13,7,16,11]);
 if(window.AztaVintage){vis(AztaVintage.LAYERS,on);if(map.hasImage('vt-hatch')){PP('bd2','fill-pattern',on?'vt-hatch':null)}}
 PP('rn','text-color',on?'#3A2814':(t.ui==='l'?'#3A4256':'#B8C2E6'));PP('rn','text-halo-color',on?'#EBDDB2':(t.ui==='l'?'#FFFFFF':t.bg));
 PP('rg','line-opacity',on?0:.28);PP('rg','line-color','#fff');PP('mm','line-width',on?['interpolate',['linear'],['zoom'],9,2.2,13,4.6,16,8]:['interpolate',['linear'],['zoom'],9,2,13,5,16,9])}
(function(){const el=document.getElementById('map');let tm=0;const on=()=>{el.classList.add('mv2');clearTimeout(tm)},off=()=>{clearTimeout(tm);tm=setTimeout(()=>el.classList.remove('mv2'),220)};
 map.on('movestart',on);map.on('moveend',off);map.on('zoomstart',on);map.on('zoomend',off)})();
function isoFx(on){if(!window.AztaIso||!map.getLayer('ix-roof'))return;AztaIso.apply(map,on,isoLast||'day',{vis,PP},CITYD.center[1],CITYD.center[0]);
 document.body.classList.toggle('isoOn',on);document.body.classList.toggle('isoN',on&&isoLast==='night');
 document.querySelectorAll('#isoT button').forEach(b=>b.classList.toggle('on',b.dataset.m===IM))}
/* بدون استروک: لبه‌ی خطوط، دور دایره‌ها و هاله‌ی نوشته‌ها، حتی برای لایه‌هایی که بعداً اضافه می‌شوند */
const CASING=['mc','mtc','brc','trlc','rg'];
function noStroke(){const st=map.style&&map.getStyle();if(!st)return;const dot={night:'#F8F0DF',light:'#383A40',nature:'#F8F0DF'}[th];
  st.layers.forEach(l=>{const set=(k,v)=>{if(JSON.stringify((l.paint||{})[k])!==JSON.stringify(v))map.setPaintProperty(l.id,k,v)};
    if(CASING.includes(l.id))set('line-width',0);
    if(l.type==='circle'){set('circle-stroke-width',0);if(l.id==='sc')set('circle-color',dot)}
    if(l.type==='symbol'){if(l.layout&&l.layout['text-field'])set('text-halo-width',0);if(l.layout&&l.layout['icon-image'])set('icon-halo-width',0)}});}
map.on('styledata',noStroke);
function applyTheme(k,auto){if(!KEEP.includes(k))k='night';th=k;KEEP.forEach(x=>document.documentElement.classList.toggle('th-'+x,x===k));if(k==='iso'&&window.AztaIso){isoLast=isoNow();Object.assign(TH.iso,AztaIso.palette(isoLast))}const t=TH[k];if(!map.getSource('dem'))return;
 PP('bg','background-color',t.bg);setTimeout(noStroke);PP('mc','line-color',t.cs);{const lt=t.ui==='l';PP('rn','text-color',t.tx);PP('rn','text-halo-color',t.bg);PP('hn','text-color',t.tx);PP('hn','text-halo-color',t.bg)}PP('lc','fill-color',t.lc);PP('pk','fill-color',t.pk);PP('ep','fill-extrusion-color',t.bg);PP('wt','fill-color',t.wt);PP('ww','line-color',t.wt);PP('rd','line-color',rdx(t.rd));
 PP('bd','fill-extrusion-color',['interpolate',['linear'],['coalesce',['get','render_height'],6],0,t.bd[0],40,t.bd[1],120,t.bd[2]]);PP('bd','fill-extrusion-opacity',t.op);PP('bd2','fill-color',t.bd[1]);PP('bd2','fill-opacity',t.op);
 if(t.boc)PP('bo','line-color',t.boc);vintageFx(!!t.vt,t);
 document.documentElement.classList.toggle('lt',t.ui==='l');document.querySelectorAll('#thm button').forEach(b=>b.classList.toggle('on',b.dataset.t===k));
 try{localStorage.setItem('th',k)}catch{}skyFx(k);illFx(!!t.il);isoFx(k==='iso');{const N=!!t.cr;document.body.classList.toggle('nat',N);vis(['cr'],N);PP('lc','fill-opacity',N?0:OPV.lc);PP('pk','fill-opacity',N?.3:OPV.pk);
  PP('hs','hillshade-exaggeration',N?.9:.4);PP('hs','hillshade-shadow-color',N?'#5E433A':'#6b5d45');PP('hs','hillshade-highlight-color',N?'#FFFFFF':'#ffffff');PP('hs','hillshade-accent-color',N?'#7D5A4E':'#8c7b5a');
  if(map.getLayer('hs'))map.setLayerZoomRange('hs',0,N?24:13.5);
  PP('ctr','line-color',t.cc||'#8A6B43');PP('ctr','line-opacity',t.cc?.85:.6);PP('ctl','text-color',t.cc||'#6B4F2C');PP('ctl','text-halo-color',t.cc?'#7A3F2E':'#ffffff');
  PP('pk2','circle-color',N?'#FFFFFF':'#FC4C02');PP('pk2','circle-stroke-color',N?'#7A3F2E':'#ffffff');PP('pk2','circle-radius',N?3.5:5)}
  applyLayers();if(auto){if(k==='earth')earthView('over');else if(k==='nature')setView('d3');else if(k==='iso')map.easeTo({pitch:55,bearing:45,zoom:Math.max(map.getZoom(),16.2),duration:1400});else setView('top')}}
function brtData(){const L=[],P=[];BRT.forEach(r=>{L.push({type:'Feature',properties:{c:r.c},geometry:{type:'LineString',coordinates:r.s.map(s=>[s[2],s[1]])}});r.s.forEach(s=>P.push({type:'Feature',properties:{c:r.c},geometry:{type:'Point',coordinates:[s[2],s[1]]}}))});return[FC(L),FC(P)]}
function loadExt(d){const L=[],P=[];(d&&d.lines||[]).forEach(r=>{const c=r.c||'#F7B538',s=(r.s||[]).filter(x=>x.length>=3);if(s.length>1)L.push({type:'Feature',properties:{c},geometry:{type:'LineString',coordinates:s.map(x=>[x[2],x[1]])}});
  s.forEach(x=>P.push({type:'Feature',properties:{c},geometry:{type:'Point',coordinates:[x[2],x[1]]}}))});
 map.getSource('exl').setData(FC(L));map.getSource('exs').setData(FC(P))}
map.on('load',()=>{ if(map.getSource('dem'))return;
 map.addSource('dem',{type:'raster-dem',tiles:['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],tileSize:256,maxzoom:14,encoding:'terrarium'});
 const[bl,bp]=brtData();['br','brp','exl','exs','mtr','rtw'].forEach(i=>map.addSource(i,{type:'geojson',data:FC([])}));map.getSource('br').setData(bl);map.getSource('brp').setData(bp);
 const A=(l,b)=>map.addLayer(Object.assign({layout:{}},l,{layout:Object.assign({visibility:'none'},l.layout||{})}),b);
 A({id:'cr',type:'color-relief',source:'dem',paint:{'color-relief-color':['interpolate',['linear'],['elevation'],900,'#C4896B',1500,'#CFA088',2200,'#E3C3B2',3000,'#F4E6DE',3800,'#FFFFFF']}},'lc');
 A({id:'hs',type:'hillshade',source:'dem',paint:{'hillshade-exaggeration':.55,'hillshade-shadow-color':'#6b5d45','hillshade-highlight-color':'#ffffff','hillshade-accent-color':'#8c7b5a'}},'wt');
 /* تونل‌ها: جاده پیوسته می‌ماند و با خط‌چین تیره مشخص می‌شود */
 A({id:'tnl',type:'line',source:o,'source-layer':'transportation',minzoom:12,filter:['all',['==',['get','brunnel'],'tunnel'],['in',['get','class'],['literal',['motorway','trunk','primary','secondary','tertiary','minor','service']]]],paint:{'line-color':'#14161C','line-opacity':.5,'line-dasharray':[2,1.6],'line-width':['interpolate',['linear'],['zoom'],12,.8,16,2.5,18,6]}},'mc');
 A({id:'bd2',type:'fill',source:o,'source-layer':'building',minzoom:14,layout:{visibility:'visible'},paint:{'fill-color':'#2B3A6C','fill-opacity':.9}},'mc');
 A({id:'bo',type:'line',source:o,'source-layer':'building',minzoom:15,paint:{'line-color':'#9AA3B5','line-width':.7,'line-opacity':.85}},'mc');
 A({id:'ep',type:'fill-extrusion',source:o,'source-layer':'park',minzoom:15,paint:{'fill-extrusion-color':'#86B574','fill-extrusion-height':2.2,'fill-extrusion-opacity':.9}},'mc');
  A({id:'trlc',type:'line',source:o,'source-layer':'transportation',minzoom:11,filter:['in',['get','class'],['literal',['path','track']]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#ffffff','line-opacity':.9,'line-width':['interpolate',['linear'],['zoom'],11,2.8,16,7]}},'mc');
  A({id:'trl',type:'line',source:o,'source-layer':'transportation',minzoom:11,filter:['in',['get','class'],['literal',['path','track']]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#FC4C02','line-width':['interpolate',['linear'],['zoom'],11,1.4,16,4]}},'mc');
 if(window.AztaVintage)AztaVintage.load(map).then(()=>{AztaVintage.addLayers(map,o,'rd','mc');applyTheme(th)});
 if(window.AztaIso)AztaIso.load(map).then(()=>{AztaIso.addLayers(map,o,'rd','bd','mc');applyTheme(th)});
  if(window.AztaIllus)AztaIllus.load(map).then(()=>{AztaIllus.addLayers(map,o,'mc');applyTheme(th)});
 A({id:'pk2',type:'circle',source:o,'source-layer':'mountain_peak',paint:{'circle-radius':5,'circle-color':'#FC4C02','circle-stroke-color':'#ffffff','circle-stroke-width':2}},'mc');
 A({id:'bus',type:'circle',source:o,'source-layer':'poi',minzoom:14,filter:['==',['get','class'],'bus'],paint:{'circle-radius':['interpolate',['linear'],['zoom'],14,2,18,5],'circle-color':'#F7B538','circle-stroke-color':'#0B1020','circle-stroke-width':1}},'mc');
 A({id:'exl',type:'line',source:'exl',layout:{'line-cap':'round'},paint:{'line-color':['get','c'],'line-width':3,'line-dasharray':[3,1.5]}},'mc');
 A({id:'exs',type:'circle',source:'exs',paint:{'circle-radius':3.5,'circle-color':['get','c'],'circle-stroke-color':'#fff','circle-stroke-width':1}},'mc');
 A({id:'brc',type:'line',source:'br',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#0B1020','line-width':['interpolate',['linear'],['zoom'],9,3,16,9]}},'mc');
 A({id:'brl',type:'line',source:'br',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['get','c'],'line-width':['interpolate',['linear'],['zoom'],9,1.8,16,5.5]}},'mc');
 A({id:'brs',type:'circle',source:'brp',paint:{'circle-radius':['interpolate',['linear'],['zoom'],9,1.8,16,5],'circle-color':'#fff','circle-stroke-color':['get','c'],'circle-stroke-width':2}},'mc');
 map.addLayer({id:'rwl',type:'line',source:'rtw',layout:{'line-cap':'round'},paint:{'line-color':'#FFF4DC','line-width':4.5,'line-dasharray':[.1,1.9]}},'ac');
 map.addLayer({id:'rdot',type:'line',source:'rt',layout:{'line-cap':'round'},paint:{'line-color':'#fff','line-width':2.6,'line-dasharray':[.01,2.2]}},'ac');
 map.addLayer({id:'mtc',type:'line',source:'mtr',filter:['==',['geometry-type'],'LineString'],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#ffffff','line-width':['interpolate',['linear'],['zoom'],10,6,16,13]}},'ac');
 map.addLayer({id:'mtl',type:'line',source:'mtr',filter:['==',['geometry-type'],'LineString'],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#FC4C02','line-width':['interpolate',['linear'],['zoom'],10,3.4,16,7.5]}},'ac');
  map.addLayer({id:'mtp',type:'circle',source:'mtr',filter:['==',['geometry-type'],'Point'],paint:{'circle-radius':['interpolate',['linear'],['zoom'],10,6,16,10],'circle-color':['match',['get','k'],'s','#1FA34A','#111111'],'circle-stroke-color':'#ffffff','circle-stroke-width':3}},'ac');
 /* نام خیابان/کوچه و پلاک */
  const NM=window.AztaLang&&AztaLang.isEn()?['case',['has','name:en'],['get','name:en'],['has','name:latin'],['get','name:latin'],['all',['has','name_en'],['!=',['get','name_en'],['get','name']]],['get','name_en'],'']:['case',['has','name:nonlatin'],['get','name:nonlatin'],['has','name:fa'],['get','name:fa'],['has','name:latin'],'',['get','name']],FN=['Gramophone'];
  map.addLayer({id:'rn',type:'symbol',source:o,'source-layer':'transportation_name',minzoom:13.5,layout:{'symbol-placement':'line','text-field':NM,'text-font':FN,'text-size':['interpolate',['linear'],['zoom'],13.5,10,17,14],'text-max-angle':35,'symbol-spacing':260},paint:{'text-color':'#B8C2E6','text-halo-color':'#0B1020','text-halo-width':1.6}});
  map.addLayer({id:'hn',type:'symbol',source:o,'source-layer':'housenumber',minzoom:16.5,layout:{'text-field':['get','housenumber'],'text-font':FN,'text-size':['interpolate',['linear'],['zoom'],16.5,10,19,13]},paint:{'text-color':'#8E99B8','text-halo-color':'#0B1020','text-halo-width':1.4}});
  try{loadExt(JSON.parse(localStorage.getItem('ext')||'null'))}catch{}
 applyTheme(th,false);
 map.on('click','pk2',e=>{const f=e.features[0],p=f.properties;if(lpFired)return;mtPick({name:pkName(p)||'قله',ele:p.ele,lng:f.geometry.coordinates[0],lat:f.geometry.coordinates[1]})});
});
document.querySelectorAll('#lyr button').forEach(b=>b.onclick=()=>{LS[b.dataset.l]=!LS[b.dataset.l];applyLayers();hap(8)});
document.querySelectorAll('#e3b button').forEach(b=>b.onclick=()=>earthView(b.dataset.e));
document.querySelectorAll('#thm button').forEach(b=>b.onclick=()=>{applyTheme(b.dataset.t,true);hap(8)});
document.querySelectorAll('#isoT button').forEach(b=>b.onclick=()=>{IM=b.dataset.m;try{localStorage.setItem('im',IM)}catch{}if(th==='iso')applyTheme('iso',false);else document.querySelectorAll('#isoT button').forEach(x=>x.classList.toggle('on',x.dataset.m===IM));hap(8)});
/* هر یک دقیقه: در حالت خودکار با طلوع/غروب تم عوض می‌شود و جهت سایه‌ها با حرکت خورشید به‌روز می‌ماند */
setInterval(()=>{if(th!=='iso'||!window.AztaIso||document.hidden)return;if(isoNow()!==isoLast)applyTheme('iso',false);else isoFx(true)},60000);
$('#only').onclick=()=>{LS={metro:false,brt:false,bus:false,mt:false};applyLayers();toast('فقط نقشه‌ی شهر');hap(12)};
$('#extb').onclick=()=>$('#extf').click();
$('#extf').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const d=JSON.parse(await f.text());if(!d.lines)throw 0;localStorage.setItem('ext',JSON.stringify(d));loadExt(d);LS.bus=true;applyLayers();toast('داده‌ی خطوط بارگذاری شد')}catch{toast('فرمت فایل درست نیست')}};
/* ---------- مسیر کوه ---------- */
const pkName=p=>window.AztaLang&&AztaLang.isEn()?(p['name:en']||p['name:latin']||p.name||p.name_en):(p['name:nonlatin']||p['name:fa']||p.name);
let mtS=null,mtNum=[];const pkMk=new Map();let pkT=null;
function updPeaks(){clearTimeout(pkT);pkT=setTimeout(()=>{if(!(LS.mt||th==='nature')||!map.getSource('o')||map.getZoom()<9)return;
 const c=map.getCenter(),seen=new Set(),L=[];map.querySourceFeatures('o',{sourceLayer:'mountain_peak'}).forEach(f=>{const p=f.properties,g=f.geometry.coordinates,n=pkName(p);if(!n)return;const k=n+g[0].toFixed(3);if(seen.has(k))return;seen.add(k);L.push({k,n,e:p.ele,g,d:hav(c.lat,c.lng,g[1],g[0])})});
 L.sort((a,b)=>a.d-b.d);const top=L.slice(0,45),keep=new Set(top.map(x=>x.k));pkMk.forEach((m,k)=>{if(!keep.has(k)){m.remove();pkMk.delete(k)}});
 top.forEach(x=>{if(pkMk.has(x.k))return;const e=document.createElement('div');e.className='lbl pkl';e.textContent=x.n+(x.e?' · '+nf(x.e)+' م':'');pkMk.set(x.k,new maplibregl.Marker({element:e,anchor:'top'}).setLngLat(x.g).addTo(map))})},500)}
map.on('moveend',updPeaks);
function mtClear(){mtS=null;mtNum.forEach(m=>m.remove());mtNum=[];if(map.getSource('mtr'))map.getSource('mtr').setData(FC([]))}
function mtPick(p){D=null;O=null;pill.value='';$('#clr').hidden=true;sel=null;if(mmAlt.length||ride){mmAlt=[];J=null;ride=false;navBar();map.getSource('rt').setData(FC([]));['mm','mc'].forEach(x=>map.setPaintProperty(x,'line-opacity',1));paintPins()}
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
 map.getSource('mtr').setData(FC([{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:co}},{type:'Feature',properties:{k:'s'},geometry:{type:'Point',coordinates:co[0]}},{type:'Feature',properties:{k:'e'},geometry:{type:'Point',coordinates:co[co.length-1]}}]));
 mtNum.forEach(m=>m.remove());mtNum=[];for(let k=1;k*1000<tot&&k<40;k++){let i=1;while(cum[i]<k*1000)i++;const f=(k*1000-cum[i-1])/((cum[i]-cum[i-1])||1),e=document.createElement('div');e.className='num';e.textContent=nf(k);mtNum.push(new maplibregl.Marker({element:e}).setLngLat([co[i-1][0]+(co[i][0]-co[i-1][0])*f,co[i-1][1]+(co[i][1]-co[i-1][1])*f]).addTo(map))}
 hap(25);show();snap('half')}
function profSvg(p){if(!p||p.length<2)return'<div class="st">نیمرخ ارتفاعی در دسترس نیست (اینترنت لازم است)</div>';const es=p.map(x=>x[1]),mn=Math.min(...es),mx=Math.max(...es),T=p[p.length-1][0],X=d=>d/T*300,Y=e=>74-(e-mn)/((mx-mn)||1)*64;
 return`<svg viewBox="0 0 300 84" width="100%" style="margin:6px 0"><path d="M0 84L${p.map(x=>X(x[0]).toFixed(1)+' '+Y(x[1]).toFixed(1)).join('L')}L300 84Z" fill="#FC4C02" opacity=".22"/><path d="M${p.map(x=>X(x[0]).toFixed(1)+' '+Y(x[1]).toFixed(1)).join('L')}" fill="none" stroke="#FC4C02" stroke-width="2.4"/></svg><div class="ax"><span>${nf(mn)} م</span><span>ارتفاع (متر)</span><span>${nf(mx)} م</span></div>`}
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

/* «کاهش حرکت»: انیمیشن‌های دوربین نقشه هم حذف می‌شوند (نه فقط انیمیشن‌های CSS) */
(function(){const rm=()=>document.documentElement.classList.contains('rm');const wrap=(k,ai)=>{const f=map[k].bind(map);map[k]=function(...a){if(rm())a[ai]=Object.assign({},a[ai]||{},{duration:0,animate:false});return f(...a)}};wrap('easeTo',0);wrap('flyTo',0);wrap('fitBounds',1);wrap('panBy',1);wrap('panTo',1);wrap('zoomTo',1);wrap('rotateTo',1)})();
/* فقط در build تست: دسترسی تست‌های مرورگر به وضعیت داخلی ماژول (در build تولید حذف می‌شود) */
if(import.meta.env.MODE==='test')window.__aztaEval=c=>eval(c);
/* پل کوچک برای ماژول‌های جانبی (شخصی‌سازی): فقط خواندن داده و فرمان مسیریابی */
window.AztaApp={resnap:()=>setY(snaps()[ss],true),iso:()=>({mode:IM,state:isoLast}),setIsoMode:m=>{if(!['auto','day','night'].includes(m))return;IM=m;try{localStorage.setItem('im',m)}catch{}if(th==='iso')applyTheme('iso',false)},map,crowd:crowdAt,mode:()=>mode,pickPoint:(la,lo)=>{let i=null,b=1e9;ST.forEach((s,k)=>{const d=hav(la,lo,s[1],s[2]);if(d<b){b=d;i=k}});if(i!=null)pick(i,mode,{lo,la})},setES:v=>{if(v!=='illus'&&v!=='real')return;ES=v;try{localStorage.setItem('es',v)}catch{}Object.assign(TH.earth,v==='real'?REAL:ILL);applyTheme(th,false)},es:()=>ES,setQuality:q=>{if(!['low','mid','high'].includes(q))return;Q3=q;try{localStorage.setItem('q3',q)}catch{}applyLayers()},quality:()=>Q3,me:()=>me,mm:()=>mmMode,sel:()=>sel,dp:()=>DP,op:()=>OP,goPt:(role,la,lo)=>{let i=null,b=1e9;ST.forEach((s,k)=>{const d=hav(la,lo,s[1],s[2]);if(d<b){b=d;i=k}});if(i!=null)pick(i,role==='o'?'o':'d',b>=12?{lo,la}:null)},alt:()=>[mmAlt,mmI],setMm:mmSet,setAlt:(i,r)=>{mmAlt[i]=r},redraw:()=>mmDraw(false),st:()=>ST,od:()=>[O,D],toast,nearest:()=>nearest(),selectSt:i=>selectSt(i),show:()=>show(),full:()=>snap('full'),go:(o,d)=>{if(o!=null){O=o;OP=null}if(d!=null){D=d;DP=null}plan()}};
import('./drive-ui.js');import('./intercity-ui.js');import('./prefs-ui.js');import('./assistant-ui.js');import('./features-ui.js');

{const hide=()=>{const e=document.getElementById('splash');if(e){e.style.opacity=0;setTimeout(()=>e.remove(),220)}};map.once('load',()=>setTimeout(hide,Math.max(0,650-performance.now())));setTimeout(hide,3000)}
map.on('movestart',e=>{if(e.originalEvent)document.documentElement.classList.add('az-moving')});
map.on('moveend',()=>document.documentElement.classList.remove('az-moving'));


/* مسیر: نقطه‌های گرد و یکنواخت برای پیاده (مثل گوگل مپ)، خط بدون حاشیه برای بقیه */
let azW=[],azA=null,azRtSet=null,azHooked=null;
const azLum=(h)=>{const m=/^#?([0-9a-f]{6})$/i.exec(h||'');if(!m)return .5;const n=parseInt(m[1],16);return(.299*(n>>16)+.587*(n>>8&255)+.114*(n&255))/255};
const azLight=()=>document.documentElement.classList.contains('th-light');
function azHook(rt,rw){if(azHooked===rw)return;azHooked=rw;const sw=rw.setData.bind(rw);azRtSet=rt.setData.bind(rt);
 rw.setData=(d)=>{azW=(d&&d.features)||[];sw(d);azDots()};
 rt.setData=(d)=>{azA=d;azPaint()}}
/* رنگ‌های خیلی روشن روی نقشه‌ی روشن (و خیلی تیره روی نقشه‌ی تیره) عوض می‌شوند */
function azPaint(){if(!azRtSet||!azA)return;const L=azLight();
 azRtSet({...azA,features:(azA.features||[]).map(f=>{if(f.properties&&f.properties.neg)return f;const l=azLum(f.properties&&f.properties.c);return(L?l>.8:l<.2)?{...f,properties:{...f.properties,c:L?'#1f5fe0':'#8fc0ff'}}:f})})}
function azDots(){
 if(!map.getSource('azd')){if(!map.getLayer('rl'))return;map.addSource('azd',{type:'geojson',data:FC([])});
  map.addLayer({id:'azdots',type:'circle',source:'azd',paint:{'circle-radius':['case',['has','c'],5,4.2],'circle-pitch-alignment':'map'}},map.getLayer('sc')?'sc':undefined)}
 for(const l of map.getStyle().layers)if(l.source==='rt'&&l.type==='line'&&l.id!=='rl')map.setPaintProperty(l.id,'line-opacity',0);
 map.getLayer('rwl')&&map.setPaintProperty('rwl','line-opacity',0);
 map.setPaintProperty('azdots','circle-color',['coalesce',['get','c'],azLight()?'#1f5fe0':'#9cc8ff']);
  const segs=[];for(const m of lineFeats){const p=m.geometry.coordinates.map(q=>map.project(q));for(let i=1;i<p.length;i++)segs.push([p[i-1],p[i],m.properties.c])}
  const under=(x,y)=>{for(const[a,b,c]of segs){const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));if(Math.hypot(x-a.x-t*dx,y-a.y-t*dy)<8)return c}return null};
 const STEP=13,out=[],grid=new Set();
 const put=(x,y,own)=>{const gx=Math.round(x/4),gy=Math.round(y/4);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)if(grid.has((gx+i)+','+(gy+j)))return;
   const V=map.getCanvas();if(x<-V.clientWidth||x>2*V.clientWidth||y<-V.clientHeight||y>2*V.clientHeight)return;
  grid.add(gx+','+gy);const q=map.unproject([x,y]),m=own?null:under(x,y);out.push({type:'Feature',properties:own?{c:own}:m?{c:azNeg(m)}:{},geometry:{type:'Point',coordinates:[q.lng,q.lat]}})};
 for(const f of azW){const c=f.geometry&&f.geometry.type==='LineString'?f.geometry.coordinates:null;if(!c)continue;let a=map.project(c[0]),left=0;
  for(let i=1;i<c.length&&out.length<1500;i++){const b=map.project(c[i]),d=Math.hypot(b.x-a.x,b.y-a.y);let t=left;
   for(;t<=d;t+=STEP){const k=d?t/d:0;put(a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k,f.properties.neg&&f.properties.c)}left=t-d;a=b}}
 map.getSource('azd').setData(FC(out))}
map.on('moveend',()=>azHooked&&azDots());map.on('pitchend',()=>azHooked&&azDots());
new MutationObserver(()=>{if(azHooked){azPaint();azDots()}}).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
