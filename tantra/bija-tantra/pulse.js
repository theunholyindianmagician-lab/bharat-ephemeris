'use strict';
// pulse.js — one estimator for the 2:5 lock pulse, used on the owner's sky and on our N-body alike (so both are read the same way).
// For Guru and Śani, each heliocentric longitude (unwrapped) over the span:
//   λ = c₀ + n·t + Σₖ₌₁…₆ (cos, sin) kλ̄  (its own ellipse)  + Σ (cos, sin)(aλ̄ + pλ̄_other), p = 1…4, a = −p, −p ± 1  (the synodic locks)
//       + (cos, sin) Φ,  Φ = 5λ̄_Śani − 2λ̄_Guru  (the 2:5)  [+ the same synodic locks with any extra bodies given]
// λ̄ is the straight line through each body's own longitude. Returns the mean motion n (rad/day), the 2:5 amplitude (″) and phase
// (A·sin(Φ + φ)), and the 2:5 period in years.
const TWO_PI = 2 * Math.PI, AS = 180 / Math.PI * 3600;
const unwrap = (a) => { const o = Float64Array.from(a); for (let i = 1; i < o.length; i++) { let d = o[i] - o[i - 1]; d -= TWO_PI * Math.round(d / TWO_PI); o[i] = o[i - 1] + d; } return o; };
function lineFit(t, y) { const n = t.length; let s = 0, sy = 0, ss = 0, sty = 0; for (let i = 0; i < n; i++) { s += t[i]; sy += y[i]; ss += t[i] * t[i]; sty += t[i] * y[i]; } const b = (n * sty - s * sy) / (n * ss - s * s); return { a: (sy - b * s) / n, b }; }
function lsq(n, y, cols) {
  const m = cols.length, N = new Float64Array(m * m), r = new Float64Array(m), row = new Float64Array(m);
  for (let i = 0; i < n; i++) { for (let c = 0; c < m; c++) row[c] = cols[c](i); for (let a = 0; a < m; a++) { r[a] += row[a] * y[i]; for (let c = a; c < m; c++) N[a * m + c] += row[a] * row[c]; } }
  const A = []; for (let a = 0; a < m; a++) { const v = []; for (let c = 0; c < m; c++) v.push(c >= a ? N[a * m + c] : N[c * m + a]); v.push(r[a]); A.push(v); }
  for (let c = 0; c < m; c++) { let p = c; for (let q = c + 1; q < m; q++) if (Math.abs(A[q][c]) > Math.abs(A[p][c])) p = q; [A[c], A[p]] = [A[p], A[c]]; for (let q = c + 1; q < m; q++) { const g = A[q][c] / A[c][c]; for (let k = c; k <= m; k++) A[q][k] -= g * A[c][k]; } }
  const x = new Array(m).fill(0); for (let q = m - 1; q >= 0; q--) { let s = A[q][m]; for (let k = q + 1; k < m; k++) s -= A[q][k] * x[k]; x[q] = s / A[q][q]; } return x;
}
/** jd: sample times (days); lon: { jupiter, saturn, [others] } heliocentric longitudes (rad, wrapped or not). */
function pulse25(jd, lon) {
  const n = jd.length, t0 = jd[Math.floor(n / 2)], tc = Float64Array.from(jd, (x) => (x - t0) / 36525), L = {}, M = {};
  for (const k in lon) { L[k] = unwrap(lon[k]); const f = lineFit(tc, L[k]); M[k] = Float64Array.from(tc, (x) => f.a + f.b * x); }
  const trig = (fn) => [(i) => Math.cos(fn(i)), (i) => Math.sin(fn(i))];
  const PHI = (i) => 5 * M.saturn[i] - 2 * M.jupiter[i], out = {};
  for (const k of ['jupiter', 'saturn']) {
    const cols = [(i) => 1, (i) => tc[i]];
    for (let q = 1; q <= 6; q++) cols.push(...trig((i) => q * M[k][i]));
    for (const j of Object.keys(L)) if (j !== k) for (let p = 1; p <= 4; p++) for (const a of [-p - 1, -p, -p + 1]) cols.push(...trig((i) => a * M[k][i] + p * M[j][i]));
    cols.push(...trig(PHI));
    const x = lsq(n, L[k], cols), g = cols.length - 2;
    out[k] = { n: x[1] / 36525, amp: Math.hypot(x[g], x[g + 1]) * AS, phase: Math.atan2(x[g], x[g + 1]) * 180 / Math.PI };
  }
  const fJ = lineFit(tc, L.jupiter).b, fS = lineFit(tc, L.saturn).b;
  out.periodYears = TWO_PI / Math.abs(5 * fS - 2 * fJ) * 100;
  return out;
}
module.exports = { pulse25, unwrap, lsq, lineFit };
