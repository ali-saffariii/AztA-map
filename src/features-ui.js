/* امکانات جانبی رابط (ادغام چند ماژول کوچک؛ هر بخش در بلوک جدا تا نام‌ها تداخل نکنند و خطای یکی بقیه را متوقف نکند) */

/* ===================== src/settings-ui.js ===================== */
try {
/* پنجره‌ی تنظیمات دسته‌بندی‌شده: منوی کناری فقط سه بخش اصلی دارد و بقیه‌ی گزینه‌ها اینجا هستند. */
const $ = (s) => document.querySelector(s);
const GEAR = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></svg>';
const X = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const m = $('#setm'), tabs = [...document.querySelectorAll('#stabs button')], panels = [...document.querySelectorAll('#setm .sp')];
const azs = (p) => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">${p}</svg>`;
$('#gear').innerHTML = azs(window.AztaIcons.settings); $('#setx').innerHTML = azs(window.AztaIcons.close);
let last = 'look';
try { last = sessionStorage.getItem('stab') || 'look'; } catch {}
function tab(k) {
  if (!panels.some((p) => p.dataset.p === k)) k = 'look';
  last = k; try { sessionStorage.setItem('stab', k); } catch {}
  tabs.forEach((b) => { const on = b.dataset.p === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); b.setAttribute('role', 'tab'); });
  panels.forEach((p) => { p.hidden = p.dataset.p !== k; p.classList.toggle('on', p.dataset.p === k); });
  if (k === 'places' || k === 'a11y' || k === 'data') window.AztaPrefs_ui && window.AztaPrefs_ui.render && window.AztaPrefs_ui.render();
  if (k === 'trip') window.AztaTrip && window.AztaTrip.render();
  if (k === 'look') syncLook();
}
/* زبان رابط: فارسی / English. تغییر زبان صفحه را دوباره بارگذاری می‌کند (منطق در i18n-ui.js). */
const LG = window.AztaLang || { lang: 'fa', L: (fa) => fa, set() {} };
(function buildLang() {
  const look = document.querySelector('#setm .sp[data-p="look"]'); if (!look || $('#langT')) return;
  const h = document.createElement('div'); h.className = 'ds'; h.id = 'langL'; h.textContent = LG.L('زبان', 'Language');
  const g = document.createElement('div'); g.className = 'chips'; g.id = 'langT'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', LG.L('زبان', 'Language')); g.style.gridTemplateColumns = '1fr 1fr';
  [['fa', 'فارسی'], ['en', 'English']].forEach(([k, label]) => {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.lang = k; b.lang = k;
    /* برچسب با ::before نوشته می‌شود تا ترجمه‌ی خودکار در حالت انگلیسی «فارسی» را به «Persian» تبدیل نکند */
    b.dataset.label = label; b.onclick = () => { if (LG.lang !== k) LG.set(k); };
    g.append(b);
  });
  look.prepend(h, g);
  const st = document.createElement('style');
  st.textContent = '#langT button::before{content:attr(data-label)}';
  document.head.appendChild(st);
})();
function syncLang() {
  document.querySelectorAll('#langT button').forEach((b) => { const on = b.dataset.lang === LG.lang; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
}
/* کیفیت زمین سه‌بعدی و پرواز آغازین */
function syncLook() {
  syncLang();
  const A = window.AztaApp; if (!A || !A.quality) return;
  document.querySelectorAll('#q3 button').forEach((b) => b.classList.toggle('on', b.dataset.q === A.quality()));
  document.querySelectorAll('#esT button').forEach((b) => b.classList.toggle('on', b.dataset.s === A.es()));
}
document.querySelectorAll('#q3 button').forEach((b) => { b.onclick = () => { window.AztaApp.setQuality(b.dataset.q); syncLook(); }; });
document.querySelectorAll('#esT button').forEach((b) => { b.onclick = () => { window.AztaApp.setES(b.dataset.s); syncLook(); }; });
/* ابزارهایی که صفحه‌ی دیگری باز می‌کنند (AR، دنبال‌کردن، قطب‌نما، آفلاین) پنجره‌ی تنظیمات را می‌بندند تا روی آن‌ها نیفتد */
document.querySelectorAll('#setm .dg button').forEach((b) => { if (b.id !== 'aut') b.addEventListener('click', () => setTimeout(close, 60)); });
function open(k) { m.style.display = 'flex'; tab(k || last); }
function close() { m.style.display = 'none'; }
$('#gear').onclick = () => open();
$('#setx').onclick = close;
m.addEventListener('click', (e) => { if (e.target === m) close(); });
tabs.forEach((b) => { b.onclick = () => tab(b.dataset.p); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && m.style.display === 'flex') close(); });
window.AztaSettings = { open, close };
tab(last);
} catch (e) { console.error(e); }

