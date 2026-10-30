'use strict';
// masses-from-locks.js — every planet's mass from the pulses it raises on the others (owner, 2026-10-27: "masses from the locks").
// A planet j pulls a receiver i in the lock pD, D = λ̄ⱼ − λ̄ᵢ (p = 1…4), with an amplitude in direct proportion to μⱼ = mⱼ/m☉.
// Measured the same way in two skies: the owner's N-body (BSE data/siddhanta-reference.bin, heliocentric, daily 1800–2200) and
// our lattice N-body (purnanka-gurutva-jala.js) run 400 years from the Kali start with a trial μ for every planet. Per receiver:
//   λᵢ(t) = cubic in t + Σₖ₌₁…₈ (cos, sin) kλ̄ᵢ  (its own ellipse)
//         + Σⱼ Σ (cos, sin)(a λ̄ᵢ + b λ̄ⱼ), b = 1…5, a = −b, −b ± 1  (the locks pD, a = −b, and their first order in e, pD ± λ̄)
//         [the sky only: the same with Uranus and Neptune, which are in the owner's sky and not in the text — to keep them out]
// least squares on every second day; λ̄ = the straight line through each body's own longitude. Each mass from the pure locks
// pD alone (p = 1…5; their amplitude does not depend on the eccentricities, which the text's seed fixes and the sky's differ
// from): μⱼ = μ_trial × (A_sky · A_ours)/(A_ours · A_ours), summed over every receiver and p, iterated until it holds.
const fs = require('fs');
const J = require('../../purnanka-gurutva-jala.js');
const P = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn'];
const TWO_PI = 2 * Math.PI, AS = 180 / Math.PI * 3600;

