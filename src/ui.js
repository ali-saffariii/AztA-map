/* چیدمان طبق طرح‌ها؛ دکمه‌ها همان دکمه‌های اصلی را می‌زنند */
import ICON from './icons.js';
const $ = (q) => document.querySelector(q);
const svg = (n) => ICON[n];
const circ = (i, t, a) => `<button type="button" class="uc" data-a="${a}"><i>${svg(i)}</i><span>${t}</span></button>`;
const get = (k) => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const chips = (l) => l.map((n) => `<button type="button" data-q="${n.replace(/[<>&"]/g, '')}">${n.replace(/[<>&"]/g, '')}</button>`).join('');

const box = document.createElement('div'); box.id = 'udr';
box.innerHTML = '<div class="ug">' + [['top','بالا','#seg [data-v=top]'],['iso','ایزومتریک','#seg [data-v=iso]'],['lang','زبان','@lang'],['tour','گردشگری','#exb'],['night','شب','#thm [data-t=night]'],['day','روز','#thm [data-t=light]'],['mount','کوه','#thm [data-t=nature]'],['dens','تراکم','#densbtn'],['metro','مترو','#lyr [data-l=metro]'],['brt','بی‌آرتی','#lyr [data-l=brt]'],['bus','اتوبوس','#lyr [data-l=bus]'],['trail','مسیر کوه','#lyr [data-l=mt]']].map(([i,t,a]) => circ(i,t,a)).join('') + '</div><div class="uh"><b>مکان‌های منتخب که ثبت کردی</b><button type="button" data-a="@places">' + svg('plus') + '</button></div><div class="ur" id="upl"></div><div class="uh"><b>تاریخچه سفرهایی که رفتی</b><i>' + svg('hist') + '</i></div><div class="ur" id="uhs"></div>';
$('#drawer').append(box);

const eye = document.createElement('button'); eye.id = 'ueye'; eye.type = 'button'; eye.setAttribute('aria-label', 'نمایش پنل');
eye.innerHTML = '<svg viewBox="0 0 40 24"><path fill="currentColor" d="M17 1q3-2 6 0l15 8q3 3 0 6l-15 8q-3 2-6 0L2 15q-3-3 0-6z"/><circle cx="20" cy="12" r="4" fill="var(--on)"/></svg>';
document.body.append(eye);
eye.onclick = () => document.body.classList.toggle('usheet');

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a],[data-q]'); if (!b) return;
  const { a, q } = b.dataset;
  if (q) { const f = $('#fb'); f.value = q; f.focus(); f.dispatchEvent(new Event('input', { bubbles: true })); return; }
  if (a === '@lang') { try { localStorage.setItem('lang', document.documentElement.lang === 'en' ? 'fa' : 'en'); } catch {} location.reload(); }
  else if (a === '@places') { $('#gear').click(); $('#stabs [data-p=places]').click(); }
  else if (a === '@info') $('#sc').scrollBy({ top: 250, behavior: 'smooth' });
  else if (a === '@tc') mate();
  else if (a === '@go') ($('#go') || $('#eo'))?.click();
  else if (a === '@share') {
    const text = ($('#eo')?.textContent.trim() || '') + ' ← ' + ($('#ed')?.textContent.trim() || '');
    if (navigator.share) navigator.share({ title: 'AztA', text, url: location.href }).catch(() => {});
    else navigator.clipboard?.writeText(text + '\n' + location.href).then(() => { b.querySelector('span').textContent = 'کپی شد'; }).catch(() => {});
  }
  else if (a === '@tcx') $('#umate')?.remove();
  else if (a === '@save') {
    const r = ($('#eo')?.textContent.trim() || '') + ' ← ' + ($('#ed')?.textContent.trim() || '');
    try { localStorage.setItem('usaved', JSON.stringify([r, ...get('usaved').filter((x) => x !== r)].slice(0, 10))); b.querySelector('span').textContent = 'ذخیره شد'; } catch {}
  }
  else $(a)?.click();
});