/* ===================== src/street-ui.js ===================== */
try {
/* اگر data/<شهر>.json بخش services.street داشته باشد (type: valhalla|osrm, url)، پاهای پیاده/دوچرخه/ماشین‌ی مسیر انتخاب‌شده
   روی خیابان واقعی اصلاح می‌شوند. بدون سرور یا با خطا، همان برآورد (برچسب «تخمینی») می‌ماند. */
const cfg = window.CITYD && window.CITYD.services && window.CITYD.services.street;
const street = window.AztaStreet.create(cfg);
window.AztaStreetFn = street;
let token = 0;
window.AztaStreetRefine = !street ? null : function () {
  const my = ++token, [alts, i] = window.AztaApp.alt(), r = alts[i];
  if (!r || !r.legs.some((l) => l.type === 'walk' || l.type === 'bike' || l.type === 'car')) return;
  window.AztaStreet.refine(r, street).then((n) => {
    if (my !== token || !n.streetLegs) return;
    const [now, j] = window.AztaApp.alt(); if (now[i] !== r || j !== i) return;
    window.AztaApp.setAlt(i, n); window.AztaApp.redraw();
  });
};
if (window.AztaStreetRefine) window.AztaStreetRefine();   /* مسیری که پیش از لود این ماژول ساخته شده هم اصلاح شود */
} catch (e) { console.error(e); }

