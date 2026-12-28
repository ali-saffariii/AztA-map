/* نمادهای ایزومتریک بناهای مهم تهران روی نقشه (وکتور، با رنگ‌های اپ) */
import maplibregl from 'maplibre-gl';

const C = { cream: '#f9efdc', sand: '#e3c394', gold: '#ddab70', navy: '#39466b', glass: '#6f8fd0', stone: '#c9bfb4', red: '#d06a5c', leaf: '#7fae8c', brick: '#b97e66' };
const shade = (c, k) => '#' + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join('');
const P = (x, y, z) => [(x - z) * 0.707, (x + z) * 0.354 - y * 0.87];
const ring = (x, z, r, n) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 6.2832; return [x + Math.cos(t) * r, z + Math.sin(t) * r]; });
const rect = (x, z, w, d) => [[x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2], [x - w / 2, z - d / 2]];

function drawing() {
  let out = ''; const box = [0, 0, 0, 0];
  const poly = (pts, fill) => {
    for (const [x, y] of pts) { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); }
    out += `<polygon points="${pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="${fill}" stroke="#2b3350" stroke-opacity=".35" stroke-width=".5"/>`;
  };
  const prism = (a, y0, b, y1, c) => {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length, nx = a[j][1] - a[i][1], nz = a[i][0] - a[j][0], l = Math.hypot(nx, nz) || 1;
      if (nx + nz > 0) poly([P(a[i][0], y0, a[i][1]), P(a[j][0], y0, a[j][1]), P(b[j][0], y1, b[j][1]), P(b[i][0], y1, b[i][1])], shade(c, 0.74 + 0.22 * Math.max(0, (nz - nx) / l)));
    }
    poly(b.map(([x, z]) => P(x, y1, z)), shade(c, 1.07));
  };
  return {
    cyl: (x, z, y0, y1, r0, r1, c, n = 14) => prism(ring(x, z, r0, n), y0, ring(x, z, r1, n), y1, c),
    box: (x, z, y0, y1, w, d, c) => prism(rect(x, z, w, d), y0, rect(x, z, w, d), y1, c),
    svg: () => { const w = box[2] - box[0] + 2, h = box[3] - box[1] + 2; return { w, h, ay: -box[1] + 1, ax: -box[0] + 1, html: `<svg width="${w}" height="${h}" viewBox="${box[0] - 1} ${box[1] - 1} ${w} ${h}" style="display:block;overflow:visible">${out}</svg>` }; },
  };
}

const hallRoof = (d, w, dp, h) => { d.box(0, 0, 0, h, w, dp, C.cream); d.box(0, 0, h, h + 3, w * 0.85, dp * 0.8, C.glass); d.box(0, 0, h + 3, h + 5, w * 0.6, dp * 0.55, C.glass); };
const dome = (d, x, z, y, r, c) => { d.cyl(x, z, y, y + r * 0.5, r, r * 0.85, c); d.cyl(x, z, y + r * 0.5, y + r, r * 0.85, r * 0.45, c); d.cyl(x, z, y + r, y + r * 1.25, r * 0.45, 0.5, C.gold); };

