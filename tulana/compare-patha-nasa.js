'use strict';
/**
 * compare-patha-nasa.js — SSP's text tier against NASA-JPL DE432s in our frame (nasa-frame.js): its default (the text's formulas
 * on its re-measured numbers bound to a para, patha-bandha.json) and the text's own numbers ({ patha: 'shuddha' }), each at the
 * civil instant the text counts (UT = TT − the owner's ΔT), every 61.3 d over 1950–2050. Writes compare-patha-nasa.json beside it.
 */
const path = require('path');
const F = require('./nasa-frame.js'), { ST, wrap } = F;
const E = require(path.join(__dirname, '..', '..', 'purnanka-graha-engine.js')), { Q } = require(path.join(__dirname, '..', '..', 'spanda-lattice.js'));
const ENG = { surya: 'sun', candra: 'moon', mangala: 'mars', budha: 'mercury', guru: 'jupiter', shukra: 'venus', shani: 'saturn' };
const forms = { bandha: E.pathaOptions({}), shuddha: E.pathaOptions({ patha: 'shuddha' }) }, acc = {};
let n = 0;
for (let jd = F.SPAN_TT[0] + 0.79; jd < F.SPAN_TT[1] - 2; jd += 61.3, n++) {
  const t = ST.utOfTT(jd) - 588465.5 + F.LANKA, tq = Q(BigInt(Math.round(t * 1e9)), 1000000000n);
  for (const [k, e] of Object.entries(ENG)) {
    const na = F.nasa(e, jd);
    for (const [f, o] of Object.entries(forms)) {
      const d = wrap(E.computeRawSpashtaLongitude(e, tq, o).toNumber() / 60 - na.lon) * 3600, a = ((acc[f] = acc[f] || {})[k] = acc[f][k] || { s2: 0, m: 0, s: 0 });
      a.s2 += d * d; a.s += d; a.m = Math.max(a.m, Math.abs(d));
    }
  }
}
const out = {};
for (const f of Object.keys(forms)) out[f] = Object.fromEntries(Object.entries(acc[f]).map(([k, a]) => [k, { rms: +Math.sqrt(a.s2 / n).toFixed(2), mean: +(a.s / n).toFixed(2), max: +a.m.toFixed(1) }]));
console.log(`text tier − NASA, our frame, ${n} instants 1950–2050 (λ, ″ rms / mean / max)`);
console.table(Object.fromEntries(Object.keys(ENG).map((k) => [k, { 'bandha (default)': `${out.bandha[k].rms} / ${out.bandha[k].mean} / ${out.bandha[k].max}`, "shuddha (text's own)": `${out.shuddha[k].rms} / ${out.shuddha[k].mean} / ${out.shuddha[k].max}` }])));
require('fs').writeFileSync(path.join(__dirname, 'compare-patha-nasa.json'), JSON.stringify({ instants: n, ...out }, null, 1));
