/* AztA — نقطه‌ی ورود. وابستگی‌ها از npm می‌آیند (دیگر داخل index.html نیستند). */
import './base-ui.js';
import './places-bar.js';
import './azta-milad.js';
import './fixes.js';
import './landmarks.js';
import { initStations } from './i18n-ui.js';
import 'maplibre-gl/dist/maplibre-gl.css';
import './style.css';
import './modern.css';
import './ui.css';
import maplibregl from 'maplibre-gl';
import rtlPlugin from './vendor/mapbox-gl-rtl-text.min.js?url';
import '../engine/router.js';
import '../engine/city.js';
import '../engine/street.js';
import '../engine/geocode.js';
import '../engine/fa-text.js';
import '../engine/prefs.js';
import '../engine/share.js';
import './map-art.js';
import './iso.js';
import { initAnalytics } from './analytics.js';

window.maplibregl = maplibregl;
window.AZTA_RTL_PLUGIN = rtlPlugin;

AztaCity.load(AztaCity.cityUrl())
  .then((c) => { window.CITYD = c; initStations(); return import('./app.js'); })
  .then(() => import('./companion.js'))
  .then(() => import('./home-all-ui.js'))
  .then(() => import('./ui.js'))
  .then(() => initAnalytics())
  .catch((e) => {
    console.error(e);
    document.getElementById('splash')?.remove();
    const d = document.createElement('div');
    d.setAttribute('role', 'alert');
    d.className = 'boot-err';
    d.textContent = 'داده‌ی شهر بارگذاری نشد. اتصال یا فایل data را بررسی کنید.';
    document.body.appendChild(d);
  });

/* iOS: جلوگیری از زوم کل اپ و برگرداندن صفحه بعد از بسته شدن کیبورد */
for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });
const azReset = () => setTimeout(() => {
  if (/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) return;
  window.scrollTo(0, 0); document.documentElement.scrollTop = 0; document.body.scrollTop = 0;
}, 120);
document.addEventListener('focusout', azReset);
window.visualViewport?.addEventListener('resize', azReset);

/* اگر iOS اپ را بزرگ یا جابه‌جا کرد، همان لحظه برگردان */
const azUnzoom = () => {
  const v = window.visualViewport, m = document.querySelector('meta[name=viewport]');
  if (v && m && v.scale > 1.01) { const c = m.content; m.content = c.replace('maximum-scale=1', 'maximum-scale=1.0001'); requestAnimationFrame(() => { m.content = c; }); }
  if (!/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) {
    for (const el of [document.documentElement, document.body]) { el.scrollTop = 0; el.scrollLeft = 0; }
    window.scrollTo(0, 0);
  }
};
window.visualViewport?.addEventListener('resize', azUnzoom);
document.addEventListener('scroll', (e) => { if (e.target === document || e.target === document.body) azUnzoom(); }, true);
document.addEventListener('click', () => setTimeout(azUnzoom, 350), true);
