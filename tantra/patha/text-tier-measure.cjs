#!/usr/bin/env node
/* scripts/text-tier-measure.cjs — the joint measurement of a paramparā tier against the own series (the dṛk tier), done once,
 * the same way for both tiers: 'parameshvara' (the text tier's default) and 'kerala'.
 *
 * Owner, 2026-10-15: "Sun accurate ho gayā, ab candramā, aur phir bāki sab grah — ekdam perfectly accurate", and "text wāle tier
 * mein jo bhī improvement ho sakti hai jo hamāre pūrvajon se miss ho gaī, vo bhī karnī hai". So, on top of the paramparā's own
 * forms (the bīja on the means, Munjāla's dvitīya, the epicycle scales, Nīlakaṇṭha's placement for the planets), the terms the
 * paramparā never had, each MEASURED here and kept only if it also improves a grid it was not fitted on:
 *   the Sun's own equation in full (its harmonics, its slow change with the eccentricity) and its perturbations by the Moon,
 *   Venus, Mars, Jupiter and Saturn; the Moon's long series on D, g, g′, F and the planets; the Moon's latitude series; the
 *   true node; and for each star-planet a geocentric series and a latitude series on the six mean longitudes.
 *
 * Frame: the fit is on the NIRAYAṆA places (what the pages show) against the dṛk tier's sidereal places (Citrā-pakṣa). The
 * tier's ayanāṃśa is first rotated onto Citrā by the measured frame (the line of tier ayanāṃśa − dṛk ayanāṃśa: its constant and
 * its rate), so the sāyana places (lagna, sunrise, declinations) follow too. The places are evaluated exactly as ss-tier serves
 * them (ss-tier placesOf, planetsAt), so the record and the tier cannot disagree.
 *
 * Grids: 1820-2180 (the served span 1850-2150 inside it, the own series read there by SiddhantaTier.measurementRows), N instants on an irregular (golden-ratio) lattice so no lunar period
 * aliases; the holdout is a second irregular lattice between them. Nothing is fitted on the holdout. The true node is fitted at
 * every fourth instant (the crossing method is slow).
 *
 *   node scripts/text-tier-measure.cjs --tier parameshvara [--n 16000] [--write]
 *   node scripts/text-tier-measure.cjs --tier kerala --write
 * --write puts the candidate into corpus/research/parampara-apply.json (measured.candidates['<tier>+all+bija']); then run
 * node parampara-record.js --write. The own series is cached under the OS temp directory (it is the slow part). */
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const crypto = require('node:crypto');
const ROOT = path.join(__dirname, '..', '..', 'yantra', 'patha');
const M = require(require('../_roots.js').BEO + 'math-core.js');   // archived (BEO_ARCHIVE)
const ST = require(path.join(ROOT, 'ss-tier.js'));
const G = require(path.join(ROOT, 'ss-graha.js')).withSine('madhava');   // the measured tiers' sine
const PA = require(path.join(__dirname, 'parampara-apply.cjs'));
const REC_PATH = path.join(ROOT, 'corpus', 'research', 'parampara-apply.json');

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : d; };
const TIER = arg('--tier', 'parameshvara');
if (!['parameshvara', 'kerala'].includes(TIER)) throw new RangeError('--tier is parameshvara or kerala');
const N = Number(arg('--n', 16000));
const CANDIDATE = ST.DEFAULT_CANDIDATES[TIER];
const wrap = (d) => ((d % 360) + 540) % 360 - 180;
const mod = (a, m) => ((a % m) + m) % m;
const rad = Math.PI / 180;
const rmsOf = (a) => Math.sqrt(a.reduce((x, y) => x + y * y, 0) / a.length);
const st = (a) => ({ rmsArcsec: rmsOf(a) * 3600, maxArcsec: Math.max(...a.map(Math.abs)) * 3600, meanArcsec: a.reduce((x, y) => x + y, 0) / a.length * 3600 });
const log = (...a) => console.log(`[${((Date.now() - T0) / 1000).toFixed(0)}s]`, ...a);
const T0 = Date.now();

// ── the grids and the own series (cached) ─────────────────────────────────────────────────────────────
// the fit window 1820-2180 (the served span 1850-2150 lies 30 years inside it on each side); 1806-1820 and 2180-2194 are held out
// in time (never fitted), the own series being read there through SiddhantaTier.measurementRows (its fit window, checked against the referee)
const jdOfYear = (y) => 2451545 + (y - 2000) * 365.25;
const FROM = jdOfYear(1820), SPAN = jdOfYear(2180) - jdOfYear(1820), STEP = SPAN / N, PHI = (Math.sqrt(5) - 1) / 2, frac = (x) => x - Math.floor(x);
const fitJds = Array.from({ length: N }, (_, i) => FROM + (i + frac(0.5 + i * PHI)) * STEP);
const holdJds = Array.from({ length: N }, (_, i) => FROM + (i + frac(i * Math.SQRT2)) * STEP);   // a second irregular lattice (√2), between the fit instants
const KEYS = ['surya', 'candra', 'mangala', 'budha', 'guru', 'shukra', 'shani', 'rahu'];
const CACHE_DIR = path.join(os.tmpdir(), 'be-text-tier-cache');
fs.mkdirSync(CACHE_DIR, { recursive: true });
function cached(name, jds, fn) {
  const key = crypto.createHash('sha256').update(name + JSON.stringify(jds) + fs.readFileSync(path.join(ROOT, 'siddhanta-tier.js'))).digest('hex').slice(0, 16);
  const f = path.join(CACHE_DIR, `${name}-${key}.json`);
  if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8'));
  const out = jds.map((jd, i) => { if (i % 500 === 0) log(`  own series ${name} ${i}/${jds.length}`); return fn(jd); });
  fs.writeFileSync(f, JSON.stringify(out));
  return out;
}
const SDT = require(require('../_roots.js').BEO + 'siddhanta-tier.js');   // archived (BEO_ARCHIVE)
const drikAt = (jd) => { const r = SDT.measurementRows(jd); if (r) return r; const rows = M.tierGrahaRows(jd, 'drik'); return { sid: Object.fromEntries(rows.map((r) => [r.key, r.longitude])), lat: Object.fromEntries(rows.map((r) => [r.key, r.latitudeDeg])), ayD: M.tierAyanamsha(jd, 'drik').deg }; };
const corr = ST.correction(TIER);
const DT_ON = process.env.TTM_DT !== '0';
// the measurement's time, recorded with it: the civil time scale (the IERS record: TT − UTC = 32.184 s + the leap seconds exactly, UT1 − UTC
// every ten days, 1973 to its last value) and outside it ΔT = TT − UT, math-core's (the observed annual table 1800-2027, the standard
// prediction after, the historical reconstruction before) at every year −1000…3000 (the annual table's own nodes: linear between them
// reproduces it exactly), held at the ends — the same clock the own series was read on (siddhanta-tier: math-core civilDeltaTSeconds)
const DT_TABLE = DT_ON ? { fromYear: -1000, stepYears: 1, seconds: Array.from({ length: 4001 }, (_, i) => Math.round(M.observedDeltaTSeconds((-1000 + i - 2000) * 365.25) * 1000) / 1000) } : null;   // −1000…3000, held beyond
const TIME_SCALE = DT_ON ? ST.timeScaleOf(M.IERS_TIME) : null;
const dtSecondsOf = (jd) => { const q = TIME_SCALE && TIME_SCALE.at(jd); return q ? q.ttMinusUtc : ST.deltaTFromTable(DT_TABLE, jd); };   // exactly as ss-tier deltaTSecondsAt
const HOLD = 1.95;                                                              // the fit window's half-width in centuries: every term's slow change is held there (ss-tier termHold)                                       // the measured forms in dynamical time (t + ΔT)
const samplesOf = (jds, name) => cached(name, jds, drikAt).map((d, i) => { const jd = jds[i], t = ST.daysOfJd(jd), T = (jd - 2451545) / 36525;
  const dt = DT_ON ? dtSecondsOf(jd) / 86400 : 0;                       // the measured tier's dynamical time (ss-tier dynOf / planetsAt)
  return { jd, t, T, Tb: Math.max(-HOLD, Math.min(HOLD, T)), td: t + dt, jdD: jd + dt, ...d, ayX: corr.ayanamshaAt(t) }; });
const fit = samplesOf(fitJds, `fit${N}`), hold = samplesOf(holdJds, `hold${N}`);
const SERVED = (s) => s.jd > jdOfYear(1850.01) && s.jd < jdOfYear(2149.99);   // the true node is read by the crossing method, served 1850-2150 only
const nodeFitSet = fit.filter((s, i) => i % 4 === 0 && SERVED(s)), nodeHoldSet = hold.filter((s, i) => i % 4 === 0 && SERVED(s));
const trueNodes = (set, name) => cached(name, set.map((s) => s.jd), (jd) => M.tierTrueNode(jd, 'drik').rahu);
log(`grids ready: ${fit.length} fit + ${hold.length} holdout instants, tier ${TIER}`);

// ── the frame: the tier's ayanāṃśa onto Citrā ───────────────────────────────────────────────────────────
function line(xs, ys) { const n = xs.length, mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
  const b = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0); return { a: my - b * mx, b }; }
const fl = line(fit.map((s) => s.Tb), fit.map((s) => wrap(s.ayX - s.ayD)));
const frameRate = { epochDeg: fl.a, ratePerCentury: fl.b };
const frameRes = (set) => set.map((s) => wrap(s.ayX - s.ayD) - fl.a - fl.b * s.Tb);
log(`frame: ${fl.a.toFixed(5)}° at J2000 + ${(fl.b * 36).toFixed(4)}″/yr; line residual ${st(frameRes(fit)).rmsArcsec.toFixed(2)}″ rms (holdout ${st(frameRes(hold)).rmsArcsec.toFixed(2)}″)`);

