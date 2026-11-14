'use strict';
/**
 * fit-terms.js — stage 2 of the bīja-mapana: the phala terms. For each graha the residual (own N-body sky − the slotted model)
 * is explained by amplitude × jyā/koṭijyā of whole-number combinations of the text's corrected means, chosen greedily (the term
 * that most lowers the residual on the training grid, kept while an interleaved validation grid keeps improving), then solved
 * jointly. Planets: heliocentric-longitude and radius terms enter through the exact geometry (their effect on the geocentric
 * longitude is the partial of Nīlakaṇṭha's construction), geocentric terms directly. Two refinement passes re-linearise.
 */
const fs = require('fs');
const SSP = require('../_roots.js').YANTRA;
const BM = require(SSP + 'bija-samskara.js'), MER = require(SSP + 'meridian.js');   // every t here is the record's own day (meridian.js RECORD_MERIDIAN_DEG, D13 rule A)
const MG = require(SSP + 'madhava-ganita.js');
const ref = require(__dirname + '/sandarbha-1850-2150.json');
if (process.env.KALA) { const K = require(__dirname + '/sandarbha-kala.json'); ref.fit.t = ref.fit.t.map((t, i) => t + K.fit[i] / 86400); }   // uniform (kāla-bīja) time
// AUG: add the owner's sky on the 4-day uniform-time grid (gurutva/sandarbha-tt.json) to the fit grid — two incommensurate
// spacings, so a term cannot hide as an alias of another (the holdout grid stays untouched)
if (process.env.AUG) { const A = require(__dirname + '/gurutva/sandarbha-tt.json'), LK = MER.RECORD_MERIDIAN_DEG / 360, st = +(process.env.AUG_STRIDE || 1);
  for (let i = 0; i < A.jdTT.length; i += st) { ref.fit.t.push(A.jdTT[i] - MER.KALI_JD0 + LK); ref.fit.lon.push([...A.lon[i], 0]); ref.fit.lat.push([...A.lat[i], 0]); } }
// DENSE: fit on the owner's sky every 2 days in uniform time (gurutva/ghana-*.json) instead — no lunar term can alias there
if (process.env.DENSE) { const LK = MER.RECORD_MERIDIAN_DEG / 360, F = { t: [], lon: [], lat: [] };
  for (let i = 0; i < 6; i++) { const g = require(__dirname + `/gurutva/ghana-${i}.json`); g.jdTT.forEach((jd, j) => { F.t.push(jd - MER.KALI_JD0 + LK); F.lon.push([...g.lon[j], 0]); F.lat.push([...g.lat[j], 0]); }); }
  const o = F.t.map((_, i) => i).sort((a, b) => F.t[a] - F.t[b]); ref.fit = { t: o.map((i) => F.t[i]), lon: o.map((i) => F.lon[i]), lat: o.map((i) => F.lat[i]) }; }
const SLOTS = process.env.SLOTS || 'bija-patra-slots.json', TERMS = process.env.TERMS || 'bija-patra-terms.json';
const P = JSON.parse(fs.readFileSync(__dirname + '/' + (process.env.FROM || SLOTS), 'utf8')).params;
const KEYS = ref.keys, KI = Object.fromEntries(KEYS.map((k, i) => [k, i]));
// aruṇa and varuṇa: their means from the owner's own series (measured elements, a0 + n·(jd − J2000), its frame), moved into this
// record's frame through the Earth: X_here = L_X − L_E + E_here, then fitted as a line in days from the window's middle.
if (!P.bahya) {
  const EL = require(require('../_roots.js').BEO + 'corpus/research/parampara-apply.json').measured.candidates['kerala+all+bija'].elements;
  const LANKA = MER.RECORD_MERIDIAN_DEG / 360, at = (e, jd) => e.a0 + e.n * (jd - 2451545);
  const fitLine = (X) => { let sx = 0, sy = 0, sxx = 0, sxy = 0, m = 0, ref0 = null;
    for (let i = 0; i < ref.fit.t.length; i += 7) { const t = ref.fit.t[i], jd = t + MER.KALI_JD0 - LANKA, cm = BM.correctedMeans(t, P);
      let y = at(EL['L_' + X], jd) - at(EL.L_E, jd) + cm.B[6]; if (ref0 === null) ref0 = y; y = ref0 + BM.wrap(y - ref0);
      const x = t - BM.BIJA_MADHYA; sx += x; sy += y; sxx += x * x; sxy += x * y; m++; }
    const n = (m * sxy - sx * sy) / (m * sxx - sx * sx), a0 = (sy - n * sx) / m; return [+BM.mod360(a0).toFixed(8), +n.toPrecision(12)]; };
  P.bahya = { Ar: fitLine('Ur'), Va: fitLine('Ne'), source: "the owner's own series, measured mean elements (L_Ur, L_Ne, L_E), via the Earth into this frame" };
  console.log('bahya', JSON.stringify(P.bahya));
}
const wrap = BM.wrap, log = (...a) => console.log(...a);
const n = ref.fit.t.length, ALL = [...Array(n).keys()];
// a well-mixed split (splitmix-style integer hash): a quasi-periodic mask would beat against the lunar frequencies
const mix = (i) => { let z = (i + 0x9e3779b9) | 0; z = Math.imul(z ^ (z >>> 16), 0x85ebca6b); z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35); return (z ^ (z >>> 16)) >>> 0; };
const isVal = (i) => mix(i) % 4 === 3;
const TRAIN = ALL.filter((i) => !isVal(i)), VAL = ALL.filter(isVal);
const RAD = 180 / MG.PI;
const keyOf = { sun: 'surya', moon: 'candra', rahu: 'rahu', mars: 'mangala', mercury: 'budha', jupiter: 'guru', venus: 'shukra', saturn: 'shani' };
const BI = Object.fromEntries(BM.BASIS.map((b, i) => [b, i]));     // D g gp F Me V E Ma J Sa kp

