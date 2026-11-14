// bija-series.mjs — the three-layer bīja series on the lattice N = 30⁸ arc-spandas a turn (D1; written on 2⁷·3⁸·5⁹ — bija-series.json is that run), fitted to our N-body and judged on a span
// it never sees. For each graha k:  λ_N-body,k(t) = λ_text,k(t) + Δλ_k(t),  Δλ_k = δλ_sec + δλ_res + δλ_metric, where
//   λ_text  the Sūrya-Siddhānta's true place as the formulary states it (shastra.ts)
//   sec     phase (whole spandas) + ΔB_k·t (ΔB_k whole revolutions per kalpa) + acceleration·τ² (whole spandas per millennium²);
//           and the same three for every ucca and pāta, from the N-body's own mean apse and node (the wheels the periodic terms ride on)
//   res     Σ (C cos + S sin) of integer locks of those wheels (C, S whole spandas): the text's manda and śīghra kendras (the shape of
//           its geometry), the synodic pulses of every massive planet, the 2:5 (Guru–Śani), the 8:13 (Śukra–Earth); the Moon's
//           D, l, l′, F; the node's
//   metric  τ·(C cos + S sin) of the manda kendra (whole spandas per millennium: what is left of the perihelion drift)
// Fit: Kali start → 1500 CE (least squares); judged: 1500 → 2300 CE. N spandas to the turn: 1″ = 506,250 spandas (30⁸).
import fs from 'node:fs';
import { createRequire } from 'node:module';
const { shastraGrahas, shastraMeans } = await import(require('../_roots.js').MAHAKAAL + 'sarva-pariksha/shastra/shastra.ts');
const DIR = new URL('.', import.meta.url).pathname, META = JSON.parse(fs.readFileSync(DIR + 'nbody-ours.meta.json', 'utf8'));
const W = META.width, raw = fs.readFileSync(DIR + 'nbody-ours.bin'), F = new Float64Array(raw.buffer, raw.byteOffset, raw.length / 8), NS = F.length / W;
const col = Object.fromEntries(META.columns.map((c, i) => [c.split(' ')[0], i]));
const TWO_PI = 2 * Math.PI, N_DAY = Number(createRequire(import.meta.url)(require('../_roots.js').YANTRA + 'spanda-lattice.js').N_SPANDAS), SP = N_DAY / TWO_PI, C = 1577917828, KALPA = 1000 * C, AS = 206264.80624709636;
const wrap = (x) => x - TWO_PI * Math.round(x / TWO_PI), arcmin = Math.PI / 10800;
const T_SPLIT = 1500 * 365.2425 + 3101 * 365.25;                       // ≈ civil day of 1500 CE (the fit/judge boundary)
// the N-body's samples, then the 102 instants NASA was read at (today, and 1 January of 1950…2050: jagat/tulana-out.json,
// NASA on our ayanāṃśa) appended after them — the fit and the judgement use only the N-body's rows
const NASA = JSON.parse(fs.readFileSync(require('../_roots.js').MAHAKAAL + 'sarva-pariksha/jagat/tulana-out.json', 'utf8'));
const NA = NASA.length, NT = NS + NA, t = new Float64Array(NT), MILL = 365250, KALPA_MILL = 1000 * 1577917828 / MILL;
for (let i = 0; i < NS; i++) t[i] = F[i * W];
const MER = createRequire(import.meta.url)('../../yantra/meridian.js');   // the series' own day: Laṅkā midnight on the record meridian (RECORD_MERIDIAN_DEG, D13 rule A)
for (let j = 0; j < NA; j++) t[NS + j] = NASA[j].ut - MER.KALI_JD0 + MER.RECORD_MERIDIAN_DEG / 360;
const val = (name, i) => (i < NS ? F[i * W + col[name]] : NaN);
// ── the text at every sample ────────────────────────────────────────────────────────────────────────────────────────────────
const KEYS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'rahu'], NB = { sun: 'sun', moon: 'moon', mercury: 'mercury', venus: 'venus', mars: 'mars', jupiter: 'jupiter', saturn: 'saturn', rahu: 'moonNode' };
const TEXT = Object.fromEntries(KEYS.map((k) => [k, new Float64Array(NT)])), MEAN = {};
for (const k of ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'moonApogee', 'node', 'sunApogee', 'marsApogee', 'mercuryApogee', 'jupiterApogee', 'venusApogee', 'saturnApogee', 'marsNode', 'mercuryNode', 'jupiterNode', 'venusNode', 'saturnNode']) MEAN[k] = new Float64Array(NT);
for (let i = 0; i < NT; i++) {
  const g = shastraGrahas(t[i]), m = shastraMeans(t[i]);
  for (const k of KEYS) TEXT[k][i] = g[k].lonDeg * Math.PI / 180;
  for (const k in MEAN) MEAN[k][i] = m[k] * arcmin;
}
const unwrap = (a) => { const o = Float64Array.from(a); for (let i = 1; i < o.length; i++) o[i] = o[i - 1] + wrap(o[i] - o[i - 1]); return o; };
for (const k in MEAN) MEAN[k] = unwrap(MEAN[k]);
// ── least squares (normal equations, partial pivoting) ──────────────────────────────────────────────────────────────────────
function lsq(idx, y, cols) {
  const m = cols.length, N = new Float64Array(m * m), r = new Float64Array(m), row = new Float64Array(m);
  for (const i of idx) { for (let c = 0; c < m; c++) row[c] = cols[c](i); const yi = y[i]; for (let a = 0; a < m; a++) { const ra = row[a]; r[a] += ra * yi; const o = a * m; for (let c = a; c < m; c++) N[o + c] += ra * row[c]; } }
  const A = []; for (let a = 0; a < m; a++) { const v = new Array(m + 1); for (let c = 0; c < m; c++) v[c] = c >= a ? N[a * m + c] : N[c * m + a]; v[m] = r[a]; A.push(v); }
  // elimination on the symmetric normal matrix, no row swaps; a column whose pivot falls below 1e-11 of its own diagonal is
  // dependent on the ones before it and is dropped (coefficient 0)
  const diag = A.map((r, i) => r[i]), drop = new Array(m).fill(false);
  for (let c = 0; c < m; c++) { if (!(A[c][c] > 1e-11 * diag[c])) { drop[c] = true; continue; } for (let q = c + 1; q < m; q++) { const g = A[q][c] / A[c][c]; if (g) for (let k = c; k <= m; k++) A[q][k] -= g * A[c][k]; } }
  const x = new Array(m).fill(0); for (let q = m - 1; q >= 0; q--) { if (drop[q]) continue; let s = A[q][m]; for (let k = q + 1; k < m; k++) if (!drop[k]) s -= A[q][k] * x[k]; x[q] = s / A[q][q]; } return x;
}
const every = (step, lo, hi) => { const o = []; for (let i = 0; i < NS; i += step) if (t[i] >= lo && t[i] < hi) o.push(i); return o; };   // N-body rows only
// ── layer 1 for the wheels: each ucca and pāta from the N-body's own mean apse and node (a whole ΔB a kalpa, a phase in spandas) ─
const WHEEL = {   // text wheel → N-body column, and the offset between them (the text's ucca is the aphelion / apogee)
  sunApogee: ['earthPeri', 0], moonApogee: ['moonPerigee', Math.PI], node: ['moonNode', 0],
  marsApogee: ['marsPeri', Math.PI], mercuryApogee: ['mercuryPeri', Math.PI], jupiterApogee: ['jupiterPeri', Math.PI], venusApogee: ['venusPeri', Math.PI], saturnApogee: ['saturnPeri', Math.PI],
  marsNode: ['marsNode', 0], mercuryNode: ['mercuryNode', 0], jupiterNode: ['jupiterNode', 0], venusNode: ['venusNode', 0], saturnNode: ['saturnNode', 0],
};
const FIT = every(5, 0, T_SPLIT), wheelBija = {}, WH = {};
for (const [w, [c, off]] of Object.entries(WHEEL)) {
  const nb = unwrap(Float64Array.from({ length: NS }, (_, i) => val(c, i) + off)), d = Float64Array.from({ length: NS }, (_, i) => wrap(nb[i] - MEAN[w][i]));
  const dd = unwrap(d), x = lsq(FIT, dd, [() => 1, (i) => t[i] / MILL, (i) => (t[i] / MILL) ** 2]);   // (MEAN is on every row; the N-body only on its own)
  const dB = Math.round(x[1] * KALPA_MILL / TWO_PI), x2 = lsq(FIT, Float64Array.from(dd, (v, i) => v - dB * TWO_PI * t[i] / KALPA), [() => 1, (i) => (t[i] / MILL) ** 2]);
  const phase = Math.round(x2[0] * SP), acc = Math.round(x2[1] * SP);
  wheelBija[w] = { deltaB_revPerKalpa: dB, phaseSpandas: phase, accelSpandasPerMillennium2: acc };
  WH[w] = Float64Array.from({ length: NT }, (_, i) => MEAN[w][i] + phase / SP + dB * TWO_PI * t[i] / KALPA + acc / SP * (t[i] / MILL) ** 2);
}
// ── the arguments (integer locks of the corrected wheels) ───────────────────────────────────────────────────────────────────
const helio = { mercury: MEAN.mercury, venus: MEAN.venus, earth: Float64Array.from(MEAN.sun, (x) => x + Math.PI), mars: MEAN.mars, jupiter: MEAN.jupiter, saturn: MEAN.saturn };   // NT rows
const trig = (fn) => [(i) => Math.cos(fn(i)), (i) => Math.sin(fn(i))];
function basis(k) {
  const cols = [() => 1, (i) => t[i] / MILL, (i) => (t[i] / MILL) ** 2], names = ['phase', 'rate', 'accel τ²'], add = (nm, fn) => { cols.push(...trig(fn)); names.push(nm + ' cos', nm + ' sin'); };
  if (k === 'sun') {
    const ka = (i) => MEAN.sun[i] - WH.sunApogee[i], D = (i) => MEAN.moon[i] - MEAN.sun[i];
    for (let q = 1; q <= 4; q++) add(`${q}κ☉`, (i) => q * ka(i));
    const kaT = (i) => MEAN.sun[i] - MEAN.sunApogee[i];        // the text's own manda kendra (its equation, to be taken out)
    for (let q = 1; q <= 4; q++) add(`${q}κ☉(text)`, (i) => q * kaT(i));
    for (let p = 1; p <= 2; p++) add(`${p}D`, (i) => p * D(i));
    for (const j of ['venus', 'mars', 'jupiter', 'saturn']) for (let c = 1; c <= 4; c++) for (const b of [-1, 0, 1]) add(`${c}(λ̄${j}−λ̄⊕)${b ? (b > 0 ? '+' : '−') + 'κ☉' : ''}`, (i) => c * (helio[j][i] - helio.earth[i]) + b * ka(i));
    for (const b of [-1, 0, 1]) add(`8:13${b ? (b > 0 ? '+' : '−') + 'κ☉' : ''}`, (i) => 13 * helio.earth[i] - 8 * helio.venus[i] + b * ka(i));
    cols.push((i) => t[i] / MILL * Math.cos(ka(i)), (i) => t[i] / MILL * Math.sin(ka(i))); names.push('τ·κ☉ cos', 'τ·κ☉ sin');
  } else if (k === 'moon' || k === 'rahu') {
    const D = (i) => MEAN.moon[i] - MEAN.sun[i], l = (i) => MEAN.moon[i] - WH.moonApogee[i], lp = (i) => MEAN.sun[i] - WH.sunApogee[i], Fa = (i) => MEAN.moon[i] - WH.node[i];
    const seen = new Set();
    for (let a = 0; a <= 4; a++) for (let b = -3; b <= 3; b++) for (let c = -2; c <= 2; c++) for (const d of [-2, 0, 2]) {
      if (Math.abs(a) + Math.abs(b) + Math.abs(c) + Math.abs(d) > 4 || (!a && !b && !c && !d)) continue;
      const v = [a, b, c, d], s = v.find((x) => x !== 0) < 0 ? v.map((x) => -x) : v, key = s.join(','); if (seen.has(key)) continue; seen.add(key);
      add(`${s[0]}D${s[1] >= 0 ? '+' : ''}${s[1]}l${s[2] >= 0 ? '+' : ''}${s[2]}l′${s[3] >= 0 ? '+' : ''}${s[3]}F`, (i) => s[0] * D(i) + s[1] * l(i) + s[2] * lp(i) + s[3] * Fa(i));
    }
    if (k === 'rahu') {   // the Earth's orbit plane tilts away from the fixed plane of the Kali start: seen in that plane the node gains
      // a term on its own wheel that grows with the tilt (τ, τ²), and its main pulse 2(λ̄☉ − Ω) changes size with it
      const Om = (i) => WH.node[i];
      for (const p of [0, 1, 2]) { cols.push((i) => (t[i] / MILL) ** p * Math.cos(Om(i)), (i) => (t[i] / MILL) ** p * Math.sin(Om(i))); names.push(`τ^${p}·Ω cos`, `τ^${p}·Ω sin`); }
      cols.push((i) => t[i] / MILL * Math.cos(2 * Fa(i) - 2 * D(i)), (i) => t[i] / MILL * Math.sin(2 * Fa(i) - 2 * D(i))); names.push('τ·(2F−2D) cos', 'τ·(2F−2D) sin');
    }
    if (k === 'moon') {
      const lT = (i) => MEAN.moon[i] - MEAN.moonApogee[i];      // the text's own manda kendra (its one equation, to be taken out)
      for (let q = 1; q <= 4; q++) add(`${q}l(text)`, (i) => q * lT(i));
      cols.push((i) => t[i] / MILL * Math.cos(l(i)), (i) => t[i] / MILL * Math.sin(l(i))); names.push('τ·l cos', 'τ·l sin');
    }
  } else {
    const inner = k === 'mercury' || k === 'venus', H = helio[k], ucca = WH[k + 'Apogee'], pata = WH[k + 'Node'];
    const km = (i) => (inner ? MEAN.sun[i] : MEAN[k][i]) - ucca[i], ks = (i) => (inner ? MEAN[k][i] - MEAN.sun[i] : MEAN.sun[i] - MEAN[k][i]);
    // (śīghra harmonics to 12: near conjunction or opposition the geocentric projection is sharp)
    for (let a = 0; a <= 3; a++) for (let b = -12; b <= 12; b++) { if (a === 0 && b <= 0) continue; add(`${a}κm${b >= 0 ? '+' : ''}${b}κs`, (i) => a * km(i) + b * ks(i)); }
    // the text's own manda kendra (its four steps on its own ucca, to be taken out), with the śīghra kendra it is mixed with
    const kmT = (i) => (inner ? MEAN.sun[i] : MEAN[k][i]) - MEAN[k + 'Apogee'][i];
    for (let a = 1; a <= 3; a++) for (let b = -6; b <= 6; b++) add(`${a}κm(text)${b >= 0 ? '+' : ''}${b}κs`, (i) => a * kmT(i) + b * ks(i));
    for (let b = -2; b <= 2; b++) add(`2u${b >= 0 ? '+' : ''}${b}κs`, (i) => 2 * (H[i] - pata[i]) + b * ks(i));
    // (the Earth's synodic angle is the śīghra kendra itself, ± ½ turn: its pulses are the κs harmonics above)
    for (const j of ['venus', 'jupiter', 'saturn']) if (j !== k) for (let c = 1; c <= 3; c++) for (const b of [-1, 0, 1]) add(`${c}(λ̄${j}−λ̄${k})${b ? (b > 0 ? '+' : '−') + 'κs' : ''}`, (i) => c * (helio[j][i] - H[i]) + b * ks(i));
    if (k === 'jupiter' || k === 'saturn') {   // the 2:5: its terms ride on both perihelia, so with ± the manda kendra; its second harmonic; its slow drift
      const PHI = (i) => 5 * helio.saturn[i] - 2 * helio.jupiter[i], kmO = (i) => (k === 'jupiter' ? MEAN.saturn[i] - WH.saturnApogee[i] : MEAN.jupiter[i] - WH.jupiterApogee[i]);
      for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) add(`2:5${a ? (a > 0 ? '+κm' : '−κm') : ''}${b ? (b > 0 ? '+κs' : '−κs') : ''}`, (i) => PHI(i) + a * km(i) + b * ks(i));
      for (const a of [-1, 1]) add(`2:5${a > 0 ? '+' : '−'}κm(other)`, (i) => PHI(i) + a * kmO(i));
      add('2·(2:5)', (i) => 2 * PHI(i));
      cols.push((i) => t[i] / MILL * Math.cos(PHI(i)), (i) => t[i] / MILL * Math.sin(PHI(i))); names.push('τ·2:5 cos', 'τ·2:5 sin');
    }
    if (k === 'venus') for (const b of [-1, 0, 1]) add(`8:13${b ? (b > 0 ? '+' : '−') + 'κs' : ''}`, (i) => 13 * helio.earth[i] - 8 * helio.venus[i] + b * ks(i));
    for (const b of [0, 1, -1]) { cols.push((i) => t[i] / MILL * Math.cos(km(i) + b * ks(i)), (i) => t[i] / MILL * Math.sin(km(i) + b * ks(i))); names.push(`τ·(κm${b ? (b > 0 ? '+κs' : '−κs') : ''}) cos`, `τ·(κm${b ? (b > 0 ? '+κs' : '−κs') : ''}) sin`); }
  }
  return { cols, names };
}
// ── fit, integerise, judge ──────────────────────────────────────────────────────────────────────────────────────────────────
const JUDGE = every(2, T_SPLIT, Infinity), out = { split: { fitTo: '1500 CE', judge: '1500 → 2300 CE' }, wheelBija, grahas: {} }, AT = NASA.map(() => ({}));
for (const k of KEYS) {
  const t0 = Date.now(), y = Float64Array.from({ length: NS }, (_, i) => wrap(val(NB[k], i) - TEXT[k][i])), yu = unwrap(y);
  const { cols, names } = basis(k), FITk = every(k === 'moon' || k === 'rahu' ? 1 : 2, 0, T_SPLIT);   // 2-day spacing for the Moon and node, 4-day for the rest: no term aliases
  const x = lsq(FITk, yu, cols);
  // integers: the rate as whole revolutions a kalpa; then every other coefficient refitted with it fixed and rounded to spandas
  const dB = Math.round(x[1] * KALPA_MILL / TWO_PI), yr = Float64Array.from(yu, (v, i) => v - dB * TWO_PI * t[i] / KALPA);
  const cols2 = cols.filter((_, c) => c !== 1), x2 = lsq(FITk, yr, cols2), ints = x2.map((v) => Math.round(v * SP));
  const model = (i) => dB * TWO_PI * t[i] / KALPA + ints.reduce((s, q, c) => s + q / SP * cols2[c](i), 0);
  const stat = (idx) => { let s = 0, mx = 0; for (const i of idx) { const e = wrap(yu[i] - model(i)) * AS; s += e * e; mx = Math.max(mx, Math.abs(e)); } return { rmsArcsec: Math.sqrt(s / idx.length), maxArcsec: mx }; };
  const before = (idx) => { let s = 0, mx = 0; for (const i of idx) { const e = wrap(yu[i]) * AS; s += e * e; mx = Math.max(mx, Math.abs(e)); } return { rmsArcsec: Math.sqrt(s / idx.length), maxArcsec: mx }; };
  const names2 = names.filter((_, c) => c !== 1), terms = names2.map((nm, c) => [nm, ints[c]]).filter(([, v]) => v !== 0);
  out.grahas[k] = { deltaB_revPerKalpa: dB, terms: terms.length, coefficients: Object.fromEntries(terms), textMinusNbody: { fit: before(FITk), unseen: before(JUDGE) }, afterBija: { fit: stat(FITk), unseen: stat(JUDGE) } };
  const g = out.grahas[k];
  for (let j = 0; j < NA; j++) { const i = NS + j, tb = (TEXT[k][i] + model(i)) * 180 / Math.PI, nasa = NASA[j].nasa[k];
    AT[j][k] = { text: TEXT[k][i] * 180 / Math.PI, textPlusBija: ((tb % 360) + 360) % 360, nasa, textMinusNasaArcmin: wrap((TEXT[k][i] * 180 / Math.PI - nasa) * Math.PI / 180) * AS / 60, textPlusBijaMinusNasaArcmin: wrap((tb - nasa) * Math.PI / 180) * AS / 60 }; }
  console.log(`${k.padEnd(8)} ΔB ${String(dB).padStart(7)} rev/kalpa, ${String(terms.length).padStart(3)} terms (${((Date.now() - t0) / 1000).toFixed(0)} s) | text − N-body rms ${(g.textMinusNbody.unseen.rmsArcsec / 60).toFixed(2)}′ → with bīja: fit ${g.afterBija.fit.rmsArcsec.toFixed(2)}″, unseen ${g.afterBija.unseen.rmsArcsec.toFixed(2)}″ (max ${g.afterBija.unseen.maxArcsec.toFixed(2)}″)`);
}
fs.writeFileSync(DIR + 'bija-series.json', JSON.stringify(out, null, 1));
fs.writeFileSync(DIR + 'bija-vs-nasa.json', JSON.stringify(AT.map((r, j) => ({ ut: NASA[j].ut, ...r })), null, 1));
console.log('text + bīja against NASA on our ayanāṃśa — now, and over 1950–2050 (101 instants): rms / max (′)');
for (const k of KEYS) { const now = AT[0][k], g = AT.slice(1).map((r) => r[k]), rm = (f) => Math.sqrt(g.reduce((s, r) => s + f(r) ** 2, 0) / g.length), mx = (f) => Math.max(...g.map((r) => Math.abs(f(r))));
  console.log(`  ${k.padEnd(8)} now: text ${now.textMinusNasaArcmin.toFixed(1)}′ → text + bīja ${now.textPlusBijaMinusNasaArcmin.toFixed(1)}′ | 1950–2050 text ${rm((r) => r.textMinusNasaArcmin).toFixed(1)} / ${mx((r) => r.textMinusNasaArcmin).toFixed(1)} → text + bīja ${rm((r) => r.textPlusBijaMinusNasaArcmin).toFixed(1)} / ${mx((r) => r.textPlusBijaMinusNasaArcmin).toFixed(1)}`); }
console.log('wheel bījas (whole revolutions a kalpa):', Object.entries(wheelBija).map(([w, b]) => `${w} ${b.deltaB_revPerKalpa}`).join(', '));
