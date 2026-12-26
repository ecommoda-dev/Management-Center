#!/usr/bin/env node
// docs/js-undef-hub.mjs — فحص «اسم متنادي ومش معرّف» على صفحات الهب بعد ما بيتضمّن فيها `shared/*.js`
// (`js-undef-check.cjs` بيشتغل على ملف واحد، فأسماء الـ core كانت هتظهر «مش معرّفة» غلط).
// الاستخدام:  node docs/js-undef-hub.mjs [صفحات…]   (الافتراضي: كل صفحات الهب)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pages = process.argv.slice(2).length ? process.argv.slice(2) : ['index.html', 'Products-Cost-Check.html', 'Treasury-Ledger.html'];
const { Linter } = createRequire(import.meta.url)('eslint');
const linter = new Linter();
const globals = Object.fromEntries(`
  window document navigator location history localStorage sessionStorage fetch Headers
  URL URLSearchParams Blob FileReader AbortController BroadcastChannel setTimeout clearTimeout
  setInterval clearInterval requestAnimationFrame cancelAnimationFrame alert confirm prompt
  getComputedStyle Event CustomEvent Element Node Image Audio ResizeObserver crypto performance
  MutationObserver innerWidth innerHeight FormData
  atob btoa console ExcelJS
`.trim().split(/\s+/).map(name => [name, 'readonly']));

// الـ hook اختياري جوّه الفرع المحمي بس. أي استدعاء تاني لنفس الاسم يتفحص عادي.
function guarded(source, error) {
  if (error.ruleId !== 'no-undef') return false;
  const id = source.getNodeByRangeIndex(source.getIndexFromLoc({ line: error.line, column: error.column - 1 }));
  for (let child = id; child.parent; child = child.parent) {
    const parent = child.parent;
    const test = parent.consequent === child ? parent.test
      : parent.operator === '&&' && parent.right === child ? parent.left : null;
    if (test?.left?.operator !== 'typeof' || test.left.argument.name !== id.name) continue;
    if (test.operator === '===' && test.right.value === 'function') return true;
    if (test.operator === '!==' && test.right.value === 'undefined') return true;
  }
  return false;
}

for (const p of pages) {
  const html = fs.readFileSync(path.join(ROOT, p), 'utf8');
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)].map(([, attrs, body]) => {
    const src = attrs.match(/\bsrc=["'](shared\/[^"'?]+\.js)(?:\?[^"']*)?["']/);
    return src ? fs.readFileSync(path.join(ROOT, src[1]), 'utf8') : body;
  });
  const code = scripts.join('\n;\n');
  const errors = linter.verify(code, {
    languageOptions: { sourceType: 'script', globals },
    rules: { 'no-undef': 'error' },
  }, { allowInlineConfig: false }).filter(e => !guarded(linter.getSourceCode(), e));
  if (!errors.length) console.log(`✅ ${p}`);
  for (const e of errors) {
    process.exitCode = 1;
    console.error(`❌ ${p} (combined JS ${e.line}:${e.column}) ${e.message}`);
  }
}
