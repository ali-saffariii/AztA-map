/* چیدمان طبق طرح‌ها؛ دکمه‌ها همان دکمه‌های اصلی را می‌زنند */
const $ = (q) => document.querySelector(q);
const P = { top:'M5 12h14', iso:'M5 9a8 8 0 0 1 14 0M5 15a8 8 0 0 0 14 0M9 12h6', lang:'M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8M12 3v2M12 19v2M3 12h2M19 12h2M6 6l1 1M17 17l1 1M6 18l1-1M17 7l1-1', ring:'M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16M12 11v2', night:'M5 17a8 8 0 1 1 14 0M9 17h.1M12 14h.1M15 17h.1', metro:'M7 4h10v13H7zM7 11h10M9 20l1-3M15 20l-1-3', peak:'M3 18l6-9 4 5 3-4 5 8z', plus:'M12 5v14M5 12h14', x:'M6 6l12 12M18 6L6 18', go:'M12 4v16M4 12h16', star:'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z', share:'M5 8c5 0 7 3 7 9 0-6 2-9 7-9', save:'M5 18v-6a7 7 0 0 1 14 0v6l-7-3z', info:'M12 5v9M12 18v.1', clock:'M12 5v11M7 13c0 7 10 7 10 0' };
const svg = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${P[n]}"/></svg>`;
const circ = (i, t, a) => `<button type="button" class="uc" data-a="${a}"><i>${svg(i)}</i><span>${t}</span></button>`;
const get = (k) => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const chips = (l) => l.map((n) => `<button type="button" data-q="${n.replace(/[<>&"]/g, '')}">${n.replace(/[<>&"]/g, '')}</button>`).join('');

const box = document.createElement('div'); box.id = 'udr';
box.innerHTML = '<div class="ug">' + [['top','بالا','#seg [data-v=top]'],['iso','ایزومتریک','#seg [data-v=iso]'],['lang','زبان','@lang'],['ring','گردشگری','#exb'],['night','شب','#thm [data-t=night]'],['lang','روز','#thm [data-t=light]'],['ring','کوه','#thm [data-t=nature]'],['ring','تراکم','#densbtn'],['metro','مترو','#lyr [data-l=metro]'],['metro','بی‌آرتی','#lyr [data-l=brt]'],['metro','اتوبوس','#lyr [data-l=bus]'],['peak','مسیر کوه','#lyr [data-l=mt]']].map(([i,t,a]) => circ(i,t,a)).join('') + '</div><div class="uh"><b>مکان‌های منتخب که ثبت کردی</b><button type="button" data-a="@places">' + svg('plus') + '</button></div><div class="ur" id="upl"></div><div class="uh"><b>تاریخچه سفرهایی که رفتی</b><i>' + svg('clock') + '</i></div><div class="ur" id="uhs"></div>';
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
  else if (a === '@tc') $('#sc [class^=tc-]')?.scrollIntoView({ behavior: 'smooth' });
  else $(a)?.click();
});

const sync = () => {
  const hd = $('#hd'), route = hd.querySelector('.rt2'), st = hd.querySelector('.stn');
  document.body.classList.toggle('uopen', !!(route || st));
  if (route && !hd.querySelector('.ua')) {
    const d = document.createElement('div'); d.className = 'ua';
    d.innerHTML = [['go','شروع','#go'],['star','همراه سفر','@tc'],['share','انتشار','#shr'],['save','ذخیره','@places'],['info','اطلاعات','@info'],['x','بستن','#clr']].map(([i,t,a]) => circ(i,t,a)).join('');
    route.before(d);
    const to = route.querySelector('#ed')?.textContent.trim();
    if (to) try { localStorage.setItem('uhist', JSON.stringify([to, ...get('uhist').filter((x) => x !== to)].slice(0, 6))); } catch {}
  }
  if (st && !hd.querySelector('.ux')) st.insertAdjacentHTML('beforeend', `<button type="button" class="ux ib" data-a="#clr" aria-label="بستن">${svg('x')}</button>`);
};
new MutationObserver(sync).observe($('#hd'), { childList: true, subtree: true });
new MutationObserver(() => {
  if (!$('#drawer').classList.contains('open')) return;
  $('#uhs').innerHTML = chips(get('uhist'));
  $('#upl').innerHTML = chips([...document.querySelectorAll('#sp-places b')].slice(0, 6).map((x) => x.textContent.trim()));
}).observe($('#drawer'), { attributeFilter: ['class'] });
sync();
