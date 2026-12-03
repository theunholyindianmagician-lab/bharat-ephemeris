#!/usr/bin/env node
'use strict';
/**
 * tools/gates.js — the gates that keep the one engine small and pure (plan EKA-YANTRA-2026-10-30 §1; gate 11 = the aside boundary, APEX §3.14). Exit 1 on any violation;
 * `--report` lists everything without failing. Every gate reads the tree; none runs the engine except gate 5 (the records' seals).
 *
 *  1. the lattice is defined where the plan says and nowhere else; the withdrawn lattices appear in no code line
 *  2. yantra/ reaches nothing outside yantra/ (no '../', no fs or path in a module)
 *  3. no foreign kernel is named in a code line of yantra/
 *  4. the line-pinned files keep their line counts (editions, the paramparā registry, the derivations ledger's test files)
 *  5. every sealed record loads and its witness agrees (the loaders throw on a mismatch)
 *  6. every module of yantra/ declares its pramāṇa class in its header
 *  7. D11: the orchestrator's report carries the disclaimer and never a lifespan or death prediction
 *  8. nothing generated is tracked (dist/, bundles, PDFs)
 *  9. rule 17: no Devanagari digit inside a served string of yantra/ or spanda/ (comments may keep them)
 * 10. every test file asserts something (assert, chk(, run(, expect()
 */
const fs = require('node:fs'), path = require('node:path'), cp = require('node:child_process');
const ROOT = path.resolve(__dirname, '..'); process.chdir(ROOT);
const report = process.argv.includes('--report'); const bad = []; const say = (g, m) => bad.push(`gate ${g}: ${m}`);
const tracked = cp.execSync('git ls-files', { encoding: 'utf8' }).split('\n').filter(Boolean);
const yantraJs = tracked.filter((f) => f.startsWith('yantra/') && f.endsWith('.js') && !f.endsWith('.test.js'));
const codeLines = (src) => src.split('\n').map((l, i) => [i + 1, l.replace(/\/\/.*$/, '')]).filter(([, l]) => !/^\s*\*|^\s*\/\*/.test(l));
// 1. the lattice
const DEFINERS = new Set(['yantra/spanda-lattice.js', 'yantra/patha/kala-dvara.js', 'yantra/patha/sphuta.js', 'yantra/patha/parahita-madhyama.js', 'yantra/patha/ss-kalpa.js']);
const WITHDRAWN = /\b(1640250000000|328050000000|21870000000|104976000000000)n?\b/;
for (const f of yantraJs) { const src = fs.readFileSync(f, 'utf8');
  for (const [n, l] of codeLines(src)) { if (WITHDRAWN.test(l) && !/withdrawn|until|pre-D1|before D1|formerly|was /i.test(l)) say(1, `${f}:${n} names a withdrawn lattice`);
    if (/\b656100000000n?\b|30n \*\* 8n/.test(l) && !DEFINERS.has(f) && !/\[D1 guard\]/.test(l)) say(1, `${f}:${n} writes N instead of importing it`); } }
// 2. the walls of yantra/
for (const f of yantraJs) { const src = fs.readFileSync(f, 'utf8');
  for (const [n, l] of codeLines(src)) { const m = /require\(\s*['"]([^'"]+)['"]\s*\)/.exec(l); if (!m) continue;
    const FS_ALLOWED = new Set(['yantra/patha/gurutva-sarani.js']);   // the owner's gravity table is a binary record (sarani.bin); its loader reads it until the record is carried as JSON
    if (m[1].startsWith('node:') || ['fs', 'path', 'os', 'child_process', 'http', 'https', 'crypto', 'worker_threads'].includes(m[1])) { if (!FS_ALLOWED.has(f)) say(2, `${f}:${n} requires ${m[1]}`); continue; }
    if (m[1].startsWith('.')) { const target = path.normalize(path.join(path.dirname(f), m[1])); if (!target.startsWith('yantra/')) say(2, `${f}:${n} requires ${m[1]} (outside yantra/)`); } } }