function cholSolve(A, b, k) {
  const L = new Float64Array(k * k);
  for (let i = 0; i < k; i++) for (let j = 0; j <= i; j++) {
    let s = A[i * k + j]; for (let m = 0; m < j; m++) s -= L[i * k + m] * L[j * k + m];
    if (i === j) { if (!(s > 0)) s = 1e-30; L[i * k + i] = Math.sqrt(s); } else L[i * k + j] = s / L[j * k + j];
  }
  const y = new Float64Array(k); for (let i = 0; i < k; i++) { let s = b[i]; for (let m = 0; m < i; m++) s -= L[i * k + m] * y[m]; y[i] = s / L[i * k + i]; }
  const x = new Float64Array(k); for (let i = k - 1; i >= 0; i--) { let s = y[i]; for (let m = i + 1; m < k; m++) s -= L[m * k + i] * x[m]; x[i] = s / L[i * k + i]; }
  return x;
}
const dot = (a, b, idx) => { let s = 0; for (const i of idx) s += a[i] * b[i]; return s; };
const rms = (r, idx) => Math.sqrt(dot(r, r, idx) / idx.length) * 60;

/** Normalise an integer vector so its first nonzero entry is positive (an argument and its negative are one term). */
const norm = (k) => { const f = k.find((x) => x !== 0); return f < 0 ? k.map((x) => -x) : k; };
const kKey = (k) => k.join(',');

/**
 * Greedy selection. cands: [{ k, kind, cols: [sinCol, cosCol] (Float64Array n) }]. y: residual (degrees, Float64Array n).
 * Returns the chosen candidates with coefficients [s, c] from a final joint solve on ALL.
 */
function greedy(cands, y, { maxTerms = 120, patience = 25, minGain = 3e-5, name = '' } = {}) {
  // incremental modified Gram–Schmidt (twice) on the TRAIN rows: stable least squares as columns are added
  const TR = Int32Array.from(TRAIN), VA = Int32Array.from(VAL), m = TR.length;
  const sub = (col, idx) => { const o = new Float64Array(idx.length); for (let j = 0; j < idx.length; j++) o[j] = col[idx[j]]; return o; };
  const yT = sub(y, TR), yV = sub(y, VA);
  const candT = cands.map((c) => c.cols.map((col) => sub(col, TR)));
  const norms = candT.map((cs) => cs.map((v) => Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1));
  const Qb = [], Rcols = [], colsAll = [], chosen = [];
  let r = Float64Array.from(yT); const qy = [];
  const used = new Set();
  const rmsArr = (a) => Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length) * 60;
  const solveCoef = () => { const k = Qb.length, x = new Float64Array(k);
    for (let i = k - 1; i >= 0; i--) { let s = qy[i]; for (let j = i + 1; j < k; j++) s -= Rcols[j][i] * x[j]; x[i] = Rcols[i][i] ? s / Rcols[i][i] : 0; } return x; };
  const valRms = () => { const x = solveCoef(); const rv = Float64Array.from(yV); for (let a = 0; a < colsAll.length; a++) { const c = colsAll[a], v = x[a]; for (let j = 0; j < VA.length; j++) rv[j] -= v * c[VA[j]]; } return rmsArr(rv); };
  let bestVal = rmsArr(yV), bestLen = 0, sinceBest = 0;
  log(`  ${name} start rms train ${rmsArr(yT).toFixed(4)}′ val ${bestVal.toFixed(4)}′`);
  const addCol = (colT, colAll) => {
    const v = Float64Array.from(colT), rc = new Float64Array(Qb.length + 1);
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < Qb.length; i++) { const q = Qb[i]; let d = 0; for (let j = 0; j < m; j++) d += q[j] * v[j]; rc[i] += d; for (let j = 0; j < m; j++) v[j] -= d * q[j]; }
    const nv = Math.sqrt(v.reduce((s, x) => s + x * x, 0)), n0 = Math.sqrt(colT.reduce((s, x) => s + x * x, 0));
    if (!(nv > 1e-9 * n0)) return false;                                   // dependent on the chosen: skip
    for (let j = 0; j < m; j++) v[j] /= nv; rc[Qb.length] = nv;
    let d = 0; for (let j = 0; j < m; j++) d += v[j] * r[j]; for (let j = 0; j < m; j++) r[j] -= d * v[j];
    Qb.push(v); Rcols.push(rc); colsAll.push(colAll); qy.push(v.reduce((s, x, j) => s + x * yT[j], 0));
    return true;
  };
  const marks = [];
  while (chosen.length < maxTerms) {
    let best = -1, bestScore = 0;
    for (let ci = 0; ci < cands.length; ci++) {
      if (used.has(ci)) continue;
      let s = 0; const cs = candT[ci];
      for (let j = 0; j < cs.length; j++) { const col = cs[j]; let d = 0; for (let i = 0; i < m; i++) d += col[i] * r[i]; d /= norms[ci][j]; s += d * d; }
      if (s > bestScore) { bestScore = s; best = ci; }
    }
    if (best < 0) break;
    used.add(best);
    let added = 0; const c = cands[best];
    for (let j = 0; j < c.cols.length; j++) if (addCol(candT[best][j], c.cols[j])) added++; else colsAll.push(null) && Qb.length;
    // keep colsAll aligned with Qb: drop the null placeholders
    for (let a = colsAll.length - 1; a >= 0; a--) if (colsAll[a] === null) colsAll.splice(a, 1);
    if (!added) continue;
    chosen.push({ ...c, nAdded: added, mask: c.cols.map((col) => colsAll.includes(col)) });
    marks.push(Qb.length);
    const v = valRms();
    if (process.env.GDEBUG) log(`    + ${c.kind} [${c.k}] val ${v.toFixed(4)}′ train ${rmsArr(r).toFixed(4)}′`);
    if (v < bestVal * (1 - minGain)) { bestVal = v; bestLen = chosen.length; sinceBest = 0; } else if (++sinceBest >= patience) break;
  }
  chosen.length = bestLen;
  // final joint solve on ALL rows with the kept columns (fresh MGS)
  const keptCols = []; for (const c of chosen) c.cols.forEach((col, j) => { if (c.mask[j]) keptCols.push(col); });
  const AL = Int32Array.from(ALL), M = AL.length, Q2 = [], R2 = [], qy2 = [], yA = sub(y, AL);
  for (const col of keptCols) {
    const v = sub(col, AL), rc = new Float64Array(Q2.length + 1);
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < Q2.length; i++) { const q = Q2[i]; let d = 0; for (let j = 0; j < M; j++) d += q[j] * v[j]; rc[i] += d; for (let j = 0; j < M; j++) v[j] -= d * q[j]; }
    const nv = Math.sqrt(v.reduce((s, x) => s + x * x, 0)); for (let j = 0; j < M; j++) v[j] /= nv || 1; rc[Q2.length] = nv;
    Q2.push(v); R2.push(rc); qy2.push(v.reduce((s, x, j) => s + x * yA[j], 0));
  }
  const k = Q2.length, x = new Float64Array(k);
  for (let i = k - 1; i >= 0; i--) { let s = qy2[i]; for (let j = i + 1; j < k; j++) s -= R2[j][i] * x[j]; x[i] = R2[i][i] ? s / R2[i][i] : 0; }
  const rr = Float64Array.from(y); keptCols.forEach((col, a) => { for (let i = 0; i < n; i++) rr[i] -= x[a] * col[i]; });
  log(`  ${name} ${chosen.length} terms → train ${rms(rr, TRAIN).toFixed(4)}′ val ${rms(rr, VAL).toFixed(4)}′`);
  let jx = 0; const res = chosen.map((c) => { const coef = c.cols.map((_, j) => (c.mask[j] ? x[jx++] : 0)); return { k: c.k, kind: c.kind, cols: c.cols, coef }; });
  res.valRms = rms(rr, VAL); return res;
}

