/* سفر بین‌شهری (نسخه‌ی پایه): انتخاب شهر مبدأ/مقصد، تخمین سرانگشتی، رسم قوس روی نقشه و پرواز به شهر.
 * هیچ قیمت یا زمان‌بندی ساختگی نشان داده نمی‌شود؛ پیشنهاد واقعی فقط از ارائه‌دهنده‌های ثبت‌شده می‌آید (docs/GUIDE.md). */
import '../engine/intercity.js';
const I = window.AztaIntercity, $ = (s) => document.querySelector(s), A = () => window.AztaApp;
const nf = (n) => n.toLocaleString('fa-IR');
const el = (t, p = {}, kids = []) => { const e = document.createElement(t); Object.keys(p).forEach((k) => (k in e ? (e[k] = p[k]) : e.setAttribute(k, p[k]))); kids.forEach((k) => e.append(k)); return e; };
const FC = (f) => ({ type: 'FeatureCollection', features: f });
const ICON = { car: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 16V11l1.6-4.2A2 2 0 0 1 8.5 5.5h7a2 2 0 0 1 1.9 1.3L19 11v5"/><path d="M3.5 16h17v2.5h-17z"/><circle cx="7.5" cy="13.5" r=".6"/><circle cx="16.5" cy="13.5" r=".6"/></svg>', bus: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="4" width="15" height="13" rx="2.5"/><path d="M4.5 11h15M7 20v-3M17 20v-3"/><circle cx="8" cy="14" r=".6"/><circle cx="16" cy="14" r=".6"/></svg>', train: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3.5" width="14" height="14" rx="3"/><path d="M5 11h14M8 21l2-3.5M16 21l-2-3.5"/><circle cx="9" cy="14.5" r=".6"/><circle cx="15" cy="14.5" r=".6"/></svg>', plane: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.5 13.5 3 11l1-1.8 7.5 1.4L16 5.5a1.6 1.6 0 0 1 2.4 2.1l-3.2 5.2.6 7-1.8.9-2.6-5.6z" transform="rotate(10 12 12)"/></svg>' };
for (const k of ['car', 'bus', 'train', 'plane']) if (ICON[k]) ICON[k] = `<svg viewBox="0 0 24 24" width="18" height="18">${window.AztaSolid[k]}</svg>`;
  const ib = (mode, text) => { const b = el('b'); const s = el('span', { className: 'mi' }); s.innerHTML = ICON[mode]; b.append(s, document.createTextNode(' ' + text)); return b; };
const dur = (m) => (m >= 60 ? nf(Math.floor(m / 60)) + ' ساعت' + (m % 60 ? ' و ' + nf(m % 60) + ' دقیقه' : '') : nf(m) + ' دقیقه');
let from = 'tehran', to = 'mashhad';

function drawArc(a, b) {
  const map = A().map; if (!map) return;
  if (!map.getSource('icx')) {
    map.addSource('icx', { type: 'geojson', data: FC([]) });
    map.addLayer({ id: 'icx', type: 'line', source: 'icx', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#FC4C02', 'line-width': 3, 'line-dasharray': [2, 1.5] } });
    map.addLayer({ id: 'icp', type: 'circle', source: 'icx', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': 6, 'circle-color': '#fff', 'circle-stroke-color': '#FC4C02', 'circle-stroke-width': 3 } });
  }
  const A0 = I.cityById(a), B0 = I.cityById(b), line = a && b ? I.arc(a, b) : [];
  map.getSource('icx').setData(FC(line.length ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: line } }, { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [A0.lng, A0.lat] } }, { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [B0.lng, B0.lat] } }] : []));
}
function fly(a, b) {
  const map = A().map, A0 = I.cityById(a), B0 = I.cityById(b); if (!map || !A0) return;
  if (!b) { map.flyTo({ center: [A0.lng, A0.lat], zoom: 11.2, pitch: 0, bearing: 0, duration: 3500, curve: 1.6 }); return; }
  const bb = new window.maplibregl.LngLatBounds([A0.lng, A0.lat], [A0.lng, A0.lat]).extend([B0.lng, B0.lat]);
  map.fitBounds(bb, { padding: { top: 120, bottom: 160, left: 50, right: 50 }, maxZoom: 7, duration: 2800, pitch: 0, bearing: 0 });
}
async function render() {
  const box = $('#sp-trip'); if (!box) return; box.replaceChildren();
  const sel = (id, val, onch) => { const s = el('select', { id, 'aria-label': id === 'icf' ? 'شهر مبدأ' : 'شهر مقصد', onchange: (e) => { onch(e.target.value); render(); } }); I.CITIES.forEach((c) => s.append(el('option', { value: c.id, textContent: c.fa + (c.hasLocalMap ? ' (نقشه‌ی درون‌شهری)' : ''), selected: c.id === val }))); return s; };
  box.append(el('div', { className: 'ds', textContent: 'مبدأ' }), sel('icf', from, (v) => { from = v; }), el('div', { className: 'ds', textContent: 'مقصد' }), sel('ict', to, (v) => { to = v; }));
  box.append(el('div', { className: 'dg', style: 'margin-top:10px' }, [
    el('button', { type: 'button', textContent: 'نمایش مسیر روی نقشه', onclick: () => { drawArc(from, to); fly(from, to); window.AztaSettings && AztaSettings.close(); } }),
    el('button', { type: 'button', textContent: 'رفتن به شهر مقصد', onclick: () => { fly(to, null); window.AztaSettings && AztaSettings.close(); } }),
    el('button', { type: 'button', textContent: 'پاک‌کردن خط', onclick: () => drawArc(null, null) })]));
  const r = await I.search({ from, to, date: new Date().toISOString().slice(0, 10) });
  if (!r.estimates.length) { box.append(el('p', { className: 'hint', textContent: 'مبدأ و مقصد باید متفاوت باشند.' })); return; }
  box.append(el('div', { className: 'ds', textContent: 'تخمین سرانگشتی از روی فاصله‌ی هوایی' }));
  r.estimates.forEach((e) => box.append(el('div', { className: 'ice' }, [ib(e.mode, e.label), el('span', { textContent: 'حدود ' + nf(e.distanceKm) + ' کیلومتر · حدود ' + dur(e.durationMin) })])));
  r.offers.forEach((o) => box.append(el('div', { className: 'ice' }, [ib(o.mode, o.title || o.provider), el('span', { textContent: (o.price != null ? nf(o.price) + ' ' + (o.currency || '') + ' · ' : '') + o.depart + ' ← ' + o.arrive }), o.bookingUrl ? el('a', { href: o.bookingUrl, target: '_blank', rel: 'noopener', textContent: 'خرید بلیت' }) : el('span')])));
  box.append(el('p', { className: 'hint', textContent: r.offers.length ? '' : 'این اعداد تخمینی‌اند؛ هنوز هیچ منبع واقعی قیمت و بلیت متصل نیست. مسیریابی درون‌شهری فعلاً فقط برای تهران است.' }));
}
window.AztaTrip = { render };
render();
