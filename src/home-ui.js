/* AztA — صفحه‌ی اصلی سریع‌تر: میانبرها، اشتراک مسیر با لینک، راهنمای نصب.
 * همه‌چیز فقط روی دستگاه است (prefs و azta.places در localStorage)؛ هیچ درخواست شبکه‌ای ندارد. */
/* engine/share.js و engine/prefs.js از src/main.js بارگذاری می‌شوند (فایل‌های UMD فقط در chunk ورودی روی window ثبت می‌شوند). */

const $ = (s) => document.querySelector(s);
const A = () => window.AztaApp;
const toast = (m) => A() && A().toast(m);
const el = (t, p = {}, kids = []) => { const e = document.createElement(t); Object.keys(p).forEach((k) => (k in e ? (e[k] = p[k]) : e.setAttribute(k, p[k]))); kids.forEach((k) => e.append(k)); return e; };
const prefs = () => { try { return window.AztaPrefs.Store(window.localStorage).get(); } catch { return window.AztaPrefs.empty(); } };
const named = () => { try { const a = JSON.parse(localStorage.getItem('azta.places') || '[]'); return Array.isArray(a) ? a.filter((p) => p && typeof p.name === 'string' && isFinite(p.la) && isFinite(p.lo)).slice(0, 2) : []; } catch { return []; } };
const IH = 'azta.ih';
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };
const standalone = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch { return false; } };
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/* ---------- نزدیک‌ترین ایستگاه ---------- */
function nearestStation() {
  const a = A(); if (!a) return;
  const go = () => { const i = a.nearest(); a.selectSt(i); };
  if (a.me()) return go();
  const g = $('#gps'); if (g) g.click(); else return toast('موقعیت در دسترس نیست');
  toast('در حال یافتن موقعیت شما…');
  let n = 0; const t = setInterval(() => { n++; if (a.me()) { clearInterval(t); go(); } else if (n > 40) { clearInterval(t); toast('موقعیت شما پیدا نشد. اجازه‌ی موقعیت را بررسی کنید.'); } }, 300);
}

/* ---------- نصب ---------- */
let deferred = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; });
window.addEventListener('appinstalled', () => { lsSet(IH, '1'); deferred = null; });
function modal(title, lines, actions) {
  const m = el('div', { className: 'md', role: 'dialog', 'aria-modal': 'true', 'aria-label': title });
  m.style.display = 'flex';
  const close = () => m.remove();
  const g = el('div', { className: 'g' }, [el('h2', { textContent: title }), ...lines.map((t) => el('p', { textContent: t })),
    ...actions.map(([lab, fn, cls]) => el('button', { type: 'button', className: 'btn ' + (cls || ''), textContent: lab, onclick: () => { close(); fn && fn(); } }))]);
  m.append(g); m.addEventListener('click', (e) => { if (e.target === m) close(); });
  document.body.append(m); const b = g.querySelector('button'); b && b.focus();
}
function install() {
  lsSet(IH, '1');
  if (deferred) { const d = deferred; deferred = null; d.prompt(); return; }
  if (isIOS()) return modal('نصب AztA روی آیفون', ['در Safari دکمه‌ی اشتراک‌گذاری (مربع با پیکان رو به بالا) را بزنید.', 'گزینه‌ی «افزودن به صفحه‌ی اصلی» را انتخاب کنید.'], [['متوجه شدم', null, 'go']]);
  toast('از منوی مرورگر گزینه‌ی «نصب برنامه» را بزنید');
}
const canOfferInstall = () => !standalone() && lsGet(IH) !== '1' && (!!deferred || isIOS());

