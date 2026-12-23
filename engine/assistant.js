/* AztA Assistant — دستیار هوشمند و سبک (کاملاً محلی، بدون مدل سنگین و بدون DOM؛ قابل‌تست در Node).
 *
 * چه می‌کند:
 *  ۱) فهم جمله‌ی فارسی/انگلیسی (تایپی یا خروجی تشخیص گفتار): مقصد، مبدأ، وسیله، زمان (امروز/فردا/جمعه/…)، و قصد (مسیر، هوا، چک‌لیست، نزدیک‌ترین ایستگاه).
 *  ۲) پیدا کردن دقیق مقصد: اول از داده‌های خود اپ (ایستگاه‌ها، مکان‌های دیدنی، شهرها) با تطبیق فازی آگاه از املای فارسی و فینگلیش،
 *     و برای آدرس از geocoder اپ (Photon). اگر مطمئن نباشد، حدس نمی‌زند: فهرست گزینه‌ها را برای تأیید می‌دهد.
 *  ۳) پیش‌بینی هوای مقصد (Open-Meteo) و تبدیل آن به هشدار و چک‌لیست سفر (برف، باران، یخبندان، گرما، باد، مه؛ زنجیر چرخ، ضدیخ، معاینه فنی، لباس…).
 *
 * صداقت داده: هوا «پیش‌بینی مدل» است نه وضعیت لحظه‌ای جاده؛ بسته‌بودن گردنه یا ترافیک را نمی‌داند و همین در خروجی گفته می‌شود.
 * هر متن خروجی دوزبانه است: {fa, en}. ارقام در خروجی لاتین‌اند و رابط، در حالت فارسی، فارسی‌شان می‌کند. */