/* [نام، عرض، طول، کمترین زوم، رسم] */
const LIST = [
  ['برج میلاد', 35.7448, 51.3753, 10, (d) => {
    [15, 12, 9].forEach((r, i) => d.cyl(0, 0, i * 4, i * 4 + 4, r, r, i % 2 ? C.gold : C.cream));
    d.cyl(0, 0, 12, 62, 3.2, 2, C.stone, 8); d.cyl(0, 0, 60, 67, 2, 7.5, C.navy);
    [8, 9, 8.2, 6.5].forEach((r, i) => { d.cyl(0, 0, 67 + i * 3, 69 + i * 3, r, r, i === 1 ? C.gold : C.glass); d.cyl(0, 0, 69 + i * 3, 70 + i * 3, r + 0.6, r + 0.6, C.cream); });
    d.cyl(0, 0, 79, 83, 4.5, 1.2, C.sand);
    for (let i = 0; i < 6; i++) d.cyl(0, 0, 83 + i * 4, 87 + i * 4, 1.1 - i * 0.12, 1 - i * 0.12, i % 2 ? C.cream : C.red, 6);
  }],
  ['برج آزادی', 35.6997, 51.3381, 10, (d) => {
    d.cyl(0, 0, 0, 2, 22, 22, C.leaf, 20);
    for (let i = 0; i < 6; i++) { const y = 2 + i * 4, gap = 15 - i * 1.4; for (const s of [-1, 1]) d.box(s * (gap - i * 0.7) * 0.8, 0, y, y + 4, 8 - i * 0.6, 12 - i, C.cream); }
    d.box(0, 0, 26, 32, 17, 7, C.cream); d.box(0, 0, 32, 40, 13, 8, C.cream); d.box(0, 0, 40, 43, 16, 10, C.sand);
  }],
  ['پل طبیعت', 35.7547, 51.419, 12, (d) => {
    for (const x of [-16, 0, 16]) d.cyl(x, -x * 0.4, 0, 11, 2, 1.4, C.brick, 6);
    for (let i = -6; i <= 6; i++) { const y = 11 + 4 * (1 - (i / 6) ** 2); d.box(i * 4, -i * 1.6, y, y + 2, 4.6, 7, C.gold); d.box(i * 4, -i * 1.6, y + 5, y + 5.8, 4.6, 5, C.cream); }
  }],
  ['کاخ گلستان', 35.6797, 51.4206, 12.5, (d) => { d.box(0, 0, 0, 2, 40, 24, C.leaf); d.box(0, -4, 2, 12, 30, 9, C.cream); d.box(0, -4, 12, 14, 32, 11, C.glass); for (const x of [-13, 13]) { d.box(x, -4, 2, 26, 6, 6, C.sand); dome(d, x, -4, 26, 4, C.glass); } }],
  ['بازار بزرگ', 35.6745, 51.4214, 12.5, (d) => { d.box(0, 0, 0, 7, 36, 26, C.sand); for (const x of [-11, 0, 11]) for (const z of [-7, 6]) dome(d, x, z, 7, 4.5, C.brick); }],
  ['مصلای تهران', 35.733, 51.423, 12, (d) => { d.box(0, 0, 0, 10, 34, 26, C.cream); dome(d, 0, 0, 10, 11, C.glass); for (const x of [-20, 20]) { d.cyl(x, 6, 0, 36, 2, 1.5, C.sand, 8); d.cyl(x, 6, 36, 40, 2.6, 0.4, C.gold, 8); } }],
  ['تئاتر شهر', 35.7013, 51.405, 13, (d) => { d.cyl(0, 0, 0, 3, 18, 18, C.stone, 20); d.cyl(0, 0, 3, 13, 13, 13, C.brick, 20); d.cyl(0, 0, 13, 15, 16, 16, C.cream, 20); d.cyl(0, 0, 15, 20, 10, 6, C.gold, 20); }],
  ['ورزشگاه آزادی', 35.7247, 51.2756, 11.5, (d) => { d.cyl(0, 0, 0, 9, 24, 28, C.stone, 24); d.cyl(0, 0, 9, 10, 24, 24, C.glass, 24); d.cyl(0, 0, 10, 10.5, 13, 13, C.leaf, 24); }],
  ['مسجد سپهسالار', 35.6893, 51.4326, 13, (d) => { d.box(0, 0, 0, 9, 28, 22, C.sand); dome(d, 0, -2, 9, 8, C.glass); for (const x of [-12, 12]) { d.cyl(x, 9, 9, 27, 1.8, 1.4, C.cream, 8); d.cyl(x, 9, 27, 30, 2.3, 0.3, C.gold, 8); } }],
  ['دانشگاه تهران', 35.7012, 51.3953, 13.5, (d) => { for (const x of [-12, -4, 4, 12]) d.box(x, 0, 0, 14 + (Math.abs(x) < 8 ? 6 : 0), 2.5, 5, C.stone); d.box(0, 0, 20, 23, 14, 7, C.cream); hallRoof(d, 0, 0, 0); }],
];
LIST[9][4] = (d) => { for (const x of [-13, -5, 5, 13]) d.box(x, 0, 0, Math.abs(x) < 8 ? 20 : 14, 2.6, 5, C.stone); d.box(-9, 0, 14, 17, 11, 6, C.cream); d.box(9, 0, 14, 17, 11, 6, C.cream); d.box(0, 0, 20, 23, 14, 7, C.cream); };

