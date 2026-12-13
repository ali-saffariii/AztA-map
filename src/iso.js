/* سبک «شهر ایزومتریک»: دو ظاهر در یک تم، که خودکار با ساعت واقعیِ شهر عوض می‌شوند.
 *  - روز  : ماکت سفید و گِلی (clay render)؛ ساختمان‌های سفید، سایه‌ی نرم، درخت‌های گرد، خط‌چین وسط خیابان‌ها.
 *  - شب   : شهر آبیِ کم‌پلی با پنجره‌های روشن، چراغ‌های خیابان و سایه‌ی مهتابی.
 * جهت و بلندی سایه‌ها از موقعیت واقعی خورشید در همان لحظه و همان شهر محاسبه می‌شود.
 * همه‌ی تصویرها SVG داخل خود برنامه‌اند (بدون فایل بیرونی). برای تنظیم ظاهر فقط ثابت‌های بالای هر بخش را عوض کنید. */
(function () {
  'use strict';
  var RAD = Math.PI / 180;

  /* ---------- موقعیت خورشید (آزیموت از شمال، ساعتگرد؛ ارتفاع از افق) ---------- */
  function sunPos(lat, lon, date) {
    var n = (date.getTime() / 86400000 + 2440587.5) - 2451545.0;
    var L = (280.46 + 0.9856474 * n) % 360;
    var g = ((357.528 + 0.9856003 * n) % 360) * RAD;
    var lam = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
    var eps = (23.439 - 0.0000004 * n) * RAD;
    var ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam));
    var dec = Math.asin(Math.sin(eps) * Math.sin(lam));
    var gmst = (18.697374558 + 24.06570982441908 * n) % 24;
    var H = ((gmst * 15 + lon) % 360) * RAD - ra;
    var phi = lat * RAD;
    var el = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
    var az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(phi) - Math.sin(phi) * Math.cos(H));
    return { az: (az / RAD + 360) % 360, el: el / RAD };
  }
  /* حالت: auto | day | night. در خودکار، وقتی خورشید بالای افق است روز و در غیر این صورت شب است */
  function state(mode, lat, lon, date) {
    if (mode === 'day' || mode === 'night') return mode;
    return sunPos(lat, lon, date || new Date()).el > -1.5 ? 'day' : 'night';
  }

  /* ---------- پالت‌ها (همان کلیدهای TH در app.js + چند کلید اضافه برای این سبک) ---------- */
  var PAL = {
    day: {
      bg: '#E8E8E5', lc: '#ECECE9', pk: '#E1E4DE', wt: '#6A9FCD',
      rd: ['#CBCBC7', '#D0D0CC', '#D5D5D1', '#DADAD6'],
      bd: ['#EEEEEB', '#F5F5F2', '#FFFFFF'], op: 1, ui: 'l', rc: '#D9482B', iso: 1,
      curb: '#F7F7F5', dash: '#FFFFFF', dashOp: .95, roof: '#FBFBF9', metroCase: '#FFFFFF',
      shadow: '#6F6F6A', shadowOp: .34, sky: ['#DCE6EE', '#F3F4F4'], tree: 'ix-tree-d', win: 'ix-win-d'
    },
    night: {
      bg: '#14264F', lc: '#172A55', pk: '#1A3563', wt: '#0C2650',
      rd: ['#2C4C8A', '#27437D', '#233B6E', '#1F335F'],
      bd: ['#1A2956', '#21336A', '#2A3F7E'], op: 1, ui: 'd', rc: '#FFB43B', iso: 1,
      curb: '#3A5EA3', dash: '#6C8FD6', dashOp: .55, roof: '#18244C', metroCase: '#0A1230',
      shadow: '#050B22', shadowOp: .42, sky: ['#0A1433', '#223A75'], tree: 'ix-tree-n', win: 'ix-win-n'
    }
  };

  /* ---------- تصویرها ---------- */
  var wrap = function (w, h, body) { return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' + body + '</svg>'; };
  function rng(seed) { var a = seed >>> 0; return function () { a += 0x6D2B79F5; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* پنجره‌ی شب: ۶ ستون × ۴ طبقه؛ بیشترِ پنجره‌ها روشن، با رنگ‌های گرم و گاهی صورتی */
  function winNight() {
    var R = rng(7), cols = 6, rows = 4, bw = 6, bh = 8, W = cols * bw, H = rows * bh;
    var warm = ['#FFC24D', '#FFB13B', '#FF8C42', '#FFE08A', '#FFD166'];
    var b = '<rect width="' + W + '" height="' + H + '" fill="#1C2B5C"/>';
    for (var r = 0; r < rows; r++) {
      b += '<rect x="0" y="' + (r * bh + bh - .7) + '" width="' + W + '" height=".7" fill="#141F47"/>';
      for (var c = 0; c < cols; c++) {
        var x = c * bw + 1.1, y = r * bh + 1.5, p = R();
        if (p < .62) {
          var col = R() < .09 ? '#FF5FA2' : warm[Math.floor(R() * warm.length)];
          b += '<rect x="' + (x - .8) + '" y="' + (y - .8) + '" width="5" height="6.4" rx="1" fill="' + col + '" opacity=".28"/>';
          b += '<rect x="' + x + '" y="' + y + '" width="3.8" height="4.8" rx=".5" fill="' + col + '"/>';
        } else {
          b += '<rect x="' + x + '" y="' + y + '" width="3.8" height="4.8" rx=".5" fill="#2B3E78"/>';
        }
      }
    }
    return [W, H, b];
  }
  /* پنجره‌ی روز: شیار و پنجره‌ی کم‌رنگ روی دیوار سفید، فقط برای حس ماکت */
  function winDay() {
    var b = '<rect width="12" height="16" fill="#F3F3F0"/>';
    for (var r = 0; r < 2; r++) {
      b += '<rect x="0" y="' + (r * 8 + 7.3) + '" width="12" height=".7" fill="#DEDED9"/>';
      for (var c = 0; c < 2; c++) {
        b += '<rect x="' + (c * 6 + 1.3) + '" y="' + (r * 8 + 1.5) + '" width="3.4" height="4.6" rx=".6" fill="#D6D8D9"/>';
        b += '<rect x="' + (c * 6 + 1.3) + '" y="' + (r * 8 + 1.5) + '" width="3.4" height="1.3" rx=".6" fill="#FFFFFF" opacity=".55"/>';
      }
    }
    return [12, 16, b];
  }
  /* درخت‌های گرد و کم‌پلی با سایه‌ی کوچک */
  function trees(c1, c2, sh, shOp) {
    var P = [[11, 12, 6], [31, 10, 5], [21, 31, 7], [40, 34, 5]], b = '';
    P.forEach(function (t) {
      b += '<circle cx="' + (t[0] + 2.2) + '" cy="' + (t[1] + 2.8) + '" r="' + t[2] + '" fill="' + sh + '" opacity="' + shOp + '"/>';
      b += '<circle cx="' + t[0] + '" cy="' + t[1] + '" r="' + t[2] + '" fill="' + c1 + '"/>';
      b += '<circle cx="' + (t[0] - t[2] * .28) + '" cy="' + (t[1] - t[2] * .32) + '" r="' + (t[2] * .5) + '" fill="' + c2 + '" opacity=".85"/>';
    });
    return [44, 44, b];
  }
  /* هاله‌ی چراغ خیابان */
  function lamp(col) {
    return [32, 32, '<defs><radialGradient id="g"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".16" stop-color="' + col + '" stop-opacity=".95"/><stop offset=".5" stop-color="' + col + '" stop-opacity=".26"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></radialGradient></defs><circle cx="16" cy="16" r="16" fill="url(#g)"/>'];
  }
  var IMAGES = {
    'ix-win-n': winNight(), 'ix-win-d': winDay(),
    'ix-tree-d': trees('#F4F4F1', '#FFFFFF', '#B3B3AE', .5),
    'ix-tree-n': trees('#21427F', '#2F58A8', '#081636', .6),
    'ix-lamp-a': lamp('#FFC857'), 'ix-lamp-b': lamp('#FF4FA3')
  };
  function load(map) {
    return Promise.all(Object.keys(IMAGES).map(function (k) {
      var d = IMAGES[k];
      return new Promise(function (res) {
        var im = new Image(d[0], d[1]);
        im.onload = function () { try { if (!map.hasImage(k)) map.addImage(k, im, { pixelRatio: 2 }); } catch (e) { } res(); };
        im.onerror = function () { res(); };
        im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(wrap(d[0], d[1], d[2]));
      });
    }));
  }

  /* ---------- لایه‌ها ---------- */
  var HT = ['coalesce', ['get', 'render_height'], 6];
  var ROADS = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor', 'service'];
  var roadFilter = ['all', ['==', ['geometry-type'], 'LineString'], ['in', ['get', 'class'], ['literal', ROADS]], ['!=', ['get', 'brunnel'], 'tunnel']];
  var rwm = function (a, b, c, d) { return ['match', ['get', 'class'], ['motorway', 'trunk'], a, ['primary'], b, ['secondary', 'tertiary'], c, d]; };
  var LAYERS = ['ix-rc', 'ix-rdash', 'ix-tp', 'ix-tf', 'ix-sh1', 'ix-sh2', 'ix-sh3', 'ix-roof', 'ix-la', 'ix-lb'];

  /* beforeRd: لایه‌ای که الگوها و حاشیه‌ی خیابان باید زیر آن بمانند؛ beforeBd: ساختمان‌ها؛ beforeTop: لایه‌های مترو */
  function addLayers(map, src, beforeRd, beforeBd, beforeTop) {
    var add = function (l, b) { if (!map.getLayer(l.id)) map.addLayer(Object.assign({}, l, { layout: Object.assign({ visibility: 'none' }, l.layout || {}) }), b); };
    var shadow = function (id, filter) {
      return { id: id, type: 'fill', source: src, 'source-layer': 'building', minzoom: 14.5, filter: filter,
        paint: { 'fill-color': '#6F6F6A', 'fill-opacity': .34, 'fill-translate-anchor': 'map', 'fill-translate': [4, 4], 'fill-antialias': true } };
    };
    add({ id: 'ix-rc', type: 'line', source: src, 'source-layer': 'transportation', minzoom: 12, filter: roadFilter,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#F7F7F5', 'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 12, rwm(4, 3.2, 2.6, 1.8), 15, rwm(10.6, 9.1, 7.6, 5.6), 18, rwm(38, 32, 26, 18)] } }, beforeRd);
    add({ id: 'ix-tp', type: 'fill', source: src, 'source-layer': 'park', minzoom: 13, paint: { 'fill-pattern': 'ix-tree-d', 'fill-opacity': .95 } }, beforeRd);
    add({ id: 'ix-tf', type: 'fill', source: src, 'source-layer': 'landcover', minzoom: 12.5, filter: ['in', ['get', 'class'], ['literal', ['wood', 'forest']]], paint: { 'fill-pattern': 'ix-tree-d', 'fill-opacity': .9 } }, beforeRd);
    add({ id: 'ix-rdash', type: 'line', source: src, 'source-layer': 'transportation', minzoom: 15.5,
      filter: ['all', ['==', ['geometry-type'], 'LineString'], ['in', ['get', 'class'], ['literal', ['trunk', 'primary', 'secondary', 'tertiary', 'minor']]], ['!=', ['get', 'brunnel'], 'tunnel']],
      layout: { 'line-join': 'round' },
      paint: { 'line-color': '#FFFFFF', 'line-opacity': .95, 'line-dasharray': [3, 3], 'line-width': ['interpolate', ['linear'], ['zoom'], 15.5, .6, 18, 1.8, 20, 3] } }, beforeBd);
    add(shadow('ix-sh1', ['<', HT, 12]), beforeBd);
    add(shadow('ix-sh2', ['all', ['>=', HT, 12], ['<', HT, 35]]), beforeBd);
    add(shadow('ix-sh3', ['>=', HT, 35]), beforeBd);
    /* تیغه‌ی نازک روی هر ساختمان: هم لبه‌ی بامِ تمیز می‌سازد و هم الگوی پنجره را از روی بام برمی‌دارد */
    add({ id: 'ix-roof', type: 'fill-extrusion', source: src, 'source-layer': 'building', minzoom: 14,
      paint: { 'fill-extrusion-color': '#FBFBF9', 'fill-extrusion-base': HT, 'fill-extrusion-height': ['+', HT, .6], 'fill-extrusion-opacity': 1, 'fill-extrusion-vertical-gradient': false } }, beforeTop);
    var lampL = function (id, img, spacing, off) {
      return { id: id, type: 'symbol', source: src, 'source-layer': 'transportation', minzoom: 15.2,
        filter: ['all', ['==', ['geometry-type'], 'LineString'], ['in', ['get', 'class'], ['literal', ['trunk', 'primary', 'secondary', 'tertiary', 'minor']]], ['!=', ['get', 'brunnel'], 'tunnel']],
        layout: { 'symbol-placement': 'line', 'symbol-spacing': spacing, 'icon-image': img, 'icon-size': ['interpolate', ['linear'], ['zoom'], 15, .38, 17, .62, 19, .95], 'icon-offset': [off, 0], 'icon-pitch-alignment': 'viewport', 'icon-rotation-alignment': 'viewport', 'icon-allow-overlap': true, 'icon-ignore-placement': true },
        paint: { 'icon-opacity': .95 } };
    };
    add(lampL('ix-la', 'ix-lamp-a', 70, 6), beforeTop);
    add(lampL('ix-lb', 'ix-lamp-b', 150, -6), beforeTop);
  }

  /* ---------- سایه و نور ---------- */
  /* متر بر پیکسل در بزرگنمایی z و عرض جغرافیایی lat */
  var mpp = function (z, lat) { return 156543.03 * Math.cos(lat * RAD) / Math.pow(2, z); };
  function shadowDir(st, sun) {
    /* سایه خلاف جهت خورشید می‌افتد؛ شب مهتاب ثابت از جنوب‌غرب. طول بر اساس ارتفاع خورشید */
    var az = st === 'day' ? sun.az : 215, el = st === 'day' ? Math.max(sun.el, 12) : 40;
    var L = Math.min(3.2, Math.max(.7, 1 / Math.tan(el * RAD)));
    var a = (az + 180) * RAD;
    return { dx: Math.sin(a), dy: -Math.cos(a), L: L };
  }
  function lightFor(st, sun) {
    if (st === 'night') return { anchor: 'map', color: '#8FA8FF', intensity: .3, position: [1.5, 215, 50] };
    return { anchor: 'map', color: '#FFFFFF', intensity: .62, position: [1.5, sun.az, Math.min(62, Math.max(28, 90 - sun.el))] };
  }
  function shadowTranslate(d, lenM, lat) {
    var f = function (z) { var p = Math.min(70, lenM * d.L / mpp(z, lat)); return ['literal', [+(d.dx * p).toFixed(2), +(d.dy * p).toFixed(2)]]; };
    return ['interpolate', ['linear'], ['zoom'], 15, f(15), 17, f(17), 19, f(19)];
  }

  /* اعمال سبک روی نقشه. ctx: { vis, PP } همان کمک‌تابع‌های app.js؛ lat/lon مرکز شهر برای خورشید */
  function apply(map, on, st, ctx, lat, lon) {
    var vis = ctx.vis, PP = ctx.PP, P = PAL[st], night = st === 'night';
    vis(LAYERS, on);
    if (!on) return;
    vis(['ix-la', 'ix-lb'], night);
    var sun = sunPos(lat, lon, new Date()), d = shadowDir(st, sun);
    PP('ix-rc', 'line-color', P.curb);
    PP('ix-rdash', 'line-color', P.dash); PP('ix-rdash', 'line-opacity', P.dashOp);
    [['ix-sh1', 6], ['ix-sh2', 16], ['ix-sh3', 34]].forEach(function (s) {
      PP(s[0], 'fill-color', P.shadow); PP(s[0], 'fill-opacity', P.shadowOp); PP(s[0], 'fill-translate', shadowTranslate(d, s[1], lat));
    });
    PP('ix-roof', 'fill-extrusion-color', P.roof);
    PP('ix-tp', 'fill-pattern', P.tree); PP('ix-tf', 'fill-pattern', P.tree);
    PP('bd', 'fill-extrusion-pattern', map.hasImage(P.win) ? P.win : null);
    PP('bd', 'fill-extrusion-vertical-gradient', true);
    PP('mc', 'line-color', P.metroCase);
  }
  function setSky(map, st, lat, lon) {
    var P = PAL[st], sun = sunPos(lat, lon, new Date());
    try { map.setSky({ 'sky-color': P.sky[0], 'horizon-color': P.sky[1], 'fog-color': P.sky[1], 'sky-horizon-blend': .6, 'horizon-fog-blend': .6, 'fog-ground-blend': .25 }); } catch (e) { }
    try { map.setLight(lightFor(st, sun)); } catch (e) { }
  }

  window.AztaIso = {
    PAL: PAL, LAYERS: LAYERS, load: load, addLayers: addLayers, apply: apply, setSky: setSky,
    state: state, sun: sunPos, palette: function (st) { return PAL[st] || PAL.day; },
    svg: function (k) { var d = IMAGES[k]; return wrap(d[0], d[1], d[2]); }, keys: function () { return Object.keys(IMAGES); }
  };
})();
