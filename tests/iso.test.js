/* آزمون سبک «شهر ایزومتریک»: خورشید، روز/شب خودکار و اعتبار لایه‌ها */
const fs = require('fs'), path = require('path'), assert = require('assert');
globalThis.window = globalThis; globalThis.Image = class {};
(0, eval)(fs.readFileSync(path.join(__dirname, '../src/iso.js'), 'utf8'));
const I = window.AztaIso, LAT = 35.7, LON = 51.39;
const t = (iso) => new Date(iso);
// ظهر تهران در آذر: خورشید تقریباً رو به جنوب و حدود ۳۱ درجه بالاست
let s = I.sun(LAT, LON, t('2026-12-13T08:30:00Z'));
assert(Math.abs(s.az - 180) < 6 && Math.abs(s.el - 31) < 3, 'noon sun ' + JSON.stringify(s));
assert.strictEqual(I.state('auto', LAT, LON, t('2026-12-13T08:30:00Z')), 'day');
assert.strictEqual(I.state('auto', LAT, LON, t('2026-12-12T20:30:00Z')), 'night');
assert.strictEqual(I.state('auto', LAT, LON, t('2026-12-13T02:30:00Z')), 'night'); // ۰۶:۰۰ هنوز پیش از طلوع
assert.strictEqual(I.state('day', LAT, LON, t('2026-12-12T20:30:00Z')), 'day');
assert.strictEqual(I.state('night', LAT, LON, t('2026-12-13T08:30:00Z')), 'night');
console.log('ok  iso: sun position and auto day/night');
// لایه‌ها فقط با ثبت‌کردن روی یک نقشه‌ی ساختگی ساخته می‌شوند و همه‌ی شناسه‌ها یکتا و شناخته‌شده‌اند
const added = [], fake = { getLayer: () => null, addLayer: (l, b) => added.push([l, b]) };
I.addLayers(fake, 'o', 'rd', 'bd', 'mc');
assert.deepStrictEqual(added.map(a => a[0].id).sort(), I.LAYERS.slice().sort());
assert(added.every(a => a[0].layout.visibility === 'none'), 'layers start hidden');
console.log('ok  iso: layers registered hidden');
// خاموش‌کردن سبک: فقط پنهان‌کردن لایه‌ها و دست‌نزدن به بقیه
const calls = []; I.apply({ hasImage: () => true }, false, 'day', { vis: (ids, on) => calls.push([ids.length, on]), PP: () => assert.fail('PP must not run when off') }, LAT, LON);
assert.deepStrictEqual(calls, [[I.LAYERS.length, false]]);
console.log('ok  iso: off hides layers only');
console.log('\n3 tests passed');