/** Least squares on all rows by modified Gram–Schmidt (twice): cols (Float64Array n each), y → coefficients. */
function lsAll(cols, y) {
  const Q = [], R = [], qy = [];
  for (const col of cols) {
    const v = Float64Array.from(col), rc = new Float64Array(Q.length + 1);
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < Q.length; i++) { const q = Q[i]; let d = 0; for (let j = 0; j < n; j++) d += q[j] * v[j]; rc[i] += d; for (let j = 0; j < n; j++) v[j] -= d * q[j]; }
    let nv = 0; for (let j = 0; j < n; j++) nv += v[j] * v[j]; nv = Math.sqrt(nv);
    if (!(nv > 1e-10)) { Q.push(new Float64Array(n)); R.push(rc); qy.push(0); continue; }
    for (let j = 0; j < n; j++) v[j] /= nv; rc[Q.length] = nv; let d = 0; for (let j = 0; j < n; j++) d += v[j] * y[j];
    Q.push(v); R.push(rc); qy.push(d);
  }
  const k = Q.length, x = new Float64Array(k);
  for (let i = k - 1; i >= 0; i--) { let s = qy[i]; for (let j = i + 1; j < k; j++) s -= R[j][i] * x[j]; x[i] = R[i][i] ? s / R[i][i] : 0; }
  return x;
}
/** Damped Gauss–Newton (Levenberg–Marquardt) re-solve of the record's largest existing terms with the current partials (the
 *  planets' terms enter the geometry nonlinearly, so a term fitted on one linearisation needs re-tuning on the next). The step
 *  is scored on the true model (evalRms) and shortened until it helps. fields: { field: multiplier|null }. */
