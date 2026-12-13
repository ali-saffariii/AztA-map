/* AztA — «همراه سفر» (ماژول مستقل)
 * - بدون API، بدون بک‌اند؛ داده از companion-data.json خوانده می‌شود.
 * - هیچ محتوایی پخش یا دانلود نمی‌شود؛ فقط لینک مستقیم یا لینک جست‌وجوی پلتفرم.
 * - اتصال به برنامه‌ی اصلی: Companion.html(minutes) در نتیجه‌ی مسیر.
 */
(function () {
  'use strict';

  var SRC = document.currentScript && document.currentScript.src;
  var DATA_URL = SRC ? new URL('companion-data.json', SRC).href : 'companion-data.json';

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
    ext: '<path d="M7 17L17 7M9 7h8v8"/>'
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
  function cover(it, big) {
    var c = S.data.cats[it.category], col = (c && c.color) || '#D9A441';
    var img = it.cover && safeUrl(it.cover) ? '<img src="' + esc(safeUrl(it.cover)) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : '';
    return '<div class="tc-cv' + (big ? ' big' : '') + '" style="background:linear-gradient(150deg,' + esc(col) + ',#17120E 130%)">' + svg(ICON[it.category] || ICON.generic, big ? 28 : 22) + img + '</div>';
  }
  function meta(it, full) {
    var c = S.data.cats[it.category], p = S.data.plats[it.platform], t;
    if (it.unit > 0 && it.unit !== it.minutes) {
      t = (it.unitLabel || 'هر بخش') + ' ' + dur(it.unit) + (full ? ' · کل ' + dur(it.minutes) : '');
    } else t = dur(it.minutes);
    return '<span class="tc-tag" style="color:' + esc(c.color || 'var(--ac)') + '">' + esc(c.label) + '</span><span>' + t + '</span><span>' + esc(p.name) + '</span>';
  }
  function card(it, full, T) {
    var L = linkOf(it);
    if (!L.href) return '';
    return '<a class="tc-card" href="' + esc(L.href) + '" target="_blank" rel="noopener noreferrer">' +
      cover(it, full) +
      '<div class="tc-bd"><b class="tc-ti">' + esc(it.title) + '</b>' +
      (full && it.author ? '<span class="tc-au">' + esc(it.author) + '</span>' : '') +
      (full && it.desc ? '<p class="tc-ds">' + esc(it.desc) + '</p>' : '') +
      '<div class="tc-mt">' + meta(it, full) + '</div>' +
      (full && T && fits(it, T) ? '<span class="tc-fit">مناسب زمان سفر شما</span>' : '') +
      '</div><span class="tc-go">' + esc(full ? L.label : L.short) + svg(ICON.ext, 14) + '</span></a>';
  }
  function chips() {
    var all = [{ id: 'all', label: 'همه' }].concat(S.data.catList);
    return '<div class="tc-chips">' + all.map(function (c) {
      return '<button class="tc-chip' + (S.cat === c.id ? ' on' : '') + '" data-tc="cat" data-id="' + esc(c.id) + '">' + esc(c.label) + '</button>';
    }).join('') + '</div>';
  }

  /* کارت فشرده برای بخش کوچک نتیجه‌ی مسیر (جلد، عنوان، دسته، مدت، پلتفرم) */
  function mini(it) {
    var L = linkOf(it);
    if (!L.href) return '';
    var c = S.data.cats[it.category];
    var t = it.unit > 0 ? dur(it.unit) : dur(it.minutes);
    return '<a class="tc-mc" href="' + esc(L.href) + '" target="_blank" rel="noopener noreferrer">' + cover(it, false) +
      '<div class="tc-bd"><b class="tc-ti">' + esc(it.title) + '</b>' +
      '<div class="tc-mt"><span class="tc-tag" style="color:' + esc(c.color || 'var(--ac)') + '">' + esc(c.label) + '</span><span>' + t + '</span></div>' +
      '<span class="tc-pf">' + esc(L.label) + svg(ICON.ext, 11) + '</span></div></a>';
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
      '<p class="tc-note">محتوا روی پلتفرم‌های ارائه‌دهنده باز می‌شود. AztA چیزی پخش یا دانلود نمی‌کند.</p></div>';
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
  });
  window.addEventListener('popstate', function () { closeAll(true); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAll(false); });

  /* ---------- استایل (هماهنگ با متغیرهای AztA) ---------- */
  var css = document.createElement('style');
  css.textContent =
    '.tc{margin:8px 0 2px;padding:10px;border-radius:16px;background:var(--f1)}' +
    '.tc-tg{display:flex;width:100%;align-items:center;justify-content:space-between;background:none;color:inherit;padding:2px}.tc-caret{color:var(--mu);font-size:14px}.tc-pa{display:block;margin:8px auto 0}' +
    '.tc-h{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}' +
    '.tc-t{display:flex;align-items:center;gap:6px;font-weight:800;font-size:14.5px}.tc-t svg{color:var(--ac)}' +
    '.tc-all{color:var(--ac);font-weight:700;font-size:12.5px;padding:6px 4px}' +
    '.tc-s{color:var(--mu);font-size:11.5px;margin-bottom:8px}' +
    '.tc-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}' +
    '.tc-chip{padding:5px 11px;border-radius:99px;background:var(--f1);font-size:12px;font-weight:600;color:var(--mu)}' +
    '.tc .tc-chip{background:var(--f2)}.tc-chip.on,.tc .tc-chip.on{background:var(--ac);color:var(--ac2)}' +
    '.tc-card{display:flex;align-items:center;gap:10px;padding:8px;margin-top:6px;border-radius:14px;background:var(--f1);color:inherit;text-decoration:none}' +
    '.tc .tc-card{background:var(--f2)}.tc-card:active{opacity:.75}' +
    '.tc-cv{position:relative;width:44px;height:60px;flex:none;border-radius:8px;display:flex;align-items:center;justify-content:center;color:#ffffffcc;overflow:hidden;box-shadow:0 3px 10px #0004}' +
    '.tc-cv.big{width:62px;height:86px;border-radius:10px}' +
    '.tc-cv img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}' +
    '.tc-bd{flex:1;min-width:0}.tc-ti{display:block;font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.tc-ov .tc-ti{white-space:normal}' +
    '.tc-ov .tc-card{flex-wrap:wrap}.tc-ov .tc-bd{flex:1 1 calc(100% - 84px)}.tc-ov .tc-go{flex:1 1 100%;justify-content:center;padding:9px 10px}' +
    '.tc-au{display:block;color:var(--mu);font-size:11.5px;margin-top:1px}' +
    '.tc-ds{margin:4px 0 0;color:var(--mu);font-size:12px;line-height:1.7}' +
    '.tc-mt{display:flex;flex-wrap:wrap;gap:2px 8px;margin-top:3px;font-size:11px;color:var(--mu)}.tc-tag{font-weight:700}' +
    '.tc-fit{display:inline-block;margin-top:5px;padding:2px 8px;border-radius:99px;background:var(--ac);color:var(--ac2);font-size:10.5px;font-weight:700}' +
    '.tc-go{display:flex;align-items:center;gap:4px;flex:none;align-self:flex-end;padding:6px 10px;border-radius:10px;background:var(--ac);color:var(--ac2);font-size:11px;font-weight:700;white-space:nowrap}' +
    '.tc:not(.x) .tc-card .tc-go{align-self:center}' +
    '.tc-t small{font-weight:500;color:var(--mu);font-size:11px;margin-inline-start:6px}' +
    '.tc .tc-chips{flex-wrap:nowrap;gap:4px;margin-bottom:7px}' +
    '.tc .tc-chip{flex:1 1 0;min-width:0;padding:5px 2px;font-size:11.5px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.tc-g{display:grid;grid-template-columns:1fr 1fr;gap:6px}' +
    '.tc-mc{display:flex;align-items:center;gap:8px;min-width:0;padding:6px;border-radius:13px;background:var(--f2);color:inherit;text-decoration:none}.tc-mc:active{opacity:.75}' +
    '.tc-mc .tc-cv{width:34px;height:48px;border-radius:7px}' +
    '.tc-mc .tc-ti{font-size:12.5px}.tc-mc .tc-mt{margin-top:2px}' +
    '.tc-pf{display:flex;align-items:center;gap:3px;margin-top:3px;color:var(--ac);font-size:10.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.tc-pop{position:absolute;inset-inline:10px;z-index:9;padding:10px;border-radius:18px;background:var(--p);border:1px solid var(--bd);box-shadow:0 8px 30px #0006;color:var(--tx);opacity:0;transform:translateY(-14px);transition:opacity .3s,transform .3s}.tc-pop.on{opacity:1;transform:none}' +
    '.tc-ph{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}' +
    '.tc-px{width:30px;height:30px;border-radius:10px;background:var(--f1);display:flex;align-items:center;justify-content:center;color:var(--mu)}' +
    '.tc-pa{display:block;width:100%;margin-top:6px;padding:8px;text-align:center;border-radius:10px;background:var(--f1)}' +
    '.tc-empty,.tc-hint{color:var(--mu);font-size:12.5px;line-height:1.9;padding:8px 2px}' +
    '.tc-ov{position:absolute;inset:0;z-index:25;background:var(--bg);color:var(--tx);display:flex;flex-direction:column;transform:translateY(100%);transition:transform .3s cubic-bezier(.2,.8,.2,1);visibility:hidden}' +
    '.tc-ov.open{transform:none;visibility:visible}' +
    '.tc-ovh{flex:none;display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top,0px)) 14px 10px;border-bottom:1px solid var(--bd)}' +
    '.tc-ovh b{display:block;font-size:17px}.tc-ovh small{color:var(--mu);font-size:12px}' +
    '.tc-back{width:38px;height:38px;border-radius:12px;background:var(--f1);display:flex;align-items:center;justify-content:center}' +
    '.tc-ovb{flex:1;min-height:0;overflow:auto;padding:12px 14px calc(18px + env(safe-area-inset-bottom,0px));overscroll-behavior:contain}' +
    '.tc-q{width:100%;height:44px;padding:0 14px;border-radius:14px;border:1px solid var(--bd);background:var(--f1);outline:0;margin-bottom:10px}.tc-q::placeholder{color:var(--mu)}' +
    '.tc-pls{display:flex;flex-wrap:wrap;gap:8px;margin-top:2px}' +
    '.tc-pl{display:inline-flex;align-items:center;gap:6px;padding:9px 13px;border-radius:12px;background:var(--f2);color:inherit;text-decoration:none;font-size:12.5px;font-weight:600}' +
    '.tc-note{color:var(--mu);font-size:11px;line-height:1.8;margin:16px 0 0;text-align:center}';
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
    reload: load
  };

  load();
})();
