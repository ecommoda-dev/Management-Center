// ══════════════════════════════════════════════════════════════
// shared/hub-config.js — إعداد هب «مركز الإدارة» (Management-Center)
// ══════════════════════════════════════════════════════════════
//
// 🔴 **ده الملف الوحيد (مع `hub.css` و`home-config.js`) اللي بيفرّق الهب ده عن هبّي الشحن والمخزن.**
//    الـ `core.js` · `core.css` · `home.js` نسخ متطابقة بالبايت مع الهبّين التانيين
//    (`bash docs/core-twin-check.sh`) — وكل اللي يخص هب واحد بس (الـ Workers · مفاتيح التخزين ·
//    العنوان والأيقونة · نصوص الإعدادات) هنا.
// ⛔ **قيم مفاتيح التخزين (`mgmt_*` · `*_worker_secret`) ممنوع تتغيّر بعد أول استخدام** — التلات هبّات
//    على نفس الـ origin (`ecommoda-dev.github.io`)، والمفتاح المختلف هو اللي بيفصل الجلسات والأسرار.
// ترتيب التحميل: `hub-config.js` ← `core.js` ← `home.js` ← `home-config.js` (الرئيسية بس).
//
// 🔴 **القايمة السودا — الدوال دي ممنوع تدخل الملفات المشتركة** (منطقها بيفرق من صفحة للتانية):
//      switchMainTab · finishLogin · runDiag · renderTable · applySort · sortConfig · msState · msToggle
//      · anyFilterActive · clearAllFilters
//
// skills: html-builder v10.7.0 · worker-builder v4.2.0 · constants v6.0.1
// ══════════════════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════
// §CONFIG — الـ Workers في مكان واحد
// ══════════════════════════════════════════════════════════════
// ⚠️ الروابط **مش أسرار** (Standards #28) — الحماية في السر + CORS allowlist.
// كل Worker ومعاه **أقل نسخة** الهب بيشتغل معاها (Standards #29)، ومالهاش علاقة بـ`TOOL_VERSION`.
// ⚠️ `min` مايترفعش إلا لما الهب **يعتمد فعلاً** على حاجة جديدة في الـ Worker ده.
const ECO_WORKERS = {
  // 🔴 **Worker الدخول — بتاع الهب نفسه، وعايش في نفس الريبو** (`index.js`). الهب واجهة + Worker دخول =
  //    الشكل القياسي (قرار ٨ في `ecommoda-tool-migration-playbook`). بيخدم: `get_employees` · `check_employee` ·
  //    `register_pin` · `verify_employee` · `log_logout`. ⛔ ومالوش أي endpoint تشغيلي.
  auth: { url: 'https://management-center-worker.ecommoda-dev.workers.dev', min: '1.0.0', label: 'الدخول' },

  // 🔴 **فحص تكلفة المنتجات — أول أداة في الهب.** الـ Worker (`products-cost-check-worker`) في ريبو
  //    `Products-Cost-Check`. `2.6.0` = `get_config`/`diag` + حالات النتيجة الأربع + فلاتر السجل server-side
  //    + `cap/total/truncated` في التصدير (نفس `MIN_WORKER_VERSION` اللي كانت في الواجهة المستقلة).
  //    ⚠️ **أداة كتابة** — `bulk_update_cost` بتعدّل تكلفة حقيقية على شوبيفاي.
  //    🔴 **والسر سر الهب** (`management_ops`) — الـ Worker لازم يتضم للمجموعة (`WORKER_SECRET` يتدوّر لقيمة
  //       المجموعة من داشبورد كلاودفلير + **Promote**). قبلها كل نداء `401`.
  productsCost: { url: 'https://products-cost-check-worker.ecommoda-dev.workers.dev', min: '2.6.0', label: 'فحص تكلفة المنتجات' },

  // 🔴 **دفتر الخزنة — تاني أداة في الهب.** الـ Worker (`treasury-ledger-worker`) في ريبو `Treasury-Ledger`.
  //    `1.4.3` = نفس `MIN_WORKER_VERSION` اللي كانت في الواجهة المستقلة (`settlement.shipments` + تسوية الأوردر).
  //    ⚠️ إغلاق الجلسة الناقصة يدويًا (`ack_incomplete`) محتاج `1.7.0` — من غيره الزرار بيرجع خطأ «action» بس والباقي شغّال.
  //    ⚠️ **أداة كتابة** — `confirm_session` بتكتب في دفتر الخزنة (append-only) وعلى ميتافيلدز شوبيفاي.
  //    🔴 **والسر سر الهب** — نفس شرط `productsCost` فوق.
  treasury: { url: 'https://treasury-ledger-worker.ecommoda-dev.workers.dev', min: '1.4.3', label: 'دفتر الخزنة' },
};

const TOOL_VERSION = 'v1.2.1';                      // الهب كله — مصدر واحد (#24)

