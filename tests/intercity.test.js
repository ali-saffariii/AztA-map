const assert = require('assert'); const I = require('../engine/intercity.js');
let t = 0; const ok = (n, f) => Promise.resolve(f()).then(() => { t++; console.log('ok  ' + n); });
(async () => {
  await ok('distance Tehran–Mashhad is realistic', () => { const d = I.distanceKm(I.cityById('tehran'), I.cityById('mashhad')); assert(d > 700 && d < 790, d); });
  await ok('distance Tehran–Isfahan is realistic', () => { const d = I.distanceKm(I.cityById('tehran'), I.cityById('isfahan')); assert(d > 300 && d < 380, d); });
  await ok('estimates are flagged estimated and not bookable', () => { const e = I.estimate('tehran', 'shiraz'); assert(e.length >= 3); e.forEach(x => { assert.strictEqual(x.estimated, true); assert.strictEqual(x.bookable, false); assert(x.durationMin > 0); }); });
  await ok('plane only when both cities have an airport', () => { assert(I.estimate('tehran', 'mashhad').some(x => x.mode === 'plane')); assert(!I.estimate('tehran', 'karaj').some(x => x.mode === 'plane')); });
  await ok('same or unknown city gives nothing', () => { assert.strictEqual(I.estimate('tehran', 'tehran').length, 0); assert.strictEqual(I.estimate('tehran', 'nowhere').length, 0); });
  await ok('arc starts and ends at the cities', () => { const a = I.arc('tehran', 'tabriz', 20), A = I.cityById('tehran'), B = I.cityById('tabriz'); assert.strictEqual(a.length, 21); assert(Math.abs(a[0][0] - A.lng) < 1e-6 && Math.abs(a[20][1] - B.lat) < 1e-6); });
  await ok('provider offers are validated; bad provider is ignored; non-https booking url dropped', async () => {
    I._reset();
    I.registerProvider({ id: 'good', modes: ['train'], search: async () => [{ mode: 'train', depart: '2027-01-01T08:00', arrive: '2027-01-01T16:00', price: 1000, currency: 'IRR', bookingUrl: 'http://evil.example' }, { mode: 'rocket' }, null] });
    I.registerProvider({ id: 'bad', modes: ['train'], search: async () => { throw new Error('down'); } });
    const r = await I.search({ from: 'tehran', to: 'mashhad', date: '2027-01-01' });
    assert.strictEqual(r.offers.length, 1); assert.strictEqual(r.offers[0].provider, 'good'); assert.strictEqual(r.offers[0].bookingUrl, null); assert(r.estimates.length >= 3);
    assert.throws(() => I.registerProvider({ id: 5 }));
  });
  console.log(t + ' tests passed');
})().catch(e => { console.error(e); process.exit(1); });
