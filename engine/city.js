/* AztA City — بارگذاری و اعتبارسنجی داده‌ی شهر (data/<city>.json، schema 2)
 * افزودن شهر جدید = افزودن یک فایل JSON (+ ?city=<id> یا مقدار پیش‌فرض). هیچ داده‌ی شهری داخل کد نیست.
 * در مرورگر: window.AztaCity ، در Node: require().
 */
(function (root) {
  'use strict';
  var HEX = /^#[0-9A-Fa-f]{6}$/;
  function fail(m) { throw new Error('city data: ' + m); }
  function num(x, lo, hi) { return typeof x === 'number' && isFinite(x) && x >= lo && x <= hi; }
  function str(x) { return typeof x === 'string' ? x : fail('رشته انتظار می‌رفت'); }

  /* اعتبارسنجی ساختاری (هم‌معنی با data/city.schema.json، بدون وابستگی). نام‌ها فقط به‌صورت متن استفاده می‌شوند. */
  /* امکانات: فقط کلیدهای شناخته‌شده با boolean|null. status=verified فقط با verified=true و بالعکس؛ ادعای «تأییدشده» بدون منبع پذیرفته نمی‌شود. */
  var FKEYS = ['elevator', 'escalator', 'wheelchair', 'toilet', 'parking', 'bicycle_parking'];
  function validateFacilities(s, i) {
    var f = s.facilities, m = s.facilitiesMeta;
    if (f != null) {
      if (typeof f !== 'object' || Array.isArray(f)) fail('امکانات ایستگاه ' + i);
      Object.keys(f).forEach(function (k) { if (FKEYS.indexOf(k) < 0 || !(f[k] === null || typeof f[k] === 'boolean')) fail('امکانات ایستگاه ' + i + ': ' + k); });
    }
    if (m != null) {
      if (typeof m !== 'object' || (m.status !== 'reported_unverified' && m.status !== 'verified') || typeof m.verified !== 'boolean' || (m.status === 'verified') !== m.verified) fail('منشأ امکانات ایستگاه ' + i);
      if (m.verified && (!m.source || !/^https:\/\//.test(String(m.source_url || '')))) fail('امکانات تأییدشده‌ی ایستگاه ' + i + ' بدون منبع');
      if (m.source_url != null && !/^https:\/\//.test(String(m.source_url))) fail('source_url ایستگاه ' + i);
    }
    if (f && !m) fail('امکانات ایستگاه ' + i + ' بدون facilitiesMeta');
    var en = s.entrances;
    if (en != null) {
      if (!Array.isArray(en) || en.length > 40) fail('ورودی‌های ایستگاه ' + i);
      en.forEach(function (e, k) {
        if (!e || typeof e !== 'object' || !num(e.lat, -90, 90) || !num(e.lon, -180, 180)) fail('ورودی ' + k + ' ایستگاه ' + i);
        if (e.n != null && (typeof e.n !== 'string' || e.n.length > 80)) fail('نام ورودی ' + k + ' ایستگاه ' + i);
        if (e.source_url != null && !/^https:\/\//.test(String(e.source_url))) fail('source_url ورودی ' + k + ' ایستگاه ' + i);
        if (e.wheelchair != null && ['yes', 'no', 'limited'].indexOf(e.wheelchair) < 0) fail('ویلچر ورودی ' + k + ' ایستگاه ' + i);
        if (e.assignment_verified != null && typeof e.assignment_verified !== 'boolean') fail('assignment_verified ورودی ' + k);
      });
    }
  }
  /* دسترسی ویلچر فقط وقتی «بله» است که داده تأیید شده باشد؛ آسانسور به‌تنهایی کافی نیست. */
  function wheelchairStatus(s) {
    var f = s && s.facilities, m = s && s.facilitiesMeta;
    if (!f || f.wheelchair !== true || !m || m.verified !== true) return 'unknown';
    return 'verified_yes';
  }

  function validate(d) {
    if (!d || typeof d !== 'object') fail('ریشه شیء نیست');
    if (d.schema !== 2) fail('schema باید ۲ باشد');
    if (!/^[a-z0-9-]+$/.test(String(d.id))) fail('id نامعتبر');
    str(d.name);
    if (!Array.isArray(d.center) || !num(d.center[0], -180, 180) || !num(d.center[1], -90, 90)) fail('center');
    var m = d.metro; if (!m || !Array.isArray(m.stations) || !Array.isArray(m.edges) || !Array.isArray(m.lines)) fail('metro');
    var lineIds = {};
    m.lines.forEach(function (l) { if (!/^M\d+$/.test(l.id) || !HEX.test(l.color)) fail('خط مترو ' + l.id); lineIds[l.id] = 1; });
    m.stations.forEach(function (s, i) {
      str(s.n); if (!num(s.lat, -90, 90) || !num(s.lon, -180, 180)) fail('مختصات ایستگاه ' + i);
      if (!Array.isArray(s.lines) || !s.lines.length) fail('خط‌های ایستگاه ' + i);
      s.lines.forEach(function (l) { if (!lineIds['M' + l]) fail('ایستگاه ' + i + ' به خط ناشناخته‌ی ' + l); });
      validateFacilities(s, i);
    });
    m.edges.forEach(function (e, i) {
      if (!Array.isArray(e) || e.length !== 2 || !(e[0] >= 0 && e[0] < m.stations.length) || !(e[1] >= 0 && e[1] < m.stations.length)) fail('یال ' + i);
    });
    (d.brt || []).forEach(function (r, i) {
      str(r.id); str(r.n); if (!HEX.test(r.c)) fail('رنگ BRT ' + r.id);
      if (!Array.isArray(r.s) || r.s.length < 2) fail('ایستگاه‌های BRT ' + r.id);
      r.s.forEach(function (s, k) { str(s[0]); if (!num(s[1], -90, 90) || !num(s[2], -180, 180)) fail('BRT ' + r.id + ' ایستگاه ' + k); });
    });
    return d;
  }

  /* شکل قدیمی مورد انتظار برنامه و مسیریاب: ST=[نام،lat،lon،[خطوط]], ED, BRT=[{n,c,s}], C={شماره‌ی خط:رنگ} */
  /* اعتبارسنجی فایل اتوبوس (data/<شهر>-bus.json): [id,نام,lat,lon] و مسیرها با ارجاع به شناسه‌ی ایستگاه */
  function validateBus(b) {
    if (!b || b.schema !== 2 || !Array.isArray(b.stops) || !Array.isArray(b.routes)) fail('bus: ساختار');
    var ids = {};
    b.stops.forEach(function (s, i) {
      if (!Array.isArray(s) || s.length < 4) fail('bus: ایستگاه ' + i);
      str(s[0]); str(s[1]); if (!num(s[2], -90, 90) || !num(s[3], -180, 180)) fail('bus: مختصات ایستگاه ' + i);
      ids[s[0]] = 1;
    });
    b.routes.forEach(function (r, i) {
      str(r.id); if (!Array.isArray(r.stops)) fail('bus: مسیر ' + i);
      r.stops.forEach(function (x) { if (!ids[x]) fail('bus: مسیر ' + r.id + ' به ایستگاه ناشناخته‌ی ' + x + ' ارجاع می‌دهد'); });
    });
    return b;
  }

  function adapt(d) {
    var C = {};
    d.metro.lines.forEach(function (l) { C[+l.id.slice(1)] = l.color; });
    return {
      data: d, id: d.id, name: d.name, C: C,
      ST: d.metro.stations.map(function (s) { return [s.n, s.lat, s.lon, s.lines]; }),
      ED: d.metro.edges,
      BRT: (d.brt || []).map(function (r) { return { id: r.id, n: r.n, c: r.c, s: r.s.map(function (x) { return [x[0], x[1], x[2]]; }) }; }),
      services: d.services || {}, center: d.center, zoom: d.zoom || 11, declination: d.declination || 0,
      offline: d.offline || { bbox: d.bounds, maxZoom: 14, label: d.name }
    };
  }

  /* فقط یال‌هایی که کلیدشان «a-b» با اندیس معتبر و مختصاتشان عددی و درون محدوده است پذیرفته می‌شود. */
  function validateTracks(t, n) {
    var out = {};
    if (!t || t.schema !== 1 || !t.edges || typeof t.edges !== 'object') return out;
    Object.keys(t.edges).forEach(function (k) {
      var m = /^(\d+)-(\d+)$/.exec(k), g = t.edges[k];
      if (!m || +m[1] >= n || +m[2] >= n || !Array.isArray(g) || g.length < 2) return;
      for (var i = 0; i < g.length; i++) if (!Array.isArray(g[i]) || !num(g[i][0], -180, 180) || !num(g[i][1], -90, 90)) return;
      out[k] = g;
    });
    return out;
  }
  function edgeGeometry(tracks, a, b, fallback) {
    var g = tracks && tracks[a + '-' + b]; if (g) return g;
    g = tracks && tracks[b + '-' + a]; if (g) return g.slice().reverse();
    return fallback;
  }

  function resolve(url) { return url; }
  function load(url) {
    return fetch(resolve(url), { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error('city data: HTTP ' + r.status); return r.json();
    }).then(function (d) {
      var c = adapt(validate(d));
      var tu = d.files && d.files.tracks;
      if (!tu) return c;
      /* هندسه‌ی ریل اختیاری است؛ نبودن یا خراب بودنش برنامه را نمی‌شکند (خط مستقیم رسم می‌شود). */
      return fetch(resolve(tu), { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (t) { c.tracks = validateTracks(t, d.metro.stations.length); return c; })
        .catch(function () { return c; });
    });
  }
  function cityUrl() {
    var q = (typeof location !== 'undefined' && location.search.match(/[?&]city=([a-z0-9-]+)/));
    return 'data/' + (q ? q[1] : 'tehran') + '.json';
  }
  var api = { validate: validate, wheelchairStatus: wheelchairStatus, validateBus: validateBus, validateTracks: validateTracks, edgeGeometry: edgeGeometry, adapt: adapt, load: load, cityUrl: cityUrl };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AztaCity = api;
})(typeof window !== 'undefined' ? window : this);
