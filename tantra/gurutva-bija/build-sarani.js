'use strict';
/**
 * build-sarani.js — गुरुत्व-सारणी: the shastra-patha technique's table. The bīja-corrected starting state (kaksha-bija.json) is
 * integrated over the whole window by the owner's Gauss–Radau method (in ten-year legs, states every quarter day), reduced to the
 * sky exactly as the orbit determination reduced it (light-time, the Sun's bending, aberration, the frame's measured turn, the
 * Moon's measured vṛddhi), and stored per graha as segments of cosine-multiple polynomials (the polynomial whose value at cos θ is
 * cos nθ): c0, c1 in 64-bit, the rest in 32-bit. Rāhu: the mean of the integrated Moon's own node, measured.
 * Usage: node build-sarani.js <out-dir>
 */
const fs = require('fs');
const path = require('path');
const K = require('./kaksha.js');
const rec = JSON.parse(fs.readFileSync(path.join(__dirname, 'kaksha-bija.json'), 'utf8'));
const OUT = process.argv[2] || path.join(__dirname, 'sarani');
fs.mkdirSync(OUT, { recursive: true });

const base = K.seed(), st = K.applyBija(base, Float64Array.from(rec.p)), fr = rec.frame;
const DT = 0.25, LEG = 3652.5;
const BODIES = K.SKY;                                                  // surya candra mangala budha guru shukra shani
const SEG = { surya: [32, 12], candra: [8, 14], mangala: [16, 12], budha: [8, 12], guru: [32, 11], shukra: [16, 12], shani: [32, 11] };   // days, coefficients

/** Integrate from the epoch to `days` (±) in legs, calling visit(jdTT, sample) at every DT. */
function sweep(days, visit) {
  const sign = Math.sign(days); let pos = st.pos, vel = st.vel, done = 0;
  visit(K.EPOCH_JD, null, pos, vel);
  while (done < Math.abs(days) - 1e-9) {
    const leg = Math.min(LEG, Math.abs(days) - done), S = K.integrate(pos, vel, sign * leg, { sample: DT });
    for (let i = 1; i < S.length; i++) visit(K.EPOCH_JD + sign * (done + Math.abs(S[i].t)), S[i]);
    const last = S[S.length - 1];
    pos = Array.from({ length: K.NBOD }, (_, b) => Array.from(last.x.subarray(3 * b, 3 * b + 3)));
    vel = Array.from({ length: K.NBOD }, (_, b) => Array.from(last.v.subarray(3 * b, 3 * b + 3)));
    done += leg; process.stdout.write(`\r  ${sign > 0 ? 'forward' : 'backward'} ${(done / 365.25).toFixed(0)} y   `);
  }
  process.stdout.write('\n');
}
const N = Math.round((K.JD1 - K.JD0) / DT) + 1, i0 = Math.round((K.EPOCH_JD - K.JD0) / DT);
const LAM = BODIES.map(() => new Float64Array(N)), BET = BODIES.map(() => new Float64Array(N)), NODE = new Float64Array(N);
// Guru and Śani: the partials of the geocentric place on the heliocentric longitude, ln-distance and latitude (for their phala)
const PHALA = { guru: 4, shani: 6 }, PART = {}; for (const k of Object.keys(PHALA)) PART[k] = { h: new Float32Array(N), r: new Float32Array(N), b: new Float32Array(N) };
const ecl = (v) => base.frame.toEcl(v);
function record(jd, s, pos, vel) {
  const i = Math.round((jd - K.JD0) / DT); if (i < 0 || i >= N) return;
  if (!s) { const x = new Float64Array(3 * K.NBOD), v = new Float64Array(3 * K.NBOD); for (let b = 0; b < K.NBOD; b++) for (let k = 0; k < 3; k++) { x[3 * b + k] = pos[b][k]; v[3 * b + k] = vel[b][k]; } s = { x, v }; }
  const T = (jd - K.EPOCH_JD) / 36525, th = [0, 1, 2].map((c) => fr[3 * c] + fr[3 * c + 1] * T + fr[3 * c + 2] * T * T);
  BODIES.forEach((k, j) => {
    let [l, b] = K.skyOf(s, K.BODY_OF[k], base.frame);
    const cl = Math.cos(l * K.D2R), sl = Math.sin(l * K.D2R), cb = Math.cos(b * K.D2R), sb = Math.sin(b * K.D2R);
    let dl = th[2] * cb - sb * (th[0] * cl + th[1] * sl); const db = th[0] * sl - th[1] * cl;
    if (j === 1 && fr.length > 9) dl += ((fr[9] || 0) * T * T + (fr[10] || 0) * T * T * T) * cb;
    dl += (fr[11] || 0) * T * T * T * cb;
    LAM[j][i] = l + dl / cb / 3600; BET[j][i] = b + db / 3600;
  });
  for (const [k, j] of Object.entries(PHALA)) {
    const bi = K.BODY_OF[k], hb = ecl([0, 1, 2].map((c) => s.x[3 * bi + c] - s.x[c])), gv = ecl([0, 1, 2].map((c) => s.x[3 * bi + c] - s.x[9 + c]));
    const h = Math.atan2(hb[1], hb[0]), r = Math.hypot(hb[0], hb[1]), X = gv[0], Y = gv[1], rho2 = X * X + Y * Y, ch = Math.cos(h), sh = Math.sin(h);
    PART[k].h[i] = r * (X * ch + Y * sh) / rho2; PART[k].r[i] = r * (X * sh - Y * ch) / rho2 * K.R2D; PART[k].b[i] = Math.hypot(...hb) / Math.hypot(...gv);
  }
  // the Moon's own node (geocentric orbit, text ecliptic), turned by the frame's z-angle
  const r = ecl([s.x[12] - s.x[9], s.x[13] - s.x[10], s.x[14] - s.x[11]]), v = ecl([s.v[12] - s.v[9], s.v[13] - s.v[10], s.v[14] - s.v[11]]);
  const h = [r[1] * v[2] - r[2] * v[1], r[2] * v[0] - r[0] * v[2], r[0] * v[1] - r[1] * v[0]];
  NODE[i] = Math.atan2(h[0], -h[1]) * K.R2D + (th[2] + (fr[11] || 0) * T * T * T) / 3600;
}
const t0 = Date.now();
sweep(K.JD0 - K.EPOCH_JD, record);
sweep(K.JD1 - K.EPOCH_JD, record);
console.log('integrated', ((Date.now() - t0) / 1000).toFixed(0), 's');