function refineExisting(Q, fields, Bs, y, evalRms, maxTerms = 140) {
  const items = [];
  for (const [field, mult] of Object.entries(fields)) for (const t of Q[field] || []) items.push({ t, mult, amp: Math.hypot(t.s, t.c) + Math.hypot(t.sT || 0, t.cT || 0) });
  items.sort((a, b) => b.amp - a.amp);
  const sel = items.slice(0, maxTerms), cols = [], slots = [];
  for (const it of sel) {
    const s = new Float64Array(n), c = new Float64Array(n), sT = it.t.sT || it.t.cT ? new Float64Array(n) : null, cT = sT ? new Float64Array(n) : null;
    for (let i = 0; i < n; i++) { const a = argOf(it.t.k, Bs[i]), m = it.mult ? it.mult[i] : 1, js = m * MG.jya(a), jc = m * MG.kojya(a); s[i] = js; c[i] = jc; if (sT) { sT[i] = ts[i] * js; cT[i] = ts[i] * jc; } }
    cols.push(s, c); slots.push([it.t, 's'], [it.t, 'c']); if (sT) { cols.push(sT, cT); slots.push([it.t, 'sT'], [it.t, 'cT']); }
  }
  const k = cols.length, A = new Float64Array(k * k), g = new Float64Array(k);
  for (let a = 0; a < k; a++) { const ca = cols[a]; let sy = 0; for (let i = 0; i < n; i++) sy += ca[i] * y[i]; g[a] = sy;
    for (let b = 0; b <= a; b++) { const cb = cols[b]; let sab = 0; for (let i = 0; i < n; i++) sab += ca[i] * cb[i]; A[a * k + b] = A[b * k + a] = sab; } }
  const old = slots.map(([t, f]) => t[f] || 0), base = evalRms();
  let best = { r: base, x: null, f: 0 };
  for (const lam of [1e-6, 1e-4, 1e-2]) {
    const Ad = A.slice(); for (let a = 0; a < k; a++) Ad[a * k + a] = Ad[a * k + a] * (1 + lam) + 1e-30;
    const x = cholSolve(Ad, g, k);
    for (const f of [1, 0.5, 0.25]) {
      slots.forEach(([t, fl], j) => { t[fl] = old[j] + f * x[j]; });
      const r = evalRms(); if (r < best.r) best = { r, x, f, lam };
    }
  }
  slots.forEach(([t, fl], j) => { t[fl] = +(old[j] + (best.x ? best.f * best.x[j] : 0)).toPrecision(10); });
  log(`  refine ${sel.length} terms (${k} cols): ${base.toFixed(4)}′ → ${best.r.toFixed(4)}′${best.x ? ` (λ ${best.lam}, step ${best.f})` : ' (no step helped)'}`);
  return best.r < base * 0.999;
}
/** Combination generator over named basis entries with integer ranges; normalised and de-duplicated. */
function combos(spec) {
  const names = Object.keys(spec), out = new Map();
  const rec = (i, acc) => {
    if (i === names.length) { const k = new Array(BM.BASIS.length).fill(0); names.forEach((nm, j) => { k[BI[nm]] = acc[j]; }); if (k.every((x) => !x)) return; const kk = norm(k); out.set(kKey(kk), kk); return; }
    const [lo, hi] = spec[names[i]]; for (let v = lo; v <= hi; v++) rec(i + 1, [...acc, v]);
  };
  rec(0, []); return [...out.values()];
}
const argOf = (k, B) => { let a = 0; for (let i = 0; i < k.length; i++) if (k[i]) a += k[i] * B[i]; return a; };
function trigCols(ks, Bs, mult) {                // mult: Float64Array per-sample multiplier or null
  return ks.map((k) => { const s = new Float64Array(n), c = new Float64Array(n);
    for (let i = 0; i < n; i++) { const a = argOf(k, Bs[i]), m = mult ? mult[i] : 1; s[i] = m * MG.jya(a); c[i] = m * MG.kojya(a); }
    return { k, cols: [s, c] }; });
}
const ts = ALL.map((i) => BM.bijaTime(ref.fit.t[i]).Ts);
function withPoisson(chosen, Bs, mult, kind) {   // T·jyā, T·koṭijyā for the chosen arguments
  return chosen.map((c) => { const s = new Float64Array(n), co = new Float64Array(n);
    for (let i = 0; i < n; i++) { const a = argOf(c.k, Bs[i]), m = (mult ? mult[i] : 1) * ts[i]; s[i] = m * MG.jya(a); co[i] = m * MG.kojya(a); }
    return { k: c.k, kind: kind + 'T', cols: [s, co] }; });
}
const toTerms = (chosen, kind) => {
  const map = new Map();
  for (const c of chosen) { if (c.kind !== kind && c.kind !== kind + 'T') continue; const key = kKey(c.k); const t = map.get(key) || { k: c.k, s: 0, c: 0, sT: 0, cT: 0 };
    if (c.kind === kind) { t.s += c.coef[0]; t.c += c.coef[1]; } else { t.sT += c.coef[0]; t.cT += c.coef[1]; } map.set(key, t); }
  return [...map.values()].map((t) => ({ k: t.k, s: +t.s.toPrecision(10), c: +t.c.toPrecision(10), ...(t.sT || t.cT ? { sT: +t.sT.toPrecision(10), cT: +t.cT.toPrecision(10) } : {}) }));
};
const merge = (old, add) => { const m = new Map((old || []).map((t) => [kKey(t.k), { ...t }]));
  for (const t of add) { const e = m.get(kKey(t.k)); if (e) { e.s += t.s; e.c += t.c; e.sT = (e.sT || 0) + (t.sT || 0); e.cT = (e.cT || 0) + (t.cT || 0); } else m.set(kKey(t.k), { ...t }); }
  return [...m.values()]; };

/** Drop candidates already in the record (their coefficients were solved on all rows, so the residual is orthogonal to them there
 *  and a train-only refit would only fit the split). kinds: { kind: existingTerms }. */
const fresh = (cands, kinds) => { const have = new Set(); for (const [kind, terms] of Object.entries(kinds)) for (const t of terms || []) { have.add(kind + ':' + kKey(t.k)); if (t.sT || t.cT) have.add(kind + 'T:' + kKey(t.k)); }
  return cands.filter((c) => !have.has(c.kind + ':' + kKey(c.k))); };
// ── per-sample state from the current record ───────────────────────────────────────────────
const stateOf = () => ALL.map((i) => { const t = ref.fit.t[i], cm = BM.correctedMeans(t, P), sun = BM.sunAt(cm, P); return { t, cm, sun }; });

