/* زبان رابط (فارسی/انگلیسی) برای گردشگران: جهت صفحه، ترجمه‌ی متن‌های نمایش‌داده‌شده و صدا.
 * منطق ترجمه در engine/i18n.js است. انتخاب کاربر در localStorage می‌ماند؛ اگر هنوز انتخاب نکرده، فارسی پیش‌فرض است؛
 * فقط وقتی مرورگر هیچ زبان فارسی‌ای ندارد و منطقه‌ی زمانی هم Asia/Tehran نیست، انگلیسی انتخاب می‌شود. تغییر زبان صفحه را دوباره بارگذاری می‌کند (ساده و بی‌خطا). */
import '../engine/i18n.js';

const I = window.AztaI18n;
function detect() {
  try { const q = /[?&]lang=(fa|en)\b/.exec(location.search); if (q) { localStorage.setItem('lang', q[1]); return q[1]; } } catch (e) { /* ignore */ }
  try { const s = localStorage.getItem('lang'); if (s === 'fa' || s === 'en') return s; } catch (e) { /* ignore */ }
  const l = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'fa']);
  if (l.some((x) => /^fa/i.test(x))) return 'fa';
  /* بیشتر گوشی‌های ایران زبان سیستم انگلیسی دارند؛ پس فقط اگر منطقه‌ی زمانی هم ایران نیست انگلیسی می‌شود. */
  let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* ignore */ }
  return tz === 'Asia/Tehran' || tz === 'Iran' ? 'fa' : 'en';
}
const LANG = detect();
const EN = LANG === 'en';
const de = document.documentElement;
de.lang = LANG; de.dir = EN ? 'ltr' : 'rtl';
document.addEventListener('DOMContentLoaded', () => document.body.classList.toggle('en', EN));
if (EN) {
  /* فونت رابط (Gramophone) رقم لاتین را با شکل فارسی نشان می‌دهد؛ برای انگلیسی فونت سیستم */
  const st = document.createElement('style');
  st.textContent = 'html[lang=en]{--font:"Quicksand","Gramophone",system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}html[lang=en] body{line-height:1.5}html[lang=en] .ex-ds,html[lang=en] .ex-mt,html[lang=en] .ex-note{line-height:1.6}html[lang=en] .acc,html[lang=en] .ds{line-height:1.5}';
  document.head.appendChild(st);
}
if (document.body) document.body.classList.toggle('en', EN);

const tr = (s) => (EN ? I.translate(s) : s);
/** برای صدا: متن و زبان/صدای مناسب */
const speech = (s) => (EN ? { text: I.translate(s), lang: 'en-US', re: /^en/i } : { text: I.persianize(s), lang: 'fa-IR', re: /^fa/i });
function set(l) { try { localStorage.setItem('lang', l); } catch (e) { /* ignore */ } location.reload(); }
/** انتخاب متن بر اساس زبان: L('فارسی','English') */
const L = (fa, en) => (EN ? en : fa);
window.AztaLang = { lang: LANG, isEn: () => EN, tr, speech, set, L };

/* نام ایستگاه‌ها پس از بارگذاری داده‌ی شهر */
export function initStations() {
  try { const st = window.CITYD && window.CITYD.data.metro.stations; if (st) I.setStations(st.map((s) => [s.n, s.en])); } catch (e) { /* ignore */ }
}

/* DOM: در انگلیسی همه‌ی متن فارسی ترجمه می‌شود؛ در فارسی واژه‌های لاتینِ مانده (BRT، GPS، …) فارسی می‌شوند */
{
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'NOSCRIPT']);
  const ATTR = ['aria-label', 'placeholder', 'title', 'alt'];
  const need = EN ? I.hasPersian : (v) => /[A-Za-z]/.test(v), conv = EN ? I.translate : I.persianize;
  const own = (n) => { const e = n.nodeType === 1 ? n : n.parentNode; return !!(e && e.closest && e.closest('[translate="no"]')); };   /* متن وارد‌شده‌ی خود کاربر دست‌نخورده می‌ماند */
  const tText = (n) => { const v = n.nodeValue; if (v && need(v) && !own(n)) { const t = conv(v); if (t !== v) n.nodeValue = t; } };
  const tAttrs = (el) => ATTR.forEach((a) => { const v = el.getAttribute && el.getAttribute(a); if (v && need(v) && !own(el)) { const t = conv(v); if (t !== v) el.setAttribute(a, t); } });
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { if (!SKIP.has(root.parentNode && root.parentNode.nodeName)) tText(root); return; }
    if (root.nodeType !== 1 || SKIP.has(root.nodeName)) return;
    tAttrs(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null);
    let n = w.nextNode();
    while (n) {
      if (n.nodeType === 3) { if (!SKIP.has(n.parentNode.nodeName)) tText(n); } else if (SKIP.has(n.nodeName)) { n = w.nextSibling() || w.nextNode(); continue; } else tAttrs(n);
      n = w.nextNode();
    }
  }
  let busy = false;
  const run = () => { busy = true; try { initStations(); walk(document.body); } finally { busy = false; } };
  const mo = new MutationObserver((ms) => {
    if (busy) return;
    busy = true;
    try {
      for (const m of ms) {
        if (m.type === 'childList') m.addedNodes.forEach(walk);
        else if (m.type === 'characterData') tText(m.target);
        else if (m.type === 'attributes') tAttrs(m.target);
      }
    } finally { busy = false; }
  });
  const start = () => { run(); mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR }); document.title = EN ? 'AztA' : I.persianize(document.title); };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  /* داده‌ی شهر بعداً می‌رسد؛ چند بار دوباره ترجمه تا نام ایستگاه‌ها هم بیاید */
  let k = 0; const t = setInterval(() => { if (window.CITYD) { initStations(); run(); } if (++k > 20) clearInterval(t); }, 400);
}