// Guru and Śani: the pull of aruṇa and varuṇa that circles cannot carry — a smooth correction of the heliocentric longitude,
// ln-distance and latitude in time (polynomials T_k of the window's time, degree PD), measured through the partials against the
// owner's sky every 4 days
const PD = 48, refTT = require('./sandarbha-tt.json'), xOf = (q) => 2 * q / (N - 1) - 1;
const cheb = (x, m) => { const T = new Float64Array(m); T[0] = 1; if (m > 1) T[1] = x; for (let k = 2; k < m; k++) T[k] = 2 * x * T[k - 1] - T[k - 2]; return T; };
function lsq(rows, y, m) {
  const A = new Float64Array(m * m), g = new Float64Array(m);
  rows.forEach((r, q) => { for (let a = 0; a < m; a++) { g[a] += r[a] * y[q]; for (let b = 0; b <= a; b++) A[a * m + b] += r[a] * r[b]; } });
  for (let a = 0; a < m; a++) { for (let b = a + 1; b < m; b++) A[a * m + b] = A[b * m + a]; A[a * m + a] *= 1 + 1e-12; }
  const L = new Float64Array(m * m);
  for (let a = 0; a < m; a++) for (let b = 0; b <= a; b++) { let v = A[a * m + b]; for (let k = 0; k < b; k++) v -= L[a * m + k] * L[b * m + k]; L[a * m + b] = a === b ? Math.sqrt(Math.max(v, 1e-300)) : v / L[b * m + b]; }
  const z = new Float64Array(m); for (let a = 0; a < m; a++) { let v = g[a]; for (let k = 0; k < a; k++) v -= L[a * m + k] * z[k]; z[a] = v / L[a * m + a]; }
  const c = new Float64Array(m); for (let a = m - 1; a >= 0; a--) { let v = z[a]; for (let k = a + 1; k < m; k++) v -= L[k * m + a] * c[k]; c[a] = v / L[a * m + a]; }
  return c;
}
const PHALA_REC = {};
for (const [k, j] of Object.entries(PHALA)) {
  const kr = refTT.keys.indexOf(k), rowsL = [], yL = [], rowsB = [], yB = [];
  refTT.jdTT.forEach((jd, q) => { const i = Math.round((jd - K.JD0) / DT); if (i < 0 || i >= N) return; const T = cheb(xOf(i), PD);
    const rl = (((refTT.lon[q][kr] - LAM[j][i]) % 360) + 540) % 360 - 180, rb = refTT.lat[q][kr] - BET[j][i];
    rowsL.push([...T.map((v) => v * PART[k].h[i]), ...T.map((v) => v * PART[k].r[i])]); yL.push(rl); rowsB.push(T.map((v) => v * PART[k].b[i])); yB.push(rb); });
  const cL = lsq(rowsL, yL, 2 * PD), cB = lsq(rowsB, yB, PD);
  let before = 0, after = 0; rowsL.forEach((r, q) => { let v = 0; for (let a = 0; a < 2 * PD; a++) v += r[a] * cL[a]; before += yL[q] ** 2; after += (yL[q] - v) ** 2; });
  for (let i = 0; i < N; i++) { const T = cheb(xOf(i), PD); let dh = 0, dr = 0, db = 0; for (let a = 0; a < PD; a++) { dh += cL[a] * T[a]; dr += cL[PD + a] * T[a]; db += cB[a] * T[a]; }
    LAM[j][i] += PART[k].h[i] * dh + PART[k].r[i] * dr; BET[j][i] += PART[k].b[i] * db; }
  PHALA_REC[k] = { about: 'heliocentric longitude (deg), ln-distance and latitude (deg) corrections as polynomials T_k of x = 2(jd − JD0)/(JD1 − JD0) − 1', degree: PD, helio: Array.from(cL.slice(0, PD)), lnr: Array.from(cL.slice(PD)), lat: Array.from(cB) };
  console.log(`  ${k} phala: ${(Math.sqrt(before / yL.length) * 3600).toFixed(2)}″ → ${(Math.sqrt(after / yL.length) * 3600).toFixed(2)}″ (on the 4-day grid)`);
}

