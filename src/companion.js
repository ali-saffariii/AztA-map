/* AztA — «همراه سفر» (ماژول مستقل)
 * - بدون API، بدون بک‌اند؛ داده از companion-data.json خوانده می‌شود.
 * - پخش داخلی: اگر برای یک مورد فیلد audio (لینک مستقیم فایل صوتی مجاز) ثبت شده باشد، همین‌جا با پخش‌کننده‌ی
 *   داخلی پخش می‌شود (بدون باز کردن سایت). موردهای بدون audio مثل قبل به پلتفرم لینک می‌شوند.
 * - اتصال به برنامه‌ی اصلی: Companion.html(minutes) در نتیجه‌ی مسیر.
 */
(function () {
  'use strict';

  var SRC = document.currentScript && document.currentScript.src;
  var DATA_URL = SRC ? new URL('companion-data.json', SRC).href : 'companion-data.json';

  var P = { a: null, it: null, el: null, playing: false, wait: false, err: false, drag: false, sv: 0 };
  var S = { data: null, exp: false, cat: 'all', T: 0, q: '', pending: false, ov: null, open: false };

  /* نسخه‌ی پشتیبان داده؛ فقط وقتی استفاده می‌شود که companion-data.json خوانده نشود
     (مثلاً باز کردن مستقیم فایل با file:// یا نبودن فایل). منبع اصلی همان JSON است. */
  var FALLBACK = {"version":1,"categories":[{"id":"audiobook","label":"کتاب صوتی","color":"#D9A441"},{"id":"book","label":"کتاب","color":"#B09A6E"},{"id":"podcast","label":"پادکست","color":"#A7402B"},{"id":"course","label":"آموزش","color":"#8C9A6B"}],"platforms":[{"id":"taaghche","name":"طاقچه","home":"https://taaghche.com","searchUrl":"https://taaghche.com/search/{q}","categories":["audiobook","book","podcast"]},{"id":"fidibo","name":"فیدیبو","home":"https://fidibo.com","searchUrl":"https://fidibo.com/search?q={q}","categories":["audiobook","book","podcast"]},{"id":"ketabrah","name":"کتابراه","home":"https://www.ketabrah.ir","searchUrl":"https://www.ketabrah.ir/search?q={q}","categories":["audiobook","book"]},{"id":"navaar","name":"نوار","home":"https://navaar.ir","searchUrl":"https://www.google.com/search?q=site%3Anavaar.ir%20{q}","categories":["audiobook","podcast"]},{"id":"spotify","name":"اسپاتیفای","home":"https://open.spotify.com","searchUrl":"https://open.spotify.com/search/{q}","categories":["podcast"]},{"id":"apple","name":"اپل پادکست","home":"https://podcasts.apple.com","searchUrl":"https://podcasts.apple.com/search?term={q}","categories":["podcast"]},{"id":"youtube","name":"یوتیوب","home":"https://www.youtube.com","searchUrl":"https://www.youtube.com/results?search_query={q}","categories":["course","podcast"]},{"id":"maktab","name":"مکتب‌خونه","home":"https://maktabkhooneh.org","searchUrl":"https://www.google.com/search?q=site%3Amaktabkhooneh.org%20{q}","categories":["course"]},{"id":"faradars","name":"فرادرس","home":"https://faradars.org","searchUrl":"https://www.google.com/search?q=site%3Afaradars.org%20{q}","categories":["course"]}],"items":[{"id":"a1","category":"audiobook","platform":"taaghche","title":"شازده کوچولو","author":"آنتوان دو سنت‌اگزوپری","desc":"قصه‌ای کوتاه و تأمل‌برانگیز درباره‌ی دوستی، دل‌بستگی و نگاه کودکانه به جهان.","minutes":110,"unit":15,"unitLabel":"هر بخش","tags":["داستان","کلاسیک"]},{"id":"a2","category":"audiobook","platform":"fidibo","title":"کیمیاگر","author":"پائولو کوئلیو","desc":"سفر یک چوپان جوان برای یافتن گنجی که شاید در خود او نهفته است.","minutes":240,"unit":20,"unitLabel":"هر فصل","tags":["رمان","انگیزشی"]},{"id":"a3","category":"audiobook","platform":"taaghche","title":"پیرمرد و دریا","author":"ارنست همینگوی","desc":"نبرد تنهای یک صیاد پیر با ماهی‌ای بزرگ؛ داستانی درباره‌ی پایداری.","minutes":150,"unit":25,"unitLabel":"هر بخش","tags":["داستان","کلاسیک"]},{"id":"a4","category":"audiobook","platform":"ketabrah","title":"مسخ","author":"فرانتس کافکا","desc":"ماجرای مردی که یک صبح در هیئت موجودی دیگر از خواب بیدار می‌شود.","minutes":170,"unit":30,"unitLabel":"هر بخش","tags":["داستان","کلاسیک"]},{"id":"a5","category":"audiobook","platform":"fidibo","title":"قلعه حیوانات","author":"جورج اورول","desc":"تمثیلی کوتاه درباره‌ی قدرت، شعار و آزادی.","minutes":180,"unit":35,"unitLabel":"هر بخش","tags":["داستان","تمثیل"]},{"id":"a6","category":"audiobook","platform":"navaar","title":"مردی در جست‌وجوی معنا","author":"ویکتور فرانکل","desc":"تجربه‌ی یک روانپزشک از رنج و معنا؛ از پرخواننده‌ترین کتاب‌های روانشناسی.","minutes":270,"unit":45,"unitLabel":"هر بخش","tags":["روانشناسی"]},{"id":"b1","category":"book","platform":"taaghche","title":"بوف کور","author":"صادق هدایت","desc":"از شناخته‌شده‌ترین رمان‌های فارسی؛ روایتی تاریک و رؤیاگون.","minutes":240,"unit":20,"unitLabel":"مطالعه‌ی هر فصل","tags":["رمان","ادبیات فارسی"]},{"id":"b2","category":"book","platform":"fidibo","title":"عادت‌های اتمی","author":"جیمز کلییر","desc":"راهکارهای عملی برای ساختن عادت‌های خوب و ترک عادت‌های بد.","minutes":330,"unit":15,"unitLabel":"مطالعه‌ی هر فصل","tags":["توسعه فردی"]},{"id":"b3","category":"book","platform":"ketabrah","title":"سیدارتا","author":"هرمان هسه","desc":"جست‌وجوی آرامش و خودشناسی در سفر یک جوان هندی.","minutes":210,"unit":25,"unitLabel":"مطالعه‌ی هر فصل","tags":["رمان","فلسفه"]},{"id":"b4","category":"book","platform":"taaghche","title":"شعرهای کوتاه فارسی","author":null,"desc":"برای سفرهای کوتاه: چند غزل و رباعی از شاعران کلاسیک و معاصر.","minutes":12,"tags":["شعر"],"query":"دیوان اشعار"},{"id":"p1","category":"podcast","platform":"spotify","title":"پادکست‌های کوتاه روانشناسی","author":null,"desc":"اپیزودهای ۱۰ تا ۲۰ دقیقه‌ای درباره‌ی ذهن، رفتار و روابط.","minutes":15,"unit":15,"unitLabel":"هر اپیزود","tags":["روانشناسی"],"query":"پادکست روانشناسی"},{"id":"p2","category":"podcast","platform":"apple","title":"پادکست‌های تاریخ و فرهنگ ایران","author":null,"desc":"روایت‌های شنیدنی از تاریخ؛ مناسب سفرهای متوسط.","minutes":40,"unit":40,"unitLabel":"هر اپیزود","tags":["تاریخ"],"query":"پادکست تاریخ ایران"},{"id":"p3","category":"podcast","platform":"fidibo","title":"پادکست داستان و رادیو‌نمایش","author":null,"desc":"داستان‌های صوتی کوتاه برای دقایق بین دو ایستگاه.","minutes":25,"unit":25,"unitLabel":"هر اپیزود","tags":["داستان"],"query":"پادکست داستان"},{"id":"p4","category":"podcast","platform":"spotify","title":"پادکست‌های علمی و فناوری","author":null,"desc":"گفت‌وگو درباره‌ی تازه‌های علم، فضا و تکنولوژی.","minutes":50,"unit":50,"unitLabel":"هر اپیزود","tags":["علم"],"query":"پادکست علم و فناوری"},{"id":"p5","category":"podcast","platform":"taaghche","title":"خلاصه‌ی کتاب‌های صوتی","author":null,"desc":"خلاصه‌ی چند‌دقیقه‌ای کتاب‌های پرطرفدار؛ مناسب مسیرهای خیلی کوتاه.","minutes":8,"unit":8,"unitLabel":"هر خلاصه","tags":["خلاصه کتاب"],"query":"خلاصه کتاب صوتی"},{"id":"c1","category":"course","platform":"youtube","title":"آموزش زبان انگلیسی؛ مکالمه‌ی روزمره","author":null,"desc":"درس‌های کوتاه برای تمرین شنیداری و جمله‌های پرکاربرد.","minutes":10,"unit":10,"unitLabel":"هر درس","tags":["زبان"],"query":"آموزش مکالمه انگلیسی روزمره"},{"id":"c2","category":"course","platform":"maktab","title":"مهارت‌های ارتباطی و مذاکره","author":null,"desc":"دوره‌ای کاربردی برای بهتر حرف زدن و بهتر گوش دادن.","minutes":30,"unit":30,"unitLabel":"هر جلسه","tags":["مهارت نرم"],"query":"مهارت ارتباطی"},{"id":"c3","category":"course","platform":"faradars","title":"مبانی برنامه‌نویسی","author":null,"desc":"ورود به دنیای کدنویسی با مفاهیم پایه و مثال‌های ساده.","minutes":45,"unit":45,"unitLabel":"هر جلسه","tags":["برنامه‌نویسی"],"query":"آموزش مبانی برنامه نویسی"},{"id":"c4","category":"course","platform":"youtube","title":"یادگیری سریع؛ تکنیک‌های مطالعه","author":null,"desc":"روش‌هایی برای یادگرفتن بهتر در زمان کمتر.","minutes":20,"unit":20,"unitLabel":"هر ویدیو","tags":["یادگیری"],"query":"تکنیک های مطالعه و یادگیری"}]};

  /* ---------- ابزارها ---------- */
  var fa = function (n) { return Math.round(n).toLocaleString('fa-IR'); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var safeUrl = function (u) {
    try { var x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : null; } catch (e) { return null; }
  };
  var nz = function (s) {
    return String(s || '').replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\u064B-\u065F\u200c\s]/g, '').toLowerCase();
  };
  var dur = function (m) {
    m = Math.round(m);
    if (m < 60) return fa(m) + ' دقیقه';
    var h = Math.floor(m / 60), r = m % 60;
    return fa(h) + ' ساعت' + (r ? ' و ' + fa(r) + ' دقیقه' : '');
  };
  var svg = function (p, w) {
    w = w || 18;
    return '<svg viewBox="0 0 24 24" width="' + w + '" height="' + w + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  };
  var ICON = {
    audiobook: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
    book: '<path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14"/>',
    podcast: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    course: '<path d="M2 9l10-5 10 5-10 5-10-5z"/><path d="M6 11.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5"/>',
    generic: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5l6 3.5-6 3.5z"/>',
    back: '<path d="M9 5l7 7-7 7"/>',
    ext: '<path d="M7 17L17 7M9 7h8v8"/>',
    play: '<path d="M8 5.2v13.6a.6.6 0 0 0 .9.5l11-6.8a.6.6 0 0 0 0-1l-11-6.8a.6.6 0 0 0-.9.5z" fill="currentColor"/>',
    pause: '<rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor"/><rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    back15: '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1M3.5 4v4.6h4.6"/><text x="12" y="15.4" font-size="7.6" font-weight="700" text-anchor="middle" fill="currentColor" stroke="none">۱۵</text>',
    fwd15: '<path d="M20.5 12a8.5 8.5 0 1 1-2.6-6.1M20.5 4v4.6h-4.6"/><text x="12" y="15.4" font-size="7.6" font-weight="700" text-anchor="middle" fill="currentColor" stroke="none">۱۵</text>'
  };
Object.keys(window.AztaSolid).forEach(function (k) { if (ICON[k] !== undefined) ICON[k] = window.AztaSolid[k]; });
  var faD = function (t) { return String(t).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }); };
  var fmt = function (sec) {
    sec = isFinite(sec) && sec > 0 ? Math.floor(sec) : 0;
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), r = sec % 60;
    return faD((h ? h + ':' + (m < 10 ? '0' : '') + m : m) + ':' + (r < 10 ? '0' : '') + r);
  };

  /* ---------- داده ---------- */
  function normalize(d) {
    var cats = {}, plats = {}, items = [];
    (d.categories || []).forEach(function (c) { if (c && c.id) cats[c.id] = c; });
    (d.platforms || []).forEach(function (p) { if (p && p.id) plats[p.id] = p; });
    (d.items || []).forEach(function (it) {
      if (!it || !it.title || !cats[it.category] || !plats[it.platform]) return;
      if (!(it.minutes > 0)) return;
      items.push(it);
    });
    if (window.AztaLang && window.AztaLang.isEn()) { var rk = function (x) { return (x.lang || 'fa') === 'fa' ? 1 : 0; }; items.sort(function (a, b) { return rk(a) - rk(b); }); }   /* انگلیسی/بی‌کلام اول؛ ماژول هرگز پنهان نمی‌شود */
    return { cats: cats, catList: (d.categories || []).filter(function (c) { return c && c.id; }), plats: plats, platList: d.platforms || [], items: items };
  }

  function apply(d) {
    S.data = normalize(d);
    if (S.pending) { S.pending = false; try { if (window.AztaApp && window.AztaApp.show) window.AztaApp.show(); } catch (e) {} }
    if (S.popT) showPop(S.popT);
    if (S.open) paintOv();
  }
  function load() {
    var p;
    try { p = fetch(DATA_URL); } catch (e) { p = Promise.reject(e); }
    return p.then(function (r) {
      if (!r.ok) throw new Error('data ' + r.status);
      return r.json();
    }).then(apply, function (e) {
      try { console.warn('[همراه سفر] companion-data.json خوانده نشد؛ از داده‌ی داخلی استفاده می‌شود.', e); } catch (_) {}
      apply(FALLBACK);
    });
  }

  /* ---------- تطبیق با مدت سفر ---------- */
  var unitOf = function (it) { return it.unit > 0 ? it.unit : it.minutes; };
  var score = function (it, T) {
    var r = unitOf(it) / T, s = Math.abs(Math.log(r));
    if (r > 1.15) s += 1.5;
    return s;
  };
  var fits = function (it, T) { return unitOf(it) <= T * 1.15; };
  var ranked = function (T, cat) {
    return S.data.items
      .filter(function (it) { return cat === 'all' || it.category === cat; })
      .map(function (it) { return { it: it, s: score(it, T) }; })
      .sort(function (a, b) { return a.s - b.s; })
      .map(function (x) { return x.it; });
  };
  function pickTwo(T, cat) {
    var l = ranked(T, cat);
    if (cat !== 'all' || l.length < 2) return l.slice(0, 2);
    var other = l.slice(1).filter(function (x) { return x.category !== l[0].category; })[0];
    return [l[0], other || l[1]];
  }

  /* ---------- لینک ---------- */
  function linkOf(it) {
    var p = S.data.plats[it.platform], direct = it.url ? safeUrl(it.url) : null;
    if (direct) return { href: direct, label: 'مشاهده در ' + p.name, short: 'مشاهده' };
    var q = it.query || (it.title + (it.author ? ' ' + it.author : ''));
    var href = p.searchUrl ? safeUrl(p.searchUrl.replace('{q}', encodeURIComponent(q))) : null;
    if (!href) href = safeUrl(p.home);
    return { href: href, label: 'جست‌وجو در ' + p.name, short: 'جست‌وجو' };
  }
  var searchLink = function (p, q) {
    return p.searchUrl ? safeUrl(p.searchUrl.replace('{q}', encodeURIComponent(q))) : null;
  };

  /* ---------- اجزای رابط ---------- */
  var byId = function (id) { return S.data && S.data.items.filter(function (x) { return String(x.id) === String(id); })[0]; };
  var playable = function (it) { return !!(it && it.audio && safeUrl(it.audio)); };
  var isCur = function (it) { return !!(P.it && P.it.id === it.id); };

  /* جلد: اول فیلد cover در JSON؛ اگر نبود، برای طاقچه از شناسه‌ی کتاب در لینک ساخته می‌شود.
     اگر تصویر باز نشد، فقط یک کاشی ساده (بدون گرادینت) با آیکون دسته نشان داده می‌شود. */
  function coverUrl(it) {
    var u = it.cover ? safeUrl(it.cover) : null;
    if (u) return u;
    var m = it.url && /^https?:\/\/(?:www\.)?taaghche\.com\/(?:audiobook|book)\/(\d+)/i.exec(it.url);
    return m ? 'https://img.taaghche.com/frontCover/' + m[1] + '.jpg' : null;
  }
  function cover(it, big) {
    var c = S.data.cats[it.category], col = (c && c.color) || '#D9A441', u = coverUrl(it);
    var bg = /^#[0-9a-f]{6}$/i.test(col) ? col + '2e' : 'transparent';
    var img = u ? '<img src="' + esc(u) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">' : '';
    return '<div class="tc-cv' + (big ? ' big' : '') + (it.category === 'book' ? ' bk' : '') + '" style="--cc:' + esc(col) + ';--cb:' + bg + '">' + svg(ICON[it.category] || ICON.generic, big ? 28 : 22) + img + '</div>';
  }
  function meta(it, full) {
    var c = S.data.cats[it.category], p = S.data.plats[it.platform], t;
    if (it.unit > 0 && it.unit !== it.minutes) {
      t = (it.unitLabel || 'هر بخش') + ' ' + dur(it.unit) + (full ? ' · کل ' + dur(it.minutes) : '');
    } else t = dur(it.minutes);
    var fa = window.AztaLang && window.AztaLang.isEn() && (it.lang || 'fa') === 'fa' ? '<span class="tc-tag">FA Audio</span>' : '';
    return fa + '<span class="tc-tag" style="color:' + esc(c.color || 'var(--ac)') + '">' + esc(c.label) + '</span><span>' + t + '</span><span>' + esc(p.name) + '</span>';
  }
  /* دکمه‌ها: اگر audio دارد «پخش» (داخل برنامه) + لینک پلتفرم؛ وگرنه فقط لینک */
  function actions(it, L) {
    var h = '';
    if (playable(it)) {
      var cur = isCur(it), pl = cur && P.playing, lb = pl ? 'مکث' : cur ? 'ادامه' : 'پخش';
      h += '<button type="button" class="tc-pb' + (cur ? ' on' : '') + '" data-tc="play" data-id="' + esc(it.id) + '" aria-label="' + lb + ': ' + esc(it.title) + '">' + svg(pl ? ICON.pause : ICON.play, 14) + '<span>' + lb + '</span></button>' +
        '<a class="tc-lk" href="' + esc(L.href) + '" target="_blank" rel="noopener noreferrer">' + esc(L.label) + svg(ICON.ext, 12) + '</a>';
    } else {
      h += '<a class="tc-lk main" href="' + esc(L.href) + '" target="_blank" rel="noopener noreferrer">' + esc(L.label) + svg(ICON.ext, 13) + '</a>';
    }
    return '<div class="tc-ac">' + h + '</div>';
  }
  function card(it, full, T) {
    var L = linkOf(it);
    if (!L.href) return '';
    return '<div class="tc-card' + (isCur(it) ? ' cur' : '') + '"><div class="tc-row">' + cover(it, true) +
      '<div class="tc-bd"><b class="tc-ti">' + esc(it.title) + '</b>' +
      (full && it.author ? '<span class="tc-au">' + esc(it.author) + '</span>' : '') +
      (full && it.desc ? '<p class="tc-ds">' + esc(it.desc) + '</p>' : '') +
      '<div class="tc-mt">' + meta(it, full) + '</div>' +
      (full && T && fits(it, T) ? '<span class="tc-fit">مناسب زمان سفر شما</span>' : '') +
      actions(it, L) + '</div></div></div>';
  }
  function chips() {
    var all = [{ id: 'all', label: 'همه' }].concat(S.data.catList);
    return '<div class="tc-chips">' + all.map(function (c) {
      return '<button class="tc-chip' + (S.cat === c.id ? ' on' : '') + '" data-tc="cat" data-id="' + esc(c.id) + '">' + esc(c.label) + '</button>';
    }).join('') + '</div>';
  }

  /* کارت فشرده برای بخش کوچک نتیجه‌ی مسیر (جلد، عنوان، دسته، مدت، پخش/لینک) */
  function mini(it) {
    var L = linkOf(it);
    if (!L.href) return '';
    var c = S.data.cats[it.category];
    var t = it.unit > 0 ? dur(it.unit) : dur(it.minutes);
    return '<div class="tc-mc' + (isCur(it) ? ' cur' : '') + '"><div class="tc-row">' + cover(it, false) +
      '<div class="tc-bd"><b class="tc-ti">' + esc(it.title) + '</b>' +
      '<div class="tc-mt"><span class="tc-tag" style="color:' + esc(c.color || 'var(--ac)') + '">' + esc(c.label) + '</span><span>' + t + '</span></div>' +
      actions(it, L) + '</div></div></div>';
  }

  /* بخش کوچک در صفحه‌ی نتیجه‌ی مسیر (بالای پنل؛ همیشه دیده می‌شود) */
  function preview(T) {
    var head = svg(ICON.audiobook, 16) + 'همراه سفر<small>مناسب ' + dur(T) + '</small>';
    if (!S.exp) {   /* پیش‌فرض بسته: فقط یک دکمه؛ پیشنهادها با لمس باز می‌شوند */
      return '<div class="tc" id="tc-slot"><button class="tc-tg" data-tc="toggle" aria-expanded="false" aria-controls="tc-body"><span class="tc-t">' + head + '</span><span class="tc-caret" aria-hidden="true">▾</span></button></div>';
    }
    var l = pickTwo(T, S.cat).map(mini).join('');
    return '<div class="tc" id="tc-slot"><button class="tc-tg" data-tc="toggle" aria-expanded="true" aria-controls="tc-body"><span class="tc-t">' + head + '</span><span class="tc-caret" aria-hidden="true">▴</span></button>' +
      '<div id="tc-body">' + chips() + (l ? '<div class="tc-g">' + l + '</div>' : '<div class="tc-empty">برای این دسته هنوز محتوایی ثبت نشده است.</div>') +
      '<div class="tc-hint">اگر در مسیر اینترنت ضعیف است، قبل از شروع سفر دانلود کنید.</div><button class="tc-all tc-pa" data-tc="all">مشاهده همه</button></div></div>';
  }

  /* ---------- فهرست کامل ---------- */
  function ensureOv() {
    if (S.ov) return S.ov;
    var el = document.createElement('div');
    el.className = 'tc-ov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'همراه سفر');
    el.innerHTML =
      '<div class="tc-ovh"><button class="tc-back" data-tc="close" aria-label="بازگشت">' + svg(ICON.back, 22) + '</button>' +
      '<div><b>همراه سفر</b><small id="tc-sub"></small></div></div>' +
      '<div class="tc-ovb"><input id="tc-q" class="tc-q" type="search" placeholder="عنوان کتاب یا موضوع را بنویسید…" autocomplete="off"><div id="tc-cc"></div><div id="tc-list"></div><div id="tc-plat"></div>' +
      '<p class="tc-note">موردهایی که دکمه‌ی «پخش» دارند همین‌جا پخش می‌شوند؛ بقیه روی پلتفرم ارائه‌دهنده باز می‌شوند.</p></div>';
    document.body.appendChild(el);
    el.querySelector('#tc-q').addEventListener('input', function (e) { S.q = e.target.value; paintList(); });
    S.ov = el;
    return el;
  }
  function paintList() {
    var ov = S.ov, T = S.T || 20, n = nz(S.q), raw = S.q.trim();
    var l = ranked(T, S.cat).filter(function (it) {
      return !n || nz([it.title, it.author, it.desc].concat(it.tags || []).join(' ')).indexOf(n) > -1;
    });
    ov.querySelector('#tc-list').innerHTML = l.map(function (it) { return card(it, true, T); }).join('') ||
      '<div class="tc-empty">' + (raw ? 'در فهرست پیدا نشد؛ از پلتفرم‌ها جست‌وجو کنید.' : 'برای این دسته هنوز محتوایی ثبت نشده است.') + '</div>';
    var box = ov.querySelector('#tc-plat');
    if (!raw) { box.innerHTML = '<div class="tc-hint">برای جست‌وجو در پلتفرم‌ها، عنوان یا موضوع را در کادر بالا بنویسید.</div>'; return; }
    var pl = S.data.platList.filter(function (p) { return S.cat === 'all' || (p.categories || []).indexOf(S.cat) > -1; });
    box.innerHTML = '<div class="tc-hint">جست‌وجوی «' + esc(raw) + '» در:</div><div class="tc-pls">' + pl.map(function (p) {
      var h = searchLink(p, raw);
      return h ? '<a class="tc-pl" href="' + esc(h) + '" target="_blank" rel="noopener noreferrer">' + esc(p.name) + svg(ICON.ext, 13) + '</a>' : '';
    }).join('') + '</div>';
  }
  function paintOv() {
    if (!S.data) return;
    var ov = ensureOv();
    ov.querySelector('#tc-sub').textContent = S.T ? 'زمان سفر شما: ' + dur(S.T) : '';
    ov.querySelector('#tc-cc').innerHTML = chips();
    paintList();
  }
  function openAll() {
    if (!S.data) return;
    S.q = ''; paintOv();
    var ov = ensureOv(); ov.querySelector('#tc-q').value = '';
    ov.querySelector('.tc-ovb').scrollTop = 0;
    S.open = true;
    requestAnimationFrame(function () { ov.classList.add('open'); });
    try { history.pushState({ tc: 1 }, ''); } catch (e) {}
  }
  function closeAll(fromPop) {
    if (!S.open) return;
    S.open = false;
    if (S.ov) S.ov.classList.remove('open');
    if (!fromPop) { try { if (history.state && history.state.tc) history.back(); } catch (e) {} }
  }

  /* ---------- پاپ‌آپ بالای صفحه هنگام «شروع مسیر» ---------- */
  function popHtml(T) {
    var l = pickTwo(T, 'all').map(mini).join('');
    if (!l) return '';
    return '<div class="tc-ph"><span class="tc-t">' + svg(ICON.audiobook, 16) + 'همراه سفر<small>مناسب ' + dur(T) + '</small></span>' +
      '<button class="tc-px" data-tc="pclose" aria-label="بستن">' + svg('<path d="M6 6l12 12M18 6L6 18"/>', 16) + '</button></div>' +
      '<div class="tc-g">' + l + '</div><button class="tc-all tc-pa" data-tc="all">مشاهده همه‌ی پیشنهادها</button>';
  }
  function placePop() {
    var el = S.pop; if (!el) return;
    var nav = document.getElementById('nav'), top = 10;
    if (nav && nav.offsetHeight && getComputedStyle(nav).display !== 'none') top = nav.getBoundingClientRect().bottom + 8;
    el.style.top = top + 'px';
  }
  function hidePop(now) {
    S.popT = 0;
    if (S.ro) { S.ro.disconnect(); S.ro = null; }
    var el = S.pop; if (!el) return;
    S.pop = null;
    if (now) { el.remove(); return; }
    el.classList.remove('on');
    setTimeout(function () { el.remove(); }, 300);
  }
  function showPop(T) {
    if (!(T > 0)) return;
    if (!S.data) { S.popT = T; return; }
    var h = popHtml(T); if (!h) return;
    hidePop(true);
    var el = document.createElement('div');
    el.className = 'tc-pop'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'همراه سفر');
    el.innerHTML = h; document.body.appendChild(el); S.pop = el; placePop();
    requestAnimationFrame(function () { el.classList.add('on'); });
    var nav = document.getElementById('nav');
    if (window.ResizeObserver && nav) { S.ro = new ResizeObserver(placePop); S.ro.observe(nav); }
  }

  function refresh() {
    var el = document.getElementById('tc-slot');
    if (el && S.T && S.data) {
      var done = false;
      try { if (typeof window.show === 'function') { window.show(); done = !!document.getElementById('tc-slot'); } } catch (e) {}
      if (!done) { el = document.getElementById('tc-slot'); if (el) el.outerHTML = preview(S.T); }
    }
    if (S.open) paintOv();
  }

  /* ---------- پخش‌کننده‌ی داخلی ---------- */
  var POS_KEY = 'azta-tc-pos';
  function posAll() { try { return JSON.parse(localStorage.getItem(POS_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function posSet(id, v) {
    try { var o = posAll(); if (v > 0) o[id] = Math.round(v); else delete o[id]; localStorage.setItem(POS_KEY, JSON.stringify(o)); } catch (e) { /* بدون ذخیره */ }
  }
  function savePos() {
    var a = P.a; if (!a || !P.it) return;
    var t = a.currentTime, d = a.duration;
    posSet(P.it.id, t > 5 && !(isFinite(d) && t > d - 8) ? t : 0);
  }
  function setSession(it) {
    if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
    try {
      var u = coverUrl(it), pn = S.data.plats[it.platform];
      navigator.mediaSession.metadata = new MediaMetadata({ title: it.title, artist: it.author || (pn && pn.name) || '', album: 'همراه سفر · AztA', artwork: u ? [{ src: u, sizes: '512x512' }] : [] });
      var set = function (k, f) { try { navigator.mediaSession.setActionHandler(k, f); } catch (e) { /* پشتیبانی نمی‌شود */ } };
      set('play', function () { P.a && P.a.play(); });
      set('pause', function () { P.a && P.a.pause(); });
      set('seekbackward', function () { skip(-15); });
      set('seekforward', function () { skip(15); });
      set('seekto', function (d) { if (P.a && d && isFinite(d.seekTime)) P.a.currentTime = d.seekTime; });
    } catch (e) { /* ignore */ }
  }
  function ensureAudio() {
    if (P.a) return P.a;
    var a = new Audio(); a.preload = 'none'; a.setAttribute('playsinline', ''); P.a = a;
    a.addEventListener('play', function () { P.playing = true; P.err = false; barUpdate(); refresh(); });
    a.addEventListener('pause', function () { P.playing = false; savePos(); barUpdate(); refresh(); });
    a.addEventListener('playing', function () { P.wait = false; barUpdate(); });
    a.addEventListener('waiting', function () { P.wait = true; barUpdate(); });
    a.addEventListener('durationchange', barUpdate);
    a.addEventListener('timeupdate', function () {
      barUpdate();
      var n = Date.now(); if (n - P.sv > 4000) { P.sv = n; savePos(); }
    });
    a.addEventListener('ended', function () { P.playing = false; if (P.it) posSet(P.it.id, 0); barUpdate(); refresh(); });
    a.addEventListener('error', function () { if (!a.getAttribute('src')) return; P.err = true; P.playing = false; P.wait = false; barUpdate(); refresh(); });
    addEventListener('pagehide', savePos);
    return a;
  }
  function ensureBar() {
    if (P.el) return P.el;
    var el = document.createElement('div');
    el.className = 'tc-bar'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'پخش‌کننده‌ی همراه سفر');
    el.innerHTML =
      '<div class="tc-b1"><div id="tc-bc"></div><div class="tc-bd"><b class="tc-ti" id="tc-bt"></b><span class="tc-st" id="tc-bs" aria-live="polite"></span></div>' +
      '<button type="button" class="tc-x" data-tc="stop" aria-label="بستن پخش‌کننده">' + svg(ICON.close, 16) + '</button></div>' +
      '<div class="tc-b2"><button type="button" class="tc-cb" data-tc="back" aria-label="۱۵ ثانیه عقب">' + svg(ICON.back15, 22) + '</button>' +
      '<button type="button" class="tc-cb main" id="tc-bp" data-tc="tp"></button>' +
      '<button type="button" class="tc-cb" data-tc="fwd" aria-label="۱۵ ثانیه جلو">' + svg(ICON.fwd15, 22) + '</button>' +
      '<div class="tc-pg"><input id="tc-rg" class="tc-rg" type="range" min="0" max="100" step="1" value="0" aria-label="موقعیت پخش"><div class="tc-tm"><span id="tc-c">۰:۰۰</span><span id="tc-d">۰:۰۰</span></div></div></div>';
    document.body.appendChild(el);
    var rg = el.querySelector('#tc-rg');
    rg.addEventListener('input', function () { P.drag = true; el.querySelector('#tc-c').textContent = fmt(+rg.value); });
    rg.addEventListener('change', function () { P.drag = false; try { P.a.currentTime = +rg.value; } catch (e) { /* ignore */ } });
    P.el = el;
    return el;
  }
  function barUpdate() {
    var el = P.el, a = P.a; if (!el || !a || !P.it) return;
    var it = P.it, pn = S.data.plats[it.platform], d = a.duration, fin = isFinite(d) && d > 0;
    var st = P.err ? 'پخش نشد؛ اینترنت یا لینک را بررسی کنید' : P.wait && P.playing ? 'در حال بارگذاری…' : (P.playing ? 'در حال پخش' : 'مکث') + (pn ? ' · ' + pn.name : '');
    el.querySelector('#tc-bt').textContent = it.title;
    el.querySelector('#tc-bs').textContent = st;
    el.querySelector('#tc-bp').innerHTML = svg(P.playing ? ICON.pause : ICON.play, 22);
    el.querySelector('#tc-bp').setAttribute('aria-label', P.playing ? 'مکث' : 'پخش');
    var rg = el.querySelector('#tc-rg'); rg.disabled = !fin;
    if (fin) rg.max = Math.floor(d);
    if (!P.drag) { rg.value = a.currentTime || 0; el.querySelector('#tc-c').textContent = fmt(a.currentTime); }
    el.querySelector('#tc-d').textContent = fin ? fmt(d) : '';
  }
  function layoutBar(on) {
    document.body.classList.toggle('tc-on', !!on);
    requestAnimationFrame(function () {
      document.documentElement.style.setProperty('--tcb', (on ? barH() : 0) + 'px');
      try { if (window.AztaApp && window.AztaApp.resnap) window.AztaApp.resnap(); } catch (e) { /* ignore */ }
    });
  }
  function barH() { return P.el && P.el.classList.contains('on') ? Math.max(0, Math.round(innerHeight - P.el.getBoundingClientRect().top)) : 0; }
  function skip(d) { var a = P.a; if (!a) return; try { a.currentTime = Math.max(0, Math.min(isFinite(a.duration) ? a.duration : 1e9, a.currentTime + d)); } catch (e) { /* ignore */ } }
  function togglePlay() { var a = P.a; if (!a || !P.it) return; if (a.paused) { var r = a.play(); if (r && r.catch) r.catch(function () {}); } else a.pause(); }
  function playItem(id) {
    var it = byId(id); if (!playable(it)) return;
    var a = ensureAudio();
    if (isCur(it)) { togglePlay(); return; }
    savePos();
    P.it = it; P.err = false; P.wait = true; P.playing = false;
    var pos = posAll()[it.id] || 0;
    a.src = safeUrl(it.audio);
    if (pos > 5) { var once = function () { a.removeEventListener('loadedmetadata', once); try { a.currentTime = pos; } catch (e) { /* ignore */ } }; a.addEventListener('loadedmetadata', once); }
    var el = ensureBar(); el.querySelector('#tc-bc').innerHTML = cover(it, false);
    el.classList.add('on'); layoutBar(true); barUpdate(); setSession(it);
    var r = a.play();
    if (r && r.catch) r.catch(function (e) { if (e && e.name === 'AbortError') return; P.err = true; P.wait = false; barUpdate(); refresh(); });
    refresh();
  }
  function stopPlay() {
    var a = P.a; if (a) { savePos(); try { a.pause(); a.removeAttribute('src'); a.load(); } catch (e) { /* ignore */ } }
    P.it = null; P.playing = false; P.err = false; P.wait = false;
    if (P.el) P.el.classList.remove('on');
    try { if ('mediaSession' in navigator) navigator.mediaSession.metadata = null; } catch (e) { /* ignore */ }
    layoutBar(false); refresh();
  }

  /* ---------- رویدادها ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-tc]');
    if (!b) return;
    var a = b.dataset.tc;
    if (a === 'toggle') { S.exp = !S.exp; refresh(); if (S.exp && window.AztaApp && window.AztaApp.full) { try { window.AztaApp.full(); } catch (e) {} } }
    else if (a === 'cat') { S.cat = b.dataset.id; refresh(); }
    else if (a === 'pclose') hidePop(false);
    else if (a === 'all') { hidePop(false); openAll(); }
    else if (a === 'close') closeAll(false);
    else if (a === 'play') playItem(b.dataset.id);
    else if (a === 'tp') togglePlay();
    else if (a === 'back') skip(-15);
    else if (a === 'fwd') skip(15);
    else if (a === 'stop') stopPlay();
  });
  /* CSP برنامه رویداد inline (onerror) را مسدود می‌کند؛ پس تصویر خراب را اینجا برمی‌داریم و کاشی ساده می‌ماند */
  document.addEventListener('error', function (e) {
    var t = e.target; if (t && t.tagName === 'IMG' && t.closest && t.closest('.tc-cv')) t.remove();
  }, true);
  window.addEventListener('popstate', function () { closeAll(true); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAll(false); });

  /* ---------- استایل (هماهنگ با متغیرهای AztA) ---------- */
  var css = document.createElement('style');
  css.textContent = [
    /* جعبه‌ی همراه سفر */
    '.tc{margin:0 0 14px;padding:12px;border-radius:var(--r2,16px);background:var(--f1);border:1px solid var(--bd)}',
    '.tc-tg{display:flex;width:100%;align-items:center;justify-content:space-between;gap:8px;background:none;color:inherit;padding:2px;min-height:40px}',
    '.tc-caret{color:var(--mu);font-size:14px;flex:none}',
    '.tc-t{display:flex;align-items:center;gap:6px;font-weight:800;font-size:14.5px;min-width:0}.tc-t svg{color:var(--ac);flex:none}',
    '.tc-t small{font-weight:500;color:var(--mu);font-size:11px;margin-inline-start:6px;white-space:nowrap}',
    '.tc-chips{display:flex;gap:6px;margin:10px 0 12px}',
    '.tc-chip{flex:1 1 0;min-width:0;padding:8px 4px;border-radius:99px;background:var(--f1);font-size:12px;font-weight:600;color:var(--mu);text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.tc .tc-chip{background:var(--f2)}.tc-chip.on,.tc .tc-chip.on{background:var(--ac);color:var(--ac2)}',
    '.tc-g{display:flex;flex-direction:column;gap:10px}',
    '.tc-all{display:block;width:100%;margin:12px 0 0;padding:11px 8px;text-align:center;border-radius:var(--r1,12px);background:var(--f2);color:var(--ac);font-weight:700;font-size:12.5px}',
    '.tc-empty,.tc-hint{color:var(--mu);font-size:12.5px;line-height:1.9;padding:8px 2px}',
    '.tc-hint{margin-top:10px;padding:0 2px}',
    /* کارت: جلد + متن + دکمه‌ها */
    '.tc-mc,.tc-card{min-width:0;padding:10px;border-radius:var(--r1,12px);background:var(--f2);color:inherit;border:1px solid transparent}',
    '.tc-card{background:var(--f1);margin-top:10px}.tc-mc.cur,.tc-card.cur{border-color:var(--ac)}',
    '.tc-row{display:flex;gap:12px;align-items:flex-start;min-width:0}',
    '.tc-cv{position:relative;flex:none;width:64px;height:64px;border-radius:10px;display:flex;align-items:center;justify-content:center;color:var(--cc,var(--ac));background:var(--cb,var(--f2));border:1px solid var(--bd);overflow:hidden}',
    '.tc-cv.bk{height:92px}.tc-cv.big{width:76px;height:76px}.tc-cv.big.bk{height:112px}',
    '.tc-cv img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:var(--bg)}',
    '.tc-bd{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}',
    '.tc-ti{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font-size:13.5px;line-height:1.6;font-weight:700}',
    '.tc-ov .tc-ti{-webkit-line-clamp:3}',
    '.tc-au{color:var(--mu);font-size:11.5px}',
    '.tc-ds{margin:2px 0 0;color:var(--mu);font-size:12px;line-height:1.8}',
    '.tc-mt{display:flex;flex-wrap:wrap;gap:2px 8px;font-size:11px;color:var(--mu)}.tc-tag{font-weight:700}',
    '.tc-fit{align-self:flex-start;padding:2px 8px;border-radius:99px;background:var(--ac);color:var(--ac2);font-size:10.5px;font-weight:700}',
    '.tc-ac{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin-top:6px}',
    '.tc-pb{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:36px;min-width:84px;padding:0 16px;border-radius:99px;background:var(--ac);color:var(--ac2);font-size:12.5px;font-weight:800}',
    '.tc-pb svg{flex:none}.tc-pb:active{filter:brightness(.92)}',
    '.tc-lk{display:inline-flex;align-items:center;gap:4px;min-height:36px;color:var(--ac);font-size:12px;font-weight:700;text-decoration:none}',
    '.tc-lk.main{padding:0 14px;border-radius:99px;border:1px solid var(--ac)}',
    /* پخش‌کننده */
    '.tc-bar{position:fixed;z-index:30;inset-inline:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));display:none;flex-direction:column;gap:10px;padding:12px;border-radius:var(--r2,16px);background:var(--p);color:var(--tx);border:1px solid var(--bd);box-shadow:var(--sh,0 10px 34px #0007);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}',
    '.tc-bar.on{display:flex}',
    '.tc-b1,.tc-b2{display:flex;align-items:center;gap:10px;min-width:0}',
    '.tc-b1 .tc-cv{width:44px;height:44px;border-radius:9px}.tc-b1 .tc-cv.bk{height:60px}',
    '.tc-b1 .tc-bd{gap:0}.tc-b1 .tc-ti{-webkit-line-clamp:1}',
    '.tc-st{color:var(--mu);font-size:11.5px;line-height:1.7}',
    '.tc-x{flex:none;width:36px;height:36px;border-radius:11px;background:var(--f2);color:var(--mu);display:flex;align-items:center;justify-content:center}',
    '.tc-cb{flex:none;width:40px;height:40px;border-radius:50%;background:var(--f2);color:var(--tx);display:flex;align-items:center;justify-content:center}',
    '.tc-cb.main{width:48px;height:48px;background:var(--ac);color:var(--ac2)}',
    '.tc-pg{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;padding-inline-start:4px}',
    '.tc-rg{width:100%;margin:0;height:24px;accent-color:var(--ac);background:none}',
    '.tc-tm{display:flex;justify-content:space-between;font-size:10.5px;color:var(--mu);font-variant-numeric:tabular-nums}',
    /* جا برای پخش‌کننده زیر پنل و فهرست */
    '.tc-on #sheet.full>#sc{padding-bottom:calc(var(--tcb,120px) + 16px)!important}',
    '.tc-on .tc-ovb{padding-bottom:calc(var(--tcb,120px) + 16px)!important}',
    /* پاپ‌آپ (قدیمی) */
    '.tc-pop{position:absolute;inset-inline:10px;z-index:9;padding:12px;border-radius:18px;background:var(--p);border:1px solid var(--bd);box-shadow:0 8px 30px #0006;color:var(--tx);opacity:0;transform:translateY(-14px);transition:opacity .3s,transform .3s}.tc-pop.on{opacity:1;transform:none}',
    '.tc-ph{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}',
    '.tc-px{width:30px;height:30px;border-radius:10px;background:var(--f1);display:flex;align-items:center;justify-content:center;color:var(--mu)}',
    /* فهرست کامل */
    '.tc-ov{position:absolute;inset:0;z-index:25;background:var(--bg);color:var(--tx);display:flex;flex-direction:column;transform:translateY(100%);transition:transform .3s cubic-bezier(.2,.8,.2,1);visibility:hidden}',
    '.tc-ov.open{transform:none;visibility:visible}',
    '.tc-ovh{flex:none;display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top,0px)) 14px 10px;border-bottom:1px solid var(--bd)}',
    '.tc-ovh b{display:block;font-size:17px}.tc-ovh small{color:var(--mu);font-size:12px}',
    '.tc-back{width:38px;height:38px;border-radius:12px;background:var(--f1);display:flex;align-items:center;justify-content:center}',
    '.tc-ovb{flex:1;min-height:0;overflow:auto;padding:12px 14px calc(18px + env(safe-area-inset-bottom,0px));overscroll-behavior:contain}',
    '.tc-ov .tc-chips{margin:0 0 4px}',
    '.tc-q{width:100%;height:44px;padding:0 14px;border-radius:14px;border:1px solid var(--bd);background:var(--f1);outline:0;margin-bottom:12px}.tc-q::placeholder{color:var(--mu)}',
    '.tc-pls{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}',
    '.tc-pl{display:inline-flex;align-items:center;gap:6px;padding:10px 14px;border-radius:12px;background:var(--f2);color:inherit;text-decoration:none;font-size:12.5px;font-weight:600}',
    '.tc-note{color:var(--mu);font-size:11px;line-height:1.8;margin:16px 0 0;text-align:center}'
  ].join('');
  document.head.appendChild(css);

  /* ---------- API عمومی ---------- */
  window.Companion = {
    /** HTML بخش «همراه سفر» برای مدت سفر (دقیقه). اگر داده هنوز نرسیده باشد رشته‌ی خالی برمی‌گرداند و پس از رسیدن، نتیجه دوباره رسم می‌شود. */
    html: function (minutes) {
      S.T = minutes;
      if (!S.data) { S.pending = true; return ''; }
      if (!S.data.items.length || !(minutes > 0)) return '';
      return preview(minutes);
    },
    popup: showPop,
    hidePopup: function () { hidePop(false); },
    open: openAll,
    play: playItem,
    stop: stopPlay,
    barH: barH,
    reload: load
  };

  load();
})();