/* ===================== src/offline-ui.js ===================== */
try {
/* تکمیل بخش آفلاین: تخمین حجم پیش از دانلود، حجم واقعی ذخیره‌شده، حذف، به‌روزرسانی. جست‌وجوی ایستگاه از قبل کاملاً آفلاین است (داده در حافظه و کش SW). */
const $ = (s) => document.querySelector(s), nf = (n) => n.toLocaleString('fa-IR');
const AVG_TILE_KB = 22;                     /* برآورد میانگین؛ مقدار واقعی بعد از دانلود نمایش داده می‌شود */
const open = () => new Promise((r) => { try { const q = indexedDB.open('mt', 1); q.onupgradeneeded = () => q.result.createObjectStore('t'); q.onsuccess = () => r(q.result); q.onerror = () => r(null); } catch { r(null); } });
const lx = (g, z) => Math.floor((g + 180) / 360 * 2 ** z), ly = (a, z) => { const r = a * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z); };
const planned = () => { const o = window.CITYD.offline, b = o.bbox; let n = 0; for (let z = 0; z <= o.maxZoom; z++) n += (lx(b[2], z) - lx(b[0], z) + 1) * (ly(b[1], z) - ly(b[3], z) + 1); return n; };
async function stored() {
  const d = await open(); if (!d) return { n: 0, bytes: 0 };
  return new Promise((r) => { let n = 0, bytes = 0; const q = d.transaction('t').objectStore('t').openCursor(); q.onsuccess = () => { const c = q.result; if (c) { n++; bytes += c.value && c.value.byteLength || 0; c.continue(); } else r({ n, bytes }); }; q.onerror = () => r({ n, bytes }); });
}
const mb = (b) => nf(Math.round(b / 1048576 * 10) / 10) + ' مگابایت';
async function clear() { const d = await open(); if (!d) return; await new Promise((r) => { const q = d.transaction('t', 'readwrite').objectStore('t').clear(); q.onsuccess = q.onerror = () => r(); }); }
function build() {
  const g = $('#offm .g'); if (!g || $('#offinfo')) return;
  const info = document.createElement('p'); info.id = 'offinfo'; info.setAttribute('aria-live', 'polite');
  const row = document.createElement('div'); row.className = 'row';
  const mk = (t, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn s'; b.textContent = t; b.onclick = fn; return b; };
  const refresh = async () => {
    const s = await stored(), est = (await navigator.storage?.estimate?.()) || {};
    info.textContent = `حجم تخمینی دانلود: حدود ${mb(planned() * AVG_TILE_KB * 1024)} (${nf(planned())} کاشی؛ عدد برآوردی است). ذخیره‌شده‌ی فعلی: ${nf(s.n)} کاشی، ${mb(s.bytes)}.` + (est.quota ? ` فضای آزاد دستگاه: ${mb(est.quota - (est.usage || 0))}.` : '');
  };
  row.append(mk('حذف نقشه‌ی آفلاین', async () => { if (confirm('نقشه‌ی ذخیره‌شده‌ی آفلاین حذف شود؟')) { await clear(); await refresh(); window.AztaApp.toast('نقشه‌ی آفلاین حذف شد'); } }),
    mk('به‌روزرسانی (حذف و دانلود دوباره)', async () => { await clear(); $('#offg').click(); }));
  const region = mk('دانلود محدوده‌ی فعلی نقشه', async () => {
    const m = window.AztaApp.map, b = m.getBounds(), o = window.CITYD.offline, keep = { bbox: o.bbox, maxZoom: o.maxZoom, label: o.label };
    o.bbox = [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]; o.maxZoom = 14; o.label = 'محدوده‌ی انتخاب‌شده';
    if (planned() > 6000) { Object.assign(o, keep); window.AztaApp.toast('محدوده بزرگ است؛ کمی بزرگ‌نمایی کنید'); return; }
    $('#offg').click(); const t = setInterval(() => { if (!$('#offg').disabled) { clearInterval(t); Object.assign(o, keep); refresh(); } }, 1000);
  });
  region.id = 'offregion';
  g.insertBefore(info, $('.pb', g)); row.append(region); g.append(row);
  new MutationObserver(() => { if ($('#offm').style.display === 'flex') refresh(); }).observe($('#offm'), { attributes: true, attributeFilter: ['style'] });
  $('#offg').addEventListener('click', () => { const t = setInterval(async () => { if (!$('#offg').disabled) { clearInterval(t); refresh(); } }, 1500); });
}
build();
} catch (e) { console.error(e); }

