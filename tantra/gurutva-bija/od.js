'use strict';
/**
 * od.js — the bīja of the starting states (orbit determination): Levenberg–Marquardt over growing arcs around the epoch, the
 * Jacobian of the 54 state numbers by one integration each (spread over worker threads), the frame's 9 numbers analytic.
 * Usage: node od.js [stage…]  (stages: A ±2 y, B ±20 y, C ±75 y, D the whole window). Writes kaksha-bija.json after each stage.
 */
const { Worker, isMainThread, parentPort } = require('worker_threads');
const fs = require('fs');
const os = require('os');
const K = require('./kaksha.js');

// ── worker: integrate a bīja vector over a span and return the sky at the requested instants ────────────────────────────
if (!isMainThread) {
  const base = K.seed();
  parentPort.on('message', ({ id, p, span, jds }) => {
    const st = K.applyBija(base, p);
    const lo = Math.max(K.JD0, K.EPOCH_JD - span), hi = Math.min(K.JD1, K.EPOCH_JD + span);
    let back, fwd;
    try { back = K.integrate(st.pos, st.vel, lo - K.EPOCH_JD); fwd = K.integrate(st.pos, st.vel, hi - K.EPOCH_JD); }
    catch (e) { const out = new Float64Array(jds.length * K.SKY.length * 2).fill(NaN); parentPort.postMessage({ id, out }, [out.buffer]); return; }
    const byJd = new Map(); for (const s of [...back, ...fwd]) byJd.set(+(K.EPOCH_JD + s.t).toFixed(6), s);
    const out = new Float64Array(jds.length * K.SKY.length * 2);
    jds.forEach((jd, e) => { const s = byJd.get(+jd.toFixed(6)); K.SKY.forEach((k, j) => { const [l, b] = K.skyOf(s, K.BODY_OF[k], base.frame); out[(e * K.SKY.length + j) * 2] = l; out[(e * K.SKY.length + j) * 2 + 1] = b; }); });
    parentPort.postMessage({ id, out }, [out.buffer]);
  });
  return;
}

// ── main ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const ref = require('./sandarbha-tt.json');
const NW = Math.max(2, Math.min(10, os.cpus().length - 3));
const workers = Array.from({ length: NW }, () => new Worker(__filename));
let nextId = 0; const pending = new Map();
workers.forEach((w) => w.on('message', ({ id, out }) => { const r = pending.get(id); pending.delete(id); r(out); }));
let rr = 0;
const skyAt = (p, span, jds) => new Promise((res) => { const id = nextId++; pending.set(id, res); workers[rr++ % NW].postMessage({ id, p: Array.from(p), span, jds }); });

const NS = 54, NF = 12, NB = K.SKY.length;          // frame 9 (three angles × 1, T, T²) + the Moon's vṛddhi 2 (T², T³ on its longitude) + the frame's T³ about the pole
const ALLP = [...Array(NS).keys()], MOONP = [6, 7, 8, 9, 10, 11], OUTER = [...Array(12).keys()].map((j) => 42 + j);
const NOMOON = ALLP.filter((j) => !MOONP.includes(j) && !OUTER.includes(j)), INNER_ALL = ALLP.filter((j) => !OUTER.includes(j));
const W1 = K.SKY.map(() => 1), W_NOMOON = K.SKY.map((k) => (k === 'candra' ? 0 : 1)), W_MOON = K.SKY.map((k) => (k === 'candra' ? 1 : 0));
const STAGES = {
  P1: { span: 730.5, stride: 1, frame: 3, w: W_NOMOON, free: NOMOON },        // the Sun and the five, the Moon set aside
  M1: { span: 30, stride: 1, frame: 0, w: W_MOON, free: MOONP },             // the Moon alone, on growing arcs
  M2: { span: 182.625, stride: 1, frame: 0, w: W_MOON, free: MOONP },
  M3: { span: 730.5, stride: 1, frame: 0, w: W_MOON, free: MOONP },
  A: { span: 730.5, stride: 1, frame: 3, w: W1, free: INNER_ALL },
  B: { span: 7305, stride: 1, frame: 6, w: W1, free: INNER_ALL },
  C: { span: 27394, stride: 2, frame: 9, w: W1, free: ALLP },
  O: { span: 60000, stride: 2, frame: 9, w: W1, free: [...Array(24).keys()].map((j) => 30 + j) },   // Guru, Śani, aruṇa, varuṇa over the whole window
  D: { span: 60000, stride: 2, frame: 9, w: K.SKY.map((k) => (k === 'shani' ? 0.1 : 1)), free: INNER_ALL } };   // aruṇa and varuṇa held at their measured-mean seeds;
  // Śani weighted 0.1: the outer bodies' pull it carries (seeded as circles) must not bend the frame the other six share
const recFile = __dirname + '/kaksha-bija.json';
let p = fs.existsSync(recFile) ? Float64Array.from(JSON.parse(fs.readFileSync(recFile, 'utf8')).p) : new Float64Array(NS);
let fr = new Float64Array(NF); if (fs.existsSync(recFile)) (JSON.parse(fs.readFileSync(recFile, 'utf8')).frame || []).forEach((v, j) => { if (j < NF) fr[j] = v; });

