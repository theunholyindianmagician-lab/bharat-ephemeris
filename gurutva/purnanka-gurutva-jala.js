'use strict';
/**
 * purnanka-gurutva-jala.js — our own N-body on the Sūrya-Siddhānta's integer lattice (owner, 2026-10-27).
 *
 * THE LATTICE
 *   time    the spanda of the turn, N = 30⁸ (purnanka-bandha-tantra.js N_DAY; D1/D1a/D1c); the step is one civil ghaṭī, 1/60 of a
 *           civil day = N·R/(60·S) spandas (an exact rational: the civil day is not whole on the turn clock)
 *   length  30¹⁴ units to Earth's orbit (a⊕ = 1, as the text's śīghra epicycles measure every orbit against it)
 *   state   every position an exact integer; the step x(k+1) = x(k) + d(k+1), d(k+1) = d(k) + F(x(k)) with d and F integers —
 *           the Störmer–Verlet step on the lattice: exactly reversible (run it backward and every integer returns), and the same
 *           integers on any machine. F is the pull, h²·a·30¹⁴ rounded to the lattice; a is computed from the integer positions
 *           (IEEE doubles, correctly rounded), so F is a fixed function of the state.
 *
 * THE BĪJA (the seed, at the Kali start, Laṅkā midnight, ahargaṇa 0) — the locks alone (§12 of the bandha tantra):
 *   each graha's rate n (its bhagaṇa ÷ the civil days), mean place, ucca and pāta (1.29–1.47), e from its manda epicycle,
 *   i from its greatest latitude (1.68–1.70); for Budha and Śukra the śīghrocca is their own wheel.
 *   GM☉: Kepler's third law in its discrete form on the text's own year — the lattice step turns a circular orbit of radius a
 *   by θ when GM = 2a³(1 − cos θ)/h², so Earth (a = 1) at θ = n⊕h fixes GM☉, and every other orbit's a follows from its own
 *   bhagaṇa: a³ = (1 − cos θ⊕)/(1 − cos θ) (each a the radius the lattice orbit needs to keep the text's rate exactly).
 *   The sine is the true sine (Mādhava's series, to double precision).
 *
 * THE MASSES are not in the text. They are measured from the locks: each planet's mass from the pulse it raises on the others
 * (scripts/gurutva/masses-from-locks.js), given here as μ = m/m☉.
 */
const T = require('../yantra/purnanka-bandha-tantra.js');

const { SAVANA_DAY_SPANDAS, Q } = require('../yantra/spanda-lattice.js');
const N_DAY = T.N_DAY;                                   // spandas a turn (30⁸: D1/D1a)
const STEP_SPANDAS = SAVANA_DAY_SPANDAS.div(Q(60n));   // one civil ghaṭī in spandas of the turn: N·R/(60·S), exact (D1c)
const LEN = 30n ** 14n, LENf = Number(LEN);          // lattice units to a⊕
const H_DAY = 1 / 60;                                  // the step in civil days (1/60)
const BODIES = ['sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn'];

/** the bīja elements from the locks, and the lattice's GM☉ and radii. */
/** Refuse a mass the Loha ledger forbids: masses-from-locks.json gives Mars NEGATIVE, Mercury 1e-12 (unresolved) and Jupiter 1/1849
 *  (77% off the accepted 1/1047) — only Venus, Earth, Saturn are usable there; Guru/Śani come from masses-fb.json (1571.99, 5256.69). */
