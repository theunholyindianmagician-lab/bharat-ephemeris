#!/usr/bin/env node
'use strict';
/**
 * tantra/patha/parampara-score.cjs — the lagna and madhya-lagna SCORES of the two measured defaults in
 * yantra/patha/corpus/research/parampara-apply.json (candidates 'parameshvara+all+bija' and 'kerala+all+bija': score.lagna and
 * score.madhyaLagna), recomputed as served, and nothing else. It never refits: the measured parameters are the record's (rule A);
 * only these two scores, which say how the served lagna and madhya-lagna stand against the own series, are written.
 *
 * WHAT A SCORE IS (text-tier-measure.cjs lines 476-483, the same computation): on the holdout lattice of the fit (√2: N = 16000
 * instants over 1820-2180, jd = FROM + (i + frac(i·√2))·STEP), the instants inside the served span 1850.01-2149.99, at five sites
 * in turn (i mod 5 over the served instants): ss-tier lagna and meridian (the tier, its measured forms) minus the own series'
 * (the archived siddhanta-tier.js lagna: IAU 2006 GAST at UT1, the true obliquity, the true Citrā-pakṣa ayanāṃśa), in arcseconds:
 * { rmsArcsec, maxArcsec, meanArcsec }.
 * THE SITES: the first is the site — the Mahākāleśvara jyotirliṅga, yantra/meridian.js UJJAYINI_LAT_DEG and MERIDIAN_DEG (owner
 * 2026-11-14: "जो अपना एक्चुअल महाकालेश्वर वाला है वो करो हर जगह भाई, कहीं भी मत छोड़ो"); then Delhi, Chennai, Kochi, Srinagar, as
 * text-tier-measure.cjs scores them.
 *
 * usage (BEO_ARCHIVE = an extraction of 8175e8b: the own series the records were measured against):
 *   BEO_ARCHIVE=$TMPDIR/beo-8175e8b/ node tantra/patha/parampara-score.cjs --check [--first <lat>,<lon>]
 *       recompute both defaults' scores (the first site from meridian.js, or the one given) and print them beside the stored ones
 *   BEO_ARCHIVE=… node tantra/patha/parampara-score.cjs --write
 *       recompute at the site and write only those four score objects' numbers; every other byte of the record stays (checked:
 *       the record re-serialises to itself before the write, and after it differs only in those fields)
 */
const fs = require('node:fs');
const path = require('node:path');
const R = require('../_roots.js');
const MER = require(R.YANTRA + 'meridian.js');
const ST = require(R.PATHA + 'ss-tier.js');
require(R.BEO + 'math-core.js');                                  // the archive's ΔT and UT1 (siddhanta-tier.js needs it first)
const SDT = require(R.BEO + 'siddhanta-tier.js');
const REC_PATH = path.join(R.PATHA, 'corpus', 'research', 'parampara-apply.json');

const argv = process.argv.slice(2), opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
const mode = argv.includes('--write') ? 'write' : argv.includes('--check') ? 'check' : null;
if (!mode) { console.error('usage: BEO_ARCHIVE=<extraction of 8175e8b> node tantra/patha/parampara-score.cjs (--check [--first <lat>,<lon>] | --write)'); process.exit(2); }
if (!SDT.available()) { console.error(`the archive's dṛk series is not loadable from ${R.BEO}`); process.exit(2); }
let FIRST = [MER.UJJAYINI_LAT_DEG, MER.MERIDIAN_DEG];
if (opt('--first') !== undefined) {
  if (mode === 'write') { console.error('--first is for --check only: the record is written at the site (meridian.js)'); process.exit(2); }
  FIRST = opt('--first').split(',').map(Number); if (FIRST.length !== 2 || !FIRST.every(Number.isFinite)) { console.error('--first <lat>,<lon>'); process.exit(2); }
}
const SITES = [FIRST, [28.6139, 77.209], [13.0827, 80.2707], [9.9312, 76.2673], [34.0837, 74.7973]];   // the site; Delhi, Chennai, Kochi, Srinagar

