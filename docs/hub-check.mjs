#!/usr/bin/env node
// docs/hub-check.mjs — فحص متصفح فعلي لهب الإدارة (Chromium + Workers وهمية)
// بيشغّل: الدخول بـ PIN → الرئيسية → كل أداة (تحميل · أخطاء كونسول · عناصر أساسية) → الخروج.
// الاستخدام:  npm i playwright --no-save && node docs/hub-check.mjs     (PW_CHROMIUM لتحديد مسار كروميوم)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const f = path.join(ROOT, p === '/' ? 'index.html' : p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;

let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) { pass++; console.log('  ✅', name); } else { fail++; console.log('  ❌', name, extra); } };
const SHOTS = process.env.SHOTS; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true }); };
const section = t => console.log('\n' + t);

// ── Workers وهمية ───────────────────────────────────────────
const SECRET = 'test-secret';
const EMPLOYEES = [{ username: 'Ahmed_Ibraheem', display_name: 'Ahmed Ibraheem' }, { username: 'Sara', display_name: 'Sara' }];
const PIN = '1234';
const calls = [];                       // كل نداء: { worker, action, method, body }
let mockOverride = {};                  // اختبار بيحط ردود مخصّصة: key = `${worker}:${action}`
const WORKERS = {
  'management-center-worker':     { version: '1.0.0' },
  'products-cost-check-worker':   { version: '2.6.0' },
  'treasury-ledger-worker':       { version: '1.7.0' },
};
function mock(worker, action, method, body, url) {
  const key = `${worker}:${action}`;
  if (mockOverride[key]) return mockOverride[key](body, url);
  if (action === 'get_config') return { ok: true, version: WORKERS[worker].version, WORKER_VERSION: WORKERS[worker].version, settleAdmins: ['Ahmed_Ibraheem'] };
  if (worker === 'management-center-worker') {
    if (action === 'get_employees') return { ok: true, employees: EMPLOYEES };
    if (action === 'check_employee') return { ok: true, exists: true, hasPin: true, isActive: true };
    if (action === 'verify_employee') return body.pin === PIN ? { ok: true, displayName: 'Ahmed Ibraheem', logged: true } : [{ ok: false, error: 'PIN خطأ' }, 401];
    if (action === 'log_logout') return { ok: true, logged: true };
  }
  if (worker === 'products-cost-check-worker') {
    if (action === 'get_variants') return { ok: true, scanned: 3, lastUpdated: new Date().toISOString(), products: [
      { variantId: '11', productId: '1', productTitle: 'قميص قطن', productStatus: 'ACTIVE', imageUrl: null, imageAlt: '', variantTitle: 'M', sku: 'SH-M', available: 4, price: 300, cost: null, costType: 'empty', inventoryItemId: 'gid://shopify/InventoryItem/11' },
      { variantId: '12', productId: '1', productTitle: 'قميص قطن', productStatus: 'ACTIVE', imageUrl: null, imageAlt: '', variantTitle: 'L', sku: 'SH-L', available: 2, price: 300, cost: 350, costType: 'below', inventoryItemId: 'gid://shopify/InventoryItem/12' },
      { variantId: '13', productId: '2', productTitle: 'بنطلون', productStatus: 'ACTIVE', imageUrl: null, imageAlt: '', variantTitle: '32', sku: 'PN-32', available: 9, price: 500, cost: 200, costType: 'above', inventoryItemId: 'gid://shopify/InventoryItem/13' },
    ] };
    if (action === 'get_logs' || action === 'get_logs_export') return { ok: true, truncated: action === 'get_logs_export', total: 2, entries: [{ timestamp: '2026-12-25T22:30:00Z', employee: 'Ahmed_Ibraheem', sku: 'SH-M', product_title: 'قميص', value_before: 100, value_after: 120, extra: { result: 'success' } }] };
    if (action === 'get_logs_count') return { ok: true, count: 1, total: 1 };
    if (action === 'get_log_values') return { ok: true, before: [100], after: [120], employees: [] };
    if (action === 'get_employees') return { ok: true, employees: EMPLOYEES };
    if (action === 'bulk_update_cost') return { ok: true, updatedCount: body.updates.length, failedCount: 0, alreadyCount: 0, loggedFailedCount: 0,
      results: body.updates.map(u => ({ variantId: u.variantId, status: 'success', cost: u.newCost })) };
    if (action === 'diag') return { ok: true, version: '2.6.0', apiVersion: '2026-10', checks: [{ ok: true, label: 'D1', detail: 'متصل' }] };
  }
  if (worker === 'treasury-ledger-worker') {
    if (action === 'get_employees') return { ok: true, employees: EMPLOYEES };
    if (action === 'get_day') {                                                          // توريد اليوم — صف الرئيسية
      const date = new URL(url).searchParams.get('date'), today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
      if (date !== today) return { ok: true, date, tally: {}, sessions: [                // يوم فات: كله مسجّل ← «إجمالي المسجّل»
        { status: 'confirmed', expectedPiastres: 400000, methods: { cash: 250000, instapay: 100000, wallet: 50000 } } ] };
      return { ok: true, date, tally: {}, sessions: [
        { status: 'pending',   expectedPiastres: 1000000, methods: { cash: 600000, instapay: 300000, wallet: 100000 } },
        { status: 'diff',      expectedPiastres: 50050,   methods: { cash: 50050, instapay: 0, wallet: 0 } },
        { status: 'pending',   expectedPiastres: 25000,    methods: null },                          // بلا تقسيم ← غير مصنّف
        { status: 'confirmed', expectedPiastres: 999999,   methods: { cash: 999999, instapay: 0, wallet: 0 } },   // مسجّلة — برّه الرقم
      ] };
    }
    if (action === 'diag') return { ok: true, version: '1.7.0', checks: [{ ok: true, label: 'D1', detail: 'متصل' }] };
  }
  return { ok: true };
}

