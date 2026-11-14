// periodogram of the SSP Moon's longitude residual on the dense 2-day grid (no aliasing above 4 d), then match peaks to arguments
const BM = require(require('../_roots.js').YANTRA + 'bija-samskara.js'), MER = require(require('../_roots.js').YANTRA + 'meridian.js');   // T is the record's own day (meridian.js RECORD_MERIDIAN_DEG, D13 rule A)
const P = JSON.parse(require('fs').readFileSync(__dirname + '/' + process.argv[2], 'utf8')).params;
const T = [], Y = []; for (let i = 0; i < 6; i++) { const g = require(__dirname + `/gurutva/ghana-${i}.json`); g.jdTT.forEach((jd, j) => { T.push(jd - MER.KALI_JD0 + MER.RECORD_MERIDIAN_DEG / 360); Y.push(g.lon[j][1]); }); }
const o = T.map((_, i) => i).sort((a, b) => T[a] - T[b]); const t = o.map((i) => T[i]), y0 = o.map((i) => Y[i]);
const n = t.length, r = new Float64Array(n); const rate = new Array(13).fill(0);
for (let i = 0; i < n; i++) { const cm = BM.correctedMeans(t[i], P); r[i] = BM.wrap(y0[i] - BM.moonAt(cm, P).lam) * 3600;
  if (i === 1000) { const c2 = BM.correctedMeans(t[i] + 1, P); for (let k = 0; k < 13; k++) rate[k] = BM.wrap(c2.B[k] - cm.B[k]); } }
// the grid is uniform (2 d): Goertzel-like recurrence per frequency
const t0 = t[0], dt = 2, out = [];
for (let f = 2e-6; f < 0.25; f += 3e-6) { const w = 2 * Math.PI * f * dt, cw = Math.cos(w), sw = Math.sin(w); let c = Math.cos(2 * Math.PI * f * (t[0] - t0)), s = Math.sin(2 * Math.PI * f * (t[0] - t0)), SC = 0, SS = 0;
  for (let i = 0; i < n; i++) { SC += r[i] * c; SS += r[i] * s; const c1 = c * cw - s * sw; s = s * cw + c * sw; c = c1; }
  out.push([f, 2 * Math.hypot(SC, SS) / n]); }
const peaks = out.filter((p, i) => i > 0 && i < out.length - 1 && p[1] >= out[i - 1][1] && p[1] >= out[i + 1][1]).sort((a, b) => b[1] - a[1]).slice(0, 20);
const NM = ['D', 'g', 'gp', 'F', 'Me', 'V', 'E', 'Ma', 'J', 'Sa'];
console.log('rms', Math.sqrt(r.reduce((s, x) => s + x * x, 0) / n).toFixed(2), '″; rates °/d', rate.slice(0, 10).map((v) => v.toFixed(5)).join(' '));
for (const [f, a] of peaks) {
  const deg = f * 360; let best = null;
  for (let D = 0; D <= 6; D++) for (let g = -6; g <= 6; g++) for (let gp = -4; gp <= 4; gp++) for (let F = -6; F <= 6; F += 2) for (let E = -6; E <= 6; E++) for (const [X, xr] of [[null, 0], [5, 6], [7, 6], [8, 4]]) for (let x = (X ? -xr : 0); x <= (X ? xr : 0); x++) {
    const k = [D, g, gp, F, 0, 0, E, 0, 0, 0]; if (X) k[X] = x; let v = 0; for (let q = 0; q < 10; q++) v += k[q] * rate[q];
    const d = Math.abs(Math.abs(v) - deg), cost = d * 1e4 + k.reduce((s, q) => s + Math.abs(q), 0) * 1e-3; if (!best || cost < best[0]) best = [cost, k, d]; }
  console.log(`${(1 / f).toFixed(3)} d  ${a.toFixed(3)}″  ~ ${best[1].map((v, q) => (v ? `${v > 0 ? '+' : ''}${v}${NM[q]}` : '')).join('')}  (Δ ${best[2].toExponential(1)} °/d)`);
}
