<div dir="rtl" style="text-align: right;">

# طلب تحديث ecommoda-html-builder من v10.6.0

## F05 — اختبار النطاق في server

في `assets/eco-table/suite.mjs` جوّه `checkTables`، افتح سجل التكلفة على Worker وهمي فيه صفوف وشغّل `checkTables(page, { ids: ['pccLog'] })`. عند `before` و`after` مفيش اختيار من الفروع الأربعة، فالفحص بيوصل لتأكيد الـ chip من غير تفعيل الفلتر.

الدليل في `assets/eco-table/table.js` سطور 409–411 و550. الحقلين عليهم `data-r`، والقائمة غايبة في server. حدث الإدخال بيستنى 400ms قبل التحميل، و`settle` بيفحص التحميل بعد 350ms بس.

في `suite.mjs` بدّل `await sleep(350);` بـ `await sleep(450);` جوّه `settle`، وسيب انتظار انتهاء `et-loading` بعده. ضيف الفرع ده بعد سطر `else if (await sl.count())` وقبل `await settle();` جوّه حلقة الفلاتر.

```js
      else if (mode === 'server' && await pop.locator('[data-r="from"]').count()) {
        await pop.locator('[data-r="from"]').fill('10');
        await pop.locator('[data-r="to"]').fill('20');
        const bounds = Object.values(await g('t.params()'));
        is(bounds.includes('10') && bounds.includes('20'), `[${k}] اتبعت حدّين للنطاق`, bounds);
      }
```

أعد الفحص على بيانات وهمية فيها قيم جوّه وبرّه النطاق. راجع في الطلب إن `beforeMin=10&beforeMax=20` أو `afterMin=10&afterMax=20` حسب العمود، وإن المسح شال الحدّين ورجّع العدّاد. اختبر كمان إن قائمة أرقام client لسه بتعدّي.

## F06 — حدّد إمكانيات number حسب الوضع

`references/data-table-standard.md` سطر 104 و§4 بيطلبوا نطاق وقايمة لكل عمود رقمي. في `assets/eco-table/table.js` سطر 411 شرط `server ? ''` بيشيل القايمة، وسطر 156 بيبعت حدّين بس. القيم المستخرجة من صفحة واحدة هتخفي اختيارات موجودة في باقي الصفحات.

استبدل صف «رقمي» في سطر 104 بالنص ده.

```md
| رقمي | في client نافذة واحدة فيها نطاق من-إلى فوق وقايمة قيم تحته، متبادلين والتاني باهت (§ 4). في server نطاق بس، ولقيمة واحدة اكتب نفس الرقم في الحدّين. |
```

ضيف النص ده بعد عنوان «فلاتر الأرقام» في §4 وبعد جدول معاملات server في `references/table-engine.md`.

> في EcoTable، القايمة مع النطاق تخص client. في server، فلتر number بيستخدم نطاق بس بعقد `param:[min,max]`. ده كفاية للتكلفة قبل وبعد في سجل التكلفة بقرار أحمد 26-12-2026. لو أداة تانية احتاجت قايمة، لازم الأول توفر القيم المميزة من كل النتائج وعقد لتصفية القيم المختارة على السيرفر، من غير استخراجها من الصفحة الحالية.

مفيش تغيير مطلوب في محرّك سجل التكلفة أو الـ Worker.

</div>
