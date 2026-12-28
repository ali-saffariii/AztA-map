/* بناهای ایزومتریک تهران؛ رنگ‌ها از متغیرهای هر تم می‌آیند و فقط در زوم نزدیک دیده می‌شوند */
import maplibregl from 'maplibre-gl';

const theme = (w, t, a, g, gl, p) => `--lw:${w};--lt:${t};--la:${a};--lg:${g};--ls:${gl};--lp:${p}`;
/* دیوار، بام، دیوار دوم، تأکید، شیشه، محوطه */
const CSS = `:root,.th-night{${theme('#8b98c4', '#a9b4d8', '#6c79a8', '#d6ae79', '#2c3656', '#56689f')}}
.th-light{${theme('#ebe3d4', '#f8f0df', '#cac4b9', '#a06a5b', '#6e6c70', '#d5cfc2')}}
.th-nature{${theme('#dec8b7', '#f8f0df', '#c3a090', '#d6ae79', '#414b69', '#b08273')}}`;

const ring = (x, z, r, n) => Array.from({ length: n }, (_, i) => { const t = ((i + 0.5) / n) * 6.2832; return [x + Math.cos(t) * r, z + Math.sin(t) * r]; });
const rect = (x, z, w, d) => [[x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2], [x - w / 2, z - d / 2]];

function kit() {
  const S = [];
  const add = (p0, p1, y, h, c, o = {}) => S.push({ p0, p1, y0: y, y1: y + h, c, ...o });
  const B = (x, z, y, h, w, d, c = 'w', o) => add(rect(x, z, w, d), rect(x, z, w, d), y, h, c, o);
  const C = (x, z, y, h, r0, r1 = r0, c = 'w', n = 16, o) => add(ring(x, z, r0, n), ring(x, z, r1, n), y, h, c, o);
  /* بام شیب‌دار */
  const H = (x, z, y, h, w, d, c = 'a') => add(rect(x, z, w, d), rect(x, z, w * 0.55, d * 0.2), y, h, c);
  /* گنبد با ساقه و نوک */
  const D = (x, z, y, r, c = 'g') => { C(x, z, y, r * 0.35, r * 0.92, r * 0.92, 'a'); y += r * 0.35; const q = [1, 1.05, 0.97, 0.78, 0.5, 0.1]; for (let i = 0; i < 5; i++) C(x, z, y + i * r * 0.24, r * 0.24, r * q[i], r * q[i + 1], c); C(x, z, y + r * 1.2, r * 0.5, 0.5, 0.15, 'g', 6); };
  /* مناره با دو ایوانک */
  const M = (x, z, h, y = 0) => { C(x, z, y, h, 1.7, 1.2, 'w', 10); for (const k of [0.62, 0.92]) C(x, z, y + h * k, 1.2, 2.4, 2.4, 'a', 10); C(x, z, y + h, 3, 1, 1, 't', 8); C(x, z, y + h + 3, 3, 1.5, 0.1, 'g', 8); };
  const T = (x, z) => { C(x, z, 0, 2, 0.5, 0.5, 'a', 5); C(x, z, 2, 6, 2.2, 0.1, 'd', 7); };
  /* محوطه با درخت */
  const G = (w, d, trees = 1) => { B(0, 0, -1.5, 1.5, w, d, 'p'); if (trees) for (let i = -2; i <= 2; i++) { T(i * w * 0.2, d / 2 - 3); if (Math.abs(i) === 2) T(i * w * 0.22, -d / 2 + 4); } };
  /* ردیف ستون */
  const K = (z, n, w, y, h) => { for (let i = 0; i < n; i++) C(-w / 2 + (i * w) / (n - 1), z, y, h, 0.8, 0.7, 't', 8); };
  return { S, B, C, H, D, M, T, G, K };
}