/* سازنده‌های مشترک برای بناهای بعدی */
const palace = (w, roof) => (d) => { d.box(0, 0, 0, 2, w + 10, 24, C.leaf); d.box(0, 0, 2, 13, w, 13, C.cream); d.box(0, 0, 13, 15, w + 3, 15, C.sand); d.box(0, 0, 15, 20, w * 0.6, 9, roof); };
const museum = (c, r) => (d) => { d.box(0, 0, 0, 11, 30, 18, c); d.box(0, 0, 11, 13, 32, 20, C.cream); d.box(0, 9.5, 0, 9, 9, 1.5, C.navy); if (r) dome(d, 0, 0, 13, r, C.glass); };
const shrine = (c, m) => (d) => { d.box(0, 0, 0, 9, 24, 20, C.cream); dome(d, 0, 0, 9, 8, c); for (const x of [-14, 14]) for (const z of m === 4 ? [-10, 10] : [9]) { d.cyl(x, z, 0, 27, 1.7, 1.3, C.sand, 8); d.cyl(x, z, 27, 30, 2.2, 0.3, C.gold, 8); } };
LIST.push(
  ['حرم امام خمینی', 35.549, 51.367, 10.5, shrine(C.gold, 4)],
  ['فرودگاه مهرآباد', 35.689, 51.313, 11, (d) => { d.box(0, 0, 0, 8, 38, 14, C.glass); d.box(0, 0, 8, 10, 40, 16, C.cream); d.cyl(18, -12, 0, 24, 2.2, 1.8, C.stone, 8); d.cyl(18, -12, 24, 29, 4.5, 4.5, C.navy, 8); }],
  ['ایران مال', 35.753, 51.19, 11, (d) => { d.box(0, 0, 0, 8, 42, 28, C.sand); d.box(0, 0, 8, 14, 28, 18, C.cream); dome(d, 0, 0, 14, 7, C.glass); }],
  ['دریاچه چیتگر', 35.747, 51.213, 11.5, (d) => { d.cyl(0, 0, 0, 1, 26, 26, C.leaf, 18); d.cyl(0, 0, 1, 1.6, 21, 21, C.glass, 18); d.box(12, 8, 1.6, 5, 7, 4, C.cream); }],
  ['کاخ سعدآباد', 35.8205, 51.4235, 11.5, palace(26, C.leaf)],
  ['کاخ نیاوران', 35.812, 51.472, 12, palace(22, C.glass)],
  ['تله‌کابین توچال', 35.827, 51.418, 11.5, (d) => { d.cyl(0, 0, 0, 14, 22, 0.5, C.leaf, 8); d.cyl(16, 6, 0, 10, 8, 0.5, C.stone, 6); d.box(-14, 10, 0, 7, 12, 10, C.cream); d.box(-2, 8, 12, 17, 6, 5, C.red); }],
  ['امامزاده صالح', 35.805, 51.429, 12, shrine(C.glass, 2)],
  ['کتابخانه ملی', 35.7497, 51.436, 12.5, museum(C.brick)],
  ['باغ کتاب', 35.751, 51.431, 13.5, museum(C.sand)],
  ['موزه ملی ایران', 35.6866, 51.4147, 13, (d) => { museum(C.brick)(d); d.box(0, 10, 0, 16, 13, 4, C.brick); d.box(0, 12.5, 0, 12, 7, 1, C.navy); }],
  ['موزه هنرهای معاصر', 35.711, 51.39, 13, (d) => { d.box(0, 0, 0, 8, 30, 20, C.stone); for (const x of [-9, 1, 11]) d.cyl(x, 0, 8, 18, 6, 2, C.sand, 4); }],
  ['مجلس شورای اسلامی', 35.69, 51.434, 13, museum(C.stone, 9)],
  ['ایستگاه راه‌آهن', 35.659, 51.397, 11.5, (d) => { d.box(0, 0, 0, 10, 40, 14, C.stone); d.box(0, 0, 10, 20, 14, 14, C.cream); d.box(0, 7.5, 0, 14, 7, 1, C.navy); }],
  ['کلیسای سرکیس', 35.706, 51.414, 13.5, (d) => { d.box(0, 0, 0, 12, 22, 16, C.cream); d.cyl(0, 0, 12, 20, 6, 6, C.stone, 8); d.cyl(0, 0, 20, 30, 7, 0.4, C.brick, 8); }],
  ['میدان حسن‌آباد', 35.6878, 51.409, 13.5, (d) => { for (const [x, z] of [[-13, -13], [13, -13], [-13, 13], [13, 13]]) { d.box(x, z, 0, 10, 12, 12, C.brick); dome(d, x, z, 10, 6, C.glass); } }],
);