// ── the tier's places with a measured object, as ss-tier serves them ───────────────────────────────────
// the own series' slow parts of the mean Sun and Moon (siddhanta-drik.js L_E, L_M secular: Chebyshev over 1800-2200, held beyond):
// the tier takes them as they are, so its own terms need no T² and no free long periods (they would swing outside the span)
const SERIES_SRC = fs.readFileSync(path.join(ROOT, 'siddhanta-drik.js'), 'utf8');
const seriesObj = (nm) => { const src = SERIES_SRC, i = src.indexOf(`"${nm}":{"a0"`); if (i < 0) return null; let j = src.indexOf('{', i), d = 0; const a = j; for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && !--d) break; } return JSON.parse(src.slice(a, j + 1)); };
const SERIES = (() => {
  const elements = Object.fromEntries(ST.LP_BASIS.map((nm) => { const o = seriesObj(nm); if (!o) throw new Error(`the own series has no ${nm}`); return [nm, { a0: o.a0, n: o.n }]; }));
  const args = {}; for (const [key, L] of Object.entries({ budha: 'L_Me', shukra: 'L_Ve', mangala: 'L_Ma', guru: 'L_Ju', shani: 'L_Sa' })) { const o = seriesObj(L);
    const sg = process.env.TTM_LP_SIGN === '-1' ? -1 : 1;
    args[key] = (o.corr || []).filter((c) => Object.keys(c.arg).every((nm) => ST.LP_BASIS.includes(nm))).map((c) => ({ k: ST.LP_BASIS.map((nm) => c.arg[nm] || 0), sin: sg * (c.s || 0), cos: sg * (c.c || 0) })); }
  const secular = {}; for (const [key, L] of Object.entries({ budha: 'L_Me', shukra: 'L_Ve', mangala: 'L_Ma', guru: 'L_Ju', shani: 'L_Sa' })) { const o = seriesObj(L); if (o.secular && process.env.TTM_NO_SECULAR !== '1') secular[key] = { tc: o.secular.tc, ts: o.secular.ts, coef: o.secular.coef }; }
  return { elements, args, secular, arr: ST.LP_BASIS.map((nm) => [elements[nm].a0, elements[nm].n]) };
})();
const LP_RATES = SERIES.arr.map((q) => q[1]);
const lpOf = (set) => set.map((s) => SERIES.arr.map((q) => q[0] + q[1] * (s.jdD - 2451545)));
const LPF = lpOf(fit), LPH = lpOf(hold);
const SM_SECULAR = process.env.TTM_SM_SECULAR === '0' ? {} : { sun: seriesObj('L_E').secular, moon: seriesObj('L_M').secular };
const SM_SEC_MEAS = { ...(SM_SECULAR.sun ? { sunSecular: SM_SECULAR.sun } : {}), ...(SM_SECULAR.moon ? { moonSecular: SM_SECULAR.moon } : {}), ...(DT_ON ? { deltaT: DT_TABLE, timeScale: M.IERS_TIME } : {}), termHold: HOLD };
const SM_T2 = !SM_SECULAR.moon, SM_MAXP = (SM_SECULAR.moon ? 40 : 1000) * 365.25;
const placesWith = (meas) => ST.placesOf(corr.mean, ST.measuredOf({ ...SM_SEC_MEAS, ...meas, frameRate }));
const bp = (e, r) => ({ epochDeg: e, ratePerCentury: r });
const resOf = (meas, body, key, set = fit) => { const pl = placesWith(meas); return set.map((s) => wrap(pl(s.t)[body] - s.sid[key])); };

const existingCand = fs.existsSync(REC_PATH) ? (JSON.parse(fs.readFileSync(REC_PATH, 'utf8')).measured?.candidates?.[CANDIDATE] || null) : null;
const PLANETS_ONLY = process.env.TTM_PLANETS_ONLY === '1' && !!existingCand;
const MOON_FORMS = ['moonManda', 'dvitiya', 'variation', 'annual', 'moonManda2', 'reduction', 'moonD', 'moon2D2g', 'moon2Dg', 'moon2Dgp', 'moonGgp'];
const LAT_FORMS = ['moonLatScale', 'moonLat2DmF', 'moonLatGpF', 'moonLatGmF', 'moonLat2DpF', 'moonLat2DmGmF', 'moonLat2DmGpF'];
const NODE_FORMS = ['nodeTrue2SF', 'nodeTrueG', 'nodeTrueGp', 'nodeTrue2G', 'nodeTrue2SFmG'];
let full, sunFit, moonFit, latFitX, nodeFitX, nodeQ, tnF, tnH, ayanFit, oblFit, rotFit, nodeRes;

// ── the terms the paramparā never had: orthogonal matching pursuit with a holdout gate ─────────────────
/** combos: arrays of integers on the basis; B/BH: per-instant basis (degrees); rates: degrees a day of each basis element.
 *  w/wH: a per-instant factor on every column (1 for a term added to the place itself; ∂λ/∂h for a term on the heliocentric
 *  place). Returns the kept terms { k, sin, cos, sinT, cosT } (degrees) fitted jointly with a constant and a rate (a zero-k term).
 *  Each argument is a candidate twice — as it stands and with its amplitude changing over the centuries (× T) — and enters only
 *  if it lowers both the fit and the holdout rms. */
