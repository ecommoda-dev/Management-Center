// ══════════════════════════════════════════════════════════════
// shared/home-config.js — إعداد الشاشة الرئيسية لهب الإدارة
// ══════════════════════════════════════════════════════════════
//
// 🔴 **ده الملف اللي بيفرّق رئيسية الإدارة عن رئيسيّتي الشحن والمخزن** — البناء والجلب والكاش وعمر الرقم والطي
//    والترتيب كلهم في `shared/home.js` (متطابق بالبايت مع الهبّين). هنا بس: الأقسام والأدوات.
// 🔴 **طابور واحد بس: «دفتر الخزنة»** (شريط بأرقام توريد اليوم — مبالغ مش أوردرات)، والباقي أدوات **بلا عدّاد عن قصد**
//    (عدّاد حيّ = جلب تقيل عند كل دخول، وماياخدهوش إلا اللي عنده طابور حقيقي وجلبه رخيص). والكروت بتفتح صفحة في نفس التاب.
//    ⚠️ طابور جديد: يتضاف في `queues` وقسم بـ`queues: [...]` — الشكل في `ECO_HOME` بتاع هب الشحن
//    (`ecoRawQueue` · `derive` · `fromCache`)، وكاشه يتضاف في `ECO_HUB.clearKeys`.
// ⚠️ **الأداتين بيكتبوا** — `bulk_update_cost` بتعدّل تكلفة على شوبيفاي، و`confirm_session` بتكتب في دفتر الخزنة.

// 🔴 «دفتر الخزنة» — شريط **توريد اليوم** (قرار أحمد 02-12-2026): الرقم الكبير = **المطلوب توريده** (الجلسات المعلّقة
//    `pending`/`diff` من `get_day`)، والمربعات = تقسيمه نقدي/انستاباي/محفظة (+ غير مصنّف لو فيه). ⚠️ الوحدة **جنيه** مش أوردر.
//    🔴 نفس قاعدة `pmSplit` في `Treasury-Ledger.html` بالحرف: جلسة بلا تقسيم (بوسطة · قديمة · ناقصة) = «غير مصنّف» بقيمتها
//    الكاملة (`expectedPiastres`) — مجموع المربعات == الرقم الكبير دايمًا. ⛔ مفيش أي حساب توريد جديد هنا: الأرقام كلها
//    من رد الـ Worker (قروش) والعرض بس.
const treasuryFmt = pi => (pi / 100).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
function deriveTreasury(data) {
  const sess = data.sessions || [];
  const open = sess.filter(s => s.status === 'pending' || s.status === 'diff');
  // 🔴 لو مفيش معلّق (يوم اتسجّل بالكامل) بنعرض **إجمالي المسجّل** وعليه علامة — زي صفحة الخزنة («المطلوب توريده» ← «إجمالي المسجّل»).
  const done = open.length ? [] : sess.filter(s => s.status === 'confirmed');
  const base = open.length ? open : done;
  const tot = { cash: 0, instapay: 0, wallet: 0 }; let un = 0, all = 0;
  for (const s of base) {
    all += s.expectedPiastres || 0;
    if (s.methods) for (const k in tot) tot[k] += s.methods[k] || 0; else un += s.expectedPiastres || 0;
  }
  const chip = (cls, label, pi) => ({ grp: true, cls, label, n: pi, nText: treasuryFmt(pi) });
  const chips = [chip('qc-pm-cash', 'نقدي', tot.cash), chip('qc-pm-instapay', 'انستاباي', tot.instapay), chip('qc-pm-wallet', 'محفظة', tot.wallet)];
  if (un) chips.push(chip('qc-pm-un', 'غير مصنّف', un));
  if (done.length) chips.push({ cls: 'qc-pm-done', label: '✓ إجمالي المسجّل · جلسات', n: done.length });
  return { total: all, totalText: treasuryFmt(all), chips };
}