function details(el) {
  const name = el.querySelector('.ttl b')?.textContent.trim();
  const list = window.AztaApp?.st() || [], i = list.findIndex((x) => x[0] === name);
  if (i < 0) return;
  const f = window.CITYD?.data.metro.stations[i]?.facilities || {};
  const v = (x) => (x === true ? 'داره' : x === false ? 'نداره' : 'اطلاعی ندارم');
  const lines = list[i][3].map((n) => Number(n).toLocaleString('fa-IR')).join(' و ');
  el.insertAdjacentHTML('afterend', `<div class="ud"><b>خط شماره ${lines}</b>` + [['آسانسور', f.elevator], ['سرویس بهداشتی', f.toilet], ['پارکینگ دوچرخه', f.bicycle_parking], ['پارکینگ خودرو', f.parking], ['دسترسی ویلچر', f.wheelchair]].map(([k, x]) => `<p>${k}: ${v(x)}</p>`).join('') + '</div>');
}
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
let cd;
async function mate(cat = 'all') {
  try { cd ||= await (await fetch('./companion-data.json')).json(); } catch { return; }
  let m = $('#umate');
  if (!m) { m = document.createElement('div'); m.id = 'umate'; m.className = 'g'; m.setAttribute('role', 'dialog'); document.body.append(m); }
  const items = cd.items.filter((x) => cat === 'all' || x.category === cat).slice(0, 12);
  m.innerHTML = `<div class="mh"><b>${svg('mate')}همراه سفر</b><button type="button" class="ib" data-a="@tcx" aria-label="بستن">${svg('close')}</button></div><div class="mt">` +
    [['all', 'همه'], ['audiobook', 'کتاب صوتی'], ['book', 'کتاب متنی'], ['podcast', 'پادکست']].map(([k, t]) => `<button type="button" data-c="${k}" class="tc-chip${k === cat ? ' on' : ''}">${t}</button>`).join('') + '</div><div class="ml">' +
    items.map((x) => {
      const p = cd.platforms.find((q) => q.id === x.platform);
      const url = x.url || p?.searchUrl?.replace('{q}', encodeURIComponent(x.title)) || p?.home || '';
      return `<article class="tc-card"><b>🎧 ${esc(x.title)}${x.author ? ' – ' + esc(x.author) : ''}</b><p>${esc(x.desc)}</p><footer><span>${x.minutes ? Number(x.minutes).toLocaleString('fa-IR') + ' دقیقه' : ''}</span>${/^https:/.test(url) ? `<a href="${esc(url)}" target="_blank" rel="noopener">جست‌وجو در ${esc(p?.name)} ✚</a>` : ''}</footer></article>`;
    }).join('') + '</div>';
  m.querySelectorAll('[data-c]').forEach((c) => { c.onclick = () => mate(c.dataset.c); });
}

const sync = () => {
  const hd = $('#hd'), route = hd.querySelector('.rt2'), st = hd.querySelector('.stn');
  document.body.classList.toggle('uopen', !!(route || st));
  if (route && !hd.querySelector('.ua')) {
    const d = document.createElement('div'); d.className = 'ua';
    d.innerHTML = [['go','شروع','@go'],['mate','همراه سفر','@tc'],['share','انتشار','@share'],['save','ذخیره','@save'],['info','اطلاعات','@info'],['close','بستن','#clr']].map(([i,t,a]) => circ(i,t,a)).join('');
    route.before(d);
    const to = route.querySelector('#ed')?.textContent.trim();
    if (to) try { localStorage.setItem('uhist', JSON.stringify([to, ...get('uhist').filter((x) => x !== to)].slice(0, 6))); } catch {}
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
new MutationObserver(paint).observe(document.body, { childList: true, subtree: true });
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
    t.innerHTML = ICON.ast + 'دستیار هوشمند سفر';
    const q = $('#asx .as-q'); if (q) q.placeholder = 'آدرس یا مقصدت رو بنویس یا بگو …';
  }
  document.querySelectorAll('#top button:not([data-uhide]),#qk button:not([data-uhide])').forEach((b) => { if (b.textContent.startsWith('آخرین مسیر')) b.dataset.uhide = '1'; });
};
new MutationObserver(fit).observe(document.body, { childList: true, subtree: true });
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
const pins = () => document.querySelectorAll('#hd .rt2 .nm').forEach((b) => { if (!b.querySelector('svg')) b.insertAdjacentHTML('afterbegin', ICON.pin); });
new MutationObserver(pins).observe($('#hd'), { childList: true, subtree: true });
pins();
