/* پروفایل ایستگاه (رابط؛ محتوا فقط از داده‌ی شهر) و اثر زیست‌محیطی تخمینی. هیچ مقداری ساخته نمی‌شود: نبودِ داده = «ثبت نشده». */
const $ = (s) => document.querySelector(s), nf = (n) => n.toLocaleString('fa-IR');
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FAC = [['elevator', 'آسانسور'], ['escalator', 'پله‌برقی'], ['toilet', 'سرویس بهداشتی'], ['bicycle_parking', 'پارکینگ دوچرخه'], ['parking', 'پارکینگ خودرو']];
const val = (v) => v === true ? 'دارد (طبق منبع)' : v === false ? 'ندارد (ادعای تأییدنشده‌ی منبع)' : 'نامعلوم';
const https = (u) => typeof u === 'string' && /^https:\/\//.test(u);

/* سه سطح وضعیت امکانات: ثبت‌شده در مشخصات (آبی) · گزارش مخزن عمومی (زرد) · تأییدشده‌ی زنده (سبز، وقتی پنل ادمین وصل شود) */
const FAC_ST = { static_documented: ['ثبت‌شده در مشخصات ایستگاه', '#4aa3ff'], reported_unverified: ['گزارش مخزن عمومی', '#e0b341'], community_reported: ['گزارش مخزن عمومی', '#e0b341'], live_verified: ['تأییدشده‌ی زنده', '#3dbb7a'] };
function facChip(meta) {
  const s = FAC_ST[meta && meta.status] || FAC_ST.reported_unverified;
  return `<span style="display:inline-block;padding:1px 8px;border-radius:999px;font-size:.8em;color:${s[1]};background:${s[1]}22;border:1px solid ${s[1]}66">${s[0]}</span>`;
}
function profile(i) {
  const st = window.AztaApp.st()[i], extra = (window.CITYD.data.metro.stations[i]) || {};
  const f = extra.facilities || null, en = extra.entrances || null, ph = extra.photos || null;
  const meta = extra.facilitiesMeta || null, wc = window.AztaCity.wheelchairStatus(extra);
  let h = `<h2>${esc(st[0])}</h2><p>خط‌ها: ${st[3].map((l) => nf(l)).join('، ')}</p><div class="ds">امکانات ${facChip(meta)}</div>${meta && meta.status === 'static_documented' ? '<p><small>وضعیت خرابی لحظه‌ای در نسخه‌ی سازمانی از پنل ادمین متصل می‌شود.</small></p>' : ''}<ul>`;
  FAC.forEach(([k, t]) => { h += `<li>${t}: <b>${f ? val(f[k]) : 'نامعلوم'}</b></li>`; });
  h += `<li>دسترسی ویلچر: <b>${wc === 'verified_yes' ? 'تأییدشده' : 'نامعلوم'}</b>${wc === 'verified_yes' ? '' : ' <small>(آسانسور به‌تنهایی دسترسی کامل ویلچر را ثابت نمی‌کند)</small>'}</li>`;
  if (meta && meta.upstream_disabled === true) h += '<li>وضعیت ایستگاه در منبع: <b>غیرفعال گزارش شده</b> <small>(این وضعیت مربوط به دسترسی معلولان نیست)</small></li>';
  const WCL = { yes: 'بله', no: 'خیر', limited: 'محدود' };
  h += '</ul><div class="ds">ورودی و خروجی (OSM، انتساب به ایستگاه تأییدنشده)</div>' + (Array.isArray(en) && en.length ? '<ul>' + en.slice(0, 20).map((e) => `<li>${esc(e.n || 'ورودی')}${e.wheelchair && WCL[e.wheelchair] ? ` — ویلچر طبق OSM: ${WCL[e.wheelchair]} (تأییدنشده)` : ''}${typeof e.distance_m === 'number' ? ` — حدود ${nf(Math.round(e.distance_m))} متر تا ایستگاه` : ''}</li>`).join('') + '</ul><p style="font-size:12px;color:var(--mu)">جهت ورود یا خروج معلوم نیست و پوشش کامل شبکه تأیید نشده است.</p>' : '<p>ثبت نشده</p>');
  if (Array.isArray(ph) && ph.length) h += '<div class="ds">عکس‌ها</div>' + ph.slice(0, 4).filter((u) => /^https:\/\/|^data\/|^img\//.test(u)).map((u) => `<img src="${esc(u)}" alt="عکس ایستگاه ${esc(st[0])}" loading="lazy" style="max-width:100%;border-radius:10px;margin:4px 0">`).join('');
  const src = meta ? `منبع: ${https(meta.source_url) ? `<a href="${esc(meta.source_url)}" target="_blank" rel="noopener">${esc(meta.source || 'منبع')}</a>` : esc(meta.source || '')}${meta.license ? ' · مجوز ' + esc(meta.license) : ''}${meta.retrieved_on ? ' · دریافت ' + esc(meta.retrieved_on) : ''}. ` : '';
  h += `<p style="color:var(--mu);font-size:12px">${src}هیچ‌کدام از این مقدارها زنده نیست و تأیید میدانی نشده است. «نامعلوم» یعنی اطلاعاتی نداریم.</p>`;
  let m = $('#stp'); if (!m) { m = document.createElement('div'); m.id = 'stp'; m.className = 'md'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.innerHTML = '<div class="g"><div id="stpb"></div><button class="btn s" id="stpx" type="button">بستن</button></div>'; document.body.append(m); $('#stpx').onclick = () => { m.style.display = 'none'; }; }
  $('#stpb').innerHTML = h; m.style.display = 'flex';
}
/* ضرایب انتشار عمومی (kg CO2e به‌ازای مسافر-کیلومتر)؛ تخمینی و قابل‌تغییر در docs/ */
const EF = { car: 0.17, metro: 0.035, bus: 0.08 };
function decorate() {
  const sc = $('#sc'); if (!sc) return;
  const sel = window.AztaApp.sel(), hd = $('#hd');
  if (sel != null && !$('#stbtn') && hd && /\S/.test(hd.textContent)) { const b = document.createElement('button'); b.id = 'stbtn'; b.type = 'button'; b.className = 'btn s'; b.textContent = 'پروفایل ایستگاه'; b.onclick = () => profile(sel); sc.prepend(b); }
  if (sel == null && $('#stbtn')) $('#stbtn').remove();
  const [alts, i] = window.AztaApp.alt(), r = alts && alts[i];
  const old = $('#eco');
  if (!r || !r.distanceM || r.mode === 'walk' || r.mode === 'bike') { old && old.remove(); return; }
  const km = r.distanceM / 1000, own = r.legs.reduce((a, l) => a + (l.m / 1000) * (l.type === 'metro' ? EF.metro : (l.type === 'brt' || l.type === 'bus') ? EF.bus : 0), 0), saved = Math.max(0, km * EF.car - own);   // هر پا با ضریب وسیله‌ی خودش؛ پیاده/دوچرخه صفر
  const txt = `اثر زیست‌محیطی (تخمینی): نسبت به خودروی شخصی حدود ${nf(Math.round(saved * 100) / 100)} کیلوگرم CO₂ کمتر برای ${nf(Math.round(km * 10) / 10)} کیلومتر.`;
  if (old) { if (old.dataset.src !== txt) { old.dataset.src = txt; old.textContent = txt; } } else if (!sc.querySelector('#eco')) { const d = document.createElement('div'); d.id = 'eco'; d.dataset.src = txt; d.style.cssText = 'font-size:12px;color:var(--mu);margin:8px 0'; d.textContent = txt; sc.append(d); }
}
new MutationObserver(() => { try { decorate(); } catch (e) {} }).observe($('#sheet'), { childList: true, subtree: true, attributes: true });
