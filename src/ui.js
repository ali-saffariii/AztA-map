/* چیدمان طبق طرح‌ها؛ دکمه‌ها همان دکمه‌های اصلی را می‌زنند */
import ICON from './icons.js';
const $ = (q) => document.querySelector(q);
const EN = document.body.classList.contains('en') || document.documentElement.lang === 'en';
const L = (fa, en) => (EN ? en : fa);
const svg = (n) => ICON[n];
const circ = (i, t, a) => `<button type="button" class="uc" data-a="${a}"><i>${svg(i)}</i><span translate="no">${t}</span></button>`;
const get = (k) => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const chips = (l) => l.map((n) => `<button type="button" data-q="${n.replace(/[<>&"]/g, '')}">${n.replace(/[<>&"]/g, '')}</button>`).join('');

const box = document.createElement('div'); box.id = 'udr';
box.innerHTML = '<div class="ug">' + [['top',L('بالا', 'Top'),'#seg [data-v=top]'],['iso',L('ایزومتریک', 'Isometric'),'#seg [data-v=iso]'],['lang',L('زبان', 'Language'),'@lang'],['tour',L('گردشگری', 'Explore'),'#exb'],['night',L('شب', 'Night'),'#thm [data-t=night]'],['day',L('روز', 'Day'),'#thm [data-t=light]'],['mount',L('کوه', 'Mountain'),'#thm [data-t=nature]'],['dens',L('تراکم', 'Density'),'#densbtn'],['metro',L('مترو', 'Metro'),'#lyr [data-l=metro]'],['brt',L('بی‌آرتی', 'BRT'),'#lyr [data-l=brt]'],['bus',L('اتوبوس', 'Bus'),'#lyr [data-l=bus]'],['trail',L('مسیر کوه', 'Trails'),'#lyr [data-l=mt]']].map(([i,t,a]) => circ(i,t,a)).join('') + '</div><div class="uh"><b translate="no">' + L('مکان‌های منتخب که ثبت کردی', 'Your saved places') + '</b><button type="button" data-a="@places">' + svg('plus') + '</button></div><div class="ur" id="upl"></div><div class="uh"><b translate="no">' + L('تاریخچه سفرهایی که رفتی', 'Your trip history') + '</b><button type="button" data-a="#ofl" aria-label="' + L('دانلود نقشه‌ی آفلاین', 'Download offline map') + '">' + svg('hist') + '</button></div><div class="ur" id="uhs"></div>';
$('#drawer').append(box);

