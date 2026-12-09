/* آمار بازدید بدون کوکی و بدون اطلاعات شخصی (GoatCounter از طریق پیکسل تصویری).
   - اگر provider خالی باشد هیچ درخواستی ارسال نمی‌شود.
   - Do Not Track و ?noanalytics را رعایت می‌کند. */
import cfg from './analytics-config.js';

const q = (k) => { try { return new URLSearchParams(location.search).has(k); } catch (e) { return false; } };
const off = () => {
  if (!cfg.provider || !cfg.code) return true;
  if (cfg.respectDNT && (navigator.doNotTrack === '1' || window.doNotTrack === '1')) return true;
  try { if (q('noanalytics')) localStorage.setItem('azta-noanalytics', '1'); if (localStorage.getItem('azta-noanalytics') === '1') return true; } catch (e) { /* ignore */ }
  return false;
};
const last = {};

export function track(name, title) {
  if (off()) return;
  const now = Date.now();
  if (last[name] && now - last[name] < 3000) return; // جلوگیری از شمارش پشت‌سرهم
  last[name] = now;
  const u = 'https://' + encodeURIComponent(cfg.code) + '.goatcounter.com/count?p=' + encodeURIComponent('/' + name) +
    '&t=' + encodeURIComponent(title || name) + '&e=' + (name === 'view' ? 'false' : 'true') +
    '&s=' + [screen.width, screen.height, Math.round(devicePixelRatio * 100) / 100].join(',') +
    '&r=' + encodeURIComponent(name === 'view' ? document.referrer || '' : '') + '&rnd=' + Math.random().toString(36).slice(2, 8);
  try { new Image().src = u; } catch (e) { /* ignore */ }
}

const MAP = [
  ['#seg button', 'camera', 'v'], ['#thm button', 'theme', 't'], ['#lyr button', 'layer', 'l'],
  ['#cmp', 'tool/companion'], ['#ofl', 'tool/offline'], ['#arb', 'tool/ar'], ['#fol', 'tool/follow'], ['#gps', 'tool/locate'], ['#gear', 'settings']
];

export function initAnalytics() {
  if (off()) return;
  track('view', 'AztA');
  try { if (matchMedia('(display-mode: standalone)').matches) track('event/installed-app-open'); } catch (e) { /* ignore */ }
  window.addEventListener('appinstalled', () => track('event/install'));
  document.addEventListener('click', (e) => {
    for (const [sel, name, attr] of MAP) {
      const el = e.target.closest && e.target.closest(sel);
      if (el) { track('event/' + name + (attr && el.dataset[attr] ? '/' + el.dataset[attr] : '')); return; }
    }
  }, true);
  // هر بار که مسیری محاسبه می‌شود (فقط نوع وسیله، بدون مبدأ و مقصد)
  const R = window.AztaRouter;
  if (R && typeof R.alternatives === 'function' && !R.__tracked) {
    const orig = R.alternatives; R.__tracked = true;
    R.alternatives = function (net, a, b, opt) { track('event/route/' + ((opt && opt.mode) || 'combined')); return orig.apply(this, arguments); };
  }
}
