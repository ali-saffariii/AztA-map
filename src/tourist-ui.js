/* گردشگری: جاهای دیدنی و تورهای پیشنهادی، و یافتن ایستگاه‌هایی با امکاناتی مثل سرویس بهداشتی.
 * همه‌ی محتوا از فایل‌های داده می‌آید (data/<شهر>-places.json و فیلد facilities ایستگاه‌ها)؛ چیزی ساخته نمی‌شود.
 * امکانات ایستگاه‌ها گزارش مخزن عمومی و تأییدنشده‌اند و زنده نیستند؛ همین‌طور در رابط گفته می‌شود.
 * متن رابط با L(فارسی، انگلیسی) ساخته می‌شود؛ پس به ترجمه‌ی خودکار نیازی ندارد. */
const $ = (s) => document.querySelector(s);
const A = () => window.AztaApp;
const LG = window.AztaLang || { isEn: () => false, L: (fa) => fa, set() {} };
const L = LG.L, EN = LG.isEn();
const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = (n) => (EN ? String(n) : Number(n).toLocaleString('fa-IR'));
const dtxt = (m) => (m < 1000 ? nf(Math.round(m)) + L(' متر', ' m') : (EN ? (Math.round(m / 100) / 10).toString() : (Math.round(m / 100) / 10).toLocaleString('fa-IR')) + L(' کیلومتر', ' km'));
const hav = (a, b, c, d) => { const R = 6371000, p = Math.PI / 180, x = Math.sin((c - a) * p / 2) ** 2 + Math.cos(a * p) * Math.cos(c * p) * Math.sin((d - b) * p / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
const ico = (p, w) => `<svg viewBox="0 0 24 24" width="${w || 18}" height="${w || 18}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I = {
  explore: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>', back: '<path d="M9 5l7 7-7 7"/>',
  pin: '<path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>', globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>',
  nav: '<path d="M3 11l18-8-8 18-2-8z"/>'
};
const S = { data: null, cities: null, tab: 'places', cat: 'all', fac: 'toilet', open: false, ov: null };
const CAT_ICON = { history: '<path d="M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6"/>', culture: '<path d="M4 5h16v11H4zM8 20h8M12 16v4"/>', view: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', park: '<path d="M12 3c-4 3-6 6-6 9a6 6 0 0 0 12 0c0-3-2-6-6-9zM12 18v3"/>', market: '<path d="M4 8h16l-1 12H5zM8 8V6a4 4 0 0 1 8 0v2"/>', gateway: '<path d="M3 17l18-6-18-6v5l11 1-11 1z"/>' };

/* ---------- داده ---------- */
const placesUrl = () => { try { return AztaCity.cityUrl().replace(/\.json$/, '-places.json'); } catch (e) { return 'data/tehran-places.json'; } };
const tx = (o, k) => (EN ? o[k + 'en'] || o[k] : o[k + 'fa'] || o[k]);   // dfa/den، fa/en
const nm = (p) => (EN ? p.en : p.fa);
function stName(i) { const st = A().st()[i], x = window.CITYD.data.metro.stations[i]; return EN && x && x.en ? x.en : st[0]; }
function ref() { const me = A().me && A().me(); if (me) return { la: me.la, lo: me.lo, me: true }; const c = A().map.getCenter(); return { la: c.lat, lo: c.lng, me: false }; }
function nearestStation(la, lo) { const ST = A().st(); let b = -1, bd = 1e12; ST.forEach((s, i) => { const d = hav(la, lo, s[1], s[2]); if (d < bd) { bd = d; b = i; } }); return { i: b, d: bd }; }

/* ---------- نمای کلی ---------- */
function ensureOv() {
  if (S.ov) return S.ov;
  const el = document.createElement('div');
  el.className = 'ex-ov'; el.id = 'exo'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', L('گردشگری', 'Explore'));
  el.innerHTML = '<div class="ex-h"><button type="button" class="ex-back" data-ex="close" aria-label="' + L('بازگشت', 'Back') + '">' + ico(I.back, 22) + '</button><div class="ex-t"><b>' + L('گردشگری', 'Explore') + '</b><small id="ex-sub"></small></div><div id="ex-ct"></div><button type="button" class="ex-lg" data-ex="lang" aria-label="' + L('English', 'فارسی') + '">' + ico(I.globe, 16) + '<span>' + L('EN', 'فا') + '</span></button></div>' +
    '<div class="ex-tabs" role="tablist"></div><div class="ex-b" id="ex-b"></div>';
  document.body.appendChild(el);
  el.addEventListener('click', onClick);
  S.ov = el;
  return el;
}
function tabs() {
  const T = [['places', L('جاهای دیدنی', 'Places')], ['tours', L('تور پیشنهادی', 'Tours')], ['fac', L('امکانات ایستگاه', 'Facilities')]];
  S.ov.querySelector('.ex-tabs').innerHTML = T.map(([k, t]) => `<button type="button" role="tab" aria-selected="${S.tab === k}" class="ex-tab${S.tab === k ? ' on' : ''}" data-ex="tab" data-k="${k}">${t}</button>`).join('');
}
function cities() {
  const c = S.cities; const box = S.ov.querySelector('#ex-ct');
  if (!c || c.length < 2) { box.innerHTML = ''; return; }
  const cur = (window.CITYD && window.CITYD.data.id) || 'tehran';
  box.innerHTML = `<select id="ex-city" aria-label="${L('شهر', 'City')}">${c.map((x) => `<option value="${esc(x.id)}"${x.id === cur ? ' selected' : ''}>${esc(EN ? x.en : x.fa)}</option>`).join('')}</select>`;
  box.querySelector('select').onchange = (e) => { const u = new URL(location.href); u.searchParams.set('city', e.target.value); location.href = u.toString(); };
}
function placeCard(p) {
  const n = nearestStation(p.lat, p.lon), wk = Math.max(1, Math.round(n.d * 1.25 / 80));
  const ic = CAT_ICON[p.cat] || I.pin;
  return `<div class="ex-card"><div class="ex-row"><span class="ex-ic">${ico(ic, 22)}</span><div class="ex-bd"><b class="ex-ti">${esc(nm(p))}</b>` +
    `<p class="ex-ds">${esc(tx(p, 'd'))}</p>` +
    `<div class="ex-mt">${ico('<rect x="5" y="3" width="14" height="14" rx="4"/><path d="M8 21l2-4M16 21l-2-4M9 12h6"/>', 14)}<span>${L('نزدیک‌ترین ایستگاه مترو', 'Nearest metro station')}: <b>${esc(stName(n.i))}</b> · ${dtxt(n.d)} ${L('(فاصله‌ی مستقیم)', '(straight line)')} · ${L('حدود', '≈')} ${nf(wk)} ${L('دقیقه پیاده', 'min walk')}</span></div>` +
    `<div class="ex-ac"><button type="button" class="ex-pb" data-ex="go" data-id="${esc(p.id)}">${ico(I.nav, 15)}<span>${L('مسیر تا اینجا', 'Directions')}</span></button><button type="button" class="ex-lk" data-ex="map" data-id="${esc(p.id)}">${ico(I.pin, 14)}<span>${L('نمایش روی نقشه', 'Show on map')}</span></button></div></div></div></div>`;
}
const byId = (id) => S.data.places.filter((p) => p.id === id)[0];
function paintPlaces() {
  const cs = [{ id: 'all', fa: 'همه', en: 'All' }].concat(S.data.categories || []);
  const l = S.data.places.filter((p) => S.cat === 'all' || p.cat === S.cat);
  return `<div class="ex-chips">${cs.map((c) => `<button type="button" class="ex-chip${S.cat === c.id ? ' on' : ''}" data-ex="cat" data-id="${esc(c.id)}">${esc(EN ? c.en : c.fa)}</button>`).join('')}</div>` + l.map(placeCard).join('') + note();
}
function paintTours() {
  return S.data.tours.map((t) => {
    const stops = t.stops.map(byId).filter(Boolean);
    return `<div class="ex-card"><b class="ex-ti">${esc(tx(t, ''))}</b><p class="ex-ds">${esc(tx(t, 'd'))}</p><ol class="ex-ol">` +
      stops.map((p, k) => `<li><div class="ex-li"><span class="ex-n">${nf(k + 1)}</span><b>${esc(nm(p))}</b></div>` +
        `<div class="ex-ac"><button type="button" class="ex-pb" data-ex="go" data-id="${esc(p.id)}">${ico(I.nav, 15)}<span>${L('مسیر تا اینجا', 'Directions')}</span></button>` +
        (k < stops.length - 1 ? `<button type="button" class="ex-lk" data-ex="leg" data-a="${esc(p.id)}" data-b="${esc(stops[k + 1].id)}">${L('از اینجا تا ' + nm(stops[k + 1]), 'Route to ' + nm(stops[k + 1]) + ' ›')}</button>` : '') + `</div></li>`).join('') + '</ol></div>';
  }).join('') + note();
}
const FAC = [['toilet', L('سرویس بهداشتی', 'Restroom')], ['elevator', L('آسانسور', 'Elevator')], ['escalator', L('پله‌برقی', 'Escalator')], ['bicycle_parking', L('پارکینگ دوچرخه', 'Bicycle parking')]];
function paintFac() {
  const r = ref(), ST = A().st(), X = window.CITYD.data.metro.stations;
  const rows = ST.map((s, i) => ({ i, d: hav(r.la, r.lo, s[1], s[2]) })).filter((x) => X[x.i] && X[x.i].facilities && X[x.i].facilities[S.fac] === true).sort((a, b) => a.d - b.d).slice(0, 12);
  const lab = (FAC.filter((f) => f[0] === S.fac)[0] || [0, ''])[1];
  return `<div class="ex-chips">${FAC.map(([k, t]) => `<button type="button" class="ex-chip${S.fac === k ? ' on' : ''}" data-ex="fac" data-id="${k}">${t}</button>`).join('')}</div>` +
    `<p class="ex-ds">${L('نزدیک‌ترین ایستگاه‌های دارای «' + lab + '» از ', 'Nearest stations with “' + lab + '” from ')}${r.me ? L('موقعیت شما', 'your location') : L('مرکز نقشه', 'the map centre')}:</p>` +
    (rows.length ? rows.map((x) => `<div class="ex-card ex-fr"><div class="ex-row"><span class="ex-ic">${ico(I.pin, 20)}</span><div class="ex-bd"><b class="ex-ti">${esc(stName(x.i))}</b><div class="ex-mt"><span>${L('خط', 'Line')} ${ST[x.i][3].map(nf).join(', ')}</span><span>${dtxt(x.d)}</span></div></div><button type="button" class="ex-lk" data-ex="st" data-i="${x.i}">${L('نمایش ایستگاه', 'Open station')}</button></div></div>`).join('') : `<p class="ex-ds">${L('موردی در داده ثبت نشده است.', 'None recorded in the data.')}</p>`) +
    `<p class="ex-note">${L('این اطلاعات از یک مخزن داده‌ی عمومی است: گزارش‌شده و تأییدنشده، نه زنده. ممکن است ایستگاه یا امکانات بسته باشد. سرویس بهداشتی عمومی بیرون از ایستگاه‌ها در داده‌ی برنامه نیست.', 'This comes from an open dataset: reported, not verified and not live. A station or facility may be closed. Public toilets outside metro stations are not in the app’s data.')}</p>`;
}
const note = () => `<p class="ex-note">${esc(EN ? S.data.note_en : S.data.note_fa)}</p>`;
function paint() {
  if (!S.data) return; const ov = ensureOv();
  ov.querySelector('#ex-sub').textContent = EN ? (window.CITYD.data.name === 'تهران' ? 'Tehran' : window.CITYD.data.name) : window.CITYD.data.name;
  tabs(); cities();
  ov.querySelector('#ex-b').innerHTML = S.tab === 'tours' ? paintTours() : S.tab === 'fac' ? paintFac() : paintPlaces();
}
function openEx(tab) {
  if (!S.data) return; if (tab) S.tab = tab;
  paint(); const ov = ensureOv(); ov.querySelector('#ex-b').scrollTop = 0; S.open = true;
  requestAnimationFrame(() => ov.classList.add('open'));
  try { history.pushState({ ex: 1 }, ''); } catch (e) { /* ignore */ }
}
function closeEx(fromPop) {
  if (!S.open) return; S.open = false; if (S.ov) S.ov.classList.remove('open');
  if (!fromPop) { try { if (history.state && history.state.ex) history.back(); } catch (e) { /* ignore */ } }
}
function toast(t) { try { A().toast(t); } catch (e) { /* ignore */ } }
function onClick(e) {
  const b = e.target.closest('[data-ex]'); if (!b) return; const a = b.dataset.ex;
  if (a === 'close') closeEx(false);
  else if (a === 'lang') LG.set(EN ? 'fa' : 'en');
  else if (a === 'tab') { S.tab = b.dataset.k; paint(); S.ov.querySelector('#ex-b').scrollTop = 0; }
  else if (a === 'cat') { S.cat = b.dataset.id; paint(); }
  else if (a === 'fac') { S.fac = b.dataset.id; paint(); }
  else if (a === 'map') { const p = byId(b.dataset.id); closeEx(false); A().map.flyTo({ center: [p.lon, p.lat], zoom: 15.5, duration: 900 }); }
  else if (a === 'go') {
    const p = byId(b.dataset.id); closeEx(false);
    if (!A().me()) toast(L('برای مسیر از موقعیت خودتان، موقعیت را روشن کنید یا مبدأ را انتخاب کنید', 'Turn on location, or choose an origin, to route from where you are'));
    setTimeout(() => { A().goPt('d', p.lat, p.lon); }, 120);
  } else if (a === 'leg') {
    const p = byId(b.dataset.a), q = byId(b.dataset.b); closeEx(false);
    setTimeout(() => { A().goPt('o', p.lat, p.lon); A().goPt('d', q.lat, q.lon); }, 120);
  } else if (a === 'st') { closeEx(false); const i = +b.dataset.i; setTimeout(() => { A().selectSt(i); }, 120); }
}
window.addEventListener('popstate', () => closeEx(true));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeEx(false); });

/* ---------- نقطه‌های ورود: منوی کناری و صفحه‌ی خانه ---------- */
function drawerBtns() {
  const dr = $('#drawer'); if (!dr || $('#exb')) return;
  const only = $('#only');
  const b = document.createElement('button'); b.id = 'exb'; b.type = 'button'; b.className = 'wide'; b.innerHTML = ico(I.explore, 18) + '<span>' + L('گردشگری · جاهای دیدنی و امکانات', 'Explore · sights & facilities') + '</span>';
  b.onclick = () => { try { document.querySelector('#edge i') && A(); } catch (e) { /* ignore */ } dr.classList.remove('open'); openEx(); };
  only ? only.before(b) : dr.append(b);
  const dh = dr.querySelector('.dh'); if (dh && !$('#lng')) { const g = document.createElement('button'); g.id = 'lng'; g.type = 'button'; g.className = 'ib'; g.setAttribute('aria-label', L('English', 'فارسی')); g.innerHTML = '<span>' + L('EN', 'فا') + '</span>'; g.onclick = () => LG.set(EN ? 'fa' : 'en'); dh.append(g); }
}
function homeBtns() {
  const h = $('#hd .homeh'); if (!h || $('#exh')) return;
  const w = document.createElement('div'); w.id = 'exh'; w.className = 'ex-home';
  w.innerHTML = `<button type="button" class="ex-pb" data-ex="open">${ico(I.explore, 16)}<span>${L('گردشگری', 'Explore')}</span></button><button type="button" class="ex-lk ex-lg" data-ex="lang">${ico(I.globe, 15)}<span>${L('English', 'فارسی')}</span></button>`;
  w.addEventListener('click', (e) => { const b = e.target.closest('[data-ex]'); if (!b) return; if (b.dataset.ex === 'open') openEx(); else if (b.dataset.ex === 'lang') LG.set(EN ? 'fa' : 'en'); });
  h.after(w);
}
const css = document.createElement('style');
css.textContent = [
  '.ex-ov{position:absolute;inset:0;z-index:27;background:var(--bg);color:var(--tx);display:flex;flex-direction:column;transform:translateY(100%);transition:transform .3s cubic-bezier(.2,.8,.2,1);visibility:hidden}',
  '.ex-ov.open{transform:none;visibility:visible}',
  '.ex-h{flex:none;display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top,0px)) 14px 8px}',
  '.ex-t{flex:1;min-width:0}.ex-t b{display:block;font-size:17px}.ex-t small{color:var(--mu);font-size:12px}',
  '.ex-back{width:38px;height:38px;border-radius:12px;background:var(--f1);display:flex;align-items:center;justify-content:center;flex:none}',
  'html[dir=ltr] .ex-back svg{transform:scaleX(-1)}',
  '.ex-lg{display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 12px;border-radius:99px;background:var(--f2);font-size:12.5px;font-weight:700}',
  '#ex-ct select{height:36px;border-radius:10px;border:1px solid var(--bd);background:var(--f1);padding:0 8px}',
  '.ex-tabs{flex:none;display:flex;gap:6px;padding:4px 14px 10px;border-bottom:1px solid var(--bd)}',
  '.ex-tab{flex:1 1 0;min-width:0;padding:9px 4px;border-radius:99px;background:var(--f1);color:var(--mu);font-size:12.5px;font-weight:700;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.ex-tab.on{background:var(--ac);color:var(--ac2)}',
  '.ex-b{flex:1;min-height:0;overflow:auto;padding:12px 14px calc(24px + env(safe-area-inset-bottom,0px));overscroll-behavior:contain}',
  '.ex-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}',
  '.ex-chip{padding:8px 13px;border-radius:99px;background:var(--f2);font-size:12.5px;font-weight:600;color:var(--mu)}.ex-chip.on{background:var(--ac);color:var(--ac2)}',
  '.ex-card{margin:0 0 12px;padding:12px;border-radius:var(--r2,16px);background:var(--f1);border:1px solid var(--bd)}',
  '.ex-row{display:flex;gap:12px;align-items:flex-start;min-width:0}',
  '.ex-ic{flex:none;width:44px;height:44px;border-radius:12px;background:var(--f2);color:var(--ac);display:flex;align-items:center;justify-content:center}',
  '.ex-bd{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}',
  '.ex-ti{font-size:14.5px;line-height:1.6}.ex-ds{margin:0 0 8px;color:var(--mu);font-size:12.5px;line-height:1.9}.ex-bd .ex-ds{margin:0}',
  '.ex-mt{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;font-size:11.5px;color:var(--mu);line-height:1.8}.ex-mt svg{flex:none;color:var(--ac)}',
  '.ex-ac{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;margin-top:4px}',
  '.ex-pb{display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 16px;border-radius:99px;background:var(--ac);color:var(--ac2);font-size:12.5px;font-weight:800}',
  '.ex-lk{display:inline-flex;align-items:center;gap:5px;min-height:36px;color:var(--ac);font-size:12.5px;font-weight:700}',
  '.ex-ol{list-style:none;margin:6px 0 0;padding:0;display:flex;flex-direction:column;gap:10px}',
  '.ex-li{display:flex;align-items:center;gap:10px}.ex-n{flex:none;width:26px;height:26px;border-radius:50%;background:var(--ac);color:var(--ac2);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800}',
  '.ex-fr .ex-row{align-items:center}.ex-note{color:var(--mu);font-size:11.5px;line-height:1.9;margin:14px 2px 0}',
  '.ex-home{display:flex;align-items:center;gap:12px;margin:2px 0 10px}',
  '#exb{display:flex;align-items:center;gap:10px;justify-content:flex-start;margin-bottom:8px}',
  '#lng{width:auto;min-width:40px;padding:0 10px;height:36px;border-radius:12px;background:var(--f2);font-size:12.5px;font-weight:800;margin-inline-start:8px}',
  /* در حالت انگلیسی بخش «همراه سفر» (کتاب و پادکست فارسی) پنهان است */
  'html[lang=en] #tc-slot,html[lang=en] #cmpb,html[lang=en] .tc-pop,html[lang=en] .tc-ov{display:none!important}'
].join('');
document.head.appendChild(css);

fetch(placesUrl(), { credentials: 'same-origin' }).then((r) => { if (!r.ok) throw new Error('places ' + r.status); return r.json(); }).then((d) => {
  if (!d || !Array.isArray(d.places)) throw new Error('places format');
  S.data = d;
  fetch('data/cities.json').then((r) => (r.ok ? r.json() : null)).then((c) => { S.cities = c && c.cities; if (S.ov) cities(); }).catch(() => {});
  new MutationObserver(() => { try { drawerBtns(); homeBtns(); } catch (e) { /* ignore */ } }).observe(document.body, { childList: true, subtree: true });
  drawerBtns(); homeBtns();
}).catch((e) => { try { console.warn('[گردشگری]', e); } catch (_) { /* ignore */ } });

window.AztaExplore = { open: openEx, close: () => closeEx(false) };