const eye = document.createElement('button'); eye.id = 'ueye'; eye.type = 'button'; eye.setAttribute('aria-label', L('نمایش پنل', 'Show panel'));
eye.innerHTML = '<svg viewBox="243 38.4 155.2 93.6"><path fill="currentColor" d="M397.79,85.16a15.46,15.46,0,0,0-8.22-13.66L344.12,45.25l-.9-.52-.06,0h0a45.92,45.92,0,0,0-15.61-5.37h0c-1-.16-2.09-.28-3.15-.37l-.46,0-.76,0-.68,0-.63,0-1.19,0h-.32l-1.18,0-.64,0-.68,0-.76,0-.45,0c-1.07.09-2.12.21-3.16.37h0a45.9,45.9,0,0,0-15.62,5.37h0l-.06,0c-.3.17-.6.34-.89.52L251.43,71.5a15.46,15.46,0,0,0-.06,27.29h0l46.48,26.84h0A45.9,45.9,0,0,0,313.46,131h0c1,.16,2.09.28,3.16.37l.45,0,.76,0,.68,0,.64,0,1.18,0h.32l1.19,0,.63,0,.68,0,.76,0,.46,0c1.06-.09,2.11-.21,3.15-.37h0a46,46,0,0,0,15.62-5.37h0l46.48-26.84h0A15.45,15.45,0,0,0,397.79,85.16Zm-92.72,0a15.43,15.43,0,1,1,15.43,15.45A15.45,15.45,0,0,1,305.07,85.16Z"/></svg>';
document.body.append(eye);
eye.onclick = () => document.body.classList.toggle('usheet');

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a],[data-q]'); if (!b) return;
  const { a, q } = b.dataset;
  if (q) { const f = $('#fb'); f.value = q; f.focus(); f.dispatchEvent(new Event('input', { bubbles: true })); return; }
  if (a === '@lang') { try { localStorage.setItem('lang', document.documentElement.lang === 'en' ? 'fa' : 'en'); } catch {} location.reload(); }
  else if (a === '@places') { $('#gear').click(); $('#stabs [data-p=places]').click(); }
  else if (a === '@info') document.body.classList.toggle('uinfo');
  else if (a === '@tc') mate();
  else if (a === '@go') ($('#go') || $('#eo'))?.click();
  else if (a === '@share') {
    const text = ($('#eo')?.textContent.trim() || '') + ' ← ' + ($('#ed')?.textContent.trim() || '');
    if (navigator.share) navigator.share({ title: 'AztA', text, url: location.href }).catch(() => {});
    else navigator.clipboard?.writeText(text + '\n' + location.href).then(() => { b.querySelector('span').textContent = L('کپی شد', 'Copied'); }).catch(() => {});
  }
  else if (a === '@tcx') $('#umate')?.remove();
  else if (a === '@save') {
    const r = ($('#eo')?.textContent.trim() || '') + ' ← ' + ($('#ed')?.textContent.trim() || '');
    try { localStorage.setItem('usaved', JSON.stringify([r, ...get('usaved').filter((x) => x !== r)].slice(0, 10))); b.querySelector('span').textContent = L('ذخیره شد', 'Saved'); } catch {}
  }
  else $(a)?.click();
});

function details(el) {
  const name = el.querySelector('.ttl b')?.textContent.trim();
  const list = window.AztaApp?.st() || [], i = list.findIndex((x) => x[0] === name || window.AztaI18n?.translate?.(x[0]) === name);
  if (i < 0) return;
  const f = window.CITYD?.data.metro.stations[i]?.facilities || {};
  const v = (x) => (x === true ? L('داره', 'Yes') : x === false ? L('نداره', 'No') : L('اطلاعی ندارم', 'Unknown'));
  const lines = list[i][3].map((n) => Number(n).toLocaleString(L('fa-IR', 'en-US'))).join(L(' و ', ' & '));
  el.insertAdjacentHTML('afterend', `<div class="ud" translate="no"><b>${L('خط شماره', 'Line')} ${lines}</b>` + [[L('آسانسور', 'Elevator'), f.elevator], [L('سرویس بهداشتی', 'Restroom'), f.toilet], [L('پارکینگ دوچرخه', 'Bike parking'), f.bicycle_parking], [L('پارکینگ خودرو', 'Car parking'), f.parking], [L('دسترسی ویلچر', 'Wheelchair access'), f.wheelchair]].map(([k, x]) => `<p>${k}: ${v(x)}</p>`).join('') + '</div>');
}
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
let cd;
async function mate(cat = 'all') {
  try { cd ||= await (await fetch('./companion-data.json')).json(); } catch { return; }
  let m = $('#umate');
  if (!m) { m = document.createElement('div'); m.id = 'umate'; m.className = 'g'; m.setAttribute('role', 'dialog'); document.body.append(m); }
  const items = cd.items.filter((x) => cat === 'all' || x.category === cat).slice(0, 12);
  m.innerHTML = `<div class="mh"><b translate="no">${svg('mate')}${L('همراه سفر', 'Travel companion')}</b><button type="button" class="ib" data-a="@tcx" aria-label="بستن">${svg('close')}</button></div><div class="mt" translate="no">` +
    [['all', L('همه', 'All')], ['audiobook', L('کتاب صوتی', 'Audiobooks')], ['book', L('کتاب متنی', 'Books')], ['podcast', L('پادکست', 'Podcasts')]].map(([k, t]) => `<button type="button" data-c="${k}" class="tc-chip${k === cat ? ' on' : ''}">${t}</button>`).join('') + '</div><div class="ml">' +
    items.map((x) => {
      const p = cd.platforms.find((q) => q.id === x.platform);
      const url = x.url || p?.searchUrl?.replace('{q}', encodeURIComponent(x.title)) || p?.home || '';
      return `<article class="tc-card"><b>${svg('head')}<span>${esc(x.title)}${x.author ? ' – ' + esc(x.author) : ''}</span></b><p>${esc(x.desc)}</p><footer><span>${x.minutes ? Number(x.minutes).toLocaleString('fa-IR') + ' دقیقه' : ''}</span>${/^https:/.test(url) ? `<a href="${esc(url)}" target="_blank" rel="noopener">جست‌وجو در ${esc(p?.name)}${svg('plus')}</a>` : ''}</footer></article>`;
    }).join('') + '</div>';
  m.querySelectorAll('[data-c]').forEach((c) => { c.onclick = () => mate(c.dataset.c); });
}