const COND = Number(process.env.TTM_COND || 0.05);                       // the least part of a new column the chosen ones may not carry (5%)
function pursue({ name, y, yH, B, BH, Tb, TbH, combos, rates, w = null, wH = null, families = null, minPeriod = 4, maxPeriod = 1000 * 365.25, maxTerms = 120, minAmpArcsec = 0.15, start = [], t2 = true, steadyOnly = false }) {
  const n = y.length, nh = yH.length, one = new Float64Array(n).fill(1), oneH = new Float64Array(nh).fill(1);
  const FAM = (families || [{ tag: 'main', w, wH, combos, start }]).map((f) => ({ ...f, W: f.w || one, WH: f.wH || oneH, start: f.start || [], B: f.B || B, BH: f.BH || BH, rates: f.rates || rates }));   // a family may carry its own basis
  const argArr = (k, Bs) => Float64Array.from(Bs, (row) => { let a = 0; for (let j = 0; j < k.length; j++) if (k[j]) a += k[j] * row[j]; return a * rad; });
  const okOf = (combos, rt) => combos.filter((k) => { const f = Math.abs(k.reduce((a, c, j) => a + c * rt[j], 0)); return f > 0 && 360 / f > minPeriod && 360 / f < maxPeriod; });
  const scan = maxTerms > 0 ? FAM.flatMap((F) => okOf(F.combos || [], F.rates).flatMap((k) => { const a = argArr(k, F.B), s = Float32Array.from(a, (x, i) => Math.sin(x) * F.W[i]), c = Float32Array.from(a, (x, i) => Math.cos(x) * F.W[i]);
    const sq = (v, wt) => { let q = 0; for (let i = 0; i < v.length; i++) q += v[i] * v[i] * wt(i); return q || 1e-300; };
    const steady = { F, k, mod: '', s, c, ss: sq(s, () => 1), cc: sq(c, () => 1) };
    return steadyOnly ? [steady] : [steady, { F, k, mod: 'T', s, c, ss: sq(s, (i) => Tb[i] * Tb[i]), cc: sq(c, (i) => Tb[i] * Tb[i]) }]; })) : [];   // the changing form shares the arrays: Σ r·T·s
  if (maxTerms > 0) log(`  ${name}: ${scan.length / 2} candidate arguments (×2: steady and changing)`);
  const cols = [], Q = [], R = [];
  const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
  function addCol(v, vh, meta) {               // modified Gram–Schmidt (twice), R's new column
    const u = Float64Array.from(v), r = [];
    for (let pass = 0; pass < 2; pass++) for (let j = 0; j < Q.length; j++) { const c = dot(Q[j], u); r[j] = (r[j] || 0) + c; for (let i = 0; i < n; i++) u[i] -= c * Q[j][i]; }
    const nr = Math.sqrt(dot(u, u)); if (nr < COND * Math.sqrt(dot(v, v)) || nr === 0) return false;   // a column the others already carry is refused: no near-collinear pair, no cancelling giants
    for (let i = 0; i < n; i++) u[i] /= nr; r[Q.length] = nr; Q.push(u); R.push(r); cols.push({ v, vh, meta }); return true;
  }
  const popCol = () => { Q.pop(); R.pop(); cols.pop(); };
  function solve() {                            // R c = Qᵀ y
    const K = Q.length, b = Q.map((q) => dot(q, y)), c = new Array(K).fill(0);
    for (let i = K - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < K; j++) s -= R[j][i] * c[j]; c[i] = s / R[i][i]; }
    const res = Float64Array.from(y), resH = Float64Array.from(yH);
    for (let j = 0; j < K; j++) { const { v, vh } = cols[j]; for (let i = 0; i < n; i++) res[i] -= c[j] * v[i]; for (let i = 0; i < nh; i++) resH[i] -= c[j] * vh[i]; }
    return { c, res, resH, rms: rmsOf(res), rmsH: rmsOf(resH) };
  }
  const colOf = (k, Bs, Ws, Ts, f, mod) => Float64Array.from(argArr(k, Bs), (x, i) => f(x) * Ws[i] * (mod === 'T' ? Ts[i] : 1));
  const addTerm = (F, k, mod) => { const ps = mod === 'T' ? ['sinT', 'cosT'] : ['sin', 'cos']; addCol(colOf(k, F.B, F.W, Tb, Math.sin, mod), colOf(k, F.BH, F.WH, TbH, Math.sin, mod), { tag: F.tag, k, part: ps[0] }); addCol(colOf(k, F.B, F.W, Tb, Math.cos, mod), colOf(k, F.BH, F.WH, TbH, Math.cos, mod), { tag: F.tag, k, part: ps[1] }); };
  const kept = new Set(), rejected = new Set();
  for (const F of FAM) {
    const zero = new Array(F.B[0].length).fill(0);
    if (F.noZero) { for (const t of F.start) { if (!t.k.some((x) => x)) continue; addTerm(F, t.k, ''); kept.add(F.tag + '|' + t.k.join() + '|'); } continue; }
    addCol(Float64Array.from(F.W), Float64Array.from(F.WH), { tag: F.tag, k: zero, part: 'cos' });
    addCol(Float64Array.from(F.W, (x, i) => x * Tb[i]), Float64Array.from(F.WH, (x, i) => x * TbH[i]), { tag: F.tag, k: zero, part: 'cosT' });
    if (t2) addCol(Float64Array.from(F.W, (x, i) => x * Tb[i] * Tb[i]), Float64Array.from(F.WH, (x, i) => x * TbH[i] * TbH[i]), { tag: F.tag, k: zero, part: 'cosT2' });   // the secular curve (T², held at ±5 centuries)
    for (const t of F.start) { if (!t.k.some((x) => x)) continue; addTerm(F, t.k, ''); kept.add(F.tag + '|' + t.k.join() + '|'); if (t.sinT || t.cosT) { addTerm(F, t.k, 'T'); kept.add(F.tag + '|' + t.k.join() + '|T'); } }   // a fixed start (the refit of a known set)
  }
  let cur = solve(); const before = { fit: st(y), holdout: st(yH) }; let misses = 0;
  const epsF = 0.002 / 3600, epsH = 0.002 / 3600;           // a term must lower both rms by at least 0.002″
  for (let step = 0; kept.size < maxTerms && misses < 40 && maxTerms > 0; step++) {
    let best = null;
    const rT = Float64Array.from(cur.res, (x, i) => x * Tb[i]);
    for (const q of scan) { const id = q.F.tag + '|' + q.k.join() + '|' + q.mod; if (kept.has(id) || rejected.has(id)) continue; const r = q.mod === 'T' ? rT : cur.res; let a = 0, b = 0; for (let i = 0; i < n; i++) { a += r[i] * q.s[i]; b += r[i] * q.c[i]; }
      const amp = Math.sqrt(2 * (a * a / q.ss + b * b / q.cc) / n); if (!best || amp > best.amp) best = { q, amp }; }   // the residual it explains (as an amplitude), whatever the column's scale
    if (process.env.TTM_DEBUG === name) log(`    ${name} step ${step}: best ${best && best.q.F.tag} ${best && best.q.k.join(',')}${best && best.q.mod} ${best && (best.amp * 3600).toFixed(2)}″ rms ${(cur.rms * 3600).toFixed(2)} H ${(cur.rmsH * 3600).toFixed(2)}`);
    if (!best || best.amp * 3600 < minAmpArcsec) break;
    const { F, k, mod } = best.q, id = F.tag + '|' + k.join() + '|' + mod, K0 = Q.length;
    addTerm(F, k, mod);
    const trial = Q.length > K0 ? solve() : null;
    if (trial && trial.rms < cur.rms - epsF && trial.rmsH < cur.rmsH - epsH) { kept.add(id); cur = trial; misses = 0; }
    else { while (Q.length > K0) popCol(); rejected.add(id); misses++; }
  }
  if (process.env.TTM_DUMP === name) fs.writeFileSync(`/tmp/be-explore/resid-${name}.json`, JSON.stringify({ T: Tb, r: Array.from(cur.res), B }));
  const terms = new Map();
  cols.forEach((col, j) => { const id = col.meta.tag + '|' + col.meta.k.join(); if (!terms.has(id)) terms.set(id, { tag: col.meta.tag, k: col.meta.k, sin: 0, cos: 0, sinT: 0, cosT: 0, sinT2: 0, cosT2: 0 }); terms.get(id)[col.meta.part] -= cur.c[j]; });
  const byTag = Object.fromEntries(FAM.map((F) => [F.tag, [...terms.values()].filter((t) => t.tag === F.tag).map(({ tag, ...t }) => t)]));
  const out = byTag[FAM[0].tag];
  log(`  ${name}: ${kept.size} terms; ${before.fit.rmsArcsec.toFixed(2)}″ → ${(cur.rms * 3600).toFixed(2)}″ rms (holdout ${before.holdout.rmsArcsec.toFixed(2)}″ → ${(cur.rmsH * 3600).toFixed(2)}″)`);
  return { terms: out, byTag, before, after: { fit: st(Array.from(cur.res)), holdout: st(Array.from(cur.resH)) } };
}
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const canon = (k) => { const f = k.find((x) => x !== 0); return f === undefined ? null : f > 0 ? k : k.map((x) => -x); };
function combosFrom(specs) {                   // specs: list of per-index ranges objects { idx: [lo, hi] }, dim
  const seen = new Set(), out = [];
  for (const { dim, r, maxSum = 99 } of specs) {
    const idx = Object.keys(r).map(Number), rec = (i, cur) => { if (i === idx.length) { if (cur.reduce((a, x) => a + Math.abs(x), 0) > maxSum) return; const k = new Array(dim).fill(0); idx.forEach((j, m) => { k[j] = cur[m]; }); const c = canon(k); if (!c) return; const id = c.join(); if (!seen.has(id)) { seen.add(id); out.push(c); } return; }
      for (const v of range(r[idx[i]][0], r[idx[i]][1])) { cur.push(v); rec(i + 1, cur); cur.pop(); } };
    rec(0, []);
  }
  return out;
}
// ── the nutation the paramparā never had: a measured series on the tier's ayanāṃśa alone (the sāyana frame) ──────────────
// the dṛk ayanāṃśa is the TRUE Citrā-pakṣa value (mean + Δψ); the line above leaves Δψ; fitted on the tier's own mean node, Sun, Moon
// (ss-tier A_BASIS), with the zero term's constant, rate and T² (the precession's curvature)
const aOf = (set) => set.map((s) => { const m = corr.mean(s.t); return [m.node, m.sun, m.moon]; });
const aRates = (() => { const t0 = ST.daysOfJd(2451545), a = corr.mean(t0), b = corr.mean(t0 + 1); return [wrap(b.node - a.node), wrap(b.sun - a.sun), wrap(b.moon - a.moon)]; })();
// the measured ayanāṃśa and obliquity: the own series' true values (its Citrā-pakṣa ayanāṃśa = mean + Δψ; its IAU 2006 mean obliquity +
// Δε) as a polynomial in T (the zero term's constant, rate and T²) and nutation terms on the tier's own node, Sun and Moon. The tier
// serves them in place of the text's libration and the text's 24°: the sāyana places, sunrise, lagna and madhya-lagna follow.
const slowFit = (name, valOf) => pursue({ name, y: fit.map((s) => -valOf(s)), yH: hold.map((s) => -valOf(s)), B: aOf(fit), BH: aOf(hold), Tb: fit.map((s) => s.Tb), TbH: hold.map((s) => s.Tb),
  combos: combosFrom([{ dim: 3, r: { 0: [-3, 3], 1: [-3, 3], 2: [-3, 3] }, maxSum: 4 }]), rates: aRates, minPeriod: 4, maxTerms: 40, minAmpArcsec: 0.02 });