// unwrap longitudes
const unwrap = (a) => { for (let i = 1; i < a.length; i++) { let d = a[i] - a[i - 1]; d -= 360 * Math.round(d / 360); a[i] = a[i - 1] + d; } };
LAM.forEach(unwrap); unwrap(NODE);

/** Least squares cosine-multiple fit on one segment of uniform samples; returns coefficients and the worst sample error. */
function fitSeg(y, a, n, m) {
  const xs = [], rows = [];
  for (let q = 0; q < n; q++) { const x = -1 + 2 * q / (n - 1), T = new Float64Array(m); T[0] = 1; if (m > 1) T[1] = x; for (let k = 2; k < m; k++) T[k] = 2 * x * T[k - 1] - T[k - 2]; xs.push(x); rows.push(T); }
  const A = new Float64Array(m * m), g = new Float64Array(m);
  for (let q = 0; q < n; q++) { const T = rows[q], v = y[a + q]; for (let r = 0; r < m; r++) { g[r] += T[r] * v; for (let c = 0; c <= r; c++) A[r * m + c] += T[r] * T[c]; } }
  for (let r = 0; r < m; r++) for (let c = r + 1; c < m; c++) A[r * m + c] = A[c * m + r];
  const L = new Float64Array(m * m);
  for (let r = 0; r < m; r++) for (let c = 0; c <= r; c++) { let s = A[r * m + c]; for (let k = 0; k < c; k++) s -= L[r * m + k] * L[c * m + k]; L[r * m + c] = r === c ? Math.sqrt(s) : s / L[c * m + c]; }
  const z = new Float64Array(m); for (let r = 0; r < m; r++) { let s = g[r]; for (let k = 0; k < r; k++) s -= L[r * m + k] * z[k]; z[r] = s / L[r * m + r]; }
  const c = new Float64Array(m); for (let r = m - 1; r >= 0; r--) { let s = z[r]; for (let k = r + 1; k < m; k++) s -= L[k * m + r] * c[k]; c[r] = s / L[r * m + r]; }
  let worst = 0; for (let q = 0; q < n; q++) { let v = 0; for (let k = 0; k < m; k++) v += c[k] * rows[q][k]; worst = Math.max(worst, Math.abs(v - y[a + q])); }
  return { c, worst };
}
const header = { name: 'गुरुत्व-सारणी — the shastra-patha technique: the owner\'s gravity integrated from the text\'s seeds, corrected by the bīja of the starting states',
  window: { fromJDTT: K.JD0, toJDTT: K.JD1 }, epochJDTT: K.EPOCH_JD, timeScale: 'uniform (TT); civil times move onto it by the kāla-bīja',
  bodies: {}, layout: 'per body: lon then lat segments; per segment c0, c1 as float64, then the rest as float32', orbit: { stage: rec.stage, rmsArcsec: rec.rmsArcsec },
  grid: { JD0: K.JD0, DT, N },
  kala: JSON.parse(fs.readFileSync('/Users/theunholyindianmagician/Projects/surya-siddhanta-purnanka-engine/bija-patra.json', 'utf8')).params.kala,
  kalaAbout: 'the civil-day lag (seconds) on half-year knots, the same observation record the SSP bīja tier carries; civil ahargaṇa t → uniform t + lag/86400' };
