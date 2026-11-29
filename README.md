<div dir="rtl" style="text-align: right;">

# مركز الإدارة — Management Center

![version](https://img.shields.io/badge/version-v1.0.0-blue)

**هب واحد لأدوات الإدارة** — التالت جنب هبّي المخزن والشحن. الموظف بيدخل مرة واحدة (PIN) وبيشتغل على أدوات المركز من نفس المكان.

🔗 **الواجهة:** https://ecommoda-dev.github.io/Management-Center/

## الصفحات

| الصفحة | بتعمل إيه | الـ Worker |
|---|---|---|
| `index.html` | الدخول + الشاشة الرئيسية | **`management-center-worker`** (في الريبو ده — دخول/خروج بس) |
| `Treasury-Ledger.html` 🏦 | **دفتر الخزنة** — تأكيد توريد التحصيل · لم يتم التسجيل · سجل الأوردر · التنبيهات · سجل العمليات · **بيكتب** (دفتر append-only + ميتافيلدز شوبيفاي) | `treasury-ledger-worker` (في ريبو `Treasury-Ledger`) |
| `Products-Cost-Check.html` 🏷️ | **فحص تكلفة المنتجات** — مراجعة التكلفة مقابل السعر وتصحيحها فردي أو دفعات · سجل العمليات · **بيكتب** على شوبيفاي | `products-cost-check-worker` (في ريبو `Products-Cost-Check`) |

## الملفات

```
index.js · wrangler.toml · log-values.json   Worker الدخول (دخول/خروج بس · binding DB)
index.html                                    الدخول + الرئيسية
Treasury-Ledger.html · Products-Cost-Check.html   الأدوات (صفحات جوّه الهب)
shared/core.js · core.css · home.js           النواة المشتركة — متطابقة بالبايت مع هبّي الشحن والمخزن
shared/hub-config.js · hub.css · home-config.js   خاص بالهب (الـ Workers · المفاتيح · الأقسام)
docs/                                         الفحوصات (تحت)
```

## الفحوصات

```bash
npm i playwright postcss --no-save
npm test                 # worker-check + hub-check + treasury-check
npm run check:css        # فحص CSS بـ parser
npm run check:js         # اسم متنادي ومش معرّف
npm run check:twins      # تطابق النواة وWorker الدخول مع هبّي الشحن/المخزن (لو جنب الريبو ده)
```

`docs/treasury-check.mjs` بيحتاج ريبو `Treasury-Ledger` جنب الريبو ده (بيشغّل الـ Worker الحقيقي فوق SQLite) — من غيره بيتخطّى.

التفاصيل والقرارات في [`CLAUDE.md`](CLAUDE.md).

</div>
