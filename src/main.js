/* AztA — نقطه‌ی ورود. وابستگی‌ها از npm می‌آیند (دیگر داخل index.html نیستند). */
import './base-ui.js';
import './places-bar.js';
import { initStations } from './i18n-ui.js';
import 'maplibre-gl/dist/maplibre-gl.css';
import './style.css';
import './modern.css';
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

/* iOS نصب‌شده: گاهی ارتفاع صفحه کوتاه‌تر از نمایشگر گزارش می‌شود و نوار خالی پایین می‌ماند.
   وقتی نوار وضعیت شفاف است (safe-area بالا > 0)، ارتفاع را از خود نمایشگر می‌گیریم. */
function fitScreen() {
  if (!navigator.standalone) return;
  const p = document.createElement('div');
  p.style.cssText = 'position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top,0px)';
  document.body.appendChild(p);
  const top = parseFloat(getComputedStyle(p).paddingTop) || 0;
  p.remove();
  const portrait = matchMedia('(orientation: portrait)').matches;
  for (const el of [document.documentElement, document.body, document.getElementById('splash')]) {
    if (!el) continue;
    if (top > 0 && portrait) el.style.setProperty('height', screen.height + 'px', 'important');
    else el.style.removeProperty('height');
  }
}
fitScreen();
addEventListener('orientationchange', () => setTimeout(fitScreen, 300));
