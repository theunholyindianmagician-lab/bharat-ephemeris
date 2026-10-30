'use strict';
// moon-fb.js — the Moon's mass and distance, forward–backward on the owner's IAS15 (owner, 2026-10-27).
// Forward: Sun + Earth + Moon from our bīja (the Earth–Moon barycentre on the Earth's orbit from the locks, the Moon about it on its
// own: mean place, apogee, node, e, i from the locks), Newtonian, 30 years. Given: μ⊕ + μ☾ = the Earth–Moon mass from the locks
// (masses-from-locks.json). Unknowns: the Moon's distance a☾ (AU) and its share q = μ☾/(μ⊕ + μ☾). Targets: the Moon's mean motion
// = the text's month (57,753,336 a mahāyuga), and the Earth's lunar wobble in its heliocentric longitude = the sky's (sky-pulses.json,
// the D-pulse, 6.460″). The text's own scale (the Moon at 64.46 Earth radii, 1 AU = 861.7 Earth radii) cannot hold the Moon under
// this mass — it would lie outside the Earth's sphere of attraction — so the distance is measured, like the mass.
const fs = require('fs');
const T = require('../../purnanka-bandha-tantra.js');
const IAS = require('/Users/theunholyindianmagician/Desktop/BHARAT-SOVEREIGN-ENGINE/src/physics/ias15-gauss-radau.js');
const { unwrap, lsq, lineFit } = require('./pulse.js');
const { state } = require('./masses-fb.js');
const S = T.bijaSeed(), GM = S.GMsun, C = 1577917828, AS = 180 / Math.PI * 3600;
const nMoonText = 2 * Math.PI * 57753336 / C;
const muEM = require('../gurutva/masses-from-locks.json').masses.earth;
const WOBBLE = JSON.parse(fs.readFileSync(__dirname + '/sky-pulses.json', 'utf8')).earthLunarWobble.amp;
function forward(aM, q, years = 30, step = 0.5) {
  const gEM = GM * muEM, gM = gEM * q, gE = gEM - gM;
  const E = state(S.bodies.earth, 1, GM + gEM), mb = S.bodies.moon;
  const M = state({ e: mb.e, L: mb.L, varpi: mb.varpi, Om: mb.Om, i: mb.i }, aM, gEM);
  const mt = GM + gEM, cm = E.pos.map((x) => gEM * x / mt), cv = E.vel.map((x) => gEM * x / mt);
  const pE = E.pos.map((x, c) => x - cm[c] - M.pos[c] * gM / gEM), vE = E.vel.map((x, c) => x - cv[c] - M.vel[c] * gM / gEM);
  const pM = E.pos.map((x, c) => x - cm[c] + M.pos[c] * gE / gEM), vM = E.vel.map((x, c) => x - cv[c] + M.vel[c] * gE / gEM);
  const far = (k) => [1e6 + 1e3 * k, 0, 0];
  const P = [cm.map((x) => -x), far(1), far(2), pE, pM, far(5), far(6), far(7), far(8), far(9)], V = [cv.map((x) => -x), [0, 0, 0], [0, 0, 0], vE, vM, [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const days = []; for (let d = step; d <= years * 365.25; d += step) days.push(d);
  const res = IAS.propagate(P, V, days, { gm: [GM, 0, 0, gE, gM, 0, 0, 0, 0, 0], relativistic: false, lunarFigure: false, lunarTide: false, earthZonals: false, earthTides: false, sunJ2: false, figureSun: false, maxStep: 0.5 }).results;
  const n = res.length, lE = new Float64Array(n), lM = new Float64Array(n), tc = Float64Array.from(days, (d) => d / 36525);
  res.forEach((r, k) => { const B = r.bodies, s = B[0].pos, e = B[3].pos, m = B[4].pos; lE[k] = Math.atan2(e[1] - s[1], e[0] - s[0]); lM[k] = Math.atan2(m[1] - e[1], m[0] - e[0]); });
  const LE = unwrap(lE), LM = unwrap(lM), fE = lineFit(tc, LE), fM = lineFit(tc, LM);
  const mE = (i) => fE.a + fE.b * tc[i], mM = (i) => fM.a + fM.b * tc[i], Dd = (i) => mM(i) - mE(i) - Math.PI;
  const cols = [(i) => 1, (i) => tc[i]]; for (let k = 1; k <= 4; k++) cols.push((i) => Math.cos(k * mE(i)), (i) => Math.sin(k * mE(i)));
  for (let p = 1; p <= 2; p++) cols.push((i) => Math.cos(p * Dd(i)), (i) => Math.sin(p * Dd(i)));
  const x = lsq(n, LE, cols), g = cols.length - 4;
  return { nMoon: fM.b / 36525, wobble: Math.hypot(x[g], x[g + 1]) * AS, wobblePhase: Math.atan2(x[g], x[g + 1]) * 180 / Math.PI };
}
if (require.main === module) {
  // start: Kepler on the text's month under the locks' Earth–Moon mass; the wobble's share from its first-order size (q·a☾ rad)
  let aM = Math.cbrt(GM * muEM / nMoonText ** 2), q = WOBBLE / AS / aM;
  console.log(`targets: the text's month; the sky's lunar wobble ${WOBBLE.toFixed(4)}″. Given μ⊕+μ☾ = 1/${(1 / muEM).toFixed(1)}`);
  for (let it = 0; it < 8; it++) {
    const m = forward(aM, q), r = [m.nMoon / nMoonText - 1, m.wobble / WOBBLE - 1];
    console.log(`it ${it}: a☾ ${aM.toExponential(6)} AU (${(aM * 149597870.7).toFixed(1)} km), μ☾/(μ⊕+μ☾) ${q.toFixed(6)} | n☾ ${r[0].toExponential(2)}, wobble ${m.wobble.toFixed(4)}″ (phase ${m.wobblePhase.toFixed(2)}°)`);
    if (Math.abs(r[0]) < 1e-9 && Math.abs(r[1]) < 1e-5) { fs.writeFileSync(__dirname + '/moon-fb.json', JSON.stringify({ aMoonAU: aM, q, muEM, muMoon: muEM * q, muEarth: muEM * (1 - q), measured: m }, null, 1)); break; }
    aM *= Math.pow(m.nMoon / nMoonText, 2 / 3); q /= 1 + r[1];
    if (it === 7) fs.writeFileSync(__dirname + '/moon-fb.json', JSON.stringify({ aMoonAU: aM, q, muEM, muMoon: muEM * q, muEarth: muEM * (1 - q), measured: m, converged: false }, null, 1));
  }
}
module.exports = { forward };