/* ===================== src/extras-ui.js ===================== */
try {
/* پروفایل ایستگاه (رابط؛ محتوا فقط از داده‌ی شهر) و اثر زیست‌محیطی تخمینی. هیچ مقداری ساخته نمی‌شود: نبودِ داده = «ثبت نشده». */
const $ = (s) => document.querySelector(s), nf = (n) => n.toLocaleString('fa-IR');
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FAC = [['elevator', 'آسانسور'], ['escalator', 'پله‌برقی'], ['toilet', 'سرویس بهداشتی'], ['bicycle_parking', 'پارکینگ دوچرخه'], ['parking', 'پارکینگ خودرو']];
const val = (v) => v === true ? 'دارد (طبق منبع)' : v === false ? 'ندارد (ادعای تأییدنشده‌ی منبع)' : 'نامعلوم';
const https = (u) => typeof u === 'string' && /^https:\/\//.test(u);

/* سه سطح وضعیت امکانات: ثبت‌شده در مشخصات (آبی) · گزارش مخزن عمومی (زرد) · تأییدشده‌ی زنده (سبز، وقتی پنل ادمین وصل شود) */
const FAC_ST = { static_documented: ['ثبت‌شده در مشخصات ایستگاه', '#4aa3ff'], reported_unverified: ['گزارش مخزن عمومی', '#e0b341'], community_reported: ['گزارش مخزن عمومی', '#e0b341'], live_verified: ['تأییدشده‌ی زنده', '#3dbb7a'] };
function facChip(meta) {
  const s = FAC_ST[meta && meta.status] || FAC_ST.reported_unverified;
  return `<span style="display:inline-block;padding:1px 8px;border-radius:999px;font-size:.8em;color:${s[1]};background:${s[1]}22;border:1px solid ${s[1]}66">${s[0]}</span>`;
}
function profile(i) {
  const st = window.AztaApp.st()[i], extra = (window.CITYD.data.metro.stations[i]) || {};
  const f = extra.facilities || null, en = extra.entrances || null, ph = extra.photos || null;
  const meta = extra.facilitiesMeta || null, wc = window.AztaCity.wheelchairStatus(extra);
  let h = `<h2>${esc(st[0])}</h2><p>خط‌ها: ${st[3].map((l) => nf(l)).join('، ')}</p><div class="ds">امکانات ${facChip(meta)}</div>${meta && meta.status === 'static_documented' ? '<p><small>وضعیت خرابی لحظه‌ای در نسخه‌ی سازمانی از پنل ادمین متصل می‌شود.</small></p>' : ''}<ul>`;
  FAC.forEach(([k, t]) => { h += `<li>${t}: <b>${f ? val(f[k]) : 'نامعلوم'}</b></li>`; });
  h += `<li>دسترسی ویلچر: <b>${wc === 'verified_yes' ? 'تأییدشده' : 'نامعلوم'}</b>${wc === 'verified_yes' ? '' : ' <small>(آسانسور به‌تنهایی دسترسی کامل ویلچر را ثابت نمی‌کند)</small>'}</li>`;
  if (meta && meta.upstream_disabled === true) h += '<li>وضعیت ایستگاه در منبع: <b>غیرفعال گزارش شده</b> <small>(این وضعیت مربوط به دسترسی معلولان نیست)</small></li>';
  const WCL = { yes: 'بله', no: 'خیر', limited: 'محدود' };
  h += '</ul><div class="ds">ورودی و خروجی (OSM، انتساب به ایستگاه تأییدنشده)</div>' + (Array.isArray(en) && en.length ? '<ul>' + en.slice(0, 20).map((e) => `<li>${esc(e.n || 'ورودی')}${e.wheelchair && WCL[e.wheelchair] ? ` — ویلچر طبق OSM: ${WCL[e.wheelchair]} (تأییدنشده)` : ''}${typeof e.distance_m === 'number' ? ` — حدود ${nf(Math.round(e.distance_m))} متر تا ایستگاه` : ''}</li>`).join('') + '</ul><p style="font-size:12px;color:var(--mu)">جهت ورود یا خروج معلوم نیست و پوشش کامل شبکه تأیید نشده است.</p>' : '<p>ثبت نشده</p>');
  if (Array.isArray(ph) && ph.length) h += '<div class="ds">عکس‌ها</div>' + ph.slice(0, 4).filter((u) => /^https:\/\/|^data\/|^img\//.test(u)).map((u) => `<img src="${esc(u)}" alt="عکس ایستگاه ${esc(st[0])}" loading="lazy" style="max-width:100%;border-radius:10px;margin:4px 0">`).join('');
  const src = meta ? `منبع: ${https(meta.source_url) ? `<a href="${esc(meta.source_url)}" target="_blank" rel="noopener">${esc(meta.source || 'منبع')}</a>` : esc(meta.source || '')}${meta.license ? ' · مجوز ' + esc(meta.license) : ''}${meta.retrieved_on ? ' · دریافت ' + esc(meta.retrieved_on) : ''}. ` : '';
  h += `<p style="color:var(--mu);font-size:12px">${src}هیچ‌کدام از این مقدارها زنده نیست و تأیید میدانی نشده است. «نامعلوم» یعنی اطلاعاتی نداریم.</p>`;
  let m = $('#stp'); if (!m) { m = document.createElement('div'); m.id = 'stp'; m.className = 'md'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.innerHTML = '<div class="g"><div id="stpb"></div><button class="btn s" id="stpx" type="button">بستن</button></div>'; document.body.append(m); $('#stpx').onclick = () => { m.style.display = 'none'; }; }
  $('#stpb').innerHTML = h; m.style.display = 'flex';
}
/* ضرایب انتشار عمومی (kg CO2e به‌ازای مسافر-کیلومتر)؛ تخمینی و قابل‌تغییر در docs/ */
const EF = { car: 0.17, metro: 0.035, bus: 0.08 };
function decorate() {
  const sc = $('#sc'); if (!sc) return;
  const sel = window.AztaApp.sel(), hd = $('#hd');
  if (sel != null && !$('#stbtn') && hd && /\S/.test(hd.textContent)) { const b = document.createElement('button'); b.id = 'stbtn'; b.type = 'button'; b.className = 'btn s'; b.textContent = 'پروفایل ایستگاه'; b.onclick = () => profile(sel); sc.prepend(b); }
  if (sel == null && $('#stbtn')) $('#stbtn').remove();
  const [alts, i] = window.AztaApp.alt(), r = alts && alts[i];
  const old = $('#eco');
  if (!r || !r.distanceM || r.mode === 'walk' || r.mode === 'bike' || r.mode === 'car') { old && old.remove(); return; }
  const km = r.distanceM / 1000, own = r.legs.reduce((a, l) => a + (l.m / 1000) * (l.type === 'metro' ? EF.metro : (l.type === 'brt' || l.type === 'bus') ? EF.bus : 0), 0), saved = Math.max(0, km * EF.car - own);   // هر پا با ضریب وسیله‌ی خودش؛ پیاده/دوچرخه صفر
  const txt = `اثر زیست‌محیطی (تخمینی): نسبت به خودروی شخصی حدود ${nf(Math.round(saved * 100) / 100)} کیلوگرم CO₂ کمتر برای ${nf(Math.round(km * 10) / 10)} کیلومتر.`;
  if (old) { if (old.dataset.src !== txt) { old.dataset.src = txt; old.textContent = txt; } } else if (!sc.querySelector('#eco')) { const d = document.createElement('div'); d.id = 'eco'; d.dataset.src = txt; d.style.cssText = 'font-size:12px;color:var(--mu);margin:8px 0'; d.textContent = txt; sc.append(d); }
}
new MutationObserver(() => { try { decorate(); } catch (e) {} }).observe($('#sheet'), { childList: true, subtree: true, attributes: true });
} catch (e) { console.error(e); }

/* ===================== src/geo-ui.js ===================== */
try {
/* جست‌وجوی آدرس (Photon) کنار جست‌وجوی ایستگاه. فقط وقتی services.geocoder در داده‌ی شهر باشد فعال است. */
const cfg = window.CITYD.services && window.CITYD.services.geocoder, geo = window.AztaGeocode.create(cfg);
const $ = (s) => document.querySelector(s);
if (geo) {
  let t = 0, seq = 0; const pill = $('#fb');
  const esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  pill.addEventListener('input', () => {
    clearTimeout(t); const q = pill.value, my = ++seq; if (q.trim().length < 3) return;
    t = setTimeout(async () => {
      const c = window.AztaApp.map.getCenter(), r = await geo(q, { lat: c.lat, lon: c.lng }, window.CITYD.offline && window.CITYD.offline.bbox);
      if (my !== seq || !r.length) return; const el = $('#sug'); el.querySelectorAll('.geo').forEach((e) => e.remove());
      r.forEach((p) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sg geo'; b.innerHTML = `<span>${esc(p.name)}</span><small>آدرس</small>`; b.onclick = () => { el.style.display = 'none'; window.AztaApp.pickPoint(p.lat, p.lon); window.AztaApp.map.easeTo({ center: [p.lon, p.lat], zoom: 15 }); }; el.append(b); });
      el.style.display = 'block';
    }, 350);
  });
}
} catch (e) { console.error(e); }

/* ===================== src/viz-ui.js ===================== */
try {
/* انیمیشن سفر و نقشه‌ی تراکم. تراکم فقط یک مدل آماری ساعتی است (CW در app.js)، نه داده‌ی زنده، و همیشه «تخمینی» برچسب می‌خورد. */
const A = window.AztaApp, map = A.map, $ = (s) => document.querySelector(s);
const reduce = () => document.documentElement.classList.contains('rm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const FC = (f) => ({ type: 'FeatureCollection', features: f });
const css = (n, d) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || d;

/* ---- نقشه‌ی تراکم ---- */
const DENS_L = ['dens', 'dens2', 'dens3'];
const HCOL = ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(0,0,0,0)', 0.12, 'rgba(94,140,160,0.28)', 0.3, 'rgba(140,154,107,0.55)', 0.55, 'rgba(217,164,65,0.72)', 0.8, 'rgba(196,98,42,0.82)', 1, 'rgba(167,64,43,0.9)'];
function ensureDensity() {
  const vis = densOn ? 'visible' : 'none', before = map.getLayer('mc') ? 'mc' : undefined;
  if (!map.getSource('dens')) map.addSource('dens', { type: 'geojson', data: FC([]) });
  /* ایستگاه‌ها و توقف‌گاه‌های اتوبوس: پوشش کل شهر */
  if (!map.getLayer('dens')) map.addLayer({ id: 'dens', type: 'heatmap', source: 'dens', layout: { visibility: vis }, paint: { 'heatmap-weight': ['get', 'w'], 'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 8, 14, 11, 28, 14, 52, 17, 96], 'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 8, 0.8, 15, 1.7], 'heatmap-opacity': 0.7, 'heatmap-color': HCOL } }, before);
  /* مکان‌ها و ساختمان‌های نقشه: روی تمام نقشه (از کاشی‌های برداری) */
  if (map.getSource('o')) {
    if (!map.getLayer('dens2')) map.addLayer({ id: 'dens2', type: 'heatmap', source: 'o', 'source-layer': 'poi', minzoom: 11, layout: { visibility: vis }, paint: { 'heatmap-weight': 0.55, 'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 11, 16, 14, 30, 17, 60], 'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 11, 0.7, 16, 1.5], 'heatmap-opacity': 0.55, 'heatmap-color': HCOL } }, before);
    if (!map.getLayer('dens3')) map.addLayer({ id: 'dens3', type: 'heatmap', source: 'o', 'source-layer': 'housenumber', minzoom: 13, layout: { visibility: vis }, paint: { 'heatmap-weight': 0.35, 'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 13, 14, 16, 34, 18, 60], 'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 13, 0.8, 17, 1.6], 'heatmap-opacity': 0.5, 'heatmap-color': HCOL } }, before);
  }
}
let densOn = false, densT = 0;
let busPts = null;
async function loadBusPts() {
  if (busPts) return busPts; busPts = [];
  try {
    const u = window.CITYD && CITYD.data && CITYD.data.files && CITYD.data.files.bus; if (!u) return busPts;
    const r = await fetch(u, { credentials: 'same-origin' }); if (!r.ok) return busPts; const d = await r.json(), cnt = {};
    (d.routes || []).forEach((rt) => (rt.stops || []).forEach((id) => { cnt[id] = (cnt[id] || 0) + 1; }));
    busPts = (d.stops || []).filter((s) => isFinite(s[2]) && isFinite(s[3])).map((s) => ({ id: s[0], la: s[2], lo: s[3], k: Math.min(1, 0.2 + 0.07 * (cnt[s[0]] || 1)) }));
  } catch {}
  return busPts;
}
async function refreshDensity() {
  if (!densOn || !map.getSource('dens')) return; const h = new Date().getHours(), fri = new Date().getDay() === 5, f = A.crowd(h, fri) / 100;
  const st = A.st().map((s) => ({ type: 'Feature', properties: { w: Math.min(1, f * (1 + (s[3].length - 1) * 0.35)) }, geometry: { type: 'Point', coordinates: [s[2], s[1]] } }));
  const bp = (await loadBusPts()).map((p) => ({ type: 'Feature', properties: { w: Math.min(1, p.k * (0.35 + 0.65 * f)) }, geometry: { type: 'Point', coordinates: [p.lo, p.la] } }));
  if (densOn && map.getSource('dens')) map.getSource('dens').setData(FC(st.concat(bp)));
  const k = 0.55 + f * 0.9; ['dens2', 'dens3'].forEach((id, i) => { if (map.getLayer(id)) map.setPaintProperty(id, 'heatmap-opacity', Math.min(0.8, (i ? 0.4 : 0.45) * k + 0.1)); });
}
function setDensity(v) {
  densOn = v; ensureDensity(); DENS_L.forEach((id) => map.getLayer(id) && map.setLayoutProperty(id, 'visibility', v ? 'visible' : 'none')); refreshDensity(); clearInterval(densT); if (v) densT = setInterval(refreshDensity, 60000);
  let b = $('#densb'); if (v && !b) { b = document.createElement('div'); b.id = 'densb'; b.setAttribute('role', 'status'); b.textContent = 'تراکم تخمینی: ایستگاه‌ها، توقف‌گاه‌ها، مکان‌ها و ساختمان‌های کل نقشه × الگوی ساعتی (نه داده‌ی زنده)'; b.style.cssText = 'position:fixed;bottom:calc(var(--sb,0px) + 96px);left:50%;transform:translateX(-50%);background:var(--p);color:var(--tx);border:1px solid var(--bd);padding:6px 12px;border-radius:12px;font-size:12px;z-index:30'; document.body.append(b); } if (!v && b) b.remove();
  const t = $('#densbtn'); if (t) { t.setAttribute('aria-pressed', String(v)); t.classList.toggle('on', v); }
}
map.on('styledata', () => { try { if (!map.getLayer('dens') && map.isStyleLoaded()) { ensureDensity(); refreshDensity(); } } catch {} });

/* ---- انیمیشن سفر ---- */
let raf = 0;
function path(r) { const out = []; r.legs.forEach((l) => (l.coords || []).forEach((c) => { const p = out[out.length - 1]; if (!p || p[0] !== c[0] || p[1] !== c[1]) out.push(c); })); return out; }
function stop() { cancelAnimationFrame(raf); if (map.getSource('anim')) map.getSource('anim').setData(FC([])); }
function play() {
  const [alts, i] = A.alt(), r = alts[i]; if (!r) return; const pts = path(r); if (pts.length < 2) return; stop();
  if (!map.getSource('anim')) { map.addSource('anim', { type: 'geojson', data: FC([]) }); map.addLayer({ id: 'anim', type: 'circle', source: 'anim', paint: { 'circle-radius': 8, 'circle-color': '#fff', 'circle-stroke-width': 3, 'circle-stroke-color': css('--ac', '#B09A6E') } }); }
  const seg = [0]; for (let k = 1; k < pts.length; k++) seg.push(seg[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], (pts[k][1] - pts[k - 1][1])));
  const tot = seg[seg.length - 1], dur = 9000, b = pts.reduce((bb, c) => bb.extend(c), new maplibregl.LngLatBounds(pts[0], pts[0]));
  map.fitBounds(b, { padding: 60, duration: reduce() ? 0 : 600 });
  if (reduce()) { A.toast(`مسیر: حدود ${Math.round(r.totalMin)} دقیقه (برآوردی)`); return; }   /* کاهش حرکت: بدون انیمیشن */
  const t0 = performance.now();
  const tick = (t) => { const f = Math.min(1, (t - t0) / dur), d = f * tot; let k = 1; while (k < seg.length - 1 && seg[k] < d) k++;
    const u = (d - seg[k - 1]) / ((seg[k] - seg[k - 1]) || 1), p = [pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * u, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * u];
    map.getSource('anim').setData(FC([{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: p } }])); if (f < 1) raf = requestAnimationFrame(tick); else setTimeout(stop, 1200); };
  raf = requestAnimationFrame(tick);
}
function decorate() {
  const sc = $('#sc'); if (!sc) return; const [alts, i] = A.alt(), r = alts && alts[i];
  if (r && r.legs.length && !$('#animbtn')) { const b = document.createElement('button'); b.id = 'animbtn'; b.type = 'button'; b.className = 'btn s'; b.textContent = 'پخش انیمیشن سفر'; b.onclick = play; sc.append(b); }
  if (!r) { $('#animbtn') && $('#animbtn').remove(); stop(); }
}
new MutationObserver(() => { try { decorate(); } catch {} }).observe($('#sheet'), { childList: true, subtree: true });
/* کنترل تراکم در کشوی ابزارها */
const dr = $('#drawer'); if (dr) { const t = document.createElement('button'); t.id = 'densbtn'; t.type = 'button'; t.className = 'btn s'; t.textContent = 'نقشه‌ی تراکم (تخمینی)'; t.setAttribute('aria-pressed', 'false'); t.onclick = () => setDensity(!densOn); dr.append(t); }
if (map.loaded()) ensureDensity(); else map.once('load', ensureDensity);
} catch (e) { console.error(e); }