(function (root) {
  'use strict';

  /* ======================= نرمال‌سازی و تطبیق فازی ======================= */
  var D2R = Math.PI / 180;
  var FA = root.AztaFa || require('./fa-text.js');
  var T = function (fa, en) { return { fa: fa, en: en }; };
  var isFa = function (s) { return /[\u0600-\u06FF]/.test(s); };
  function digits(s) {
    return String(s).replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); }).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); });
  }
  /* متن را برای مقایسه یکدست می‌کند: ی/ک عربی، ارقام، اعراب، نیم‌فاصله، علائم، حروف بزرگ */
  function norm(s) {
    s = String(s == null ? '' : s);
    try { s = s.normalize('NFKC'); } catch (e) { /* ignore */ }
    s = digits(s).replace(/[يى]/g, 'ی').replace(/[كڪ]/g, 'ک').replace(/[ۀة]/g, 'ه').replace(/[أإٱ]/g, 'ا')
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[\u200c\u200d\u200e\u200f\u060C\u061B\u061F\u066A-\u066D\u06D4]/g, ' ');
    return s.toLowerCase().replace(/[^\u0600-\u06FFa-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  var FOLD_FA = { 'آ': 'ا', 'ث': 'س', 'ص': 'س', 'ذ': 'ز', 'ض': 'ز', 'ظ': 'ز', 'ط': 'ت', 'ح': 'ه', 'غ': 'ق', 'ع': 'ا', 'ئ': 'ی', 'ؤ': 'و' };
  /* هم‌صداهای فارسی (س/ث/ص، ز/ذ/ض/ظ…) و املای متفاوت لاتین (kh/x، ee/i، …) یکی می‌شوند تا غلط‌املایی رایج مانعی نباشد */
  function fold(s) {
    if (isFa(s)) return s.replace(/[آثصذضظطحغعئؤ]/g, function (c) { return FOLD_FA[c]; });
    return s.replace(/kh/g, 'x').replace(/gh/g, 'q').replace(/sh/g, 's').replace(/ch/g, 'c').replace(/zh/g, 'j').replace(/ph/g, 'f')
      .replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/ou/g, 'u').replace(/aa/g, 'a').replace(/y/g, 'i').replace(/w/g, 'v').replace(/(.)\1+/g, '$1');
  }
  function lev(a, b) {
    if (a === b) return 0; var n = a.length, m = b.length; if (!n) return m; if (!m) return n;
    var p = [], c = [], i, j; for (j = 0; j <= m; j++) p[j] = j;
    for (i = 1; i <= n; i++) {
      c[0] = i; for (j = 1; j <= m; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1));
      var t = p; p = c; c = t;
    }
    return p[m];
  }
  var ratio = function (a, b) { var L = Math.max(a.length, b.length); return L ? 1 - lev(a, b) / L : 0; };

  /* واژه‌های عمومی که نام را مشخص نمی‌کنند (میدان، ایستگاه، street…) */
  var STOP = { 'چهارراه': 1, 'سهراه': 1 };
  ('میدان ایستگاه مترو خیابان بلوار کوچه بزرگراه اتوبان پارک برج مسجد بیمارستان دانشگاه فرودگاه بازار کاخ موزه مجموعه شهر سه راه چهار راه پل خ بل نبش روبروی روبرو جنب کنار منطقه محله پلاک طبقه واحد ' +
    'station metro square sq street st avenue ave road rd boulevard blvd highway hwy park tower mosque hospital university airport bazaar palace museum complex city junction bridge near next opposite no number plaque district area the of e va meydan maidan khiaban khiyaban khyaban bolvar bolvard istgah ' +
    'tehran').split(' ').forEach(function (w) { if (w) STOP[w] = 1; });
  STOP['تهران'] = 1;

  function prep(name) {
    var n = norm(name), raw = n.split(' ').filter(Boolean), ns = raw.filter(function (t) { return !STOP[t]; });
    var use = (ns.length ? ns : raw).map(fold);
    return { n: n, j: raw.map(fold).join(''), toks: use, tj: use.join('') };
  }
  /* شباهت دو نام (۰ تا ۱) */
  function scoreName(q, c) {
    if (!q.j || !c.j) return 0; if (q.j === c.j) return 1;
    var s = 0;
    if (c.j.length >= 4 && q.j.indexOf(c.j) >= 0) s = Math.max(s, 0.86 + 0.12 * c.j.length / q.j.length);
    if (q.j.length >= 3 && c.j.indexOf(q.j) >= 0) s = Math.max(s, 0.78 + 0.2 * q.j.length / c.j.length);
    s = Math.max(s, ratio(q.j, c.j) * 0.96);
    if (q.tj && c.tj) { if (q.tj === c.tj) s = Math.max(s, 0.97); else s = Math.max(s, ratio(q.tj, c.tj) * 0.95); }
    if (q.toks.length && c.toks.length) {
      var tot = 0, w = 0;
      q.toks.forEach(function (t) {
        var best = 0; c.toks.forEach(function (u) { var r = t === u ? 1 : (t.length >= 3 && u.length >= 3 && (u.indexOf(t) === 0 || t.indexOf(u) === 0)) ? 0.88 : ratio(t, u) * 0.93; if (r > best) best = r; });
        tot += best * t.length; w += t.length;
      });
      var cov = w ? tot / w : 0, extra = c.toks.filter(function (u) { return !q.toks.some(function (t) { return t === u || ratio(t, u) > 0.8; }); }).length;
      s = Math.max(s, cov * 0.97 * (1 - Math.min(0.2, 0.06 * extra)));
    }
    return Math.min(1, s);
  }
  function hav(a, b) {
    var p = (b.lat - a.lat) * D2R, l = (b.lon - a.lon) * D2R, x = Math.sin(p / 2) * Math.sin(p / 2) + Math.cos(a.lat * D2R) * Math.cos(b.lat * D2R) * Math.sin(l / 2) * Math.sin(l / 2);
    return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(x)));
  }
  var inBox = function (p, bb) { return !bb || (p.lon >= bb[0] && p.lon <= bb[2] && p.lat >= bb[1] && p.lat <= bb[3]); };

  /* ======================= دروازه‌ی داده (ایستگاه، مکان، شهر) ======================= */
  var CITY_ALIAS = {
    isfahan: ['esfahan', 'isphahan', 'اصفهون'], mashhad: ['mashad', 'meshed', 'mashhad'], hamadan: ['hamedan', 'همدان'], urmia: ['orumieh', 'oroumieh', 'uromia', 'ارومیه'],
    ahvaz: ['ahwaz', 'اهواز'], bandarabbas: ['bandar abbas', 'bandar-e abbas', 'بندر عباس'], tehran: ['teheran', 'طهران'], shiraz: ['شیراز'], tabriz: ['تبریز']
  };
  function entry(kind, id, fa, en, lat, lon, extra) {
    var names = [fa, en].concat((extra && extra.aliases) || []).filter(Boolean).map(prep);
    return { kind: kind, id: id, fa: fa || en, en: en || fa, lat: lat, lon: lon, names: names, sub: extra && extra.sub, i: extra && extra.i, cat: extra && extra.cat, local: !(extra && extra.local === false), cityId: extra && extra.cityId, hasLocalMap: !!(extra && extra.hasLocalMap) };
  }
  function createGazetteer(cfg) {
    var E = [];
    (cfg.stations || []).forEach(function (s) { E.push(entry('station', 's' + s.i, s.fa, s.en, s.lat, s.lon, { i: s.i, sub: T('ایستگاه مترو', 'Metro station') })); });
    (cfg.places || []).forEach(function (p) { E.push(entry('place', p.id, p.fa, p.en, p.lat, p.lon, { cat: p.cat, aliases: p.aliases, sub: T('مکان', 'Place') })); });
    (cfg.cities || []).forEach(function (c) { E.push(entry('city', c.id, c.fa, c.en, c.lat, c.lng != null ? c.lng : c.lon, { aliases: CITY_ALIAS[c.id], cityId: c.id, hasLocalMap: c.hasLocalMap, sub: T('شهر', 'City'), local: true })); });
    var idx = null;
    function search(text, opt) {
      opt = opt || {}; var q = prep(text), hint = /(^| )(ایستگاه|station|metro|مترو)( |$)/.test(norm(text)), out = [];
      if (!q.j) return out;
      E.forEach(function (e) {
        if (opt.kinds && opt.kinds.indexOf(e.kind) < 0) return;
        var s = 0; e.names.forEach(function (nm) { var v = scoreName(q, nm); if (v > s) s = v; });
        if (hint) s += e.kind === 'station' ? 0.03 : -0.02;
        if (s >= (opt.min || 0.5)) out.push({ kind: e.kind, id: e.id, name: T(e.fa, e.en), lat: e.lat, lon: e.lon, score: Math.min(1, s), src: 'local', sub: e.sub, i: e.i, cat: e.cat, cityId: e.cityId, hasLocalMap: e.hasLocalMap });
      });
      if (idx && !opt.kinds && !out.some(function (c) { return c.score >= 0.97; })) idx(FA.modern(FA.colloquial(norm(text))), 6).forEach(function (h) { out.push({ kind: 'address', id: 'n' + h.row[1] + h.row[2], name: T(h.row[0], h.row[0]), lat: h.row[1], lon: h.row[2], score: h.score, src: 'local', sub: T('روی نقشه', 'On the map') }); });
      out.sort(function (a, b) { return b.score - a.score; }); return out.slice(0, opt.limit || 6);
    }
    return { search: search, setIndex: function (rows) { idx = FA.createIndex(rows, prep, scoreName); }, add: function (kind, list) { (list || []).forEach(function (p) { E.push(entry(kind, p.id, p.fa, p.en, p.lat, p.lon, { cat: p.cat, aliases: p.aliases, sub: T('مکان', 'Place') })); }); }, size: function () { return E.length; } };
  }

  /* ======================= فهم جمله ======================= */
  var MODE_RX = [
    ['car', 'با ماشین شخصی|ماشین شخصی|با ماشینم|با ماشین|با خودرو|با سواری|رانندگی|ماشین|خودرو|سواری|by my car|by car|with my car|with car|driving|drive|my car|car'],
    ['metro', 'با مترو|مترو|by metro|by subway|subway|underground|metro'],
    ['brt', 'با بی آر تی|بی آر تی|brt'],
    ['bus', 'با اتوبوس|اتوبوس|by bus|bus'],
    ['bike', 'با دوچرخه|دوچرخه|by bike|by bicycle|cycling|bicycle|bike'],
    ['walk', 'پیاده|با پای|on foot|by foot|walking|walk']
  ];
  var DOW_FA = [['یک شنبه|یکشنبه', 0], ['دو شنبه|دوشنبه', 1], ['سه شنبه|سهشنبه', 2], ['چهار شنبه|چهارشنبه', 3], ['پنج شنبه|پنجشنبه', 4], ['جمعه', 5], ['شنبه', 6]];
  var DOW_EN = [['sunday|sun', 0], ['monday|mon', 1], ['tuesday|tue|tues', 2], ['wednesday|wed', 3], ['thursday|thu|thur|thurs', 4], ['friday|fri', 5], ['saturday|sat', 6]];
  var wrap = function (alt) { return new RegExp('(^| )(?:' + alt + ')(?= |$)', 'g'); };
  var FLAG_RX = {
    weather: wrap('هوای|هوا|آب و هوا|دما|دمای|بارون|باران|برف|بارش|یخبندان|سرد|گرم|طوفان|مه|weather|forecast|rain|raining|snow|snowing|temperature|cold|hot|storm|fog|freezing|chilly'),
    checklist: wrap('چک لیست|چکلیست|چی ببرم|چه چیزی ببرم|چه چیز ببرم|چی لازمه|چی نیازه|چه چیزی لازم|لازم دارم|نیاز دارم|آماده سفر|آماده سازی|وسایل|لباس|زنجیر|معاینه فنی|packing|pack|checklist|what to bring|what should i bring|what to wear|prepare|preparation|things to take|need to bring|bring|wear'),
    trip: wrap('سفر|مسافرت|جاده|road trip|roadtrip|trip|travel|journey'),
    nearest: wrap('نزدیک ترین|نزدیکترین|نزدیک من|اطراف من|nearest|closest|near me|nearby'),
    help: wrap('کمک|راهنما|چه کار میتونی|چه کارهایی|help|what can you do')
  };
  var NAV_VERBS = wrap('برو|ببر|ببرید|ببرم|برم|بریم|بروم|برسم|برسیم|رسیدن|رفتن|مسیر|مسیریابی|راه|go|take me|navigate|navigation|directions|direction|route|get me|how do i get|how to get|head|drive');
  var FILL = wrap('می ?خوا?ه?م|می ?خوام|می ?خام|می ?خوایم|میخواهیم|لطفا|ممنون|یه|یک|برام|برا من|بگو|بگید|نشون بده|نشان بده|پیدا کن|کجاست|آدرس|منو|را|رو|please|show me|tell me|find|i want|i wanna|i would like|i need|can you|could you|a|an|the|is|are|how|what|whats|what s|چطوره|چطور|چطوری|چه جوریه|چگونه|است|هست|چیه|چی|میشه|می شه|دیگه|دیگر|توی|تو|در|in|at|on|like|for|will|be|it|do|does|should|بود|باشه|خواهد بود|هوای|هوا|آب و هوا|من|my');
  var ME_G = /(^| )(اینجا|همین جا|همینجا|موقعیت من|مکان من|جای من|اینجام|here|my location|current location|where i am|my position)(?= |$)/g;
  var THERE_G = /(^| )(اونجا|آنجا|همونجا|همانجا|there|that place|مقصد)(?= |$)/g;

  function stripAll(s, rx) { return s.replace(rx, ' ').replace(/\s+/g, ' ').trim(); }
  function protectNouns(s) { return s.replace(/ایستگاه (مترو|اتوبوس)/g, 'ایستگاه').replace(/(metro|bus|subway) station/g, 'station').replace(/(metro|bus) stop/g, 'station'); }

  /* parse: فقط از روی متن؛ هیچ داده‌ای را نمی‌پرسد. */
  function parse(text, now) {
    now = now || new Date();
    var raw = String(text == null ? '' : text).trim(), n = protectNouns(FA.colloquial(norm(raw.replace(/[،,؛;\n]+/g, ' xxsep '))));
    var out = { raw: raw, lang: isFa(raw) ? 'fa' : 'en', mode: null, offsetDays: null, whenLabel: null, flags: { weather: false, checklist: false, trip: false, nearest: false, help: false, route: false }, from: null, to: null, toIsMe: false, fromIsMe: false, toIsThere: false };
    var s = ' ' + n + ' ';
    s = s.replace(/\s+/g, ' ').trim();
    /* وسیله */
    for (var i = 0; i < MODE_RX.length; i++) { var rx = wrap(MODE_RX[i][1]); if (rx.test(s)) { out.mode = MODE_RX[i][0]; s = stripAll(s, wrap(MODE_RX[i][1])); break; } }
    /* زمان */
    var tz = [[/(^| )(پس فردا|پسفردا|day after tomorrow)(?= |$)/, 2, ['پس‌فردا', 'the day after tomorrow']], [/(^| )(فردا|tomorrow|tmrw)(?= |$)/, 1, ['فردا', 'tomorrow']], [/(^| )(امروز|امشب|today|tonight)(?= |$)/, 0, ['امروز', 'today']], [/(^| )(هفته بعد|هفته آینده|next week)(?= |$)/, 7, ['هفته‌ی بعد', 'next week']]];
    for (i = 0; i < tz.length; i++) if (tz[i][0].test(s)) { out.offsetDays = tz[i][1]; out.whenLabel = T(tz[i][2][0], tz[i][2][1]); s = stripAll(s, new RegExp(tz[i][0].source, 'g')); break; }
    if (out.offsetDays == null) {
      var m = /(^| )(\d{1,2}) (?:روز دیگه|روز دیگر|روز بعد|روز دیگ)(?= |$)/.exec(s) || /(^| )in (\d{1,2}) days?(?= |$)/.exec(s);
      if (m) { out.offsetDays = +m[2]; out.whenLabel = T(m[2] + ' روز دیگر', 'in ' + m[2] + ' days'); s = s.replace(m[0], ' ').replace(/\s+/g, ' ').trim(); }
    }
    if (out.offsetDays == null) {
      var dows = DOW_FA.concat(DOW_EN);
      for (i = 0; i < dows.length; i++) {
        var rd = wrap(dows[i][0]); if (rd.test(s)) { var cur = now.getDay(), off = (dows[i][1] - cur + 7) % 7 || 7; out.offsetDays = off; out.whenLabel = T('روز ' + dows[i][0].split('|')[0], dows[i][0].split('|')[0]); s = stripAll(s, wrap(dows[i][0])); break; }
      }
    }
    s = s.replace(ME_G, ' xxme ').replace(THERE_G, ' xxthere ').replace(/\s+/g, ' ').trim();
    /* نیت‌ها */
    Object.keys(FLAG_RX).forEach(function (k) { var r = new RegExp(FLAG_RX[k].source, 'g'); if (r.test(s)) { out.flags[k] = true; if (k !== 'weather') s = stripAll(s, new RegExp(FLAG_RX[k].source, 'g')); } });
    if (out.flags.weather) s = stripAll(s, new RegExp(FLAG_RX.weather.source, 'g'));
    var nv = new RegExp(NAV_VERBS.source, 'g'); if (nv.test(s)) { out.flags.route = true; s = stripAll(s, new RegExp(NAV_VERBS.source, 'g')); }
    s = stripAll(s, new RegExp(FILL.source, 'g'));
    /* مبدأ و مقصد */
    var fm = /^(?:از )(.+?) (?:تا|به|برای|سمت|طرف) (.+)$/.exec(s) || /^from (.+?) (?:to|towards) (.+)$/.exec(s) || /^(.+?) (?:to) (.+)$/.exec(s);
    var dest = null, org = null;
    if (fm) { org = fm[1]; dest = fm[2]; } else { dest = s.replace(/^(به|تا|سمت|طرف|to|towards|toward|for)( |$)/, '').trim(); }
    function clean(x) { return x ? x.replace(/^(به|تا|سمت|طرف|از|to|towards|from)( |$)/, '').replace(/\s+/g, ' ').trim() : x; }
    org = clean(org); dest = clean(dest);
    if (/^(از |from )xxme$/.test(s)) { out.fromIsMe = true; org = null; dest = null; }
    if (org === 'xxme') { out.fromIsMe = true; org = null; }
    if (dest === 'xxme') { out.toIsMe = true; dest = null; }
    if (dest === 'xxthere') { out.toIsThere = true; dest = null; }
    if (org === 'xxthere') org = null;
    var onlyGeneric = function (x) { var t = x ? x.split(' ') : []; return t.length > 0 && t.every(function (w) { return STOP[w] && w !== 'تهران' && w !== 'tehran'; }); };
    if (onlyGeneric(dest)) dest = null;
    var tidy = function (x) { return x ? x.replace(/^(xxsep ?)+|( ?xxsep)+$/g, '').trim() || null : null; };
    out.from = tidy(org); out.to = tidy(dest);
    var other = out.flags.weather || out.flags.checklist || out.flags.nearest || out.flags.help;
    if (out.to && !other) out.flags.route = true;
    if (out.to && out.flags.trip && !out.flags.weather && !out.flags.checklist) out.flags.route = out.flags.route || false;
    return out;
  }

  /* ======================= هوا ======================= */
  var WMO = {
    0: ['clear', 'آسمان صاف', 'Clear sky'], 1: ['clear', 'عمدتاً صاف', 'Mostly clear'], 2: ['cloud', 'نیمه‌ابری', 'Partly cloudy'], 3: ['cloud', 'ابری', 'Overcast'],
    45: ['fog', 'مه', 'Fog'], 48: ['fog', 'مه یخ‌زده', 'Freezing fog'], 51: ['drizzle', 'نم‌نم باران', 'Light drizzle'], 53: ['drizzle', 'نم‌نم باران', 'Drizzle'], 55: ['drizzle', 'نم‌نم باران شدید', 'Heavy drizzle'],
    56: ['frz', 'نم‌نم یخ‌زننده', 'Freezing drizzle'], 57: ['frz', 'نم‌نم یخ‌زننده', 'Freezing drizzle'], 61: ['rain', 'باران ملایم', 'Light rain'], 63: ['rain', 'باران', 'Rain'], 65: ['rain', 'باران شدید', 'Heavy rain'],
    66: ['frz', 'باران یخ‌زننده', 'Freezing rain'], 67: ['frz', 'باران یخ‌زننده شدید', 'Heavy freezing rain'], 71: ['snow', 'برف ملایم', 'Light snow'], 73: ['snow', 'برف', 'Snow'], 75: ['snow', 'برف سنگین', 'Heavy snow'],
    77: ['snow', 'دانه‌های برف', 'Snow grains'], 80: ['rain', 'رگبار', 'Rain showers'], 81: ['rain', 'رگبار', 'Rain showers'], 82: ['rain', 'رگبار شدید', 'Violent rain showers'],
    85: ['snow', 'بارش برف', 'Snow showers'], 86: ['snow', 'بارش برف سنگین', 'Heavy snow showers'], 95: ['storm', 'رعدوبرق', 'Thunderstorm'], 96: ['storm', 'رعدوبرق با تگرگ', 'Thunderstorm with hail'], 99: ['storm', 'رعدوبرق با تگرگ شدید', 'Thunderstorm with heavy hail']
  };
  function wmo(code) { var w = WMO[code] || WMO[0]; return { cat: w[0], text: T(w[1], w[2]) }; }
  var num = function (v) { return typeof v === 'number' && isFinite(v) ? v : null; };

  function createWeather(cfg, fetchFn) {
    cfg = cfg || {}; fetchFn = fetchFn || (typeof fetch !== 'undefined' ? fetch.bind(root) : null); if (!fetchFn) return null;
    var base = String(cfg.url || 'https://api.open-meteo.com').replace(/\/+$/, ''), ms = cfg.timeoutMs || 7000, cache = {}, TTL = 20 * 60 * 1000;
    return function forecast(lat, lon) {
      var key = lat.toFixed(2) + ',' + lon.toFixed(2), hit = cache[key]; if (hit && Date.now() - hit.t < TTL) return Promise.resolve(hit.v);
      var u = base + '/v1/forecast?latitude=' + lat.toFixed(3) + '&longitude=' + lon.toFixed(3) +
        '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum,precipitation_probability_max,wind_gusts_10m_max&current=temperature_2m,weather_code&timezone=auto&forecast_days=16&wind_speed_unit=kmh';
      var ac = typeof AbortController !== 'undefined' ? new AbortController() : null, tm = setTimeout(function () { ac && ac.abort(); }, ms);
      return fetchFn(u, { signal: ac && ac.signal }).then(function (r) { clearTimeout(tm); return r.ok ? r.json() : null; }).then(function (j) {
        var d = j && j.daily; if (!d || !Array.isArray(d.time) || !d.time.length) return null;
        var days = d.time.map(function (t, i) {
          return { date: t, code: num(d.weather_code && d.weather_code[i]), tmax: num(d.temperature_2m_max && d.temperature_2m_max[i]), tmin: num(d.temperature_2m_min && d.temperature_2m_min[i]),
            rain: num(d.precipitation_sum && d.precipitation_sum[i]) || 0, snow: num(d.snowfall_sum && d.snowfall_sum[i]) || 0, pop: num(d.precipitation_probability_max && d.precipitation_probability_max[i]), gust: num(d.wind_gusts_10m_max && d.wind_gusts_10m_max[i]) || 0 };
        });
        var v = { lat: lat, lon: lon, elevation: num(j.elevation) || 0, days: days, current: j.current ? { t: num(j.current.temperature_2m), code: num(j.current.weather_code) } : null };
        cache[key] = { t: Date.now(), v: v }; return v;
      }).catch(function () { clearTimeout(tm); return null; });
    };
  }

  /* بدترین حالت بین چند نقطه‌ی مسیر (برای قوانین خودرو) */
  function worst(days) {
    var rank = { clear: 0, cloud: 0, drizzle: 1, fog: 2, rain: 2, snow: 3, frz: 4, storm: 4 }, w = days[0], out = {};
    days.forEach(function (d) { if ((rank[wmo(d.code).cat] || 0) > (rank[wmo(w.code).cat] || 0)) w = d; });
    out.code = w.code; out.tmin = Math.min.apply(null, days.map(function (d) { return d.tmin == null ? 99 : d.tmin; })); if (out.tmin === 99) out.tmin = null;
    out.tmax = Math.max.apply(null, days.map(function (d) { return d.tmax == null ? -99 : d.tmax; })); if (out.tmax === -99) out.tmax = null;
    out.rain = Math.max.apply(null, days.map(function (d) { return d.rain || 0; })); out.snow = Math.max.apply(null, days.map(function (d) { return d.snow || 0; }));
    out.gust = Math.max.apply(null, days.map(function (d) { return d.gust || 0; })); out.pop = Math.max.apply(null, days.map(function (d) { return d.pop || 0; })); return out;
  }

  /* ======================= هشدار و چک‌لیست سفر ======================= */
  var GRP = { docs: T('مدارک', 'Documents'), car: T('خودرو', 'Vehicle'), road: T('مسیر و ایمنی', 'Road & safety'), wear: T('لباس و وسایل شخصی', 'Clothing & personal') };
  var GORDER = ['docs', 'car', 'road', 'wear'];
  var r0 = function (v) { return Math.round(v); };
  var degFa = function (v) { return (v < 0 ? 'منفی ' : '') + Math.abs(Math.round(v)); };
  /* o: { day (مقصد), roadDay (بدترین نقطه‌ی مسیر؛ پیش‌فرض day), elev, car, intercity, distanceKm } */
  function advise(o) {
    var d = o.day, rd = o.roadDay || d, elev = o.elev || 0, car = !!o.car, far = o.distanceKm || 0, inter = !!o.intercity, long = far >= 150;
    var alerts = [], list = [];
    var A = function (lvl, fa, en) { alerts.push({ lvl: lvl, fa: fa, en: en }); };
    var C = function (id, grp, pri, fa, en) { list.push({ id: id, grp: grp, pri: pri, fa: fa, en: en }); };
    var cat = wmo(rd.code).cat, dcat = wmo(d.code).cat, snow = rd.snow || 0, rain = rd.rain || 0, gust = rd.gust || 0, pop = rd.pop || 0;
    var tmin = rd.tmin == null ? 10 : rd.tmin, tmax = rd.tmax == null ? 20 : rd.tmax;
    var dmin = d.tmin == null ? tmin : d.tmin, dmax = d.tmax == null ? tmax : d.tmax;
    var isSnow = snow >= 0.5 || cat === 'snow', isRain = rain >= 1 || cat === 'rain' || cat === 'drizzle' || pop >= 60, isFrz = cat === 'frz', isStorm = cat === 'storm', isFog = cat === 'fog' || dcat === 'fog';
    var highWay = elev >= 1200 || (o.maxElev || 0) >= 1200;

    if (isFrz) A('alert', 'باران یا نم‌نم یخ‌زننده پیش‌بینی شده؛ سطح جاده بسیار لغزنده می‌شود.', 'Freezing rain or drizzle is forecast; roads can become extremely slippery.');
    if (isSnow) A(snow >= 5 || cat === 'snow' && snow >= 2 ? 'alert' : 'warn', 'برف پیش‌بینی شده' + (snow > 0 ? ' (حدود ' + (Math.round(snow * 10) / 10) + ' سانتی‌متر)' : '') + '؛ احتمال لغزندگی و بسته‌شدن گردنه‌ها.', 'Snow is forecast' + (snow > 0 ? ' (about ' + (Math.round(snow * 10) / 10) + ' cm)' : '') + '; expect slippery roads and possible mountain-pass closures.');
    if (isStorm) A('alert', 'رعدوبرق' + (cat === 'storm' ? ' (احتمال تگرگ)' : '') + ' پیش‌بینی شده؛ دید و کنترل خودرو کاهش می‌یابد.', 'Thunderstorms are forecast (possible hail); visibility and control drop.');
    if (rain >= 15) A('alert', 'باران شدید پیش‌بینی شده (حدود ' + r0(rain) + ' میلی‌متر)؛ خطر آبگرفتگی و لغزش.', 'Heavy rain is forecast (about ' + r0(rain) + ' mm); flooding and hydroplaning risk.');
    else if (isRain && !isSnow && !isFrz) A('warn', 'بارندگی پیش‌بینی شده' + (rain >= 1 ? ' (حدود ' + (Math.round(rain * 10) / 10) + ' میلی‌متر)' : ' (احتمال ' + r0(pop) + '٪)') + '؛ با فاصله‌ی بیشتر و سرعت کمتر برانید.', 'Rain is forecast' + (rain >= 1 ? ' (about ' + (Math.round(rain * 10) / 10) + ' mm)' : ' (' + r0(pop) + '% chance)') + '; leave more distance and slow down.');
    if (isFog) A('warn', 'مه پیش‌بینی شده؛ دید کم است.', 'Fog is forecast; visibility will be poor.');
    if (!isSnow && !isFrz && tmin <= 0) A(tmin <= -3 ? 'warn' : 'info', 'یخبندان شبانه (حداقل ' + degFa(tmin) + ' درجه)؛ صبح زود و شب احتمال یخ‌زدگی جاده هست.', 'Overnight frost (low ' + r0(tmin) + '°C); roads may ice over early morning and at night.');
    if (dmax <= 5) A('warn', 'هوای مقصد بسیار سرد است (بیشینه‌ی ' + degFa(dmax) + ' درجه).', 'It will be very cold at the destination (high ' + r0(dmax) + '°C).');
    if (dmax >= 40) A('alert', 'گرمای شدید (' + r0(dmax) + ' درجه)؛ از رانندگی در اوج گرما بپرهیزید و مایعات کافی همراه داشته باشید.', 'Extreme heat (' + r0(dmax) + '°C); avoid driving at peak heat and carry plenty of water.');
    else if (dmax >= 35) A('warn', 'هوای گرم (' + r0(dmax) + ' درجه)؛ آب و سایه‌بان فراموش نشود.', 'Hot weather (' + r0(dmax) + '°C); bring water and sun protection.');
    if (gust >= 70) A('alert', 'وزش باد شدید (تا ' + r0(gust) + ' کیلومتر بر ساعت)؛ رانندگی در جاده‌ی باز خطرناک است.', 'Very strong gusts (up to ' + r0(gust) + ' km/h); dangerous on open roads.');
    else if (gust >= 50) A('warn', 'وزش باد (تا ' + r0(gust) + ' کیلومتر بر ساعت)؛ فرمان را محکم بگیرید.', 'Gusty wind (up to ' + r0(gust) + ' km/h); hold the wheel firmly.');
    if (elev >= 1800 && dmin <= 6) A('info', 'مقصد حدود ' + r0(elev) + ' متر از سطح دریا ارتفاع دارد؛ شب‌ها سردتر از شهرهای اطراف است.', 'The destination is about ' + r0(elev) + ' m above sea level; nights are colder than nearby cities.');

    /* ----- چک‌لیست ----- */
    if (car) {
      C('license', 'docs', 'must', 'گواهینامه، کارت خودرو و بیمه‌نامه‌ی شخص ثالث را همراه داشته باشید.', 'Carry your driving licence, vehicle card and third-party insurance.');
      C('inspection', 'docs', 'must', 'اعتبار برگه‌ی معاینه فنی را بررسی کنید؛ اگر منقضی شده، پیش از سفر تمدید کنید (رانندگی با معاینه‌ی فنی نامعتبر ممکن است جریمه داشته باشد).', 'Check that your vehicle inspection (technical inspection) is still valid; renew it before the trip if it has expired.');
      C('tires', 'car', 'must', 'فشار باد و آج لاستیک‌ها، لاستیک زاپاس و جک را بررسی کنید.', 'Check tyre pressure and tread, the spare tyre and the jack.');
      C('fluids', 'car', 'must', 'سطح روغن موتور، آب رادیاتور و مایع شیشه‌شوی را بررسی کنید.', 'Check engine oil, coolant and washer fluid levels.');
      C('lights', 'car', 'rec', 'چراغ‌ها، ترمز و برف‌پاک‌کن‌ها را امتحان کنید.', 'Test lights, brakes and wipers.');
      C('kit', 'road', 'rec', 'مثلث خطر، جعبه‌ی کمک‌های اولیه، کابل جامپر و چراغ‌قوه همراه داشته باشید.', 'Carry a warning triangle, first-aid kit, jumper cables and a torch.');
      C('charger', 'road', 'rec', 'شارژر یا پاوربانک و نگه‌دارنده‌ی گوشی را فراموش نکنید.', 'Bring a phone charger or power bank and a phone mount.');
      if (long || inter) {
        C('fuel', 'car', 'rec', 'باک را پر کنید و جای پمپ‌بنزین‌های مسیر را از قبل بدانید.', 'Fill the tank and know where fuel stations are on the way.');
        C('water', 'road', 'rec', 'آب و خوراکی سبک در ماشین بگذارید.', 'Keep water and light snacks in the car.');
        if (far >= 250) C('rest', 'road', 'rec', 'هر حدود دو ساعت رانندگی، ۱۰ تا ۱۵ دقیقه استراحت کنید.', 'Rest for 10–15 minutes about every two hours of driving.');
      }
      var needChain = (snow >= 2 && highWay) || (snow >= 0.5 && elev >= 1500) || (isFrz && highWay) || (tmin <= -3 && highWay && (isSnow || isRain));
      if (needChain) C('chains', 'car', 'must', 'زنجیر چرخ را همراه داشته باشید و بستن آن را از قبل تمرین کنید.', 'Carry snow chains and practise fitting them beforehand.');
      else if (isSnow || (tmin <= -2 && highWay)) C('chains', 'car', 'rec', 'زنجیر چرخ را برای احتیاط در صندوق بگذارید (مسیرهای کوهستانی).', 'Keep snow chains in the boot just in case (mountain roads).');
      if (isSnow || isFrz || tmin <= 3 && (isRain || highWay)) C('wintertires', 'car', 'rec', 'لاستیک زمستانی یا آج کافی و فشار باد درست لازم است.', 'Winter tyres, or enough tread and correct pressure, are important.');
      if (tmin <= -2) C('antifreeze', 'car', 'must', 'ضدیخ رادیاتور با غلظت مناسب و مایع شیشه‌شوی ضدیخ را بررسی کنید.', 'Check radiator antifreeze concentration and use freeze-proof washer fluid.');
      if (tmin <= 0) C('scraper', 'road', 'rec', 'یخ‌پاک‌کن و پتو در ماشین باشد.', 'Keep an ice scraper and a blanket in the car.');
      if (snow >= 5) C('shovel', 'road', 'rec', 'بیلچه‌ی کوچک برای برف‌روبی کنار چرخ‌ها.', 'A small shovel for digging out the wheels.');
      if (tmin <= -5 || tmax >= 38) C('battery', 'car', 'rec', 'وضعیت باتری را بررسی کنید (سرما و گرمای زیاد آن را ضعیف می‌کند).', 'Check the battery; extreme cold and heat weaken it.');
      if (isRain || isSnow || isFog) C('wipers', 'car', 'must', 'تیغه‌های برف‌پاک‌کن و مایع شیشه‌شوی را بررسی کنید.', 'Check the wiper blades and washer fluid.');
      if (isFog) C('fog', 'road', 'rec', 'چراغ مه‌شکن را روشن و فاصله‌ی طولی را بیشتر کنید.', 'Use fog lights and increase your following distance.');
      if (tmax >= 35) { C('coolant', 'car', 'must', 'سطح آب رادیاتور و عملکرد کولر را بررسی کنید.', 'Check the coolant level and the air conditioning.'); C('hotwater', 'road', 'must', 'برای هر نفر دست‌کم دو لیتر آب همراه داشته باشید و هرگز کودک یا حیوان را در ماشین پارک‌شده نگذارید.', 'Carry at least two litres of water per person and never leave a child or pet in a parked car.'); C('sunshade', 'road', 'rec', 'سایه‌بان شیشه‌ی جلو بگذارید.', 'Use a windscreen sunshade.'); }
      if (tmax >= 38) C('tirehot', 'car', 'rec', 'فشار باد لاستیک را وقتی سرد است بسنجید؛ با گرما بالا می‌رود.', 'Check tyre pressure when the tyres are cold; it rises with heat.');
      if (gust >= 50) C('roofload', 'road', 'rec', 'بار روی سقف را محکم ببندید.', 'Secure any load on the roof.');
      if (tmin <= 0 && (long || inter)) C('blanket', 'road', 'rec', 'پتو و فلاسک آب گرم برای مواقع ماندن در جاده.', 'Blanket and a flask of hot drink in case you get stuck.');
    }
    /* لباس و وسایل مقصد */
    if (dmin <= 2 || dmax <= 10) C('coat', 'wear', 'must', 'کاپشن یا پالتوی گرم، دستکش و کلاه.', 'Warm coat, gloves and a hat.');
    else if (dmax <= 18) C('jacket', 'wear', 'rec', 'کاپشن یا ژاکت سبک.', 'A light jacket or sweater.');
    else if (dmax - dmin >= 14 && dmax < 30) C('layers', 'wear', 'rec', 'لباس لایه‌لایه؛ روز گرم و شب خنک است.', 'Dress in layers; days are warm and nights cool.');
    if (dmax >= 28) C('cool', 'wear', 'rec', 'لباس نخی و خنک.', 'Light, breathable clothes.');
    if (dmax >= 30) C('sun', 'wear', 'rec', 'کلاه آفتابی، عینک آفتابی و ضدآفتاب.', 'Sun hat, sunglasses and sunscreen.');
    if (rain >= 1 || pop >= 60 || dcat === 'rain' || dcat === 'drizzle') C('umbrella', 'wear', 'rec', 'چتر یا بارانی.', 'An umbrella or rain jacket.');
    if (snow >= 0.5 || ((dcat === 'snow' || (dmin <= 0 && rain >= 1)))) C('boots', 'wear', 'rec', 'کفش ضدآب و ضدلغزش.', 'Waterproof, non-slip shoes.');
    if (!list.length) C('ok', 'wear', 'rec', 'شرایط عادی است؛ لباس معمول کافی است.', 'Conditions are ordinary; normal clothing is fine.');

    var order = function (x) { return GORDER.indexOf(x.grp) * 10 + (x.pri === 'must' ? 0 : 1); };
    list.sort(function (a, b) { return order(a) - order(b); });
    var sev = snow >= 10 || isFrz || (isStorm && gust >= 70) || rain >= 50 || gust >= 90 || tmax >= 45;
    var verdict = alerts.some(function (a) { return a.lvl === 'alert'; }) || alerts.some(function (a) { return a.lvl === 'warn'; }) ? 'caution' : 'good';
    if (car && sev) verdict = 'avoid';
    return { verdict: verdict, alerts: alerts, checklist: list, groups: GRP, order: GORDER };
  }

  /* ======================= دستیار (ترکیب همه) ======================= */
  function createAssistant(cfg) {
    var gz = createGazetteer(cfg), geocode = cfg.geocode || null, weather = cfg.weather || null, bbox = cfg.bbox || null, cities = cfg.cities || [], IC = cfg.intercity || null;
    var ADDR = /(^| )(خیابان|خیابون|خ|بلوار|کوچه|بن بست|بزرگراه|اتوبان|پلاک|کوی|فلکه|street|st|avenue|ave|road|rd|boulevard|blvd|highway|alley|lane)( |$)|\d/;
    var nowFn = cfg.now || function () { return new Date(); };

    function dedupe(list) {
      var out = []; list.forEach(function (c) { if (!out.some(function (o) { return hav(o, c) < 80 && (o.kind === c.kind || o.src !== c.src) || (o.name.fa === c.name.fa && o.name.en === c.name.en); })) out.push(c); }); return out;
    }
    function resolveGeo(text, center) {
      if (!geocode) return Promise.resolve([]);
      var qs = FA.addressQueries(text), used = 0, q;
      function run(i) {
        if (i >= qs.length) return Promise.resolve([]);
        return Promise.resolve(geocode(qs[i], center ? { lat: center.lat, lon: center.lon } : null, bbox, { fallback: true })).then(function (r) { if (r && r.length) { used = i; return r; } return run(i + 1); }, function () { return run(i + 1); });
      }
      return run(0).then(function (res) {
        q = prep(qs[used] || text);
        return res.map(function (p, rank) {
          var nm = p.name || '', sim = scoreName(q, prep(nm)), s = Math.max(sim, 0.62 - 0.05 * rank);
          if (bbox) s += inBox(p, bbox) ? 0.04 : -0.2;
          if (used) s = Math.min(s, 0.85); /* فقط بخشی از آدرس پیدا شده: تأیید بگیر */
          return { kind: 'address', id: 'g' + rank, name: T(nm, nm), lat: p.lat, lon: p.lon, score: Math.max(0, Math.min(0.97, s)), src: 'geo', sub: T('آدرس', 'Address'), text: sim };
        });
      });
    }
    /* پیدا کردن مکان از روی متن: محلی، و در صورت نیاز آدرس */
    function resolve(text, ctx) {
      ctx = ctx || {}; var full = text; text = FA.modern(text.replace(/ ?xxsep ?/g, ' ').trim()); var local = gz.search(text, { limit: 6 }), top = local[0], needGeo = !top || top.score < 0.82 || (ADDR.test(norm(text)) && (!top || top.score < 0.97));
      var p = needGeo ? resolveGeo(full, ctx.center || ctx.here) : Promise.resolve([]);
      return p.then(function (g) {
        /* برای آدرس، وقتی سرویس آدرس جواب داده، تطبیق‌های محلی ضعیف (که احتمالاً نام دیگری‌اند) گیج‌کننده‌اند و کنار گذاشته می‌شوند */
        var keepLocal = local.filter(function (c) { return !(g.length && c.score < 0.75); });
        var all = dedupe(keepLocal.concat(g).sort(function (a, b) { return b.score - a.score; })).slice(0, 5), c0 = all[0], c1 = all[1];
        var confident = !!c0 && c0.score >= 0.9 && (c0.src === 'local' || c0.score >= 0.95) && (!c1 || c0.score - c1.score >= 0.1 || hav(c0, c1) < 150 || (c0.score >= 0.995 && c0.src === 'local' && c1.score < 0.995));
        return { cands: all, top: c0 || null, confident: confident, usedGeo: needGeo && !!geocode, geoOffline: needGeo && !geocode };
      });
    }
    function cityOf(id) { for (var i = 0; i < cities.length; i++) if (cities[i].id === id) return cities[i]; return null; }
    function nearestCity(p) { var b = null, bd = 1e12; cities.forEach(function (c) { var d = hav({ lat: p.lat, lon: p.lon }, { lat: c.lat, lon: c.lng != null ? c.lng : c.lon }); if (d < bd) { bd = d; b = c; } }); return b; }
    function dayIndex(w, off) { return w && w.days && off < w.days.length ? off : -1; }
    function dateLabel(off, now) { var d = new Date(now.getTime() + off * 864e5); return d.toISOString().slice(0, 10); }

    /* هوا + هشدار + چک‌لیست برای یک مقصد */
    function brief(dest, o) {
      o = o || {}; if (!weather) return Promise.resolve({ ok: false, reason: 'offline' });
      var off = o.offsetDays || 0, now = nowFn(), pts = [{ lat: dest.lat, lon: dest.lon, role: 'dest' }];
      var inter = !!o.intercity, org = o.originPoint || null;
      if (inter && org) pts.push({ lat: (org.lat + dest.lat) / 2, lon: (org.lon + dest.lon) / 2, role: 'mid' });
      return Promise.all(pts.map(function (p) { return weather(p.lat, p.lon); })).then(function (ws) {
        var wd = ws[0]; if (!wd) return { ok: false, reason: 'fail' };
        var di = dayIndex(wd, off); if (di < 0) return { ok: false, reason: 'range', maxDays: wd.days.length - 1 };
        var day = wd.days[di], roadDays = [day], maxElev = wd.elevation;
        ws.slice(1).forEach(function (w) { if (w && w.days[di]) { roadDays.push(w.days[di]); maxElev = Math.max(maxElev, w.elevation || 0); } });
        var car = o.mode === 'car' || o.assumeCar;
        var adv = advise({ day: day, roadDay: roadDays.length > 1 ? worst(roadDays) : day, elev: wd.elevation, maxElev: maxElev, car: car, intercity: inter, distanceKm: o.distanceKm || 0 });
        return { ok: true, date: day.date, offsetDays: off, day: day, cond: wmo(day.code), current: off === 0 ? wd.current : null, elevation: wd.elevation, midChecked: roadDays.length > 1, advice: adv, car: car };
      });
    }

    function noResult(kind, msg) { return { kind: kind, msg: msg }; }

    function understand(text, ctx) {
      ctx = ctx || {}; var now = nowFn(), P = parse(text, now), here = ctx.here || null;
      if (!P.raw) return Promise.resolve(noResult('empty', T('بنویسید یا بگویید کجا می‌روید.', 'Type or say where you want to go.')));
      if (P.flags.help && !P.to) return Promise.resolve({ kind: 'help', parsed: P });
      /* دسته‌ی مکان («نزدیک‌ترین سوپرمارکت») */
      var cat = cfg.poi ? cfg.poi.detect(P.raw) : null;
      if (cat && (cat !== 'بازار' || P.flags.nearest)) {
        var at = here || ctx.center;
        if (!at) return Promise.resolve({ kind: 'need-location', parsed: P, msg: T('برای پیدا کردن نزدیک‌ترین‌ها موقعیت شما لازم است.', 'I need your location to find places nearby.') });
        return cfg.poi.find(cat, at).then(function (r) {
          return { kind: 'poi', parsed: P, cat: cat, list: r.list, saved: r.saved, walked: r.walked, pack: r.pack, fromCenter: !here };
        }, function () {
          return { kind: 'poi-error', parsed: P, cat: cat, msg: T('الان به سرور نقشه دسترسی ندارم. اینترنت را بررسی کنید و دوباره بپرسید.', 'I cannot reach the map server right now. Check your connection and ask again.') };
        });
      }
      if (P.flags.nearest && !P.to) {
        if (!here) return Promise.resolve({ kind: 'need-location', parsed: P, msg: T('برای پیدا کردن نزدیک‌ترین ایستگاه، موقعیت شما لازم است. دکمه‌ی موقعیت را بزنید و دوباره امتحان کنید.', 'I need your location to find the nearest station. Tap the location button and try again.') });
        var st = (cfg.stations || []).map(function (s) { return { s: s, d: hav({ lat: here.lat, lon: here.lon }, s) }; }).sort(function (a, b) { return a.d - b.d; })[0];
        return Promise.resolve({ kind: 'nearest', parsed: P, station: { kind: 'station', i: st.s.i, name: T(st.s.fa, st.s.en), lat: st.s.lat, lon: st.s.lon }, distanceM: Math.round(st.d) });
      }
      var offset = P.offsetDays == null ? 0 : P.offsetDays, mode = P.mode || (P.flags.trip && !P.mode ? null : null);
      /* مقصد */
      var destP;
      if (P.to) destP = resolve(P.to, ctx);
      else if (P.toIsThere && ctx.curDest) destP = Promise.resolve({ cands: [Object.assign({ score: 1, src: 'ctx' }, ctx.curDest)], top: Object.assign({ score: 1, src: 'ctx' }, ctx.curDest), confident: true });
      else if (P.toIsMe && here) destP = Promise.resolve({ cands: [{ kind: 'me', name: T('موقعیت شما', 'Your location'), lat: here.lat, lon: here.lon, score: 1, src: 'ctx' }], top: { kind: 'me', name: T('موقعیت شما', 'Your location'), lat: here.lat, lon: here.lon, score: 1, src: 'ctx' }, confident: true });
      else if ((P.flags.weather || P.flags.checklist) && !P.to) {
        var base = P.toIsThere !== false && ctx.curDest && !P.toIsMe ? ctx.curDest : (here || ctx.center);
        if (!base) return Promise.resolve(noResult('need-dest', T('هوای کجا را بگویم؟ نام شهر یا مکان را بنویسید.', 'Weather for where? Type a city or place.')));
        var bp = Object.assign({ kind: base === here ? 'me' : 'ctx', name: base.name || T('همین‌جا', 'Here'), score: 1, src: 'ctx' }, base); destP = Promise.resolve({ cands: [bp], top: bp, confident: true });
      } else return Promise.resolve(noResult('need-dest', T('مقصد را متوجه نشدم. نام مکان، ایستگاه یا آدرس را بنویسید یا بگویید.', 'I did not catch the destination. Type or say a place, station or address.')));

      return destP.then(function (R) {
        if (!R.top) return { kind: 'not-found', parsed: P, geoOffline: R.geoOffline, msg: T('مکانی با این نام پیدا نکردم.', 'I could not find a place with that name.') };
        var weatherOnly = (P.flags.weather || P.flags.checklist) && !P.flags.route && !P.flags.nearest;
        var res = { kind: weatherOnly ? 'brief' : 'route', parsed: P, mode: P.mode, offsetDays: offset, whenLabel: P.whenLabel, cands: R.cands, top: R.top, confident: R.confident, geoOffline: R.geoOffline, usedGeo: R.usedGeo };
        /* مبدأ */
        res.origin = null;
        if (P.from) {
          var lo = gz.search(P.from.replace(/xxsep/g, ' '), { limit: 3 }); res.origin = lo[0] && lo[0].score >= 0.75 ? lo[0] : null;
          res.originText = P.from;
          return finish(res);
        }
        if (P.fromIsMe && here) res.origin = { kind: 'me', name: T('موقعیت شما', 'Your location'), lat: here.lat, lon: here.lon, score: 1 };
        return finish(res);
      });

      function finish(res) {
        var top = res.top, intercity = top.kind === 'city' && !top.hasLocalMap, orgPoint = null;
        res.intercity = intercity;
        if (top.kind === 'city' && top.hasLocalMap) { res.kind = res.kind === 'route' ? 'clarify-local' : res.kind; }
        if (res.origin && res.origin.lat != null) orgPoint = res.origin; else if (here) orgPoint = here;
        if (intercity) {
          var oc = ctx.curCityId ? cityOf(ctx.curCityId) : (orgPoint ? nearestCity(orgPoint) : cityOf('tehran')), dc = cityOf(top.cityId);
          if (!oc) oc = cityOf('tehran');
          res.fromCity = oc ? { id: oc.id, name: T(oc.fa, oc.en), lat: oc.lat, lon: oc.lng != null ? oc.lng : oc.lon } : null; res.toCity = dc ? { id: dc.id, name: T(dc.fa, dc.en) } : null;
          if (IC && oc && dc && oc.id !== dc.id) res.estimates = IC.estimate(oc.id, dc.id);
          var car = res.estimates && res.estimates.filter(function (e) { return e.mode === 'car'; })[0]; res.distanceKm = car ? car.distanceKm : 0; res.durationMin = car ? car.durationMin : 0;
          orgPoint = res.fromCity;
        } else if (orgPoint && top.lat != null) { res.distanceKm = Math.round(hav({ lat: orgPoint.lat, lon: orgPoint.lon }, top) * 1.3 / 1000); }
        /* هوا و چک‌لیست: برای سفر بین‌شهری، یا ماشین، یا وقتی کاربر خودش هوا/چک‌لیست خواسته */
        var want = res.kind === 'brief' || intercity || res.mode === 'car' || P.flags.trip || res.offsetDays > 0;
        if (!want && !weather) return Promise.resolve(res);
        return brief(top, { mode: res.mode, offsetDays: res.offsetDays, intercity: intercity, originPoint: orgPoint, distanceKm: res.distanceKm || 0, assumeCar: intercity || P.flags.checklist && /ماشین|car/.test(norm(P.raw)) }).then(function (b) { res.brief = b; return res; });
      }
    }

    /* نتیجه‌ی تشخیص گفتار چند حدس می‌دهد؛ حدسی که بهترین تطبیق محلی را دارد انتخاب می‌شود. */
    function pick(texts) {
      var best = null, bs = -1;
      (texts || []).forEach(function (t, k) {
        var P = parse(t, nowFn()), s = 0;
        if (cfg.poi && cfg.poi.detect(t)) s = 1;
        else if (P.to) { var r = gz.search(P.to, { limit: 1 })[0]; s = r ? r.score : 0.3; } else s = (P.flags.weather || P.flags.checklist || P.flags.nearest || P.flags.help) ? 0.8 : 0;
        s -= k * 0.03; if (s > bs) { bs = s; best = t; }
      });
      return best == null ? '' : best;
    }
    return { setNames: gz.setIndex, understand: understand, pick: pick, resolve: resolve, search: gz.search, brief: brief, parse: function (t) { return parse(t, nowFn()); }, addPlaces: function (list) { gz.add('place', list); }, size: gz.size };
  }

  var api = { norm: norm, fold: fold, ratio: ratio, scoreName: scoreName, prep: prep, parse: parse, createGazetteer: createGazetteer, createWeather: createWeather, createAssistant: createAssistant, advise: advise, wmo: wmo, worst: worst, hav: hav, GRP: GRP };
  if (typeof window !== 'undefined') window.AztaAssistant = api;   /* در بسته‌ی Vite ماژول CommonJS هم هست؛ پس همیشه روی window هم می‌گذاریم (مثل intercity.js) */
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : this);