const slowModel = (f, cont) => { const z = f.terms.find((t) => !t.k.some((x) => x)) || {}; return { poly: [z.cos || 0, z.cosT || 0, z.cosT2 || 0], hold: HOLD, continue: cont, terms: f.terms.filter((t) => t.k.some((x) => x)), basis: ST.A_BASIS, fit: f.after, before: f.before }; };
const EOS = require(path.join(ROOT, 'siddhanta-drik.js')).EO;
// the wide basis, exactly as ss-tier placesOf builds it: D, g, g′, F (the tier's own), Me, V, E, Ma, J, Sa (the text's means)
const xOf = (p, s, F) => { const m = p.mean, a = G.meanPlaces(s.td === undefined ? s.t : s.td); return [m.moon - m.sun, m.moon - m.moonApogee, m.sun - m.sunApogee, F, a.mercury.sighrocca, a.venus.sighrocca, a.sun, a.mars.mean, a.jupiter.mean, a.saturn.mean]; };
const ratesOf = (fn) => { const s0 = { t: ST.daysOfJd(2451545) }, s1 = { t: s0.t + 1 }; const a = fn(s0), b = fn(s1); return a.map((x, i) => wrap(b[i] - x)); };
const X_RATES = (meas) => { const pl = placesWith(meas); return ratesOf((s) => { const p = pl(s.t); return xOf(p, s, p.moon - p.mean.node); }); };
const PLANETARY = (extra) => [5, 7, 8, 9, 4].flatMap((P) => [{ dim: 10, r: { 6: [-8, 8], [P]: [1, P === 5 ? 6 : 3], ...extra }, maxSum: 12 }]);
let base, withTerms, withLat;
if (PLANETS_ONLY) {
  log(`loading existing Sun/Moon/Frame from ${CANDIDATE}...`);
  full = {
    ...existingCand.bija,
    ...existingCand.sunFit.amplitudes,
    ...existingCand.moonFit.amplitudes,
    ...existingCand.latFit.amplitudes,
    ...existingCand.nodeFit.amplitudes,
    sunTerms: existingCand.termsFit.sunTerms.terms,
    moonTermsX: existingCand.termsFit.moonTermsX.terms,
    moonLatTerms: existingCand.termsFit.moonLatTerms.terms,
    nodeTermsX: existingCand.termsFit.nodeTermsX.terms,
    sunTermsLP: existingCand.termsFit.sunTermsLP?.terms,
    moonTermsLP: existingCand.termsFit.moonTermsLP?.terms,
    elements: existingCand.elements,
    ayanamshaModel: existingCand.ayanamshaModel,
    obliquity: existingCand.obliquity,
    rotation: existingCand.rotation,
    frameRate: existingCand.frameRate,
  };
  sunFit = existingCand.termsFit.sunTerms;
  moonFit = existingCand.termsFit.moonTermsX;
  latFitX = existingCand.termsFit.moonLatTerms;
  nodeFitX = existingCand.termsFit.nodeTermsX;
  ayanFit = existingCand.ayanamshaModel;
  oblFit = existingCand.obliquity;
  rotFit = existingCand.rotation;
  nodeQ = [existingCand.nodeFit.amplitudes.nodeTrue2SF, existingCand.nodeFit.amplitudes.nodeTrueG, existingCand.nodeFit.amplitudes.nodeTrueGp, existingCand.nodeFit.amplitudes.nodeTrue2G, existingCand.nodeFit.amplitudes.nodeTrue2SFmG];
  tnF = trueNodes(nodeFitSet, `truenode-fit${N}`);
  tnH = trueNodes(nodeHoldSet, `truenode-hold${N}`);
} else {
  // the node (mean): its bīja
  const nodeP = PA.lm((q) => resOf({ node: bp(q[0], q[1]) }, 'rahu', 'rahu'), [0, 0]);
  log(`mean node: ${st(resOf({}, 'rahu', 'rahu')).rmsArcsec.toFixed(1)}″ → ${st(resOf({ node: bp(...nodeP) }, 'rahu', 'rahu')).rmsArcsec.toFixed(1)}″ rms`);
  // the Sun: the bīja on its mean and apogee, the epicycle scale, the second harmonic
  const sunOf = (q) => ({ node: bp(nodeP[0], nodeP[1]), sunMean: bp(q[0], q[1]), sunApogee: bp(q[2], q[3]), sunManda: q[4] || 0, sunManda2: q[5] || 0 });
  const sunP = PA.staged((q) => resOf(sunOf(q), 'sun', 'surya'), 6, [2, 4, 5]);
  log(`Sun (paramparā forms): ${st(resOf({}, 'sun', 'surya')).rmsArcsec.toFixed(1)}″ → ${st(resOf(sunOf(sunP), 'sun', 'surya')).rmsArcsec.toFixed(1)}″ rms`);
  const seedMoon = { moonManda: 0.245, dvitiya: -1.274, variation: 0.658, annual: 0.185, moonManda2: 0.213, reduction: -0.114 };
  const moonOf = (q) => ({ ...sunOf(sunP), moonMean: bp(q[0], q[1]), moonApogee: bp(q[2], q[3]), ...Object.fromEntries(MOON_FORMS.map((k, i) => [k, q[4 + i] || 0])) });
  const moonP = (() => { const f = (q) => resOf(moonOf(q), 'moon', 'candra'); const p10 = PA.lm(f, [0, 0, 0, 0, ...MOON_FORMS.slice(0, 6).map((k) => seedMoon[k] || 0)]); return PA.lm(f, [...p10, 0, 0, 0, 0, 0]); })();
  base = moonOf(moonP);
  log(`Moon (paramparā forms): ${st(resOf(sunOf(sunP), 'moon', 'candra')).rmsArcsec.toFixed(1)}″ → ${st(resOf(base, 'moon', 'candra')).rmsArcsec.toFixed(1)}″ rms`);
  ayanFit = slowFit('ayanāṃśa (precession and nutation)', (s) => s.ayD);
  oblFit = slowFit('obliquity (IAU 2006 mean + nutation)', (s) => { const T = s.T; return EOS.meanObliquityRad(T) * 180 / Math.PI + EOS.nutation(T).deps / 3600; });
  // the Sun's terms
  const pBase = placesWith(base);
  const sunCombos = combosFrom([{ dim: 10, r: { 2: [1, 25] } }, { dim: 10, r: { 0: [1, 2], 2: [-1, 1] } }, ...PLANETARY({})]);
  const xBase = (set) => set.map((s) => { const p = pBase(s.t); return xOf(p, s, p.moon - p.mean.node); });
  const XF = xBase(fit), XH = xBase(hold), rates = X_RATES(base);
  const LP_COMBOS = combosFrom([{ dim: 18, r: { 0: [-4, 4], 6: [-4, 4], 7: [-4, 4] }, maxSum: 5 }, { dim: 18, r: { 0: [-13, 13], 2: [-13, 13] }, maxSum: 21 },
    ...[3, 4, 5].map((P) => ({ dim: 18, r: { 0: [-8, 8], [P]: [-6, 6] }, maxSum: 12 })), ...[3, 4].map((P) => ({ dim: 18, r: { 0: [-6, 6], 2: [-6, 6], [P]: [-3, 3] }, maxSum: 9 })),
    { dim: 18, r: { 4: [-2, 2], 5: [-2, 2], 6: [-2, 2], 7: [-2, 2] }, maxSum: 4 }]);
  sunFit = pursue({ name: 'Sun', y: fit.map((s) => wrap(pBase(s.t).sun - s.sid.surya)), yH: hold.map((s) => wrap(pBase(s.t).sun - s.sid.surya)), B: XF, BH: XH, Tb: fit.map((s) => s.Tb), TbH: hold.map((s) => s.Tb), rates, minPeriod: 0.5, maxPeriod: SM_MAXP, t2: SM_T2, maxTerms: 260, minAmpArcsec: 0.03,
    families: [{ tag: 'main', combos: sunCombos }, { tag: 'lp', combos: LP_COMBOS, B: LPF, BH: LPH, rates: LP_RATES }] });
  const VENUS_LONG = [0, 1, 0, 0, 0, -18, 16, 0, 0, 0];
  const moonCombos = [...combosFrom([{ dim: 10, r: { 0: [-6, 6], 1: [-4, 4], 2: [-3, 3], 3: [-4, 4] }, maxSum: 10 }, { dim: 10, r: { 1: [1, 25] } }, { dim: 10, r: { 1: [5, 12], 0: [-2, 2] }, maxSum: 14 }]).filter((k) => k[3] % 2 === 0),
    ...combosFrom([{ dim: 10, r: { 0: [-3, 3], 1: [-2, 2], 2: [-2, 2], 3: [-3, 3], 6: [-2, 2] }, maxSum: 7 }]).filter((k) => k[6] !== 0),
    ...combosFrom([5, 7, 8, 9].map((P) => ({ dim: 10, r: { 0: [-2, 2], 1: [-1, 1], 3: [-1, 1], 6: [-5, 5], [P]: [1, 3] }, maxSum: 10 }))), VENUS_LONG];
  moonFit = pursue({ name: 'Moon', y: fit.map((s) => wrap(pBase(s.t).moon - s.sid.candra)), yH: hold.map((s) => wrap(pBase(s.t).moon - s.sid.candra)), B: XF, BH: XH, Tb: fit.map((s) => s.Tb), TbH: hold.map((s) => s.Tb), rates, minPeriod: 0.5, maxPeriod: SM_MAXP, t2: SM_T2, maxTerms: 500, minAmpArcsec: 0.05,
    families: [{ tag: 'main', combos: moonCombos, start: [{ k: VENUS_LONG, sin: 0, cos: 0 }] }, { tag: 'lp', combos: LP_COMBOS, B: LPF, BH: LPH, rates: LP_RATES }] });
  withTerms = { ...base, sunTerms: sunFit.terms, moonTermsX: moonFit.terms, ...(sunFit.byTag.lp.length ? { sunTermsLP: sunFit.byTag.lp } : {}), ...(moonFit.byTag.lp.length ? { moonTermsLP: moonFit.byTag.lp } : {}), elements: SERIES.arr };
  if (process.env.TTM_STOP_AFTER === 'Moon') process.exit(0);

  const latOf = (q) => ({ ...withTerms, ...Object.fromEntries(LAT_FORMS.map((k, i) => [k, q[i] || 0])) });
  const latRes = (q, set = fit) => { const pl = placesWith(latOf(q)); return set.map((s) => pl(s.t).moonLatitude - s.lat.candra); };
  const latQ = PA.lm(latRes, [...PA.lm(latRes, [...PA.lm(latRes, [0]), 0, 0, 0]), 0, 0, 0]);
  log(`Moon latitude (forms): ${st(latRes([])).rmsArcsec.toFixed(1)}″ → ${st(latRes(latQ)).rmsArcsec.toFixed(1)}″ rms`);
  const pLat = placesWith(latOf(latQ));
  const xLat = (set) => set.map((s) => { const p = pLat(s.t); return xOf(p, s, p.moon - p.mean.node); });
  const latCombos = [...combosFrom([{ dim: 10, r: { 0: [-6, 6], 1: [-4, 4], 2: [-2, 2], 3: [-3, 3] }, maxSum: 9 }]).filter((k) => Math.abs(k[3]) % 2 === 1),
    ...combosFrom([{ dim: 10, r: { 0: [-3, 3], 1: [-2, 2], 2: [-1, 1], 3: [-3, 3], 6: [-2, 2] }, maxSum: 7 }]).filter((k) => k[6] !== 0),
    ...combosFrom([5, 7, 8].map((P) => ({ dim: 10, r: { 0: [-2, 2], 1: [-1, 1], 3: [-1, 1], 6: [-4, 4], [P]: [1, 2] }, maxSum: 8 }))),
    [0, 1, 0, 1, 0, -18, 16, 0, 0, 0], [0, 1, 0, -1, 0, -18, 16, 0, 0, 0]];
  latFitX = pursue({ name: 'Moon latitude', y: fit.map((s) => pLat(s.t).moonLatitude - s.lat.candra), yH: hold.map((s) => pLat(s.t).moonLatitude - s.lat.candra), B: xLat(fit), BH: xLat(hold), Tb: fit.map((s) => s.Tb), TbH: hold.map((s) => s.Tb), combos: latCombos, rates: X_RATES(latOf(latQ)), maxTerms: 400, minAmpArcsec: 0.1 });
  withLat = { ...latOf(latQ), moonLatTerms: latFitX.terms };

  tnF = trueNodes(nodeFitSet, `truenode-fit${N}`); tnH = trueNodes(nodeHoldSet, `truenode-hold${N}`);
  const nodeOf = (q) => ({ ...withLat, ...Object.fromEntries(NODE_FORMS.map((k, i) => [k, q[i] || 0])) });
  nodeRes = (q, set = nodeFitSet, tn = tnF) => { const pl = placesWith(nodeOf(q)); return set.map((s, i) => wrap(pl(s.t).rahuTrue - tn[i])); };
  nodeQ = PA.lm(nodeRes, [...PA.lm(nodeRes, [...PA.lm(nodeRes, [0]), 0, 0]), 0, 0]);
  log(`true node (forms): ${st(nodeRes([])).rmsArcsec.toFixed(0)}″ → ${st(nodeRes(nodeQ)).rmsArcsec.toFixed(0)}″ rms (holdout ${st(nodeRes(nodeQ, nodeHoldSet, tnH)).rmsArcsec.toFixed(0)}″)`);
  const pNode = placesWith(nodeOf(nodeQ));
  const xNode = (set) => set.map((s) => { const p = pNode(s.t); return xOf(p, s, p.moon - p.mean.node); });
  const nodeCombos = combosFrom([{ dim: 10, r: { 0: [-4, 4], 1: [-2, 2], 2: [-2, 2], 3: [-4, 4] }, maxSum: 8 }]);
  nodeFitX = pursue({ name: 'true node', y: nodeRes(nodeQ), yH: nodeRes(nodeQ, nodeHoldSet, tnH), B: xNode(nodeFitSet), BH: xNode(nodeHoldSet), Tb: nodeFitSet.map((s) => s.Tb), TbH: nodeHoldSet.map((s) => s.Tb), combos: nodeCombos, rates: X_RATES(nodeOf(nodeQ)), maxTerms: 200, minAmpArcsec: 0.5 });
  full = { ...nodeOf(nodeQ), nodeTermsX: nodeFitX.terms };
}