const css = document.createElement('style');
css.textContent = '.lmk{z-index:1;pointer-events:none;width:0;height:0}.lmk>div{position:absolute}.lmk svg{pointer-events:visiblePainted;cursor:pointer;filter:drop-shadow(0 3px 3px #0006)}' +
  '.lmk b{position:absolute;top:100%;left:50%;transform:translateX(-50%);white-space:nowrap;font-size:11px;color:#f9efdc;background:#516089e6;border-radius:10px;padding:1px 8px}';
document.head.append(css);

function mount(map) {
  const items = LIST.map(([name, la, lo, min, paint]) => {
    const d = drawing(); paint(d); const s = d.svg();
    const el = document.createElement('div'); el.className = 'lmk';
    const inner = document.createElement('div'); inner.innerHTML = `${s.html}<b>${name}</b>`;
    Object.assign(inner.style, { left: -s.ax + 'px', top: -s.ay + 'px', width: s.w + 'px', height: s.h + 'px', transformOrigin: `${s.ax}px ${s.ay}px` });
    el.append(inner);
    const tag = inner.querySelector('b');
    inner.querySelector('svg').addEventListener('click', (e) => {
      e.stopPropagation();
      if (name === 'برج میلاد' && window.AztaMilad) window.AztaMilad.confirm(); else tag.hidden = !tag.hidden;
    });
    new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat([lo, la]).addTo(map);
    return { el, inner, min, lo, la, s };
  });
  const update = () => {
    const z = map.getZoom(), k = Math.max(0.75, Math.min(3.2, 1.55 * 2 ** ((z - 14) * 0.42)));
    const used = [];
    for (const it of items) {
      let show = z >= it.min - 0.8;
      if (show) { /* بناهای روی‌هم‌افتاده: مهم‌تر (بالاتر در فهرست) می‌ماند */
        const p = map.project([it.lo, it.la]), hw = Math.max(it.s.w * k, 60) / 2, h = it.s.h * k / 2, r = [p.x - hw, p.y - h, p.x + hw, p.y + h + 16];
        show = !used.some((u) => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] && r[3] > u[1]); if (show) used.push(r);
      }
      it.el.style.display = show ? '' : 'none'; it.inner.style.transform = `scale(${k})`;
    }
  };
  map.on('zoom', update); map.on('moveend', update); update();
}
const wait = setInterval(() => { const m = window.AztaApp && window.AztaApp.map; if (m) { clearInterval(wait); mount(m); } }, 300);
