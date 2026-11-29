#!/usr/bin/env bash
# docs/auth-worker-twin-check.sh — `index.js` (Worker الدخول) لازم يبقى متطابق في كل الهبّات
# **خارج** كتلة `HUB_CONFIG` (بين `§HUB-CONFIG-BEGIN` و`§HUB-CONFIG-END`).
#
# 🔴 مفيش ريبو «أصل»: الملف نسخ متطابقة (هبّ الشحن · هبّ المخزن · مركز الإدارة)، والسكربت ده **بيقارن ويقول الفرق بس**.
#    ⛔ **مابينسخش ولا بيعدّل أي ملف** — أحمد هو اللي بيقرر أنهي نسخة الصح.
# كمان بيتأكد إن كتلة الإعداد فيها نفس المفاتيح، وإن `wrangler.toml` لسه بيذكر `index.js` و`wrangler.toml` في `Build watch paths`.
#
# الاستخدام:  bash docs/auth-worker-twin-check.sh [مسار-ريبو-تاني …]
#   من غير باراميتر بيدوّر على ريبوهات الهبّات التانيين جنب الريبو ده (اللي موجود منهم بس).
set -u
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
HUBS="Warehouse-Operations-Center Delivery-COD-Operations-Center Management-Center"
if [ $# -gt 0 ]; then OTHERS=("$@"); else
  OTHERS=(); for n in $HUBS; do [ "$n" != "$(basename "$HERE")" ] && [ -d "$HERE/../$n" ] && OTHERS+=("$HERE/../$n"); done
fi
[ ${#OTHERS[@]} -gt 0 ] || { echo "🔴 مفيش ريبو هب تاني جنب ده — مرّر مساره"; exit 2; }
strip() { awk '/^\/\/ §HUB-CONFIG-BEGIN/{skip=1} !skip{print} /^\/\/ §HUB-CONFIG-END/{skip=0}' "$1"; }
keys()  { awk '/^\/\/ §HUB-CONFIG-BEGIN/{k=1} k && /^  [A-Z_]+:/{sub(/:.*/,""); gsub(/ /,""); print} /^\/\/ §HUB-CONFIG-END/{k=0}' "$1"; }
rc=0
for d in "$HERE" "${OTHERS[@]}"; do
  [ -f "$d/index.js" ] || { echo "🔴 مش لاقي $d/index.js"; exit 2; }
  grep -q '§HUB-CONFIG-BEGIN' "$d/index.js" && grep -q '§HUB-CONFIG-END' "$d/index.js" \
    || { echo "🔴 كتلة HUB_CONFIG ناقصة في $d/index.js"; exit 2; }
done
for O in "${OTHERS[@]}"; do
  N="$(basename "$(cd "$O" && pwd)")"
  if diff <(strip "$HERE/index.js") <(strip "$O/index.js") >/tmp/auth-twin.$$ 2>&1; then
    echo "✅ [$N] index.js متطابق خارج HUB_CONFIG ($(strip "$HERE/index.js" | wc -l) سطر)"
  else
    echo "🔴 [$N] index.js مختلف خارج HUB_CONFIG — الفرق (< ده الريبو ده · > $N):"; cat /tmp/auth-twin.$$; rc=1
  fi
  rm -f /tmp/auth-twin.$$
  if [ "$(keys "$HERE/index.js")" = "$(keys "$O/index.js")" ]; then echo "✅ [$N] HUB_CONFIG فيها نفس المفاتيح: $(keys "$HERE/index.js" | tr '\n' ' ')"
  else echo "🔴 [$N] مفاتيح HUB_CONFIG مختلفة"; rc=1; fi
  va=$(grep -oE "WORKER_VERSION: *'[^']+'" "$HERE/index.js"); vb=$(grep -oE "WORKER_VERSION: *'[^']+'" "$O/index.js")
  if [ "$va" = "$vb" ]; then echo "✅ [$N] WORKER_VERSION واحد ($va)"; else echo "🔴 [$N] WORKER_VERSION مختلف: $va ≠ $vb"; rc=1; fi
done
for d in "$HERE" "${OTHERS[@]}"; do
  if grep -E 'Include paths|watch' "$d/wrangler.toml" >/dev/null && grep -q 'index.js' "$d/wrangler.toml" && grep -q 'wrangler.toml' "$d/wrangler.toml"; then
    echo "✅ $(basename "$(cd "$d" && pwd)")/wrangler.toml بيذكر Build watch paths (index.js · wrangler.toml)"
  else echo "🔴 $(basename "$(cd "$d" && pwd)")/wrangler.toml مابيذكرش Build watch paths"; rc=1; fi
done
[ $rc -ne 0 ] && echo "⛔ السكربت ده مابينسخش ولا بيعدّل — اعرض الفرق على أحمد واستنى قراره."
exit $rc
