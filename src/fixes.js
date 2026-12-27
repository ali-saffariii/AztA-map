/* اصلاح‌های ظاهری و دسترس‌پذیری */
const css = document.createElement('style');
css.textContent = '#sc{padding-bottom:calc(96px + env(safe-area-inset-bottom,0px))!important}#sug .sg small{white-space:nowrap}'
document.head.append(css);
/* دکمه‌های فقط‌آیکون نام خوانا بگیرند */
const NAMES = { arb: 'واقعیت افزوده', gps: 'موقعیت من', clr: 'پاک کردن', cmp: 'قطب‌نما', fol: 'دنبال کردن', ofl: 'نقشه آفلاین', arx: 'بستن واقعیت افزوده' };
const label = () => document.querySelectorAll('button:not([aria-label])').forEach((b) => {
  if (b.textContent.trim()) return;
  const n = b.title || NAMES[b.id];
  if (n) b.setAttribute('aria-label', n);
});
new MutationObserver(label).observe(document.body, { childList: true, subtree: true });
label();
