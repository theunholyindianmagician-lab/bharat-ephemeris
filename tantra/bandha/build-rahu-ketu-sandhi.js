'use strict';
/**
 * build-rahu-ketu-sandhi.js — the numbers of the two Rāhu–Ketu laws (rahu-ketu-sandhi.json), measured on this engine's own
 * crossings: the bīja tier's Moon on the Sun's path, 1850–2150 (civil time). Run: node scripts/bandha/build-rahu-ketu-sandhi.js
 */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..') + '/';
const RK = require(ROOT + 'rahu-ketu-sandhi.js'), BM = require(ROOT + 'bija-samskara.js');
const cb = JSON.parse(fs.readFileSync(ROOT + 'candra-bandha.json', 'utf8'));
const t1 = BM.BIJA_MADHYA - 1.5 * 36525 + 2, t2 = BM.BIJA_MADHYA + 1.5 * 36525 - 2;
const X = RK.crossingsBetween(t1, t2);
const w = (x) => ((((x + 180) % 360) + 360) % 360) - 180, D = Math.PI / 180;
function lsq(rows, ys) {
  const n = rows[0].length, A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => rows.reduce((s, r) => s + r[i] * r[j], 0))), b = Array.from({ length: n }, (_, i) => rows.reduce((s, r, t) => s + r[i] * ys[t], 0));
  for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) { const f = A[k][i] / A[i][i]; for (let j = i; j < n; j++) A[k][j] -= f * A[i][j]; b[k] -= f * b[i]; }
  const c = Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= A[i][j] * c[j]; c[i] = s / A[i][i]; }
  const res = ys.map((y, t) => y - rows[t].reduce((u, v, i) => u + v * c[i], 0));
  return { c, rms: Math.sqrt(res.reduce((s, r) => s + r * r, 0) / ys.length), max: Math.max(...res.map(Math.abs)) };
}
const sc = (x) => [Math.sin(x * D), Math.cos(x * D)];
// place: each crossing against its mean pāta
const ARGS = [['E2', (a) => a.E2], ['Ms', (a) => a.Ms], ['Mm', (a) => a.Mm], ['2Mm', (a) => 2 * a.Mm], ['2D-Mm', (a) => 2 * a.D - a.Mm], ['2D', (a) => 2 * a.D]];
const P1 = lsq(X.map((x) => [1, ...ARGS.flatMap(([, f]) => sc(f(x.args)))]), X.map((x) => x.offset));
// time: each half draconic month against ω (the apogee from the pāta it starts at) and 2(Sūrya − pāta)
const H = []; for (let i = 0; i + 1 < X.length; i++) if (X[i].kind !== X[i + 1].kind) H.push({ a: X[i], b: X[i + 1] });
const T1 = lsq(H.map(({ a }) => [1, ...sc(a.args.omega), ...sc(2 * a.args.omega), ...sc(a.args.E2)]), H.map(({ a, b }) => b.t - a.t));
// pair: the next crossing − this − 180°, against sin²(Sūrya − pāta) midway and ω
const P2 = lsq(H.map(({ a, b }) => { const m = (a.sun + w(b.sun - a.sun) / 2) - (a.meanRahu + w(b.meanRahu - a.meanRahu) / 2); /* the pāta LINE midway: sin² reads it at either end */ return [Math.sin(m * D) ** 2, 1, ...sc(a.args.omega)]; }), H.map(({ a, b }) => w(b.lon - a.lon - 180)));
const node = BigInt(-BigInt(cb.counts.rahu)), moon = BigInt(cb.counts.moon), regress = 180 * Number(node) / Number(moon + node);
const off = H.map(({ a, b }) => w(b.lon - a.lon - 180)), mean = off.reduce((s, x) => s + x, 0) / off.length;
const rec = {
  name: 'राहु-केतु सन्धि — the two laws of the Moon\'s crossings of the Sun\'s path, measured on this engine\'s own Moon',
  measuredOn: { tier: 'bīja (bija-samskara.js, candra-bandha)', span: '1850–2150, civil time', crossings: X.length, rahu: X.filter((x) => x.kind === 'rahu').length, ketu: X.filter((x) => x.kind === 'ketu').length },
  meanRegressionHalfDraconicDeg: regress, meanRegressionHalfDraconicText: 180 * 232238 / 57985574,
  observed: { nextMinusThisMinus180: { mean: mean, min: Math.min(...off), max: Math.max(...off) }, halfMonthDays: { min: Math.min(...H.map(({ a, b }) => b.t - a.t)), max: Math.max(...H.map(({ a, b }) => b.t - a.t)) } },
  place: { note: 'crossing − its mean pāta = Σ s·sin(arg) + c·cos(arg): E2 = 2(Sūrya − pāta), Ms the Sun\'s anomaly, Mm the Moon\'s, D = Candra − Sūrya',
    constant: P1.c[0], terms: ARGS.map(([arg], k) => ({ arg, s: P1.c[1 + 2 * k], c: P1.c[2 + 2 * k], amplitude: Math.hypot(P1.c[1 + 2 * k], P1.c[2 + 2 * k]) })), rms: P1.rms, max: P1.max },
  time: { note: 'a half draconic month (days) = T0 + sin·sin ω + cos·cos ω + sin2·sin 2ω + cos2·cos 2ω + e2s·sin E2 + e2c·cos E2, ω the Moon\'s apogee from the pāta the half starts at',
    T0: T1.c[0], sin: T1.c[1], cos: T1.c[2], sin2: T1.c[3], cos2: T1.c[4], e2s: T1.c[5], e2c: T1.c[6], amplitude: Math.hypot(T1.c[1], T1.c[2]), rms: T1.rms, max: T1.max },
  pair: { note: 'next crossing − this − 180° = sin2·sin²(Sūrya − pāta, midway) + constant + ws·sin ω + wc·cos ω', sin2: P2.c[0], constant: P2.c[1], ws: P2.c[2], wc: P2.c[3], rms: P2.rms, max: P2.max },
};
fs.writeFileSync(ROOT + 'rahu-ketu-sandhi.json', JSON.stringify(rec, null, 1) + '\n');
console.log(`${X.length} crossings 1850–2150; next − this − 180° mean ${mean.toFixed(4)}° (pāta's half-draconic regression ${regress.toFixed(5)}°), range ${rec.observed.nextMinusThisMinus180.min.toFixed(3)} … ${rec.observed.nextMinusThisMinus180.max.toFixed(3)}°`);
console.log('place:', rec.place.terms.map((q) => `${q.arg} ${q.amplitude.toFixed(4)}°`).join(', '), `rms ${P1.rms.toFixed(4)}°`);
console.log(`time: T0 ${rec.time.T0.toFixed(4)} d, ω ${rec.time.amplitude.toFixed(4)} d, rms ${T1.rms.toFixed(4)} d; halves ${rec.observed.halfMonthDays.min.toFixed(3)} … ${rec.observed.halfMonthDays.max.toFixed(3)} d`);
console.log(`pair: ${rec.pair.sin2.toFixed(4)}° sin² + ${rec.pair.constant.toFixed(4)}° + ω ${Math.hypot(rec.pair.ws, rec.pair.wc).toFixed(4)}°, rms ${P2.rms.toFixed(4)}°`);