function guardMasses(mu) {
  for (const [k, v] of Object.entries(mu || {})) {
    if (v === undefined || v === null) continue;
    if (typeof v !== 'number' || !Number.isFinite(v)) throw new RangeError(`gurutva: mass of ${k} must be a finite number (μ = m/m☉)`);
    if (v < 0) throw new RangeError(`gurutva: mass of ${k} is negative (${v}) — masses-from-locks.json's ${k} is rejected (khagolshastra Loha ledger); use the measured masses`);
    if (v > 0 && v < 1e-9) throw new RangeError(`gurutva: mass of ${k} = ${v} is below 1e-9 (unresolved) — masses-from-locks.json's ${k} is rejected (Loha ledger)`);
  }
  return mu || {};
}
function elements(h = H_DAY, mu = {}, nScale = {}, withMoon = false) {
  mu = guardMasses(mu);
  const S = T.bijaSeed(), b = S.bodies, thE = b.earth.n * h, muEM = (mu.earth || 0) + (withMoon ? mu.moon || 0 : 0);
  const vers = (th) => 2 * Math.sin(th / 2) ** 2;          // 1 − cos θ without cancellation (θ is ~1e-5 rad a step)
  // Earth (a = 1) circles the Sun under GM☉(1 + μ⊕): that fixes GM☉; each orbit's a under GM☉(1 + μ) at its own rate,
  // the bīja (nScale): the seed's Kepler rate, ×nScale, so that the N-body's own mean motion is the text's bhagaṇa (tuneRates);
  // the radius follows from that rate by the discrete Kepler law, so seed, rate and radius stay one Kepler orbit
  // with the Moon as a body, "earth" is the Earth alone and its orbit is the Earth–Moon pair's, under GM☉(1 + μ⊕ + μ☾)
  const GMsun = 2 * vers(thE) / (h * h) / (1 + muEM);
  const out = { GMsun, bodies: {} };
  for (const k of BODIES.slice(1)) {
    const x = b[k], n = x.n * (nScale[k] || 1), th = n * h, m = k === 'earth' ? muEM : mu[k] || 0;
    out.bodies[k] = { n, nText: x.n, L: x.L, varpi: x.varpi, Om: x.Om, i: x.i, e: x.e, a: Math.cbrt(GMsun * (1 + m) * h * h / (2 * vers(th))) };
  }
  if (withMoon) {   // the Moon about the Earth (geocentric): its rate, mean place, apogee, node, e and i from the locks; a by Kepler under GM☉(μ⊕ + μ☾)
    const x = b.moon, n = x.n * (nScale.moon || 1), th = n * h;
    if (!(muEM > 0)) throw new RangeError('the Moon needs the Earth\'s and its own mass');
    out.bodies.moon = { n, nText: x.n, L: x.L, varpi: x.varpi, Om: x.Om, i: x.i, e: x.e, a: Math.cbrt(GMsun * muEM * h * h / (2 * vers(th))), geocentric: true };
  }
  return out;
}

