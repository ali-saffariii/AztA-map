/* لایهٔ امکانات، جاذبه‌ها، مسیرها و تورها (data/extras.json). داده تأییدنشده است. */
import maplibregl from 'maplibre-gl';
const $ = (s) => document.querySelector(s), nf = (n) => Number(n).toLocaleString('fa-IR');
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FC = (f) => ({ type: 'FeatureCollection', features: f });
const TYPE_FA = { toilet: 'سرویس بهداشتی', bicycle_parking: 'پارکینگ دوچرخه', drinking_water: 'آبخوری' };
const COL = { toilet: '#4FC3F7', bicycle_parking: '#81C784', drinking_water: '#7986CB' };
const LAY = [['am', 'امکانات شهری'], ['po', 'جاذبه‌ها'], ['tr', 'مسیرهای کوه و دوچرخه'], ['tw', 'تورهای پیاده']];
let D = null, on = { am: false, po: false, tr: false, tw: false }, p = null;
const map = () => window.AztaApp && window.AztaApp.map;
const pt = (a, c) => ({ type: 'Feature', properties: { c, n: a.name_fa || a.title_fa }, geometry: { type: 'Point', coordinates: [a.lng, a.lat] } });
const ln = (co, c, n) => ({ type: 'Feature', properties: { c, n }, geometry: { type: 'LineString', coordinates: co } });
function feats(k) {
  if (!D) return [];
  if (k === 'am') return D.amenities.map((a) => pt(a, COL[a.type] || '#fff'));
  if (k === 'po') return D.pois.map((a) => pt(a, '#FFB74D'));
  if (k === 'tr') return D.hiking_trails.map((t) => ln(t.waypoints.map((w) => [w.lng, w.lat]), '#E57373', t.name_fa)).concat(D.bike_corridors.map((b) => ln([b.start, b.end], '#81C784', b.name_fa)));
  return D.tours.map((t) => ln(t.stops.map((s) => [s.lng, s.lat]), '#BA68C8', t.title_fa));
}
function sync() {
  const m = map(); if (!m || !D || !m.isStyleLoaded()) return;
  LAY.forEach(([k]) => {
    const line = k === 'tr' || k === 'tw', id = 'x-' + k;
    if (!m.getSource(id)) {
      m.addSource(id, { type: 'geojson', data: FC([]) });
      if (line) m.addLayer({ id, type: 'line', source: id, layout: { 'line-cap': 'round' }, paint: { 'line-color': ['get', 'c'], 'line-width': 3, 'line-dasharray': [2, 1.5] } });
      else m.addLayer({ id, type: 'circle', source: id, paint: { 'circle-radius': 6, 'circle-color': ['get', 'c'], 'circle-stroke-color': '#0b1220', 'circle-stroke-width': 1.5 } });
      m.on('click', id, (e) => { const f = e.features[0]; new maplibregl.Popup({ closeButton: false }).setLngLat(e.lngLat).setText(f.properties.n).addTo(m); });
    }
    m.getSource(id).setData(FC(on[k] ? feats(k) : []));
  });
}
const fly = (lng, lat) => { const m = map(); if (m) m.flyTo({ center: [lng, lat], zoom: 14 }); };
function render() {
  if (!p || !D) return;
  p.innerHTML = '<div class="ds">لایه‌های گردشگری و امکانات <small>(داده تأییدنشده)</small></div><div class="chips" id="xl"></div><div class="ds">تورهای پیاده‌روی تهران</div><div id="xt"></div><div class="ds">قطب‌های بین‌شهری</div><div id="xh"></div>';
  const xl = p.querySelector('#xl');
  LAY.forEach(([k, t]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = on[k] ? 'on' : ''; b.onclick = () => { on[k] = !on[k]; b.className = on[k] ? 'on' : ''; sync(); if (on[k] && k === 'am') fly(51.389, 35.7); }; xl.append(b); });
  p.querySelector('#xt').innerHTML = D.tours.filter((t) => t.city === 'tehran').map((t) => `<button type="button" class="wide" data-f="${t.stops[0].lng},${t.stops[0].lat}">${esc(t.title_fa)} <small>${nf(t.duration_min)} دقیقه · ${nf(t.distance_km)} کیلومتر</small></button>`).join('');
  p.querySelector('#xh').innerHTML = D.intercity.hubs.map((h) => `<button type="button" class="wide" data-f="${h.rail_station.lng},${h.rail_station.lat}">${esc(h.name_fa)} <small>${esc(h.iata)}</small></button>`).join('');
  p.querySelectorAll('[data-f]').forEach((b) => { b.onclick = () => { const [x, y] = b.dataset.f.split(',').map(Number); on.tw = true; sync(); fly(x, y); }; });
}
function mount() { const h = $('#sp-places'); if (!h) return; if (!p) { p = document.createElement('div'); p.id = 'xp'; } if (!p.isConnected) { h.append(p); render(); } }
(async () => {
  try { const r = await fetch('data/extras.json'); if (!r.ok) throw 0; D = await r.json(); window.AztaExtras = D; } catch { return; }
  mount(); const st = $('#stabs'); if (st) st.addEventListener('click', () => setTimeout(mount, 0));
  const m0 = () => { const m = map(); if (m) { m.on('styledata', sync); sync(); } else setTimeout(m0, 500); }; m0();
})();
