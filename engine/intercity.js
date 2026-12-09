/* AztA Intercity — پایه‌ی سفر بین‌شهری (قطار، اتوبوس، ماشین شخصی، هواپیما). بدون وابستگی.
 * مهم: همه‌ی زمان‌ها و مسافت‌های این ماژول «تخمین سرانگشتی» از روی فاصله‌ی هوایی‌اند، نه زمان‌بندی یا قیمت واقعی.
 * برای پیشنهاد سفر و خرید بلیت واقعی، یک «ارائه‌دهنده» (Provider) ثبت کنید (registerProvider)؛ راهنما: docs/INTERCITY.md
 * مختصات شهرها و فرودگاه‌ها تقریبی‌اند (برای نمایش روی نقشه، نه ناوبری). */
(function (root) {
  'use strict';
  var R = 6371, D2R = Math.PI / 180;
  /* hasLocalMap: آیا نقشه‌ی مسیریابی درون‌شهری (مترو/BRT/اتوبوس) برای این شهر داریم؟ فعلاً فقط تهران. */
  var CITIES = [
    { id: 'tehran', fa: 'تهران', en: 'Tehran', lat: 35.6892, lng: 51.3890, hasLocalMap: true },
    { id: 'karaj', fa: 'کرج', en: 'Karaj', lat: 35.8400, lng: 50.9391 },
    { id: 'mashhad', fa: 'مشهد', en: 'Mashhad', lat: 36.2605, lng: 59.6168 },
    { id: 'isfahan', fa: 'اصفهان', en: 'Isfahan', lat: 32.6546, lng: 51.6680 },
    { id: 'shiraz', fa: 'شیراز', en: 'Shiraz', lat: 29.5918, lng: 52.5837 },
    { id: 'tabriz', fa: 'تبریز', en: 'Tabriz', lat: 38.0962, lng: 46.2738 },
    { id: 'ahvaz', fa: 'اهواز', en: 'Ahvaz', lat: 31.3183, lng: 48.6706 },
    { id: 'qom', fa: 'قم', en: 'Qom', lat: 34.6399, lng: 50.8759 },
    { id: 'kermanshah', fa: 'کرمانشاه', en: 'Kermanshah', lat: 34.3277, lng: 47.0778 },
    { id: 'urmia', fa: 'ارومیه', en: 'Urmia', lat: 37.5527, lng: 45.0761 },
    { id: 'rasht', fa: 'رشت', en: 'Rasht', lat: 37.2808, lng: 49.5832 },
    { id: 'kerman', fa: 'کرمان', en: 'Kerman', lat: 30.2839, lng: 57.0834 },
    { id: 'yazd', fa: 'یزد', en: 'Yazd', lat: 31.8974, lng: 54.3569 },
    { id: 'bandarabbas', fa: 'بندرعباس', en: 'Bandar Abbas', lat: 27.1832, lng: 56.2666 },
    { id: 'zahedan', fa: 'زاهدان', en: 'Zahedan', lat: 29.4963, lng: 60.8629 },
    { id: 'hamadan', fa: 'همدان', en: 'Hamadan', lat: 34.7992, lng: 48.5146 },
    { id: 'sari', fa: 'ساری', en: 'Sari', lat: 36.5633, lng: 53.0601 },
    { id: 'gorgan', fa: 'گرگان', en: 'Gorgan', lat: 36.8427, lng: 54.4439 },
    { id: 'ardabil', fa: 'اردبیل', en: 'Ardabil', lat: 38.2498, lng: 48.2933 }
  ];
  /* فرودگاه‌ها (نمونه؛ برای افزودن فرودگاه جدید همین آرایه را گسترش دهید) */
  var AIRPORTS = [
    { iata: 'IKA', fa: 'فرودگاه امام خمینی', city: 'tehran', lat: 35.4161, lng: 51.1522 },
    { iata: 'THR', fa: 'فرودگاه مهرآباد', city: 'tehran', lat: 35.6892, lng: 51.3134 },
    { iata: 'MHD', fa: 'فرودگاه مشهد', city: 'mashhad', lat: 36.2352, lng: 59.6410 },
    { iata: 'IFN', fa: 'فرودگاه اصفهان', city: 'isfahan', lat: 32.7508, lng: 51.8613 },
    { iata: 'SYZ', fa: 'فرودگاه شیراز', city: 'shiraz', lat: 29.5392, lng: 52.5898 },
    { iata: 'TBZ', fa: 'فرودگاه تبریز', city: 'tabriz', lat: 38.1339, lng: 46.2350 }
  ];
  /* فرض‌های تخمین: ضریب جاده/ریل نسبت به فاصله‌ی هوایی، سرعت متوسط (km/h) و زمان ثابت (دقیقه) */
  var MODES = {
    car: { fa: 'ماشین شخصی', detour: 1.3, kmh: 75, fixedMin: 0 },
    bus: { fa: 'اتوبوس', detour: 1.3, kmh: 65, fixedMin: 30 },
    train: { fa: 'قطار', detour: 1.25, kmh: 80, fixedMin: 45 },
    plane: { fa: 'هواپیما', detour: 1.0, kmh: 700, fixedMin: 150 }
  };
  function cityById(id) { for (var i = 0; i < CITIES.length; i++) if (CITIES[i].id === id) return CITIES[i]; return null; }
  function airportsOf(id) { return AIRPORTS.filter(function (a) { return a.city === id; }); }
  function distanceKm(a, b) {
    var p = (b.lat - a.lat) * D2R, l = (b.lng - a.lng) * D2R, x = Math.sin(p / 2) * Math.sin(p / 2) + Math.cos(a.lat * D2R) * Math.cos(b.lat * D2R) * Math.sin(l / 2) * Math.sin(l / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(x)));
  }
  /* تخمین برای هر وسیله؛ هواپیما فقط وقتی هر دو شهر فرودگاه ثبت‌شده داشته باشند. */
  function estimate(fromId, toId) {
    var a = cityById(fromId), b = cityById(toId); if (!a || !b || a.id === b.id) return [];
    var gc = distanceKm(a, b), out = [];
    ['car', 'bus', 'train', 'plane'].forEach(function (m) {
      if (m === 'plane' && (!airportsOf(a.id).length || !airportsOf(b.id).length)) return;
      var M = MODES[m], km = gc * M.detour, min = Math.round(km / M.kmh * 60 + M.fixedMin);
      out.push({ mode: m, label: M.fa, distanceKm: Math.round(km), durationMin: min, estimated: true, bookable: false });
    });
    return out;
  }
  /* ---- ارائه‌دهنده‌ها (برای پیشنهاد سفر و خرید بلیت در آینده) ----
   * provider = { id, modes: ['train'|'bus'|'plane'|'car'], search(query) -> Promise<Offer[]> }
   * query = { from, to, date: 'YYYY-MM-DD', modes?: [...] }
   * Offer = { provider, mode, depart: ISO, arrive: ISO, price?: number, currency?: 'IRR', seatsLeft?: number, bookingUrl?: https-url, title?: string } */
  var providers = [];
  function registerProvider(p) {
    if (!p || typeof p.id !== 'string' || typeof p.search !== 'function') throw new Error('provider نامعتبر');
    providers = providers.filter(function (x) { return x.id !== p.id; }); providers.push(p); return providers.length;
  }
  function isHttps(u) { return typeof u === 'string' && /^https:\/\//.test(u); }
  function cleanOffer(o, pid) {
    if (!o || typeof o !== 'object' || !MODES[o.mode]) return null;
    return { provider: pid, mode: o.mode, depart: String(o.depart || ''), arrive: String(o.arrive || ''), price: isFinite(o.price) ? +o.price : null, currency: typeof o.currency === 'string' ? o.currency.slice(0, 4) : null,
      seatsLeft: isFinite(o.seatsLeft) ? +o.seatsLeft : null, bookingUrl: isHttps(o.bookingUrl) ? o.bookingUrl : null, title: typeof o.title === 'string' ? o.title.slice(0, 80) : '' };
  }
  /* نتیجه: تخمین‌ها همیشه هستند؛ پیشنهادهای واقعی فقط از ارائه‌دهنده‌ها می‌آیند و اگر ارائه‌دهنده‌ای شکست بخورد نادیده گرفته می‌شود. */
  function search(q) {
    var est = estimate(q.from, q.to), want = q.modes && q.modes.length ? q.modes : null;
    var ps = providers.filter(function (p) { return !want || (p.modes || []).some(function (m) { return want.indexOf(m) >= 0; }); });
    return Promise.all(ps.map(function (p) { return Promise.resolve().then(function () { return p.search(q); }).then(function (r) { return (Array.isArray(r) ? r : []).map(function (o) { return cleanOffer(o, p.id); }).filter(Boolean); }, function () { return []; }); }))
      .then(function (lists) { return { estimates: want ? est.filter(function (e) { return want.indexOf(e.mode) >= 0; }) : est, offers: [].concat.apply([], lists) }; });
  }
  /* قوس ساده‌ی بین دو شهر برای رسم روی نقشه (نقاط روی دایره‌ی عظیمه) */
  function arc(fromId, toId, n) {
    var a = cityById(fromId), b = cityById(toId); if (!a || !b) return [];
    n = n || 48; var la1 = a.lat * D2R, lo1 = a.lng * D2R, la2 = b.lat * D2R, lo2 = b.lng * D2R, d = distanceKm(a, b) / R, out = [];
    if (d < 1e-9) return [[a.lng, a.lat]];
    for (var i = 0; i <= n; i++) {
      var f = i / n, A = Math.sin((1 - f) * d) / Math.sin(d), B = Math.sin(f * d) / Math.sin(d),
        x = A * Math.cos(la1) * Math.cos(lo1) + B * Math.cos(la2) * Math.cos(lo2), y = A * Math.cos(la1) * Math.sin(lo1) + B * Math.cos(la2) * Math.sin(lo2), z = A * Math.sin(la1) + B * Math.sin(la2);
      out.push([Math.atan2(y, x) / D2R, Math.atan2(z, Math.sqrt(x * x + y * y)) / D2R]);
    }
    return out;
  }
  var api = { CITIES: CITIES, AIRPORTS: AIRPORTS, MODES: MODES, cityById: cityById, airportsOf: airportsOf, distanceKm: distanceKm, estimate: estimate, registerProvider: registerProvider, search: search, arc: arc, _reset: function () { providers = []; } };
  if (typeof window !== 'undefined') window.AztaIntercity = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : this);
