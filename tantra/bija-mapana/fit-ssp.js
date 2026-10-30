'use strict';
/**
 * fit-ssp.js (= surya-siddhanta-purnanka-engine/scripts/bija-mapana.js) — बीज-मापन: measure the bīja record of the SSP engine
 * against the owner's N-body sky. Stage 1: the paramparā's slots by Levenberg–Marquardt (the asakṛt correction of every slot
 * together); stage 2: the phala terms by greedy selection (the term that most lowers the residual, one at a time, kept only while a
 * grid it is not fitted on keeps improving), then one joint least squares.
 */
const fs = require('fs');
const SSP = '/Users/theunholyindianmagician/Projects/surya-siddhanta-purnanka-engine/';
const BM = require(SSP + 'bija-samskara.js');
const MG = require(SSP + 'madhava-ganita.js');
const ref = require(__dirname + '/sandarbha-1850-2150.json');
if (process.env.KALA) { const K = require(__dirname + '/sandarbha-kala.json'); ref.fit.t = ref.fit.t.map((t, i) => t + K.fit[i] / 86400); }   // uniform (kāla-bīja) time
const SLOTS = process.env.SLOTS || 'bija-patra-slots.json';
const KEYS = ref.keys;                                       // surya candra mangala budha guru shukra shani rahu
const KI = Object.fromEntries(KEYS.map((k, i) => [k, i]));
const wrap = BM.wrap;
const log = (...a) => console.log(...a);

// ── linear algebra ─────────────────────────────────────────────────────────────────────────
function cholSolve(A, b, n) {                                 // A: n×n (Float64Array row-major), returns x or null
  const L = new Float64Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    let s = A[i * n + j]; for (let k = 0; k < j; k++) s -= L[i * n + k] * L[j * n + k];
    if (i === j) { if (!(s > 0)) return null; L[i * n + i] = Math.sqrt(s); } else L[i * n + j] = s / L[j * n + j];
  }
  const y = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i * n + k] * y[k]; y[i] = s / L[i * n + i]; }
  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= L[k * n + i] * x[k]; x[i] = s / L[i * n + i]; }
  return x;
}
const rmsOf = (r, idx) => { let s = 0, n = 0; for (const i of idx) { s += r[i] * r[i]; n++; } return Math.sqrt(s / n); };

/** Levenberg–Marquardt on residual function f(p) → Float64Array (degrees). */
function lm(f, p0, { iters = 60, name = '' } = {}) {
  let p = p0.slice(), r = f(p), cost = r.reduce((s, x) => s + x * x, 0), lam = 1e-3;
  const k = p.length, n = r.length;
  for (let it = 0; it < iters; it++) {
    const J = [];
    for (let j = 0; j < k; j++) { const h = 1e-6 * Math.max(1e-3, Math.abs(p[j])); const q = p.slice(); q[j] += h; const r2 = f(q); const col = new Float64Array(n); for (let i = 0; i < n; i++) col[i] = (r2[i] - r[i]) / h; J.push(col); }
    const A = new Float64Array(k * k), g = new Float64Array(k);
    for (let a = 0; a < k; a++) { for (let b = 0; b <= a; b++) { let s = 0; const ca = J[a], cb = J[b]; for (let i = 0; i < n; i++) s += ca[i] * cb[i]; A[a * k + b] = A[b * k + a] = s; } let s = 0; for (let i = 0; i < n; i++) s += J[a][i] * r[i]; g[a] = -s; }
    let improved = false;
    for (let tries = 0; tries < 12; tries++) {
      const Ad = A.slice(); for (let a = 0; a < k; a++) Ad[a * k + a] *= (1 + lam);
      const dx = cholSolve(Ad, g, k); if (!dx) { lam *= 10; continue; }
      const q = p.map((v, j) => v + dx[j]); const rq = f(q); const cq = rq.reduce((s, x) => s + x * x, 0);
      if (cq < cost) { const rel = (cost - cq) / cost; p = q; r = rq; cost = cq; lam = Math.max(1e-9, lam / 5); improved = rel > 1e-12; break; }
      lam *= 8;
    }
    if (!improved) break;
  }
  log(`  ${name} LM rms ${(Math.sqrt(cost / n) * 60).toFixed(4)}′`);
  return p;
}

// ── data ──────────────────────────────────────────────────────────────────────────────────
const fitN = ref.fit.t.length;
const ALL = [...Array(fitN).keys()];
const TRAIN = ALL.filter((i) => i % 4 !== 3), VAL = ALL.filter((i) => i % 4 === 3);
const refLon = (i, key) => ref.fit.lon[i][KI[key]];
const refLat = (i, key) => ref.fit.lat[i][KI[key]];

// record under construction
const P = { sun: { mean: [0, 0, 0], apogee: [0, 0], Pe: 14, Po: 13 + 40 / 60, m2: 0, terms: [] },
  moon: { mean: [0, 0, 0], apogee: [0, 0], Pe: 32, Po: 31 + 40 / 60, m2: 0, dvitiya: 0, incl: 4.5, terms: [], latTerms: [] },
  rahu: { mean: [0, 0, 0], terms: [] } };
