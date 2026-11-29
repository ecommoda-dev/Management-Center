#!/usr/bin/env node
// docs/js-undef-hub.mjs — فحص «اسم متنادي ومش معرّف» على صفحات الهب بعد ما بيتضمّن فيها `shared/*.js`
// (`js-undef-check.cjs` بيشتغل على ملف واحد، فأسماء الـ core كانت هتظهر «مش معرّفة» غلط).
// الاستخدام:  node docs/js-undef-hub.mjs [صفحات…]   (الافتراضي: كل صفحات الهب)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pages = process.argv.slice(2).length ? process.argv.slice(2) : ['index.html', 'Products-Cost-Check.html', 'Treasury-Ledger.html'];
// إنذارات كاذبة معروفة من الفاحص: دوال محلية جوّه `core.js` (`pad` · `kk`) · طرق جوّه كائنات (`isBusy` · `fromCache` · `valid`) · hook اختياري بيتنادى بـ`typeof` (`onSettingsSaved`)
const ALLOW = new Set(['isBusy', 'pad', 'kk', 'onSettingsSaved', 'fromCache', 'valid']);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hubjs-'));
let rc = 0;
for (const p of pages) {
  let html = fs.readFileSync(path.join(ROOT, p), 'utf8');
  html = html.replace(/<script src="(shared\/[^"]+\.js)"><\/script>/g, (_, f) => `<script>\n${fs.readFileSync(path.join(ROOT, f), 'utf8')}\n</script>`);
  // `const { apiGet, apiPost } = ecoApi(…)` — الفاحص مابيفهمش destructuring، فبنبسّطها لتصريحين
  html = html.replace(/const \{ apiGet, apiPost \} = (ecoApi\([^)]*\));/g, 'const apiGet = $1.apiGet;\nconst apiPost = $1.apiPost;');
  const out = path.join(tmp, p);
  fs.writeFileSync(out, html);
  try { execFileSync('node', [path.join(ROOT, 'docs/js-undef-check.cjs'), out], { stdio: 'pipe' }); console.log(`✅ ${p}`); }
  catch (e) {
    const text = String(e.stdout || '') + String(e.stderr || '');
    const names = [...text.matchAll(/•\s+([A-Za-z_$][\w$]*)\(\)/g)].map(m => m[1]);
    const real = names.filter(n => !ALLOW.has(n));
    if (real.length) { rc = 1; console.log(`❌ ${p} — ${[...new Set(real)].join(' · ')}\n${text}`); }
    else console.log(`✅ ${p} (تجاهل إنذارات الفاحص المعروفة: ${[...new Set(names)].join(' · ')})`);
  }
}
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(rc);
