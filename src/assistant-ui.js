/* دستیار سفر: آیکون کوچک کنار جست‌وجو → پنل پایین با تایپ یا صدا (فارسی/انگلیسی).
 * مقصد/آدرس را پیدا می‌کند و به مسیریاب می‌دهد؛ هوای مقصد را می‌گوید و چک‌لیست سفر می‌سازد.
 * فقط از پل AztaApp استفاده می‌کند (هیچ حالت داخلی اپ را دستکاری نمی‌کند) و تا کاربر آیکون را نزند هیچ کاری نمی‌کند.
 * منطق در engine/assistant.js است (تست‌شده). متن‌های پاسخ دوزبانه‌اند و به زبانِ پرسش کاربر نوشته می‌شوند. */
import '../engine/intercity.js';
import '../engine/fa-text.js';
import '../engine/assistant.js';
import '../engine/poi.js';

const $ = (s) => document.querySelector(s);
const AS = window.AztaAssistant, IC = window.AztaIntercity, A = () => window.AztaApp;
const LG = window.AztaLang || { isEn: () => false, L: (fa) => fa };
const L = LG.L, EN = LG.isEn();
const esc = (x) => String(x == null ? '' : x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FAD = '۰۱۲۳۴۵۶۷۸۹';
const dg = (s, lg) => (lg === 'en' ? String(s) : String(s).replace(/\d/g, (d) => FAD[d]));
const tx = (o, lg) => dg(lg === 'en' ? o.en : o.fa, lg);
const ltr = (x) => `<bdi dir="ltr">${x}</bdi>`;   /* اعداد و دما همیشه چپ‌به‌راست تا علامت منفی و درجه جابه‌جا نشود */
const store = { get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } } };
const ico = (p, w) => `<svg viewBox="0 0 24 24" width="${w || 20}" height="${w || 20}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I = {
  ai: '<path d="M10.5 4l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4L4.5 10l4.4-1.6z"/><path d="M18 14.5v5M15.5 17h5"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  go: '<path d="M5 12h14M13 6l6 6-6 6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  clear: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
  cloud: '<path d="M7 18a4 4 0 0 1-.6-7.96A5.5 5.5 0 0 1 17 9.5a4.2 4.2 0 0 1 0 8.5z"/>',
  rain: '<path d="M7 14a4 4 0 0 1-.6-7.96A5.5 5.5 0 0 1 17 5.5a4.2 4.2 0 0 1 0 8.5z"/><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3"/>',
  snow: '<path d="M7 14a4 4 0 0 1-.6-7.96A5.5 5.5 0 0 1 17 5.5a4.2 4.2 0 0 1 0 8.5z"/><path d="M8 17.5v.01M12 18.5v.01M16 17.5v.01M10 20.5v.01M14 20.5v.01"/>',
  fog: '<path d="M4 9h13M7 13h13M4 17h11"/>',
  storm: '<path d="M7 14a4 4 0 0 1-.6-7.96A5.5 5.5 0 0 1 17 5.5a4.2 4.2 0 0 1 0 8.5"/><path d="M12.5 12l-2.5 4h3l-2 4"/>',
  copy: '<rect x="8" y="8" width="11" height="12" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>', pin: '<path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>'
};
for (const k of 'mic go ok clear cloud rain snow fog storm copy pin'.split(' ')) if (I[k] !== undefined) I[k] = window.AztaSolid[k];
const WIC = { clear: I.clear, cloud: I.cloud, drizzle: I.rain, rain: I.rain, frz: I.rain, snow: I.snow, fog: I.fog, storm: I.storm };
const MODE_N = { car: ['ماشین', 'car'], metro: ['مترو', 'metro'], bus: ['اتوبوس', 'bus'], brt: ['BRT', 'BRT'], bike: ['دوچرخه', 'bike'], walk: ['پیاده', 'on foot'], combined: ['ترکیبی', 'combined'] };

/* ---------- ساخت دستیار (تنبل: فقط بار اول باز شدن پنل) ---------- */
let asst = null, loading = null, metaFa = [];
function ensure() {
  if (asst) return Promise.resolve(asst); if (loading) return loading;
  loading = (async () => {
    const C = window.CITYD, meta = (C.data && C.data.metro && C.data.metro.stations) || [];
    metaFa = meta.map((s) => s.n);
    const stations = meta.map((s, i) => ({ i, fa: s.n, en: s.en || s.n, lat: s.lat, lon: s.lon }));
    let places = [];
    try { const u = window.AztaCity.cityUrl().replace(/\.json$/, '-places.json'), r = await fetch(u); const j = await r.json(); places = (j.places || []).map((p) => ({ id: p.id, fa: p.fa, en: p.en, lat: p.lat, lon: p.lon, cat: p.cat })); } catch (e) { /* بدون مکان‌های دیدنی هم کار می‌کند */ }
    const sv = (C && C.services) || {}, geocode = window.AztaGeocode ? window.AztaGeocode.create(sv.geocoder) : null;
    const P = window.AztaPOI;
    await P.load(window.AztaCity.cityUrl().replace(/\.json$/, '-pois.json'));
    const foot = sv.street && sv.street.urls && sv.street.urls.walk;
    const poi = { detect: P.detect, find: (name, at) => P.find(name, at).then((r) => P.walk(r, at, foot)) };
    asst = AS.createAssistant({ poi, stations, places, cities: IC.CITIES, intercity: IC, geocode, weather: AS.createWeather(sv.weather || {}), bbox: C.offline && C.offline.bbox });
    try { const r = await fetch(window.AztaCity.cityUrl().replace(/\.json$/, '-names.json')); if (r.ok) asst.setNames(await r.json()); } catch (e) { /* فهرست نام‌ها ساخته نشده */ }
    return asst;
  })();
  return loading;
}
function ctx() {
  const a = A(), me = a.me && a.me(), c = a.map.getCenter(), od = a.od(), D = od[1], dp = a.dp && a.dp(), st = a.st();
  let cur = null;
  if (dp) cur = { kind: 'ctx', name: { fa: 'مقصد', en: 'Destination' }, lat: dp.la, lon: dp.lo };
  else if (D != null && st[D]) cur = { kind: 'station', name: { fa: metaFa[D] || st[D][0], en: (window.CITYD.data.metro.stations[D] || {}).en || st[D][0] }, lat: st[D][1], lon: st[D][2] };
  return { here: me ? { lat: me.la, lon: me.lo } : null, center: { lat: c.lat, lon: c.lng }, curDest: cur, curCityId: 'tehran', mode: a.mm() };
}

/* ---------- DOM ---------- */
I.ai = window.AztaIcons.ai; I.x = window.AztaIcons.close;
const btn = document.createElement('button');
btn.id = 'asb'; btn.type = 'button'; btn.className = 'ib'; btn.setAttribute('aria-label', L('دستیار سفر', 'Trip assistant')); btn.setAttribute('aria-haspopup', 'dialog'); btn.innerHTML = ico(I.ai, 20);
const gps = $('#gps'); if (gps) gps.before(btn); else document.body.append(btn);
const ov = document.createElement('div');
ov.id = 'asx'; ov.setAttribute('translate', 'no'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', L('دستیار سفر', 'Trip assistant'));
const EXS = EN ? ['Route to Azadi Square', 'Weather in Shiraz tomorrow', 'Drive to Isfahan tomorrow', 'Nearest supermarket', 'Nearest station'] : ['مسیر تا میدان آزادی', 'هوای شیراز فردا', 'فردا با ماشین به اصفهان', 'نزدیک‌ترین سوپرمارکت', 'نزدیک‌ترین ایستگاه'];
ov.innerHTML = `<div class="as-bd"></div><div class="as-sh g"><div class="as-hd"><b>${L('دستیار سفر', 'Trip assistant')}</b><span class="as-sp"></span>
<div class="as-lg" role="group" aria-label="${L('زبان گفتار', 'Speech language')}"><button type="button" data-l="fa">فا</button><button type="button" data-l="en">EN</button></div>
<button class="ib as-x" type="button" aria-label="${L('بستن', 'Close')}">${ico(I.x, 20)}</button></div>
<div class="as-log" aria-live="polite"></div>
<div class="as-ex">${EXS.map((t) => `<button type="button" class="as-c">${esc(t)}</button>`).join('')}</div>
<div class="as-in"><button class="ib as-mic" type="button" aria-label="${L('گفتن با میکروفون', 'Speak')}">${ico(I.mic, 21)}</button>
<input class="as-q" type="text" enterkeyhint="go" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${L('پرسش یا مقصد', 'Question or destination')}" placeholder="${L('مقصد، آدرس یا سؤال سفر…', 'Destination, address or trip question…')}">
<button class="ib as-go" type="button" aria-label="${L('ارسال', 'Send')}">${ico(I.go, 20)}</button></div></div>`;
document.body.append(ov);
const log = ov.querySelector('.as-log'), input = ov.querySelector('.as-q'), micB = ov.querySelector('.as-mic'), sh = ov.querySelector('.as-sh');
const CSS = `#asb{position:relative;opacity:.78}#asb:active{opacity:1}#asb.dot::after{content:"";position:absolute;top:9px;inset-inline-end:9px;width:8px;height:8px;border-radius:50%;background:var(--ac);box-shadow:0 0 0 2px var(--p)}
#asx{position:absolute;inset:0;z-index:26;display:none}#asx.on{display:block}.as-bd{position:absolute;inset:0;background:#0007}
.as-sh{position:absolute;inset-inline:0;bottom:0;margin-inline:auto;max-width:560px;max-height:84%;display:flex;flex-direction:column;border-radius:22px 22px 0 0;padding:10px 12px calc(10px + env(safe-area-inset-bottom,0px));zoom:var(--fs,1);transform:translateY(8px);transition:transform .22s}
#asx.on .as-sh{transform:none}
.as-hd{display:flex;align-items:center;gap:6px;padding:2px 4px 6px}.as-hd b{font-size:15px}.as-sp{flex:1}
.as-lg{display:flex;border:1px solid var(--bd);border-radius:99px;overflow:hidden}.as-lg button{padding:5px 11px;font-size:12px;color:var(--mu);min-height:30px}.as-lg button[aria-pressed=true]{background:var(--f2);color:var(--tx);font-weight:700}
.as-x{width:38px;height:38px}
.as-log{position:relative;overflow:auto;flex:1;min-height:60px;display:flex;flex-direction:column;gap:8px;padding:2px 2px 8px;overscroll-behavior:contain}
.as-u{align-self:flex-end;background:var(--f2);border-radius:14px 14px 4px 14px;padding:8px 12px;max-width:86%;font-size:14px;line-height:1.7}
html[dir=rtl] .as-u{border-radius:14px 14px 14px 4px}
.as-a{background:var(--f1);border:1px solid var(--bd);border-radius:14px;padding:11px 12px;font-size:14px;line-height:1.85}
.as-a h4{margin:0 0 4px;font-size:14.5px}.as-n{color:var(--mu);font-size:13px;line-height:1.8}.as-sm{color:var(--mu);font-size:11.5px;line-height:1.8;margin-top:8px}
.as-cl{display:flex;flex-direction:column;gap:6px;margin-top:8px}
.as-cd{display:flex;align-items:center;gap:10px;text-align:start;width:100%;padding:9px 10px;border:1px solid var(--bd);border-radius:12px;background:var(--f1)}.as-cd:active{background:var(--f2)}
.as-cd b{display:block;font-size:14px}.as-cd small{color:var(--mu);font-size:12px}.as-cd .i{color:var(--ac);flex:none}
.as-bt{display:inline-flex;align-items:center;gap:6px;margin:8px 6px 0 0;padding:8px 13px;border-radius:99px;border:1px solid var(--bd);background:var(--f2);font-size:13px;font-weight:600;min-height:36px}html[dir=rtl] .as-bt{margin:8px 0 0 6px}
.as-bt.p{background:var(--ac);color:var(--ac2);border-color:transparent}
.as-wx{display:flex;align-items:center;gap:10px}.as-wx .i{color:var(--ac);flex:none}.as-wx b{font-size:15px}.as-wx small{display:block;color:var(--mu);font-size:12px}
.as-ch{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.as-ch span{border:1px solid var(--bd);border-radius:99px;padding:2px 9px;font-size:12px;color:var(--mu)}
.as-al{margin-top:8px;display:flex;flex-direction:column;gap:5px}.as-al div{border-inline-start:3px solid var(--ac);padding:3px 9px;font-size:13px;line-height:1.75}
.as-al .warn{border-color:#E0A526}.as-al .alert{border-color:#E5604D}
.as-vd{margin-top:8px;font-size:13px;font-weight:700}.as-vd.caution{color:#E0A526}.as-vd.avoid{color:#E5604D}
.as-gh{margin:10px 0 2px;font-size:12px;color:var(--mu);font-weight:700}
.as-it{display:flex;gap:9px;align-items:flex-start;width:100%;text-align:start;padding:5px 2px;font-size:13.5px;line-height:1.7}
.as-it i{flex:none;width:20px;height:20px;border-radius:6px;border:1.5px solid var(--f3);display:flex;align-items:center;justify-content:center;margin-top:2px;color:transparent}
.as-it[aria-checked=true] i{background:var(--ac);border-color:var(--ac);color:var(--ac2)}.as-it[aria-checked=true] span{opacity:.55;text-decoration:line-through}
.as-it em{font-style:normal;font-size:10.5px;border:1px solid #E0A52688;color:#E0A526;border-radius:99px;padding:0 6px;margin-inline-start:6px;white-space:nowrap}
.as-ex{display:flex;gap:6px;overflow-x:auto;padding:4px 2px 8px;scrollbar-width:none}.as-ex::-webkit-scrollbar{display:none}.as-ex.off{display:none}
.as-c{flex:none;border:1px solid var(--bd);border-radius:99px;padding:6px 12px;font-size:12.5px;color:var(--mu);white-space:nowrap;min-height:34px}
.as-in{display:flex;align-items:center;gap:4px;border:1px solid var(--bd);border-radius:16px;background:var(--f1);padding:2px 4px}
.as-q{flex:1;min-width:0;background:none;border:0;outline:0;height:44px;font-size:15px;color:var(--tx)}.as-q::placeholder{color:var(--mu)}
html[dir=rtl] .as-go svg{transform:scaleX(-1)}
.as-mic.on{color:var(--ac2);background:var(--ac);animation:asp 1.3s ease-in-out infinite}@keyframes asp{50%{box-shadow:0 0 0 7px #5eead433}}
@media (prefers-reduced-motion:reduce){.as-mic.on{animation:none}.as-sh{transition:none}}
.as-bd:focus-visible,.as-it:focus-visible,.as-c:focus-visible,.as-bt:focus-visible,.as-cd:focus-visible,.as-lg button:focus-visible{outline:2px solid var(--ac);outline-offset:2px}`;
const stl = document.createElement('style'); stl.textContent = CSS; document.head.append(stl);

/* ---------- نمایش ---------- */
let last = null, pending = null, seq = 0, fromVoice = false, rl = EN ? 'en' : 'fa';
const addUser = (t) => { const d = document.createElement('div'); d.className = 'as-u'; d.dir = 'auto'; d.textContent = t; log.append(d); scroll(); };
const addCard = (html) => { const d = document.createElement('div'); d.className = 'as-a'; d.dir = rl === 'en' ? 'ltr' : 'rtl'; d.innerHTML = html; log.append(d); log.scrollTop = Math.max(0, d.offsetTop - log.offsetTop - 4); return d; };
const scroll = () => { log.scrollTop = log.scrollHeight; };
const lbl = (fa, en) => (rl === 'en' ? en : fa);
const nameOf = (c) => tx(c.name, rl);
const subOf = (c) => (c.sub ? tx(c.sub, rl) : '');

function failMsg(b) {
  if (b.reason === 'offline') return lbl('پیش‌بینی هوا در این نسخه تنظیم نشده است.', 'Weather forecast is not configured in this build.');
  if (b.reason === 'range') return lbl(`پیش‌بینی فقط تا ${dg(b.maxDays, rl)} روز آینده در دسترس است.`, `The forecast only reaches ${b.maxDays} days ahead.`);
  return lbl('الان به پیش‌بینی هوا دسترسی ندارم (اینترنت یا سرویس هوا). بعداً دوباره امتحان کنید.', 'I cannot reach the weather forecast right now (connection or service). Please try again later.');
}
const key = (res) => 'as.ck:' + res.top.lat.toFixed(2) + ',' + res.top.lon.toFixed(2) + ':' + ((res.brief && res.brief.date) || '');
function briefHtml(res) {
  const b = res.brief; if (!b) return '';
  if (!b.ok) return `<div class="as-n">${esc(failMsg(b))}</div>`;
  const d = b.day, adv = b.advice, c = b.cond, f = (v) => (v == null ? '–' : (v < 0 ? '\u2212' : '') + dg(Math.abs(Math.round(v)), rl)), when = res.whenLabel ? tx(res.whenLabel, rl) : lbl('امروز', 'today'), sep = rl === 'en' ? ', ' : '، ';
  const place = res.intercity && res.toCity ? tx(res.toCity.name, rl) : nameOf(res.top);
  const now = b.current && b.current.t != null ? sep + lbl('الان ', 'now ') + ltr(f(b.current.t) + '°') : '';
  let h = `<div class="as-wx"><span class="i">${ico(WIC[c.cat] || I.cloud, 30)}</span><div><b>${esc(tx(c.text, rl))} ${ltr(f(d.tmax) + '° / ' + f(d.tmin) + '°')}</b><small>${esc(place + sep + when)}${now}</small></div></div>`;
  const chips = [];
  if (d.rain >= 0.1) chips.push(lbl('بارش ', 'Rain ') + dg(Math.round(d.rain * 10) / 10, rl) + lbl(' میلی‌متر', ' mm'));
  if (d.snow > 0) chips.push(lbl('برف ', 'Snow ') + dg(Math.round(d.snow * 10) / 10, rl) + lbl(' سانتی‌متر', ' cm'));
  if (d.gust >= 20) chips.push(lbl('باد تا ', 'Gusts ') + dg(Math.round(d.gust), rl) + lbl(' کیلومتر/ساعت', ' km/h'));
  if (b.elevation >= 600) chips.push(lbl('ارتفاع ', 'Elevation ') + dg(Math.round(b.elevation), rl) + lbl(' متر', ' m'));
  if (b.midChecked) chips.push(lbl('نقطه‌ی میانی مسیر هم بررسی شد', 'Midpoint of the route checked too'));
  if (chips.length) h += `<div class="as-ch">${chips.map((x) => `<span>${esc(x)}</span>`).join('')}</div>`;
  if (adv.alerts.length) h += `<div class="as-al">${adv.alerts.map((a) => `<div class="${a.lvl}">${esc(tx(a, rl))}</div>`).join('')}</div>`;
  if (b.car) h += `<div class="as-vd ${adv.verdict}">${esc(adv.verdict === 'good' ? lbl('رانندگی: شرایط عادی پیش‌بینی می‌شود', 'Driving: conditions look ordinary') : adv.verdict === 'caution' ? lbl('رانندگی: با احتیاط', 'Driving: take extra care') : lbl('رانندگی: توصیه نمی‌شود؛ اگر ضرورتی ندارد به روز دیگری موکول کنید', 'Driving: not advisable; postpone if you can'))}</div>`;
  const done = store.get('as.ck', {}), k = key(res); let cur = '';
  (res.intercity ? adv.checklist : []).forEach((it) => {
    if (it.grp !== cur) { cur = it.grp; h += `<div class="as-gh">${esc(tx(adv.groups[it.grp], rl))}</div>`; }
    const on = !!(done[k] && done[k][it.id]);
    h += `<button type="button" class="as-it" role="checkbox" aria-checked="${on}" data-ck="${esc(it.id)}"><i>${ico(I.ok, 14)}</i><span>${esc(tx(it, rl))}${it.pri === 'must' ? `<em>${lbl('ضروری', 'important')}</em>` : ''}</span></button>`;
  });
  if (res.intercity) h += `<button type="button" class="as-bt" data-act="copy">${ico(I.copy, 16)}<span>${lbl('کپی چک‌لیست', 'Copy checklist')}</span></button>`;
  h += `<div class="as-sm">${esc(lbl('این یک پیش‌بینی مدل هواشناسی است، نه وضعیت لحظه‌ای جاده؛ بسته‌بودن گردنه‌ها و ترافیک را از راهداری و منابع رسمی بپرسید. داده‌ی هوا: Open-Meteo.com', 'This is a weather-model forecast, not live road conditions. Check official sources for pass closures and traffic. Weather data: Open-Meteo.com'))}</div>`;
  return h;
}
function estimatesHtml(res) {
  if (!res.estimates || !res.estimates.length) return '';
  const rows = res.estimates.map((e) => {
    const hrs = Math.floor(e.durationMin / 60), mn = e.durationMin % 60, t = (hrs ? dg(hrs, rl) + lbl(' ساعت', ' h') : '') + (mn ? ' ' + dg(mn, rl) + lbl(' دقیقه', ' min') : '');
    return `<div class="as-n">${esc((MODE_N[e.mode] ? MODE_N[e.mode][rl === 'en' ? 1 : 0] : e.label) + ': ')}${esc(dg(e.distanceKm, rl) + ' ' + lbl('کیلومتر', 'km'))}${esc(rl === 'en' ? ', ' : '، ')}${esc(t.trim())}</div>`;
  }).join('');
  return `<div class="as-gh">${lbl('تخمین سرانگشتی (از روی فاصله‌ی هوایی، نه زمان‌بندی واقعی)', 'Rough estimates (from straight-line distance, not real schedules)')}</div>${rows}`;
}
const candHtml = (res) => `<div class="as-cl">${res.cands.map((c, i) => `<button type="button" class="as-cd" data-ci="${i}"><span class="i">${ico(I.pin, 18)}</span><span><b>${esc(nameOf(c))}</b><small>${esc(subOf(c))}${c.src === 'geo' ? '' : ''}</small></span></button>`).join('')}</div>`;

/* ---------- اجرا روی نقشه ---------- */
function applyRoute(res) {
  const a = A(), top = res.top;
  if (res.mode && a.setMm) a.setMm(res.mode);
  if (res.origin && res.origin.lat != null) a.goPt('o', res.origin.lat, res.origin.lon);
  a.goPt('d', top.lat, top.lon);
  try { a.map.easeTo({ center: [top.lon, top.lat], duration: 600 }); } catch (e) { /* ignore */ }
}
function finishRoute(res) {
  const modeTxt = res.mode ? (rl === 'en' ? ', ' : '، ') + MODE_N[res.mode][rl === 'en' ? 1 : 0] : '';
  const me = A().me && A().me(), od = A().od();
  let note = ''; if (!res.origin && !me && od[0] == null) note = `<div class="as-n">${lbl('مبدأ را با نگه‌داشتن روی نقشه یا دکمه‌ی موقعیت انتخاب کنید.', 'Choose your origin by long-pressing the map or tapping the location button.')}</div>`;
  applyRoute(res);
  last = res;
  const card = addCard(`<h4>${esc(lbl('مقصد تنظیم شد: ', 'Destination set: ') + nameOf(res.top) + modeTxt)}</h4>${note}${res.brief && res.brief.ok ? briefHtml(res) : ''}`);
  const adv = res.brief && res.brief.ok && res.brief.advice, notable = adv && adv.alerts.some((x) => x.lvl !== 'info');
  speakAfter(lbl('مسیر تا ' + nameOf(res.top) + ' تنظیم شد.', 'Route to ' + nameOf(res.top) + ' is set.') + (notable ? ' ' + tx(adv.alerts.filter((x) => x.lvl !== 'info')[0], rl) : ''));
  if (adv && (notable || res.mode === 'car')) { if (notable) setTimeout(() => A().toast(lbl('هشدار هوای مقصد: دستیار را باز کنید', 'Weather alert at destination: open the assistant')), 1800); }
  setTimeout(() => close(true), 650);
  return card;
}

/* ---------- پاسخ ---------- */
function render(res) {
  rl = (res.parsed && res.parsed.lang) || (EN ? 'en' : 'fa'); pending = null;
  const k = res.kind;
  if (k === 'empty' || k === 'need-dest' || k === 'need-location') { addCard(`<div class="as-n">${esc(tx(res.msg, rl))}</div>`); speakAfter(tx(res.msg, rl)); return; }
  if (k === 'help') { addCard(`<h4>${lbl('چه کمکی می‌توانم بکنم؟', 'What can I do?')}</h4><div class="as-n">${lbl('مثلاً: «از تجریش تا میدان آزادی»', 'Try: "from Tajrish to Azadi Square"')}</div>`); return; }
  if (k === 'poi') {
    pending = res;
    const title = rl === 'en' ? 'Nearby places' : res.cat + ' در نزدیکی';
    if (!res.list.length) { addCard(`<div class="as-n">${esc(lbl('تا شعاع ۱۵ کیلومتر «' + res.cat + '» ثبت نشده است.', 'Nothing of this kind is mapped within 15 km.'))}</div>`); return; }
    const far = (m) => (m < 1000 ? dg(m, rl) + lbl(' متر', ' m') : dg((m / 1000).toFixed(1), rl) + lbl(' کیلومتر', ' km'));
    const notes = [res.walked ? lbl('فاصله‌ی پیاده.', 'Walking distances.') : lbl('فاصله‌ها خط مستقیم است.', 'Straight-line distances.'), lbl('داده: © مشارکت‌کنندگان OpenStreetMap (ممکن است ناقص باشد).', 'Data: © OpenStreetMap contributors (may be incomplete).')];
    if (res.pack) notes.push(lbl('به‌روزرسانی داده: ', 'Data updated: ') + new Date(res.pack).toLocaleDateString(rl === 'en' ? 'en-GB' : 'fa-IR'));
    if (res.fromCenter) notes.unshift(lbl('موقعیت شما معلوم نیست؛ فاصله از وسط نقشه است.', 'Your location is unknown; measured from the map centre.'));
    if (res.saved) notes.unshift(lbl('اتصال برقرار نشد؛ این نتیجه‌ی ذخیره‌شده‌ی قبلی است.', 'No connection; these are saved results.'));
    addCard(`<h4>${esc(title)}</h4><div class="as-cl">${res.list.slice(0, 5).map((p, i) => `<button type="button" class="as-cd" data-poi="${i}"><span class="i">${ico(I.pin, 18)}</span><span><b>${esc(p.n)}</b><small>${esc(far(p.walk ?? p.d) + lbl(' · برای مسیر بزنید', ' · tap for route'))}</small></span></button>`).join('')}</div><button type="button" class="as-bt" data-act="poi-map">${lbl('نمایش همه روی نقشه', 'Show all on map')}</button><div class="as-n">${esc(notes.join(" "))}</div>`);
    log.lastElementChild.poi = res;
    const p = res.list[0];
    speakAfter(lbl('نزدیک‌ترین ' + res.cat + '، ' + p.n + '، ' + far(p.walk ?? p.d), 'The nearest is ' + p.n + ', ' + far(p.walk ?? p.d))); return;
  }
  if (k === 'poi-error') { addCard(`<div class="as-n">${esc(tx(res.msg, rl))}</div>`); speakAfter(tx(res.msg, rl)); return; }
  if (k === 'nearest') {
    const c = addCard(`<h4>${esc(lbl('نزدیک‌ترین ایستگاه: ', 'Nearest station: ') + nameOf(res.station))}</h4><div class="as-n">${esc(dg(res.distanceM, rl) + lbl(' متر از شما', ' m from you'))}</div><button type="button" class="as-bt p" data-act="go-st">${lbl('مسیر تا آنجا', 'Route there')}</button><button type="button" class="as-bt" data-act="show-st">${lbl('نمایش روی نقشه', 'Show on map')}</button>`);
    pending = res; speakAfter(lbl('نزدیک‌ترین ایستگاه ' + nameOf(res.station) + '، ' + res.distanceM + ' متر', 'Nearest station is ' + nameOf(res.station) + ', ' + res.distanceM + ' metres')); return;
  }
  if (k === 'not-found') { addCard(`<div class="as-n">${esc(tx(res.msg, rl))} ${res.geoOffline ? esc(lbl('برای آدرس‌های دقیق، اتصال اینترنت و سرویس آدرس لازم است؛ می‌توانید نام ایستگاه یا میدان نزدیک را بنویسید.', 'Exact addresses need an internet connection and the address service; you can type a nearby station or square instead.')) : esc(lbl('املای دیگری را امتحان کنید یا نام ایستگاه یا میدان نزدیک را بنویسید.', 'Try another spelling, or type a nearby station or square.'))}</div>`); speakAfter(tx(res.msg, rl)); return; }
  if (k === 'clarify-local') { addCard(`<div class="as-n">${esc(lbl('منظورتان کجای تهران است؟ نام ایستگاه، میدان، مکان یا آدرس را بنویسید.', 'Where in Tehran? Type a station, square, place or address.'))}</div>`); return; }
  /* route | brief */
  const top = res.top;
  if (res.intercity) {
    last = res;
    const to = res.toCity ? tx(res.toCity.name, rl) : nameOf(top);
    addCard(`<h4>${esc(lbl('سفر به ', 'Trip to ') + to)}</h4><div class="as-n">${lbl('نقشه‌ی مسیریابی این نسخه فقط درون‌شهری (تهران) است؛ برای سفر بین‌شهری این‌ها را می‌توانم بگویم:', 'Turn-by-turn routing in this build is city-only (Tehran). For an intercity trip I can tell you this:')}</div>${estimatesHtml(res)}${briefHtml(res)}<button type="button" class="as-bt" data-act="trip">${lbl('باز کردن سفر بین‌شهری', 'Open intercity trip')}</button>`);
    const adv = res.brief && res.brief.ok && res.brief.advice, al = adv && adv.alerts.filter((x) => x.lvl !== 'info')[0];
    speakAfter(lbl('برای سفر به ' + to + (res.intercity ? ' هوا و چک‌لیست آماده شد.' : ' مسیر آماده شد.'), 'Weather and checklist for ' + to + ' are ready.') + (al ? ' ' + tx(al, rl) : '')); return;
  }
  if (res.kind === 'brief') {
    last = res; addCard(`<h4>${esc(nameOf(top))}</h4>${briefHtml(res)}`);
    const adv = res.brief && res.brief.ok && res.brief.advice, al = adv && adv.alerts.filter((x) => x.lvl !== 'info')[0], c = res.brief && res.brief.ok && res.brief.cond;
    speakAfter(c ? tx(c.text, rl) + (al ? '. ' + tx(al, rl) : '') : failMsg(res.brief || { reason: 'fail' })); return;
  }
  if (res.confident && top.src !== 'geo') { finishRoute(res); return; }
  /* مطمئن نیستیم: حدس نمی‌زنیم، می‌پرسیم */
  pending = res;
  addCard(`<h4>${lbl('منظورتان کدام است؟', 'Which one do you mean?')}</h4>${res.geoOffline ? `<div class="as-n">${esc(lbl('برای آدرس دقیق به اینترنت نیاز است؛ فعلاً فقط داده‌های داخل اپ جست‌وجو شد.', 'Exact addresses need internet; only data inside the app was searched.'))}</div>` : ''}${candHtml(res)}`);
  speakAfter(lbl('چند گزینه پیدا کردم؛ یکی را انتخاب کنید.', 'I found several options; please pick one.'));
}
async function choose(i) {
  const res = pending; if (!res || !res.cands[i]) return; const c = res.cands[i];
  if (c.kind === 'city' && !c.hasLocalMap) { res.intercity = true; res.top = c; await submit(nameOf(c) + (res.mode ? ' ' + MODE_N[res.mode][1] : ''), false, true); return; }
  res.top = c; res.confident = true;
  if (res.kind === 'route' || !res.kind) { try { res.brief = await asst.brief(c, { mode: res.mode, offsetDays: res.offsetDays, intercity: false, distanceKm: 0 }); } catch (e) { res.brief = null; } }
  pending = null; finishRoute(res);
}

/* ---------- ورودی ---------- */
const locate = () => new Promise((done) => {
  if (!navigator.geolocation) return done(null);
  navigator.geolocation.getCurrentPosition((p) => done({ lat: p.coords.latitude, lon: p.coords.longitude }), () => done(null), { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 });
});
let busy = false;
async function submit(text, voice, quiet) {
  text = String(text || '').trim(); if (!text || busy) return;
  const my = ++seq; fromVoice = !!voice; if (!quiet) addUser(text); input.value = ''; busy = true; sh.setAttribute('aria-busy', 'true');
  ov.querySelector('.as-ex').classList.add('off');
  try {
    await ensure();
    const c = ctx();
    if (!c.here && window.AztaPOI.detect(text)) c.here = await locate();
    const res = await asst.understand(text, c); if (my === seq) render(res); }
  catch (e) { console.error(e); addCard(`<div class="as-n">${lbl('مشکلی پیش آمد؛ دوباره امتحان کنید.', 'Something went wrong; please try again.')}</div>`); }
  finally { busy = false; sh.removeAttribute('aria-busy'); }
}

/* ---------- گفتار (ورودی با SpeechRecognition، خروجی با speechSynthesis) ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null, vlang = store.get('as.vl', EN ? 'en' : 'fa');
const lgBtns = ov.querySelectorAll('.as-lg button');
const syncLg = () => lgBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.l === vlang)));
syncLg();
function stopListen() { if (rec) { try { rec.abort(); } catch (e) { /* ignore */ } rec = null; } micB.classList.remove('on'); micB.setAttribute('aria-pressed', 'false'); }
function speakAfter(t) {
  if (!fromVoice || !t || !('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel(); const fa = rl === 'fa', I18 = window.AztaI18n, u = new SpeechSynthesisUtterance(fa && I18 && I18.persianize ? I18.persianize(t) : t);
    u.lang = fa ? 'fa-IR' : 'en-US'; const v = speechSynthesis.getVoices().find((x) => (fa ? /^fa/i : /^en/i).test(x.lang)); if (v) u.voice = v; speechSynthesis.speak(u);
  } catch (e) { /* ignore */ }
}
function listen() {
  if (!SR) { addCard(`<div class="as-n">${lbl('این مرورگر تشخیص گفتار را پشتیبانی نمی‌کند. می‌توانید تایپ کنید یا از میکروفون کیبورد گوشی استفاده کنید.', 'This browser does not support speech recognition. Type instead, or use your keyboard\'s microphone.')}</div>`); return; }
  if (rec) { stopListen(); return; }
  try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  ensure(); const r = new SR(); rec = r; let alts = [], gotErr = false;
  r.lang = vlang === 'en' ? 'en-US' : 'fa-IR'; r.interimResults = true; r.maxAlternatives = 5; r.continuous = true; let quiet = 0;
  r.onresult = (e) => {
    const all = Array.from(e.results), join = (k) => all.map((x) => (x[k] || x[0]).transcript.trim()).join(' ');
    input.value = join(0); alts = [0, 1, 2, 3, 4].map(join).filter((t, i, a) => a.indexOf(t) === i);
    clearTimeout(quiet); quiet = setTimeout(() => { try { r.stop(); } catch (x) { /* ignore */ } }, 2500);
  };
  r.onerror = (e) => {
    gotErr = true; const m = { 'not-allowed': ['اجازه‌ی میکروفون داده نشده است.', 'Microphone permission was not granted.'], 'service-not-allowed': ['اجازه‌ی میکروفون داده نشده است.', 'Microphone permission was not granted.'], 'no-speech': ['صدایی نشنیدم؛ دوباره امتحان کنید.', 'I did not hear anything; try again.'], network: ['تشخیص گفتار به اینترنت نیاز دارد.', 'Speech recognition needs an internet connection.'], 'audio-capture': ['میکروفونی پیدا نشد.', 'No microphone found.'], 'language-not-supported': ['این زبان برای تشخیص گفتار در دستگاه شما پشتیبانی نمی‌شود.', 'This language is not supported for speech recognition on your device.'] }[e.error];
    if (m) addCard(`<div class="as-n">${esc(L(m[0], m[1]))}</div>`);
  };
  r.onend = () => { const was = rec === r; stopListen(); if (!was || gotErr) return; if (alts.length) { ensure().then((a) => submit(a.pick(alts), true)); } else if (input.value.trim()) submit(input.value, true); };
  try { r.start(); micB.classList.add('on'); micB.setAttribute('aria-pressed', 'true'); input.placeholder = L('در حال گوش دادن…', 'Listening…'); } catch (e) { stopListen(); }
}

/* ---------- باز و بسته ---------- */
function open() {
  ov.classList.add('on'); btn.classList.remove('dot'); btn.setAttribute('aria-expanded', 'true'); ensure();
  if (!last && !log.children.length) { const d = document.createElement('div'); d.className = 'as-a'; d.dir = EN ? 'ltr' : 'rtl'; d.innerHTML = `<div class="as-n">${esc(L('کجا می‌روید؟', 'Where to?'))}</div>`; log.append(d); }
  if (last && !log.children.length) { rl = (last.parsed && last.parsed.lang) || rl; addCard(`<h4>${esc(nameOf(last.top))}</h4>${briefHtml(last)}`); }
  setTimeout(() => input.focus(), 60); scroll();
}
function close(keepSpeech) { stopListen(); if (keepSpeech !== true) { try { speechSynthesis.cancel(); } catch (e) { /* ignore */ } } ov.classList.remove('on'); btn.setAttribute('aria-expanded', 'false'); input.blur(); input.placeholder = L('مقصد، آدرس یا سؤال سفر…', 'Destination, address or trip question…'); }
btn.addEventListener('click', () => (ov.classList.contains('on') ? close() : open()));
ov.querySelector('.as-bd').addEventListener('click', close); ov.querySelector('.as-x').addEventListener('click', close);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ov.classList.contains('on')) close(); });
ov.querySelector('.as-go').addEventListener('click', () => submit(input.value));
input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submit(input.value); } });
micB.addEventListener('click', listen);
lgBtns.forEach((b) => b.addEventListener('click', () => { vlang = b.dataset.l; store.set('as.vl', vlang); syncLg(); if (rec) { stopListen(); listen(); } }));
ov.querySelector('.as-ex').addEventListener('click', (e) => { const c = e.target.closest('.as-c'); if (c) submit(c.textContent); });
log.addEventListener('click', (e) => {
  const ci = e.target.closest('[data-ci]'); if (ci) { choose(+ci.dataset.ci); return; }
  const pi = e.target.closest('[data-poi]');
  if (pi) {
    /* هر دکمه به فهرست کارت خودش وصل است، نه آخرین جست‌وجو */
    const res = pi.closest('.as-a').poi, p = res.list[+pi.dataset.poi], me = A().me && A().me();
    if (me) A().goPt('o', me.la, me.lo); A().goPt('d', p.la, p.lo); A().map.easeTo({ center: [p.lo, p.la], duration: 600 }); close(); return;
  }
  const ck = e.target.closest('[data-ck]');
  if (ck && last) { const done = store.get('as.ck', {}), k = key(last); done[k] = done[k] || {}; const on = ck.getAttribute('aria-checked') !== 'true'; done[k][ck.dataset.ck] = on; if (!on) delete done[k][ck.dataset.ck]; store.set('as.ck', done); ck.setAttribute('aria-checked', String(on)); return; }
  const act = e.target.closest('[data-act]'); if (!act) return; const a = act.dataset.act;
  if (a === 'poi-map') { const r = act.closest('.as-a').poi; window.AztaPlaces.display(r.cat, r.list); close(); }
  else if (a === 'go-st' && pending && pending.station) { const s = pending.station; A().goPt('d', s.lat, s.lon); close(); }
  else if (a === 'show-st' && pending && pending.station) { A().selectSt(pending.station.i); close(); }
  else if (a === 'trip') { close(); const g = $('#gear'); if (g) { g.click(); const t = document.querySelector('#stabs [data-p="trip"]'); if (t) t.click(); } }
  else if (a === 'copy' && last && last.brief && last.brief.ok) {
    const adv = last.brief.advice, lines = [lbl('چک‌لیست سفر: ', 'Trip checklist: ') + (last.intercity && last.toCity ? tx(last.toCity.name, rl) : nameOf(last.top))];
    adv.checklist.forEach((it) => lines.push('[ ] ' + tx(it, rl))); const txt = lines.join('\n');
    if (navigator.share) navigator.share({ text: txt }).catch(() => {}); else if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => A().toast(lbl('کپی شد', 'Copied')), () => {});
  }
});
window.AztaAssistantUI = { open, close, ask: (t) => { open(); return submit(t); } };
