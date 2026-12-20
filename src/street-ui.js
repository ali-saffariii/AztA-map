/* اگر data/<شهر>.json بخش services.street داشته باشد (type: valhalla|osrm, url)، پاهای پیاده/دوچرخه/ماشین‌ی مسیر انتخاب‌شده
   روی خیابان واقعی اصلاح می‌شوند. بدون سرور یا با خطا، همان برآورد (برچسب «تخمینی») می‌ماند. */
const cfg = window.CITYD && window.CITYD.services && window.CITYD.services.street;
const street = window.AztaStreet.create(cfg);
let token = 0;
window.AztaStreetRefine = !street ? null : function () {
  const my = ++token, [alts, i] = window.AztaApp.alt(), r = alts[i];
  if (!r || !r.legs.some((l) => l.type === 'walk' || l.type === 'bike' || l.type === 'car')) return;
  window.AztaStreet.refine(r, street).then((n) => {
    if (my !== token || !n.streetLegs) return;
    const [now, j] = window.AztaApp.alt(); if (now[i] !== r || j !== i) return;
    window.AztaApp.setAlt(i, n); window.AztaApp.redraw();
  });
};
if (window.AztaStreetRefine) window.AztaStreetRefine();   /* مسیری که پیش از لود این ماژول ساخته شده هم اصلاح شود */
