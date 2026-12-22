/* کارت راهبری ماشین (خط زمانی عمودی، پیچ بعدی، سرعت، زمان باقی‌مانده) + مسیر فیروزه‌ای درخشان و پیکان سفید.
 * منطق در engine/drive.js است. نام خیابان از کاشی‌های برداری نقشه خوانده می‌شود و اگر پیدا نشد نمایش داده نمی‌شود. */
import '../engine/drive.js';
const D = window.AztaDrive, A = () => window.AztaApp, nf = (n) => Number(n).toLocaleString('fa-IR');
const TEAL = '#38E1C6';
const card = document.createElement('div');
card.id = 'drv'; card.className = 'g'; card.hidden = true; card.setAttribute('role', 'status'); card.setAttribute('aria-live', 'polite');
document.body.append(card);
let compact = false; try { compact = localStorage.getItem('dvc') === '1'; } catch {}
const ARW = {
  left: 'M9 14 4 9l5-5M4 9h10a6 6 0 016 6v5', right: 'M15 14l5-5-5-5M20 9H10a6 6 0 00-6 6v5',
  slightleft: 'M12 20V8M7 11l5-5-3-.5M12 8l-4-4', slightright: 'M12 20V8M17 11l-5-5 3-.5M12 8l4-4',
  straight: 'M12 20V4M6 10l6-6 6 6', uturn: 'M17 20V9a5 5 0 00-10 0v4M4 10l3 3 3-3', flag: 'M6 21V4M6 4h11l-2 4 2 4H6'
};
const icon = (k, s = 30) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ARW[k] || ARW.straight}"/></svg>`;
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dtxt = (m) => (m < 1000 ? nf(Math.max(10, Math.round(m / 10) * 10)) + ' متر' : nf(Math.round(m / 100) / 10) + ' کیلومتر');
let curR = null, line = null, tMin = 0, marker = null, styled = false, nameKey = '', nameVal = '';

function streetAt(pt) {
  const k = pt[0].toFixed(4) + ',' + pt[1].toFixed(4); if (k === nameKey) return nameVal; nameKey = k; nameVal = '';
  try {
    let best = 40; const fs = A().map.querySourceFeatures('o', { sourceLayer: 'transportation_name' });
    fs.forEach((f) => { const P = f.properties, n = (window.AztaLang && window.AztaLang.isEn()) ? (P['name:en'] || P['name:latin'] || P.name) : (P['name:nonlatin'] || P['name:fa'] || P.name); if (!n) return; const g = f.geometry, ls = g.type === 'MultiLineString' ? g.coordinates : g.type === 'LineString' ? [g.coordinates] : [];
      ls.forEach((c) => c.forEach((q) => { const d = D.hav(q, pt); if (d < best) { best = d; nameVal = n; } })); });
  } catch {}
  return nameVal;
}
function carStyle(on) {
  const m = A().map; if (!m || !m.getLayer('rl') || on === styled) return; styled = on;
  try {
    m.setPaintProperty('rl', 'line-color', on ? TEAL : ['get', 'c']);
    m.setPaintProperty('rg', 'line-color', on ? TEAL : '#fff'); m.setPaintProperty('rg', 'line-opacity', on ? 0.4 : 0.28); m.setPaintProperty('rg', 'line-blur', on ? 7 : 0);
  } catch {}
}
function arrow(pos, hdg) {
  const m = A().map; if (!m || !pos) return;
  if (!marker) { const e = document.createElement('div'); e.className = 'dv-arrow'; e.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M12 2l8 19-8-4-8 4z" fill="#fff" stroke="#0a0a0a" stroke-width="1.2" stroke-linejoin="round"/></svg>'; marker = new window.maplibregl.Marker({ element: e, rotationAlignment: 'map', pitchAlignment: 'map' }); }
  marker.setLngLat(pos).setRotation(hdg || 0); if (!marker._map) marker.addTo(m);
}
function hide() { card.hidden = true; if (marker && marker._map) marker.remove(); carStyle(false); }
function update() {
  const a = A(); if (!a || !a.map || !a.alt || !a.me) return;
  const [alts, i] = a.alt(), r = alts && alts[i], car = a.mm() === 'car' && r && r.legs && r.legs.some((l) => l.type === 'car');
  if (!car) return hide();
  if (r !== curR) { curR = r; const cl = r.legs.filter((l) => l.type === 'car'); line = cl.reduce((s, l) => s.concat(l.coords || []), []); tMin = cl.reduce((s, l) => s + (l.min || 0), 0); nameKey = ''; }
  const me = a.me(), pos = me ? [me.lo, me.la] : null; let an = D.analyze(line, pos, tMin), live = !!pos;
  if (an && live && an.off > 80) { an = D.analyze(line, null, tMin); live = false; }
  if (!an) return hide();
  carStyle(true); arrow(live ? [me.lo, me.la] : an.pos, live && me.hdg != null && me.spd > 1.5 ? me.hdg : an.heading);
  const S = a.st(), [, Di] = a.od(), dest = Di != null && S[Di] ? S[Di][0] : 'مقصد', nx = an.next;
  let key = 'straight', head, sub = '';
  if (an.arrived) { key = 'flag'; head = 'به مقصد رسیدید'; }
  else if (nx) { key = nx.kind === 'uturn' ? 'uturn' : nx.kind === 'slight' ? 'slight' + nx.side : nx.side;
    const verb = nx.kind === 'uturn' ? 'دور بزنید' : (nx.kind === 'slight' ? 'کمی ' : '') + (nx.side === 'left' ? 'به چپ' : 'به راست') + (nx.kind === 'uturn' ? '' : ' بپیچید');
    head = (nx.dist < 40 ? 'اکنون ' : 'در ' + dtxt(nx.dist) + ' ') + verb; sub = streetAt(nx.at); }
  else { head = 'مستقیم بروید'; sub = dtxt(an.left) + ' تا مقصد'; }
  const kmh = live && me.spd != null ? Math.round(me.spd * 3.6) : null;
  card.classList.toggle('cmp', compact);
  card.innerHTML = `<div class="dv-head"><span>${live ? 'راهبری' : 'پیش‌نمایش مسیر'}</span><button type="button" class="dv-t" aria-label="${compact ? 'بزرگ‌کردن کارت' : 'کوچک‌کردن کارت'}">${compact ? '⌄' : '⌃'}</button></div>
  <div class="dv-body"><div class="dv-tl">
   <div class="dv-n dest"><i class="ring"></i><div><b>${esc(dest)}</b><small>مقصد · ${dtxt(an.left)}</small></div></div>
   <div class="dv-n turn on"><i class="ring"></i><div class="dv-turn">${icon(key)}<div><b>${esc(head)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div></div></div>
   <div class="dv-n spd"><i class="dot"></i><div><b>${kmh == null ? '—' : nf(kmh)}</b> <small style="display:inline">کیلومتر بر ساعت</small></div></div>
   <div class="dv-n fade"><i class="ring"></i></div><div class="dv-n fade"><i class="ring"></i></div></div>
  <div class="dv-eta"><b>${an.minLeft == null ? '—' : nf(an.minLeft)}</b><span>دقیقه</span></div></div>`;
  card.hidden = false;
  card.querySelector('.dv-t').onclick = () => { compact = !compact; try { localStorage.setItem('dvc', compact ? '1' : '0'); } catch {} update(); };
}
setInterval(() => { try { update(); } catch (e) { console.warn(e); } }, 1000);