// 3. no foreign kernel named in code
const FOREIGN = /\b(vsop87|VSOP|elp2000|ELP|moshier|swisseph|swiss ephemeris|DE4\d\d|de432s|astronomy-engine|precision-ephemeris|math-core)\b/i;
for (const f of yantraJs) { const src = fs.readFileSync(f, 'utf8'); for (const [n, l] of codeLines(src)) if (FOREIGN.test(l)) say(3, `${f}:${n} names a foreign kernel in code`); }
// 4. pinned line counts
const PINS = path.join(ROOT, 'tools', 'pinned-lines.json');
if (fs.existsSync(PINS)) { const want = JSON.parse(fs.readFileSync(PINS, 'utf8')); for (const [f, n] of Object.entries(want)) { if (!fs.existsSync(f)) { say(4, `${f} missing`); continue; } const have = fs.readFileSync(f, 'utf8').split('\n').length; if (have !== n) say(4, `${f}: ${have} lines, pinned ${n}`); } }
else say(4, 'tools/pinned-lines.json missing (run node tools/gates.js --pin to write it)');
// 5. the records' seals
try { const BM = require(path.join(ROOT, 'yantra', 'bija-samskara.js')); BM.patra(); const BT = require(path.join(ROOT, 'yantra', 'purnanka-bandha-tantra.js')); BT.patra(); } catch (e) { say(5, `a record refused to load: ${e.message.split('\n')[0]}`); }
// 6. pramāṇa headers
const PRAMANA = /पाठ|गणित|पुनर्मापित|सदृश|दृक्|आधुनिक|स्वामी-परम्परा|दर्शन|\[text\]|\[theorem\]|\[measured\]|\[claim-only\]|\[owner-statement\]|\[reading\]/;
for (const f of yantraJs) { const head = fs.readFileSync(f, 'utf8').split('\n').slice(0, 80).join('\n'); if (!PRAMANA.test(head)) say(6, `${f}: no pramāṇa class in its header`); }
// 7. D11
try { const O = require(path.join(ROOT, 'yantra', 'omni-cosmic-orchestrator.js')); const r = O.evaluateOmniCosmicSystem({ ahargana: 1872865 });
  if (!r.disclaimer) say(7, 'the orchestrator report has no disclaimer'); const { disclaimer, ...rest } = r, s = JSON.stringify(rest, (k, v) => (typeof v === 'bigint' ? v.toString() : v)); for (const w of ['lifespan', 'death', 'maraka', 'māraka', 'āyurdāya', 'ayurdaya', 'longevity']) if (new RegExp(w, 'i').test(s)) say(7, `the report mentions "${w}"`); } catch (e) { say(7, `the orchestrator did not run: ${e.message.split('\n')[0]}`); }
// 8. nothing generated tracked
for (const f of tracked) if (/^dist\/|\.pdf$|^spanda\/bundles\/|\.ndjson\.gz$/.test(f)) say(8, `${f} is tracked`);
// 9. ASCII digits in served strings (rule 17): a Devanagari digit may sit in a comment, never inside a string literal of code
const SERVED = tracked.filter((f) => /^(yantra|spanda|frames|aside|ganita|jyotisha)\/.*\.js$/.test(f) && !f.endsWith('.test.js'));
const DEVA_DIGIT = /[\u0966-\u096F]/, STRING_LIT = /(['"`])(?:\\.|(?!\1)[^\\])*\1/g;
for (const f of SERVED) { const src = fs.readFileSync(f, 'utf8');
  for (const [n, l] of codeLines(src)) { const strs = l.match(STRING_LIT) || []; if (strs.some((s) => DEVA_DIGIT.test(s))) say(9, `${f}:${n} Devanagari digit inside a served string`); } }
// 10. every test file asserts something
const TESTS = tracked.filter((f) => /^(test\/test-.*\.js|test\/.*\.test\.js|yantra\/patha\/.*\.test\.js|gurutva\/.*\.test\.js)$/.test(f));
for (const f of TESTS) { const src = fs.readFileSync(f, 'utf8'); if (!['assert', 'chk(', 'run(', 'expect('].some((w) => src.includes(w))) say(10, `${f} has no assertion`); }
// gate 11 — the aside boundary (APEX §3.14): the Julian-day epoch (588465.5 / JDN 588466) is written in meridian.js and kala-dvara.js only;
// every other served module takes the JD ↔ civil-day relation from there (comments may say the number)
const ASIDE = new Set(['yantra/meridian.js', 'yantra/patha/kala-dvara.js']);
const JD_LIT = /\b588465\.5\b|\b588466\b/;
for (const f of tracked.filter((x) => /^(yantra|spanda|gurutva|frames|aside|ganita|jyotisha)\/.*\.js$/.test(x) && !x.endsWith('.test.js') && !ASIDE.has(x))) {
  const src = fs.readFileSync(f, 'utf8');
  for (const [n, l] of codeLines(src)) if (JD_LIT.test(l)) say(11, `${f}:${n} the Julian-day epoch literal belongs to meridian.js / kala-dvara.js (the aside boundary)`);
}
if (process.argv.includes('--pin')) { const files = tracked.filter((f) => /^yantra\/patha\/editions\/|^yantra\/patha\/corpus\/parampara\/registry\.json$/.test(f)); const out = {}; for (const f of files) out[f] = fs.readFileSync(f, 'utf8').split('\n').length; fs.writeFileSync(PINS, JSON.stringify(out, null, 1) + '\n'); console.log('pinned', files.length, 'files'); }
const counts = {}; for (const b of bad) { const g = b.slice(0, 7); counts[g] = (counts[g] || 0) + 1; }
console.log(bad.length ? `${bad.length} violations: ${JSON.stringify(counts)}` : 'all gates pass');
if (report) for (const b of bad) console.log('  ' + b); else if (bad.length) { for (const b of bad.slice(0, 40)) console.log('  ' + b); process.exit(1); }