// ── the five star-planets: the paramparā's two forms, then the geocentric and latitude series ─────────
const pFull = placesWith(full), measFull = ST.measuredOf({ ...full, frameRate });
// the measured rotation, as the correction to the text's meridian: the own series' apparent sidereal time (IAU 2006 GAST, Capitaine et al.
// 2005, at the civil instant as UT) + the Laṅkā meridian, less the text's meridian on the tier's own measured mean Sun and ayanāṃśa (the mean
// Sun + the ayanāṃśa + the hour − 180°) — the equation of the equinoxes, the mean Sun's right ascension, ΔT's share. A polynomial and terms
// on the tier's own node, Sun and Moon, held at the window's edge beyond; ss-tier adds UT1 − UTC exactly from the time scale
const measAy = ST.measuredOf({ ...full, ayanamshaModel: PLANETS_ONLY ? existingCand.ayanamshaModel : slowModel(ayanFit, 'linear') });
const sunRate = wrap(corr.mean(1).sun - corr.mean(0).sun);                     // the mean Sun's motion: its place at the civil instant (UT), as ss-tier takes it
const chebIn = (P, jd) => { const x = (jd - 2451545 - P.tc) / P.ts; let t0 = 1, t1 = x, d = P.coef[0] + (P.coef[1] || 0) * x; for (let q = 2; q < P.coef.length; q++) { const t2 = 2 * x * t1 - t0; d += P.coef[q] * t2; t0 = t1; t1 = t2; } return d; };
const sunSlow = (s) => (SM_SECULAR.sun ? chebIn(SM_SECULAR.sun, s.jdD) : 0);    // the own series' slow part of the mean Sun (ss-tier takes it off the meridian's mean Sun)
const meridianGap = (s) => wrap(EOS.gastDeg(s.jd, s.T) + ST.MERIDIAN_DEG - (pFull(s.t).mean.sun - sunSlow(s) - sunRate * (s.td - s.t) + ST.ayanamshaDeg(s.jd, { samskara: TIER, measured: measAy }) + 360 * s.t - 180));
if (!rotFit) rotFit = slowFit('the meridian: the sidereal time against the text\'s (the tier\'s own mean Sun and ayanāṃśa)', meridianGap);
const PLANET_EN = { mangala: 'mars', budha: 'mercury', guru: 'jupiter', shukra: 'venus', shani: 'saturn' };
const PB = (s) => { const a = G.meanPlaces(s.td); return [a.mercury.sighrocca, a.venus.sighrocca, a.sun, a.mars.mean, a.jupiter.mean, a.saturn.mean]; };
const mo = (n) => G.motions(n), PRATES = [mo('mercury').sighrocca, mo('venus').sighrocca, mo('mars').sighrocca, mo('mars').mean, mo('jupiter').mean, mo('saturn').mean].map((x) => x / 60);
const SELF = { budha: 0, shukra: 1, mangala: 3, guru: 4, shani: 5 }, OTHERS = { budha: [1, 4], shukra: [4, 3], mangala: [4, 1], guru: [5, 3], shani: [4, 3] };
const bodies = {};
const ctxOf = (set) => set.map((s) => { const p = pFull(s.t), fd = ST.frameShiftOf(measFull, s.td), means = G.meanPlaces(s.td);
  const rot = (q) => ({ ...q, mean: mod(q.mean + fd, 360), sighrocca: mod(q.sighrocca + fd, 360), mandocca: mod(q.mandocca + fd, 360), node: mod(q.node + fd, 360) });
  return { s, means, rot, sun: { lambda: p.sun, anomaly: p.mean.sun - p.mean.sunApogee, moon: p.moon }, L: PB(s) }; });
const CF = ctxOf(fit), CH = ctxOf(hold);
const TbF = fit.map((s) => s.Tb), TbH = hold.map((s) => s.Tb);
const LF = CF.map((c) => c.L), LH = CH.map((c) => c.L);
const edgesFitJds = [...Array.from({ length: 365 }, (_, i) => jdOfYear(1806) + 14 * i), ...Array.from({ length: 365 }, (_, i) => jdOfYear(2180) + 14 * i)];
const edgesHoldJds = [...Array.from({ length: 365 }, (_, i) => jdOfYear(1806) + 7 + 14 * i), ...Array.from({ length: 365 }, (_, i) => jdOfYear(2180) + 7 + 14 * i)];
const edgesFit = samplesOf(edgesFitJds, 'edges-fit');
const edgesHold = samplesOf(edgesHoldJds, 'edges-hold');
const fitPlanet = [...fit, ...edgesFit];
const holdPlanet = [...hold, ...edgesHold];
const CFP = ctxOf(fitPlanet), CHP = ctxOf(holdPlanet);
const TbFP = fitPlanet.map((s) => s.Tb), TbHP = holdPlanet.map((s) => s.Tb);
const LFP = CFP.map((c) => c.L), LHP = CHP.map((c) => c.L);
const LPFP = lpOf(fitPlanet), LPHP = lpOf(holdPlanet);
const PLANET_MAXP = Number(process.env.TTM_PLANET_MAXP_YEARS || 40) * 365.25;   // the free searches stay below half the span: the slow content is the own series' (lpTerms)
// ── the long-period inequalities, on the OWN SERIES' measured mean elements (siddhanta-drik.js: L, ϖ, Ω of every planet, Uranus and
// Neptune included, a0 + n·t from J2000) and the own series' own arguments for each planet (its `corr` of the mean longitude): the
// great inequality of Jupiter and Saturn with the perihelion in its argument, Uranus's and Neptune's pull. Applied to the heliocentric
// mean before the manda (ss-tier lpTerms); every amplitude measured here. A planet that has them takes no T²: the physical terms carry
// the curvature, so the planet extrapolates as the sky does (score.edges).