const shrine = (big) => ({ G, B, D, M }) => { G(60, 48); B(0, 0, 0, 11, 30, 24, 'w', { arch: 5 }); B(0, 0, 11, 1.2, 32, 26, 'a'); B(0, 12, 0, 17, 12, 3, 't', { arch: 1 }); D(0, -1, 12, big ? 10 : 9, big ? 'g' : 'a'); for (const x of [-19, 19]) for (const z of big ? [-13, 13] : [12]) M(x, z, big ? 34 : 27); if (!big) for (const x of [-10, 10]) D(x, -6, 12, 3.5); };
const palace = (w, floors, col) => ({ G, B, H, K }) => { G(w + 24, 40); B(0, -4, 0, 2, w + 4, 20, 'a'); B(0, -5, 2, floors * 6, w, 15, 'w', { win: [9, floors] }); B(0, -5, 2 + floors * 6, 1.5, w + 2, 17, 't'); H(0, -5, 3.5 + floors * 6, 7, w, 15, col); B(0, 4, 2 + floors * 5, 2, w * 0.4, 5, 't'); H(0, 4, 4 + floors * 5, 4, w * 0.4, 5, col); K(5, 6, w * 0.36, 2, floors * 5); };
const museum = ({ G, B, C }) => { G(52, 38); for (const x of [-14, 14]) B(x, -3, 0, 12, 14, 18, 'a', { win: [4, 2] }); B(0, -3, 0, 18, 15, 19, 'w'); B(0, 7, 0, 16, 11, 1.5, 't', { arch: 1 }); B(0, -3, 18, 1.5, 17, 21, 't'); for (const x of [-14, 14]) B(x, -3, 12, 1, 15, 19, 't'); C(0, -3, 19.5, 3, 5, 3, 'a', 8); };