function unwrap(a) { const o = Float64Array.from(a); for (let i = 1; i < o.length; i++) { let d = o[i] - o[i - 1]; d -= TWO_PI * Math.round(d / TWO_PI); o[i] = o[i - 1] + d; } return o; }
function line(t, y) { let n = t.length, st = 0, sy = 0, stt = 0, sty = 0; for (let i = 0; i < n; i++) { st += t[i]; sy += y[i]; stt += t[i] * t[i]; sty += t[i] * y[i]; } const b = (n * sty - st * sy) / (n * stt - st * st); return [(sy - b * st) / n, b]; }
function solve(A, b) {                                  // Gaussian elimination with partial pivoting (normal equations, small)
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; } }
  const x = new Array(n).fill(0); for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; } return x;
}
/** the lock amplitudes of every pair in a sky: { [i]: { [j]: [[C, S] for p = 1…5] } } in arcseconds (the pure locks pD). */
function locks(t, lam, extra = {}) {
  const every = 2, idxs = []; for (let n = 0; n < t.length; n += every) idxs.push(n);
  const N0 = idxs.length, tc = new Float64Array(N0), mean = {}, out = {}, all = { ...lam, ...extra };
  for (let q = 0; q < N0; q++) tc[q] = (t[idxs[q]] - t[0]) / 36525 - (t[t.length - 1] - t[0]) / 73050;
  for (const k in all) { const y = Float64Array.from(idxs, (n) => all[k][n]), [a, b] = line(tc, y); mean[k] = Float64Array.from(tc, (x) => a + b * x); }
  const pert = Object.keys(all);
  for (const i of P) {
    const spec = [];                                   // column: [kind, ...] — poly q | own k | pair (j, a, b, trig)
    for (let q = 0; q <= 3; q++) spec.push(['poly', q]);
    for (let k = 1; k <= 8; k++) { spec.push(['own', k, 0]); spec.push(['own', k, 1]); }
    const pure = {};
    for (const j of pert) if (j !== i) for (let b = 1; b <= 5; b++) for (const a of [-b - 1, -b, -b + 1]) {
      if (a === -b && P.includes(j)) (pure[j] = pure[j] || [])[b - 1] = spec.length;
      spec.push(['pair', j, a, b, 0]); spec.push(['pair', j, a, b, 1]);
    }
    const m = spec.length, Nm = new Float64Array(m * m), r = new Float64Array(m), row = new Float64Array(m), yi = Float64Array.from(idxs, (n) => lam[i][n]);
    for (let q = 0; q < N0; q++) {
      for (let c = 0; c < m; c++) {
        const sp = spec[c];
        if (sp[0] === 'poly') row[c] = tc[q] ** sp[1];
        else if (sp[0] === 'own') row[c] = sp[2] ? Math.sin(sp[1] * mean[i][q]) : Math.cos(sp[1] * mean[i][q]);
        else { const arg = sp[2] * mean[i][q] + sp[3] * mean[sp[1]][q]; row[c] = sp[4] ? Math.sin(arg) : Math.cos(arg); }
      }
      const y = yi[q];
      for (let a = 0; a < m; a++) { const ra = row[a]; r[a] += ra * y; const o = a * m; for (let c = a; c < m; c++) Nm[o + c] += ra * row[c]; }
    }
    const A = []; for (let a = 0; a < m; a++) { const v = new Array(m); for (let c = 0; c < m; c++) v[c] = c >= a ? Nm[a * m + c] : Nm[c * m + a]; A.push(v); }
    const x = solve(A, Array.from(r));
    out[i] = {}; for (const j of P) if (j !== i) out[i][j] = pure[j].map((c) => [x[c] * AS, x[c + 1] * AS]);
  }
  return out;
}
function sky() {
  const b = fs.readFileSync('/Users/theunholyindianmagician/Desktop/BHARAT-SOVEREIGN-ENGINE/data/siddhanta-reference.bin'), C = 50, f = new Float64Array(b.buffer, b.byteOffset, b.length / 8), n = f.length / C;
  const col = { earth: 2, mercury: 8, venus: 11, mars: 14, jupiter: 17, saturn: 20, uranus: 23, neptune: 26 }, t = new Float64Array(n), lam = {}, extra = {};
  const K = [...P, 'uranus', 'neptune'], L = {}; for (const k of K) L[k] = new Float64Array(n);
  for (let i = 0; i < n; i++) { t[i] = f[i * C]; for (const k of K) L[k][i] = Math.atan2(f[i * C + col[k] + 1], f[i * C + col[k]]); }
  for (const k of P) lam[k] = unwrap(L[k]); extra.uranus = unwrap(L.uranus); extra.neptune = unwrap(L.neptune);
  return { t, lam, extra };
}
function ours(mu, years) {
  const S = J.system(mu), days = Math.round(years * 365.25), t = new Float64Array(days), lam = {};
  for (const k of P) lam[k] = new Float64Array(days);
  for (let d = 0; d < days; d++) { for (let s = 0; s < 60; s++) S.step(); const p = S.places(); t[d] = S.days(); for (const k of P) lam[k][d] = p[k].lon * Math.PI / 180; }
  for (const k of P) lam[k] = unwrap(lam[k]);
  return { t, lam };
}
function masses(Lsky, Lours, mu0) {
  const out = {};
  for (const j of P) { let num = 0, den = 0; for (const i of P) if (i !== j) for (let p = 0; p < 5; p++) { const [cs, ss] = Lsky[i][j][p], [co, so] = Lours[i][j][p]; num += cs * co + ss * so; den += co * co + so * so; } out[j] = mu0[j] * num / den; }
  return out;
}
if (require.main === module) {
  const t0 = Date.now(), S = sky(), Ls = locks(S.t, S.lam, S.extra);
  console.log(`the owner's sky: ${S.t.length} days, locks measured (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  // the start: the first measurement's masses (run 2 of the first fit, every planet 1e-4 before it); nothing typed in
  let mu = { mercury: 1 / 2647566.5, venus: 1 / 399783.8, earth: 1 / 333664.6, mars: 1 / 2232225.3, jupiter: 1 / 3366.2, saturn: 1 / 3495.9 };
  const runs = []; let Lo;
  for (let it = 1; it <= 8; it++) {
    const t1 = Date.now(), O = ours(mu, 400); Lo = locks(O.t, O.lam); const m = masses(Ls, Lo, mu);
    const change = Math.max(...P.map((k) => Math.abs(m[k] / mu[k] - 1)));
    runs.push({ trial: mu, measured: m }); console.log(`run ${it} (${((Date.now() - t1) / 1000).toFixed(0)} s): ` + P.map((k) => `${k} ${(1 / m[k]).toFixed(1)}`).join(', ') + `  | largest change ${(change * 100).toFixed(2)}%`);
    mu = m; if (change < 1e-3) break;
  }
  const perPair = {};
  for (const j of P) { perPair[j] = {}; for (const i of P) if (i !== j) { let num = 0, den = 0; for (let p = 0; p < 5; p++) { const [cs, ss] = Ls[i][j][p], [co, so] = Lo[i][j][p]; num += cs * co + ss * so; den += co * co + so * so; } perPair[j][i] = { invMu: 1 / (runs[runs.length - 1].trial[j] * num / den), weight: den }; } }
  fs.writeFileSync(__dirname + '/masses-from-locks.json', JSON.stringify({ method: 'pure locks pD (p = 1…5) of each perturber in every receiver; basis with pD ± λ̄ and, for the sky, Uranus and Neptune', masses: mu, inverse: Object.fromEntries(P.map((k) => [k, 1 / mu[k]])), runs, perPair, locksSky: Ls, locksOurs: Lo }, null, 1));
  console.log('each mass by receiver (1/μ, and the share of the weight):');
  for (const j of P) { const tot = Object.values(perPair[j]).reduce((s, x) => s + x.weight, 0); console.log(`  ${j.padEnd(8)} ` + Object.entries(perPair[j]).map(([i, x]) => `${i} ${x.invMu.toFixed(0)} (${(100 * x.weight / tot).toFixed(0)}%)`).join(', ')); }
}
module.exports = { sky, ours, locks, masses, P };
