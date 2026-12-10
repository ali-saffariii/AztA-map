const assert = require('assert'); const S = require('../engine/share.js');
const B = [50.5, 35.4, 52.0, 36.0];
let r = S.parse('?o=35.7,51.4&d=35.75,51.33', B); assert.deepStrictEqual(r, { o: { la: 35.7, lo: 51.4 }, d: { la: 35.75, lo: 51.33 } });
assert.strictEqual(S.parse('?o=abc&d=1,2'), null);                       // نامعتبر
assert.strictEqual(S.parse('?o=35.7,51.4&d=48.8,2.3', B), null);         // بیرون از شهر
assert.strictEqual(S.parse('?o=95,51'), null);                          // عرض نامعتبر
assert.strictEqual(S.parse('?d=<script>'), null);
assert.strictEqual(S.parse(''), null);
const only = S.parse('?d=35.7,51.4', B); assert.ok(only && only.o === null && only.d.la === 35.7);
const u = S.build('https://x.github.io/azta/?old=1#h', { la: 35.70001234, lo: 51.4 }, { la: 35.75, lo: 51.33 }, { city: 'tehran' });
assert.ok(/city=tehran/.test(u) && /o=35\.70001%2C51\.4/.test(u) && !/#h/.test(u) && !/old=1/.test(u), u);
const back = S.parse(new URL(u).search, B); assert.ok(back && Math.abs(back.o.la - 35.7) < 1e-4);
assert.strictEqual(S.build('https://x.y/', null, { la: 1, lo: 1 }), null);
console.log('share.test.js OK');
