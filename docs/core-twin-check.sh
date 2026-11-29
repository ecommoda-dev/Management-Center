#!/usr/bin/env bash
# docs/core-twin-check.sh — الملفات المشتركة (`shared/core.js` · `shared/core.css` · `shared/home.js`)
# لازم تبقى متطابقة بالبايت في كل الهبّات (الشحن · المخزن · الإدارة).
#
# 🔴 مفيش ريبو «أصل»: الملف نسخ متطابقة، والسكربت ده **بيقارن ويقول الفرق بس**.
#    ⛔ **مابينسخش ولا بيعدّل أي ملف** — أحمد هو اللي بيقرر أنهي نسخة الصح، وبعدها
#    التعديل بيتعمل بالإيد في كل الريبوهات في نفس التمريرة.
#
# الاستخدام:  bash docs/core-twin-check.sh [مسار-ريبو-تاني …]
#   من غير باراميتر بيدوّر على ريبوهات الهبّات التانيين جنب الريبو ده (اللي موجود منهم بس).
set -u
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
HUBS="Warehouse-Operations-Center Delivery-COD-Operations-Center Management-Center"
if [ $# -gt 0 ]; then OTHERS=("$@"); else
  OTHERS=(); for n in $HUBS; do [ "$n" != "$(basename "$HERE")" ] && [ -d "$HERE/../$n" ] && OTHERS+=("$HERE/../$n"); done
fi
[ ${#OTHERS[@]} -gt 0 ] || { echo "🔴 مفيش ريبو هب تاني جنب ده — مرّر مساره"; exit 2; }
FILES="core.js core.css home.js"
rc=0
for O in "${OTHERS[@]}"; do
  N="$(basename "$(cd "$O" && pwd)")"
  for f in $FILES; do
    A="$HERE/shared/$f"; B="$O/shared/$f"
    [ -f "$A" ] || { echo "🔴 مش لاقي $A"; exit 2; }
    [ -f "$B" ] || { echo "🔴 مش لاقي $B"; exit 2; }
    if cmp -s "$A" "$B"; then echo "✅ [$N] shared/$f متطابق ($(wc -l < "$A") سطر)"
    else echo "🔴 [$N] shared/$f مختلف — الفرق (< ده الريبو ده · > $N):"; diff "$A" "$B"; echo; rc=1; fi
  done
done
[ $rc -ne 0 ] && echo "⛔ السكربت ده مابينسخش ولا بيعدّل — اعرض الفرق على أحمد واستنى قراره."
exit $rc
