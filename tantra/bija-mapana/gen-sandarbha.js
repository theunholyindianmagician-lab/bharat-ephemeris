'use strict';
/**
 * gen-sandarbha.js — the reference sky from the owner's own gravity: BEO siddhanta-tier.js (the 12,901-term series fitted to the
 * owner's DOP853 EIH-1PN N-body, with its Chebyshev bīja residuals), nirayaṇa in the Citrā-pakṣa frame (Citrā at 180°, SS 8),
 * mean node. Two interleaved grids over 1850-2150 (the series' certified span): 'fit' and 'holdout' (never fitted).
 * Time: t = civil days since Laṅkā midnight at the Kali start = JD − 588465.5 + RECORD_MERIDIAN_DEG/360 (meridian.js): the day the
 *   record was measured on (D13 rule A; it was the engines' ahargaṇa before D13).
 */
const fs = require('fs');
const BEO = require('../_roots.js').BEO;
const M = require(BEO + 'math-core.js');
const OUT = process.argv[2] || __dirname + '/sandarbha-1850-2150.json';
const JD0 = 2396758.5, JD1 = 2506332.5;           // 1850-01-01 … 2150-01-01 (UT)
const STEP = 7.3125;                              // days; the holdout grid sits half a step later
const MER = require(require('../_roots.js').YANTRA + 'meridian.js'), LANKA = MER.RECORD_MERIDIAN_DEG / 360;
const KEYS = ['surya', 'candra', 'mangala', 'budha', 'guru', 'shukra', 'shani', 'rahu'];
const out = { source: 'BEO siddhanta-tier.js (own series fitted to the owner\'s N-body), tierGrahaRows(jd, "drik")', frame: 'nirayana, Citra-paksha (Citra 180 deg), mean node, degrees; t = JD - ' + MER.KALI_JD0 + ' + ' + MER.RECORD_MERIDIAN_DEG + '/360',
  keys: KEYS, fit: { t: [], lon: [], lat: [] }, holdout: { t: [], lon: [], lat: [] } };
let n = 0; const t0 = Date.now();
for (const [grid, off] of [['fit', 0], ['holdout', STEP / 2]]) {
  for (let jd = JD0 + off; jd <= JD1; jd += STEP) {
    const rows = M.tierGrahaRows(jd, 'drik');
    const by = Object.fromEntries(rows.map((r) => [r.key, r]));
    out[grid].t.push(+(jd - MER.KALI_JD0 + LANKA).toFixed(9));
    out[grid].lon.push(KEYS.map((k) => +by[k].longitude.toFixed(9)));
    out[grid].lat.push(KEYS.map((k) => (by[k].latitudeDeg === null ? 0 : +by[k].latitudeDeg.toFixed(9))));
    if (++n % 2000 === 0) console.log(n, 'rows', ((Date.now() - t0) / 1000).toFixed(0) + 's');
  }
}
fs.writeFileSync(OUT, JSON.stringify(out));
console.log('wrote', OUT, 'fit', out.fit.t.length, 'holdout', out.holdout.t.length, ((Date.now() - t0) / 1000).toFixed(0) + 's');
