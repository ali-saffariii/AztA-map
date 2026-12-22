/* رابط شخصی‌سازی و دسترس‌پذیری داخل کشوی ابزارها. منطق در engine/prefs.js است. */
import '../engine/prefs.js';
const P = window.AztaPrefs, store = P.Store(window.localStorage), A = () => window.AztaApp;
const $ = (s) => document.querySelector(s);
const el = (t, p = {}, kids = []) => { const e = document.createElement(t); Object.keys(p).forEach(k => k in e ? (e[k] = p[k]) : e.setAttribute(k, p[k])); kids.forEach(k => e.append(k)); return e; };
const pl = (i) => { const s = A().st()[i]; return { n: s[0], la: s[1], lo: s[2] }; };
const idx = (p) => { const S = A().st(); let b = -1, bd = 1e9; S.forEach((s, i) => { if (s[0] !== p.n) return; const d = Math.hypot(s[1] - p.la, s[2] - p.lo); if (d < bd) { bd = d; b = i; } }); return bd < 2e-3 ? b : -1; };

/* ---- دسترس‌پذیری ---- */
function applyA11y() {
  const a = store.get().a11y, r = document.documentElement;
  r.style.setProperty('--fs', String(a.fs)); const mq = (q) => { try { return matchMedia(q).matches; } catch { return false; } };
  r.classList.toggle('hc', !!a.hc || mq('(prefers-contrast: more)')); r.classList.toggle('rm', !!a.rm || mq('(prefers-reduced-motion: reduce)'));
}
export function record(o, d) { const S = A().st(); store.record(pl(o), pl(d)); if (S) renderLists(); }
window.AztaPrefs_ui = { record, render: () => { renderLists(); renderPlaces(); } };

/* ---- مکان‌های ذخیره‌شده با نام دلخواه ---- */
const PK = 'azta.places';
const loadPl = () => { try { const a = JSON.parse(localStorage.getItem(PK) || '[]'); return Array.isArray(a) ? a.filter((p) => p && typeof p.name === 'string' && isFinite(p.la) && isFinite(p.lo)).slice(0, 100) : []; } catch { return []; } };
const savePl = (a) => { try { localStorage.setItem(PK, JSON.stringify(a.slice(0, 100))); } catch {} };
function renderPlaces() {
  const box = $('#npz'); if (!box) return; box.replaceChildren();
  const S = A().st(), [, D] = A().od(), dp = A().dp();
  const inp = el('input', { type: 'text', id: 'pnm', maxLength: 40, placeholder: 'نام مکان (مثلاً خانه‌ی مادربزرگ)', 'aria-label': 'نام مکان' });
  const add = (name, la, lo) => { const nm = (inp.value || name || '').trim().slice(0, 40); if (!nm) return A().toast('یک نام وارد کنید'); const a = loadPl(); a.unshift({ name: nm, la: +la.toFixed(6), lo: +lo.toFixed(6) }); savePl(a); inp.value = ''; renderPlaces(); A().toast('ذخیره شد: ' + nm); };
  box.append(el('div', { className: 'ds', textContent: 'آدرس‌های ذخیره‌شده با نام دلخواه' }), inp,
    el('button', { type: 'button', className: 'wide', textContent: 'ذخیره‌ی مقصد فعلی', disabled: D == null, onclick: () => { if (dp) add(S[D][0], dp.la, dp.lo); else add(S[D][0], S[D][1], S[D][2]); } }),
    el('button', { type: 'button', className: 'wide', textContent: 'ذخیره‌ی نقطه‌ی وسط نقشه', onclick: () => { const c = A().map.getCenter(); add('نقطه‌ی من', c.lat, c.lng); } }));
  const list = loadPl();
  list.forEach((p, i) => {
    const r = el('div', { className: 'pzr' });
    r.append(el('span', { className: 'pnn', textContent: p.name, translate: 'no' }),
      el('button', { type: 'button', textContent: 'مبدأ', 'aria-label': `مبدأ: ${p.name}`, onclick: () => { A().goPt('o', p.la, p.lo); window.AztaSettings && AztaSettings.close(); } }),
      el('button', { type: 'button', textContent: 'مقصد', 'aria-label': `مقصد: ${p.name}`, onclick: () => { A().goPt('d', p.la, p.lo); window.AztaSettings && AztaSettings.close(); } }),
      el('button', { type: 'button', textContent: 'تغییر نام', 'aria-label': `تغییر نام ${p.name}`, onclick: () => { const n = (prompt('نام جدید', p.name) || '').trim().slice(0, 40); if (n) { const a = loadPl(); a[i].name = n; savePl(a); renderPlaces(); } } }),
      el('button', { type: 'button', innerHTML: `<svg viewBox="0 0 24 24" width="16" height="16">${window.AztaIcons.close}</svg>`, 'aria-label': `حذف ${p.name}`, onclick: () => { const a = loadPl(); a.splice(i, 1); savePl(a); renderPlaces(); } }));
    box.append(r);
  });
  if (!list.length) box.append(el('p', { className: 'hint', textContent: 'هنوز مکانی ذخیره نشده. مقصدی را روی نقشه انتخاب کنید (۱ ثانیه نگه‌دارید) و اینجا با یک نام ذخیره کنید.' }));
}