const NO_T2 = Object.fromEntries(Object.keys(PLANET_EN).map((k) => [k, process.env.TTM_T2_ALL !== '1' && (SERIES.args[k].length > 0 || !!SERIES.secular[k])]));
log(`the own series' long-period arguments: ${Object.entries(SERIES.args).map(([k, a]) => `${k} ${a.length}`).join(', ')}`);
for (const [key, en] of Object.entries(PLANET_EN).filter(([k]) => !process.env.TTM_ONLY || process.env.TTM_ONLY.split(',').includes(k))) {
  const isGiant = key === 'guru' || key === 'shani';
  const C_FIT = isGiant ? CFP : CF, C_HOLD = isGiant ? CHP : CH;
  const T_FIT = isGiant ? TbFP : TbF, T_HOLD = isGiant ? TbHP : TbH;
  const L_FIT = isGiant ? LFP : LF, L_HOLD = isGiant ? LHP : LH;
  const LP_FIT = isGiant ? LPFP : LPF, LP_HOLD = isGiant ? LPHP : LPH;
  const MIN_AMP = isGiant ? 0.03 : 0.1;
  const FIT_LP = isGiant || process.env.TTM_LP_FIT === '1';

  const at = (bija, c) => ST.planetWithBija(en, c.rot(c.means[en]), bija, c.s.jdD, c.sun, SERIES.arr, HOLD);
  const LP0 = SERIES.args[key], SEC0 = SERIES.secular[key];                       // the own series' long-period inequalities and slow part, its own numbers
  const SMOOTH = process.env.TTM_SMOOTH !== '0';                                  // the śīghra epicycle at its mean size in the measured form
  const STEADY_BODY = process.env.TTM_PLANET_STEADY === '1';
  const INPLANE = process.env.TTM_INPLANE === '1';                                // the planet's orbit projected on the ecliptic in the śīghra (ss-tier inPlane): measured 2026-10-16 at
  // N = 4000 — Saturn 0.81″ → 0.67″ but Mars 1.48″ → 1.60″, Venus 0.78″ → 0.82″, Mars beyond the window 15″ → 20″: the ratio series already carries it; off
  const extra = (form) => ({ lpTerms: LP0, ...(SEC0 ? { lpSecular: SEC0 } : {}), ...(SMOOTH && form === 'nilakantha' ? { smoothSighra: true, ...(INPLANE ? { inPlane: true } : {}) } : {}) });
  const f = (form) => (q) => C_FIT.map((c) => wrap(at({ ...PA.planetBijaOf(q, form), ...extra(form) }, c).longitude - c.s.sid[key]));
  const ft = f('text'), p6 = PA.staged(ft, 6, [4]), p8 = PA.lm(ft, [...p6, 0, 0]), p9 = PA.lm(ft, [...p8, 0]), p11 = PA.lm(ft, [...PA.lm(ft, [...p9, 0]), 0]);
  const fn = f('nilakantha'), n8 = PA.staged(fn, 8, [4, 6]), n10 = PA.lm(fn, [...n8, 0, 0]), n12 = PA.lm(fn, [...n10, 0, 0]), n13 = PA.lm(fn, [...n12, 0]);
  const rt = rmsOf(ft(p11)), rn = rmsOf(fn(n13)), form = rn < rt ? 'nilakantha' : 'text', bija = { ...PA.planetBijaOf(form === 'nilakantha' ? n13 : p11, form), ...extra(form) };
  log(`${key}: text form ${(rt * 60).toFixed(2)}′, Nīlakaṇṭha's ${(rn * 60).toFixed(2)}′ → ${form}`);
  // the Earth circles the Earth–Moon centre: the planet seen displaced toward the Moon by (the offset ÷ the karṇa) — one amplitude, by least
  // squares on its exact column (ss-tier moonPull), kept only if the held-out grid agrees
  if (form === 'nilakantha') { const res0 = (b, C) => C.map((c) => wrap(at(b, c).longitude - c.s.sid[key])), col = (C) => C.map((c) => wrap(at({ ...bija, moonPull: 1e-3 }, c).longitude - at(bija, c).longitude) / 1e-3);
    const y0 = res0(bija, C_FIT), d0 = col(C_FIT), cMP = -y0.reduce((a, v, i) => a + v * d0[i], 0) / d0.reduce((a, v) => a + v * v, 0), trial = { ...bija, moonPull: cMP };
    const before = [rmsOf(y0), rmsOf(res0(bija, C_HOLD))], after = [rmsOf(res0(trial, C_FIT)), rmsOf(res0(trial, C_HOLD))];
    log(`  ${key} the Earth–Moon offset: ${(cMP * 3600).toFixed(2)}″ at unit karṇa; ${(before[0] * 3600).toFixed(2)}″ → ${(after[0] * 3600).toFixed(2)}″ (holdout ${(before[1] * 3600).toFixed(2)}″ → ${(after[1] * 3600).toFixed(2)}″)`);
    if (after[0] < before[0] && after[1] < before[1]) bija.moonPull = cMP; }
  const combos = combosFrom([{ dim: 6, r: { [SELF[key]]: [-14, 14], 2: [-14, 14] }, maxSum: 28 }, { dim: 6, r: { [SELF[key]]: [-6, 6], 2: [-6, 6], [OTHERS[key][0]]: [-3, 3] }, maxSum: 12 }, { dim: 6, r: { [SELF[key]]: [-4, 4], 2: [-4, 4], [OTHERS[key][1]]: [-3, 3] }, maxSum: 9 },
    { dim: 6, r: { [SELF[key]]: [-5, 5], [OTHERS[key][0]]: [-5, 5], [OTHERS[key][1]]: [-2, 2] }, maxSum: 10 }]);
  const lonRes = (b, C) => C.map((c) => wrap(at(b, c).longitude - c.s.sid[key]));
  // the heliocentric series (Nīlakaṇṭha's form carries terms on the heliocentric place): a linearised pursuit — each column
  // × ∂λ/∂h, the geocentric change per degree of heliocentric shift — then two Gauss–Newton passes through the tier itself
  let helio = [], ratio = [], lp = LP0;
  if (form === 'nilakantha') {
    const eps = 1e-3, Z = (v, part) => [{ k: new Array(part === 'lpTerms' ? ST.LP_BASIS.length : 6).fill(0), cos: v, sin: 0, sinT: 0, cosT: 0 }];
    const dOf = (b, C, part) => C.map((c) => wrap(at({ ...b, [part]: [...(b[part] || []), ...Z(eps, part)] }, c).longitude - at(b, c).longitude) / eps);
    const merge = (A, D) => { const m = new Map(A.map((t) => [t.k.join(), { ...t }])); for (const t of D) { const id = t.k.join(), o = m.get(id) || { k: t.k, sin: 0, cos: 0, sinT: 0, cosT: 0 }; m.set(id, { k: t.k, sin: o.sin + t.sin, cos: o.cos + t.cos, sinT: o.sinT + t.sinT, cosT: o.cosT + t.cosT }); } return [...m.values()]; };
    const fams = (b, withStart) => [{ tag: 'helio', combos, w: dOf(b, C_FIT, 'terms'), wH: dOf(b, C_HOLD, 'terms'), start: withStart ? helio : [] }, { tag: 'ratio', combos, w: dOf(b, C_FIT, 'ratioTerms'), wH: dOf(b, C_HOLD, 'ratioTerms'), start: withStart ? ratio : [] },
      ...(FIT_LP && SERIES.args[key].length ? [{ tag: 'lp', combos: [], B: LP_FIT, BH: LP_HOLD, rates: LP_RATES, noZero: true, w: dOf(b, C_FIT, 'lpTerms'), wH: dOf(b, C_HOLD, 'lpTerms'), start: withStart ? lp : SERIES.args[key] }] : [])];
    const h0 = pursue({ name: `${key} heliocentric + distance`, y: lonRes(bija, C_FIT), yH: lonRes(bija, C_HOLD), B: L_FIT, BH: L_HOLD, Tb: T_FIT, TbH: T_HOLD, rates: PRATES, families: fams(bija, false), minPeriod: 0.5, maxPeriod: PLANET_MAXP, t2: !NO_T2[key], steadyOnly: STEADY_BODY, maxTerms: 520, minAmpArcsec: MIN_AMP });
    helio = h0.byTag.helio; ratio = h0.byTag.ratio; lp = h0.byTag.lp ? merge(LP0, h0.byTag.lp) : LP0;
    for (let pass = 0; pass < 4; pass++) {                // a pass is kept only if it lowers the residual through the tier itself (and the holdout)
      const b = { ...bija, terms: helio, ratioTerms: ratio, lpTerms: lp }, r0 = rmsOf(lonRes(b, C_FIT)), h0r = rmsOf(lonRes(b, C_HOLD));
      const d = pursue({ name: `${key} Gauss–Newton ${pass + 1}`, y: lonRes(b, C_FIT), yH: lonRes(b, C_HOLD), B: L_FIT, BH: L_HOLD, Tb: T_FIT, TbH: T_HOLD, rates: PRATES, families: fams(b, true), minPeriod: 0.5, maxPeriod: PLANET_MAXP, t2: !NO_T2[key], steadyOnly: STEADY_BODY, maxTerms: 0 });
      const nh = merge(helio, d.byTag.helio), nr = merge(ratio, d.byTag.ratio), nl = d.byTag.lp ? merge(lp, d.byTag.lp) : lp, b1 = { ...bija, terms: nh, ratioTerms: nr, lpTerms: nl };
      if (!(rmsOf(lonRes(b1, C_FIT)) < r0 && rmsOf(lonRes(b1, C_HOLD)) < h0r)) break;
      helio = nh; ratio = nr; lp = nl;
    }
    const bb = { ...bija, terms: helio, ratioTerms: ratio, lpTerms: lp };
    log(`  ${key}: heliocentric ${helio.length} terms, distance ${ratio.length}, long-period ${lp.length} → ${st(lonRes(bb, C_FIT)).rmsArcsec.toFixed(2)}″ (holdout ${st(lonRes(bb, C_HOLD)).rmsArcsec.toFixed(2)}″)`);
  }
  const withHelio = { ...bija, terms: helio, ratioTerms: ratio, lpTerms: lp };
  if (form === 'nilakantha') {                    // the Earth–Moon offset again, on the residual the heliocentric series leaves
    const res0 = (b, C) => C.map((c) => wrap(at(b, c).longitude - c.s.sid[key])), d0 = C_FIT.map((c) => wrap(at({ ...withHelio, moonPull: (withHelio.moonPull || 0) + 1e-3 }, c).longitude - at(withHelio, c).longitude) / 1e-3);
    const y0 = res0(withHelio, C_FIT), dc = -y0.reduce((a, v, i) => a + v * d0[i], 0) / d0.reduce((a, v) => a + v * v, 0), trial = { ...withHelio, moonPull: (withHelio.moonPull || 0) + dc };
    const before = [rmsOf(y0), rmsOf(res0(withHelio, C_HOLD))], after = [rmsOf(res0(trial, C_FIT)), rmsOf(res0(trial, C_HOLD))];
    log(`  ${key} the Earth–Moon offset, refined: ${(trial.moonPull * 3600).toFixed(2)}″ at unit karṇa; ${(before[0] * 3600).toFixed(2)}″ → ${(after[0] * 3600).toFixed(2)}″ (holdout ${(before[1] * 3600).toFixed(2)}″ → ${(after[1] * 3600).toFixed(2)}″)`);
    if (after[0] < before[0] && after[1] < before[1]) withHelio.moonPull = trial.moonPull; }
  // the latitude on the chosen form: a scale, the node's bīja, a second harmonic
  const lr = (q) => C_FIT.map((c) => at({ ...withHelio, latScale: q[0] || 0, node: bp(q[1] || 0, q[2] || 0), lat2: q[3] || 0 }, c).latitude / 60 - c.s.lat[key]);
  const lq = PA.lm(lr, [...PA.lm(lr, [0, 0, 0]), 0]);
  const withLatP = { ...withHelio, latScale: lq[0], node: bp(lq[1], lq[2]), lat2: lq[3] };
  const geo = pursue({ name: `${key} longitude`, y: lonRes(withLatP, C_FIT), yH: lonRes(withLatP, C_HOLD), B: L_FIT, BH: L_HOLD, Tb: T_FIT, TbH: T_HOLD, combos, rates: PRATES, minPeriod: 0.5, maxPeriod: PLANET_MAXP, t2: !NO_T2[key], steadyOnly: STEADY_BODY, maxTerms: 200, minAmpArcsec: isGiant ? 0.01 : 0.1 });
  const lat = pursue({ name: `${key} latitude`, y: C_FIT.map((c) => at(withLatP, c).latitude / 60 - c.s.lat[key]), yH: C_HOLD.map((c) => at(withLatP, c).latitude / 60 - c.s.lat[key]), B: L_FIT, BH: L_HOLD, Tb: T_FIT, TbH: T_HOLD, combos, rates: PRATES, maxPeriod: PLANET_MAXP, t2: !NO_T2[key], steadyOnly: STEADY_BODY, maxTerms: 240, minAmpArcsec: 0.2 });
  bodies[key] = { ...withLatP, geoTerms: geo.terms, latTerms: lat.terms, fit: { form, textFormArcmin: rt * 60, nilakanthaFormArcmin: rn * 60, heliocentricTerms: helio.length, distanceTerms: ratio.length, longPeriodTerms: lp.length, longitude: { before: geo.before, after: geo.after, terms: geo.terms.length }, latitude: { before: lat.before, after: lat.after, terms: lat.terms.length } } };
}