/** heliocentric position (AU, the text's sidereal ecliptic) on the Kepler orbit at time t (days from the Kali start). */
function keplerPos(el, GM, t) {
  const D2R = Math.PI / 180, M = (el.L - el.varpi) * D2R + el.n * t, e = el.e;
  let E = M; for (let k = 0; k < 40; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const xo = el.a * (Math.cos(E) - e), yo = el.a * Math.sqrt(1 - e * e) * Math.sin(E);
  const w = (el.varpi - el.Om) * D2R, Om = el.Om * D2R, i = el.i * D2R;
  const xw = xo * Math.cos(w) - yo * Math.sin(w), yw = xo * Math.sin(w) + yo * Math.cos(w);
  return [xw * Math.cos(Om) - yw * Math.cos(i) * Math.sin(Om), xw * Math.sin(Om) + yw * Math.cos(i) * Math.cos(Om), yw * Math.sin(i)];
}

/**
 * The system on the lattice. masses: { mercury, venus, earth, mars, jupiter, saturn } as μ = m/m☉ (absent = 0).
 * The seed is heliocentric Kepler at t = 0 and t = −h, moved to the barycentre (Σ μx = 0 with the Sun's μ = 1).
 */
function system(masses = {}, { perDay = 60n, nScale = {}, moon = false } = {}) {
  if (!(BigInt(perDay) > 0n)) throw new RangeError('the step is a whole number of steps a civil day');
  const NAMES = moon ? [...BODIES, 'moon'] : BODIES;
  const h = 1 / Number(perDay), el = elements(h, masses, nScale, moon), GM = el.GMsun, n = NAMES.length;
  const mu = NAMES.map((k) => (k === 'sun' ? 1 : masses[k] || 0)), gm = mu.map((m) => m * GM);
  const toLat = (v) => BigInt(Math.round(v * LENf));
  const helio = (t) => {
    const P = NAMES.map((k) => (k === 'sun' || k === 'moon' ? [0, 0, 0] : keplerPos(el.bodies[k], GM, t)));
    if (moon) {   // the Earth's Kepler orbit is the pair's barycentre; the Earth and the Moon sit about it by their masses
      const iE = NAMES.indexOf('earth'), iM = NAMES.indexOf('moon'), g = keplerPos(el.bodies.moon, GM, t), mE = mu[iE], mM = mu[iM], c = P[iE];
      P[iE] = c.map((v, q) => v - g[q] * mM / (mE + mM)); P[iM] = c.map((v, q) => v + g[q] * mE / (mE + mM));
    }
    return P;
  };
  const bary = (P) => { const M = mu.reduce((s, m) => s + m, 0), c = [0, 1, 2].map((q) => P.reduce((s, p, j) => s + mu[j] * p[q], 0) / M); return P.map((p) => p.map((v, q) => v - c[q])); };
  const P0 = bary(helio(0)), Pm = bary(helio(-h));
  const x = new Array(n * 3), d = new Array(n * 3);
  for (let j = 0; j < n; j++) for (let q = 0; q < 3; q++) { const a = toLat(P0[j][q]), b = toLat(Pm[j][q]); x[3 * j + q] = a; d[3 * j + q] = a - b; }
  const h2L = h * h * LENf, X = new Float64Array(n * 3), A = new Float64Array(n * 3);
  let k = 0n;                                                   // steps taken (time = k ghaṭīs)
  function pull() {
    for (let j = 0; j < 3 * n; j++) X[j] = Number(x[j]) / LENf;
    A.fill(0);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      if (!gm[i] && !gm[j]) continue;
      const dx = X[3 * j] - X[3 * i], dy = X[3 * j + 1] - X[3 * i + 1], dz = X[3 * j + 2] - X[3 * i + 2];
      const r2 = dx * dx + dy * dy + dz * dz, r3 = r2 * Math.sqrt(r2);
      const fi = gm[j] / r3, fj = gm[i] / r3;
      A[3 * i] += fi * dx; A[3 * i + 1] += fi * dy; A[3 * i + 2] += fi * dz;
      A[3 * j] -= fj * dx; A[3 * j + 1] -= fj * dy; A[3 * j + 2] -= fj * dz;
    }
  }
  function step() {
    pull();
    for (let j = 0; j < 3 * n; j++) { d[j] += BigInt(Math.round(A[j] * h2L)); x[j] += d[j]; }
    k += 1n;
  }
  /** heliocentric ecliptic longitude (deg), latitude (deg) and distance (AU) of every body, from the integer state. */
  function places() {
    const out = {}, s = [Number(x[0]) / LENf, Number(x[1]) / LENf, Number(x[2]) / LENf];
    for (let j = 1; j < n; j++) {
      const p = [Number(x[3 * j]) / LENf - s[0], Number(x[3 * j + 1]) / LENf - s[1], Number(x[3 * j + 2]) / LENf - s[2]], r = Math.hypot(...p);
      out[NAMES[j]] = { lon: ((Math.atan2(p[1], p[0]) * 180 / Math.PI) + 360) % 360, lat: Math.asin(p[2] / r) * 180 / Math.PI, r, vec: p };
    }
    if (moon) { const g = out.moon.vec.map((v, q) => v - out.earth.vec[q]), r = Math.hypot(...g); out.moonGeo = { lon: ((Math.atan2(g[1], g[0]) * 180 / Math.PI) + 360) % 360, lat: Math.asin(g[2] / r) * 180 / Math.PI, r, vec: g }; }
    return out;
  }
  return { BODIES: NAMES, mu, GM, h, elements: el, step, places, state: () => ({ k, x: x.slice(), d: d.slice() }), days: () => Number(k) * h,
    /** run back one step: the inverse map (exact): x(k−1) = x(k) − d(k), d(k−1) = d(k) − F(x(k−1)). */
    back() { for (let j = 0; j < 3 * n; j++) x[j] -= d[j]; pull(); for (let j = 0; j < 3 * n; j++) d[j] -= BigInt(Math.round(A[j] * h2L)); k -= 1n; } };
}