// 🔴 **مفتاح سر مجموعة `management_ops` — مجموعة مستقلة عن محطتَي الشحن والمخزن.**
//    ✅ المكسب: تسريب من جهاز (لقطة شاشة · جهاز مسروق) بيمسّ محطة واحدة بس.
//    ⚠️ وشرطه: الهبّات على **نفس الـ origin** و`localStorage` مشترك بين المسارات — فالعزل حقيقي **بس لو أجهزة
//       الإدارة غير أجهزة المحطتين التانيتين**. الجهاز اللي بيفتح أكتر من هب بيبقى شايل أكتر من سر.
//    ⛔ والانضمام لازم يتسجّل في `ecommoda-constants` → `references/secret-groups.md` (قاعدة ٢): المجموعة
//       **٣ Workers** (الدخول · فحص التكلفة · دفتر الخزنة) + الهب كمستهلك رابع. عضو غير مسجّل = إجراء التدوير
//       بيتكسر **بصمت**.
const LS_SECRET    = 'management_ops_worker_secret';

// 🔴 قيمة `tool` في D1 — **للدخول والخروج بس**، ومتحدّدة في كود Worker الدخول (مش بتتبعت من هنا — الواجهة
//    مابتبعتش `appId`). الثابت ده للتوثيق والفحص. ⚠️ **لازم تتسجّل في `ecommoda-constants` §7 قبل أول
//    `writeLog`** (Rule 7) — والقاعدة دي اتخرقت ست مرات في الستاك.
const ECO_APP_ID   = 'management_center';
const SHOP_HANDLE  = '6c7e1a-53';

// ══════════════════════════════════════════════════════════════
// §SESSION — الهوية في sessionStorage (استثناء موثّق من بند ٥)
// ══════════════════════════════════════════════════════════════
// 🔴 **المفتاح `mgmt_session` — مستقل عن `dco_session` (الشحن) و`woc_session` (المخزن).** الهبّات على نفس الـ
//    origin، فمفتاح مشترك كان هيدخّل الموظف هنا من غير ما يدخل (وصف الدخول في D1 مايتكتبش).
//    ⚠️ الثمن: الموظف بيدخل مرة لكل هب. مقبول ومقصود — الدخول هو الأثر الوحيد اللي بيقول مين كان فين.
// ⚠️ كل قراءة/كتابة جوّه try/catch — المتصفح في وضع خاص بيرمي على مجرد الوصول.
const ECO_SESSION_KEY    = 'mgmt_session';
const ECO_IDLE_KEY       = 'mgmt_last_activity';   // §IDLE — آخر نشاط (sessionStorage، لكل تاب لوحده)
const ECO_FOLD_KEY       = 'mgmt_home_fold';       // §FOLD — الأقسام المطوية في الرئيسية (sessionStorage)
const ECO_ORDER_KEY      = 'mgmt_home_order';      // §ORDER — ترتيب الأقسام والأدوات (localStorage · تفضيل شاشة — مفيش «رجّع الترتيب الأصلي»)
const ECO_CACHE_TREASURY = 'mgmt_queue_treasury';   // كاش رد `get_day` الخام لصف «دفتر الخزنة» في الرئيسية (بيتمسح مع الخروج)
const ECO_CACHE_DONE     = 'mgmt_done_';           // بادئة كاش «اتنفّذ النهاردة» (home.js) — مالهاش مستهلك لسه (مفيش طوابير)
// الكاش المشتق في `core.js` لـ«رفع بوسطة» — مالوش أي استخدام في هب الإدارة، والاسم موجود عشان `core.js` يفضل متطابق.
const ECO_CACHE_BOSTA_UPLOAD = 'mgmt_unused_bosta';

// 🔴 إعداد الـ core لهب الإدارة — الحقول دي هي كل اللي الـ core بيقراه عن الهب.
const ECO_HUB = {
  name: 'مركز الإدارة',          // بيتكتب في عنوان التاب
  icon: '🧭',                    // الأيقونة الافتراضية للهيدر
  // مفاتيح sessionStorage اللي بتتمسح مع الخروج (الجلسة وآخر نشاط بيتمسحوا في الـ core).
  clearKeys: [ECO_CACHE_TREASURY],   // بيانات توريد (فلوس) — بتتمسح مع الخروج
  // علم الدفعة الشغّالة في كل أداة — اسمه معروف فبنقراه بالاسم (`let` على مستوى السكربت بيتشاف من هنا).
  // بيوقف الخروج التلقائي (Standards #52) واليدوي أثناء كتابة حقيقية.
  isBusy() {
    if (typeof isUpdating !== 'undefined' && isUpdating) return true;                 // Products-Cost-Check (bulk_update_cost)
    if (typeof window !== 'undefined' && typeof window.shellIsBusy === 'function' && window.shellIsBusy()) return true;   // Treasury-Ledger (confirm/settle/reverse)
    return false;
  },
  secretNote:  "",   // فاضي عن قصد — `.settings-static:empty` مخفي في hub.css (طلب أحمد)
  workersNote: "management-center-worker (الدخول) · products-cost-check-worker · treasury-ledger-worker",
};