// ── the score (text-tier-measure.cjs: N, the √2 holdout lattice, SERVED, wrap, st, lines 476-483) ───────────────────────────
const N = 16000;
const jdOfYear = (y) => 2451545 + (y - 2000) * 365.25;
const FROM = jdOfYear(1820), SPAN = jdOfYear(2180) - jdOfYear(1820), STEP = SPAN / N, frac = (x) => x - Math.floor(x);
const holdJds = Array.from({ length: N }, (_, i) => FROM + (i + frac(i * Math.SQRT2)) * STEP);
const SERVED = (jd) => jd > jdOfYear(1850.01) && jd < jdOfYear(2149.99);
const wrap = (d) => ((d % 360) + 540) % 360 - 180;
const rmsOf = (a) => Math.sqrt(a.reduce((x, y) => x + y * y, 0) / a.length);
const st = (a) => ({ rmsArcsec: rmsOf(a) * 3600, maxArcsec: Math.max(...a.map(Math.abs)) * 3600, meanArcsec: a.reduce((x, y) => x + y, 0) / a.length * 3600 });
function score(rec, TIER) {
  const CANDIDATE = ST.DEFAULT_CANDIDATES[TIER], measured = ST.measuredFromRecord(rec, CANDIDATE), la = [], mc = [];
  holdJds.filter(SERVED).forEach((jd, i) => { const [lat, lon] = SITES[i % SITES.length], site = { latitude: lat, longitude: lon }, o = { samskara: TIER, measured };
    const own = SDT.lagna(jd, lat, lon), asc = ST.lagna(jd, site, o), md = ST.meridian(jd, site, o);
    la.push(wrap((typeof asc === 'number' ? asc : asc.longitude) - own.asc)); mc.push(wrap(md.madhyaLagna.longitude - own.mc)); });
  return { CANDIDATE, n: la.length, lagna: st(la), madhyaLagna: st(mc) };
}

const raw = fs.readFileSync(REC_PATH, 'utf8'), rec = JSON.parse(raw);
const serialise = (r) => JSON.stringify(r, null, 1) + '\n';   // text-tier-measure.cjs writes the record so
if (serialise(rec) !== raw) { console.error('the record does not re-serialise to itself; refusing'); process.exit(1); }
const KEYS = ['rmsArcsec', 'maxArcsec', 'meanArcsec'];
const results = ['parameshvara', 'kerala'].map((TIER) => {
  const t0 = Date.now(), s = score(rec, TIER), stored = rec.measured.candidates[s.CANDIDATE].score;
  const pick = (o) => Object.fromEntries(KEYS.map((k) => [k, o[k]]));
  return { tier: TIER, candidate: s.CANDIDATE, servedInstants: s.n, firstSite: FIRST, seconds: (Date.now() - t0) / 1000,
    stored: { lagna: pick(stored.lagna), madhyaLagna: pick(stored.madhyaLagna) }, recomputed: { lagna: s.lagna, madhyaLagna: s.madhyaLagna },
    identical: KEYS.every((k) => s.lagna[k] === stored.lagna[k] && s.madhyaLagna[k] === stored.madhyaLagna[k]) };
});
console.log(JSON.stringify(results, null, 1));
if (mode === 'check') process.exit(0);

for (const r of results) { const sc = rec.measured.candidates[r.candidate].score;
  for (const k of KEYS) { sc.lagna[k] = r.recomputed.lagna[k]; sc.madhyaLagna[k] = r.recomputed.madhyaLagna[k]; } }
const out = serialise(rec);
// the written record differs from the read one only in those numbers: put the stored numbers back and compare
const back = JSON.parse(out);
for (const r of results) { const sc = back.measured.candidates[r.candidate].score; for (const k of KEYS) { sc.lagna[k] = r.stored.lagna[k]; sc.madhyaLagna[k] = r.stored.madhyaLagna[k]; } }
if (serialise(back) !== raw) { console.error('internal: the rewrite touched more than the scores; refusing'); process.exit(1); }
fs.writeFileSync(REC_PATH, out);
console.log(`wrote ${path.relative(R.REPO, REC_PATH)}: score.lagna and score.madhyaLagna of ${results.map((r) => r.candidate).join(' and ')}`);