// ── Sun ───────────────────────────────────────────────────────────────────────────────────
function fitSun() {
  const S = stateOf(); const Bs = S.map((s) => s.cm.B);
  const y = Float64Array.from(ALL, (i) => wrap(ref.fit.lon[i][KI.surya] - S[i].sun.lam));
  const ks = [...combos({ gp: [1, 5] }), ...combos({ D: [1, 2] }), new Array(BM.BASIS.length).fill(0),
    ...['Me', 'V', 'Ma', 'J', 'Sa'].flatMap((X) => combos({ E: [0, 5], [X]: [-8, 8] })), ...combos({ V: [1, 8], E: [-14, -6] }), ...combos({ J: [1, 5], Sa: [-6, 6], E: [-1, 1] })];
  const uniq = [...new Map(ks.map((k) => [kKey(norm(k)), norm(k)])).values()];
  const fund = [...combos({ gp: [1, 4] }), new Array(BM.BASIS.length).fill(0), ...combos({ D: [1, 1] })].map((k) => ({ k }));
  let cands = [...trigCols(uniq, Bs, null).map((c) => ({ ...c, kind: 'out' })), ...withPoisson(fund, Bs, null, 'out')];
  cands = fresh(cands, { out: P.sun.terms });
  let ch = greedy(cands, y, { maxTerms: 120, name: 'Sun' });
  const pc = fresh(withPoisson(ch.filter((c) => c.kind === 'out'), Bs, null, 'out'), { out: P.sun.terms }); const ch2 = greedy([...ch.map((c) => ({ k: c.k, kind: c.kind, cols: c.cols })), ...pc], y, { maxTerms: 200, name: 'Sun+T' }); if (ch2.valRms < ch.valRms) ch = ch2;
  P.sun.terms = merge(P.sun.terms, toTerms(ch, 'out'));
}

// ── Moon ──────────────────────────────────────────────────────────────────────────────────
function fitMoon() {
  for (let pass = 0; pass < 2; pass++) {
    const S = stateOf(); const Bs = S.map((s) => s.cm.B);
    const lam = S.map((s) => BM.moonAt(s.cm, P).lam);
    const y = Float64Array.from(ALL, (i) => wrap(ref.fit.lon[i][KI.candra] - lam[i]));
    const ks = combos({ D: [0, 4], g: [-6, 6], gp: [-2, 2], F: [-2, 2] }).filter((k) => k[BI.F] % 2 === 0);
    for (const k of combos({ D: [0, 2], g: [-2, 2], gp: [-1, 1], F: [-2, 2], E: [1, 1] })) ks.push(k);   // sidereal (L-type) arguments: the node term L − F
    ks.push(new Array(BM.BASIS.length).fill(0));
    for (const X of ['V', 'J', 'Ma']) for (const k of combos({ E: [-3, 3], [X]: [-3, 3] })) ks.push(k);
    for (const k of combos({ D: [0, 2], g: [-1, 1], E: [-2, 2], V: [-3, 3] })) ks.push(k);
    for (const k of combos({ g: [0, 1], E: [15, 17], V: [-19, -17] })) ks.push(k);
    for (const k of combos({ D: [0, 2], g: [-1, 1], E: [-1, 1], J: [-2, 2] })) ks.push(k);
    if (process.env.MOON_WIDE) {                                   // the wider lunar families
      for (const k of combos({ D: [0, 4], g: [-3, 3], gp: [-1, 1], F: [-4, 4] }).filter((k) => k[BI.F] % 2 === 0 && Math.abs(k[BI.F]) === 4)) ks.push(k);
      for (const k of combos({ D: [0, 3], g: [-2, 2], gp: [-2, 2], E: [-1, 1] }).filter((k) => k[BI.E] !== 0)) ks.push(k);
      for (const k of combos({ D: [0, 2], g: [-1, 1], E: [-3, 3], Ma: [-3, 3] })) ks.push(k);
      for (const k of combos({ D: [0, 2], g: [-2, 2], gp: [-1, 1], V: [-2, 2], E: [-3, 3] }).filter((k) => k[BI.V] !== 0)) ks.push(k);
      for (const k of combos({ D: [5, 6], g: [-3, 3], gp: [-1, 1] })) ks.push(k);
      // the text's even/odd epicycle (paridhi ∝ |jyā k|) has a kink, so its manda-phala carries slowly decaying odd harmonics of the
      // anomaly — 7g ≈ 1.5″, 9g ≈ 0.7″, 11g ≈ 0.4″ found on the dense grid; with their evection and variation companions
      for (const k of combos({ g: [7, 15] })) ks.push(k);
      for (const k of combos({ D: [1, 4], g: [-13, 13] }).filter((k) => Math.abs(k[BI.g]) >= 5)) ks.push(k);
      // the planets' pull on the Moon through the Sun: Venus, Jupiter, Mars with the Earth to ±4 (owner's sky, independent grid)
      for (const k of combos({ D: [0, 2], g: [-2, 2], E: [-4, 4], V: [-4, 4] }).filter((k) => k[BI.V] !== 0)) ks.push(k);
      for (const k of combos({ D: [0, 2], g: [-2, 2], E: [-4, 4], J: [-3, 3] }).filter((k) => k[BI.J] !== 0)) ks.push(k);
      for (const k of combos({ D: [0, 2], g: [-1, 1], E: [-4, 4], Ma: [-4, 4] }).filter((k) => k[BI.Ma] !== 0)) ks.push(k);
      for (const k of combos({ D: [0, 2], g: [-1, 1], E: [-3, 3], Sa: [-2, 2] }).filter((k) => k[BI.Sa] !== 0)) ks.push(k);
    }
    const uniq = [...new Map(ks.map((k) => [kKey(norm(k)), norm(k)])).values()];
    const fund = [...combos({ D: [0, 2], g: [-2, 2], gp: [-1, 1] }), new Array(BM.BASIS.length).fill(0)].map((k) => ({ k: norm(k) }));
    const fu = [...new Map(fund.map((f) => [kKey(f.k), f])).values()];
    let cands = [...trigCols(uniq, Bs, null).map((c) => ({ ...c, kind: 'out' })), ...withPoisson(fu, Bs, null, 'out')];
    cands = fresh(cands, { out: P.moon.terms });
    let ch = greedy(cands, y, { maxTerms: pass ? 80 : 260, name: `Moon pass ${pass}` });
    const pc = fresh(withPoisson(ch.filter((c) => c.kind === 'out').slice(0, 60), Bs, null, 'out'), { out: P.moon.terms }); const ch2 = greedy([...ch.map((c) => ({ k: c.k, kind: c.kind, cols: c.cols })), ...pc], y, { maxTerms: pass ? 120 : 340, name: `Moon+T pass ${pass}` }); if (ch2.valRms < ch.valRms) ch = ch2;
    P.moon.terms = merge(P.moon.terms, toTerms(ch, 'out'));
  }
  if (!process.env.SKIP_LAT) fitMoonLat();
}
function fitMoonLat() {
  const S = stateOf();
  const mo = S.map((s) => BM.moonAt(s.cm, P));
  const Bs = S.map((s, i) => { const B = s.cm.B.slice(); B[BI.F] = mo[i].lam - s.cm.c.rahu; return B; });
  const y = Float64Array.from(ALL, (i) => ref.fit.lat[i][KI.candra] - mo[i].beta);
  const ks = combos({ D: [0, 4], g: [-4, 4], gp: [-1, 1], F: [-3, 3] }).filter((k) => Math.abs(k[BI.F]) % 2 === 1);
  for (const k of combos({ D: [0, 2], g: [-1, 1], gp: [-1, 1], F: [-1, 1], E: [1, 1] })) ks.push(k);   // sidereal arguments: the sin L term
  if (process.env.MOON_WIDE) {
    for (const k of combos({ D: [0, 6], g: [-5, 5], gp: [-2, 2], F: [-3, 3] }).filter((k) => Math.abs(k[BI.F]) % 2 === 1)) ks.push(k);
    for (const k of combos({ D: [0, 3], g: [-2, 2], gp: [-1, 1], F: [-3, 3], E: [-2, 2] }).filter((k) => k[BI.E] !== 0)) ks.push(k);
    for (const k of combos({ F: [1, 1], E: [-3, 3], V: [-3, 3] })) ks.push(k);
  }
  const uniq = [...new Map(ks.map((k) => [kKey(norm(k)), norm(k)])).values()];
  let ch = greedy(fresh(trigCols(uniq, Bs, null).map((c) => ({ ...c, kind: 'out' })), { out: P.moon.latTerms }), y, { maxTerms: 320, name: 'Moon latitude' });
  // the plane's slow turning (the ecliptic of date tilts; the orbit's inclination and node drift): amplitudes ∝ T
  const z = new Array(BM.BASIS.length).fill(0), Lk = z.slice(), Fk = z.slice(); Lk[BI.D] = 1; Lk[BI.E] = 1; Fk[BI.F] = 1;
  const top = ch.filter((c) => c.kind === 'out').slice(0, 60);
  const lp = fresh(withPoisson([...top, { k: Lk }, { k: Fk }, { k: (() => { const k = z.slice(); k[BI.F] = 1; k[BI.D] = 2; return k; })() }].filter((c, i, a) => a.findIndex((d) => kKey(d.k) === kKey(c.k)) === i), Bs, null, 'out'), { out: P.moon.latTerms });
  const ch2 = greedy([...ch.map((c) => ({ k: c.k, kind: c.kind, cols: c.cols })), ...lp, ...trigCols([Lk], Bs, null).map((c) => ({ ...c, kind: 'out' }))].filter((c, i, a) => a.findIndex((d) => d.kind === c.kind && kKey(d.k) === kKey(c.k)) === i), y, { maxTerms: 400, name: 'Moon latitude+T' });
  if (ch2.valRms < ch.valRms) ch = ch2;
  P.moon.latTerms = merge(P.moon.latTerms, toTerms(ch, 'out'));
}