function setup(stage) {
  const S = STAGES[stage], idx = [];
  ref.jdTT.forEach((jd, i) => { if (Math.abs(jd - K.EPOCH_JD) <= S.span && (Math.round((jd - K.JD0) / K.STEP) % S.stride === 0)) idx.push(i); });
  return { ...S, idx, jds: idx.map((i) => ref.jdTT[i]), T: idx.map((i) => (ref.jdTT[i] - K.EPOCH_JD) / 36525) };
}
/** Residuals (arcsec): [Δλ·cosβ, Δβ] per instant and body, after the frame (fr) — ref minus model. */
function residual(sky, ctx, frv) {
  const m = ctx.idx.length, r = new Float64Array(m * NB * 2);
  for (let e = 0; e < m; e++) {
    const i = ctx.idx[e], T = ctx.T[e];
    const th = [0, 1, 2].map((c) => frv[3 * c] + (ctx.frame > 3 ? frv[3 * c + 1] * T : 0) + (ctx.frame > 6 ? frv[3 * c + 2] * T * T : 0));
    for (let j = 0; j < NB; j++) {
      const l = sky[(e * NB + j) * 2], b = sky[(e * NB + j) * 2 + 1], cl = Math.cos(l * K.D2R), sl = Math.sin(l * K.D2R), cb = Math.cos(b * K.D2R), sb = Math.sin(b * K.D2R);
      let dl = th[2] * cb - sb * (th[0] * cl + th[1] * sl); const db = th[0] * sl - th[1] * cl;      // the frame's turn, arcsec
      if (j === 1 && ctx.frame >= 9) dl += (frv[9] * T * T + frv[10] * T * T * T) * cb;                 // the Moon's vṛddhi
      if (ctx.frame >= 9) dl += frv[11] * T * T * T * cb;                                                // the frame's T³ about the pole
      const wj = ctx.w[j];
      r[(e * NB + j) * 2] = wj * ((((ref.lon[i][j] - l + 540) % 360) - 180) * 3600 * cb - dl);
      r[(e * NB + j) * 2 + 1] = wj * ((ref.lat[i][j] - b) * 3600 - db);
    }
  }
  return r;
}
function frameCols(sky, ctx) {                       // ∂r/∂frame (= −effect), NF columns
  const m = ctx.idx.length, cols = Array.from({ length: NF }, () => new Float64Array(m * NB * 2));
  for (let e = 0; e < m; e++) { const T = ctx.T[e], pw = [1, T, T * T];
    for (let j = 0; j < NB; j++) {
      const l = sky[(e * NB + j) * 2] * K.D2R, b = sky[(e * NB + j) * 2 + 1] * K.D2R, cl = Math.cos(l), sl = Math.sin(l), cb = Math.cos(b), sb = Math.sin(b);
      const o = (e * NB + j) * 2, wj = ctx.w[j];
      for (let q = 0; q < 3; q++) { if (q >= ctx.frame / 3) break;
        cols[0 * 3 + q][o] = wj * sb * cl * pw[q]; cols[0 * 3 + q][o + 1] = -wj * sl * pw[q];          // θx
        cols[1 * 3 + q][o] = wj * sb * sl * pw[q]; cols[1 * 3 + q][o + 1] = wj * cl * pw[q];           // θy
        cols[2 * 3 + q][o] = -wj * cb * pw[q]; cols[2 * 3 + q][o + 1] = 0; }                      // θz
      if (j === 1 && ctx.frame >= 9) { cols[9][o] = -wj * T * T * cb; cols[10][o] = -wj * T * T * T * cb; }
      if (ctx.frame >= 9) cols[11][o] = -wj * T * T * T * cb;
    } }
  return cols;
}
const ss = (r) => { let s = 0; for (let i = 0; i < r.length; i++) s += r[i] * r[i]; return Number.isFinite(s) ? s : Infinity; };
function report(r, ctx, tag) {
  const m = ctx.idx.length, acc = K.SKY.map(() => [0, 0]);
  for (let e = 0; e < m; e++) for (let j = 0; j < NB; j++) { acc[j][0] += r[(e * NB + j) * 2] ** 2; acc[j][1] += r[(e * NB + j) * 2 + 1] ** 2; }
  console.log(`  ${tag}: ` + K.SKY.map((k, j) => `${k} ${Math.sqrt(acc[j][0] / m).toFixed(2)}/${Math.sqrt(acc[j][1] / m).toFixed(2)}″`).join('  '));
}
function cholSolve(A, b, k) {
  const L = new Float64Array(k * k);
  for (let i = 0; i < k; i++) for (let j = 0; j <= i; j++) { let s = A[i * k + j]; for (let q = 0; q < j; q++) s -= L[i * k + q] * L[j * k + q];
    if (i === j) { if (!(s > 0)) return null; L[i * k + i] = Math.sqrt(s); } else L[i * k + j] = s / L[j * k + j]; }
  const y = new Float64Array(k); for (let i = 0; i < k; i++) { let s = b[i]; for (let q = 0; q < i; q++) s -= L[i * k + q] * y[q]; y[i] = s / L[i * k + i]; }
  const x = new Float64Array(k); for (let i = k - 1; i >= 0; i--) { let s = y[i]; for (let q = i + 1; q < k; q++) s -= L[q * k + i] * x[q]; x[i] = s / L[i * k + i]; }
  return x;
}