/* [نام، عرض، طول، مدل] ؛ ترتیب = اولویت هنگام روی‌هم‌افتادن */
const LIST = [
  ['برج میلاد', 35.7448, 51.3753, ({ B, C, G, T }) => {
    for (let i = 0; i < 3; i++) { C(0, 0, i * 5, 4, 28 - i * 5, 28 - i * 5, 'w', 24, { win: [1, 1] }); C(0, 0, i * 5 + 4, 1, 29 - i * 5, 29 - i * 5, i % 2 ? 'a' : 't', 24); }
    for (let i = 0; i < 8; i++) { const t = i * 0.785; B(Math.cos(t) * 31, Math.sin(t) * 31, 0, 5, 5, 5, 'a', { win: [2, 1] }); T(Math.cos(t + 0.39) * 34, Math.sin(t + 0.39) * 34); }
    C(0, 0, 15, 50, 7.5, 5.5, 'w', 8, { win: [1, 12] }); C(0, 0, 65, 59, 5.5, 4.2, 'w', 8, { win: [1, 14] });
    for (let y = 30; y < 120; y += 18) C(0, 0, y, 1, 7.8 - y * 0.027, 7.8 - y * 0.027, 'a', 8);
    C(0, 0, 118, 12, 4.5, 14, 'a', 24, { win: [1, 3] });
    [15, 16.5, 17, 16, 14].forEach((r, i) => { const y = 130 + i * 4.6; C(0, 0, y, 3.4, r, r + 0.4, 'w', 32, { win: [2, 1] }); C(0, 0, y + 3.4, 1.2, r + 1.4, r + 1.4, i === 2 ? 'g' : 't', 32); });
    C(0, 0, 153, 4, 13, 10, 'a', 24, { win: [1, 1] }); C(0, 0, 157, 4, 10, 6, 't', 24); C(0, 0, 161, 3, 6, 3, 'g', 16);
    for (let i = 0; i < 9; i++) { const y = 164 + i * 6; C(0, 0, y, 6, 2 - i * 0.18, 1.85 - i * 0.18, i % 2 ? 't' : 'g', 8); if (i % 3 === 0) C(0, 0, y, 0.8, 3.2 - i * 0.25, 3.2 - i * 0.25, 'a', 8); }
  }],
  ['برج آزادی', 35.6997, 51.3381, ({ G, B, C }) => { G(58, 44); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) B(s * (18 - i * 1.7), 0, i * 4, 4, 10 - i * 0.5, 17 - i * 1.3, i % 3 === 2 ? 't' : 'w'); B(0, 0, 25, 3, 20, 9, 't'); B(0, 0, 28, 14, 17, 9, 'w', { arch: 1 }); B(0, 0, 42, 2, 21, 12, 't'); B(0, 0, 44, 5, 18, 10, 'w', { win: [7, 1] }); C(0, 0, 49, 3, 5, 2, 'g', 8); }],
  ['حرم امام خمینی', 35.549, 51.367, shrine(true)],
  ['ورزشگاه آزادی', 35.7247, 51.2756, ({ G, C }) => { G(70, 70, 0); C(0, 0, 0, 8, 27, 30, 'w', 32, { arch: 1 }); C(0, 0, 8, 6, 30, 33, 'a', 32, { win: [1, 1] }); C(0, 0, 14, 0.6, 30, 30, 't', 32); C(0, 0, 14.6, 0.3, 22, 22, 'g', 32); C(0, 0, 14.9, 0.3, 15, 15, 'd', 32); for (let i = 0; i < 4; i++) { const t = 0.785 + i * 1.571; C(Math.cos(t) * 34, Math.sin(t) * 34, 0, 30, 0.7, 0.5, 't', 6); C(Math.cos(t) * 34, Math.sin(t) * 34, 30, 3, 2.4, 2.4, 'g', 6); } }],
  ['فرودگاه مهرآباد', 35.689, 51.313, ({ G, B, C, H }) => { G(80, 54, 0); B(-6, -12, 0, 10, 46, 14, 'w', { win: [14, 2] }); for (let i = 0; i < 5; i++) H(-24 + i * 9, -12, 10, 4, 9, 15, 't'); C(25, -12, 0, 28, 2.6, 2, 'w', 10); C(25, -12, 28, 5, 3.5, 5, 's', 10); C(25, -12, 33, 1.5, 5.5, 5.5, 't', 10); for (const x of [-22, 6]) { B(x, 2, 2, 2, 3, 12, 'a'); C(x, 13, 2, 2.6, 1.8, 1.8, 't', 8); B(x, 14, 3, 0.8, 16, 3.5, 'w'); B(x, 20, 3, 0.8, 7, 2, 'a'); B(x, 20, 4, 4, 0.8, 3, 'g'); } }],
  ['ایران مال', 35.753, 51.19, ({ G, B, D, K }) => { G(80, 58); B(0, -4, 0, 9, 60, 30, 'w', { arch: 11 }); B(0, -4, 9, 1, 62, 32, 't'); B(0, -6, 10, 8, 44, 20, 'a', { win: [14, 2] }); B(0, 12, 0, 20, 16, 3, 't', { arch: 1 }); K(17, 6, 22, 0, 9); D(0, -6, 18, 8); for (const x of [-18, 18]) D(x, -6, 18, 4, 's'); }],
  ['دریاچه چیتگر', 35.747, 51.213, ({ C, B, H, T }) => { C(0, 0, -1.5, 1.5, 40, 40, 'p', 24); C(0, 0, 0, 0.8, 32, 32, 't', 24); C(0, 0, 0.8, 0.3, 30, 30, 's', 24); C(-9, -7, 1.1, 1, 7, 6, 'a', 10); for (const [x, z] of [[-11, -8], [-6, -5], [-8, -11]]) T(x, z); for (let i = 0; i < 7; i++) B(4 + i * 3.4, 14 - i, 1.1, 1, 3.6, 3, 'w'); B(28, 8, 0, 7, 10, 8, 'w', { win: [3, 2] }); H(28, 8, 7, 4, 12, 10); for (const [x, z] of [[8, -10], [-12, 10], [13, 2]]) { B(x, z, 1.1, 1.2, 6, 2.6, 'w'); B(x, z, 2.3, 9, 0.4, 0.4, 'a'); C(x + 1.6, z, 3.5, 7, 2, 0.1, 't', 3); } for (let i = 0; i < 16; i++) { const t = i * 0.3927; T(36 * Math.cos(t), 36 * Math.sin(t)); } }],
  ['کاخ سعدآباد', 35.8205, 51.4235, palace(34, 2, 'a')],
  ['کاخ نیاوران', 35.812, 51.472, ({ G, B, K }) => { G(62, 42); B(0, -3, 0, 2, 40, 24, 'a'); B(0, -4, 2, 12, 32, 17, 's', { win: [10, 2] }); K(8, 9, 36, 2, 12); K(-13, 9, 36, 2, 12); B(0, -3, 14, 3, 42, 26, 't'); B(0, -3, 17, 1.5, 36, 20, 'a'); }],
  ['تله‌کابین توچال', 35.827, 51.418, ({ C, B, H }) => { C(14, -8, 0, 22, 24, 3, 'd', 7); C(14, -8, 17, 9, 7, 0.2, 't', 7); C(-4, -12, 0, 13, 16, 2, 'a', 6); B(-22, 12, 0, 9, 14, 11, 'w', { win: [4, 2] }); H(-22, 12, 9, 5, 16, 13); for (const [x, z, y] of [[-10, 7, 13], [3, 1, 20]]) C(x, z, 0, y, 0.8, 0.6, 't', 6); for (let i = 0; i < 16; i++) B(-20 + i * 2.2, 11 - i * 1.2, 10 + i * 0.95, 0.4, 2.3, 0.4, 's'); for (const [x, z, y] of [[-13, 7, 9], [1, -1, 16]]) { B(x, z, y, 4, 4.5, 4, 'g', { win: [2, 1] }); B(x, z, y + 4, 2, 0.5, 0.5, 's'); } }],
  ['امامزاده صالح', 35.805, 51.429, shrine(false)],
  ['کتابخانه ملی', 35.7497, 51.436, ({ G, B }) => { G(72, 48); B(0, -4, 0, 4, 52, 28, 'a', { win: [16, 1] }); for (const [x, h] of [[-17, 9], [0, 13], [17, 9]]) { B(x, -5, 4, h, 15, 22, 'w', { win: [6, 2] }); B(x, -5, 4 + h, 1.5, 17, 24, 't'); B(x, -5, 5.5 + h, 2.5, 8, 14, 's'); } for (let i = 0; i < 3; i++) B(0, 13 + i * 2, 0, 3 - i, 16, 2, 't'); }],
  ['موزه ملی ایران', 35.6866, 51.4147, ({ G, B }) => { G(58, 40); B(-13, -4, 0, 14, 22, 20, 'a', { arch: 3 }); B(13, -4, 0, 14, 22, 20, 'a', { arch: 3 }); [[20, 16], [16, 20], [11, 23]].forEach(([w, h]) => B(0, -2, 0, h, w, 24 - (20 - w) * 0.2, 'w')); B(0, 10.5, 0, 19, 12, 1, 't', { arch: 1 }); for (const x of [-13, 13]) B(x, -4, 14, 1.5, 24, 22, 't'); }],
  ['موزه هنرهای معاصر', 35.711, 51.39, ({ G, B, C }) => { G(58, 44); B(0, -2, 0, 8, 38, 24, 'w', { win: [12, 1] }); B(0, -2, 8, 1, 40, 26, 't'); for (const [x, z] of [[-12, -7], [0, -7], [12, -7], [-6, 3], [9, 3]]) { B(x, z, 9, 5, 7, 7, 'a'); C(x, z, 14, 7, 5, 1.8, 't', 4); B(x, z, 19, 3, 2.4, 2.4, 's'); } }],
  ['مجلس شورای اسلامی', 35.69, 51.434, ({ G, B, C }) => { G(68, 54); B(0, 0, 0, 4, 46, 34, 'a', { arch: 9 }); for (let i = 0; i < 6; i++) C(0, -2, 4 + i * 4.5, 4.5, 19 - i * 3, 16.5 - i * 3, i % 2 ? 'w' : 't', 8, { win: [1, 1] }); C(0, -2, 31, 7, 1.5, 0.2, 'g', 8); for (let i = 0; i < 3; i++) B(0, 18 + i * 2, 0, 3 - i, 20, 2, 't'); }],
  ['ایستگاه راه‌آهن', 35.659, 51.397, ({ G, B, K }) => { G(78, 48); B(-20, -5, 0, 12, 24, 16, 'w', { win: [7, 2] }); B(20, -5, 0, 12, 24, 16, 'w', { win: [7, 2] }); B(0, -5, 0, 20, 18, 20, 'a'); B(0, 6, 0, 16, 16, 1, 's', { arch: 3 }); K(9, 6, 18, 0, 16); B(0, 7, 16, 2, 22, 7, 't'); B(0, -5, 20, 2, 20, 22, 't'); for (const x of [-20, 20]) B(x, -5, 12, 1.5, 26, 18, 't'); }],
  ['پل طبیعت', 35.7547, 51.419, ({ B, C, T }) => { for (let i = -5; i <= 5; i++) T(i * 8, 14 - (i % 2) * 4); for (const x of [-22, 0, 22]) { C(x, 0, 0, 12, 1.2, 1, 'a', 6); C(x, 0, 12, 3, 1, 4, 'a', 6); } for (let i = -10; i <= 10; i++) { const y = 14 + 5 * (1 - (i / 10) ** 2); B(i * 3.6, 0, y, 1.5, 3.7, 8, 'w'); B(i * 3.6, 0, y - 5, 1, 3.7, 5, 'a'); for (const z of [-3.8, 3.8]) B(i * 3.6, z, y + 1.5, 2.5, 0.5, 0.5, 't'); } }],
  ['کاخ گلستان', 35.6797, 51.4206, ({ G, B, D }) => { G(66, 44); B(0, -6, 0, 13, 36, 14, 'w', { arch: 7 }); B(0, -6, 13, 1.5, 38, 16, 'a'); for (const x of [-22, 22]) { B(x, -6, 0, 24, 8, 8, 'a', { win: [2, 4] }); B(x, -6, 24, 5, 6, 6, 't', { arch: 1 }); D(x, -6, 29, 3.5, 's'); } D(0, -6, 14.5, 5, 'a'); B(0, 9, 0, 0.5, 30, 6, 's'); }],
  ['بازار بزرگ', 35.6745, 51.4214, ({ B, D, C }) => { B(0, 0, 0, 8, 46, 32, 'w', { arch: 9 }); B(0, 0, 8, 1, 48, 34, 'a'); for (const x of [-16, -5, 6, 17]) for (const z of [-9, 8]) D(x, z, 9, 4, 't'); C(-20, 0, 9, 14, 2.5, 2.5, 'a', 6, { win: [1, 3] }); }],
  ['مصلای تهران', 35.733, 51.423, ({ G, B, D, M }) => { G(70, 56); B(0, -6, 0, 13, 40, 28, 'w', { arch: 7 }); B(0, 9, 0, 24, 18, 3, 't', { arch: 1 }); D(0, -8, 13, 13); for (const x of [-27, 27]) M(x, 10, 46); }],
  ['تئاتر شهر', 35.7013, 51.405, ({ C, K }) => { C(0, 0, -1.5, 1.5, 30, 30, 'p', 32); C(0, 0, 0, 14, 17, 17, 'a', 32, { arch: 1 }); for (let i = 0; i < 24; i++) { const t = i * 0.2618; C(Math.cos(t) * 21, Math.sin(t) * 21, 0, 14, 0.7, 0.6, 't', 6); } C(0, 0, 14, 2.5, 24, 24, 'w', 32, { win: [1, 1] }); C(0, 0, 16.5, 4, 15, 14, 'a', 32, { win: [1, 1] }); C(0, 0, 20.5, 5, 14, 2, 't', 32); }],
  ['مسجد سپهسالار', 35.6893, 51.4326, ({ G, B, D, M }) => { G(54, 44); B(0, -2, 0, 10, 34, 24, 'w', { arch: 7 }); B(0, 10, 0, 18, 12, 3, 'a', { arch: 1 }); D(0, -6, 10, 9, 's'); for (const x of [-15, -8, 8, 15]) M(x, 10, Math.abs(x) > 10 ? 24 : 20, 0); }],
  ['دانشگاه تهران', 35.7012, 51.3953, ({ G, B }) => { G(56, 34); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) B(s * (16 - i * 1.8), 0, i * 3.5, 3.5, 3, 7 - i * 0.6, 'w'); for (const x of [-4, 4]) B(x, 0, 0, 22, 2.5, 5, 'a'); B(0, 0, 21, 2, 22, 6, 't'); B(0, 0, 23, 2, 16, 5, 'w'); for (const x of [-22, 22]) B(x, -3, 0, 6, 7, 8, 'a', { win: [2, 1] }); }],
  ['باغ کتاب', 35.751, 51.431, ({ G, B }) => { G(58, 42); [[-14, 10], [2, 7], [17, 12]].forEach(([x, h]) => { B(x, -4, 0, h, 14, 24, 'w', { win: [5, 2] }); B(x, -4, h, 1.5, 15, 25, 'd'); B(x, -4, h + 1.5, 1.5, 7, 10, 's'); }); B(0, 11, 0, 5, 30, 4, 'a', { win: [10, 1] }); }],
  ['کلیسای سرکیس', 35.706, 51.414, ({ G, B, C, H }) => { G(44, 38); B(0, 0, 0, 13, 22, 20, 'w', { arch: 3 }); H(0, 0, 13, 6, 22, 20); C(0, 0, 14, 11, 6, 6, 't', 10, { win: [1, 1] }); C(0, 0, 25, 10, 7, 0.2, 'a', 10); for (const x of [-8, 8]) { B(x, 9, 0, 20, 5, 5, 't', { win: [1, 3] }); C(x, 9, 20, 7, 3.2, 0.2, 'a', 8); } }],
  ['میدان حسن‌آباد', 35.6878, 51.409, ({ C, B, D }) => { C(0, 0, -1.5, 1.5, 30, 30, 'p', 32); for (const [x, z] of [[-15, -15], [15, -15], [-15, 15], [15, 15]]) { B(x, z, 0, 12, 13, 13, 'w', { arch: 3 }); B(x, z, 12, 1.2, 14, 14, 'a'); D(x, z, 13.2, 5.5, 's'); } C(0, 0, 0, 1.5, 6, 6, 's', 16); }],
];

