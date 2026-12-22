/* پنجره‌ی تنظیمات دسته‌بندی‌شده: منوی کناری فقط سه بخش اصلی دارد و بقیه‌ی گزینه‌ها اینجا هستند. */
const $ = (s) => document.querySelector(s);
const GEAR = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></svg>';
const X = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const m = $('#setm'), tabs = [...document.querySelectorAll('#stabs button')], panels = [...document.querySelectorAll('#setm .sp')];
const azs = (p) => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">${p}</svg>`;
$('#gear').innerHTML = azs(window.AztaIcons.settings); $('#setx').innerHTML = azs(window.AztaIcons.close);
let last = 'look';
try { last = sessionStorage.getItem('stab') || 'look'; } catch {}
function tab(k) {
  if (!panels.some((p) => p.dataset.p === k)) k = 'look';
  last = k; try { sessionStorage.setItem('stab', k); } catch {}
  tabs.forEach((b) => { const on = b.dataset.p === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); b.setAttribute('role', 'tab'); });
  panels.forEach((p) => { p.hidden = p.dataset.p !== k; p.classList.toggle('on', p.dataset.p === k); });
  if (k === 'places' || k === 'a11y' || k === 'data') window.AztaPrefs_ui && window.AztaPrefs_ui.render && window.AztaPrefs_ui.render();
  if (k === 'trip') window.AztaTrip && window.AztaTrip.render();
  if (k === 'look') syncLook();
}
/* زبان رابط: فارسی / English. تغییر زبان صفحه را دوباره بارگذاری می‌کند (منطق در i18n-ui.js). */
const LG = window.AztaLang || { lang: 'fa', L: (fa) => fa, set() {} };
(function buildLang() {
  const look = document.querySelector('#setm .sp[data-p="look"]'); if (!look || $('#langT')) return;
  const h = document.createElement('div'); h.className = 'ds'; h.id = 'langL'; h.textContent = LG.L('زبان', 'Language');
  const g = document.createElement('div'); g.className = 'chips'; g.id = 'langT'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', LG.L('زبان', 'Language')); g.style.gridTemplateColumns = '1fr 1fr';
  [['fa', 'فارسی'], ['en', 'English']].forEach(([k, label]) => {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.lang = k; b.lang = k;
    /* برچسب با ::before نوشته می‌شود تا ترجمه‌ی خودکار در حالت انگلیسی «فارسی» را به «Persian» تبدیل نکند */
    b.dataset.label = label; b.onclick = () => { if (LG.lang !== k) LG.set(k); };
    g.append(b);
  });
  look.prepend(h, g);
  const st = document.createElement('style');
  st.textContent = '#langT button::before{content:attr(data-label)}';
  document.head.appendChild(st);
})();
function syncLang() {
  document.querySelectorAll('#langT button').forEach((b) => { const on = b.dataset.lang === LG.lang; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
}
/* کیفیت زمین سه‌بعدی و پرواز آغازین */
function syncLook() {
  syncLang();
  const A = window.AztaApp; if (!A || !A.quality) return;
  document.querySelectorAll('#q3 button').forEach((b) => b.classList.toggle('on', b.dataset.q === A.quality()));
  document.querySelectorAll('#esT button').forEach((b) => b.classList.toggle('on', b.dataset.s === A.es()));
}
document.querySelectorAll('#q3 button').forEach((b) => { b.onclick = () => { window.AztaApp.setQuality(b.dataset.q); syncLook(); }; });
document.querySelectorAll('#esT button').forEach((b) => { b.onclick = () => { window.AztaApp.setES(b.dataset.s); syncLook(); }; });
/* ابزارهایی که صفحه‌ی دیگری باز می‌کنند (AR، دنبال‌کردن، قطب‌نما، آفلاین) پنجره‌ی تنظیمات را می‌بندند تا روی آن‌ها نیفتد */
document.querySelectorAll('#setm .dg button').forEach((b) => { if (b.id !== 'aut') b.addEventListener('click', () => setTimeout(close, 60)); });
function open(k) { m.style.display = 'flex'; tab(k || last); }
function close() { m.style.display = 'none'; }
$('#gear').onclick = () => open();
$('#setx').onclick = close;
m.addEventListener('click', (e) => { if (e.target === m) close(); });
tabs.forEach((b) => { b.onclick = () => tab(b.dataset.p); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && m.style.display === 'flex') close(); });
window.AztaSettings = { open, close };
tab(last);
