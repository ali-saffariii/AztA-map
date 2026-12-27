/* نوار دسته‌بندی مکان‌ها (داده‌ی زنده‌ی OpenStreetMap) و محدوده‌ی طرح ترافیک در حالت ماشین */
import '../engine/poi.js';
const { G, find, load } = window.AztaPOI;
const TOP = ['رستوران', 'کافه', 'سوپرمارکت', 'داروخانه', 'پمپ بنزین', 'پارکینگ', 'سرویس بهداشتی'];
/* محدوده‌ها تقریبی‌اند؛ [lon, lat] */
const CENTER = [[51.3915, 35.7215], [51.409, 35.723], [51.44, 35.725], [51.442, 35.712], [51.448, 35.709], [51.447, 35.702], [51.45, 35.673], [51.448, 35.669], [51.39, 35.669], [51.3905, 35.7005], [51.3915, 35.7215]];
const AIR = [[51.335, 35.753], [51.475, 35.748], [51.479, 35.645], [51.39, 35.638], [51.333, 35.69], [51.335, 35.753]];

function zoneState(d = new Date()) {
  const day = d.getDay(), t = d.getHours() + d.getMinutes() / 60;
  const [m, dd] = new Intl.DateTimeFormat('en-US-u-ca-persian', { month: 'numeric', day: 'numeric' }).format(d).split('/').map(Number);
  const holiday = day === 5 || (m === 1 && [1, 2, 3, 4, 12, 13].includes(dd)) || (m === 3 && [14, 15].includes(dd)) || (m === 11 && dd === 22) || (m === 12 && dd === 29);
  const week = !holiday && day !== 4 && t >= 6.5 && t < 18;
  return { center: week, air: week || (!holiday && day === 4 && t >= 6.5 && t < 13) };
}