const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined, args: ['--no-sandbox'] });
async function newPage({ session = true, secret = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_|net::|fonts\.g|cdnjs/.test(m.text())) errors.push('console: ' + m.text()); });
  // الخطوط وExcelJS من برّه — مش متاحين في البيئة
  await ctx.route(/fonts\.googleapis|fonts\.gstatic|cdnjs\.cloudflare/, r => r.abort());
  await ctx.route(/\.workers\.dev/, async route => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' } });
    const u = new URL(req.url());
    const worker = u.hostname.split('.')[0];
    const action = u.searchParams.get('action') || '';
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch {}
    calls.push({ worker, action, params: Object.fromEntries(u.searchParams), method: req.method(), body, auth: req.headers()['authorization'] });
    let r = mock(worker, action, req.method(), body, u);
    let status = 200; if (Array.isArray(r)) [r, status] = r;
    await route.fulfill({ status, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(r) });
  });
  await ctx.addInitScript(({ session, secret, SECRET }) => {
    try {
      if (secret) localStorage.setItem('management_ops_worker_secret', SECRET);
      if (session && !sessionStorage.getItem('__seeded')) {
        sessionStorage.setItem('mgmt_session', JSON.stringify({ v: 1, username: 'Ahmed_Ibraheem', displayName: 'Ahmed Ibraheem', loginAt: new Date().toISOString() }));
        sessionStorage.setItem('mgmt_last_activity', String(Date.now()));
        sessionStorage.setItem('mgmt_home_fold', '{}');   // الافتراضي الجديد = كله مطوي؛ باقي الفحوصات على «كله مفتوح» (بند ① الأول بيختبر الافتراضي من غير حقن)
        sessionStorage.setItem('__seeded', '1');
      }
    } catch {}
  }, { session, secret, SECRET });
  return { page, errors, ctx };
}

