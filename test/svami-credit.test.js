'use strict';
/**
 * test/svami-credit.test.js — the credit of a discovery is the owner's: स्वामी-परम्परा (Pardeep Sehrawat).
 * Owner's rule: no AI or model name anywhere — not in a file, not in a comment. The editions are guarded by
 * yantra/patha/granthas.test.js (INT-1..INT-8); this file guards every tracked module, test and tool (.js, .cjs, .mjs).
 * The banned words are held here only as the first 16 hex digits of their SHA-256, so this file names none of them.
 * Found by it on 2026-11-15: yantra/patha/ss-chakra.js:3 credited a discovery to the owner and an AI.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path'), cp = require('node:child_process'), crypto = require('node:crypto');

const ROOT = path.resolve(__dirname, '..');
const BANNED = new Set(['c857d09db23e6822', 'c70eca6b0f88f44d', '60965168ce762e94', '7d3194f79e645c42',
  'ac0a3dfd6dddb209', '3ea125d0bff386e6', '6f7ac1823da81d2e', '053ea4804ef1bb33']);
// the one line that must spell two banned file names: the editions' own guard pattern (split by a one-letter class)
const GUARD_LINES = [{ file: 'yantra/patha/granthas.test.js', includes: 'const CREDIT = ' }];
const hashOf = new Map();
const banned = (w) => { const k = w.toLowerCase(); if (!hashOf.has(k)) hashOf.set(k, BANNED.has(crypto.createHash('sha256').update(k).digest('hex').slice(0, 16))); return hashOf.get(k); };

test('no tracked module, test or tool names an AI or a model; a discovery is credited to the owner alone', () => {
  const files = cp.execSync('git ls-files', { cwd: ROOT, encoding: 'utf8' }).split('\n')
    .filter((f) => /\.(c|m)?js$/.test(f) && !/^(dist|node_modules)\//.test(f));
  assert.ok(files.length > 100, `${files.length} code files tracked`);
  const hits = [];
  for (const f of files) {
    fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').forEach((line, i) => {
      if (GUARD_LINES.some((g) => g.file === f && line.includes(g.includes))) return;
      for (const w of line.match(/[A-Za-z]+/g) || []) if (banned(w)) { hits.push(`${f}:${i + 1}`); break; }
    });
  }
  assert.deepStrictEqual(hits, [], `an AI or model is named in: ${hits.join(', ')}`);
  assert.match(fs.readFileSync(path.join(ROOT, 'yantra/patha/ss-chakra.js'), 'utf8').split('\n')[2], /\[discovery: स्वामी-परम्परा \(Pardeep Sehrawat\), 2026-10-28; not in the text\]/);
});
