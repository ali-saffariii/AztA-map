/* AztA API — Fastify + OpenAPI. موتور مسیریابی همان engine/router.js است.
 * env: AZTA_DATA_DIR (پیش‌فرض public/data)، AZTA_KEYS (کلیدهای خواندن، با کاما)، AZTA_ADMIN_KEYS (کلیدهای ادمین)، AZTA_USAGE_LOG (مسیر لاگ مصرف)
 * هیچ کلیدی داخل کد نیست؛ بدون کلید پیکربندی‌شده، سرور بالا نمی‌آید. */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const Fastify = require('fastify'), Ajv = require('ajv/dist/2020');
const City = require('../engine/city.js'), R = require('../engine/router.js');
const ROOT = path.join(__dirname, '..');
const hash = (s) => crypto.createHash('sha256').update(s).digest();
const eq = (a, b) => crypto.timingSafeEqual(hash(a), hash(b));

function build(opts = {}) {
  const dir = opts.dataDir || process.env.AZTA_DATA_DIR || path.join(ROOT, 'public/data');
  const keys = (opts.keys || process.env.AZTA_KEYS || '').split(',').filter(Boolean), admins = (opts.adminKeys || process.env.AZTA_ADMIN_KEYS || '').split(',').filter(Boolean);
  if (!keys.length && !admins.length) throw new Error('AZTA_KEYS یا AZTA_ADMIN_KEYS باید تنظیم شود');
  const usage = opts.usageLog || process.env.AZTA_USAGE_LOG || null;
  const vdir = path.join(dir, '.versions'); fs.mkdirSync(vdir, { recursive: true });
  const ajv = new Ajv({ allErrors: true, strict: false }); const validateSchema = ajv.compile(JSON.parse(fs.readFileSync(path.join(dir, 'city.schema.json'), 'utf8')));
  const app = Fastify({ logger: false, bodyLimit: 8 * 1024 * 1024 });
  const cache = new Map();
  const idOk = (id) => /^[a-z0-9-]+$/.test(id);
  function load(id) {
    if (!idOk(id)) return null; const f = path.join(dir, id + '.json'); if (!fs.existsSync(f)) return null; const m = fs.statSync(f).mtimeMs, c = cache.get(id);
    if (c && c.m === m) return c; const raw = JSON.parse(fs.readFileSync(f, 'utf8')); const a = City.adapt(City.validate(raw));
    let busData = null; const bf = raw.files && raw.files.bus && path.join(dir, path.basename(raw.files.bus));   // فقط نام فایل داخل پوشه‌ی داده (بدون پیمایش مسیر)
    if (bf && fs.existsSync(bf)) { try { busData = City.validateBus(JSON.parse(fs.readFileSync(bf, 'utf8'))); } catch (err) { app.log.warn('bus data ignored: ' + err.message); } }
    const e = { m, raw, a, net: R.buildNetwork(raw, busData) }; cache.set(id, e); return e;
  }
  app.register(require('@fastify/rate-limit'), { max: opts.rate || 120, timeWindow: '1 minute', keyGenerator: (r) => r.headers['x-api-key'] || r.ip });
  app.addHook('onRequest', async (req, rep) => {
    if (req.url === '/openapi.json' || req.url === '/health' || req.url.startsWith('/admin-ui')) return;
    const k = String(req.headers['x-api-key'] || ''); const isAdmin = admins.some((a) => eq(a, k)); req.isAdmin = isAdmin;
    const okKey = isAdmin || keys.some((a) => eq(a, k)); if (!okKey) return rep.code(401).send({ error: 'کلید API نامعتبر است' });
    if (req.url.startsWith('/admin/') && !isAdmin) return rep.code(403).send({ error: 'دسترسی ادمین لازم است' });
  });
  app.addHook('onResponse', async (req, rep) => { if (usage) { try { fs.appendFileSync(usage, JSON.stringify({ t: new Date().toISOString(), m: req.method, u: req.url.split('?')[0], s: rep.statusCode, k: crypto.createHash('sha256').update(String(req.headers['x-api-key'] || '')).digest('hex').slice(0, 8) }) + '\n'); } catch (e) {} } });
  const need = (req, rep) => { const e = load(req.params.id); if (!e) { rep.code(404).send({ error: 'شهر یافت نشد' }); return null; } return e; };
  const num = (v, a, b) => { v = Number(v); return isFinite(v) && v >= a && v <= b ? v : null; };

  app.get('/health', async () => ({ ok: true }));
  app.get('/v1/cities/:id/lines', async (req, rep) => { const e = need(req, rep); if (!e) return; return { metro: e.raw.metro.lines, brt: e.raw.brt.map((r) => ({ id: r.id, name: r.n, color: r.c, stops: r.s.length })) }; });
  app.get('/v1/cities/:id/stations', async (req, rep) => { const e = need(req, rep); if (!e) return; return e.raw.metro.stations.map((s, i) => ({ id: i, name: s.n, en: s.en || null, lat: s.lat, lon: s.lon, lines: s.lines })); });
  app.get('/v1/stations/nearby', async (req, rep) => {
    const la = num(req.query.lat, -90, 90), lo = num(req.query.lon, -180, 180), city = req.query.city || 'tehran', lim = Math.min(num(req.query.limit, 1, 50) || 5, 50);
    if (la == null || lo == null) return rep.code(400).send({ error: 'lat و lon لازم است' }); const e = load(city); if (!e) return rep.code(404).send({ error: 'شهر یافت نشد' });
    return e.raw.metro.stations.map((s, i) => ({ id: i, name: s.n, lines: s.lines, distanceM: Math.round(R.hav ? R.hav(la, lo, s.lat, s.lon) : 0) })).sort((a, b) => a.distanceM - b.distanceM).slice(0, lim);
  });
  app.get('/v1/places/search', async (req, rep) => {
    const q = String(req.query.q || '').trim(), e = load(req.query.city || 'tehran'); if (!q || q.length > 80) return rep.code(400).send({ error: 'q نامعتبر' }); if (!e) return rep.code(404).send({ error: 'شهر یافت نشد' });
    const n = (s) => s.replace(/ي/g, 'ی').replace(/ك/g, 'ک').toLowerCase();
    const r = e.raw.metro.stations.map((s, i) => ({ type: 'metro_station', id: i, name: s.n, lat: s.lat, lon: s.lon })).filter((x) => n(x.name).includes(n(q)));
    e.raw.brt.forEach((l) => l.s.forEach((s) => { if (n(s[0]).includes(n(q))) r.push({ type: 'brt_stop', id: l.id, name: s[0], lat: s[1], lon: s[2] }); }));
    return r.slice(0, 20);
  });
  app.post('/v1/route', { schema: { body: { type: 'object', required: ['from', 'to'], properties: { city: { type: 'string' }, mode: { enum: ['metro', 'brt', 'bus', 'combined', 'walk', 'bike'] }, criteria: { enum: ['fastest', 'fewest_transfers', 'least_walk'] },
    from: { type: 'object', required: ['lat', 'lon'], properties: { lat: { type: 'number', minimum: -90, maximum: 90 }, lon: { type: 'number', minimum: -180, maximum: 180 } } }, to: { type: 'object', required: ['lat', 'lon'], properties: { lat: { type: 'number', minimum: -90, maximum: 90 }, lon: { type: 'number', minimum: -180, maximum: 180 } } } } } } }, async (req, rep) => {
    const e = load(req.body.city || 'tehran'); if (!e) return rep.code(404).send({ error: 'شهر یافت نشد' });
    const alts = R.alternatives(e.net, req.body.from, req.body.to, { mode: req.body.mode || 'combined', criteria: req.body.criteria }); return { estimated: true, note: 'زمان‌ها برآوردی‌اند', alternatives: alts };
  });
  app.get('/v1/stations/:id/facilities', async (req, rep) => { const e = load(req.query.city || 'tehran'); const s = e && e.raw.metro.stations[+req.params.id]; if (!s) return rep.code(404).send({ error: 'ایستگاه یافت نشد' });
    const m = s.facilitiesMeta || null; return { id: +req.params.id, name: s.n, facilities: s.facilities || null, entrances: s.entrances || null, meta: m, wheelchair: City.wheelchairStatus(s), verified: !!(m && m.verified), note: 'null یعنی نامعلوم؛ false ادعای تأییدنشده‌ی منبع است. wheelchair فقط با داده‌ی تأییدشده «verified_yes» می‌شود.' }; });

  /* ---- ادمین: ویرایش با نسخه‌بندی، اعتبارسنجی JSON Schema، diff و rollback ---- */
  const vlist = (id) => fs.readdirSync(vdir).filter((f) => f.startsWith(id + '.v')).sort((a, b) => parseInt(a.split('.v')[1]) - parseInt(b.split('.v')[1]));
  app.get('/admin/v1/cities/:id/versions', async (req) => vlist(req.params.id).map((f) => ({ version: parseInt(f.split('.v')[1]), file: f, bytes: fs.statSync(path.join(vdir, f)).size })));
  app.put('/admin/v1/cities/:id', async (req, rep) => {
    if (!idOk(req.params.id)) return rep.code(400).send({ error: 'id نامعتبر' }); const d = req.body;
    if (!validateSchema(d)) return rep.code(422).send({ error: 'JSON Schema', details: validateSchema.errors.slice(0, 20) });
    try { City.validate(d); } catch (x) { return rep.code(422).send({ error: x.message }); } if (d.id !== req.params.id) return rep.code(422).send({ error: 'id داخل فایل با مسیر یکی نیست' });
    const f = path.join(dir, req.params.id + '.json'), n = (vlist(req.params.id).length ? Math.max(...vlist(req.params.id).map((x) => parseInt(x.split('.v')[1]))) : 0) + 1;
    if (fs.existsSync(f)) fs.copyFileSync(f, path.join(vdir, `${req.params.id}.v${n}.json`)); fs.writeFileSync(f + '.tmp', JSON.stringify(d)); fs.renameSync(f + '.tmp', f); cache.delete(req.params.id);
    return { ok: true, archivedVersion: fs.existsSync(f) && n };
  });
  app.get('/admin/v1/cities/:id/diff', async (req, rep) => { const cur = load(req.params.id); const v = parseInt(req.query.version); const f = path.join(vdir, `${req.params.id}.v${v}.json`); if (!cur || !fs.existsSync(f)) return rep.code(404).send({ error: 'نسخه یافت نشد' });
    const old = JSON.parse(fs.readFileSync(f, 'utf8')), key = (s) => s.n + '@' + s.lat + ',' + s.lon, A = new Set(old.metro.stations.map(key)), B = new Set(cur.raw.metro.stations.map(key));
    return { stations: { added: [...B].filter((k) => !A.has(k)), removed: [...A].filter((k) => !B.has(k)) }, lines: { before: old.metro.lines.length, after: cur.raw.metro.lines.length }, brt: { before: old.brt.length, after: cur.raw.brt.length } }; });
  app.post('/admin/v1/cities/:id/rollback', async (req, rep) => { const v = parseInt(req.query.version), f = path.join(vdir, `${req.params.id}.v${v}.json`); if (!idOk(req.params.id) || !fs.existsSync(f)) return rep.code(404).send({ error: 'نسخه یافت نشد' });
    const cur = path.join(dir, req.params.id + '.json'), n = Math.max(0, ...vlist(req.params.id).map((x) => parseInt(x.split('.v')[1]))) + 1; fs.copyFileSync(cur, path.join(vdir, `${req.params.id}.v${n}.json`)); fs.copyFileSync(f, cur); cache.delete(req.params.id); return { ok: true, restored: v }; });

  app.get('/admin-ui', async (req, rep) => rep.type('text/html').send(fs.readFileSync(path.join(__dirname, 'admin/index.html'))));
  app.get('/admin-ui/admin.js', async (req, rep) => rep.type('text/javascript').send(fs.readFileSync(path.join(__dirname, 'admin/admin.js'))));
  app.get('/openapi.json', async () => JSON.parse(fs.readFileSync(path.join(__dirname, 'openapi.json'), 'utf8')));
  return app;
}
module.exports = { build };
if (require.main === module) build().listen({ port: +process.env.PORT || 8787, host: process.env.HOST || '127.0.0.1' }).then((a) => console.log('AztA API', a));
