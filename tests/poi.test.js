/* تست‌های مکان‌های اطراف (engine/poi.js). اجرا: node tests/poi.test.js */
const assert = require('assert');
const P = require('../engine/poi.js');
const A = require('../engine/assistant.js');

const ok = (list, extra) => async () => ({ ok: true, json: async () => Object.assign({ elements: list }, extra) });
const at = { lat: 35.7, lon: 51.4 };

(async () => {
  const yes = { 'نزدیک ترین سوپرمارکت کجاست': 'سوپرمارکت', 'نزدیک‌ترین سوپر مارکت کجاست؟': 'سوپرمارکت', 'نزدیکترین پمپ بنزین': 'پمپ بنزین', 'سرویس بهداشتی نزدیک من': 'سرویس بهداشتی', 'دستشویی کجاست': 'سرویس بهداشتی', 'سینما': 'سینما', 'یه داروخانه این اطراف': 'داروخانه', 'عابر بانک': 'خودپرداز', 'راه آهن': 'راه‌آهن', 'کافه‌های اطراف': 'کافه', 'nearest gas station': 'پمپ بنزین', 'where is the nearest supermarket': 'سوپرمارکت' };
  for (const [q, c] of Object.entries(yes)) assert.strictEqual(P.detect(q), c, q);
  for (const q of ['مسیر تا پارک ملت', 'بازار بزرگ', 'نزدیک‌ترین ایستگاه', 'برو میدان آزادی', 'موزه ملی ایران', 'هوای شیراز فردا']) assert.strictEqual(P.detect(q), null, q);

  const els = [{ lat: 35.71, lon: 51.4, tags: { name: 'دور' } }, { center: { lat: 35.701, lon: 51.4 }, tags: { 'name:fa': 'نزدیک' } }];
  const r = await P.find('سوپرمارکت', at, { fetch: ok(els) });
  assert.deepStrictEqual(r.list.map((p) => p.n), ['نزدیک', 'دور']);
  let calls = 0; const empty = await P.find('سینما', at, { fetch: async (...a) => { calls++; return ok([])(...a); } });
  assert.strictEqual(empty.list.length, 0); assert.strictEqual(calls, 3);
  await assert.rejects(P.find('سینما', at, { fetch: ok([], { remark: 'runtime error: Query timed out' }) }));

  const asst = A.createAssistant({ stations: [], places: [], cities: [], poi: { detect: P.detect, find: (n, p) => P.find(n, p, { fetch: ok(els) }) } });
  const res = await asst.understand('نزدیک ترین سوپرمارکت کجاست', { here: at });
  assert.strictEqual(res.kind, 'poi'); assert.strictEqual(res.list[0].n, 'نزدیک'); assert.strictEqual(res.fromCenter, false);
  P.setPack({ schema: 1, generated: '2026-12-23', bbox: [35.5, 51.05, 35.9, 51.75], cats: { 'کافه': [[35.71, 51.4, 'ب'], [35.701, 51.4, '']] } });
  const off = async () => { throw new Error('offline'); };
  const local = await P.find('کافه', at, { fetch: off });
  assert.strictEqual(local.pack, '2026-12-23'); assert.deepStrictEqual(local.list.map((p) => p.n), ['کافه', 'ب']);
  await assert.rejects(P.find('هتل', at, { fetch: off }));
  const w = await P.walk(local, at, 'http://x', ok([], { code: 'Ok', distances: [[0, 900, 300]] }));
  assert.deepStrictEqual(w.list.map((p) => p.walk), [300, 900]); assert.strictEqual(w.walked, true);
  assert.strictEqual(await P.walk(local, at, 'http://x', off), local);
  const { tidy } = await import('../tools/fetch-pois.mjs');
  assert.strictEqual(tidy([{ lat: 35.7, lon: 51.4, tags: { name: 'الف' } }, { center: { lat: 35.70001, lon: 51.4 }, tags: { name: 'الف' } }, { lat: 35.7, lon: 51.4, tags: { access: 'private' } }]).length, 1);
  console.log('poi tests passed');
})().catch((e) => { console.error(e); process.exit(1); });
