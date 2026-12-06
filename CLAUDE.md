<div dir="rtl" style="text-align: right;">

# مركز الإدارة — Management Center (`Management-Center`)

![version](https://img.shields.io/badge/version-v1.0.0-blue)

**بيعمل إيه:** هب واحد لأدوات الإدارة. الموظف بيدخل **مرة واحدة** وبيشتغل على أدواته: **دفتر الخزنة** (`Treasury-Ledger.html`) و**فحص تكلفة المنتجات** (`Products-Cost-Check.html`).
**الإصدار:** `v1.0.0` — **واحد للهب كله** (`TOOL_VERSION` في `shared/hub-config.js`)
**التالت** جنب هبّي المخزن (`Warehouse-Operations-Center`) والشحن (`Delivery-COD-Operations-Center`) — **نفس البنية بالحرف**.

> 🔴 **الريبو فيه النُصّين: الواجهة + Worker الدخول** (`index.js` · `wrangler.toml`) — الشكل القياسي (قرار ٨ في `ecommoda-tool-migration-playbook`: أداة = Worker + HTML + ريبو).
> ⛔ **وWorker الدخول مالوش أي endpoint تشغيلي** — لا تكلفة ولا خزنة. أي أداة جديدة تاخد **Worker بتاعها في ريبوها**.
> ⚠️ **الأداتين Workers مستقلة في ريبوهاتها** (`Treasury-Ledger` · `Products-Cost-Check`) — **مفيش Promote ليهم من هنا**، وأي تعديل على منطقهم بيتعمل في ريبوهم.

## 📂 تعديل 06-12-2026 — الرئيسية تفتح «مطوية» افتراضيًا (طلب أحمد)

- أول فتح للرئيسية (بلا حالة محفوظة في `sessionStorage`) = **كل الأقسام مطوية**، والملخّص المطوي (بلاطات/أرقام) ظاهر. الحالة بعد كده بتتحفظ زي ما كانت (`ECO_FOLD_KEY`): `{}` = كله مفتوح · `{secId:true}` = المطوي بس · قيمة باظت/مفيش = مطوي.
- المصدر: `shared/home.js` §FOLD (`foldRead()` بترجّع `null` للافتراضي) — **متطابق بالبايت في الهبّات التلاتة**، وأي هب جديد بيورّثه. صفر تعديل Worker/D1/`min`.
- ⚠️ أي جملة تحت بتقول «كله مفتوح عند الفتح» بقت **تاريخية**. فحوصات الرئيسية بتزرع حالة «كله مفتوح» (حارس `__foldSeeded`) ما عدا بند §FOLD اللي بيختبر الافتراضي.
- تفاصيل تحديث المهارات: `docs/SKILLS-UPDATE-HOME-FOLD-DEFAULT.md` (في ريبو الشحن).

## الروابط والمفاتيح

```
الواجهة          : https://ecommoda-dev.github.io/Management-Center/
Worker الدخول    : https://management-center-worker.ecommoda-dev.workers.dev
tool في D1       : management_center           ← login · logout بس (متسجّل في ecommoda-constants §7)
مجموعة السر      : management_ops              ← 🔴 مستقلة عن delivery_cod_ops و warehouse_ops · ٣ Workers
localStorage     : management_ops_worker_secret
sessionStorage   : mgmt_session · mgmt_last_activity · mgmt_home_fold   (localStorage: mgmt_home_order)
```

> 🔴 **مفاتيح مستقلة عن الهبّين التانيين عن قصد** — التلاتة على نفس الـ origin (`ecommoda-dev.github.io`)، ومفتاح مشترك كان هيدخّل الموظف من غير ما يدخل (صف الدخول مايتكتبش). الثمن: دخول لكل هب.

## الصفحات والـ Workers

| الصفحة | الأداة | الـ Worker | الحد الأدنى | Tier |
|---|---|---|---|---|
| `index.html` | الدخول + الرئيسية | `management-center-worker` | `1.0.0` | — |
| `Treasury-Ledger.html` | دفتر الخزنة (٥ تابات) | `treasury-ledger-worker` | `1.4.3` | L (1400) |
| `Products-Cost-Check.html` | فحص تكلفة المنتجات (تابين) | `products-cost-check-worker` | `2.6.0` | M (1200) |

⚠️ الـ `min` مستقلة تمامًا عن بعض وعن `TOOL_VERSION`، ومايترفعش إلا لما الهب **يعتمد فعلاً** على حاجة جديدة في الـ Worker (Standards #29).
⚠️ تقسيم «المطلوب توريده» (نقدي/انستاباي/محفظة) في تأكيد التوريد محتاج Worker `1.11.0` (من غيره التقسيم ما بيظهرش بس والباقي شغّال).
⚠️ إغلاق الجلسة الناقصة يدويًا في الخزنة (`ack_incomplete`) محتاج Worker `1.7.0` — الباقي شغّال على `1.4.3`.

## البنية — وإيه المشترك

| الملف | نسخة | فيه |
|---|---|---|
| `shared/core.js` · `core.css` · `home.js` | **متطابقة بالبايت** مع هبّي الشحن والمخزن | الجلسة · `ecoApi` · التوقيت بـ`Intl` · الصوت · الإعدادات/التوست · الخروج التلقائي §IDLE · الهيدر · §TABLE · الرئيسية |
| `shared/hub-config.js` · `hub.css` · `home-config.js` | خاص بالهب | `ECO_WORKERS` · `TOOL_VERSION` · المفاتيح · `ECO_HUB` · أقسام الرئيسية |
| `index.js` | متطابق خارج `HUB_CONFIG` | Worker الدخول — `HUB_CONFIG` فيه اسم الـ Worker و`TOOL_NAME` ومجموعة السر |

- ⛔ **أي تعديل في `core.*` / `home.js` / Worker الدخول بيتعمل في كل الريبوهات في نفس التمريرة.** `bash docs/core-twin-check.sh` و`bash docs/auth-worker-twin-check.sh` بيقارنوا (اللي موجود جنب الريبو ده) ويقولوا الفرق **ومابينسخوش** — أحمد هو اللي بيقرر أنهي نسخة الصح.
- ترتيب التحميل في كل صفحة: `hub-config.js` ← `core.js` ← (`home.js` ← `home-config.js` في الرئيسية بس).
- 🔴 **كتلة التوكنز في `core.css` بس.** صفحات الأدوات فيها ستايل الأداة بس (فحص `docs/css-check.cjs`).
- 🔴 **`WORKER_VERSION` في Worker الدخول `1.0.1`** (نفس نسخة هب الشحن — الكود واحد خارج `HUB_CONFIG` فنسخة واحدة؛ أي تعديل كود = ترفيعه في كل الريبوهات).
- ⚠️ **تعليقات `index.js`** (رأس الملف) لسه بتقول «ريبوهين» — اتساب متطابق مع هب الشحن عشان فحص التوأم يعدّي. لما يتحدّث في كل الريبوهات، يتضاف الهب ده في التعليق.
- ⚠️ `core.js` فيه دوال «رفع بوسطة» (`bostaCacheSet`…) مالهاش أي استخدام هنا — موجودة عشان الملف يفضل متطابق. وعشان كده `ECO_CACHE_BOSTA_UPLOAD` معرّف في `hub-config.js` باسم وهمي.

## الأدوات المدموجة — القرارات

الأداتين **اتنقلوا بصفحتيهم** من ريبوهاتهم المستقلة (نفس نمط `Partial-Delivery` في هب الشحن):

- اللي اتشال من كل صفحة (والـ core بيعمله): شاشة الدخول وكيباد الـ PIN · مودال الإعدادات وفحص النظام · الهيدر · التوست والصوت · الخروج التلقائي واليدوي · نداء `log_logout` · حارس نسخة الـ Worker · `esc` وتوقيت القاهرة وتنسيق التاريخ · كتلة التوكنز والـ chrome CSS.
- **اللي ما اتلمسش:** منطق الأداتين كله (الفلاتر · الجداول · التأكيد · التسوية · الكتابة · التصدير) وعقد الـ Workers.
- ✅ **ملف الصفحة هنا هو النسخة الوحيدة (قرار أحمد 29-11-2026):** ريبو `Treasury-Ledger` وريبو `Products-Cost-Check` بقوا **Worker وبس** — `index.html` والاختبارات الخاصة بيه اتشالوا بلا تحويل (الروابط القديمة 404). أي تعديل على واجهة الأداتين بيتعمل **هنا**، وعلى الـ Worker في ريبوه (ومفيش Promote من هنا). فحص الواجهة على الـ Worker الحقيقي = `docs/treasury-check.mjs` (بيحتاج ريبو `Treasury-Ledger` جنبه).
- **اختلافات سلوك صغيرة اتقبلت في الدمج:** تنسيق الوقت بقى «صباحاً/مساءً» من الـ core (كان «ص/م» في الخزنة) · رابط الأوردر بيفتح `admin.shopify.com/store/<handle>/orders/<id>` من الـ core (كان `<shop>.myshopify.com/admin` في الخزنة) — نص الرابط «#رقم» زي ما هو (`tlOrderLink`).
- ⚠️ `Treasury-Ledger.html`: `formatDateForExport` بتاعة الخزنة (تاريخ + وقت) اتسمّت `tlExportDateTime` عشان ماتصطدمش بدالة الـ core (تاريخ بس).
- حارس الدفعة: الأداتين بيعرّفوا `let isUpdating` والـ `ECO_HUB.isBusy` بيقراه بالاسم — الخروج التلقائي واليدوي موقوفين أثناء كتابة.

## ✅ خطوات النشر اليدوية — اتعملت (تأكيد أحمد 29-11-2026)

Worker `management-center-worker` + `Build watch paths` · تدوير `WORKER_SECRET` لمجموعة `management_ops` على الـ Workers التلاتة + Promote · تسجيل `management_center` والمجموعة في `ecommoda-constants` · GitHub Pages على `main`.
⚠️ المفاتيح القديمة (`pcc_worker_secret` · `treasury_ledger_worker_secret`) بقت مهجورة — مفيش واجهة تقراها. الأجهزة اللي هتفتح المركز: لصق السر الجديد في ⚙️ الإعدادات **مرة واحدة**، والتدوير بيقفل الواجهات المستقلة القديمة لحد ما يتلزق لها السر الجديد.
⚠️ **ما اتجرّبش على Workers/شوبيفاي/D1 حقيقيين** — أول دخول حقيقي هو الاختبار الفعلي (🩺 فحص النظام من الإعدادات بيقول أنهي Worker رافض).

## الفحوصات

| الأمر | بيفحص | البنود |
|---|---|---|
| `node docs/worker-check.mjs` | Worker الدخول على SQLite (السر · الدخول/الخروج تحت `management_center` · تجاهل `appId` من العميل · PIN · CORS · diag) | 23 |
| `node docs/hub-check.mjs` | متصفح فعلي + Workers وهمية: الدخول بالـ PIN · الرئيسية · كل أداة · الخروج التلقائي · حارس الدفعة · نظافة الدمج | 52 |
| `node docs/treasury-check.mjs` | `Treasury-Ledger.html` على **الـ Worker الحقيقي** (من ريبو `Treasury-Ledger`) فوق SQLite: التأكيد · الفرق · الطي · الترتيب · التصحيح · التسوية التاريخية · السجل | ~50 |
| `node docs/css-check.cjs …` · `node docs/js-undef-hub.mjs` · `node check-log-values.mjs` | CSS بـ parser · أسماء متنادية ومش معرّفة · قيم اللوج | — |

⚠️ **ما اتجرّبش على Workers/شوبيفاي/D1 حقيقيين.** الفحوصات على Workers وهمية (ماعدا الخزنة: Worker حقيقي فوق SQLite، بلا شوبيفاي — المرآة بتطلع warning). أول فتح حقيقي بعد النشر هو الاختبار الفعلي، وابدأ بدفعة تكلفة صغيرة.
⚠️ فحص `Products-Cost-Check.html` على Worker وهمي (الـ Worker الحقيقي بيحتاج شوبيفاي) — مفيش اختبار منطق للصفحة ده أصلاً في ريبو الأداة.

## D1

```
tool : management_center
type : login · logout      ← بس. الهب مابيكتبش أي فعل تشغيلي
```

صفوف الشغل نفسها لسه بتتكتب من Workers الأدوات (`treasury_ledger` · `products_cost_check`) بنفس القيم. ⚠️ عدّادات `login` بتاعة الأداتين بتقف عند رقمها — الدخول بقى بيتسجّل باسم الهب.

## مسائل مفتوحة

- 🆕 **الرئيسية: «دفتر الخزنة» بقى شريط طابور** (02-12-2026، قرار أحمد) — الرقم الكبير = **المطلوب توريده اليوم بالجنيه** (الجلسات المعلّقة `pending`/`diff` من `get_day` بتاريخ القاهرة) والمربعات = نقدي/انستاباي/محفظة (+ غير مصنّف) بنفس قاعدة `pmSplit` في صفحة الخزنة. كاش `mgmt_queue_treasury` (خام، بيتمسح مع الخروج، وبيتقري بس لو نفس اليوم). ⚠️ `shared/home.js` اتعدّل **في الهبّات التلاتة** (`totalText` · `nText` — أرقام منسّقة بفواصل). `Treasury-Ledger` Worker `1.4.3` كفاية (`get_day` موجودة). ما اتجرّبش على Worker حقيقي.
- 🟡 **مفيش عدّادات على كروت الأدوات التانية** — «فحص تكلفة المنتجات» كارت بلا عدّاد. لو اتطلب عدّاد (مثلاً جلسات خزنة معلّقة أو منتجات بتكلفة فاضية)، يتضاف `queues` في `home-config.js` + endpoint `queue_summary` رخيص في Worker الأداة، وكاشه في `ECO_HUB.clearKeys`.
- 🟡 الجدولين في الأداتين على معيار قديم (فلاتر فوق الجدول مش في رأس العمود · بلا سحب عرض الأعمدة) — مؤجل في ريبوهم أصلاً (`Products-Cost-Check/CLAUDE.md`).
- 🟡 `core.js` فيه مكوّن §TABLE بس مش مفعّل (`ecoTablesAuto()` مش مستدعى) — جداول الأداتين فيها مكوّنها الخاص، وتفعيله = حقن مرتين.

## بصمة المهارات

| المهارة | الإصدار وقت آخر تعديل |
|---|---|
| ecommoda-html-builder | v9.1.1 |
| ecommoda-worker-builder | v4.2.0 |
| ecommoda-constants | v6.0.1 |

> ⚠️ البصمة ادعاء عن **الإطار** (الهيدر · الدخول · الرئيسية) اللي اتبنى من هبّي الشحن والمخزن، ومنطق الأداتين بصمته بصمة ريبوهاتهم (`Treasury-Ledger`: html v8.7.0 · worker v3.10.0 · `Products-Cost-Check`: html v9.1.1 · worker v4.2.0). المهارات نفسها ما اتفتحتش في جلسة البناء دي.

آخر تحديث: 29-11-2026 — v1.0.0 (إنشاء الهب)

</div>
