/* انیمیشن سفر و نقشه‌ی تراکم. تراکم فقط یک مدل آماری ساعتی است (CW در app.js)، نه داده‌ی زنده، و همیشه «تخمینی» برچسب می‌خورد. */
const A = window.AztaApp, map = A.map, $ = (s) => document.querySelector(s);
const reduce = () => document.documentElement.classList.contains('rm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const FC = (f) => ({ type: 'FeatureCollection', features: f });
const css = (n, d) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || d;

/* ---- نقشه‌ی تراکم ---- */
function ensureDensity() {
  if (!map.getSource('dens')) map.addSource('dens', { type: 'geojson', data: FC([]) });
  if (!map.getLayer('dens')) map.addLayer({ id: 'dens', type: 'heatmap', source: 'dens', layout: { visibility: densOn ? 'visible' : 'none' }, paint: { 'heatmap-weight': ['get', 'w'], 'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 9, 18, 14, 60], 'heatmap-opacity': 0.6,
    'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(0,0,0,0)', 0.3, '#8C9A6B', 0.6, '#D9A441', 1, '#A7402B'] } });
}
let densOn = false, densT = 0;
function refreshDensity() {
  if (!densOn || !map.getSource('dens')) return; const h = new Date().getHours(), fri = new Date().getDay() === 5;
  map.getSource('dens').setData(FC(A.st().map((s) => ({ type: 'Feature', properties: { w: Math.min(1, A.crowd(h, fri) / 100 * (1 + (s[3].length - 1) * 0.35)) }, geometry: { type: 'Point', coordinates: [s[2], s[1]] } }))));
}
function setDensity(v) {
  densOn = v; ensureDensity(); map.setLayoutProperty('dens', 'visibility', v ? 'visible' : 'none'); refreshDensity(); clearInterval(densT); if (v) densT = setInterval(refreshDensity, 60000);
  let b = $('#densb'); if (v && !b) { b = document.createElement('div'); b.id = 'densb'; b.setAttribute('role', 'status'); b.textContent = 'تراکم تخمینی (مدل آماری ساعتی، نه داده‌ی زنده)'; b.style.cssText = 'position:fixed;bottom:calc(var(--sb,0px) + 96px);left:50%;transform:translateX(-50%);background:var(--p);color:var(--tx);border:1px solid var(--bd);padding:6px 12px;border-radius:12px;font-size:12px;z-index:30'; document.body.append(b); } if (!v && b) b.remove();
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
