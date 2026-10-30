'use strict';
/**
 * compare-rahuketu-nasa.js — Rāhu and Ketu against NASA-JPL, now that SSP serves them as the Moon's real crossings of the Sun's
 * path: NASA's own crossings (DE432s, its Moon's latitude on the ecliptic of date in our frame, nasa-frame.js) against SSP's
 * (rahu-ketu-sandhi.js, the bīja tier's Moon), crossing by crossing over 1950–2050 — the instant (TT, seconds) and the place
 * (″) — and the two laws read on NASA's crossings. Writes compare-rahuketu-nasa.json beside it.
 */
const path = require('path');
const F = require('./nasa-frame.js'), { wrap } = F;
const ROOT = path.join(__dirname, '..', 'yantra') + '/', RK = require(ROOT + 'rahu-ketu-sandhi.js'), BM = require(ROOT + 'bija-samskara.js');
const P = BM.patra().params, LANKA = F.LANKA;
// NASA's crossings: latitude of its Moon in our frame through zero
const latN = (jd) => F.nasa('moon', jd).lat;
const NX = [];
let a = F.SPAN_TT[0] + 1, fa = latN(a);
while (a < F.SPAN_TT[1] - 2) {
  const b = a + 1, fb = latN(b);
  if ((fa < 0) !== (fb < 0)) {
    let x = a, y = b, fx = fa; for (let i = 0; i < 45; i++) { const m = (x + y) / 2, fm = latN(m); if ((fm < 0) === (fx < 0)) { x = m; fx = fm; } else y = m; }
    const jd = (x + y) / 2; NX.push({ kind: fa < 0 ? 'rahu' : 'ketu', jd, lon: F.nasa('moon', jd).lon, sun: F.nasa('sun', jd).lon });
  }
  a = b; fa = fb;
}
// SSP's crossings (civil time) → TT through its own kāla, and matched to NASA's of the same kind
const t0 = F.engineDayOfTT(F.SPAN_TT[0]) - 2, t1 = F.engineDayOfTT(F.SPAN_TT[1]) + 2;
const SX = RK.crossingsBetween(t0, t1).map((x) => ({ ...x, jd: x.t + BM.kalaBija(x.t, P.kala) / 86400 + 588465.5 - LANKA }));
const st = (v) => { const m = v.reduce((s, x) => s + x, 0) / v.length; return { rms: Math.sqrt(v.reduce((s, x) => s + x * x, 0) / v.length), mean: m, max: Math.max(...v.map(Math.abs)), n: v.length }; };
const dT = { rahu: [], ketu: [] }, dL = { rahu: [], ketu: [] };
let j = 0;
for (const n of NX) {
  while (j + 1 < SX.length && SX[j + 1].jd < n.jd) j++;
  const c = [SX[j], SX[j + 1]].filter((x) => x && x.kind === n.kind).sort((p, q) => Math.abs(p.jd - n.jd) - Math.abs(q.jd - n.jd))[0];
  if (!c || Math.abs(c.jd - n.jd) > 0.5) continue;
  dT[n.kind].push((c.jd - n.jd) * 86400); dL[n.kind].push(wrap(c.lon - n.lon) * 3600);
}
// the laws read on NASA's own crossings
const halves = [], pairs = [];
for (let i = 0; i + 1 < NX.length; i++) { const p = NX[i], q = NX[i + 1]; if (p.kind === q.kind) continue; halves.push(q.jd - p.jd); pairs.push(wrap(q.lon - p.lon - 180)); }
const out = { crossings: { nasa: NX.length, ssp: SX.length },
  instantSeconds: { rahu: st(dT.rahu), ketu: st(dT.ketu) }, placeArcsec: { rahu: st(dL.rahu), ketu: st(dL.ketu) },
  nasaOwn: { nextMinusThisMinus180: { mean: pairs.reduce((s, x) => s + x, 0) / pairs.length, min: Math.min(...pairs), max: Math.max(...pairs) }, halfMonthDays: { min: Math.min(...halves), max: Math.max(...halves) } } };
require('fs').writeFileSync(path.join(__dirname, 'compare-rahuketu-nasa.json'), JSON.stringify(out, null, 1));
const f = (s) => `${s.rms.toFixed(2)} / ${s.mean.toFixed(2)} / ${s.max.toFixed(2)} (${s.n})`;
console.log(`Rāhu and Ketu as crossings — NASA ${NX.length}, SSP ${SX.length}, 1950–2050, our frame; rms / mean / max`);
console.log(`  instant (s)  Rāhu ${f(out.instantSeconds.rahu)}   Ketu ${f(out.instantSeconds.ketu)}`);
console.log(`  place (″)    Rāhu ${f(out.placeArcsec.rahu)}   Ketu ${f(out.placeArcsec.ketu)}`);
console.log(`  NASA's own: next − this − 180° mean ${out.nasaOwn.nextMinusThisMinus180.mean.toFixed(4)}°, range ${out.nasaOwn.nextMinusThisMinus180.min.toFixed(3)} … ${out.nasaOwn.nextMinusThisMinus180.max.toFixed(3)}°; halves ${out.nasaOwn.halfMonthDays.min.toFixed(3)} … ${out.nasaOwn.halfMonthDays.max.toFixed(3)} d`);