/**
 * The bīja-saṃskāra of the seed: run the system `years`, fit each body's heliocentric mean motion, and scale its seed rate by
 * n_text / n_N-body (the radius follows by Kepler, so the response is one to one); repeat until every rate is the text's to `tol`.
 * The fit, every 10 days: λ = a + n·t + (cos, sin) of the 2:5 lock 2λ̄_Guru − 5λ̄_Śani (the great inequality, a wave of ~982
 * years on the text's rates, which a straight line over one span would otherwise lean on) and of the 8:13 lock 13λ̄⊕ − 8λ̄_Śukra.
 * Returns { nScale, history }. With masses the planets' mutual pull shifts every mean motion; this keeps the text's bhagaṇas exact
 * and lets the seed carry the pull.
 */
function tuneRates(masses, { years = 1000, rounds = 6, tol = 1e-9, perDay = 60n, moon = false, log = null } = {}) {
  let nScale = {}; const history = [], names = moon ? [...BODIES.slice(1), 'moon'] : BODIES.slice(1);
  for (let r = 0; r < rounds; r++) {
    const S = system(masses, { perDay, nScale, moon }), el = S.elements, per = Number(perDay), days = Math.round(years * 365.25);
    const t = [], lam = Object.fromEntries(names.map((k) => [k, []])), last = {};
    for (let d = 0; d <= days; d++) {
      if (d % 10 === 0) { const p = S.places(); t.push(S.days()); for (const k of names) { let v = (k === 'moon' ? p.moonGeo : p[k]).lon * Math.PI / 180; if (k in last) { let dv = v - last[k].raw; dv -= 2 * Math.PI * Math.round(dv / (2 * Math.PI)); last[k] = { raw: v, u: last[k].u + dv }; } else last[k] = { raw: v, u: v }; lam[k].push(last[k].u); } }
      if (d < days) for (let s2 = 0; s2 < per; s2++) S.step();
    }
    const tm = t.reduce((a, b) => a + b, 0) / t.length, line = (y) => { let st = 0, sy = 0, stt = 0, sty = 0; for (let i = 0; i < t.length; i++) { const x = t[i] - tm; st += x; sy += y[i]; stt += x * x; sty += x * y[i]; } const b = sty / stt; return { a: sy / t.length, b }; };
    const L0 = Object.fromEntries(names.map((k) => [k, line(lam[k])])), mean = (k, i) => L0[k].a + L0[k].b * (t[i] - tm);
    const ratio = {};
    for (const k of names) {
      const cols = (i) => { const g = 2 * mean('jupiter', i) - 5 * mean('saturn', i), v = 13 * mean('earth', i) - 8 * mean('venus', i); return [1, t[i] - tm, Math.cos(g), Math.sin(g), Math.cos(v), Math.sin(v)]; };
      const m = 6, N = Array.from({ length: m }, () => new Array(m).fill(0)), rhs = new Array(m).fill(0);
      for (let i = 0; i < t.length; i++) { const c = cols(i); for (let a = 0; a < m; a++) { rhs[a] += c[a] * lam[k][i]; for (let b = 0; b < m; b++) N[a][b] += c[a] * c[b]; } }
      for (let c = 0; c < m; c++) { let pv = c; for (let r2 = c + 1; r2 < m; r2++) if (Math.abs(N[r2][c]) > Math.abs(N[pv][c])) pv = r2; [N[c], N[pv]] = [N[pv], N[c]]; [rhs[c], rhs[pv]] = [rhs[pv], rhs[c]];
        for (let r2 = c + 1; r2 < m; r2++) { const f = N[r2][c] / N[c][c]; for (let q = c; q < m; q++) N[r2][q] -= f * N[c][q]; rhs[r2] -= f * rhs[c]; } }
      const x = new Array(m).fill(0); for (let r2 = m - 1; r2 >= 0; r2--) { let sm = rhs[r2]; for (let q = r2 + 1; q < m; q++) sm -= N[r2][q] * x[q]; x[r2] = sm / N[r2][r2]; }
      ratio[k] = x[1] / el.bodies[k].nText;
    }
    history.push(ratio); if (log) log(r, ratio);
    if (Math.max(...names.map((k) => Math.abs(ratio[k] - 1))) < tol) break;
    nScale = Object.fromEntries(names.map((k) => [k, (nScale[k] || 1) / ratio[k]]));
  }
  return { nScale, history };
}

module.exports = { guardMasses, N_DAY, STEP_SPANDAS, LEN, H_DAY, BODIES, elements, keplerPos, system, tuneRates };