// ── the candidate, verified through ss-tier itself on three grids ───────────────────────────────────────
const candidate = {
  frameRate: PLANETS_ONLY ? existingCand.frameRate : { ...frameRate, anchor: 'J2000.0', arcsecPerYear: fl.b * 36, lineResidualArcsec: { fit: st(frameRes(fit)).rmsArcsec, holdout: st(frameRes(hold)).rmsArcsec },
    what: `the ${TIER} frame onto Citrā: the line of (the tier's ayanāṃśa − the dṛk ayanāṃśa) on the fit grid, its constant and its rate; ss-tier adds it to every nirayaṇa longitude and takes it off the tier's ayanāṃśa (sāyana places follow), held beyond ±5 centuries like every bīja` },
  ayanamshaModel: PLANETS_ONLY ? existingCand.ayanamshaModel : { ...slowModel(ayanFit, 'linear'), what: 'the ayanāṃśa measured from the own series (its Citrā-pakṣa precession and nutation — the nutation the paramparā never had, Bradley 1748): it replaces the text\'s libration on the measured tier, so the sāyana places follow the true equinox at every date, also after the libration turns (≈2300 CE)' },
  obliquity: PLANETS_ONLY ? existingCand.obliquity : { ...slowModel(oblFit, 'hold'), what: 'the true obliquity measured from the own series (IAU 2006 mean + nutation): it replaces the text\'s 24° (SS 2.28) in the measured tier\'s sunrise, lagna and madhya-lagna; held at its window\'s edge beyond (the obliquity\'s swing is bounded)' },
  rotation: PLANETS_ONLY ? existingCand.rotation : { ...slowModel(rotFit, 'hold'), what: 'the Earth\'s rotation measured from the own series: the difference between its apparent sidereal time (IAU 2006 GAST + the Laṅkā meridian, at the civil instant as UT) and the text\'s meridian on the tier\'s own mean Sun and ayanāṃśa (SS 3.42: the mean Sun + the ayanāṃśa + the hour − 180°) — the equation of the equinoxes, the mean Sun\'s right ascension, ΔT\'s share; ss-tier adds UT1 − UTC exactly from the time scale below. It corrects the meridian of the measured tier\'s sunrise, lagna and madhya-lagna; held at its window\'s edge beyond, so in deep time the meridian stays on the tier\'s own Sun' },
  ...(DT_ON ? { timeScale: { leaps: M.IERS_TIME.leaps, ut1tai: M.IERS_TIME.ut1tai, what: 'the civil time scale (the IERS record, scripts/build-iers-time.cjs): TT − UTC = 32.184 s + TAI − UTC (the leap-second staircase) exactly, and UT1 − TAI every ten days (observed, then the Bulletin A prediction) from 1973; outside it ΔT below and UT1 = the civil time' } } : {}),
  bija: PLANETS_ONLY ? existingCand.bija : { sunMean: full.sunMean, sunApogee: full.sunApogee, moonMean: full.moonMean, moonApogee: full.moonApogee, node: full.node },
  termHoldCenturies: HOLD, termHoldNote: `every measured term's slow change (T, T²) is held at ±${HOLD} centuries, the edge of the window it was measured on; the bīja keep their ±5 centuries`,
  ...(DT_ON ? { deltaT: { ...DT_TABLE, source: 'math-core observedDeltaTSeconds at every year −1000…3000 (the historical reconstruction before 1800, the observed annual table 1800-2027, the standard prediction after)' }, deltaTNote: 'the measured forms run in dynamical time: the civil time + TT − UTC from the time scale (1973 to its last value), else + ΔT from the recorded table (linear between its years, held at −1000 and 3000): the Earth\'s day lengthens, which the paramparā could not know' } : {}),
  ...(SM_SECULAR.sun ? { secular: { ...SM_SECULAR, what: 'the own series\' slow parts of the mean Sun and Moon (siddhanta-drik.js L_E, L_M: Chebyshev in (jd − J2000 − tc)/ts, held at ±1 beyond 1800-2200), taken as they are' } } : {}),
  sunFit: PLANETS_ONLY ? existingCand.sunFit : { amplitudes: { sunManda: full.sunManda, sunManda2: full.sunManda2 } },
  moonFit: PLANETS_ONLY ? existingCand.moonFit : { amplitudes: Object.fromEntries(MOON_FORMS.map((k) => [k, full[k]])) },
  latFit: PLANETS_ONLY ? existingCand.latFit : { amplitudes: Object.fromEntries(LAT_FORMS.map((k) => [k, full[k]])) },
  nodeFit: PLANETS_ONLY ? existingCand.nodeFit : { amplitudes: Object.fromEntries(NODE_FORMS.map((k) => [k, full[k]])), crossingsFit: nodeFitSet.length, before: st(nodeRes([])), after: st(nodeRes(nodeQ)), holdout: st(nodeRes(nodeQ, nodeHoldSet, tnH)) },
  termsFit: PLANETS_ONLY ? existingCand.termsFit : { sunTerms: sunFit, moonTermsX: moonFit, moonLatTerms: latFitX, nodeTermsX: nodeFitX, basis: ST.X_BASIS, sunTermsLP: { terms: sunFit.byTag.lp, basis: ST.LP_BASIS }, moonTermsLP: { terms: moonFit.byTag.lp, basis: ST.LP_BASIS } },
  planets: true, planetBodies: (process.env.TTM_ONLY && existingCand) ? { ...existingCand.planetBodies, ...bodies } : bodies, planetBasis: ['Me', 'V', 'E', 'Ma', 'J', 'Sa'],
  elements: SERIES.elements, elementsNote: 'the own series\' measured mean elements (siddhanta-drik.js: a0 + n·(jd − 2451545), degrees and degrees a day) on which the planets\' long-period inequalities (lpTerms) are evaluated',
};
// compact the record (the browser loads it): every term's zero parts dropped, every amplitude rounded to 1e-10° (0.4 µas) — BEFORE the
// verification below, so the scores are those of the numbers stored
const r10 = (x) => Math.round(x * 1e10) / 1e10;
const compact = (terms) => terms.map((t) => { const o = { k: t.k }; for (const f of ['sin', 'cos', 'sinT', 'cosT', 'sinT2', 'cosT2']) if (t[f] && r10(t[f]) !== 0) o[f] = r10(t[f]); return o; }).filter((t) => Object.keys(t).length > 1);
if (!PLANETS_ONLY) {
  for (const f of Object.values(candidate.termsFit)) if (f && f.terms) f.terms = compact(f.terms);
  candidate.ayanamshaModel.terms = compact(candidate.ayanamshaModel.terms); candidate.obliquity.terms = compact(candidate.obliquity.terms);
}
for (const b of Object.values(candidate.planetBodies)) for (const f of ['terms', 'ratioTerms', 'geoTerms', 'latTerms', 'lpTerms']) if (b[f]) b[f] = compact(b[f]);
const measured = ST.measuredFromRecord({ measured: { candidates: { [CANDIDATE]: candidate } } }, CANDIDATE);
const KEYS_OUT = ['surya', 'candra', 'mangala', 'budha', 'guru', 'shukra', 'shani', 'rahu'];
function verify(set, name) {
  const pl = ST.placesOf(corr.mean, measured), r = Object.fromEntries([...KEYS_OUT, 'candraLat', 'rahuTrue'].map((k) => [k, []]));
  for (const s of set) { const p = pl(s.t), { planets } = ST.planetsAt(s.jd, s.t, p, measured);
    r.surya.push(wrap(p.sun - s.sid.surya)); r.candra.push(wrap(p.moon - s.sid.candra)); r.rahu.push(wrap(p.rahu - s.sid.rahu)); r.candraLat.push(p.moonLatitude - s.lat.candra);
    for (const [k, en] of Object.entries(PLANET_EN)) r[k].push(wrap(planets[en].longitude - s.sid[k])); }
  const out = Object.fromEntries(Object.entries(r).filter(([, a]) => a.length).map(([k, a]) => [k, st(a)]));
  log(`${name}: ` + Object.entries(out).map(([k, v]) => `${k} ${v.rmsArcsec.toFixed(2)}″/${v.maxArcsec.toFixed(1)}″`).join('  '));
  return out;
}
const grid97 = Array.from({ length: 1039 }, (_, i) => 2401141.5 + 97 * i);
candidate.score = { unit: 'arcseconds, the tier minus the dṛk tier, sidereal (Citrā-pakṣa); latitude in arcseconds', fit: verify(fit, 'fit'), holdout: verify(hold, 'holdout'), grid97: verify(samplesOf(grid97, 'grid97'), 'every 97 days 1862-2138') };
{ const pl = ST.placesOf(corr.mean, measured), store = { crossings: [] }, cn = (s) => ST.crossingNodeOf(pl, s.t, store);
  candidate.trueNodeByCrossing = process.env.TTM_NODE_SERIES !== '1';            // the own series' definition on the tier's own Moon (the series of terms kept as the places' fallback)
  candidate.score.trueNode = { fit: st(nodeFitSet.map((s, i) => wrap((candidate.trueNodeByCrossing ? cn(s) : pl(s.t).rahuTrue) - tnF[i]))), holdout: st(nodeHoldSet.map((s, i) => wrap((candidate.trueNodeByCrossing ? cn(s) : pl(s.t).rahuTrue) - tnH[i]))),
    series: { holdout: st(nodeHoldSet.map((s, i) => wrap(pl(s.t).rahuTrue - tnH[i]))) }, against: 'the dṛk true node (the Moon\'s latitude crossings, linear between them)', method: candidate.trueNodeByCrossing ? 'the same crossing method on the tier\'s own Moon (ss-tier crossingNode)' : 'the measured series on the mean node' };
  log(`true node: ${candidate.score.trueNode.fit.rmsArcsec.toFixed(1)}″ (holdout ${candidate.score.trueNode.holdout.rmsArcsec.toFixed(1)}″)`); }
