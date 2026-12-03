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
