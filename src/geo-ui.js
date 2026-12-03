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
