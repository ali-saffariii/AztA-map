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
