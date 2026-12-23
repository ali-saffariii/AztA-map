/* مکان‌های اطراف از OpenStreetMap: دسته‌ها، فهم اسم دسته در جمله و جست‌وجوی نزدیک‌ترین‌ها.
   نوار مکان‌ها و دستیار هر دو از همین فایل استفاده می‌کنند. */
(function (root) {
  'use strict';
  const am = (v) => `["amenity"="${v}"]`, shop = (v) => `["shop"~"^(${v})$"]`, tour = (v) => `["tourism"~"^(${v})$"]`, nm = (v) => `["name"~"${v}"]`;
  const G = {
    'خوراکی': { 'رستوران': [am('restaurant')], 'فست‌فود': [am('fast_food')], 'کافه': [am('cafe')], 'آبمیوه و بستنی': [am('ice_cream'), shop('ice_cream|beverages'), nm('آبمیوه|آب میوه|بستنی')], 'طباخی': [nm('طباخی|کله ?پاچه')], 'کترینگ': ['["craft"="caterer"]', nm('کترینگ|تهیه ?غذا')], 'شیرینی‌فروشی': [shop('confectionery|pastry'), nm('قنادی|شیرینی')], 'نانوایی': [shop('bakery'), nm('نانوایی')] },
    'خرید': { 'سوپرمارکت': [shop('supermarket|convenience')], 'میوه‌فروشی': [shop('greengrocer')], 'تره‌بار': [nm('تره ?بار')], 'آجیل و خشکبار': [shop('nuts|dried_fruit'), nm('آجیل|خشکبار')], 'عمده‌فروشی': [shop('wholesale'), nm('عمده|کل ?فروشی')], 'بازار': [am('marketplace'), nm('^بازار')], 'مرکز خرید': [shop('mall|department_store')], 'خشکشویی': [shop('laundry|dry_cleaning'), nm('خشکشویی')] },
    'تفریح': { 'پارک': ['["leisure"="park"]'], 'سینما': [am('cinema')], 'تئاتر': [am('theatre')], 'موزه': [tour('museum')], 'مکان تاریخی': ['["historic"]["name"]'], 'شهربازی': [tour('theme_park'), nm('شهر ?بازی')] },
    'سلامت': { 'داروخانه': [am('pharmacy')], 'بیمارستان': [am('hospital')], 'درمانگاه و کلینیک': [am('clinic')], 'مطب دکتر': [am('doctors')], 'دندانپزشکی': [am('dentist')], 'دامپزشکی': [am('veterinary')], 'روانشناسی': ['["healthcare"~"psycho"]', nm('روان ?شناس|روان ?پزشک')] },
    'خودرو': { 'پمپ بنزین': [am('fuel')], 'پمپ گاز': [am('fuel') + '["fuel:cng"="yes"]', am('fuel') + nm('CNG|گاز')], 'پارکینگ': [am('parking') + '["access"!="private"]'], 'کارواش': [am('car_wash')], 'تعمیرگاه': [shop('car_repair')], 'لوازم یدکی': [shop('car_parts')], 'نمایشگاه خودرو': [shop('car')] },
    'خدمات و سفر': { 'سرویس بهداشتی': [am('toilets')], 'بانک': [am('bank')], 'خودپرداز': [am('atm')], 'مسجد': [am('place_of_worship') + '["religion"="muslim"]'], 'ایستگاه تاکسی': [am('taxi')], 'راه‌آهن': ['["railway"="station"]["station"!="subway"]'], 'فرودگاه': ['["aeroway"="aerodrome"]'], 'هتل': [tour('hotel')], 'اقامتگاه': [tour('guest_house|hostel|motel|apartment')] },
  };
  const ALL = Object.assign({}, ...Object.values(G));
  const HOSTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
  const RADII = [1500, 5000, 15000], LIMIT = 1000, STORE = 'azta.poi', KEEP = 20;

  /* نام‌های دیگر هر دسته (فارسی محاوره‌ای و انگلیسی) */
  const SYN = {
    'رستوران': 'restaurant', 'فست‌فود': 'فست فود|fast food', 'کافه': 'کافی شاپ|cafe|coffee shop', 'آبمیوه و بستنی': 'آبمیوه|آبمیوه فروشی|بستنی|بستنی فروشی|ice cream',
    'طباخی': 'کله پزی|کله پاچه', 'شیرینی‌فروشی': 'شیرینی فروشی|قنادی|pastry', 'نانوایی': 'نونوایی|نانوا|bakery',
    'سوپرمارکت': 'سوپر مارکت|سوپر|سوپری|بقالی|supermarket|grocery|grocery store', 'میوه‌فروشی': 'میوه فروشی|greengrocer', 'تره‌بار': 'تره بار|میدان تره بار',
    'خشکشویی': 'خشک شویی|laundry', 'مرکز خرید': 'پاساژ|mall', 'پارک': 'بوستان|park', 'سینما': 'cinema|movie theater', 'تئاتر': 'theatre|theater', 'موزه': 'museum', 'شهربازی': 'شهر بازی|amusement park',
    'داروخانه': 'دارو خانه|pharmacy|drugstore', 'بیمارستان': 'hospital', 'درمانگاه و کلینیک': 'درمانگاه|کلینیک|clinic', 'مطب دکتر': 'دکتر|مطب|doctor', 'دندانپزشکی': 'دندان پزشکی|دندانپزشک|dentist', 'دامپزشکی': 'دامپزشک|vet',
    'پمپ بنزین': 'پمپ بنزینی|بنزین|جایگاه سوخت|gas station|fuel station|petrol station', 'پمپ گاز': 'جایگاه گاز|cng', 'پارکینگ': 'parking', 'کارواش': 'کار واش|car wash', 'تعمیرگاه': 'مکانیکی|تعمیرگاه ماشین|car repair',
    'سرویس بهداشتی': 'دستشویی|توالت|سرویس|wc|toilet|toilets|restroom', 'بانک': 'bank', 'خودپرداز': 'عابر بانک|عابربانک|atm', 'مسجد': 'mosque', 'ایستگاه تاکسی': 'تاکسی|taxi', 'راه‌آهن': 'راه آهن|railway station', 'فرودگاه': 'airport', 'هتل': 'hotel', 'اقامتگاه': 'مهمانسرا|مسافرخانه|hostel',
  };

  const clean = (t) => String(t || '').toLowerCase().replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/آ/g, 'ا').replace(/[\u200c\u200f\u200e]/g, ' ').replace(/[؟?!.،,؛:«»"']/g, ' ').replace(/\s+/g, ' ').trim();
  const WORDS = {};
  Object.keys(ALL).forEach((name) => [name].concat((SYN[name] || '').split('|')).forEach((w) => { if (w) WORDS[clean(w)] = name; }));

  const phrases = (list) => new RegExp('(^| )(?:' + list.split('|').map(clean).join('|') + ')(?= |$)', 'g');
  const NEAR = phrases('نزدیک ترین|نزدیکترین|نزدیک من|اطراف من|دور و بر من|این نزدیکی|این اطراف|همین اطراف|نزدیک|اطراف|nearest|closest|near me|nearby|around me|around here');
  const NOISE = phrases('کجاست|کجاس|کجا|هست|هستش|داریم|دارم|کو|یک|یه|من|ما|به|تا|مسیر|برم|بریم|ببر|منو|رو|را|میخوام|می خوام|می خواهم|دنبال|می گردم|میگردم|پیدا کن|نشان بده|نشون بده|لطفا|اینجا|هایی|های|ها|where|is|are|there|the|a|an|find|show|me|route|to|please|i need|take');

  /* فقط وقتی کل جمله (بعد از حذف کلمه‌های اضافه) دقیقاً اسم یک دسته باشد؛ «پارک ملت» اسم یک جای مشخص است، نه دسته. */
  function detect(text) {
    const s = clean(text), rest = s.replace(NEAR, ' ').replace(NOISE, ' ').replace(/\s+/g, ' ').trim();
    return WORDS[rest] || null;
  }

  const meters = (a, b) => Math.hypot((a.lat - b.lat) * 111320, (a.lon - b.lon) * 111320 * Math.cos(a.lat * Math.PI / 180));
  const sortFrom = (list, at) => list.map((p) => Object.assign({}, p, { d: Math.round(meters(at, { lat: p.la, lon: p.lo })) })).sort((a, b) => a.d - b.d);
  const query = (name, at, r) => `[out:json][timeout:20];(${ALL[name].map((f) => `nwr${f}(around:${r},${at.lat.toFixed(5)},${at.lon.toFixed(5)});`).join('')});out center ${LIMIT};`;

  const read = () => { try { return JSON.parse(root.localStorage.getItem(STORE)) || []; } catch (e) { return []; } };
  const save = (entry) => { try { const rest = read().filter((x) => !(x.name === entry.name && meters(x.at, entry.at) < 500)); root.localStorage.setItem(STORE, JSON.stringify([entry].concat(rest).slice(0, KEEP))); } catch (e) { /* حافظه در دسترس نیست */ } };

  async function ask(q, name, fetcher) {
    for (const url of HOSTS) {
      try {
        const r = await fetcher(url, { method: 'POST', body: new URLSearchParams({ data: q }), signal: AbortSignal.timeout(22000) });
        if (!r.ok) continue;
        const j = await r.json();
        /* سرور شلوغ با کد ۲۰۰، فهرست ناقص یا خالی و یک remark خطا برمی‌گرداند */
        if (j.remark && /error|timed out|memory/i.test(j.remark)) continue;
        return j.elements.map((e) => ({ n: (e.tags && (e.tags['name:fa'] || e.tags.name)) || name, la: e.lat ?? e.center?.lat, lo: e.lon ?? e.center?.lon })).filter((p) => p.la != null);
      } catch (e) { /* سرور بعدی */ }
    }
    throw new Error('overpass');
  }

  /* نزدیک‌ترین‌ها به نقطه‌ی at: شعاع کم‌کم بزرگ می‌شود. بدون اینترنت، نتیجه‌ی ذخیره‌شده‌ی همان حوالی. */
  /* بسته‌ی مکان‌های داخل اپ (tools/fetch-pois.mjs). اگر نباشد یا ناقص باشد، مثل قبل آنلاین می‌گردیم. */
  let pack = null;
  const setPack = (p) => { pack = p && p.schema === 1 && p.cats && Array.isArray(p.bbox) ? p : null; };
  function fromPack(name, at) {
    if (!pack || !pack.cats[name]) return null;
    const [s, w, n, e] = pack.bbox;
    if (at.lat < s || at.lat > n || at.lon < w || at.lon > e) return null;
    const list = sortFrom(pack.cats[name].map(([la, lo, nm]) => ({ n: nm || name, la, lo })), at).filter((p) => p.d <= RADII[RADII.length - 1]).slice(0, 80);
    return list.length ? { list, radius: 0, saved: 0, pack: pack.generated } : null;
  }

  /* فاصله‌ی پیاده‌ی واقعی برای چند نتیجه‌ی اول (سرویس table از OSRM). اگر نشد، همان خط مستقیم می‌ماند. */
  async function walk(res, at, base, fetcher) {
    const head = res.list.slice(0, 10);
    if (!base || !head.length) return res;
    try {
      const pts = [at].concat(head.map((p) => ({ lat: p.la, lon: p.lo }))).map((p) => `${p.lon.toFixed(6)},${p.lat.toFixed(6)}`).join(';');
      const r = await (fetcher || root.fetch.bind(root))(`${String(base).replace(/\/+$/, '')}/table/v1/driving/${pts}?sources=0&annotations=distance`, { signal: AbortSignal.timeout(6000) });
      const j = r.ok ? await r.json() : null, d = j && j.code === 'Ok' && j.distances && j.distances[0];
      if (!d || head.some((p, i) => typeof d[i + 1] !== 'number')) return res;
      const sorted = head.map((p, i) => Object.assign({}, p, { walk: Math.round(d[i + 1]) })).sort((a, b) => a.walk - b.walk);
      return Object.assign({}, res, { list: sorted.concat(res.list.slice(10)), walked: true });
    } catch (e) { return res; }
  }

  async function find(name, at, o = {}) {
    const local = fromPack(name, at);
    if (local) return local;
    const fetcher = o.fetch || root.fetch.bind(root);
    try {
      let list = [], radius = 0;
      for (radius of RADII) { list = await ask(query(name, at, radius), name, fetcher); if (list.length) break; }
      list = sortFrom(list, at).slice(0, 80);
      if (list.length) save({ name, at: { lat: at.lat, lon: at.lon }, t: Date.now(), list: list.map(({ n, la, lo }) => ({ n, la, lo })) });
      return { list, radius, saved: 0 };
    } catch (e) {
      const c = read().find((x) => x.name === name && meters(x.at, at) < 2000);
      if (c) return { list: sortFrom(c.list, at), radius: 0, saved: c.t };
      throw e;
    }
  }

  const api = { G, ALL, detect, find, walk, setPack, query, meters };
  let loading = null;
  api.load = (url) => loading || (loading = root.fetch(url).then((r) => (r.ok ? r.json() : null)).then(setPack).catch(() => { loading = null; }));
  if (typeof window !== 'undefined') window.AztaPOI = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
