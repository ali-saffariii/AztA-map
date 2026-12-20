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