function start(app) {
  const map = app.map, top = document.querySelector('#top');
  const css = document.createElement('style');
  css.textContent = '#pbar{display:flex;gap:6px;overflow-x:auto;padding:6px 2px 2px;scrollbar-width:none}#pbar button,#pmore button{flex:none;border:0;border-radius:99px;padding:7px 12px;font:inherit;font-size:12px;background:var(--s2);color:var(--tx)}#pbar button.on,#pmore button.on{background:var(--ac);color:var(--ac2)}#pmore{max-height:46vh;overflow:auto;padding:4px}#pmore b{display:block;font-size:12px;margin:8px 2px 4px;color:var(--mu)}#pmore div{display:flex;flex-wrap:wrap;gap:6px}#ptraffic{position:fixed;z-index:30;inset-inline:12px;margin-inline:auto;width:fit-content;max-width:calc(100% - 24px);padding:7px 14px;border-radius:99px;background:var(--ac);color:var(--ac2);font-size:12px}#ptraffic[hidden]{display:none}#pmsg{font-size:12px;color:var(--mu);padding:2px 6px}.pdot{width:14px;height:14px;border-radius:50%;background:var(--pinD)}.ppop .maplibregl-popup-content{background:var(--p);color:var(--tx);border-radius:14px;font:13px inherit}.ppop .maplibregl-popup-tip{display:none}.ppop button{display:block;margin-top:8px;border:0;border-radius:99px;padding:6px 14px;font:inherit;background:var(--ac);color:var(--ac2)}';
  document.head.append(css);
  const bar = document.createElement('div'), more = document.createElement('div'), msg = document.createElement('div');
  bar.id = 'pbar'; more.id = 'pmore'; msg.id = 'pmsg'; more.hidden = true; top.append(bar, more, msg);
  let marks = [], active = null, seq = 0;
  const btn = (name, parent) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.dataset.c = name; parent.append(b); };
  TOP.forEach((c) => btn(c, bar)); btn('سایر', bar);
  Object.entries(G).forEach(([g, cats]) => { const h = document.createElement('b'), box = document.createElement('div'); h.textContent = g; Object.keys(cats).forEach((c) => btn(c, box)); more.append(h, box); });
  const clear = () => { marks.forEach((m) => m.remove()); marks = []; };

  function draw(list) {
    list.forEach((p) => {
      const el = document.createElement('div'); el.className = 'pdot'; el.title = p.n; el.setAttribute('role', 'button'); el.setAttribute('aria-label', p.n);
      const box = document.createElement('div'), t = document.createElement('div'), go = document.createElement('button');
      box.dir = 'rtl'; t.textContent = p.n; go.textContent = 'مسیر';
      go.onclick = () => { const me = app.me && app.me(); if (me) app.goPt('o', me.la, me.lo); app.goPt('d', p.la, p.lo, p.n); };
      box.append(t, go);
      marks.push(new maplibregl.Marker({ element: el }).setLngLat([p.lo, p.la]).setPopup(new maplibregl.Popup({ className: 'ppop', closeButton: false, offset: 10 }).setDOMContent(box)).addTo(map));
    });
  }
  const reset = (name) => { seq++; clear(); more.hidden = true; active = name; top.querySelectorAll('[data-c]').forEach((b) => b.classList.toggle('on', b.dataset.c === name)); };
  /* نمایش نتیجه‌ای که دستیار پیدا کرده است */
  window.AztaPlaces = { display(name, list) { reset(name); msg.textContent = ''; draw(list); if (list.length) map.easeTo({ center: [list[0].lo, list[0].la], zoom: 15 }); } };

  async function show(name) {
    const next = active === name ? null : name; reset(next);
    if (!next) { msg.textContent = ''; return; }
    const my = seq; msg.textContent = 'در حال جست‌وجو…';
    const me = app.me && app.me(), c = map.getCenter(), at = me ? { lat: me.la, lon: me.lo } : { lat: c.lat, lon: c.lng };
    try {
      await load(window.AztaCity.cityUrl().replace(/\.json$/, '-pois.json'));
      const { list, saved } = await find(name, at);
      if (my !== seq) return;
      draw(list);
      msg.textContent = !list.length ? 'تا شعاع ۱۵ کیلومتر موردی ثبت نشده است.' : saved ? 'اینترنت یا سرور در دسترس نیست؛ نتیجه‌ی ذخیره‌شده‌ی قبلی.' : me ? '' : 'موقعیت شما معلوم نیست؛ نسبت به وسط نقشه.';
      if (msg.textContent) setTimeout(() => { if (my === seq) msg.textContent = ''; }, 5000);
      if (list.length) map.easeTo({ center: [list[0].lo, list[0].la], zoom: Math.max(map.getZoom(), 14) });
    } catch (e) { if (my === seq) { msg.textContent = 'دریافت نشد؛ دوباره بزنید.'; active = null; } }
  }
  top.addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (!b) return; b.blur(); if (b.dataset.c === 'سایر') more.hidden = !more.hidden; else show(b.dataset.c); });

  const note = document.createElement('div'); note.id = 'ptraffic'; note.dir = 'rtl'; document.body.append(note);
  const geo = (ring) => ({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring] } });
  function zones() {
    const car = app.mm() === 'car', z = zoneState();
    [['zair', AIR, '#D6AE79', z.air], ['zc', CENTER, '#A06A5B', z.center]].forEach(([id, ring, color, on]) => {
      try {
        if (!map.getSource(id)) { map.addSource(id, { type: 'geojson', data: geo(ring) }); map.addLayer({ id, type: 'fill', source: id, paint: { 'fill-color': color, 'fill-opacity': 0.3, 'fill-antialias': false } }, map.getLayer('mm') ? 'mm' : undefined); }
        map.setLayoutProperty(id, 'visibility', car && on ? 'visible' : 'none');
      } catch (e) { /* سبک هنوز آماده نیست */ }
    });
    const text = !car ? '' : z.center ? 'طرح ترافیک و آلودگی هوا فعال است (محدوده‌ها تقریبی)' : z.air ? 'فقط طرح آلودگی هوا فعال است (محدوده تقریبی)' : 'الان طرح ترافیک فعال نیست';
    if (note.textContent !== text) note.textContent = text;
    const sheet = document.querySelector('#sheet'), nv = document.querySelector('#nav'); note.hidden = !text || (nv && nv.style.display === 'block');
    if (sheet) { const y = Math.max(8, sheet.getBoundingClientRect().top - 40), c = document.querySelector('#drv'); note.style.top = `${y}px`; if (c && !c.hidden && c.getBoundingClientRect().bottom > y) note.hidden = true; }
  }
  setInterval(zones, 1500);
}
const wait = setInterval(() => { if (window.AztaApp && window.AztaApp.map && document.querySelector('#top')) { clearInterval(wait); start(window.AztaApp); } }, 300);
export { zoneState };
