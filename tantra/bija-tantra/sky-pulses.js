'use strict';
// sky-pulses.js — the lock pulses in the owner's sky (BSE N-body, data/siddhanta-reference.bin: heliocentric, ecliptic J2000,
// daily 1800–2200). (1) the 2:5 of Guru and Śani, Φ = 5λ̄_Śani − 2λ̄_Guru: amplitude and phase on each, free, so the zero-sum
// m_G√a_G·A_G = m_Ś√a_Ś·A_Ś (opposite phases) is tested, not assumed. (2) the Moon's D-pulses, D = λ̄☾ − λ̄☉: the Earth's
// lunar wobble in its heliocentric longitude, and the Moon's parallactic inequality in its geocentric longitude.
const fs = require('fs');
const TWO_PI = 2 * Math.PI, AS = 180 / Math.PI * 3600;
const b = fs.readFileSync('/Users/theunholyindianmagician/Desktop/BHARAT-SOVEREIGN-ENGINE/data/siddhanta-reference.bin'), C = 50, f = new Float64Array(b.buffer, b.byteOffset, b.length / 8), n = f.length / C;
const col = { earth: 2, mercury: 8, venus: 11, mars: 14, jupiter: 17, saturn: 20, uranus: 23, neptune: 26, moonGeo: 29 };
const unwrap = (a) => { const o = Float64Array.from(a); for (let i = 1; i < o.length; i++) { let d = o[i] - o[i - 1]; d -= TWO_PI * Math.round(d / TWO_PI); o[i] = o[i - 1] + d; } return o; };
const t = new Float64Array(n), lam = {};
for (const k in col) lam[k] = new Float64Array(n);
for (let i = 0; i < n; i++) { t[i] = f[i * C] - 2451545; for (const k in col) lam[k][i] = Math.atan2(f[i * C + col[k] + 1], f[i * C + col[k]]); }
for (const k in col) lam[k] = unwrap(lam[k]);
lam.sunGeo = lam.earth.map((x) => x + Math.PI);
const tc = Float64Array.from(t, (x) => x / 36525);
function line(y) { let s = 0, sy = 0, ss = 0, sty = 0; for (let i = 0; i < n; i++) { s += tc[i]; sy += y[i]; ss += tc[i] * tc[i]; sty += tc[i] * y[i]; } const B = (n * sty - s * sy) / (n * ss - s * s); return Float64Array.from(tc, (x) => (sy - B * s) / n + B * x); }
const mean = {}; for (const k in lam) mean[k] = line(lam[k]);
function lsq(y, cols, every = 1) {          // linear least squares on the columns (functions of the sample index); returns coefficients
  const m = cols.length, N = new Float64Array(m * m), r = new Float64Array(m), row = new Float64Array(m);
  for (let i = 0; i < n; i += every) { for (let c = 0; c < m; c++) row[c] = cols[c](i); for (let a = 0; a < m; a++) { r[a] += row[a] * y[i]; for (let c = a; c < m; c++) N[a * m + c] += row[a] * row[c]; } }
  const A = []; for (let a = 0; a < m; a++) { const v = []; for (let c = 0; c < m; c++) v.push(c >= a ? N[a * m + c] : N[c * m + a]); v.push(r[a]); A.push(v); }
  for (let c = 0; c < m; c++) { let p = c; for (let q = c + 1; q < m; q++) if (Math.abs(A[q][c]) > Math.abs(A[p][c])) p = q; [A[c], A[p]] = [A[p], A[c]]; for (let q = c + 1; q < m; q++) { const g = A[q][c] / A[c][c]; for (let k = c; k <= m; k++) A[q][k] -= g * A[c][k]; } }
  const x = new Array(m).fill(0); for (let q = m - 1; q >= 0; q--) { let s = A[q][m]; for (let k = q + 1; k < m; k++) s -= A[q][k] * x[k]; x[q] = s / A[q][q]; } return x;
}
const trig = (fn) => [(i) => Math.cos(fn(i)), (i) => Math.sin(fn(i))];
const poly = [(i) => 1, (i) => tc[i]];
const own = (k, K) => { const o = []; for (let q = 1; q <= K; q++) o.push(...trig((i) => q * mean[k][i])); return o; };
const pairs = (i0, js, P) => { const o = []; for (const j of js) for (let p = 1; p <= P; p++) for (const a of [-p - 1, -p, -p + 1]) o.push(...trig((i) => a * mean[i0][i] + p * mean[j][i])); return o; };
const amp = (c, s) => ({ amp: Math.hypot(c, s) * AS, phase: Math.atan2(c, s) * 180 / Math.PI });   // c·cos + s·sin = amp·sin(arg + phase)
const out = {};
// (1) the 2:5
const PHI = (i) => 5 * mean.saturn[i] - 2 * mean.jupiter[i];
for (const k of ['jupiter', 'saturn']) {
  const other = k === 'jupiter' ? 'saturn' : 'jupiter';
  const cols = [...poly, ...own(k, 6), ...pairs(k, [other, 'uranus', 'neptune', 'mars', 'earth', 'venus', 'mercury'], 4), ...trig(PHI)];
  const x = lsq(lam[k], cols, 2), g = cols.length - 2;
  out[k] = amp(x[g], x[g + 1]);
}
const aJ = 5.2026, aS = 9.5549;   // only for printing the implied ratio; the masses come from the forward–backward
out.zeroSum = { phaseDifferenceDeg: ((out.saturn.phase - out.jupiter.phase + 540) % 360) - 180, ratioAS_AJ: out.saturn.amp / out.jupiter.amp, periodYears: 36525 / (Math.abs(5 * (mean.saturn[1] - mean.saturn[0]) - 2 * (mean.jupiter[1] - mean.jupiter[0])) / (tc[1] - tc[0]) / TWO_PI) / 100 };
// (2) the Moon's D-pulses
const D = (i) => mean.moonGeo[i] - mean.sunGeo[i];
{ const cols = [...poly, ...own('earth', 6), ...pairs('earth', ['venus', 'mars', 'jupiter', 'saturn', 'mercury'], 4), ...trig(D)];
  const x = lsq(lam.earth, cols, 1), g = cols.length - 2; out.earthLunarWobble = amp(x[g], x[g + 1]); }
{ const ARGS = [];   // the Moon: every integer combination aD + bl + cl′ + dF up to order 4 (l, l′ from the mean longitudes and a free slow apse)
  const l = (i) => mean.moonGeo[i] - (mean.moonGeo[0] + 0) , cols = [...poly];
  // the Moon's own anomaly and the Sun's, from their perigees fitted as lines (the apse line of each)
  const fitApse = (k) => { const y = lam[k], m = mean[k]; const xs = lsq(y, [...poly, ...own(k, 1)], 5); return Math.atan2(xs[3], xs[2]); };
  const SP = 0;  // placeholder (the anomalies enter through D, and through 1×λ̄ harmonics of each body below)
  for (let a = 0; a <= 4; a++) for (let p = -3; p <= 3; p++) for (let q = -2; q <= 2; q++) {
    if (a === 0 && p <= 0 && !(p === 0 && q > 0)) continue; if (Math.abs(a) + Math.abs(p) + Math.abs(q) > 4 || (a === 0 && p === 0 && q === 0)) continue;
    cols.push(...trig((i) => a * D(i) + p * (mean.moonGeo[i] - 0) + q * mean.sunGeo[i]));
  }
  const x = lsq(lam.moonGeo, cols, 1);
  // the parallactic inequality is the pure D term: find its column (a = 1, p = 0, q = 0)
  let idx = poly.length, found = null;
  for (let a = 0; a <= 4; a++) for (let p = -3; p <= 3; p++) for (let q = -2; q <= 2; q++) {
    if (a === 0 && p <= 0 && !(p === 0 && q > 0)) continue; if (Math.abs(a) + Math.abs(p) + Math.abs(q) > 4 || (a === 0 && p === 0 && q === 0)) continue;
    if (a === 1 && p === 0 && q === 0) found = idx; idx += 2;
  }
  out.moonParallactic = amp(x[found], x[found + 1]);
}
fs.writeFileSync(__dirname + '/sky-pulses.json', JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1));
