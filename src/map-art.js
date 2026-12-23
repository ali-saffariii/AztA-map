/* سبک‌های دست‌کشیده‌ی نقشه (ادغام چند ماژول کوچک؛ هر بخش در بلوک جدا تا نام‌ها تداخل نکنند و خطای یکی بقیه را متوقف نکند) */

/* ===================== src/vintage.js ===================== */
try {
/* سبک «نقشه‌ی قدیمیِ دست‌کش»: آیکون‌های جوهری (کوه، درخت، خانه، موج، هاشور) به‌صورت SVG داخل خود برنامه؛
   هیچ تصویر یا فایل بیرونی لازم نیست. با ثبت به‌عنوان تصویر MapLibre، هم الگوی پرکننده و هم نماد نقطه‌ای می‌شوند. */
(function () {
  var INK = '#3A2814', PAPER = '#EBDDB2', SW = 1.5;
  var st = 'fill="' + PAPER + '" stroke="' + INK + '" stroke-width="' + SW + '" stroke-linecap="round" stroke-linejoin="round"';
  var ln = 'fill="none" stroke="' + INK + '" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"';
  /* هر قطعه در جعبه‌ی خودش کشیده شده؛ g با translate/scale در جای الگو قرار می‌گیرد */
  var S = {
    treeRound: '<path ' + st + ' d="M12 2.2C7 1.8 3.4 5.4 4 9.8 2.4 12 3.6 16.2 7.2 16.6 9.2 18.2 15 18.2 17 16.6 20.6 16.2 21.8 12 20.2 9.8 20.8 5.4 17 2 12 2.2Z"/>' +
      '<path ' + ln + ' d="M8 7.2q2-1.8 4 0M12.4 11q2-1.4 4 0M7.2 12.2q1.4 1.2 3 0M14 6q1.4-.8 2.4.4"/>' +
      '<path ' + ln + ' d="M12 17.8V28M9.6 28.2h4.8"/>',
    treeCone: '<path ' + st + ' d="M10 1.6 3.6 12.2H7.4L2.6 21.2H8.2V29.6H11.8V21.2H17.4L12.6 12.2H16.4Z"/>' +
      '<path ' + ln + ' d="M10 6l1.8 4.6M11.2 13.6l2.6 5M8 14l-1.2 2.6"/>',
    mountain: '<path ' + st + ' d="M2 37.5 17.6 12.6 23.8 18.4 32 3.6 40.2 16.2 46 11.2 58 37.5Q30 35.6 2 37.5Z"/>' +
      '<path ' + ln + ' d="M32 3.6 34 20M34.2 8 38 26M36.6 12.4 42 30M17.6 12.6 19.6 24M19.8 15.8 24 31M46 11.2 48 22M48.2 15.4 52 31M14 22l-3 8"/>',
    house: '<path ' + st + ' d="M3 12.4 14 3.2 25 12.4V23.4H3Z"/><path ' + ln + ' d="M12 23.4V16.6H16V23.4M6 11.4 14 5"/>',
    wave: '<path ' + ln + ' d="M2 6q4-4 8 0t8 0t8 0"/>',
    hill: '<path ' + st + ' d="M2 22Q10 4 20 11Q26 5 36 22Z"/><path ' + ln + ' d="M12 14l-2 6M18 14l-2 7M26 14l-1 7"/>'
  };
  var g = function (k, x, y, sc) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + (sc || 1) + ')">' + S[k] + '</g>'; };
  var wrap = function (w, h, body) { return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' + body + '</svg>'; };
  var hatch = '<path ' + ln.replace('1.2', '1') + ' d="M-2 18 18 -2" opacity=".38"/>';
  /* الگوها: ابعاد به پیکسل CSS (با pixelRatio=2 دو برابر واقعی رندر می‌شوند) */
  var IMAGES = {
    'vt-trees': [132, 120, g('treeRound', 14, 10, .85) + g('treeCone', 84, 62, .85)],
    'vt-hills': [150, 96, g('hill', 20, 24, .8)],
    'vt-waves': [120, 72, g('wave', 8, 10, .9) + g('wave', 62, 44, .9)],
    'vt-hatch': [16, 16, hatch],
    'vt-mtn': [60, 40, S.mountain],
    'vt-house': [28, 26, S.house]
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
  /* لایه‌های تزئینی (فقط در سبک قدیمی دیده می‌شوند). beforeRoad: لایه‌ای که الگوها باید زیر آن بمانند */
  function addLayers(map, src, beforeRoad, beforeTop) {
    var add = function (l, b) { if (!map.getLayer(l.id)) map.addLayer(Object.assign({}, l, { layout: Object.assign({ visibility: 'none' }, l.layout || {}) }), b); };
    add({ id: 'vtw', type: 'fill', source: src, 'source-layer': 'water', paint: { 'fill-pattern': 'vt-waves', 'fill-opacity': .32 } }, beforeRoad);
    add({ id: 'vtp', type: 'fill', source: src, 'source-layer': 'park', minzoom: 13, paint: { 'fill-pattern': 'vt-trees', 'fill-opacity': .55 } }, beforeRoad);
    add({ id: 'vtf', type: 'fill', source: src, 'source-layer': 'landcover', minzoom: 12, filter: ['in', ['get', 'class'], ['literal', ['wood', 'forest']]], paint: { 'fill-pattern': 'vt-trees', 'fill-opacity': .45 } }, beforeRoad);
    add({ id: 'vth', type: 'fill', source: src, 'source-layer': 'landcover', minzoom: 9, filter: ['in', ['get', 'class'], ['literal', ['rock', 'sand']]], paint: { 'fill-pattern': 'vt-hills', 'fill-opacity': .45 } }, beforeRoad);
    add({ id: 'vtm', type: 'symbol', source: src, 'source-layer': 'mountain_peak', minzoom: 10.5, layout: { 'icon-image': 'vt-mtn', 'icon-size': ['interpolate', ['linear'], ['zoom'], 10, .4, 13, .62, 16, .85], 'icon-allow-overlap': false, 'icon-padding': 40, 'icon-anchor': 'bottom' } }, beforeTop);
  }
  window.AztaVintage = { svg: function (k) { var d = IMAGES[k]; return wrap(d[0], d[1], d[2]); }, keys: function () { return Object.keys(IMAGES); }, load: load, addLayers: addLayers, LAYERS: ['vtw', 'vtp', 'vtf', 'vth', 'vtm'] };
})();
} catch (e) { console.error(e); }

/* ===================== src/illus.js ===================== */
try {
/* سبک «ایزومتریک تصویری»: ساختمان‌هایی با خط‌کشی جوهری و پنجره، ماشین‌های ریز روی خیابان‌ها و برچسب‌های رنگی برای مکان‌ها.
 * همه‌ی تصویرها SVG داخل خود برنامه‌اند (بدون فایل بیرونی). رنگ‌ها از پالت خود برنامه‌اند؛ برای تغییر رنگ‌ها فقط ثابت‌های INK و بقیه را عوض کنید. */
(function () {
  var INK = '#3A2814', WALL = '#F6EDD2', GLASS = '#CDBB8E', CAR = '#FBF5E2', TAG = '#D9822B';
  var win = '<rect width="16" height="16" fill="' + WALL + '"/>' +
    '<rect x="2.2" y="2.4" width="4.2" height="6" fill="' + GLASS + '" stroke="' + INK + '" stroke-width=".8"/>' +
    '<rect x="9.6" y="2.4" width="4.2" height="6" fill="' + GLASS + '" stroke="' + INK + '" stroke-width=".8"/>' +
    '<path d="M0 12.4H16" stroke="' + INK + '" stroke-width=".7" opacity=".55"/>';
  var car = '<rect x="1" y="1.2" width="20" height="8.6" rx="3" fill="' + CAR + '" stroke="' + INK + '" stroke-width="1"/>' +
    '<rect x="12.6" y="2.6" width="5" height="5.8" rx="1" fill="#9FB9BA" stroke="' + INK + '" stroke-width=".6"/>' +
    '<rect x="4" y="2.6" width="3.6" height="5.8" rx="1" fill="#9FB9BA" stroke="' + INK + '" stroke-width=".6"/>';
  var tag = '<rect x="1" y="1" width="18" height="18" rx="5" fill="' + TAG + '"/>';
  /* [عرض، ارتفاع، SVG، گزینه‌های addImage] */
  var IMAGES = {
    'il-win': [16, 16, win, {}],
    'il-car': [22, 11, car, {}],
    'il-tag': [20, 20, tag, { stretchX: [[7, 13]], stretchY: [[7, 13]], content: [7, 7, 13, 13] }]
  };
  var wrap = function (w, h, body) { return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' + body + '</svg>'; };
  function load(map) {
    return Promise.all(Object.keys(IMAGES).map(function (k) {
      var d = IMAGES[k];
      return new Promise(function (res) {
        var im = new Image(d[0], d[1]);
        im.onload = function () { try { if (!map.hasImage(k)) map.addImage(k, im, Object.assign({ pixelRatio: 2 }, d[3])); } catch (e) { } res(); };
        im.onerror = function () { res(); };
        im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(wrap(d[0], d[1], d[2]));
      });
    }));
  }
  var EN_ = window.AztaLang && window.AztaLang.isEn();
  var NAME = EN_ ? ['case',['has','name:en'],['get','name:en'],['has','name:latin'],['get','name:latin'],['all',['has','name_en'],['!=',['get','name_en'],['get','name']]],['get','name_en'],''] : ['case',['has','name:nonlatin'],['get','name:nonlatin'],['has','name:fa'],['get','name:fa'],['has','name:latin'],'',['get','name']];
  /* لایه‌ها فقط در سبک تصویری دیده می‌شوند */
  function addLayers(map, src, beforeTop) {
    var add = function (l, b) { if (!map.getLayer(l.id)) map.addLayer(Object.assign({}, l, { layout: Object.assign({ visibility: 'none' }, l.layout || {}) }), b); };
    add({ id: 'icar', type: 'symbol', source: src, 'source-layer': 'transportation', minzoom: 17.5, filter: ['in', ['get', 'class'], ['literal', ['trunk', 'primary', 'secondary', 'tertiary', 'minor']]],
      layout: { 'symbol-placement': 'line', 'symbol-spacing': 280, 'icon-image': 'il-car', 'icon-size': ['interpolate', ['linear'], ['zoom'], 16, 0.7, 19, 1.35], 'icon-rotation-alignment': 'map', 'icon-pitch-alignment': 'map', 'icon-allow-overlap': true, 'icon-ignore-placement': true } }, beforeTop);
    add({ id: 'itag', type: 'symbol', source: src, 'source-layer': 'poi', minzoom: 15.5, filter: ['all', ['has', 'name'], ['in', ['get', 'class'], ['literal', ['hospital', 'school', 'college', 'museum', 'attraction', 'monument', 'stadium', 'zoo', 'library', 'theatre', 'cinema', 'town_hall', 'place_of_worship', 'park', 'lodging', 'bank']]]],
      layout: { 'icon-image': 'il-tag', 'icon-text-fit': 'both', 'icon-text-fit-padding': [3, 8, 3, 8], 'text-field': NAME, 'text-font': ['Gramophone'], 'text-size': 11, 'text-max-width': 9, 'text-padding': 6, 'text-anchor': 'center', 'icon-allow-overlap': false },
      paint: { 'text-color': '#ffffff' } });
  }
  window.AztaIllus = { load: load, addLayers: addLayers, LAYERS: ['icar', 'itag'], keys: function () { return Object.keys(IMAGES); }, svg: function (k) { var d = IMAGES[k]; return wrap(d[0], d[1], d[2]); } };
})();
} catch (e) { console.error(e); }