function renderLists() {
  const box = $('#pz'); if (!box) return; const st = store.get(), S = A().st(), [O, D] = A().od();
  box.replaceChildren();
  const go = (p, who) => { const i = idx(p); if (i < 0) return A().toast('این مکان در داده‌ی فعلی نیست'); who === 'a' ? A().go(i, null) : A().go(null, i); };
  const row = (label, p, set) => {
    const r = el('div', { className: 'pzr' });
    r.append(el('b', { textContent: label }), el('span', { textContent: p ? p.n : 'تنظیم نشده' }));
    if (p) r.append(el('button', { textContent: 'برو', type: 'button', 'aria-label': `رفتن به ${label}: ${p.n}`, onclick: () => go(p, 'b') }));
    r.append(el('button', { textContent: 'ثبت از مقصد', type: 'button', 'aria-label': `ثبت مقصد فعلی به‌عنوان ${label}`, disabled: D == null, onclick: () => { set(pl(D)); renderLists(); } }));
    return r;
  };
  box.append(row('خانه', st.home, (p) => store.setHome(p)), row('محل کار', st.work, (p) => store.setWork(p)));
  const chips = (title, items, fn, rm) => {
    if (!items.length) return; box.append(el('div', { className: 'ds', textContent: title }));
    const c = el('div', { className: 'chips' }); items.forEach((it, i) => c.append(...fn(it, i))); box.append(c);
  };
  const favBtn = el('button', { type: 'button', className: 'wide', textContent: D != null && store.isFav(pl(D)) ? 'حذف مقصد فعلی از علاقه‌مندی‌ها' : 'افزودن مقصد فعلی به علاقه‌مندی‌ها', disabled: D == null,
    onclick: () => { store.toggleFav(pl(D)); renderLists(); } });
  const saveBtn = el('button', { type: 'button', className: 'wide', textContent: 'ذخیره‌ی مسیر فعلی', disabled: O == null || D == null,
    onclick: () => { store.saveRoute(pl(O), pl(D), `${pl(O).n} ← ${pl(D).n}`.split(' ← ').reverse().join(' ← ')); renderLists(); } });
  box.append(favBtn, saveBtn);
  chips('علاقه‌مندی‌ها', st.fav, (p) => [el('button', { type: 'button', textContent: p.n, onclick: () => go(p, 'b') })]);
  chips('مسیرهای ذخیره‌شده', st.saved, (r, i) => [el('button', { type: 'button', textContent: `${r.a.n} ← ${r.b.n}`, onclick: () => { const a = idx(r.a), b = idx(r.b); a < 0 || b < 0 ? A().toast('مسیر در داده‌ی فعلی نیست') : A().go(a, b); } }),
    el('button', { type: 'button', innerHTML: `<svg viewBox="0 0 24 24" width="16" height="16">${window.AztaIcons.close}</svg>`, 'aria-label': 'حذف مسیر ذخیره‌شده', onclick: () => { store.removeSaved(i); renderLists(); } })]);
  chips('تاریخچه', st.hist.slice(0, 8), (h) => [el('button', { type: 'button', textContent: `${h.a.n} ← ${h.b.n}`, onclick: () => { const a = idx(h.a), b = idx(h.b); a < 0 || b < 0 ? A().toast('مسیر در داده‌ی فعلی نیست') : A().go(a, b); } })]);
}

