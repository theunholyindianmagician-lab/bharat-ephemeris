'use strict';
/**
 * reseal-delta-t.cjs: pramana class दृक् (the Earth's rotation, as the owner's own series carries it).
 * Rewrites only the yearly ΔT table of the two joint paramparā candidates in yantra/patha/corpus/research/parampara-apply.json
 * from the same source and formula that text-tier-measure.cjs used (math-core observedDeltaTSeconds at every year −1000…3000).
 * Why it exists: the amplitudes are fitted in dynamical time, so they do not depend on the future ΔT; the table does. When the
 * owner's ΔT after the last observation is refreshed, the table must follow, or the tier's Moon leaves the owner's sky by
 * 0.55″ for every second of ΔT. No fitted number, key or line is touched; the file keeps its line count.
 * Run: node tantra/patha/reseal-delta-t.cjs           reports the years that differ
 *      node tantra/patha/reseal-delta-t.cjs --write   writes them
 */
const fs = require('node:fs'), path = require('node:path');
const M = require(require('../_roots.js').BEO + 'math-core.js');
const FILE = path.join(__dirname, '../../yantra/patha/corpus/research/parampara-apply.json');
const KEYS = ['kerala+all+bija', 'parameshvara+all+bija'];
const text = fs.readFileSync(FILE, 'utf8'), rec = JSON.parse(text), lines = text.split('\n');
let from = 0;
for (const key of KEYS) {
  const t = rec.measured.candidates[key].deltaT, at = lines.findIndex((l, i) => i > from && /^\s*"seconds": \[$/.test(l) && /"deltaT": \{/.test(lines[i - 3]));
  if (at < 0) throw new Error(`${key}: the ΔT table was not found in the file`);
  let changed = 0, first = null;
  t.seconds.forEach((old, i) => {
    const year = t.fromYear + i * t.stepYears, now = Math.round(M.observedDeltaTSeconds((year - 2000) * 365.25) * 1000) / 1000, l = lines[at + 1 + i];
    if (Number(l.trim().replace(/,$/, '')) !== old) throw new Error(`${key}: line ${at + 2 + i} is not year ${year}`);
    if (now === old) return;
    if (first === null) first = year;
    changed++; lines[at + 1 + i] = l.replace(/-?[\d.eE+-]+(?=,?$)/, String(now));
  });
  from = at + t.seconds.length;
  console.log(`${key}: ${changed} years differ${changed ? `, the first is ${first}` : ''}`);
}
if (process.argv.includes('--write')) {
  const out = lines.join('\n'); JSON.parse(out);
  fs.writeFileSync(FILE, out); console.log('written');
}