header.phala = PHALA_REC;
const chunks = []; let off = 0;
BODIES.forEach((k, j) => {
  const [len, m] = SEG[k], per = Math.round(len / DT), nseg = Math.ceil((N - 1) / per);
  let worst = [0, 0];
  const part = Buffer.alloc(nseg * 2 * (16 + 4 * (m - 2)));
  let o = 0;
  for (const [ci, Y] of [[0, LAM[j]], [1, BET[j]]]) for (let sg = 0; sg < nseg; sg++) {
    const a = Math.min(sg * per, N - 1 - per), f = fitSeg(Y, a, per + 1, m);
    worst[ci] = Math.max(worst[ci], f.worst);
    part.writeDoubleLE(f.c[0], o); part.writeDoubleLE(f.c[1], o + 8); o += 16;
    for (let q = 2; q < m; q++) { part.writeFloatLE(f.c[q], o); o += 4; }
  }
  header.bodies[k] = { offset: off, bytes: part.length, segmentDays: len, coefficients: m, segments: nseg, worstFitArcsec: { lon: +(worst[0] * 3600).toFixed(4), lat: +(worst[1] * 3600).toFixed(4) } };
  chunks.push(part); off += part.length;
  console.log(`  ${k}: ${nseg} segments × ${m}, worst fit ${(worst[0] * 3600).toFixed(4)}″ / ${(worst[1] * 3600).toFixed(4)}″`);
});
// Rāhu: the integrated node's mean — a cubic in centuries from the epoch, least squares over the window
{ const m = 4, A = new Float64Array(m * m), g = new Float64Array(m);
  for (let i = 0; i < N; i += 4) { const T = (K.JD0 + i * DT - K.EPOCH_JD) / 36525, p = [1, T, T * T, T * T * T]; for (let r = 0; r < m; r++) { g[r] += p[r] * NODE[i]; for (let c = 0; c < m; c++) A[r * m + c] += p[r] * p[c]; } }
  for (let c = 0; c < m; c++) for (let r = c + 1; r < m; r++) { const f = A[r * m + c] / A[c * m + c]; for (let k = c; k < m; k++) A[r * m + k] -= f * A[c * m + k]; g[r] -= f * g[c]; }
  const x = new Array(m).fill(0); for (let r = m - 1; r >= 0; r--) { let s = g[r]; for (let k = r + 1; k < m; k++) s -= A[r * m + k] * x[k]; x[r] = s / A[r * m + r]; }
  header.rahu = { meanNodeDeg: x, about: 'the integrated Moon\'s own node (its orbit\'s plane on the text ecliptic, turned by the frame), averaged by a cubic in centuries from the epoch' }; }
fs.writeFileSync(path.join(OUT, 'sarani.bin'), Buffer.concat(chunks));
fs.writeFileSync(path.join(OUT, 'sarani.json'), JSON.stringify(header, null, 1));
console.log('sarani', (off / 1048576).toFixed(2), 'MiB', ((Date.now() - t0) / 1000).toFixed(0), 's');