const VAR = { w: '--lw', t: '--lt', a: '--la', g: '--la', s: '--ls', p: '--lp', d: '--lp' };

/* خروجی SVG برای یک مدل با زاویه‌ی چرخش a و ارتفاع دید el (رادیان) */
function render(paint, a, el = 0.66) {
  const k = kit(); paint(k);
  const sn = Math.sin(a), cs = Math.cos(a), se = Math.sin(el), ce = Math.cos(el), box = [1e9, 1e9, -1e9, -1e9];
  const P = ([x, z], y) => { const p = [x * cs - z * sn, (x * sn + z * cs) * se - y * ce]; box[0] = Math.min(box[0], p[0]); box[1] = Math.min(box[1], p[1]); box[2] = Math.max(box[2], p[0]); box[3] = Math.max(box[3], p[1]); return p; };
  const S = k.S.map((s) => { const xs = [...s.p0, ...s.p1].map((p) => p[0]), zs = [...s.p0, ...s.p1].map((p) => p[1]); return { ...s, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), after: [], n: 0 }; });
  /* آیا p باید پیش از q رسم شود؟ */
  const behind = (p, q) => {
    if (p.y1 <= q.y0 + 0.01) return true; if (q.y1 <= p.y0 + 0.01) return false;
    for (const [lo, hi, v] of [['x0', 'x1', sn], ['z0', 'z1', cs]]) { if (p[hi] <= q[lo] + 0.3) return v > 0; if (q[hi] <= p[lo] + 0.3) return v < 0; }
    return p.y0 !== q.y0 ? p.y0 < q.y0 : (p.x0 + p.x1 - q.x0 - q.x1) * sn + (p.z0 + p.z1 - q.z0 - q.z1) * cs < 0;
  };
  for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) { const [f, t] = behind(S[i], S[j]) ? [S[i], S[j]] : [S[j], S[i]]; f.after.push(t); t.n++; }
  const order = [], left = new Set(S);
  while (left.size) { let next = null; for (const s of left) if (!next || s.n < next.n) { next = s; if (!s.n) break; } left.delete(next); order.push(next); next.after.forEach((t) => t.n--); }
  let out = '';
  const poly = (pts, fill, extra = '') => { out += `<polygon points="${pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}" style="fill:${fill}"${extra}/>`; };
  const edge = ' stroke="#1b2038" stroke-opacity=".28" stroke-width=".35"';
  for (const s of order) {
    const col = `var(${VAR[s.c]})`, n = s.p0.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, p = s.p0[i], q = s.p0[j], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / l, nz = (p[0] - q[0]) / l;
      if (nx * sn + nz * cs <= 0.01) continue;
      const A = P(p, s.y0), Bq = P(q, s.y0), Cq = P(s.p1[j], s.y1), Dq = P(s.p1[i], s.y1), face = [A, Bq, Cq, Dq];
      const dark = (0.08 + 0.26 * Math.max(0, nx * cs - nz * sn)).toFixed(2);
      const uv = (u, v) => [0, 1].map((m) => (A[m] + (Bq[m] - A[m]) * u) * (1 - v) + (Dq[m] + (Cq[m] - Dq[m]) * u) * v);
      poly(face, col, edge);
      if (s.win) { const [c, r] = s.win; for (let x = 0; x < c; x++) for (let y = 0; y < r; y++) { const u = (x + 0.25) / c, v = (y + 0.25) / r; poly([uv(u, v), uv(u + 0.5 / c, v), uv(u + 0.5 / c, v + 0.55 / r), uv(u, v + 0.55 / r)], 'var(--ls)'); } }
      if (s.arch) { const c = s.arch; for (let x = 0; x < c; x++) { const u = (t) => (x + t) / c; poly([uv(u(0.18), 0), uv(u(0.18), 0.58), uv(u(0.3), 0.72), uv(u(0.5), 0.82), uv(u(0.7), 0.72), uv(u(0.82), 0.58), uv(u(0.82), 0)], 'var(--ls)', ' stroke="var(--la)" stroke-width=".7"'); } }
      poly(face, '#141830', ` fill-opacity="${dark}"`);
    }
    poly(s.p1.map((p) => P(p, s.y1)), col, edge);
    poly(s.p1.map((p) => P(p, s.y1)), '#fff', ' fill-opacity=".12"');
  }
  const w = box[2] - box[0] + 2, h = box[3] - box[1] + 2;
  return { w, h, ax: 1 - box[0], ay: 1 - box[1], html: `<svg width="${w}" height="${h}" viewBox="${box[0] - 1} ${box[1] - 1} ${w} ${h}" style="display:block;overflow:visible">${out}</svg>` };
}

