/* ساخت نسخه‌ی تک‌فایلی AztA:  node tools/build-standalone.mjs
   خروجی (پوشه‌ی dist-standalone):
     azta-standalone.html  — کد خوانا + داده‌ی اصلی شهر داخل همان فایل؛ با باز کردن فایل کار می‌کند.
     azta-code-only.html   — فقط کد (برای ویرایش با هوش مصنوعی)؛ داده از AZTA_DATA_BASE خوانده می‌شود.
   کتابخانه‌ی نقشه، فونت و افزونه‌ی راست‌به‌چپ از CDN با نسخه‌ی ثابت بارگذاری می‌شوند. */
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const ML = '5.24.1';
const CDN = 'https://cdn.jsdelivr.net/npm';
const RTL = CDN + '/@mapbox/mapbox-gl-rtl-text@0.2.3/mapbox-gl-rtl-text.min.js';

const shim = {
  name: 'standalone-shims',
  setup(b) {
    b.onResolve({ filter: /^maplibre-gl$/ }, () => ({ path: 'maplibre-gl', namespace: 'g' }));
    b.onResolve({ filter: /^maplibre-gl\/.*\.css$/ }, () => ({ path: 'empty', namespace: 'e' }));
    b.onResolve({ filter: /mapbox-gl-rtl-text\.min\.js\?url$/ }, () => ({ path: 'rtl', namespace: 'r' }));
    // ماژول‌های engine هم با window و هم با module.exports کار می‌کنند؛ در bundle باید فقط window را بگیرند.
    b.onLoad({ filter: /[\\/]engine[\\/][^\\/]+\.js$/ }, (a) => ({
      contents: readFileSync(a.path, 'utf8').replace(/typeof module (?:!== 'undefined'|=== 'object') && module\.exports/g, 'false'), loader: 'js' }));
    b.onLoad({ filter: /.*/, namespace: 'g' }, () => ({ contents: 'module.exports = window.maplibregl;', loader: 'js' }));
    b.onLoad({ filter: /.*/, namespace: 'e' }, () => ({ contents: '', loader: 'css' }));
    b.onLoad({ filter: /.*/, namespace: 'r' }, () => ({ contents: `export default ${JSON.stringify(RTL)};`, loader: 'js' }));
  }
};

const r = await build({
  entryPoints: ['src/main.js'], bundle: true, format: 'iife', write: false, outdir: 'out', minify: false,
  target: 'es2020', loader: { '.woff2': 'dataurl' }, legalComments: 'none', plugins: [shim], logLevel: 'error',
  define: { 'import.meta.env.MODE': '"production"' }
});
const js = r.outputFiles.find((f) => f.path.endsWith('.js')).text;
const css = (r.outputFiles.find((f) => f.path.endsWith('.css')) || { text: '' }).text;

const rd = (p) => readFileSync(p, 'utf8');
let html = rd('index.html');
const MILAD = '<script>window.AZTA_MILAD=' + JSON.stringify(rd('public/milad.html')).replace(/</g, '\\u003c') + '</' + 'script>';
const VEC = '<script>window.AZTA_MILAD_VEC=' + JSON.stringify(rd('public/milad-vector.html')).replace(/</g, '\\u003c') + '</' + 'script>';
html = html.replace('</head>', () => MILAD + VEC + '</head>');
html = html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/,
  `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; img-src 'self' data: blob: https:; media-src 'self' blob: https:; font-src 'self' data: https://cdn.jsdelivr.net; connect-src * data: blob:; worker-src 'self' blob:; child-src blob:; object-src 'none'; base-uri 'none'; form-action 'none'">`);
html = html.replace(/<link rel="(apple-touch-icon|icon|manifest)"[^>]*>/g, '');
html = html.replace('</head>',
  `<link rel="stylesheet" href="${CDN}/maplibre-gl@${ML}/dist/maplibre-gl.css">\n<style>\n/* ===== CSS: style.css + modern.css ===== */\n${css}\n</style>\n</head>`);
html = html.replace(/<script type="module" src="\/src\/main.js"><\/script>/, '');

const SHIM = (inline) => `<script>
/* ===== تنظیم داده =====
   AZTA_DATA_BASE: آدرس پوشه‌ای که data/ و companion-data.json داخل آن هستند (مثلاً آدرس GitHub Pages خودتان).
   خالی = کنار همین فایل. */
window.AZTA_DATA_BASE = window.AZTA_DATA_BASE || '';
${inline ? 'window.AZTA_INLINE = JSON.parse(document.getElementById("azta-data").textContent);' : 'window.AZTA_INLINE = {};'}
(function () {
  var f = window.fetch.bind(window);
  window.fetch = function (u, o) {
    if (typeof u === 'string' && !/^([a-z][a-z0-9+.-]*:|\\/\\/)/i.test(u)) {
      var k = u.replace(/^\\.\\//, '').split('?')[0];
      if (window.AZTA_INLINE[k]) return Promise.resolve(new Response(window.AZTA_INLINE[k], { status: 200, headers: { 'Content-Type': 'application/json' } }));
      if (window.AZTA_DATA_BASE) return f(window.AZTA_DATA_BASE.replace(/\\/?$/, '/') + k, o);
    }
    return f(u, o);
  };
})();
</script>`;

const mlTag = `<script src="${CDN}/maplibre-gl@${ML}/dist/maplibre-gl.js"></script>`;
const app = `<script>\n/* ===== کد برنامه: engine/*.js + src/*.js (خوانا، بدون minify) ===== */\n${js.replace(/<\/script/gi, '<\\/script')}\n</script>`;

const out = (inline) => {
  let h = html.replace('</body>', '');
  let data = '';
  if (inline) {
    const files = { 'data/tehran.json': 'public/data/tehran.json', 'data/tehran-tracks.json': 'public/data/tehran-tracks.json', 'companion-data.json': 'public/companion-data.json' };
    const o = {}; for (const [k, p] of Object.entries(files)) o[k] = rd(p);
    data = `<script type="application/json" id="azta-data">\n${JSON.stringify(o).replace(/</g, '\\u003c')}\n</script>\n`;
  }
  return h + (inline ? '<!-- ===== DATA: ویرایش نکنید ===== -->\n' + data : '') + SHIM(inline) + '\n' + mlTag + '\n' + app + '\n</body></html>\n';
};
mkdirSync('dist-standalone', { recursive: true });
writeFileSync('dist-standalone/azta-standalone.html', out(true));
writeFileSync('dist-standalone/azta-code-only.html', out(false));
console.log('ok');
