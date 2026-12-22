/* زبان محاوره، نام‌های قدیم تهران، آدرس چندبخشی و فهرست نام‌های نقشه */
(function (root) {
  'use strict';
  var COL = { 'خیابون': 'خیابان', 'خ': 'خیابان', 'میدون': 'میدان', 'اتوبون': 'اتوبان', 'تهرون': 'تهران', 'شمرون': 'شمیران', 'شمرن': 'شمیران', 'ایستگا': 'ایستگاه', 'دانشگا': 'دانشگاه', 'فرودگا': 'فرودگاه', 'بزرگرا': 'بزرگراه', 'بیمارستون': 'بیمارستان', 'درمونگاه': 'درمانگاه', 'قبرستون': 'قبرستان', 'چارراه': 'چهارراه', 'چاراه': 'چهارراه', 'بل': 'بلوار' };
  var OLD = ('شهیاد|میدان شهیاد=میدان آزادی;برج شهیاد=برج آزادی;میدان 24 اسفند|24 اسفند|میدان مجسمه=میدان انقلاب;میدان فوزیه|فوزیه=میدان امام حسین;میدان ژاله=میدان شهدا;میدان سپه|میدان توپخانه|توپخونه=میدان امام خمینی;میدان 25 شهریور=میدان هفت تیر;میدان کندی=میدان توحید;میدان اعدام=میدان محمدیه;میدان گمرک=میدان رازی;میدان باغشاه|باغشاه=میدان حر;میدان محسنی=میدان مادر;آریاشهر|آریا شهر=صادقیه;میدان ولیعهد=میدان ولیعصر;' +
    'خیابان پهلوی=خیابان ولیعصر;خیابان شاهرضا=خیابان انقلاب;خیابان آیزنهاور=خیابان آزادی;خیابان تخت جمشید|تخت جمشید=خیابان طالقانی;خیابان تخت طاووس|تخت طاووس=خیابان مطهری;خیابان عباس آباد=خیابان بهشتی;خیابان کوروش کبیر|جاده قدیم شمیران=خیابان شریعتی;خیابان فرح=خیابان سهروردی;خیابان روزولت=خیابان مفتح;خیابان ویلا=خیابان نجات اللهی;خیابان فیشرآباد=خیابان قرنی;خیابان نادری|خیابان شاه=خیابان جمهوری;خیابان سپه=خیابان امام خمینی;خیابان بوذرجمهری=خیابان 15 خرداد;خیابان سیروس=خیابان مصطفی خمینی;خیابان ثریا=خیابان سمیه;خیابان امیرآباد=خیابان کارگر شمالی;خیابان کاخ=خیابان فلسطین;خیابان آناتول فرانس=خیابان قدس;خیابان شاپور|خیابان شاهپور=خیابان وحدت اسلامی;خیابان ژاله=خیابان مجاهدین اسلام;خیابان تهران نو=خیابان دماوند;خیابان فرانسه=خیابان نوفل لوشاتو;خیابان شهباز=خیابان 17 شهریور;خیابان فرح آباد=خیابان پیروزی;سلطنت آباد=پاسداران;خیابان وزرا=خیابان خالد اسلامبولی;خیابان بخارست=خیابان احمد قصیر;خیابان جردن|جردن=بلوار نلسون ماندلا;' +
    'بزرگراه شاهنشاهی=بزرگراه مدرس;پارک وی=بزرگراه چمران;پارک فرح=پارک لاله;پارک شاهنشاهی=پارک ملت;استادیوم آریامهر=ورزشگاه آزادی;تالار رودکی=تالار وحدت;دانشگاه ملی=دانشگاه شهید بهشتی;دانشگاه آریامهر=دانشگاه صنعتی شریف;بیمارستان پهلوی=بیمارستان امام خمینی')
    .split(';').reduce(function (a, r) { var p = r.split('='); p[0].split('|').forEach(function (o) { a.push([o.replace(/آ/g, 'ا'), p[1]]); }); return a; }, [])
    .sort(function (a, b) { return b[0].length - a[0].length; });
  /* ورودی: متن نرمال‌شده */
  function colloquial(n) { return n.split(' ').map(function (w) { return Object.prototype.hasOwnProperty.call(COL, w) ? COL[w] : w; }).join(' ').replace(/(^| )راه ?[آا]هن(?= |$)/g, '$1راهاهن').replace(/(^| )(سه|چهار) راه(?= |$)/g, '$1$2راه'); }
  function modern(n) {
    var s = ' ' + n.replace(/آ/g, 'ا') + ' ';
    for (var i = 0; i < OLD.length; i++) if (s.indexOf(' ' + OLD[i][0] + ' ') >= 0) return s.replace(' ' + OLD[i][0] + ' ', ' ' + OLD[i][1] + ' ').trim();
    return n;
  }
  /* پرس‌وجوهای آدرس، از دقیق به کلی */
  function addressQueries(text) {
    var s = ' ' + text + ' ', no = / پلاک ([0-9]+)/.exec(s);
    s = s.replace(/ (پلاک|واحد|طبقه|کد ?پستی|زنگ) [0-9]+/g, ' xxsep ').replace(/ (بالاتر از|پایین ?تر از|نرسیده به|بعد از|قبل از|رو ?به ?روی|روبرو|جنب|کنار|نبش|ابتدای|انتهای)(?= )/g, ' xxsep ')
      .replace(/ (?=(خیابان|کوچه|بلوار|میدان|بزرگراه|اتوبان|چهارراه|سهراه|بن بست|پل) )/g, ' xxsep ');
    var parts = s.split('xxsep').map(function (x) { return modern(x.replace(/\s+/g, ' ').trim()); }).filter(function (x) { return x && x !== 'تهران'; });
    if (!parts.length) return [];
    var first = parts[0], last = parts[parts.length - 1], out = [parts.join(' ')];
    if (parts.length > 2) out.push(first + ' ' + last);
    if (parts.length > 1) out.push(last, first);
    out.push(out[0].replace(/(^| )(خیابان|کوچه) /g, '$1'));
    if (no) out.unshift(out[0] + ' ' + no[1]);
    return out.filter(function (q, i) { return q.length > 1 && out.indexOf(q) === i; }).slice(0, 5);
  }
  /* فهرست بزرگ نام‌ها با تطبیق تقریبی: اول غربال دوحرفی، بعد امتیاز دقیق. ردیف: [نام, lat, lon, نام‌های دیگر] */
  function createIndex(rows, prep, score) {
    var G = {}, N = [];
    var grams = function (j) { var o = {}; for (var i = 0; i < j.length - 1; i++) o[j.substr(i, 2)] = 1; return Object.keys(o); };
    rows.forEach(function (r) { [r[0]].concat(r[3] || []).forEach(function (nm) { var p = prep(colloquial(nm)), k = N.push({ p: p, r: r }) - 1; grams(p.tj).forEach(function (g) { (G[g] || (G[g] = [])).push(k); }); }); });
    return function (text, limit) {
      var vars = [text], v = text.replace(/ون(?= |$)/g, 'ان'); if (v !== text) vars.push(v);
      var best = new Map();
      vars.forEach(function (t) {
        var q = prep(t), hit = new Map(), gs = grams(q.tj), type = /(میدان|خیابان|کوچه|بلوار|بزرگراه|پارک|بیمارستان)/.exec(t);
        gs.forEach(function (g) { (G[g] || []).forEach(function (k) { hit.set(k, (hit.get(k) || 0) + 1); }); });
        Array.from(hit).filter(function (h) { return h[1] >= gs.length * 0.4; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 400).forEach(function (h) {
          var e = N[h[0]], s = score(q, e.p) * 0.99; if (type && e.p.n.indexOf(type[1]) >= 0) s += 0.008;
          if (s > 0.72 && !(best.get(e.r) >= s)) best.set(e.r, s);
        });
      });
      return Array.from(best).sort(function (a, b) { return b[1] - a[1]; }).slice(0, limit || 6).map(function (x) { return { row: x[0], score: x[1] }; });
    };
  }
  var api = { colloquial: colloquial, modern: modern, addressQueries: addressQueries, createIndex: createIndex };
  if (typeof window !== 'undefined') window.AztaFa = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : this);