function build() {
  const dr = $('#drawer'); if (!dr || $('#pz')) return;
  const seg = (title, key, opts) => {
    const g = el('div', { className: 'chips', role: 'group', 'aria-label': title });
    const draw = () => { g.replaceChildren(...opts.map(([lab, v]) => el('button', { type: 'button', textContent: lab, 'aria-pressed': String(store.get().a11y[key] === v), className: store.get().a11y[key] === v ? 'on' : '', onclick: () => { store.setA11y(key, v); applyA11y(); draw(); } }))); };
    draw(); return [el('div', { className: 'ds', textContent: title }), g];
  };
  const file = el('input', { type: 'file', accept: '.json,application/json', hidden: true, 'aria-label': 'وارد کردن داده‌ی شخصی', onchange: async (e) => {
    try { store.importJSON(await e.target.files[0].text()); applyA11y(); renderLists(); A().toast('داده‌ی شخصی وارد شد'); } catch (x) { A().toast('فایل نامعتبر است'); } e.target.value = ''; } });
  const placesSec = [el('div', { id: 'npz' }), el('div', { className: 'ds', textContent: 'خانه، محل کار و علاقه‌مندی‌ها' }), el('div', { id: 'pz' })];
  const a11ySec = [
    ...seg('اندازه‌ی متن', 'fs', [['عادی', 1], ['بزرگ', 1.25], ['بزرگ‌تر', 1.5]]),
    ...seg('کنتراست بالا', 'hc', [['خاموش', false], ['روشن', true]]),
    ...seg('کاهش حرکت', 'rm', [['خاموش', false], ['روشن', true]])];
  const sec = [
    el('div', { className: 'ds', textContent: 'داده‌ی شخصی (فقط روی همین دستگاه)' }),
    el('div', { className: 'dg' }, [
      el('button', { type: 'button', textContent: 'خروجی JSON', onclick: () => { const u = URL.createObjectURL(new Blob([store.exportJSON()], { type: 'application/json' })); const a = el('a', { href: u, download: 'azta-personal.json' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000); } }),
      el('button', { type: 'button', textContent: 'ورود JSON', onclick: () => file.click() }),
      el('button', { type: 'button', textContent: 'پاک‌کردن تاریخچه', onclick: () => { store.clearHistory(); renderLists(); } }),
      el('button', { type: 'button', textContent: 'پاک‌کردن همه', onclick: () => { if (confirm('همه‌ی داده‌ی شخصی (خانه، کار، علاقه‌مندی‌ها، تاریخچه) پاک شود؟')) { store.clearAll(); applyA11y(); renderLists(); } } })]), file
  ];
  const P1 = $('#sp-places'), P2 = $('#sp-a11y'), P3 = $('#sp-data');
  if (!P1 || !P2 || !P3) return;
  P1.append(...placesSec); P2.append(...a11ySec); P3.append(...sec); renderLists(); renderPlaces();
}
applyA11y(); build();

/* ---- نام‌های قابل‌دسترس برای عناصر پویا ---- */
const live = (s, v) => { const e = $(s); if (e) e.setAttribute('aria-live', v); };
live('#toast', 'polite'); live('#nav', 'polite');
$('#map')?.setAttribute('aria-label', 'نقشه‌ی مترو و حمل‌ونقل عمومی');
$('#drawer')?.setAttribute('aria-label', 'ابزارها و تنظیمات');
document.querySelectorAll('.md').forEach((m) => { m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); });
const fixNames = () => document.querySelectorAll('button:not([aria-label]),input:not([aria-label])').forEach((b) => {
  if (!(b.textContent || '').trim() && !b.getAttribute('title') && !b.placeholder) b.setAttribute('aria-label', b.id ? ({ cmp: 'قطب‌نما', fol: 'دنبال کردن سفر', arb: 'واقعیت افزوده', ofl: 'نقشه‌ی آفلاین', aut: 'چرخش خودکار' }[b.id] || b.id) : 'دکمه'); });
fixNames(); new MutationObserver(fixNames).observe(document.body, { childList: true, subtree: true });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') document.querySelectorAll('.md.on,.md[style*="flex"]').forEach((m) => m.querySelector('.btn.s')?.click()); });