try {
  // ═════ ① الدخول والرئيسية ═════
  section('① الدخول والرئيسية');
  {
    const { page, errors, ctx } = await newPage({ session: false });
    await page.goto(`${BASE}/index.html`);
    await page.waitForSelector('#loginSelect option:nth-child(2)', { state: 'attached' });
    ok(await page.locator('#loginSelect option').count() === 3, 'قايمة الموظفين اتحمّلت (من Worker الدخول)');
    ok((await page.title()).includes('مركز الإدارة'), 'عنوان التاب «مركز الإدارة»');
    ok(await page.locator('.login-title').innerText() === 'مركز الإدارة', 'عنوان شاشة الدخول');
    await page.selectOption('#loginSelect', 'Ahmed_Ibraheem');
    await page.waitForSelector('#pinZone.visible');
    for (const d of '9999') await page.click(`#pinKeypad .pin-key:text-is("${d}")`);
    await page.waitForSelector('#loginAlert.visible');
    ok(true, 'PIN غلط بيظهر تنبيه');
    await page.waitForTimeout(900);
    for (const d of PIN) await page.click(`#pinKeypad .pin-key:text-is("${d}")`);
    await page.waitForSelector('#appRoot', { state: 'visible' });
    const verify = calls.filter(c => c.action === 'verify_employee').pop();
    ok(!!verify && !('appId' in verify.body), 'verify_employee اتبعت بلا appId');
    ok(calls.some(c => c.worker === 'management-center-worker' && c.action === 'get_employees'), 'الدخول على management-center-worker');
    ok((await page.evaluate(() => JSON.parse(sessionStorage.getItem('mgmt_session')).username)) === 'Ahmed_Ibraheem', 'الجلسة بمفتاح mgmt_session');
    ok((await page.evaluate(() => sessionStorage.getItem('dco_session') || sessionStorage.getItem('woc_session'))) === null, 'مفيش تداخل مع جلستَي الهبّين التانيين');
    await page.waitForSelector('.eco-home-sec');
    ok(await page.locator('.eco-home-sec').count() === 2, 'قسمين في الرئيسية (المالية · المنتجات)');
    ok(await page.locator('.eco-home-sec.is-collapsed').count() === 2 && (await page.evaluate(() => sessionStorage.getItem('mgmt_home_fold'))) === null, '🔴 أول فتح بعد الدخول: الأقسام كلها **مطوية** (الافتراضي الجديد)');
    await page.click('[data-fold-all="open"]'); await page.waitForTimeout(900);
    ok(await page.locator('.eco-home-sec.is-collapsed').count() === 0, '«افتح الكل» بيفتح الأقسام'); 
    const hrefs = await page.$$eval('.eco-home-sec a[href$=".html"]', as => [...new Set(as.map(a => a.getAttribute('href')))]);
    ok(hrefs.includes('Treasury-Ledger.html') && hrefs.includes('Products-Cost-Check.html'), 'كارتا الأداتين بيفتحوا صفحتيهم', JSON.stringify(hrefs));
    ok(await page.locator('.eco-qrow').count() === 1, 'صف طابور واحد بس: دفتر الخزنة (الباقي كروت أدوات بلا عدّاد)');
    await page.waitForFunction(() => /\d/.test(document.getElementById('cntTreasury')?.textContent || ''));
    ok((await page.locator('#cntTreasury').innerText()) === '10,750.5', 'الرقم الكبير = المطلوب توريده (المعلّق فقط · بفواصل)');
    const chipsTxt = (await page.locator('#chipsTreasury').innerText()).replace(/\s+/g, ' ');
    ok(/6,500\.5\s*نقدي/.test(chipsTxt) && /3,000\s*انستاباي/.test(chipsTxt) && /1,000\s*محفظة/.test(chipsTxt) && /250\s*غير مصنّف/.test(chipsTxt), 'المربعات: نقدي · انستاباي · محفظة · غير مصنّف', chipsTxt);
    ok(calls.some(c => c.worker === 'treasury-ledger-worker' && c.action === 'get_day' && c.auth === `Bearer ${SECRET}`), 'الصف نادى get_day على Worker الخزنة بسر الهب');
    ok((await page.locator('#rowTreasury .eco-count-sfx').innerText()) === 'ج.م' && await page.locator('#rowTreasury .eco-count-sfx').isVisible(), 'ج.م بخط صغير جنب الرقم الكبير');
    ok(await page.locator('#rowTreasury [data-ctl="next"]').isDisabled() && await page.locator('#rowTreasury [data-ctl="today"]').isDisabled(), 'النهارده: «التالي» و«رجوع لليوم» معطّلين');
    await shot(page, '01-home');
    const nCalls = () => calls.filter(c => c.action === 'get_day').length, before = nCalls();
    await page.click('#rowTreasury [data-ctl="prev"]');
    await page.waitForFunction(() => document.getElementById('cntTreasury').textContent === '4,000');
    ok(page.url().endsWith('index.html') || !/Treasury-Ledger/.test(page.url()), 'ضغطة «السابق» ما فتحتش صفحة الخزنة');
    ok(nCalls() === before + 1, 'يوم سابق = نداء get_day واحد');
    ok(/إجمالي المسجّل/.test(await page.locator('#chipsTreasury').innerText()), 'يوم اتسجّل بالكامل = «إجمالي المسجّل»');
    ok(await page.locator('#rowTreasury [data-ctl="next"]').isEnabled() && (await page.locator('#rowTreasury .eco-ctl-day i').innerText()) === 'رجوع لليوم', 'يوم سابق: «التالي» شغّال والتاريخ بيقول «رجوع لليوم»');
    await shot(page, '01-home-prev-day');
    await page.click('#rowTreasury [data-ctl="today"]');
    await page.waitForFunction(() => document.getElementById('cntTreasury').textContent === '10,750.5');
    ok(await page.locator('#rowTreasury [data-ctl="next"]').isDisabled(), 'الرجوع لليوم: «التالي» اتعطّل تاني');
    await page.reload(); await page.waitForSelector('#cntTreasury');
    ok((await page.locator('#rowTreasury .eco-ctl-day i').innerText()) === 'اليوم', 'اليوم المختار مابيتحفظش — الفتح بيرجع على النهارده');
    ok(await page.evaluate(() => document.getElementById('verBtn').innerText.includes(TOOL_VERSION)), 'زرار النسخة مطابق لإصدار الهب');
    await shot(page, '01-home');
    await page.click('#aboutBtn').catch(() => page.click('button:has-text("عن الأداة")'));
    await page.waitForFunction(() => document.querySelectorAll('#aboutWorkers table tr').length >= 4);
    ok((await page.locator('#aboutWorkers').innerText()).includes('دفتر الخزنة'), '«عن الأداة» بيعرض الـ Workers التلاتة');
    ok(errors.length === 0, 'صفر أخطاء كونسول', errors.join(' | '));
    await ctx.close();
  }
  {
    // بلا جلسة → التحويل للدخول مع next
    const { page, ctx } = await newPage({ session: false });
    await page.goto(`${BASE}/Products-Cost-Check.html`);
    await page.waitForURL(/index\.html\?next=/);
    ok(decodeURIComponent(page.url().split('next=')[1]) === 'Products-Cost-Check.html', 'صفحة الأداة بلا جلسة بتحوّل للدخول بـ next');
    await ctx.close();
  }

  // ═════ ② فحص تكلفة المنتجات ═════
  section('② فحص تكلفة المنتجات');
  {
    calls.length = 0;
    const { page, errors, ctx } = await newPage();
    await page.goto(`${BASE}/Products-Cost-Check.html`);
    await page.waitForSelector('#pccMount tbody tr .pcc-cost-input', { timeout: 8000 });
    ok(await page.locator('#pccMount tbody tr').count() === 3, 'الجدول فيه ٣ صفوف');
    ok(calls.some(c => c.worker === 'products-cost-check-worker' && c.action === 'get_variants' && c.auth === `Bearer ${SECRET}`), 'get_variants بسر الهب على Worker الأداة');
    ok((await page.locator('#statScanned').innerText()).trim() === '3', 'عدّاد الممسوح');
    ok((await page.locator('#statEmptyCost').innerText()).trim() === '1' && (await page.locator('#statPriceLtCost').innerText()).trim() === '1', 'عدّادات التصنيف');
    ok((await page.locator('.app-header h1').innerText()).includes('فحص تكلفة المنتجات'), 'هيدر الشِل');
    ok(await page.locator('#refreshBtn').count() === 1 && await page.locator('#activeUserBtn').count() === 1, 'زرار التحديث وزرار الخروج');
    ok(await page.locator('#loginOverlay, #cfgSecret + #cfgSecret').count() === 0, 'مفيش شاشة دخول مكررة');
    // تعديل تكلفة وإرسال
    await page.fill('#pccMount tbody tr:first-child .pcc-cost-input', '120');
    ok(!(await page.locator('#pccBulkBtn').isDisabled()), 'زرار التحديث اتفتح بعد تعديل');
    ok(await page.evaluate(() => {
      pccTable.setFilter('costType', ['below']);
      const hidden = !document.getElementById('cost-11') && pccTable.rows().length === 1;
      pccTable.clear();
      return hidden && document.getElementById('cost-11').value === '120';
    }), 'التكلفة المكتوبة بتفضل بعد إخفاء الصف وإظهاره');
    ok(await page.evaluate(() => diagRows([{}, { ok: false }, { ok: true }]).map((x, i) => x.includes(['ℹ️', '❌', '✅'][i])).every(Boolean)), 'فحص النظام بيفرق بين المعلومة والفشل والنجاح');
    ok(await page.evaluate(() => {
      setUpdateLock(true);
      pccTable.setFilter('costType', ['below']);
      pccTable.clear();
      const locked = document.getElementById('cost-11').readOnly && document.getElementById('refreshBtn').disabled;
      setUpdateLock(false);
      return locked;
    }), 'قفل الحقول حتى لو الصف اترسم من جديد');
    await shot(page, '02-products');
    await page.click('#pccBulkBtn');
    await page.waitForSelector('#bulkSummaryOverlay.open', { timeout: 8000 });
    const upd = calls.find(c => c.action === 'bulk_update_cost');
    ok(!!upd && upd.body.employee === 'Ahmed_Ibraheem' && upd.body.updates.length === 1 && upd.body.updates[0].newCost === 120, 'bulk_update_cost اتبعت باسم الموظف', JSON.stringify(upd?.body));
    await page.click('#bulkSummaryOverlay .modal-close-x');
    await page.waitForFunction(() => !document.getElementById('refreshBtn').disabled);
    ok(await page.evaluate(() => !editedCost.size && !document.getElementById('cost-11').value && document.getElementById('pccBulkBtn').disabled), 'الناجح مابيتبعتش تاني');
    // سجل العمليات
    await page.click('#mainTabLog');
    await page.waitForSelector('#logTabContent', { state: 'visible' });
    await page.waitForSelector('#logMount .log-sku-link');
    ok(await page.locator('#logMount .res-success').count() === 1, 'نتيجة السجل من extra.result');
    ok(calls.some(c => c.action === 'get_logs' && c.params.limit === '100' && c.params.offset === '0'), 'السجل بيطلب أول صفحة');
    for (const [key, input, value] of [
      ['before', 'data-r="from"', '90'], ['after', 'data-r="to"', '130'],
      ['date', 'data-d="from"', '2026-12-26'], ['date', 'data-d="to"', '2026-12-26'],
    ]) {
      await page.click(`#logMount [data-flt="${key}"]`);
      await page.fill(`.et-pop [${input}]`, value);
      await page.keyboard.press('Tab');
      await page.keyboard.press('Escape');
    }
    const counted = page.waitForResponse(r => r.url().includes('get_logs_count') && r.url().includes('employees='));
    await page.evaluate(() => logTable.setFilter('employee', ['Ahmed_Ibraheem']));
    await counted;
    await page.waitForFunction(() => logTable.total() === 1 && !logTable.root.classList.contains('et-loading'));
    // ExcelJS من CDN محجوب في الفحص، بنختبر الطلب والتحذير بملف وهمي
    await page.evaluate(async () => {
      window.ExcelJS = { Workbook: class {
        xlsx = { writeBuffer: async () => new ArrayBuffer(0) };
        addWorksheet() { return { addRow() {}, eachRow() {} }; }
      } };
      await exportLogXLSX();
    });
    const expected = { beforeMin: '90', afterMax: '130', employees: 'Ahmed_Ibraheem',
      tsFrom: '2026-12-25T22:00:00.000Z', tsTo: '2026-12-26T21:59:59.999Z' };
    for (const action of ['get_logs', 'get_logs_count', 'get_logs_export']) {
      const params = calls.findLast(c => c.action === action)?.params;
      ok(Object.entries(expected).every(([k, v]) => params?.[k] === v), action + ' بنفس الفلاتر وحدود القاهرة', JSON.stringify(params));
    }
    ok(await page.isVisible('#logExportWarn'), 'تحذير ثابت للتصدير المقصوص');
    ok(errors.length === 0, 'صفر أخطاء كونسول', errors.join(' | '));
    await ctx.close();
  }

  // ═════ ③ دفتر الخزنة (تحميل أساسي — الفحص العميق بالـ Worker الحقيقي في docs/treasury-check.mjs) ═════
  section('③ دفتر الخزنة');
  {
    calls.length = 0;
    mockOverride['treasury-ledger-worker:get_day'] = () => ({ ok: true, sessions: [], tally: { sessions: 0 } });
    const { page, errors, ctx } = await newPage();
    await page.goto(`${BASE}/Treasury-Ledger.html`);
    await page.waitForFunction(() => document.getElementById('daySessions') && !document.getElementById('daySessions').innerText.includes('جارٍ تحميل'), null, { timeout: 8000 });
    ok(calls.some(c => c.worker === 'treasury-ledger-worker' && c.action === 'get_day' && c.auth === `Bearer ${SECRET}`), 'get_day بسر الهب على Worker الخزنة');
    ok(calls.some(c => c.worker === 'treasury-ledger-worker' && c.action === 'get_config'), 'get_config اتنادى (settleAdmins)');
    await shot(page, '03-treasury');
    ok((await page.locator('.app-header h1').innerText()).includes('دفتر الخزنة'), 'هيدر الشِل');
    ok(await page.locator('.main-tab-btn').count() === 5, 'خمس تابات');
    ok(await page.locator('#loginOverlay').count() === 0, 'مفيش شاشة دخول مكررة');
    // الخروج اليدوي: log_logout على Worker الهب + مسح الجلسة
    calls.length = 0;
    await page.click('#activeUserBtn');
    await page.waitForURL(/index\.html/);
    ok(calls.some(c => c.worker === 'management-center-worker' && c.action === 'log_logout'), 'الخروج بينادي log_logout على Worker الهب');
    ok(await page.evaluate(() => sessionStorage.getItem('mgmt_session')) === null, 'الجلسة اتمسحت');
    ok(errors.length === 0, 'صفر أخطاء كونسول', errors.join(' | '));
    await ctx.close();
  }

  // ═════ ④ الخروج التلقائي + حارس الدفعة ═════
  section('④ الخروج التلقائي لعدم النشاط (٦٠ دقيقة)');
  {
    const { page, ctx } = await newPage();
    await page.addInitScript(() => { if (!sessionStorage.getItem('__old')) { sessionStorage.setItem('__old', '1'); sessionStorage.setItem('mgmt_last_activity', String(Date.now() - 61 * 60 * 1000)); } });
    await page.goto(`${BASE}/Products-Cost-Check.html`);
    await page.waitForURL(/index\.html\?reason=idle/, { timeout: 8000 });
    ok(true, 'جلسة ساكنة أكتر من ٦٠ د ← خروج تلقائي مع reason=idle');
    ok(await page.evaluate(() => sessionStorage.getItem('mgmt_session')) === null, 'الجلسة اتمسحت');
    await ctx.close();
  }
  {
    // دفعة شغّالة (isUpdating) توقف الخروج اليدوي
    const { page, ctx } = await newPage();
    await page.goto(`${BASE}/Products-Cost-Check.html`);
    await page.waitForSelector('#pccMount tbody tr .pcc-cost-input');
    await page.evaluate(() => { isUpdating = true; });
    await page.click('#activeUserBtn');
    await page.waitForTimeout(300);
    ok(!/index\.html/.test(page.url()), 'الخروج اليدوي موقوف أثناء دفعة شغّالة (ECO_HUB.isBusy)');
    await ctx.close();
  }

  // ═════ ⑤ نظافة الصفحات المدموجة ═════
  section('⑤ نظافة الدمج (ما فضلش أي شيء من الأداة المستقلة)');
  for (const f of ['Products-Cost-Check.html', 'Treasury-Ledger.html', 'index.html']) {
    const t = fs.readFileSync(path.join(ROOT, f), 'utf8');
    ok(!/Item\(\s*['"](pcc_worker_secret|treasury_ledger_worker_secret|dco_|woc_)|LS_SECRET\s*=\s*['"]/.test(t), `${f}: مفيش قراءة/كتابة لمفاتيح تخزين أو أسرار هبّات تانية (المذكور في نص الـ changelog بس)`);
    ok(!/products-cost-check-worker\.ecommoda|treasury-ledger-worker\.ecommoda/.test(t), `${f}: مفيش رابط Worker مكتوب (كله من ECO_WORKERS)`);
    ok(!/<style[^>]*>[^<]*:root\s*\{[^}]*--accent/s.test(t), `${f}: مفيش كتلة توكنز في الصفحة`);
  }
  for (const f of ['Products-Cost-Check.html', 'Treasury-Ledger.html']) {
    const t = fs.readFileSync(path.join(ROOT, f), 'utf8');
    ok(!/id="loginOverlay"|id="settingsOverlay"|id="idleWarn"/.test(t), `${f}: مفيش شاشة دخول/إعدادات/تحذير خمول مكرر`);
    ok(/const ecoSession = requireSession\(\)/.test(t), `${f}: بوابة الجلسة أول سطر`);
    ok(/<title>[^<]*مركز الإدارة<\/title>/.test(t), `${f}: العنوان بيقول مركز الإدارة`);
  }

} finally {
  await browser.close();
  server.close();
}
console.log(`\n${fail ? '🔴' : '✅'} ${pass} عدّى · ${fail} فشل`);
process.exit(fail ? 1 : 0);
