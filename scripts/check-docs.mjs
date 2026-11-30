// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Lucifer-911GT
// Checks the manual: runs every ```ts block in docs/*.md against the built package (dist/) and
// compares the `// →` (equal) and `// ⊇` (contains) annotations with what the code returns.
// Blocks marked ```ts no-run are skipped. Needs `npm run build` first and typescript installed.
//
//   node scripts/check-docs.mjs            # docs/ against ./dist
//   node scripts/check-docs.mjs <docs> <package dir>
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const [docsDir = 'docs', pkgDir = '.'] = process.argv.slice(2);
const main = pathToFileURL(path.resolve(pkgDir, 'dist/index.js')).href;
const tools = pathToFileURL(path.resolve(pkgDir, 'dist/tools.js')).href;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'suriyayatra-docs-'));
const ts = createRequire(path.resolve(pkgDir, 'package.json'))('typescript');

const helpers = `
const __eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function __sub(a, b) {
  if (b === null || typeof b !== 'object') return a === b;
  if (Array.isArray(b)) return Array.isArray(a) && b.every((x, i) => __sub(a[i], x));
  return a !== null && typeof a === 'object' && Object.keys(b).every((k) => __sub(a[k], b[k]));
}
globalThis.__fails ??= [];
function __check(where, mode, got, want) {
  const ok = mode === 'eq' ? __eq(got, want) : __sub(got, want);
  if (!ok) globalThis.__fails.push(where + '\\n   got:  ' + JSON.stringify(got) + '\\n   want: ' + JSON.stringify(want));
}
`;

let blocks = 0, checks = 0;
const fails = [];
for (const file of fs.readdirSync(docsDir).filter((f) => f.endsWith('.md')).sort()) {
  const text = fs.readFileSync(path.join(docsDir, file), 'utf8');
  const re = /```ts( no-run)?\n([\s\S]*?)```/g;
  let m;
  while ((m = re.exec(text))) {
    if (m[1]) continue;
    const startLine = text.slice(0, m.index).split('\n').length + 1;
    const lines = m[2].split('\n').map((line, i) => {
      const where = `${file}:${startLine + i}`;
      const a = line.match(/^(\s*)(.+?);?\s*\/\/ (→|⊇) (.+)$/);
      if (!a) return line;
      checks++;
      // what comes after the arrow up to an optional " — comment"
      const want = a[4].split(' — ')[0];
      return `${a[1]}__check(${JSON.stringify(where)}, ${JSON.stringify(a[3] === '→' ? 'eq' : 'sub')}, (${a[2]}), (${want}));`;
    });
    const src = helpers + lines.join('\n')
      .replace(/from 'suriyayatra\/tools'/g, `from '${tools}'`)
      .replace(/from 'suriyayatra'/g, `from '${main}'`);
    const f = path.join(tmp, `b${blocks++}.mjs`);
    const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
    fs.writeFileSync(f, js);
    try {
      await import(pathToFileURL(f).href);
    } catch (e) {
      fails.push(`${file}:${startLine} threw: ${e && e.message}`);
    }
  }
}
fails.push(...(globalThis.__fails ?? []));
console.log(`${blocks} blocks, ${checks} checks, ${fails.length} failures`);
for (const f of fails) console.log('FAIL ' + f);
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(fails.length ? 1 : 0);