/* ---------- ردیف میانبرها ---------- */
let row = null, lastKey = '';
function items() {
  const p = prefs(), out = [];
  out.push({ t: 'نزدیک‌ترین ایستگاه', f: nearestStation, k: 'near' });
  if (p.home) out.push({ t: 'خانه: ' + p.home.n, f: () => A().goPt('d', p.home.la, p.home.lo), k: 'home' + p.home.n });
  if (p.work) out.push({ t: 'محل کار: ' + p.work.n, f: () => A().goPt('d', p.work.la, p.work.lo), k: 'work' + p.work.n });
  if (!p.home && !p.work) out.push({ t: '+ تعیین خانه و کار', f: () => window.AztaSettings && window.AztaSettings.open('places'), k: 'setup' });
  const h = p.hist[0];
  if (h) out.push({ t: 'آخرین مسیر: ' + h.b.n, f: () => { A().goPt('o', h.a.la, h.a.lo); A().goPt('d', h.b.la, h.b.lo); }, k: 'last' + h.a.n + h.b.n });
  named().forEach((x) => out.push({ t: x.name, f: () => A().goPt('d', x.la, x.lo), k: 'n' + x.name }));
  if (canOfferInstall()) out.push({ t: 'نصب AztA', f: install, k: 'inst', cls: 'ins' });
  return out;
}
function wanted() {
  const a = A(); if (!a || !a.od) return false;
  const sug = $('#sug'); if (sug && getComputedStyle(sug).display !== 'none') return false;
  const sm = $('#setm'); if (sm && sm.style.display === 'flex') return false;
  return a.od()[1] == null && !(a.sel && a.sel() != null);
}
function refresh() {
  const top = $('#top'); if (!top) return;
  if (!row) { row = el('div', { id: 'qk', role: 'group', 'aria-label': 'میانبرها' }); const sug = $('#sug'); top.insertBefore(row, sug || null); }
  const show = wanted(), list = show ? items() : [], key = show ? list.map((i) => i.k).join('|') : '';
  row.hidden = !show; if (key === lastKey) return; lastKey = key;
  row.replaceChildren(...list.map((i) => el('button', { type: 'button', className: 'qkb' + (i.cls ? ' ' + i.cls : ''), textContent: i.t, onclick: () => { try { i.f(); } catch (e) { console.warn(e); } } })));
}

/* ---------- اشتراک مسیر ---------- */
const SVG_SHARE = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.6l6.8-4.2M8.6 13.4l6.8 4.2"/></svg>';
function routePts() {
  const a = A(), [O, D] = a.od(), S = a.st(); if (O == null || D == null) return null;
  const op = a.op(), dp = a.dp();
  return { o: op || { la: S[O][1], lo: S[O][2] }, d: dp || { la: S[D][1], lo: S[D][2] } };
}
async function shareRoute() {
  const r = routePts(); if (!r) return toast('ابتدا مبدأ و مقصد را مشخص کنید');
  const city = new URLSearchParams(location.search).get('city');
  const url = window.AztaShare.build(location.origin + location.pathname, r.o, r.d, { city });
  if (!url) return toast('ساخت لینک ممکن نشد');
  try { if (navigator.share) { await navigator.share({ title: window.AztaLang.tr(window.AztaLang.isEn() ? 'مسیر در AztA' : 'مسیر در ازتا'), text: window.AztaLang.tr(window.AztaLang.isEn() ? 'این مسیر را در AztA ببین' : 'این مسیر را در ازتا ببین'), url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); toast('لینک مسیر کپی شد'); } catch { modal('لینک مسیر', [url], [['بستن']]); }
}
const SVG_CMP = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/></svg>';
function injectShare() {
  const acts = document.querySelector('#hd .acts'); if (!acts) return;
  if (!$('#cmpb') && window.Companion) { const c = el('button', { type: 'button', id: 'cmpb', className: 'ib sq2', 'aria-label': 'همراه سفر؛ کتاب و پادکست هم‌اندازه‌ی مسیر' }); c.innerHTML = SVG_CMP; c.onclick = () => { try { window.Companion.open(); } catch (e) { console.warn(e); } }; acts.append(c); }
  if ($('#shr')) return;
  const b = el('button', { type: 'button', id: 'shr', className: 'ib sq2', 'aria-label': 'اشتراک‌گذاری مسیر' }); b.innerHTML = SVG_SHARE; b.onclick = shareRoute; acts.append(b);
}

/* ---------- باز کردن لینک اشتراک ---------- */
function openShared() {
  const c = window.CITYD || {}, bounds = c.bounds || (c.offline && c.offline.bbox) || null;
  const L = window.AztaShare.parse(location.search, bounds); if (!L) return;
  let n = 0; const t = setInterval(() => {
    const a = A(); n++;
    if (a && a.map && a.map.isStyleLoaded()) {
      clearInterval(t);
      try { if (L.o) a.goPt('o', L.o.la, L.o.lo); if (L.d) a.goPt('d', L.d.la, L.d.lo); toast('مسیر اشتراکی باز شد'); } catch (e) { console.warn(e); }
      try { const u = new URL(location.href); u.searchParams.delete('o'); u.searchParams.delete('d'); history.replaceState(null, '', u.toString()); } catch { /* ignore */ }
    } else if (n > 60) clearInterval(t);
  }, 250);
}

/* ---------- راه‌اندازی ---------- */
(function init() {
  let n = 0; const w = setInterval(() => {
    if (A() && A().od && $('#top')) {
      clearInterval(w);
      refresh(); setInterval(refresh, 500);
      const hd = $('#hd'); if (hd) new MutationObserver(injectShare).observe(hd, { childList: true, subtree: true });
      injectShare(); openShared();
    } else if (++n > 80) clearInterval(w);
  }, 150);
})();
