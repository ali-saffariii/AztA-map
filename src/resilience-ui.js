/* وضعیت شبکه: وقتی اینترنت قطع شود نواری پایدار (نه فقط toast) می‌گوید چه کارهایی هنوز ممکن است. */
const L = (fa, en) => (window.AztaLang ? window.AztaLang.L(fa, en) : fa);
let bar = null;
function show() {
  if (bar) return;
  bar = document.createElement('div');
  bar.id = 'net'; bar.setAttribute('role', 'status'); bar.setAttribute('aria-live', 'polite');
  bar.textContent = L('اینترنت قطع است. مسیریابی بین ایستگاه‌ها کار می‌کند؛ نقشه فقط در محدوده‌ی ذخیره‌شده‌ی آفلاین نمایش داده می‌شود و جست‌وجوی آدرس ممکن نیست.',
    'You are offline. Station routing still works; the map only shows areas saved for offline use, and address search is unavailable.');
  document.body.appendChild(bar);
}
function hide() {
  if (!bar) return;
  bar.remove(); bar = null;
  try { window.AztaApp && window.AztaApp.toast && window.AztaApp.toast(L('اینترنت وصل شد', 'Back online')); } catch (e) { /* ignore */ }
}
window.addEventListener('offline', show);
window.addEventListener('online', hide);
if (navigator.onLine === false) show();