const sync = () => {
  const hd = $('#hd'), route = hd.querySelector('.rt2'), st = hd.querySelector('.stn');
  document.body.classList.toggle('uopen', !!(route || st));
  if (route && !hd.querySelector('.ua')) {
    const d = document.createElement('div'); d.className = 'ua';
    d.innerHTML = [['go',L('شروع', 'Start'),'@go'],['mate',L('همراه سفر', 'Companion'),'@tc'],['share',L('انتشار', 'Share'),'@share'],['save',L('ذخیره', 'Save'),'@save'],['info',L('اطلاعات', 'Info'),'@info'],['close',L('بستن', 'Close'),'#clr']].map(([i,t,a]) => circ(i,t,a)).join('');
    route.before(d);
    const to = route.querySelector('#ed')?.textContent.trim();
    if (to) try { localStorage.setItem('uhist', JSON.stringify([to, ...get('uhist').filter((x) => x !== to)].slice(0, 6))); } catch {}
  }
  document.body.classList.toggle('uroute', !!route);
  if (!route) document.body.classList.remove('uinfo');
  for (const nm of route ? route.querySelectorAll('.nm') : []) {
    const t = [...nm.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
    if (t) { const s = document.createElement('span'); s.textContent = t.textContent.trim().replace(/^نقطه‌ی انتخابی · /, ''); t.replaceWith(s); }
  }
  if (st && !hd.querySelector('.ud')) details(st);
  if (st && !hd.querySelector('.ux')) st.insertAdjacentHTML('beforeend', `<button type="button" class="ux ib" data-a="#clr" aria-label="بستن">${svg('close')}</button>`);
};
new MutationObserver(sync).observe($('#hd'), { childList: true, subtree: true });
new MutationObserver(() => {
  if (!$('#drawer').classList.contains('open')) return;
  let h = []; try { h = window.AztaPrefs.Store(localStorage).get().hist.map((x) => x.b.n); } catch {}
  $('#uhs').innerHTML = chips([...new Set([...h, ...get('uhist')])].slice(0, 8));
  $('#upl').innerHTML = chips([...get('usaved'), ...[...document.querySelectorAll('#sp-places b')].map((x) => x.textContent.trim())].slice(0, 8));
}).observe($('#drawer'), { attributeFilter: ['class'] });
sync();

/* آیکون‌های طرح روی دکمه‌های اصلی */
const paint = () => {
  document.querySelectorAll('.modes [data-pm]').forEach((b) => { const i = ICON[b.dataset.pm === 'metro' ? 'm' : b.dataset.pm === 'bus' ? 'bs' : b.dataset.pm === 'brt' ? 'b' : b.dataset.pm], o = b.querySelector('svg:not([data-u])'); if (i && o) o.outerHTML = i.replace('<svg', '<svg data-u="1"'); });
  const m = $('#asx .as-in .ib'); if (m && !m.querySelector('[data-u]')) m.innerHTML = ICON.mic.replace('<svg', '<svg data-u="1"');
};
const marks = () => box.querySelectorAll('.uc').forEach((c) => {
  const t = c.dataset.a[0] === '@' ? null : $(c.dataset.a);
  const v = !!t && (t.classList.contains('on') || t.getAttribute('aria-pressed') === 'true' || t.getAttribute('aria-selected') === 'true');
  if (c.classList.contains('sel') !== v) c.classList.toggle('sel', v);
});
new MutationObserver(marks).observe($('#drawer'), { subtree: true, attributeFilter: ['class', 'aria-pressed', 'aria-selected'], childList: false });
marks(); paint();

/* جزئیات طرح: ستاره‌ی جست‌وجو، عنوان دستیار، پنهان‌کردن چیپ اضافه */
const fit = () => {
  const d = $('#top .dot.b'); if (d && !$('#top .ustar')) d.insertAdjacentHTML('afterend', '<i class="ustar">' + ICON.mate + '</i>');
  const t = $('#asx .as-hd>b');
  if (t && !t.querySelector('svg')) {
    t.setAttribute('translate', 'no'); t.innerHTML = ICON.ast + L('دستیار هوشمند سفر', 'Smart trip assistant');
    const q = $('#asx .as-q'); if (q) q.placeholder = L('آدرس یا مقصدت رو بنویس یا بگو …', 'Type or say where to go…');
  }
  document.querySelectorAll('#top button:not([data-uhide]),#qk button:not([data-uhide])').forEach((b) => { if (/^(آخرین مسیر|Last )/.test(b.textContent)) b.dataset.uhide = '1'; });
};
fit();

/* وقتی کیبورد باز است پنل دستیار بالای آن می‌ماند */
const vv = window.visualViewport;
if (vv) {
  const kb = () => {
    const h = Math.max(0, innerHeight - vv.height - vv.offsetTop), r = document.documentElement;
    const open = h > 120;
    r.classList.toggle('kb', open);
    if (open) { r.style.setProperty('--kb', h + 8 + 'px'); r.style.setProperty('--vh', vv.height + 'px'); }
    else { r.style.removeProperty('--kb'); r.style.removeProperty('--vh'); }
  };
  vv.addEventListener('resize', kb); vv.addEventListener('scroll', kb);
}

/* آیکون‌های دکمه‌های بالا از خود طرح */
const topIcons = () => ['asb', 'gps'].forEach((k) => { const b = $('#' + k); if (b && !b.querySelector('[data-u]')) b.innerHTML = ICON[k].replace('<svg', '<svg data-u="1"'); });
new MutationObserver(topIcons).observe($('#top'), { childList: true, subtree: true });
topIcons();

/* تایپ در دستیار: پنل بالا می‌رود تا کیبورد رویش نیفتد */
let tt;
const typing = (on) => $('#asx')?.classList.toggle('typing', on);
document.addEventListener('focusin', (e) => { if (e.target.matches('#asx .as-q')) { clearTimeout(tt); typing(true); } });
document.addEventListener('focusout', (e) => { if (e.target.matches('#asx .as-q')) tt = setTimeout(() => typing(false), 300); });
window.visualViewport?.addEventListener('scroll', () => document.documentElement.style.setProperty('--vt', window.visualViewport.offsetTop + 'px'));

/* سنجاق کنار مبدأ و مقصد */
const pins = () => document.querySelectorAll('#hd .rt2 .nm').forEach((b) => { if (!b.querySelector('svg')) b.insertAdjacentHTML('afterbegin', b.id === 'ed' ? ICON.pin.replace(/Z[^"Z]*Z"/, 'Z"') : ICON.pin); });
new MutationObserver(pins).observe($('#hd'), { childList: true, subtree: true });
pins();

let queued = false;
new MutationObserver(() => {
  if (queued) return;
  queued = true;
  setTimeout(() => { queued = false; paint(); fit(); }, 120);
}).observe(document.body, { childList: true, subtree: true });
/* iOS هنگام باز شدن کیبورد صفحه را جابه‌جا می‌کند؛ برمی‌گردانیم */
document.addEventListener('focusin', (e) => { if (e.target.matches('#asx .as-q')) setTimeout(() => window.scrollTo(0, 0), 250); });