const edges = samplesOf([...Array.from({ length: 730 }, (_, i) => jdOfYear(1806) + 7 * i), ...Array.from({ length: 730 }, (_, i) => jdOfYear(2180) + 7 * i)], 'edges-time');
candidate.score.edges = { ...verify(edges, 'the temporal holdouts, 1806-1820 and 2180-2194 (outside the fit window, never fitted)'), grid: '1806-1820 and 2180-2194, every 7 days (the own series read through SiddhantaTier.measurementRows)' };
const served = samplesOf([...Array.from({ length: 626 }, (_, i) => 2396758.5 + 7 * i), ...Array.from({ length: 626 }, (_, i) => 2501950.5 + 7 * i)], 'edges');
candidate.score.servedEdges = { ...verify(served, 'the served span\'s ends, 1850-1862 and 2138-2150 (inside the fit window)'), grid: '1850-1862 and 2138-2150, every 7 days' };
{ const ay = (set) => st(set.map((s) => ST.ayanamshaDeg(s.jd, { samskara: TIER, measured }) - s.ayD)); candidate.score.ayanamsha = { fit: ay(fit), holdout: ay(hold), against: 'the own series\' true Citrā-pakṣa ayanāṃśa' };
  log(`ayanāṃśa as served: ${candidate.score.ayanamsha.holdout.rmsArcsec.toFixed(3)}″ rms held out`); }
// the lagna and the madhya-lagna as served (the measured rotation, obliquity and ayanāṃśa) against the own series' (siddhanta-tier.js
// lagna: IAU 2006 GAST at UT1, true obliquity), on the holdout grid inside the served span, at five sites in turn
{ const SITES = [[require('../../yantra/meridian.js').UJJAYINI_LAT_DEG, require('../../yantra/meridian.js').MERIDIAN_DEG], [28.6139, 77.209], [13.0827, 80.2707], [9.9312, 76.2673], [34.0837, 74.7973]], la = [], mc = [];
  hold.filter((s) => SERVED(s)).forEach((s, i) => { const [lat, lon] = SITES[i % SITES.length], site = { latitude: lat, longitude: lon }, o = { samskara: TIER, measured };
    const own = SDT.lagna(s.jd, lat, lon), asc = ST.lagna(s.jd, site, o), md = ST.meridian(s.jd, site, o);
    la.push(wrap((typeof asc === 'number' ? asc : asc.longitude) - own.asc)); mc.push(wrap(md.madhyaLagna.longitude - own.mc)); });
  candidate.score.lagna = { ...st(la), against: 'the own series\' lagna (siddhanta-tier.js: IAU 2006 GAST at UT1, the true obliquity, the true Citrā-pakṣa ayanāṃśa) on the holdout grid 1850-2150, at Ujjain, Delhi, Chennai, Kochi and Srinagar in turn' };
  candidate.score.madhyaLagna = { ...st(mc), against: 'the own series\' madhya-lagna, the same instants and sites' };
  log(`lagna as served: ${candidate.score.lagna.rmsArcsec.toFixed(2)}″ rms (max ${candidate.score.lagna.maxArcsec.toFixed(2)}″), madhya-lagna ${candidate.score.madhyaLagna.rmsArcsec.toFixed(2)}″ rms`); }
candidate.fittedOn = `1820-2180, ${N} instants on an irregular (golden-ratio) lattice; holdout ${N} instants between them; the true node at every fourth instant`;
candidate.method = `${TIER}: the measured frame onto Citrā; Levenberg–Marquardt through ss-tier placesOf on the nirayaṇa residual — the node's bīja, the Sun's (mean and apogee bīja, epicycle scale, second harmonic), the Moon's (mean and apogee bīja, the scale, Munjāla's dvitīya, the variation, the annual equation, the second harmonic, the reduction, five small terms); then the terms the paramparā never had by orthogonal matching pursuit on the wide basis (D, g, g′, F, Me, V, E, Ma, J, Sa), each kept only if it lowers the holdout too, with its slow change where that holds out; the Moon's latitude (forms, then series); the true node (forms, at the dṛk crossings); each star-planet in both forms (the text's four steps, Nīlakaṇṭha's placement), the better kept, then its latitude, then its geocentric and latitude series on the six mean longitudes`;
candidate.method += '. Since 2026-10-16: (1) the measured forms run in dynamical time t + ΔT (the Earth\'s day lengthens); (2) the mean Sun, Moon and planets take the own series\' slow parts (its Chebyshev over 1800-2200) and the planets its long-period inequalities (the great inequality with the perihelion in its argument, Uranus and Neptune) on its measured elements, as they are, so no free term needs T² or a period beyond 40 years; (3) the measured Nīlakaṇṭha form takes the śīghra epicycle at its mean size (no odd/even-quadrant corner: the exact geometry of the two orbits); (4) the true node by the own series\' own crossing method on the tier\'s own Moon; (5) every term\'s slow change held at the fit window\'s ±1.8 centuries; (6) the fit window 1820-2180 (the served span 1850-2150 inside it; 1806-1820 and 2180-2194 held out in time); a new column the chosen ones already carry (95%) is refused'
candidate.isDefault = true;
candidate.generatedBy = `node scripts/text-tier-measure.cjs --tier ${TIER} --n ${N} --write`;
candidate.what = 'the paramparā\'s forms with every number measured, and the terms it never had (each measured, each held out): the tier measured against the own series term by term (its held-out residuals are in score)';
if (process.argv.includes('--write') && process.env.TTM_ONLY) throw new Error('TTM_ONLY is for experiments: it does not write');
if (process.env.TTM_OUT) { fs.writeFileSync(process.env.TTM_OUT, JSON.stringify(candidate)); log(`experiment candidate → ${process.env.TTM_OUT}`); }
if (process.argv.includes('--write')) {
  const rec = JSON.parse(fs.readFileSync(REC_PATH, 'utf8'));
  rec.measured.candidates[CANDIDATE] = candidate;
  delete rec.measured.sauraBija;
  fs.writeFileSync(REC_PATH, JSON.stringify(rec, null, 1) + '\n');
  log(`wrote measured.candidates['${CANDIDATE}'] into ${path.relative(ROOT, REC_PATH)} — now: node parampara-record.js --write`);
}
