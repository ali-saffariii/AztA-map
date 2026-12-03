const assert = require('assert'); const G = require('../engine/geocode.js');
const F = (j, ok = true) => async () => ({ ok, json: async () => j });
(async () => {
  const j = { features: [{ geometry: { coordinates: [51.43, 35.8] }, properties: { name: 'برج میلاد', city: 'تهران', osm_value: 'tower' } }, { geometry: { coordinates: [999, 0] }, properties: { name: 'bad' } }, { geometry: { coordinates: [51, 35] }, properties: {} }] };
  const r = await G.create({ url: 'http://x/' }, F(j))('میلاد'); assert.strictEqual(r.length, 1); assert.strictEqual(r[0].lat, 35.8); assert(r[0].name.includes('تهران')); console.log('ok  parses, drops invalid/nameless');
  assert.deepStrictEqual(await G.create({ url: 'x' }, async () => { throw 1; })('abc'), []); assert.deepStrictEqual(await G.create({ url: 'x' }, F({}, false))('abc'), []); assert.deepStrictEqual(await G.create({ url: 'x' }, F(j))('a'), []); console.log('ok  failures and short queries -> []');
  assert.strictEqual(G.create(null), null); console.log('ok  no config -> null'); console.log('\n3 tests passed');
})();
