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
  const open = (data.sessions || []).filter(s => s.status === 'pending' || s.status === 'diff');
  const tot = { cash: 0, instapay: 0, wallet: 0 }; let un = 0, all = 0;
  for (const s of open) {
    all += s.expectedPiastres || 0;
    if (s.methods) for (const k in tot) tot[k] += s.methods[k] || 0; else un += s.expectedPiastres || 0;
  }
  const chip = (cls, label, pi) => ({ grp: true, cls, label, n: pi, nText: treasuryFmt(pi) });
  const chips = [chip('qc-pm-cash', 'نقدي', tot.cash), chip('qc-pm-instapay', 'انستاباي', tot.instapay), chip('qc-pm-wallet', 'محفظة', tot.wallet)];
  if (un) chips.push(chip('qc-pm-un', 'غير مصنّف', un));
  return { total: all, totalText: treasuryFmt(all), chips };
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
      href: 'Treasury-Ledger.html', idCls: 'id-treasury', unit: 'جنيه',
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10l9-6 9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8"/><path d="M3 20h18"/></svg>`,
      name: 'دفتر الخزنة', code: 'توريد اليوم',
      err: 'تعذّر جلب توريد اليوم',
      ...ecoRawQueue({
        cacheKey: ECO_CACHE_TREASURY,
        // 🔴 اليوم بتوقيت القاهرة (`cairoDayStr`) — نفس اليوم اللي صفحة الخزنة بتفتح عليه. قراءة بحتة.
        fetchRaw: () => ecoApi(ECO_WORKERS.treasury).apiGet('get_day', { date: cairoDayStr(new Date()) }),
        // الكاش خام وبيتقري بس لو لسه نفس اليوم — كاش ١١:٥٧م ما يتعرضش «النهارده» بعد نص الليل.
        valid: data => data && data.date === cairoDayStr(new Date()),
        derive: deriveTreasury,
      }),
    },
  },
};
