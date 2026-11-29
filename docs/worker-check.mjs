#!/usr/bin/env node
// docs/worker-check.mjs — فحص Worker الدخول (`index.js`) فوق D1 shim (node:sqlite) — بلا أي تنصيب.
// بيتأكد: السر · الدخول والخروج بيتكتبوا تحت `management_center` · `appId` من العميل مابيغيّرش اسم الأداة · PIN · CORS · diag.
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const worker = (await import(pathToFileURL(path.join(HERE, '..', 'index.js')).href)).default;

class Stmt {
  constructor(db, sql) { this.db = db; this.sql = sql; this.params = []; }
  bind(...p) { this.params = p.map(v => (v === undefined ? null : v)); return this; }
  async first() { return this.db.prepare(this.sql).get(...this.params) ?? null; }
  async all() { return { results: this.db.prepare(this.sql).all(...this.params) }; }
  async run() { const r = this.db.prepare(this.sql).run(...this.params); return { success: true, meta: { changes: r.changes } }; }
}
const raw = new DatabaseSync(':memory:');
raw.exec(`
  CREATE TABLE logs (id INTEGER PRIMARY KEY AUTOINCREMENT, timestamp TEXT, tool TEXT, type TEXT, employee TEXT, order_id TEXT, order_name TEXT, sku TEXT, product_title TEXT, delta REAL, value_before REAL, value_after REAL, notes TEXT, extra TEXT);
  CREATE TABLE employees (username TEXT PRIMARY KEY, display_name TEXT, pin TEXT, is_active INTEGER DEFAULT 1, last_login TEXT);
  CREATE TABLE log_value_alerts (source_tool TEXT NOT NULL, tool TEXT NOT NULL, type TEXT NOT NULL, first_seen TEXT NOT NULL, last_seen TEXT NOT NULL, hits INTEGER NOT NULL DEFAULT 1, worker_version TEXT, sample_order_name TEXT, sample_employee TEXT, sample_notes TEXT, status TEXT NOT NULL DEFAULT 'open', PRIMARY KEY (source_tool, tool, type));
  INSERT INTO employees (username, display_name, pin, is_active) VALUES ('Ahmed_Ibraheem','Ahmed Ibraheem','1234',1),('Sara','Sara',NULL,1),('Gone','Gone','0000',0);
`);
const env = { DB: { prepare: s => new Stmt(raw, s) }, WORKER_SECRET: 'sek' };
const ORIGIN = 'https://ecommoda-dev.github.io';
const call = async (action, { method = 'GET', body, secret = 'sek', qs = '' } = {}) => {
  const res = await worker.fetch(new Request(`https://w.test/?action=${action}${qs}`, { method, headers: { Origin: ORIGIN, ...(secret ? { Authorization: `Bearer ${secret}` } : {}), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }), env);
  return { status: res.status, json: await res.json(), headers: res.headers };
};
let pass = 0, fail = 0;
const ok = (c, n, e = '') => { if (c) { pass++; console.log('✅', n); } else { fail++; console.log('❌', n, e); } };

ok((await call('get_employees', { secret: null })).status === 401, 'بلا سر = 401');
ok((await call('get_employees', { secret: 'bad' })).status === 401, 'سر غلط = 401');
{ const r = await worker.fetch(new Request('https://w.test/?action=get_config', { headers: { Authorization: 'Bearer x' } }), { DB: env.DB }); ok(r.status === 500, 'WORKER_SECRET ناقص على الـ Worker = 500 (مش «Bearer undefined» بيعدّي)'); }
const cfg = await call('get_config'); ok(cfg.json.tool === 'management_center' && !!cfg.json.version, 'get_config: tool=management_center + نسخة', JSON.stringify(cfg.json));
ok((await call('get_employees')).json.employees.length === 2, 'get_employees: النشطين بس (من غير الموقوف)');
ok((await call('check_employee', { qs: '&username=Sara' })).json.hasPin === false, 'check_employee: بلا PIN');
ok((await call('check_employee', { qs: '&username=Nobody' })).json.exists === false, 'check_employee: مش موجود');
ok((await call('verify_employee', { method: 'POST', body: { username: 'Ahmed_Ibraheem', pin: '0000' } })).status === 401, 'PIN غلط = 401');
ok((await call('verify_employee', { method: 'GET' })).status === 405, 'verify_employee بـ GET ممنوع (PIN في الـ body)');
const v = await call('verify_employee', { method: 'POST', body: { username: 'Ahmed_Ibraheem', pin: '1234' } });
ok(v.json.ok && v.json.displayName === 'Ahmed Ibraheem' && v.json.logged === true, 'دخول صح + اتسجّل');
const v2 = await call('verify_employee', { method: 'POST', body: { username: 'Ahmed_Ibraheem', pin: '1234', appId: 'treasury_ledger' } });   // محاولة تزوير اسم أداة
const rows = raw.prepare("SELECT tool, type, employee FROM logs ORDER BY id").all();
ok(rows.length === 2 && rows.every(r => r.tool === 'management_center' && r.type === 'login'), 'صفوف الدخول تحت management_center بس — appId من العميل متجاهَل', JSON.stringify(rows));
ok((await call('register_pin', { method: 'POST', body: { username: 'Sara', pin: '4321' } })).json.ok === true, 'register_pin لأول مرة');
ok((await call('register_pin', { method: 'POST', body: { username: 'Sara', pin: '1111' } })).status === 500, 'register_pin تاني = رفض (مش إعادة ضبط)');
ok((await call('log_logout', { qs: '&username=Ahmed_Ibraheem&appId=treasury_ledger' })).json.logged === true, 'log_logout');
const lo = raw.prepare("SELECT tool, type FROM logs WHERE type='logout'").all();
ok(lo.length === 1 && lo[0].tool === 'management_center', 'صف الخروج تحت management_center');
ok(raw.prepare('SELECT COUNT(*) n FROM log_value_alerts').get().n === 0, 'مفيش قيم لوج غير مسجّلة (log-values.json متزامن)');
ok(raw.prepare("SELECT COUNT(*) n FROM logs WHERE extra LIKE '%_unregistered%'").get().n === 0, 'مفيش _unregistered في أي صف');
ok((await call('get_logs')).status === 404, 'مفيش endpoint تشغيلي (get_logs = 404)');
ok((await call('get_variants')).status === 404, 'مفيش endpoint للأدوات في Worker الدخول');
const d = await call('diag');
ok(d.json.ok === true && d.json.tool === 'management_center' && d.json.checks.some(c => /management_ops/.test(c.detail || '')), 'diag: بصمة مجموعة management_ops', JSON.stringify(d.json.checks?.map(c => c.ok)));
ok(!JSON.stringify(d.json).includes('sek'), 'diag مابيكشفش قيمة السر');
const pre = await worker.fetch(new Request('https://w.test/', { method: 'OPTIONS', headers: { Origin: ORIGIN } }), env);
ok(pre.status === 204 && pre.headers.get('Access-Control-Allow-Origin') === ORIGIN, 'CORS: الأصل المسموح');
const bad = await worker.fetch(new Request('https://w.test/?action=get_config', { headers: { Origin: 'https://evil.example', Authorization: 'Bearer sek' } }), env);
ok(bad.headers.get('Access-Control-Allow-Origin') === ORIGIN, 'CORS: أصل غريب مابيتعكسش');
console.log(`\n${fail ? '🔴' : '✅'} ${pass} عدّى · ${fail} فشل`);
process.exit(fail ? 1 : 0);
