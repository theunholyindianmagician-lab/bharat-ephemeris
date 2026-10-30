'use strict';
// masses-fb.js — Guru's and Śani's masses from the 2:5 lock pulse, forward–backward on the owner's IAS15 (owner, 2026-10-27).
// Forward: our N-body from our own bīja (purnanka-bandha-tantra.js §12, the text's locks at the Kali start), Sun + Guru + Śani,
// Newtonian (the 2:5 is a Newtonian pulse), 3000 years. Measured on it with the same estimator as on the owner's sky
// (pulse.js): each mean motion, and the 2:5 amplitude on each body. Backward: Newton on the unknowns a_G, a_Ś, m_G, m_Ś until
//   n_G = the text's bhagaṇa, n_Ś = the text's bhagaṇa, A_G = the sky's, A_Ś = the sky's   (seed in Jacobi coordinates, jacobi.js)
// (four equations, four unknowns). The zero-sum m_G√a_G·A_G = m_Ś√a_Ś·A_Ś (opposite phases) is then read off our N-body, not imposed.
// Start: the masses measured from the locks this morning (masses-from-locks.json, run 8); nothing typed in.
const fs = require('fs');
const T = require('../../purnanka-bandha-tantra.js');
const IAS = require('/Users/theunholyindianmagician/Desktop/BHARAT-SOVEREIGN-ENGINE/src/physics/ias15-gauss-radau.js');
const { pulse25 } = require('./pulse.js');
const { fromJacobi } = require('./jacobi.js');
const S = T.bijaSeed(), GM = S.GMsun, D = 180 / Math.PI, C = 1577917828;
const NT = { J: 2 * Math.PI * 364220 / C, S: 2 * Math.PI * 146568 / C };            // rad/day, the text's bhagaṇas
const SKY = JSON.parse(fs.readFileSync(__dirname + '/sky-25.json', 'utf8'));          // the sky's 2:5 over 3000 years (″)
const AT = { J: SKY.jupiter.amp, S: SKY.saturn.amp };
function state(b, a, mu) {                                        // Kepler state with the bīja's angles, at semi-major axis a, μ = GM☉ + Gm
  const e = b.e, M = (b.L - b.varpi) / D; let E = M; for (let k = 0; k < 40; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const n = Math.sqrt(mu / a ** 3), xo = a * (Math.cos(E) - e), yo = a * Math.sqrt(1 - e * e) * Math.sin(E), Ed = n / (1 - e * Math.cos(E));
  const vxo = -a * Math.sin(E) * Ed, vyo = a * Math.sqrt(1 - e * e) * Math.cos(E) * Ed, w = (b.varpi - b.Om) / D, Om = b.Om / D, i = b.i / D;
  const rot = (x, y) => { const xw = x * Math.cos(w) - y * Math.sin(w), yw = x * Math.sin(w) + y * Math.cos(w); return [xw * Math.cos(Om) - yw * Math.cos(i) * Math.sin(Om), xw * Math.sin(Om) + yw * Math.cos(i) * Math.cos(Om), yw * Math.sin(i)]; };
  return { pos: rot(xo, yo), vel: rot(vxo, vyo) };
}
const YEARS = 3000, STEP = 20;
function forward(aJ, aS, gJ, gS) {
  // Jacobi seed: Guru about the Sun under GM☉ + Gm_G; Śani about the Sun–Guru barycentre under GM☉ + Gm_G + Gm_Ś
  const J = state(S.bodies.jupiter, aJ, GM + gJ), Sa = state(S.bodies.saturn, aS, GM + gJ + gS);
  const B = fromJacobi(GM, [{ gm: gJ, rel: J }, { gm: gS, rel: Sa }]);
  const far = (k) => ({ p: [1e6 + 1e3 * k, 0, 0], v: [0, 0, 0] });
  const sl = [{ p: B.P[0], v: B.V[0] }, far(1), far(2), far(3), far(4), far(5), { p: B.P[1], v: B.V[1] }, { p: B.P[2], v: B.V[2] }, far(8), far(9)];
  const days = []; for (let d = STEP; d <= YEARS * 365.25; d += STEP) days.push(d);
  const res = IAS.propagate(sl.map((s) => s.p), sl.map((s) => s.v), days, { gm: [GM, 0, 0, 0, 0, 0, gJ, gS, 0, 0], relativistic: false, lunarFigure: false, lunarTide: false, earthZonals: false, earthTides: false, sunJ2: false, figureSun: false, maxStep: 20 }).results;
  const jd = days.slice(), lon = { jupiter: [], saturn: [] };
  res.forEach((sn) => { const B = sn.bodies, s = B[0].pos; lon.jupiter.push(Math.atan2(B[6].pos[1] - s[1], B[6].pos[0] - s[0])); lon.saturn.push(Math.atan2(B[7].pos[1] - s[1], B[7].pos[0] - s[0])); });
  return pulse25(jd, lon);
}
if (require.main === module) {
  const L = require('../gurutva/masses-from-locks.json').masses;
  let p = [S.bodies.jupiter.aKepler, S.bodies.saturn.aKepler, Math.log(L.jupiter * GM), Math.log(L.saturn * GM)];
  const ev = (q) => forward(q[0], q[1], Math.exp(q[2]), Math.exp(q[3]));
  const resid = (m) => [(m.jupiter.n / NT.J - 1) * 1e5, (m.saturn.n / NT.S - 1) * 1e5, Math.log(m.jupiter.amp / AT.J), Math.log(m.saturn.amp / AT.S)];
  console.log(`targets: the text's rates; the sky's 2:5 pulse Guru ${(AT.J / 60).toFixed(3)}′, Śani ${(AT.S / 60).toFixed(3)}′`);
  let last;
  for (let it = 0; it < 10; it++) {
    const t0 = Date.now(), m0 = ev(p), r0 = resid(m0); last = { p: p.slice(), m: m0 };
    console.log(`it ${it} (${((Date.now() - t0) / 1000).toFixed(0)} s): a_G ${p[0].toFixed(6)} a_Ś ${p[1].toFixed(6)} m☉/m_G ${(GM / Math.exp(p[2])).toFixed(2)} m☉/m_Ś ${(GM / Math.exp(p[3])).toFixed(2)} | n_G ${(m0.jupiter.n / NT.J - 1).toExponential(2)} n_Ś ${(m0.saturn.n / NT.S - 1).toExponential(2)} | pulse ${(m0.jupiter.amp / 60).toFixed(3)}′ / ${(m0.saturn.amp / 60).toFixed(3)}′, phase gap ${(((m0.saturn.phase - m0.jupiter.phase + 540) % 360) - 180).toFixed(2)}°, period ${m0.periodYears.toFixed(1)} yr`);
    if (Math.max(...r0.map(Math.abs)) < 2e-4) break;
    const h = [1e-6, 1e-6, 1e-3, 1e-3], Jm = r0.map(() => new Float64Array(4));
    for (let k = 0; k < 4; k++) { const q = p.slice(); q[k] += h[k]; const rk = resid(ev(q)); for (let i = 0; i < 4; i++) Jm[i][k] = (rk[i] - r0[i]) / h[k]; }
    const A = Jm.map((row, i) => [...row, -r0[i]]);
    for (let c = 0; c < 4; c++) { let r = c; for (let k = c + 1; k < 4; k++) if (Math.abs(A[k][c]) > Math.abs(A[r][c])) r = k; [A[c], A[r]] = [A[r], A[c]]; for (let k = 0; k < 4; k++) if (k !== c) { const f = A[k][c] / A[c][c]; for (let j = c; j <= 4; j++) A[k][j] -= f * A[c][j]; } }
    const dp = A.map((r, i) => r[4] / r[i]), lim = [2e-3, 2e-3, 0.5, 0.5];
    for (let k = 0; k < 4; k++) p[k] += Math.max(-lim[k], Math.min(lim[k], dp[k]));
  }
  const gJ = Math.exp(last.p[2]), gS = Math.exp(last.p[3]), zs = { G: gJ * Math.sqrt(last.p[0]) * last.m.jupiter.amp, S: gS * Math.sqrt(last.p[1]) * last.m.saturn.amp };
  const out = { method: 'forward–backward on IAS15 from our bīja: n_G, n_Ś = the text; A_G, A_Ś = the sky over 3000 years', aJ: last.p[0], aS: last.p[1], muJ: gJ / GM, muS: gS / GM,
    invMuJ: GM / gJ, invMuS: GM / gS, ours: last.m, sky: SKY, zeroSum: { mG_sqrtaG_AG: zs.G, mS_sqrtaS_AS: zs.S, ratio: zs.S / zs.G } };
  fs.writeFileSync(__dirname + '/masses-fb.json', JSON.stringify(out, null, 1));
  console.log(`m☉/m_Guru ${out.invMuJ.toFixed(2)}, m☉/m_Śani ${out.invMuS.toFixed(2)}; zero-sum m√a·A: Guru ${zs.G.toExponential(4)}, Śani ${zs.S.toExponential(4)} (ratio ${out.zeroSum.ratio.toFixed(4)})`);
}
module.exports = { state, forward };