// 🗓️ اختيار اليوم (سابق/تالي) — نفس حدود صفحة الخزنة: من 01-10-2026 (D19) لحد النهارده بتوقيت القاهرة (`cairoDayStr`).
//    ⚠️ اليوم المختار **مايتحفظش**: كل فتح للرئيسية بيرجع على النهارده (`ecoHomeMount` بيعيد قراءة `treasuryToday()`).
const TREASURY_MIN_DAY = '2026-10-01';
let treasuryDay = null;
const treasuryToday = () => cairoDayStr(new Date());
const treasuryCur = () => treasuryDay || treasuryToday();
const treasuryDmy = d => { const [y, m, dd] = d.split('-'); return `${dd}-${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+m - 1]}-${y}`; };
const TR_CHEV = {
  prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
};
function treasuryCtl() {
  const d = treasuryCur(), today = treasuryToday(), isToday = d >= today;
  const btn = (act, label, dis) => `<button type="button" class="eco-ctl-btn" data-ctl="${act}" data-ctl-key="treasury" aria-label="${label}" title="${label}"${dis ? ' disabled' : ''}>${TR_CHEV[act]}</button>`;
  return `${btn('prev', 'اليوم السابق', d <= TREASURY_MIN_DAY)}
    <button type="button" class="eco-ctl-day${isToday ? ' is-today' : ''}" data-ctl="today" data-ctl-key="treasury" title="${isToday ? 'اليوم' : 'رجوع لليوم'}"${isToday ? ' disabled' : ''}><span>${treasuryDmy(d)}</span><i>${isToday ? 'اليوم' : 'رجوع لليوم'}</i></button>
    ${btn('next', 'اليوم التالي', isToday)}`;
}
function treasuryGo(act) {
  const d = treasuryCur(), today = treasuryToday();
  const n = act === 'prev' ? ecoAddDays(d, -1) : act === 'next' ? ecoAddDays(d, 1) : today;
  if (n < TREASURY_MIN_DAY || n > today || n === d) return;
  treasuryDay = n;
  loadQueue('treasury', false);
}

const ECO_HOME = {
  staggerMs: 0,
  sections: [
    { id: 'Finance', cls: 'sec-tools',
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10l9-6 9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8"/><path d="M3 20h18"/></svg>`,
      title: 'المالية', sub: 'الخزنة والتوريد', queues: ['treasury'] },
    { id: 'Products', cls: 'sec-tools',
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/></svg>`,
      title: 'المنتجات', sub: 'التكلفة والتسعير',
      tools: [
        { href: 'Products-Cost-Check.html', ico: 'ico-amber',
          svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>`,
          name: 'فحص تكلفة المنتجات' },
      ] },
  ],
  queues: {
    treasury: {
      href: 'Treasury-Ledger.html', idCls: 'id-treasury', unit: 'جنيه', suffix: 'ج.م',
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10l9-6 9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8"/><path d="M3 20h18"/></svg>`,
      name: 'دفتر الخزنة', code: 'توريد اليوم',
      err: 'تعذّر جلب توريد اليوم',
      ctl: treasuryCtl, onCtl: treasuryGo,
      // 🔴 الكاش للنهارده بس: الأيام التانية بتتجاب دايمًا ومابتتكتبش في الكاش (وإلا رجوع الفتح كان هيعرض يوم قديم).
      async fetch() {
        const day = treasuryCur();
        const raw = await ecoApi(ECO_WORKERS.treasury).apiGet('get_day', { date: day });
        if (day === treasuryToday()) cacheSet(ECO_CACHE_TREASURY, raw);
        return deriveTreasury(raw);
      },
      fromCache() {
        if (treasuryCur() !== treasuryToday()) return null;
        const c = cacheGet(ECO_CACHE_TREASURY);
        if (!cacheFresh(c) || !c.data || c.data.date !== treasuryToday()) return null;
        try { return { at: new Date(c.at), r: deriveTreasury(c.data) }; } catch { return null; }
      },
    },
  },
};
