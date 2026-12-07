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