async function stage(name, iters = 8) {
  const ctx = setup(name), t0 = Date.now();
  console.log(`stage ${name}: ±${(ctx.span / 365.25).toFixed(0)} y, ${ctx.idx.length} instants, ${NW} workers`);
  let sky = await skyAt(p, ctx.span, ctx.jds);
  // the frame alone first (linear)
  const fitFrame = (sky) => { const cols = frameCols(sky, ctx).slice(0, NF); const r0 = residual(sky, ctx, new Float64Array(NF));
    const k = NF, A = new Float64Array(k * k), g = new Float64Array(k);
    for (let a = 0; a < k; a++) { for (let b = 0; b <= a; b++) { let s = 0; for (let i = 0; i < r0.length; i++) s += cols[a][i] * cols[b][i]; A[a * k + b] = A[b * k + a] = s; } let s = 0; for (let i = 0; i < r0.length; i++) s += cols[a][i] * r0[i]; g[a] = -s; }
    for (let a = 0; a < k; a++) if (!A[a * k + a]) A[a * k + a] = 1;
    return cholSolve(A, g, k); };
  if (ctx.frame > 0) fr = fitFrame(sky);
  let r = residual(sky, ctx, fr), cost = ss(r), lam = 1e-3;
  report(r, ctx, 'start');
  for (let it = 0; it < iters; it++) {
    // Jacobian: one integration per state number (step 1 unit = 1e-7 relative)
    const H = 1;
    const FREE = ctx.free, NFR = ctx.frame > 0 ? NF : 0;
    const skies = await Promise.all(FREE.map((j) => { const q = Float64Array.from(p); q[j] += H; return skyAt(q, ctx.span, ctx.jds); }));
    const cols = skies.map((sk) => { const rj = residual(sk, ctx, fr); for (let i = 0; i < rj.length; i++) { rj[i] = (rj[i] - r[i]) / H; if (!Number.isFinite(rj[i])) rj[i] = 0; } return rj; });
    if (NFR) cols.push(...frameCols(sky, ctx));
    const k = FREE.length + NFR, A = new Float64Array(k * k), g = new Float64Array(k);
    for (let a = 0; a < k; a++) { const ca = cols[a]; for (let b = 0; b <= a; b++) { const cb = cols[b]; let s = 0; for (let i = 0; i < r.length; i++) s += ca[i] * cb[i]; A[a * k + b] = A[b * k + a] = s; }
      let s = 0; for (let i = 0; i < r.length; i++) s += ca[i] * r[i]; g[a] = -s; }
    for (let a = 0; a < k; a++) if (!A[a * k + a]) A[a * k + a] = 1;
    let ok = false;
    for (let tries = 0; tries < 8; tries++) {
      const Ad = A.slice(); for (let a = 0; a < k; a++) Ad[a * k + a] *= 1 + lam;
      const dx = cholSolve(Ad, g, k); if (!dx) { lam *= 10; continue; }
      let big = 0; for (let a = 0; a < FREE.length; a++) big = Math.max(big, Math.abs(dx[a]));
      const CAP = 2e6; if (big > CAP) for (let a = 0; a < k; a++) dx[a] *= CAP / big;     // a trust region: ≤ 0.3 % of any |r| or |v| per step
      const q = Float64Array.from(p); FREE.forEach((j, a) => { q[j] += dx[a]; }); const fq = Float64Array.from(fr, (v, j) => v + (NFR ? dx[FREE.length + j] : 0));
      const sk = await skyAt(q, ctx.span, ctx.jds), rq = residual(sk, ctx, fq), cq = ss(rq);
      if (cq < cost) { const gain = (cost - cq) / cost; p = q; fr = fq; sky = sk; r = rq; cost = cq; lam = Math.max(1e-9, lam / 4); ok = gain > 1e-6; break; }
      lam *= 6;
    }
    report(r, ctx, `iter ${it + 1} (λ ${lam.toExponential(0)}, ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
    fs.writeFileSync(recFile, JSON.stringify({ stage: name, p: Array.from(p), frame: Array.from(fr), frameTerms: ctx.frame, epochJD: K.EPOCH_JD, rmsArcsec: Math.sqrt(cost / r.length) }));
    if (!ok) break;
  }
}

(async () => {
  const stages = process.argv.slice(2).length ? process.argv.slice(2) : ['P1', 'M1', 'M2', 'M3', 'A', 'B', 'C', 'D'];
  for (const s of stages) await stage(s, s === 'O' ? 25 : s === 'D' || s === 'C' ? 10 : 15);
  workers.forEach((w) => w.terminate());
})();