// ── Rāhu ──────────────────────────────────────────────────────────────────────────────────
function fitRahu() {
  const S = stateOf(); const Bs = S.map((s) => s.cm.B);
  const y = Float64Array.from(ALL, (i) => wrap(ref.fit.lon[i][KI.rahu] - BM.mod360(S[i].cm.c.rahu + BM.termSum(P.rahu.terms, Bs[i], ts[i]))));
  const ks = [new Array(BM.BASIS.length).fill(0), ...combos({ gp: [1, 3] }), ...combos({ D: [1, 2] }), ...combos({ F: [1, 2] })];
  const uniq = [...new Map(ks.map((k) => [kKey(norm(k)), norm(k)])).values()];
  const ch = greedy(fresh(trigCols(uniq, Bs, null).map((c) => ({ ...c, kind: 'out' })), { out: P.rahu.terms }), y, { maxTerms: 10, name: 'Rahu' });
  P.rahu.terms = merge(P.rahu.terms, toTerms(ch, 'out'));
}

// ── planets ───────────────────────────────────────────────────────────────────────────────
const PB = { mars: 'Ma', mercury: 'Me', jupiter: 'J', venus: 'V', saturn: 'Sa' };
function fitPlanet(p, passes = 4) {
  const key = keyOf[p], me = PB[p];
  const others = ['Me', 'V', 'E', 'Ma', 'J', 'Sa'].filter((x) => x !== me && !(x === 'Me' && p !== 'venus'));
  for (let pass = 0; pass < passes; pass++) {
    const linearise = () => { const S = stateOf(); return S.map((s) => { const cm = s.cm, Q = P[p], k = cm.c[p] - cm.c[p + 'Apogee']; const B = cm.B.slice(); B[BI.kp] = k; const x = BM.planetAt(p, cm, P, s.sun);
      const ks = s.sun.kendra, Rs = (1 + (Q.sunE || 0) * MG.kojya(ks) + (Q.sunE2 || 0) * MG.kojya(2 * ks)) * (1 + BM.termSum(Q.sunRadTerms, B, cm.Ts));
      const X = x.r * MG.kojya(x.helio) + Rs * MG.kojya(s.sun.lam), Y = x.r * MG.jya(x.helio) + Rs * MG.jya(s.sun.lam), rho2 = X * X + Y * Y;
      const ch = MG.kojya(x.helio), sh = MG.jya(x.helio);
      const cl = MG.kojya(s.sun.lam), sl = MG.jya(s.sun.lam);
      return { B, lam: x.lam, dh: x.r * (X * ch + Y * sh) / rho2, dlnr: x.r * (X * sh - Y * ch) / rho2 * RAD, dlnRs: Rs * (X * sl - Y * cl) / rho2 * RAD }; }); };
    let st = linearise();
    const yOf = (st) => Float64Array.from(ALL, (i) => wrap(ref.fit.lon[i][KI[key]] - st[i].lam));
    const modelRms = () => { let s2 = 0; for (const i of ALL) { const cm = BM.correctedMeans(ref.fit.t[i], P); const d = wrap(ref.fit.lon[i][KI[key]] - BM.planetAt(p, cm, P, BM.sunAt(cm, P)).lam); s2 += d * d; } return Math.sqrt(s2 / n) * 60; };
    if (pass > 0) for (let g = 0; g < 3; g++) {                   // damped Gauss–Newton on the existing terms, then re-linearise
      const moved = refineExisting(P[p], { helioTerms: Float64Array.from(st, (s) => s.dh), radialTerms: Float64Array.from(st, (s) => s.dlnr), geoTerms: null, sunRadTerms: Float64Array.from(st, (s) => s.dlnRs) }, st.map((s) => s.B), yOf(st), modelRms);
      st = linearise(); if (!moved) break;
    }
    const Bs = st.map((s) => s.B);
    const y = yOf(st);
    const dh = Float64Array.from(st, (s) => s.dh), dlnr = Float64Array.from(st, (s) => s.dlnr), dlnRs = Float64Array.from(st, (s) => s.dlnRs);
    const helioKs = [...combos({ kp: [1, p === 'mercury' ? 8 : 5] }), ...others.flatMap((X) => combos({ [me]: [0, 5], [X]: [-6, 6] }))];
    const radKs = [...combos({ kp: [1, 4] }), ...others.flatMap((X) => combos({ [me]: [0, 4], [X]: [-4, 4] }))];
    if (p === 'saturn' || p === 'jupiter') {                       // the pull of aruṇa and varuṇa, and their beats with Guru–Śani
      helioKs.push(...combos({ [me]: [0, 4], Ar: [-5, 5] }), ...combos({ [me]: [0, 3], Va: [-4, 4] }), ...combos({ J: [-2, 2], Sa: [-3, 3], Ar: [-2, 2] }), ...combos({ Ar: [0, 2], Va: [-3, 3], [me]: [-1, 1] }));
      radKs.push(...combos({ [me]: [0, 3], Ar: [-4, 4] }), ...combos({ [me]: [0, 2], Va: [-3, 3] }));
    }
    const sunRadKs = [...combos({ D: [1, 2] }), ...combos({ D: [1, 1], gp: [-1, 1] }), ...combos({ D: [1, 1], g: [-1, 1] }), ...combos({ E: [1, 2], V: [-3, 3] }), ...combos({ E: [1, 2], J: [-2, 2] }), ...combos({ E: [1, 2], Ma: [-2, 2] })];
    const geoKs = [new Array(BM.BASIS.length).fill(0), ...combos({ [me]: [0, 3], E: [-3, 3], kp: [-2, 2] }), ...combos({ [me]: [0, 2], E: [-2, 2], gp: [-2, 2] })];
    const u = (ks) => [...new Map(ks.map((k) => [kKey(norm(k)), norm(k)])).values()];
    const cands = [...trigCols(u(helioKs), Bs, dh).map((c) => ({ ...c, kind: 'helio' })), ...trigCols(u(radKs), Bs, dlnr).map((c) => ({ ...c, kind: 'radial' })),
      ...trigCols(u(geoKs), Bs, null).map((c) => ({ ...c, kind: 'geo' })), ...trigCols(u(sunRadKs), Bs, dlnRs).map((c) => ({ ...c, kind: 'sunRad' }))];
    const fundK = [...combos({ kp: [1, 3] })].map((k) => ({ k }));
    const fundG = [new Array(BM.BASIS.length).fill(0), ...combos({ gp: [1, 2] }), ...combos({ [me]: [1, 1], E: [-1, -1] })].map((k) => ({ k: norm(k) }));
    cands.push(...withPoisson(fundK, Bs, dh, 'helio'), ...withPoisson(fundK, Bs, dlnr, 'radial'), ...withPoisson(fundG, Bs, null, 'geo'));
    const Qx = P[p], ex = { helio: Qx.helioTerms, radial: Qx.radialTerms, geo: Qx.geoTerms, sunRad: Qx.sunRadTerms };
    let ch = greedy(fresh(cands, ex), y, { maxTerms: pass ? 80 : 260, name: `${p} pass ${pass}` });
    if (pass === 0) { const top = ch.filter((c) => !c.kind.endsWith('T')).slice(0, 60); const pc = [...withPoisson(top.filter((c) => c.kind === 'helio'), Bs, dh, 'helio'), ...withPoisson(top.filter((c) => c.kind === 'geo'), Bs, null, 'geo'), ...withPoisson(top.filter((c) => c.kind === 'radial'), Bs, dlnr, 'radial')];
      const ch2 = greedy([...ch.map((c) => ({ k: c.k, kind: c.kind, cols: c.cols })), ...fresh(pc, ex)], y, { maxTerms: 320, name: `${p}+T` }); if (ch2.valRms < ch.valRms) ch = ch2; }
    const Q = P[p];
    Q.helioTerms = merge(Q.helioTerms, toTerms(ch, 'helio')); Q.radialTerms = merge(Q.radialTerms, toTerms(ch, 'radial')); Q.geoTerms = merge(Q.geoTerms, toTerms(ch, 'geo')); Q.sunRadTerms = merge(Q.sunRadTerms, toTerms(ch, 'sunRad'));
  }
  fitPlanetLat(p);
}
function fitPlanetLat(p) {
  const key = keyOf[p], me = PB[p], D2R = MG.PI / 180;
  const latKs = [new Array(BM.BASIS.length).fill(0), ...combos({ [me]: [0, 3], E: [-3, 3], kp: [-2, 2] })];
  if (p === 'saturn' || p === 'jupiter') latKs.push(...combos({ [me]: [0, 3], [me === 'J' ? 'Sa' : 'J']: [-5, 5] }), ...combos({ [me]: [0, 2], Ar: [-3, 3] }), ...combos({ [me]: [0, 2], Va: [-2, 2] }));
  else latKs.push(...combos({ [me]: [0, 3], J: [-3, 3] }), ...combos({ [me]: [0, 3], V: [-3, 3] }));
  // the plane's own perturbations: arguments of the graha with the others (its inclination and node are pulled by them)
  const planeKs = [new Array(BM.BASIS.length).fill(0), ...combos({ kp: [1, 3] }), ...['V', 'E', 'Ma', 'J', 'Sa'].filter((x) => x !== me).flatMap((X) => combos({ [me]: [0, 4], [X]: [-5, 5] }))];
  if (p === 'saturn' || p === 'jupiter') planeKs.push(...combos({ [me]: [0, 3], Ar: [-3, 3] }), ...combos({ [me]: [0, 2], Va: [-2, 2] }));
  const u = (ks) => [...new Map(ks.map((k) => [kKey(norm(k)), norm(k)])).values()];
  const modelRms = () => { let s2 = 0; for (const i of ALL) { const cm = BM.correctedMeans(ref.fit.t[i], P); const d = ref.fit.lat[i][KI[key]] - BM.planetAt(p, cm, P, BM.sunAt(cm, P)).beta; s2 += d * d; } return Math.sqrt(s2 / n) * 60; };
  for (let pass = 0; pass < 3; pass++) {
    const lin = () => stateOf().map((s) => { const cm = s.cm, k = cm.c[p] - cm.c[p + 'Apogee']; const B = cm.B.slice(); B[BI.kp] = k; const x = BM.planetAt(p, cm, P, s.sun), q = x.r / x.rho;
      return { B, beta: x.beta, mI: q * MG.jya(x.u), mN: -q * x.ii * MG.kojya(x.u) * D2R }; });
    let st = lin();
    if (pass > 0) { const Q = P[p];
      for (let g = 0; g < 2; g++) { const moved = refineExisting(Q, { incTerms: Float64Array.from(st, (s) => s.mI), nodeTerms: Float64Array.from(st, (s) => s.mN), latTerms: null }, st.map((s) => s.B),
        Float64Array.from(ALL, (i) => ref.fit.lat[i][KI[key]] - st[i].beta), modelRms); st = lin(); if (!moved) break; } }
    const y = Float64Array.from(ALL, (i) => ref.fit.lat[i][KI[key]] - st[i].beta);
    const LB = st.map((s) => s.B), mI = Float64Array.from(st, (s) => s.mI), mN = Float64Array.from(st, (s) => s.mN);
    const ex = { out: P[p].latTerms, inc: P[p].incTerms, node: P[p].nodeTerms };
    let cands = [...trigCols(u(latKs), LB, null).map((c) => ({ ...c, kind: 'out' })), ...trigCols(u(planeKs), LB, mI).map((c) => ({ ...c, kind: 'inc' })), ...trigCols(u(planeKs), LB, mN).map((c) => ({ ...c, kind: 'node' }))];
    const z = [{ k: new Array(BM.BASIS.length).fill(0) }];
    cands.push(...withPoisson(z, LB, mI, 'inc'), ...withPoisson(z, LB, mN, 'node'));   // the plane's slow turning (rates of i and the node)
    let ch = greedy(fresh(cands, ex), y, { maxTerms: pass ? 80 : 200, name: `${p} latitude pass ${pass}` });
    if (pass === 0) { const top = ch.filter((c) => !c.kind.endsWith('T')).slice(0, 50);
      const lp = fresh([...withPoisson(top.filter((c) => c.kind === 'out'), LB, null, 'out'), ...withPoisson(top.filter((c) => c.kind === 'inc'), LB, mI, 'inc'), ...withPoisson(top.filter((c) => c.kind === 'node'), LB, mN, 'node')], ex);
      const ch2 = greedy([...ch.map((c) => ({ k: c.k, kind: c.kind, cols: c.cols })), ...lp], y, { maxTerms: 260, name: `${p} latitude+T` });
      if (ch2.valRms < ch.valRms) ch = ch2; }
    const Q = P[p];
    Q.latTerms = merge(Q.latTerms, toTerms(ch, 'out')); Q.incTerms = merge(Q.incTerms, toTerms(ch, 'inc')); Q.nodeTerms = merge(Q.nodeTerms, toTerms(ch, 'node'));
    log(`  ${p} latitude after pass ${pass}: ${modelRms().toFixed(4)}′ (model)`);
  }
}

const only = process.argv[2];
const t0 = Date.now();
if (!only || only === 'sun') fitSun();
if (!only || only === 'rahu') fitRahu();
for (const p of ['jupiter', 'saturn', 'mars', 'venus', 'mercury']) if (!only || only === p) fitPlanet(p); else if (only === p + 'lat') fitPlanetLat(p);
if (!only || only === 'moon') fitMoon();
if (only === 'moonlat') fitMoonLat();
fs.writeFileSync(__dirname + '/' + TERMS, JSON.stringify({ params: P }, null, 0));
log('terms written', ((Date.now() - t0) / 1000).toFixed(0) + 's');