/* برای نمای سه‌بعدی برج میلاد */
window.AztaArt = { css: CSS, milad: (a, el) => render(LIST[0][3], a, el) };

const MIN_ZOOM = 13.8;
const css = document.createElement('style');
css.textContent = CSS + '.lmk{z-index:1;pointer-events:none;width:0;height:0}.lmk>div{position:absolute}.lmk svg{pointer-events:visiblePainted;filter:drop-shadow(2px 3px 2px #0004)}';
document.head.append(css);

function mount(map) {
  const items = LIST.map(([name, la, lo, paint]) => {
    const el = document.createElement('div'); el.className = 'lmk';
    const inner = document.createElement('div'); el.append(inner); inner.setAttribute('aria-label', name);
    if (name === 'برج میلاد') inner.addEventListener('click', (e) => { e.stopPropagation(); window.AztaMilad?.confirm(); });
    new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat([lo, la]).addTo(map);
    return { el, inner, paint, la, lo, key: '' };
  });
  const update = () => {
    const z = map.getZoom(), k = Math.max(0.5, Math.min(3, 1.1 * 2 ** ((z - 15) * 0.65))), bounds = map.getBounds();
    /* زاویه با چرخش نقشه هماهنگ است و هیچ‌وقت کاملاً تخت نمی‌شود */
    let deg = -map.getBearing(); const m = ((deg % 90) + 90) % 90; if (m < 25) deg += 25 - m; else if (m > 65) deg -= m - 65;
    const el = Math.max(0.55, Math.min(0.85, ((90 - map.getPitch()) * Math.PI) / 180)), key = `${Math.round(deg / 5)}:${el.toFixed(1)}`;
    for (const it of items) {
      const show = z >= MIN_ZOOM && bounds.contains([it.lo, it.la]);
      it.el.style.display = show ? '' : 'none';
      if (!show) continue;
      if (it.key !== key) {
        it.key = key; const s = render(it.paint, (deg * Math.PI) / 180, el); it.inner.innerHTML = s.html;
        /* لنگر روی مرکز پایه‌ی بنا */
        Object.assign(it.inner.style, { left: -s.ax + 'px', top: -s.ay + 'px', width: s.w + 'px', height: s.h + 'px', transformOrigin: `${s.ax}px ${s.ay}px` });
      }
      it.inner.style.transform = `scale(${k})`;
    }
  };
  map.on('zoom', update); map.on('moveend', update); update();
}
const wait = setInterval(() => { const m = window.AztaApp && window.AztaApp.map; if (m) { clearInterval(wait); mount(m); } }, 300);
