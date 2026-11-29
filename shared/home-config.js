// ══════════════════════════════════════════════════════════════
// shared/home-config.js — إعداد الشاشة الرئيسية لهب الإدارة
// ══════════════════════════════════════════════════════════════
//
// 🔴 **ده الملف اللي بيفرّق رئيسية الإدارة عن رئيسيّتي الشحن والمخزن** — البناء والجلب والكاش وعمر الرقم والطي
//    والترتيب كلهم في `shared/home.js` (متطابق بالبايت مع الهبّين). هنا بس: الأقسام والأدوات.
// 🔴 **مفيش طوابير في الهب ده (لسه)** — كل أقسامه أدوات فعل، والأدوات **بلا عدّاد عن قصد** (عدّاد حيّ = جلب تقيل
//    عند كل دخول، وماياخدهوش إلا اللي عنده طابور حقيقي وجلبه رخيص). والكروت بتفتح صفحة في نفس التاب.
//    ⚠️ لو اتضاف طابور يوم: يتضاف في `queues` وقسم بـ`queues: [...]` — الشكل في `ECO_HOME` بتاع هب الشحن
//    (`ecoRawQueue` · `derive` · `fromCache`)، وكاشه يتضاف في `ECO_HUB.clearKeys`.
// ⚠️ **الأداتين بيكتبوا** — `bulk_update_cost` بتعدّل تكلفة على شوبيفاي، و`confirm_session` بتكتب في دفتر الخزنة.

const ECO_HOME = {
  staggerMs: 0,
  sections: [
    { id: 'Finance', cls: 'sec-tools',
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10l9-6 9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8"/><path d="M3 20h18"/></svg>`,
      title: 'المالية', sub: 'الخزنة والتوريد',
      tools: [
        { href: 'Treasury-Ledger.html', ico: 'ico-green',
          svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10l9-6 9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8"/><path d="M3 20h18"/></svg>`,
          name: 'دفتر الخزنة' },
      ] },
    { id: 'Products', cls: 'sec-tools',
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/></svg>`,
      title: 'المنتجات', sub: 'التكلفة والتسعير',
      tools: [
        { href: 'Products-Cost-Check.html', ico: 'ico-amber',
          svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>`,
          name: 'فحص تكلفة المنتجات' },
      ] },
  ],
  queues: {},
};