const SS_MANDA = { mars: [75, 72], mercury: [30, 28], jupiter: [33, 32], venus: [12, 11], saturn: [49, 48] };
const SS_SIGHRA = { mars: [235, 232], mercury: [133, 132], jupiter: [70, 72], venus: [262, 260], saturn: [39, 40] };
const INNER = { mercury: true, venus: true };
for (const p of BM.PLANETS) {
  const qm = (SS_MANDA[p][0] + SS_MANDA[p][1]) / 2 / 360, sg = (SS_SIGHRA[p][0] + SS_SIGHRA[p][1]) / 2;
  P[p] = { mean: [0, 0, 0], apogee: [0, 0], node: [0, 0], q: qm, m2: 0, a: INNER[p] ? sg / 360 : 360 / sg, e: qm / 2, e2: 0, sunE: 0.0167, sunE2: 0,
    incl: { mars: 1.85, mercury: 7, jupiter: 1.3, venus: 3.4, saturn: 2.5 }[p], helioTerms: [], radialTerms: [], geoTerms: [], latTerms: [] };
}
const tOf = (i) => ref.fit.t[i];

// ── stage 1: slots ─────────────────────────────────────────────────────────────────────────
function resid(idx, model, key, which = 'lon') {
  const r = new Float64Array(idx.length);
  for (let j = 0; j < idx.length; j++) { const i = idx[j]; const v = model(tOf(i)); r[j] = which === 'lon' ? wrap(v - refLon(i, key)) : v - refLat(i, key); }
  return r;
}
const SUB = ALL.filter((i) => i % 3 === 0);                  // slots on a third of the grid (speed); terms on all of TRAIN

log('Sun slots');
{ const f = (p) => { P.sun.mean = [p[0], p[1], p[2]]; P.sun.apogee = [p[3], p[4]]; P.sun.Pe = p[5]; P.sun.Po = p[6]; P.sun.m2 = p[7];
    return resid(SUB, (t) => BM.sunAt(BM.correctedMeans(t, P), P).lam, 'surya'); };
  let p0 = [0, 0, 0, 0, 0, 14, 13.667, 0]; const r0 = f(p0); p0[0] = -r0.reduce((s, x) => s + x, 0) / r0.length;
  const p = lm(f, p0, { name: 'Sun' }); f(p); }

log('Rāhu (mean node) slots');
{ const f = (p) => { P.rahu.mean = [p[0], p[1], p[2]]; return resid(SUB, (t) => BM.correctedMeans(t, P).c.rahu, 'rahu'); };
  let p0 = [0, 0, 0]; const r0 = f(p0); p0[0] = -r0.reduce((s, x) => s + x, 0) / r0.length; f(lm(f, p0, { name: 'Rahu' })); }

log('Moon slots');
{ const f = (p) => { P.moon.mean = [p[0], p[1], p[2]]; P.moon.apogee = [p[3], p[4]]; P.moon.Pe = p[5]; P.moon.Po = p[6]; P.moon.m2 = p[7]; P.moon.dvitiya = p[8];
    return resid(SUB, (t) => BM.moonAt(BM.correctedMeans(t, P), P).lam, 'candra'); };
  let p0 = [0, 0, 0, 0, 0, 32, 31.667, 0, 0]; const r0 = f(p0); p0[0] = -r0.reduce((s, x) => s + x, 0) / r0.length;
  f(lm(f, p0, { name: 'Moon', iters: 80 })); }
{ const f = (p) => { P.moon.incl = p[0]; return resid(SUB, (t) => BM.moonAt(BM.correctedMeans(t, P), P).beta, 'candra', 'lat'); };
  f(lm(f, [4.5], { name: 'Moon latitude' })); }

for (const p of ['jupiter', 'saturn', 'mars', 'venus', 'mercury']) {
  log(p, 'slots');
  const Q = P[p];
  const model = (t) => { const cm = BM.correctedMeans(t, P); return BM.planetAt(p, cm, P, BM.sunAt(cm, P)).lam; };
  // the epoch shift first, by a scan
  let best = null;
  for (let h0 = -30; h0 <= 30; h0 += 0.5) { Q.mean = [h0, 0, 0]; const r = resid(SUB.filter((_, j) => j % 5 === 0), model, KEYS[KI[{ mars: 'mangala', mercury: 'budha', jupiter: 'guru', venus: 'shukra', shani: 'shani', saturn: 'shani' }[p]]]);
    const c = rmsOf(r, r.keys()); if (!best || c < best[1]) best = [h0, c]; }
  const key = { mars: 'mangala', mercury: 'budha', jupiter: 'guru', venus: 'shukra', saturn: 'shani' }[p];
  const f = (x) => { Q.mean = [x[0], x[1], x[2]]; Q.apogee = [x[3], x[4]]; Q.q = x[5]; Q.m2 = x[6]; Q.a = x[7]; Q.e = x[8]; Q.e2 = x[9]; Q.sunE = x[10]; Q.sunE2 = x[11];
    return resid(SUB, model, key); };
  const p0 = [best[0], 0, 0, 0, 0, Q.q, 0, Q.a, Q.e, 0, 0.0167, 0];
  f(lm(f, p0, { name: p, iters: 100 }));
  const fl = (x) => { Q.incl = x[0]; Q.node = [x[1], x[2]]; return resid(SUB, (t) => { const cm = BM.correctedMeans(t, P); return BM.planetAt(p, cm, P, BM.sunAt(cm, P)).beta; }, key, 'lat'); };
  f; fl(lm(fl, [Q.incl, 0, 0], { name: p + ' latitude' }));
}

fs.writeFileSync(__dirname + '/' + SLOTS, JSON.stringify({ params: P }, null, 1));
log('slots written');
