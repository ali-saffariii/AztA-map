/* تست‌های دستیار هوشمند (engine/assistant.js): فهم جمله، پیدا کردن مقصد، هوا و چک‌لیست. اجرا: node tests/assistant.test.js */
const assert = require('assert');
const A = require('../engine/assistant.js');
const IC = require('../engine/intercity.js');
const city = require('../public/data/tehran.json');
const places = require('../public/data/tehran-places.json').places;
const stations = city.metro.stations.map((s, i) => ({ i, fa: s.n, en: s.en, lat: s.lat, lon: s.lon }));
const day = (o) => Object.assign({ date: '2026-12-23', code: 0, tmax: 18, tmin: 8, rain: 0, snow: 0, pop: 0, gust: 12 }, o);
const wx = (days, elevation) => async () => ({ elevation: elevation == null ? 1100 : elevation, days, current: null });
const mk = (extra) => A.createAssistant(Object.assign({ stations, places, cities: IC.CITIES, intercity: IC, bbox: city.offline.bbox, weather: wx([day(), day()]), geocode: null, now: () => new Date('2026-12-22T10:00:00Z') }, extra || {}));
const here = { lat: 35.7, lon: 51.4 };
let n = 0; const queue = [];
const T = (name, f) => queue.push([name, f]);

T('normalisation: arabic yeh/kaf, digits, half-space', () => {
  assert.strictEqual(A.norm('ميدان  آزادي'), 'میدان آزادی'); assert.strictEqual(A.norm('پلاک ۱۲۰'), 'پلاک 120'); assert.strictEqual(A.norm('می‌خوام'), 'می خوام');
  assert(A.scoreName(A.prep('ولی عصر'), A.prep('ولیعصر')) >= 0.99); assert(A.scoreName(A.prep('Valiasr'), A.prep('vali asr')) >= 0.99);
});
T('parse: persian destination, mode and day', () => {
  const p = A.parse('میخوام فردا با ماشین برم میدان آزادی', new Date('2026-12-22T10:00:00Z'));
  assert.strictEqual(p.mode, 'car'); assert.strictEqual(p.offsetDays, 1); assert.strictEqual(p.to, 'میدان آزادی'); assert(p.flags.route);
});
T('parse: english from-to and weekday', () => {
  const p = A.parse('route from Tajrish to Azadi Square by metro on friday', new Date('2026-12-22T10:00:00Z')); // Tuesday
  assert.strictEqual(p.mode, 'metro'); assert.strictEqual(p.from, 'tajrish'); assert.strictEqual(p.to, 'azadi square'); assert.strictEqual(p.offsetDays, 3);
});
T('parse: "metro station X" keeps X as destination, not mode', () => {
  const p = A.parse('ایستگاه مترو تجریش', new Date()); assert.strictEqual(p.mode, null); assert(/تجریش/.test(p.to));
});
T('parse: here / there', () => {
  assert(A.parse('از اینجا تا تجریش').fromIsMe); assert(A.parse('هوای اونجا فردا').toIsThere); assert(A.parse('weather at my location').toIsMe);
});
T('resolve: misspelled and english station names', async () => {
  const a = mk(); let r = await a.understand('برو میدان ازادی', { here }); assert.strictEqual(r.top.name.fa, 'میدان آزادی'); assert(r.confident);
  r = await a.understand('navigate to Tajrish', { here }); assert.strictEqual(r.top.name.fa, 'تجریش'); assert(r.confident);
  r = await a.understand('golestan palace', { here }); assert.strictEqual(r.top.name.fa, 'کاخ گلستان'); assert(r.confident);
});
T('ambiguous names ask instead of guessing', async () => {
  const a = mk(); const r = await a.understand('آزادی', { here }); assert(!r.confident); assert(r.cands.length >= 2);
});
T('nearest station', async () => {
  const r = await mk().understand('نزدیک‌ترین ایستگاه', { here }); assert.strictEqual(r.kind, 'nearest'); assert(r.distanceM >= 0 && r.station.name.fa);
  const r2 = await mk().understand('nearest station', {}); assert.strictEqual(r2.kind, 'need-location');
});
T('address goes to geocoder, never auto-confirmed', async () => {
  const calls = []; const geo = async (q) => { calls.push(q); return [{ name: 'خیابان ولیعصر 120، تهران', lat: 35.72, lon: 51.41 }, { name: 'ولیعصر، کرج', lat: 35.83, lon: 50.97 }]; };
  const r = await mk({ geocode: geo }).understand('خیابان ولیعصر پلاک ۱۲۰', { here });
  assert(calls.length >= 1 && /120/.test(calls[0])); assert.strictEqual(r.top.kind, 'address'); assert(!r.confident || r.top.score >= 0.95);
  assert(r.cands[0].score > r.cands[r.cands.length - 1].score - 1e-9);
});
T('address without internet says so', async () => { const r = await mk().understand('خیابان شریعتی پلاک 55', { here }); assert(r.geoOffline); });
T('speech alternatives: picks the one that matches the map data', () => {
  assert.strictEqual(mk().pick(['برو به میدان فرادی', 'برو به میدان آزادی', 'برو به میدان فرهنگ']), 'برو به میدان آزادی');
});
T('intercity trip: estimate + weather at destination and midpoint + checklist', async () => {
  const snowy = day({ code: 73, tmax: 0, tmin: -7, snow: 6, gust: 45 }); const w = wx([snowy, snowy], 1900);
  const r = await mk({ weather: w }).understand('فردا با ماشین میخوام برم مشهد', { here, curCityId: 'tehran' });
  assert(r.intercity && r.toCity.id === 'mashhad'); assert(r.estimates.some((e) => e.mode === 'car')); assert(r.brief.ok && r.brief.midChecked);
  const ids = r.brief.advice.checklist.map((c) => c.id); ['inspection', 'chains', 'antifreeze', 'coat', 'tires'].forEach((x) => assert(ids.includes(x), x));
  assert(r.brief.advice.alerts.some((a) => a.lvl === 'alert' || a.lvl === 'warn'));
});
T('weather-only question for another city', async () => {
  const r = await mk({ weather: wx([day(), day({ code: 63, rain: 12, pop: 90 })]) }).understand('هوای شیراز فردا چطوره', { here });
  assert.strictEqual(r.kind, 'brief'); assert.strictEqual(r.offsetDays, 1); assert(r.brief.advice.checklist.some((c) => c.id === 'umbrella'));
});
T('forecast range and failures are reported, not invented', async () => {
  let r = await mk({ weather: wx([day()]) }).understand('هوای تبریز فردا', { here }); assert(!r.brief.ok && r.brief.reason === 'range');
  r = await mk({ weather: async () => null }).understand('weather in Tabriz', { here }); assert(!r.brief.ok && r.brief.reason === 'fail');
  r = await mk({ weather: null }).understand('weather in Tabriz', { here }); assert(!r.brief.ok && r.brief.reason === 'offline');
});
T('advice rules: heat, rain, fog, wind and plain days', () => {
  const hot = A.advise({ day: day({ tmax: 41, tmin: 27 }), car: true, intercity: true, distanceKm: 400 });
  assert(hot.alerts.some((a) => a.lvl === 'alert')); ['coolant', 'hotwater', 'sun', 'tirehot'].forEach((x) => assert(hot.checklist.some((c) => c.id === x), x));
  const rain = A.advise({ day: day({ code: 65, rain: 20, pop: 95 }), car: true });
  assert(rain.alerts.some((a) => a.lvl === 'alert') && rain.checklist.some((c) => c.id === 'wipers') && rain.checklist.some((c) => c.id === 'umbrella'));
  const calm = A.advise({ day: day(), car: false }); assert.strictEqual(calm.verdict, 'good'); assert(!calm.checklist.some((c) => c.id === 'inspection'));
  const gale = A.advise({ day: day({ gust: 75 }), car: true }); assert(gale.alerts.some((a) => a.lvl === 'alert')); assert(gale.checklist.some((c) => c.id === 'roofload'));
  const ice = A.advise({ day: day({ code: 66, tmin: -2, tmax: 1 }), car: true }); assert.strictEqual(ice.verdict, 'avoid');
});
T('weather client parses Open-Meteo shape and caches', async () => {
  let calls = 0; const f = async (u) => { calls++; assert(/latitude=36\.260/.test(u)); return { ok: true, json: async () => ({ elevation: 985, current: { temperature_2m: 4, weather_code: 3 }, daily: { time: ['2026-12-22', '2026-12-23'], weather_code: [3, 71], temperature_2m_max: [6, 2], temperature_2m_min: [-1, -4], precipitation_sum: [0, 3], snowfall_sum: [0, 2.1], precipitation_probability_max: [10, 70], wind_gusts_10m_max: [20, 55] } }) }; };
  const w = A.createWeather({}, f); const a = await w(36.26, 59.62); await w(36.26, 59.62);
  assert.strictEqual(calls, 1); assert.strictEqual(a.elevation, 985); assert.strictEqual(a.days[1].snow, 2.1); assert.strictEqual(a.days[1].gust, 55);
  assert.strictEqual(await A.createWeather({}, async () => ({ ok: false }))(1, 1), null);
});

(async () => { for (const [name, f] of queue) { await f(); n++; console.log('ok  ' + name); } console.log('\n' + n + ' tests passed'); })().catch((e) => { console.error(e); process.exit(1); });
