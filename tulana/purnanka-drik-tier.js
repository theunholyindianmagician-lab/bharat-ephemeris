'use strict';
/**
 * purnanka-drik-tier.js — SAṂSKĀRA (FITTED) TIER — NOT ŚĀSTRA. Referee only; never the engine's default.
 *
 * PROVENANCE (śuddhi 2026-10-20): the coefficients in purnanka-drik-data.json are least-squares fits made outside this
 * repository (bharat-ephemeris-offline, candidate "parameshvara+all+bija", fitted 1862–2138 against that repository's own
 * N-body series). The lunar amplitudes here (≈1.274°, 0.658°, 0.185°, 0.114°) are fitted values of the modern lunar
 * inequalities — the names "Muñjāla", "Parameśvara", "Nīlakaṇṭha" below describe the FORM of a term, not a verse that
 * states its number; no Sūrya-Siddhānta, Tantrasaṅgraha or Dṛggaṇita verse gives these coefficients. The time scale
 * (ΔT table, leap seconds, TT−TAI), the obliquity and ayanāṃśa polynomials, the 18-element planetary basis (which
 * includes two bodies no siddhānta names) are modern-frame inputs. The owner's own N-body derivations are a separate
 * work and are not touched by this label. For the text's own positions use purnanka-graha-engine.js / shastra-patha/.
 *
 * Original description follows.
 * Implements a dṛk (observational) level with parity against the sibling joint measurement tier
 * on the discrete Spanda Lattice (N = 656,100,000,000 = 30⁸ spandas per turn):
 *
 * 1. Chronometric Anchor:
 *    - Canonical Lanka Midnight Kali Epoch: JD = KALI_JD0 − RECORD_MERIDIAN_DEG/360 (Ahargaṇa = 0), the day count the coefficients
 *      were fitted on (bharat-ephemeris-offline, pre-D13): a measured record keeps its own day (D13 rule A; meridian.js)
 *    - Greenwich Midnight Kali Day 0: JD 588,465.5 (Lanka offset = +RECORD_MERIDIAN_DEG/360 d)
 *    - Dynamical Time: Calibrated historical table ΔT with edge-holding for 100% parity with ss-tier;
 *      optional Stephenson-Morrison continuous parabolic ΔT via `deepTimeBounded = false`
 *    - Civil time to Dynamical time: t_dyn = t_civil + ΔT / 86400
 *
 * 2. Candra-Trayī & Full Harmonic Lunar Model:
 *    - Coupled Keplerian Manda with Parameśvara epoch shift (-8.37')
 *    - Harmonic Evection (Muñjāla dvitīya-sphuṭa formulation, calibrated amplitude -1.273966° · sin(2D - g))
 *    - Harmonic Variation (Parameśvara formulation, calibrated amplitude +0.658388° · sin 2D)
 *    - Annual Equation (+0.185114° · sin g')
 *    - Reduction to Ecliptic (-0.114269° · sin 2F)
 *    - moonManda, moonManda2, moonD, moon2D2g, moon2Dg, moon2Dgp, moonGgp
 *    - moonTermsX (217 harmonic perturbation terms on wide basis)
 *    - moonTermsLP (16 secular long-period terms on planetary elements)
 *
 * 3. Solar Eccentricity & Planetary Perturbations:
 *    - Solar equation of center scaled with second harmonic (sunManda2 · sin 2g')
 *    - sunTerms (21 multi-body terms on wide basis)
 *    - sunTermsLP (40 long-period terms on planetary elements)
 *
 * 4. Nīlakaṇṭha Heliocentric Vector Engine (Tantrasaṅgraha 2.68b–74):
 *    - Inner planets (Mercury, Venus): Heliocentric mean = Śīghrocca, Center = True Sun
 *    - Outer planets (Mars, Jupiter, Saturn): Heliocentric mean = Mean planet, Center = True Sun
 *    - Keplerian equation of center on heliocentric anomaly (series up to 3rd harmonic)
 *    - Long-period inequalities (lpTerms) and Chebyshev secular recurrence (lpSecular)
 *    - Variable distance factor (rfac), ratio series (ratioTerms), Sun radial variation
 *    - Orbital inclination geometry (cosBeta)
 *    - Śīghra epicycle and geocentric equation of center
 *    - Earth-Moon barycentric displacement (moonPull)
 *    - Multi-body geocentric perturbation terms (geoTerms) and latitude terms (latTerms)
 *
 * 5. Nodal Oscillation & Ecliptic Latitude:
 *    - Mean node shifted by Parameśvara anchor (-73.54')
 *    - 5 nodal harmonic equations (nodeTrue2SF, nodeTrueG, nodeTrueGp, nodeTrue2G, nodeTrue2SFmG)
 *    - nodeTermsX (115 multi-body terms on wide basis)
 *    - Latitude zero-crossing bisection (trueNodeByCrossing) matching dṛk crossings
 *    - Lunar latitude with 7 secondary harmonics + moonLatTerms (66 terms)
 *
 * 6. Discrete Spanda Lattice Output:
 *    - Exact discrete BigInt spandas (0 <= spandas < 656,100,000,000n)
 *    - Exact BigInt Rational representation Q(spandas, N_SPANDAS).mul(360n)
 *    - Standard degrees, signs (rāśi), nakṣatras, and pādas
 *    - Non-divergent deep-time stability across ±50,000 years via circular Kāla-Chakra frequencies
 *      and Chebyshev bounded holding, avoiding unconstrained Western Taylor series explosion.
 *
 * 7. Time Anchors:
 *    - Canonical baseline is Lanka Mean Midnight (MEAN_MIDNIGHT, offset = 0) with sub-arcsecond accuracy.
 *    - Optional exploratory anchors: EQUATION_OF_TIME (+20.38m), DESHANTARA (IST − the site's mean time, (82.5° − MERIDIAN_DEG)·4 min),
 *      HARMONIC_AVERAGE (+31.33m), COMBINED (EQUATION_OF_TIME + DESHANTARA).
 *    - Shifting anchor by Δt translates evaluation time by Δt, advancing fast bodies like Moon (~0.55'/min).
 */

const fs = require('fs');
const path = require('path');
const {
  Q,
  Rational,
  N_SPANDAS,
  SPANDAS_PER_DAY,
  SPANDAS_PER_ARCMIN,
  SPANDAS_PER_ARCSEC,
  SPANDAS_PER_TITHI,
  SPANDAS_PER_NAKSHATRA,
  SPANDAS_PER_PADA,
  SPANDAS_PER_RASHI,
  YUGA_STAR_TURNS,
  turnSpandasOfDays,
  integerSqrt
} = require('../yantra/spanda-lattice.js');

// Load sovereign Drik parameters
const DRIK_DATA_PATH = path.join(__dirname, 'purnanka-drik-data.json');
let DRIK_DATA = null;
function getDrikData() {
  if (!DRIK_DATA) {
    if (fs.existsSync(DRIK_DATA_PATH)) {
      DRIK_DATA = JSON.parse(fs.readFileSync(DRIK_DATA_PATH, 'utf8'));
    } else {
      throw new Error(`purnanka-drik-tier: Missing ${DRIK_DATA_PATH}`);
    }
  }
  return DRIK_DATA;
}

// ── Chronometric Constants ──────────────────────────────────────────────────
const MER = require('../yantra/meridian.js');
const KALI_JD0 = MER.KALI_JD0; // JD (UT) of Greenwich midnight opening Kali day 0
// The day count the fitted coefficients (purnanka-drik-data.json: the parameshvara+all+bija joint measurement, made in
// bharat-ephemeris-offline before D13) were measured on: Laṅkā midnight on RECORD_MERIDIAN_DEG. A measured record keeps its own day
// (D13 rule A): the SS bhagaṇas here are inside that fit (evaluated on another day the Moon leaves the fit by 2.7″: (RECORD_MERIDIAN_DEG − MERIDIAN_DEG)/360 d of its motion).
const LANKA_MERIDIAN_DEG = MER.RECORD_MERIDIAN_DEG;
const LANKA_OFFSET = LANKA_MERIDIAN_DEG / 360;
const KALI_LANKA_JD0 = KALI_JD0 - LANKA_OFFSET; // Lanka midnight opening Kali day 0, on that meridian
const R = 3438;
const Q_NUM = 1811n;
const Q_DEN = 4n;
const BIJA_SPAN_CENTURIES = 20;
const SPANDAS_PER_DEG = SPANDAS_PER_ARCMIN * 60n; // Exactly 1,822,500,000n spandas per degree

const BHAGANAS = Object.freeze({
  sun: 4320000n,
  moon: 57753336n,
  mars: 2296832n,
  mercury_sighra: 17937060n,
  jupiter: 364220n,
  venus_sighra: 7022376n,
  saturn: 146568n,
  moon_apogee: 488203n,
  moon_node: 232238n
});

const PLANET_NAMES = Object.freeze(['mars', 'mercury', 'jupiter', 'venus', 'saturn']);
const PLANET_KEYS = Object.freeze({
  mars: 'mangala',
  mercury: 'budha',
  jupiter: 'guru',
  venus: 'shukra',
  saturn: 'shani'
});

const PLANET_EN = Object.freeze({
  mangala: 'mars',
  budha: 'mercury',
  guru: 'jupiter',
  shukra: 'venus',
  shani: 'saturn'
});

const PLANET_SS_PARAMS = Object.freeze({
  mars: { sighra: [235, 232], lat: 90, inner: false },
  mercury: { sighra: [133, 132], lat: 120, inner: true },
  jupiter: { sighra: [70, 72], lat: 60, inner: false },
  venus: { sighra: [262, 260], lat: 120, inner: true },
  saturn: { sighra: [39, 40], lat: 120, inner: false }
});

const SS_JYA_TABLE = Object.freeze([
     0,  225,  449,  671,  890, 1105, 1315, 1520,
  1719, 1910, 2093, 2267, 2431, 2585, 2728, 2859,
  2978, 3084, 3177, 3256, 3321, 3372, 3409, 3431, 3438
]);

const IST_MERIDIAN_DEG = 82.5;                                     // Indian Standard Time: 82°30′ E
const DESHANTARA_MINUTES = (IST_MERIDIAN_DEG - MER.MERIDIAN_DEG) * 4; // IST − the site's mean time (the site: meridian.js, D13), minutes
const TIME_ANCHORS = Object.freeze({
  MEAN_MIDNIGHT: 0,
  EQUATION_OF_TIME: 20.38,
  DESHANTARA: DESHANTARA_MINUTES,
  HARMONIC_AVERAGE: 31.3333333333,
  COMBINED: 20.38 + DESHANTARA_MINUTES
});

// ── Basic Arithmetic Helpers ────────────────────────────────────────────────
function mod(a, m) {
  return ((a % m) + m) % m;
}

function wrap180(d) {
  return mod(d + 180, 360) - 180;
}

// ── Time & Chronometry ──────────────────────────────────────────────────────
function daysOfJd(jd) {
  return (jd - KALI_JD0) + LANKA_OFFSET;
}

function jdOfDays(t) {
  return Number(t) + KALI_JD0 - LANKA_OFFSET;
}

function centuriesOf(tDays) {
  return (Number(tDays) + KALI_JD0 - LANKA_OFFSET - 2451545.0) / 36525.0;
}

function bijaT(T) {
  return Math.max(-BIJA_SPAN_CENTURIES, Math.min(BIJA_SPAN_CENTURIES, T));
}

function termTOf(hold, T) {
  return hold ? Math.max(-hold, Math.min(hold, T)) : bijaT(T);
}

function shiftBy(v, b, T) {
  if (!b) return v;
  return mod(v + (b.epochDeg || 0) + (b.ratePerCentury || 0) * bijaT(T), 360);
}

// ── Dynamical Time (ΔT) & Time Scale ─────────────────────────────────────────
const TT_MINUS_TAI = 32184 / 1000;
function timeScaleOf(q) {
  if (!q || !Array.isArray(q.leaps) || !q.ut1tai || !Array.isArray(q.ut1tai.values)) return null;
  const leaps = q.leaps, U = q.ut1tai, vals = U.values, n = vals.length - 1;
  const step = U.step, a = U.mjd0, b = a + step * n;
  const taiUtc = (mjd) => {
    let v = null;
    for (const [m, sec] of leaps) if (mjd >= m) v = sec;
    return v;
  };
  return {
    leaps,
    ut1tai: U,
    at(jd) {
      const mjd = jd - 2400000.5;
      if (!(mjd >= a && mjd <= b)) return null;
      const x = (mjd - a) / step, i = Math.min(n - 1, Math.floor(x)), f = x - i, tu = taiUtc(mjd);
      return { ttMinusUtc: TT_MINUS_TAI + tu, ut1MinusUtc: vals[i] + (vals[i + 1] - vals[i]) * f + tu };
    }
  };
}

function deltaTFromTable(tab, jd) {
  const y = 2000.0 + (jd - 2451545.0) / 365.25;
  const x = (y - tab.fromYear) / tab.stepYears;
  const n = tab.seconds.length - 1;
  if (x <= 0) return tab.seconds[0];
  if (x >= n) return tab.seconds[n];
  const i = Math.floor(x), f = x - i;
  return tab.seconds[i] + (tab.seconds[i + 1] - tab.seconds[i]) * f;
}

function deltaTContinuous(jd) {
  const year = 2000.0 + (jd - 2451545.0) / 365.25;
  const u = (year - 1820.0) / 100.0;
  return -20.0 + 32.0 * u * u;
}

function deltaTSeconds(jd, deepTimeBounded = true) {
  const data = getDrikData();
  if (data.timeScale) {
    if (!data._timeScaleInst) data._timeScaleInst = timeScaleOf(data.timeScale);
    const q = data._timeScaleInst && data._timeScaleInst.at(jd);
    if (q) return q.ttMinusUtc;
  }
  const tab = data.deltaT;
  if (!tab || !Array.isArray(tab.seconds)) return deltaTContinuous(jd);
  if (deepTimeBounded) {
    return deltaTFromTable(tab, jd);
  }
  const year = 2000.0 + (jd - 2451545.0) / 365.25;
  const x = (year - tab.fromYear) / tab.stepYears;
  const n = tab.seconds.length - 1;
  if (x < 0 || x > n) {
    return deltaTContinuous(jd);
  }
  return deltaTFromTable(tab, jd);
}

function dynamicalDaysOfJd(jd, deepTimeBounded = false) {
  return daysOfJd(jd) + deltaTSeconds(jd, deepTimeBounded) / 86400;
}

function frameShiftOf(tDays) {
  const data = getDrikData();
  const f = data.frameRate;
  if (!f) return 0;
  const T = centuriesOf(tDays);
  return (f.epochDeg || 0) + (f.ratePerCentury || 0) * bijaT(T);
}

// ── Mādhava Trigonometry on R = 3438 ────────────────────────────────────────
const MADHAVA_R = 3437 + 44 / 60 + 48 / 3600;
const MADHAVA_C = Object.freeze([
  2220 + 39 / 60 + 40 / 3600,
  273 + 57 / 60 + 47 / 3600,
  16 + 5 / 60 + 41 / 3600,
  33 / 60 + 6 / 3600,
  44 / 3600
]);
const MS = R / MADHAVA_R;

function madhavaJya(m) {
  const u = m / 5400, u2 = u * u, c = MADHAVA_C;
  return (m - u2 * u * (c[0] - u2 * (c[1] - u2 * (c[2] - u2 * (c[3] - u2 * c[4]))))) * MS;
}

function madhavaSlope(m) {
  const u = m / 5400, u2 = u * u, c = MADHAVA_C;
  return (1 - u2 * (3 * c[0] - u2 * (5 * c[1] - u2 * (7 * c[2] - u2 * (9 * c[3] - u2 * 11 * c[4])))) / 5400) * MS;
}

function tableArc(x) {
  const JYA = SS_JYA_TABLE;
  let i = 0;
  while (i < 23 && JYA[i + 1] <= x) i++;
  return 225 * i + (x - JYA[i]) * 225 / (JYA[i + 1] - JYA[i]);
}

function madhavaArc(x) {
  let lo = 0, hi = 5400, m = tableArc(x);
  for (let k = 0; k < 100; k++) {
    const f = madhavaJya(m) - x;
    if (f === 0) break;
    if (f > 0) hi = m; else lo = m;
    const d = madhavaSlope(m);
    let next = d > 0 ? m - f / d : (lo + hi) / 2;
    if (!(next > lo && next < hi)) next = (lo + hi) / 2;
    if (Math.abs(next - m) < 1e-11) { m = next; break; }
    m = next;
  }
  return m;
}

function bhuja(deg) {
  const d = mod(deg, 360);
  if (d < 90) return { bhuja: d, sign: 1 };
  if (d < 180) return { bhuja: 180 - d, sign: 1 };
  if (d < 270) return { bhuja: d - 180, sign: -1 };
  return { bhuja: 360 - d, sign: -1 };
}

function jya(deg) {
  const b = bhuja(deg);
  return b.sign * madhavaJya(b.bhuja * 60);
}

function kotiJya(deg) {
  return jya(deg + 90);
}

function sinD(deg) {
  return jya(deg) / R;
}

function cosD(deg) {
  return jya(deg + 90) / R;
}

function arcminOfJya(x) {
  if (x <= 0) return 0;
  if (x >= R) return 5400;
  return madhavaArc(x);
}

// ── Epicyclic Equations ─────────────────────────────────────────────────────
const paridhiAt = (kendra, pair) => pair[0] - (pair[0] - pair[1]) * Math.abs(jya(kendra)) / R;

function mandaPhalaSS(mean, mandocca, pair) {
  const kendra = mod(mandocca - mean, 360);
  const bj = Math.abs(jya(kendra));
  const paridhi = paridhiAt(kendra, pair);
  const phalaArcmin = arcminOfJya(bj * paridhi / 360);
  const sign = kendra < 180 ? 1 : -1;
  return { kendra, paridhi, degrees: sign * phalaArcmin / 60 };
}

function sighraEquationSS(kendra, pair) {
  const k = mod(kendra, 360), bj = Math.abs(jya(k)), p = paridhiAt(k, pair);
  const bhujaphala = bj * p / 360, kotiphala = kotiJya(k) * p / 360;
  const karna = Math.sqrt((R + kotiphala) ** 2 + bhujaphala ** 2);
  const arc = arcminOfJya(Math.min(R, bhujaphala * R / karna));
  return { kendra: k, paridhi: p, bhujaphala, kotiphala, karna, degrees: (k < 180 ? 1 : -1) * arc / 60 };
}

// ── Chebyshev Secular Evaluation ────────────────────────────────────────────
function chebAt(P, jd, order = 1) {
  if (!P || !P.coef) return 0;
  const x = (jd - 2451545.0 - P.tc) / P.ts, xc = Math.max(-1, Math.min(1, x));
  let t0 = 1, t1 = xc, d = P.coef[0] + (P.coef.length > 1 ? P.coef[1] * xc : 0);
  for (let q = 2; q < P.coef.length; q++) {
    const t2 = 2 * xc * t1 - t0;
    d += P.coef[q] * t2;
    t0 = t1;
    t1 = t2;
  }
  if (x !== xc) {
    const B = BIJA_SPAN_CENTURIES * 36525.0, xe = Math.max((-B - P.tc) / P.ts, Math.min((B - P.tc) / P.ts, x));
    const low = (u) => (P.coef[1] || 0) * u + (order > 1 ? (P.coef[2] || 0) * (2 * u * u - 1) : 0);
    d += low(xe) - low(xc);
  }
  return d;
}

// ── Fast Compiled Multi-Body Harmonic Sums ──────────────────────────────────
const COMPILED = new WeakMap();
function compiledOf(terms) {
  let c = COMPILED.get(terms);
  if (c) return c;
  const dim = terms[0].k.length, km = new Int32Array(dim), start = new Int32Array(terms.length + 1), J = [], V = [];
  const A = {
    s: new Float64Array(terms.length),
    c: new Float64Array(terms.length),
    sT: new Float64Array(terms.length),
    cT: new Float64Array(terms.length),
    sT2: new Float64Array(terms.length),
    cT2: new Float64Array(terms.length)
  };
  terms.forEach((t, i) => {
    start[i] = J.length;
    for (let j = 0; j < dim; j++) {
      const v = t.k[j];
      if (!v) continue;
      J.push(j);
      V.push(v);
      const a = v < 0 ? -v : v;
      if (a > km[j]) km[j] = a;
    }
    A.s[i] = t.sin || 0;
    A.c[i] = t.cos || 0;
    A.sT[i] = t.sinT || 0;
    A.cT[i] = t.cosT || 0;
    A.sT2[i] = t.sinT2 || 0;
    A.cT2[i] = t.cosT2 || 0;
  });
  start[terms.length] = J.length;
  c = {
    n: terms.length,
    dim,
    km,
    start,
    J: Int32Array.from(J),
    V: Int32Array.from(V),
    ...A,
    hasT: A.sT.some((x) => x) || A.cT.some((x) => x) || A.sT2.some((x) => x) || A.cT2.some((x) => x)
  };
  COMPILED.set(terms, c);
  return c;
}

function termSum(terms, L, Tb = 0) {
  if (!terms || !terms.length) return 0;
  const q = compiledOf(terms), T2 = Tb * Tb, PC = new Array(q.dim), PS = new Array(q.dim);
  for (let j = 0; j < q.dim; j++) {
    const n = q.km[j];
    if (!n) continue;
    const c1 = cosD(L[j]), s1 = sinD(L[j]), c = new Float64Array(n + 1), s = new Float64Array(n + 1);
    c[0] = 1;
    for (let k = 1; k <= n; k++) {
      c[k] = c[k - 1] * c1 - s[k - 1] * s1;
      s[k] = s[k - 1] * c1 + c[k - 1] * s1;
    }
    PC[j] = c;
    PS[j] = s;
  }
  let out = 0;
  for (let i = 0; i < q.n; i++) {
    let C = 1, Sn = 0;
    for (let e = q.start[i]; e < q.start[i + 1]; e++) {
      const j = q.J[e], v = q.V[e], pc = PC[j][v < 0 ? -v : v], ps = v < 0 ? -PS[j][-v] : PS[j][v], nc = C * pc - Sn * ps;
      Sn = Sn * pc + C * ps;
      C = nc;
    }
    out += q.hasT ? (q.s[i] + q.sT[i] * Tb + q.sT2[i] * T2) * Sn + (q.c[i] + q.cT[i] * Tb + q.cT2[i] * T2) * C : q.s[i] * Sn + q.c[i] * C;
  }
  return out;
}

// ── Mean Places on Spanda Lattice ───────────────────────────────────────────
// Time is the turn (D1c): τ spandas of the star-wheel's turn since the Kali epoch; a civil day is N·R/S of them (exact rational).
const spandasOfDays = (days) => turnSpandasOfDays(days);

/** frac(R·(1811/4 + τ/(N·R⊕))) — the text's count by the civil day (days/S = τ/(N·R⊕), SS 1.34/1.37), exact. */
function revFraction(revNum, revDen, S, retrograde) {
  const T = Rational.from(S), den = Q_DEN * YUGA_STAR_TURNS * SPANDAS_PER_DAY * revDen * T.d;
  const t = Q_NUM * YUGA_STAR_TURNS * SPANDAS_PER_DAY * T.d + Q_DEN * T.n;
  const num = mod((retrograde ? -1n : 1n) * revNum * t, den);
  return { num, den };
}

const toDeg = ({ num, den }) => Number((num * 9007199254740992n) / den) / 9007199254740992 * 360;

function meanPlaces(tDays) {
  const S = spandasOfDays(tDays);
  const sun = toDeg(revFraction(BHAGANAS.sun, 1n, S, false));
  const moon = toDeg(revFraction(BHAGANAS.moon, 1n, S, false));
  const moonApogee = toDeg(revFraction(BHAGANAS.moon_apogee, 1n, S, false));
  const node = toDeg(revFraction(BHAGANAS.moon_node, 1n, S, true));
  const sunApogee = toDeg(revFraction(387n, 1000n, S, false));

  const marsOwn = toDeg(revFraction(BHAGANAS.mars, 1n, S, false));
  const mercuryOwn = toDeg(revFraction(BHAGANAS.mercury_sighra, 1n, S, false));
  const jupiterOwn = toDeg(revFraction(BHAGANAS.jupiter, 1n, S, false));
  const venusOwn = toDeg(revFraction(BHAGANAS.venus_sighra, 1n, S, false));
  const saturnOwn = toDeg(revFraction(BHAGANAS.saturn, 1n, S, false));

  return {
    sun,
    moon,
    moonApogee,
    node,
    sunApogee,
    mars: { mean: marsOwn, sighrocca: sun, mandocca: toDeg(revFraction(204n, 1000n, S, false)), node: toDeg(revFraction(214n, 1000n, S, true)) },
    mercury: { mean: sun, sighrocca: mercuryOwn, mandocca: toDeg(revFraction(368n, 1000n, S, false)), node: toDeg(revFraction(488n, 1000n, S, true)) },
    jupiter: { mean: jupiterOwn, sighrocca: sun, mandocca: toDeg(revFraction(900n, 1000n, S, false)), node: toDeg(revFraction(174n, 1000n, S, true)) },
    venus: { mean: sun, sighrocca: venusOwn, mandocca: toDeg(revFraction(535n, 1000n, S, false)), node: toDeg(revFraction(903n, 1000n, S, true)) },
    saturn: { mean: saturnOwn, sighrocca: sun, mandocca: toDeg(revFraction(39n, 1000n, S, false)), node: toDeg(revFraction(662n, 1000n, S, true)) }
  };
}

function rotateMeans(means, d) {
  const r = (v) => mod(v + d, 360);
  const out = { sun: r(means.sun), moon: r(means.moon), moonApogee: r(means.moonApogee), node: r(means.node), sunApogee: r(means.sunApogee) };
  for (const en of PLANET_NAMES) {
    out[en] = {
      mean: r(means[en].mean),
      sighrocca: r(means[en].sighrocca),
      mandocca: r(means[en].mandocca),
      node: r(means[en].node)
    };
  }
  return out;
}

// ── True Node Crossing Refinement (dṛk zero-crossing) ───────────────────────
const CROSSINGS_CACHE = [];
function nodeBetween(b, a, t) {
  const dn = wrap180(a.node - b.node);
  const f = a.t === b.t ? 0 : (t - b.t) / (a.t - b.t);
  return mod(b.node + dn * f, 360);
}

function crossingNode(placesFn, t) {
  const lat = (x) => placesFn(x).moonLatitude;
  const lon = (x) => placesFn(x).moon;
  const C = CROSSINGS_CACHE;
  for (let i = 0; i + 1 < C.length; i++) {
    if (C[i].t <= t && t <= C[i + 1].t && C[i + 1].t - C[i].t < 20) return nodeBetween(C[i], C[i + 1], t);
  }
  const cross = (dir) => {
    let a = t, fa = lat(a);
    for (let d = 1; d <= 20; d++) {
      const b = t + dir * d, fb = lat(b);
      if (Math.sign(fa) !== Math.sign(fb) || fb === 0) {
        let lo = Math.min(a, b), hi = Math.max(a, b), flo = lat(lo);
        for (let k = 0; k < 40 && hi - lo > 1e-7; k++) {
          const mid = (lo + hi) / 2, fm = lat(mid);
          if (Math.sign(fm) === Math.sign(flo)) { lo = mid; flo = fm; } else hi = mid;
        }
        const x = (lo + hi) / 2, ascending = lat(x + 1e-4) > lat(x - 1e-4), L = lon(x);
        return { t: x, node: mod(ascending ? L : L + 180, 360) };
      }
      a = b; fa = fb;
    }
    return null;
  };
  const b = cross(-1), a = cross(+1);
  if (!b || !a) return null;
  for (const q of [b, a]) if (!C.some((c) => Math.abs(c.t - q.t) < 1e-6)) C.push(q);
  if (C.length > 64) {
    C.sort((x, y) => Math.abs(x.t - t) - Math.abs(y.t - t));
    C.length = 64;
  }
  C.sort((x, y) => x.t - y.t);
  return nodeBetween(b, a, t);
}

// ── Nīlakaṇṭha Heliocentric Vector Engine (Tantrasaṅgraha 2.68b–74) ─────────
function planetCore(en, means, bija, jd, sun, elements, hold) {
  const T = (jd - 2451545.0) / 36525.0;
  const p = PLANET_SS_PARAMS[en];
  const m = {
    ...means,
    mean: shiftBy(means.mean, bija.mean, T),
    sighrocca: shiftBy(means.sighrocca, bija.sighrocca, T),
    mandocca: shiftBy(means.mandocca, bija.mandocca, T)
  };
  const sPair = bija.smoothSighra ? [(p.sighra[0] + p.sighra[1]) / 2, (p.sighra[0] + p.sighra[1]) / 2] : p.sighra;
  const sunRadial = sun ? 1 + (bija.radialSun || 0) * cosD(sun.anomaly) : 1;
  const sighraPair = (radial) => sPair.map((x) => x * (1 + (bija.sighraScale || 0)) * radial);

  if (bija.form === 'nilakantha') {
    let helioMean = p.inner ? m.sighrocca : m.mean;
    const sr = bija.series, rd = bija.radial;
    if (bija.lpTerms && bija.lpTerms.length) {
      const tE = jd - 2451545.0;
      const LP = elements.map((q) => q[0] + q[1] * tE);
      helioMean = mod(helioMean + termSum(bija.lpTerms, LP, termTOf(hold, T)), 360);
    }
    if (bija.lpSecular) {
      helioMean = mod(helioMean + chebAt(bija.lpSecular, jd), 360);
    }
    const centre = sun && bija.centre !== 'mean' ? shiftBy(sun.lambda, p.inner ? bija.mean : bija.sighrocca, T) : (p.inner ? m.mean : m.sighrocca);
    const mu = mod(helioMean - m.mandocca, 360);
    const eq = sr[0] * sinD(mu) + sr[1] * sinD(2 * mu) + sr[2] * sinD(3 * mu);
    const nu = mod(mu + eq, 360);
    let helio = mod(helioMean + eq, 360);
    let Lall = null;
    const Lof = () => {
      if (!Lall) {
        const all = meanPlaces(daysOfJd(jd));
        Lall = [all.mercury.sighrocca, all.venus.sighrocca, all.sun, all.mars.mean, all.jupiter.mean, all.saturn.mean];
      }
      return Lall;
    };
    if (bija.terms && bija.terms.length) helio = mod(helio + termSum(bija.terms, Lof(), termTOf(hold, T)), 360);
    const ratio = bija.ratioTerms && bija.ratioTerms.length ? 1 + termSum(bija.ratioTerms, Lof(), termTOf(hold, T)) : 1;
    const rfac = 1 + rd[0] * cosD(nu) + rd[1] * cosD(2 * nu);
    const node = shiftBy(m.node, bija.node, T);
    const argument = mod(helio - node, 360);
    const sinBeta = sinD(argument) * p.lat * (1 + (bija.latScale || 0)) / R;
    const cosBeta = Math.sqrt(Math.max(0, 1 - sinBeta * sinBeta));
    const SP = sighraPair(rfac * sunRadial * ratio * (bija.inPlane ? (p.inner ? cosBeta : 1 / cosBeta) : 1));
    const sg = p.inner ? sighraEquationSS(mod(helio - centre, 360), SP) : sighraEquationSS(mod(centre - helio, 360), SP);
    const geo0 = (p.inner ? centre : helio) + sg.degrees;
    const longitude = mod(geo0 + (bija.moonPull && sun && sun.moon !== undefined ? bija.moonPull * cosD(sun.moon - sun.lambda) * sinD(sun.lambda - geo0) * R / sg.karna : 0), 360);
    const latitude = jya(argument) * p.lat * (1 + (bija.latScale || 0)) * rfac / sg.karna + (bija.lat2 || 0) * 60 * sinD(2 * argument);
    return {
      longitude,
      latitude,
      mandaTrue: helio,
      steps: [helio, longitude],
      equations: { manda: eq, sighra: sg },
      karna: sg.karna,
      node,
      latitudeArgument: argument,
      measuredMeans: m,
      form: 'nilakantha'
    };
  }

  // Classical 4-step fallback
  const MP = [14, 13 + 40 / 60].map((x) => x * (1 + (bija.mandaScale || 0)));
  const SP = sighraPair(1);
  const h2 = bija.manda2 || 0;
  const s1 = sighraEquationSS(mod(m.sighrocca - m.mean, 360), SP);
  const p1 = mod(m.mean + s1.degrees / 2, 360);
  const m2 = mandaPhalaSS(p1, m.mandocca, MP);
  const p2 = mod(p1 + m2.degrees / 2, 360);
  const m3 = mandaPhalaSS(p2, m.mandocca, MP);
  const p3 = mod(m.mean + m3.degrees + h2 * sinD(2 * (m.mandocca - p2)), 360);
  const anom = p.inner ? mod(m.sighrocca - m.mandocca, 360) : mod(p3 - m.mandocca, 360);
  const SP4 = sighraPair((1 + (bija.radialOwn || 0) * cosD(anom)) * sunRadial);
  const s4 = sighraEquationSS(mod(m.sighrocca - p3, 360), SP4);
  const longitude = mod(p3 + s4.degrees, 360);
  const nodeCorr = p.inner ? -m3.degrees : s4.degrees;
  const node = mod(m.node + nodeCorr, 360);
  const argument = mod((p.inner ? m.sighrocca : longitude) - node, 360);
  const latitude = jya(argument) * p.lat / s4.karna;
  return {
    longitude,
    latitude,
    mandaTrue: p3,
    steps: [p1, p2, p3, longitude],
    equations: { sighra1: s1, manda2: m2, manda3: m3, sighra4: s4 },
    karna: s4.karna,
    node,
    latitudeArgument: argument,
    measuredMeans: m,
    form: 'text'
  };
}

function planetWithBija(en, means, bija, jd, sun, elements, hold) {
  const r = planetCore(en, means, bija, jd, sun, elements, hold);
  const geo = bija.geoTerms, lat = bija.latTerms;
  if (!(geo && geo.length) && !(lat && lat.length)) return r;
  const all = meanPlaces(daysOfJd(jd));
  const L = [all.mercury.sighrocca, all.venus.sighrocca, all.sun, all.mars.mean, all.jupiter.mean, all.saturn.mean];
  const Tb = termTOf(hold, (jd - 2451545.0) / 36525.0);
  const dl = geo && geo.length ? termSum(geo, L, Tb) : 0;
  const db = lat && lat.length ? termSum(lat, L, Tb) : 0;
  return {
    ...r,
    longitude: mod(r.longitude + dl, 360),
    latitude: r.latitude + db * 60,
    geoTermsDeg: dl,
    latTermsDeg: db
  };
}

function planetsAt(jd0, t0, p, deepTimeBounded = false) {
  const data = getDrikData();
  const dtSec = deltaTSeconds(jd0, deepTimeBounded);
  const dt = dtSec / 86400.0;
  const jd = jd0 + dt;
  const t = t0 + dt;
  const fd = frameShiftOf(t);
  const rawMeans = meanPlaces(t);
  const means = fd ? rotateMeans(rawMeans, fd) : rawMeans;

  const planets = {};
  for (const [g, en] of Object.entries(PLANET_EN)) {
    const plBija = data.planets ? data.planets[g] : null;
    if (plBija) {
      planets[en] = planetWithBija(
        en,
        means[en],
        plBija,
        jd,
        { lambda: p.sun, anomaly: p.mean.sun - p.mean.sunApogee, moon: p.moon },
        data.elements,
        data.termHoldCenturies || data.termHold || 20
      );
    } else {
      planets[en] = planetCore(en, means[en], {}, jd, null, data.elements, 20);
    }
  }
  return { planets, means };
}

// ── Primary Places Evaluation (Sun, Moon, Node) ─────────────────────────────
function placesOf(t0, deepTimeBounded = false) {
  const data = getDrikData();
  const jd0 = jdOfDays(t0);
  const dtSec = deltaTSeconds(jd0, deepTimeBounded);
  const t = t0 + dtSec / 86400.0;
  const jd = jd0 + dtSec / 86400.0;

  const T = centuriesOf(t);
  const frameShift = frameShiftOf(t);
  const rawMeans = meanPlaces(t);

  // Parameśvara empirical anchor offsets (1422 CE)
  const parMoonShift = -8.37 / 60.0;
  const parNodeShift = -73.54 / 60.0;

  // Secular slow parts
  const ds = data.sunSecular ? chebAt(data.sunSecular, jd, 1) : (data.secular && data.secular.sun ? chebAt(data.secular.sun, jd, 1) : 0);
  const dm = data.moonSecular ? chebAt(data.moonSecular, jd, 2) : (data.secular && data.secular.moon ? chebAt(data.secular.moon, jd, 2) : 0);

  const m = {
    sun: mod(shiftBy(rawMeans.sun + ds, data.sunMean || (data.bija && data.bija.sunMean), T) + frameShift, 360),
    sunApogee: mod(shiftBy(rawMeans.sunApogee, data.sunApogee || (data.bija && data.bija.sunApogee), T) + frameShift, 360),
    moon: mod(shiftBy(rawMeans.moon + parMoonShift + dm, data.moonMean || (data.bija && data.bija.moonMean), T) + frameShift, 360),
    moonApogee: mod(shiftBy(rawMeans.moonApogee, data.moonApogee || (data.bija && data.bija.moonApogee), T) + frameShift, 360),
    node: mod(shiftBy(rawMeans.node + parNodeShift, data.node || (data.bija && data.bija.node), T) + frameShift, 360)
  };

  const sunEq = mandaPhalaSS(m.sun, m.sunApogee, [14, 13 + 40 / 60]);
  const moonEq = mandaPhalaSS(m.moon, m.moonApogee, [32, 31 + 40 / 60]);

  let sun = mod(m.sun + sunEq.degrees, 360);
  let moon = mod(m.moon + moonEq.degrees, 360);

  const D = m.moon - m.sun;
  const g = m.moon - m.moonApogee;
  const gp = m.sun - m.sunApogee;
  const F0_base = m.moon - m.node;

  const dvitiya = (data.dvitiya !== undefined ? data.dvitiya : -1.2739663885844017) * sinD(2 * D - g);
  const variation = (data.variation !== undefined ? data.variation : 0.6583876719482961) * sinD(2 * D);
  const annual = (data.annual !== undefined ? data.annual : 0.1851136323053112) * sinD(gp);
  const moonManda = (data.moonManda !== undefined ? data.moonManda : 0.2445949712542656) * moonEq.degrees;
  const moonManda2 = (data.moonManda2 !== undefined ? data.moonManda2 : 0.21380046957726093) * sinD(2 * g);
  const reduction = (data.reduction !== undefined ? data.reduction : -0.11426946402352324) * sinD(2 * F0_base);
  const moonD = (data.moonD !== undefined ? data.moonD : -0.03469777093663341) * sinD(D);
  const moon2D2g = (data.moon2D2g !== undefined ? data.moon2D2g : 0.05863824478168903) * sinD(2 * D - 2 * g);
  const moon2Dg = (data.moon2Dg !== undefined ? data.moon2Dg : -0.05335793179447953) * sinD(2 * D + g);
  const moon2Dgp = (data.moon2Dgp !== undefined ? data.moon2Dgp : -0.045749259847508904) * sinD(2 * D - gp);
  const moonGgp = (data.moonGgp !== undefined ? data.moonGgp : 0.0408421058405639) * sinD(g - gp);

  const sunManda = (data.sunManda !== undefined ? data.sunManda : -0.12318794836203098) * sunEq.degrees;
  const sunManda2 = (data.sunManda2 !== undefined ? data.sunManda2 : 0.019988133408323536) * sinD(2 * gp);

  moon = mod(moon + dvitiya + variation + annual + moonManda + moonManda2 + reduction + moonD + moon2D2g + moon2Dg + moon2Dgp + moonGgp, 360);
  sun = mod(sun + sunManda + sunManda2, 360);

  // Wide basis X: [D, g, gp, F, Me, V, E, Ma, J, Sa]
  let X = null;
  const xOf = (F) => {
    if (!X) {
      const a = meanPlaces(t);
      X = [m.moon - m.sun, m.moon - m.moonApogee, m.sun - m.sunApogee, 0, a.mercury.sighrocca, a.venus.sighrocca, a.sun, a.mars.mean, a.jupiter.mean, a.saturn.mean];
    }
    X[3] = F;
    return X;
  };

  const holdCenturies = data.termHoldCenturies || data.termHold || 1.95;
  const Tb = termTOf(holdCenturies, centuriesOf(t));

  // LP Elements basis: 18 elements
  let LPx = null;
  const lpX = () => {
    if (!LPx) {
      const tE = Number(t) + KALI_JD0 - LANKA_OFFSET - 2451545.0;
      LPx = data.elements.map((q) => q[0] + q[1] * tE);
    }
    return LPx;
  };

  // Sun perturbation harmonics
  if (data.sunTerms && data.sunTerms.length) {
    sun = mod(sun + termSum(data.sunTerms, xOf(moon - m.node), Tb), 360);
  }
  if (data.sunTermsLP && data.sunTermsLP.length) {
    sun = mod(sun + termSum(data.sunTermsLP, lpX(), Tb), 360);
  }

  // Moon perturbation harmonics
  const F0 = moon - m.node;
  if (data.moonTermsX && data.moonTermsX.length) {
    moon = mod(moon + termSum(data.moonTermsX, xOf(F0), Tb), 360);
  }
  if (data.moonTermsLP && data.moonTermsLP.length) {
    moon = mod(moon + termSum(data.moonTermsLP, lpX(), Tb), 360);
  }

  // Moon Latitude
  const F = moon - m.node;
  const latScale = data.moonLatScale !== undefined ? data.moonLatScale : 0.1443999729918531;
  let moonLatitude = jya(moon - m.node) * (270 / 60) / R * (1 + latScale)
    + (data.moonLat2DmF || 0.1443119769144297) * sinD(2 * D - F)
    + (data.moonLatGpF || 0.000413740264516626) * sinD(g + F)
    + (data.moonLatGmF || 0.008168880139413236) * sinD(g - F)
    + (data.moonLat2DpF || -0.00010540811646805874) * sinD(2 * D + F)
    + (data.moonLat2DmGmF || 0.020432633335033132) * sinD(2 * D - g - F)
    + (data.moonLat2DmGpF || 0.00018350726801823975) * sinD(2 * D - g + F);
  if (data.moonLatTerms && data.moonLatTerms.length) {
    moonLatitude += termSum(data.moonLatTerms, xOf(F), Tb);
  }

  // True Node
  const SF = sun - m.node;
  let rahuTrue = mod(m.node
    + (data.nodeTrue2SF || 1.5958735043626364) * sinD(2 * SF)
    + (data.nodeTrueG || -0.01855434591586785) * sinD(g)
    + (data.nodeTrueGp || 0.14915066436032287) * sinD(gp)
    + (data.nodeTrue2G || -0.0005789627852256015) * sinD(2 * g)
    + (data.nodeTrue2SFmG || -0.005173888360864612) * sinD(2 * SF - g), 360);
  if (data.nodeTermsX && data.nodeTermsX.length) {
    rahuTrue = mod(rahuTrue + termSum(data.nodeTermsX, xOf(F), Tb), 360);
  }

  return {
    sun,
    moon,
    rahu: m.node,
    ketu: mod(m.node + 180, 360),
    rahuTrue,
    ketuTrue: mod(rahuTrue + 180, 360),
    moonLatitude,
    mean: m,
    equations: { sun: sunEq, moon: moonEq }
  };
}

// ── Spanda Lattice Data Formatting ──────────────────────────────────────────
const NAKSHATRA_NAMES = Object.freeze([
  'Aśvinī', 'Bharaṇī', 'Kṛttikā', 'Rohiṇī', 'Mṛgaśīrṣā', 'Ārdrā',
  'Punarvasu', 'Puṣya', 'Āśleṣā', 'Maghā', 'Pūrva Phālgunī', 'Uttara Phālgunī',
  'Hasta', 'Citrā', 'Svātī', 'Viśākhā', 'Anurādhā', 'Jyeṣṭhā',
  'Mūla', 'Pūrvāṣāḍhā', 'Uttarāṣāḍhā', 'Śravaṇa', 'Dhaniṣṭhā', 'Śatabhiṣā',
  'Pūrva Bhādrapadā', 'Uttara Bhādrapadā', 'Revatī'
]);

const RASHI_NAMES = Object.freeze([
  'Meṣa', 'Vṛṣabha', 'Mithuna', 'Karka', 'Siṃha', 'Kanyā',
  'Tulā', 'Vṛścika', 'Dhanu', 'Makara', 'Kumbha', 'Mīna'
]);

function formatCoordinate(degInput) {
  const deg = mod(degInput, 360);
  const frac = deg / 360.0;
  // Exact discrete Spanda coordinate on the bhacakra lattice
  const spandas = BigInt(Math.round(frac * Number(N_SPANDAS))) % N_SPANDAS;

  const totalSeconds = deg * 3600;
  const d = Math.floor(deg);
  const m = Math.floor((deg - d) * 60);
  const s = Number(((deg - d - m / 60) * 3600).toFixed(2));

  const rashiIndex = Math.floor(deg / 30);
  const rashiDeg = deg - rashiIndex * 30;

  const nakshatraIndex = Math.floor(deg / (360 / 27));
  const pada = Math.floor((deg - nakshatraIndex * (360 / 27)) / (360 / 108)) + 1;

  return {
    degrees: deg,
    spandas,
    rational: Q(spandas, N_SPANDAS).mul(360n),
    rashi: {
      index: rashiIndex,
      name: RASHI_NAMES[rashiIndex],
      degrees: rashiDeg
    },
    nakshatra: {
      index: nakshatraIndex,
      name: NAKSHATRA_NAMES[nakshatraIndex],
      pada
    },
    dms: { deg: d, min: m, sec: s },
    formatted: `${d}° ${m}' ${s.toFixed(2)}"`
  };
}

// ── Master Dṛk Places Calculation ───────────────────────────────────────────
/**
 * Calculates planetary positions according to the Nīlakaṇṭha Dṛk model on Spanda lattice.
 * @param {number} jdUT - Julian Day in UT
 * @param {Object} options - Calibration options:
 *   - anchor: named TIME_ANCHORS key ('MEAN_MIDNIGHT', 'EQUATION_OF_TIME', 'DESHANTARA', 'HARMONIC_AVERAGE', 'COMBINED')
 *   - anchorMinutes: explicit minute offset for epoch calibration
 *   - deepTimeBounded: boolean, if true holds secular rates and ΔT at table boundary for 100k-year calendar stability
 */
function calculateDrikPlaces(jdUT, options = {}) {
  const data = getDrikData();

  // 1. Chronometric & Meridian Anchor Offset
  let anchorOffsetMinutes = 0;
  if (options.anchorMinutes !== undefined) {
    anchorOffsetMinutes = options.anchorMinutes;
  } else if (options.anchor && TIME_ANCHORS[options.anchor] !== undefined) {
    anchorOffsetMinutes = TIME_ANCHORS[options.anchor];
  }
  const anchorDays = anchorOffsetMinutes / 1440.0;
  const jdEffective = jdUT + anchorDays;

  // 2. Dynamical Time & Deep-Time Boundedness
  const deepTimeBounded = options.deepTimeBounded !== undefined ? options.deepTimeBounded : true;
  const tCivil = daysOfJd(jdEffective);
  const dtSec = deltaTSeconds(jdEffective, deepTimeBounded);
  const tDyn = tCivil + dtSec / 86400.0;
  const T = centuriesOf(tDyn);
  const frameShift = frameShiftOf(tDyn);

  // 3. Primary Places
  const p = placesOf(tCivil, deepTimeBounded);

  // 4. Star-Planets
  const { planets } = planetsAt(jdEffective, tCivil, p, deepTimeBounded);

  // 5. True Node Crossing Refinement
  let rahuTrue = p.rahuTrue;
  let ketuTrue = p.ketuTrue;
  if (data.trueNodeByCrossing) {
    const refinedNode = crossingNode((x) => placesOf(x, deepTimeBounded), tCivil);
    if (refinedNode !== null && Number.isFinite(refinedNode)) {
      rahuTrue = refinedNode;
      ketuTrue = mod(rahuTrue + 180, 360);
    }
  }

  const candraLat = p.moonLatitude;
  const mangalaLat = planets.mars.latitude / 60.0;
  const budhaLat = planets.mercury.latitude / 60.0;
  const guruLat = planets.jupiter.latitude / 60.0;
  const shukraLat = planets.venus.latitude / 60.0;
  const shaniLat = planets.saturn.latitude / 60.0;

  return {
      jd: jdEffective,
      jdUT,
      anchorOffsetMinutes,
      tCivil,
      tDyn,
      deltaTSec: dtSec,
      T,
      frameShift,
      surya: formatCoordinate(p.sun),
      candra: Object.assign(formatCoordinate(p.moon), { latitude: candraLat, latitudeDeg: candraLat }),
      mangala: Object.assign(formatCoordinate(planets.mars.longitude), { latitude: mangalaLat, latitudeDeg: mangalaLat }),
      budha: Object.assign(formatCoordinate(planets.mercury.longitude), { latitude: budhaLat, latitudeDeg: budhaLat }),
      guru: Object.assign(formatCoordinate(planets.jupiter.longitude), { latitude: guruLat, latitudeDeg: guruLat }),
      shukra: Object.assign(formatCoordinate(planets.venus.longitude), { latitude: shukraLat, latitudeDeg: shukraLat }),
      shani: Object.assign(formatCoordinate(planets.saturn.longitude), { latitude: shaniLat, latitudeDeg: shaniLat }),
      rahu: formatCoordinate(p.rahu),
      ketu: formatCoordinate(p.ketu),
      rahuTrue: formatCoordinate(rahuTrue),
      ketuTrue: formatCoordinate(ketuTrue),
      latitudeDeg: {
        candra: candraLat,
        mangala: mangalaLat,
        budha: budhaLat,
        guru: guruLat,
        shukra: shukraLat,
        shani: shaniLat
      }
    };
  }

  // ── Vedic Sunrise Calculation (उदयादुदयं वारः) ──────────────────────────────
  const DEG_RAD = Math.PI / 180;
  function getSunriseUT(jdMidnightUT, lat = require('../yantra/meridian.js').UJJAYINI_LAT_DEG, lon = require('../yantra/meridian.js').MERIDIAN_DEG) {
    let t = jdMidnightUT + 0.25 - lon / 360.0;
    for (let i = 0; i < 5; i++) {
      const p = calculateDrikPlaces(t);
      const tCen = (t - 2451545.0) / 36525.0;
      const ayan = 23.858066 + 1.3960417 * tCen;
      const lambda = (p.surya.degrees + ayan) * DEG_RAD;
      const eps = (23.4392911 - 0.0130042 * tCen) * DEG_RAD;
      const sinDec = Math.sin(eps) * Math.sin(lambda);
      const cosDec = Math.sqrt(Math.max(0, 1 - sinDec * sinDec));
      const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda)) / DEG_RAD;

      const du = t - 2451545.0;
      const f = du % 1.0;
      const era = (((0.7790572732640 + 0.00273781191135448 * du + f) % 1.0) * 360 + 360) % 360;
      const gmst = (era + (0.014506 + 4612.156534 * tCen) / 3600) % 360;

      const h0 = (-50.0 / 60.0) * DEG_RAD;
      const phi = lat * DEG_RAD;
      const cosH0 = (Math.sin(h0) - Math.sin(phi) * sinDec) / (Math.cos(phi) * cosDec);
      const H0 = Math.acos(Math.max(-1, Math.min(1, cosH0))) / DEG_RAD;

      const targetH = -H0;
      const currentH = (((gmst + lon - ra + 180) % 360 + 360) % 360) - 180;
      const diffH = (((targetH - currentH + 180) % 360 + 360) % 360) - 180;
      const dt = diffH / 360.0;
      t += dt;
      if (Math.abs(dt) < 1e-7) break;
    }
    return t;
  }

  // ── Panchanga Functions on Dṛk Positions ────────────────────────────────────
  const TITHI_NAMES = Object.freeze([
    'Śukla Pratipadā', 'Śukla Dvitīyā', 'Śukla Tṛtīyā', 'Śukla Caturthī', 'Śukla Pañcamī',
    'Śukla Ṣaṣṭhī', 'Śukla Saptamī', 'Śukla Aṣṭamī', 'Śukla Navamī', 'Śukla Daśamī',
    'Śukla Ekādaśī', 'Śukla Dvādaśī', 'Śukla Trayodaśī', 'Śukla Caturdaśī', 'Pūrṇimā',
    'Kṛṣṇa Pratipadā', 'Kṛṣṇa Dvitīyā', 'Kṛṣṇa Tṛtīyā', 'Kṛṣṇa Caturthī', 'Kṛṣṇa Pañcamī',
    'Kṛṣṇa Ṣaṣṭhī', 'Kṛṣṇa Saptamī', 'Kṛṣṇa Aṣṭamī', 'Kṛṣṇa Navamī', 'Kṛṣṇa Daśamī',
    'Kṛṣṇa Ekādaśī', 'Kṛṣṇa Dvādaśī', 'Kṛṣṇa Trayodaśī', 'Kṛṣṇa Caturdaśī', 'Amāvāsyā'
  ]);

  const YOGA_NAMES = Object.freeze([
    'Viṣkambha', 'Prīti', 'Āyuṣmān', 'Saubhāgya', 'Śobhana', 'Atigaṇḍa', 'Sukarmā',
    'Dhṛti', 'Śūla', 'Gaṇḍa', 'Vṛddhi', 'Dhruva', 'Vyāghāta', 'Harṣaṇa', 'Vajra',
    'Siddhi', 'Vyatīpāta', 'Varīyān', 'Parigha', 'Śiva', 'Siddha', 'Sādhya', 'Śubha',
    'Śukla', 'Brahma', 'Indra', 'Vaidhṛti'
  ]);

  const KARANA_NAMES = Object.freeze([
    'Bava', 'Bālava', 'Kaulava', 'Taitila', 'Gara', 'Vaṇija', 'Viṣṭi (Bhadra)',
    'Śakuni', 'Catuṣpāda', 'Nāga', 'Kiṃstughna'
  ]);

  const VARA_NAMES = Object.freeze([
    'Ravivāra', 'Somavāra', 'Maṅgalavāra', 'Budhavāra', 'Guruvāra', 'Śukravāra', 'Śanivāra'
  ]);

  function calculateDrikPanchanga(jdUT, options = {}) {
    const g = calculateDrikPlaces(jdUT, options);
    const moonDeg = g.candra.degrees;
    const sunDeg = g.surya.degrees;

    // 1. Tithi: (Moon - Sun) / 12°
    const elongation = mod(moonDeg - sunDeg, 360);
    const tithiIndex = Math.floor(elongation / 12);
    const tithiRemFrac = 1.0 - (elongation % 12) / 12.0;

    // 2. Nakshatra: Moon / 13°20'
    const nakshatraIndex = g.candra.nakshatra.index;
    const nakDeg = moonDeg - nakshatraIndex * (360 / 27);
    const nakRemFrac = 1.0 - nakDeg / (360 / 27);

    // 3. Yoga: (Moon + Sun) / 13°20'
    const yogaSum = mod(moonDeg + sunDeg, 360);
    const yogaIndex = Math.floor(yogaSum / (360 / 27));
    const yogaRemFrac = 1.0 - (yogaSum % (360 / 27)) / (360 / 27);

    // 4. Karana: Elongation / 6°
    const totalKaranas = Math.floor(elongation / 6);
    let karanaIndex;
    if (totalKaranas === 0) karanaIndex = 10; // Kiṃstughna
    else if (totalKaranas >= 57) karanaIndex = 7 + (totalKaranas - 57); // Fixed
    else karanaIndex = (totalKaranas - 1) % 7; // Repeating 7 movable

    // 5. Vāra (Day of Week): Vedic Sunrise-to-Sunrise (उदयादुदयं वारः)
    const tz = options.timezoneHours !== undefined ? options.timezoneHours : 5.5;
    const siteLat = options.latitude !== undefined ? options.latitude : (options.site ? options.site.latitude : require('../yantra/meridian.js').UJJAYINI_LAT_DEG);
    const siteLon = options.longitude !== undefined ? options.longitude : (options.site ? options.site.longitude : require('../yantra/meridian.js').MERIDIAN_DEG);
    let midUT = Math.floor(jdUT + tz / 24.0 - 0.5) + 0.5 - tz / 24.0;
    const riseUT = getSunriseUT(midUT, siteLat, siteLon);
    if (riseUT !== null && jdUT < riseUT) {
      midUT -= 1.0;
    }
    const midCivil = midUT + tz / 24.0 + 0.25;
    const varaIndex = ((Math.floor(midCivil + 1.5) % 7) + 7) % 7;
    const civilVaraIndex = ((Math.floor(jdUT + tz / 24.0 + 1.5) % 7) + 7) % 7;

    return {
      jd: g.jd,
      jdUT: g.jdUT,
      anchorOffsetMinutes: g.anchorOffsetMinutes,
      tithi: {
        index: tithiIndex,
        name: TITHI_NAMES[tithiIndex],
        fractionRemaining: tithiRemFrac
      },
      nakshatra: {
        index: nakshatraIndex,
        name: NAKSHATRA_NAMES[nakshatraIndex],
        pada: g.candra.nakshatra.pada,
        fractionRemaining: nakRemFrac
      },
      yoga: {
        index: yogaIndex,
        name: YOGA_NAMES[yogaIndex],
        fractionRemaining: yogaRemFrac
      },
      karana: {
        index: totalKaranas,
        karanaIndex,
        name: KARANA_NAMES[karanaIndex]
      },
      vara: {
        index: varaIndex,
        name: VARA_NAMES[varaIndex],
        civilIndex: civilVaraIndex,
        civilName: VARA_NAMES[civilVaraIndex],
        sunriseJdUT: riseUT,
        rule: 'उदयादुदयं वारः (SS 14.18, 1.36: sunrise to sunrise at site)'
      },
      varaIndex,
      varaName: VARA_NAMES[varaIndex],
      civilVaraIndex,
      civilVaraName: VARA_NAMES[civilVaraIndex],
      grahas: g
    };
  }

  module.exports = {
    daysOfJd,
    jdOfDays,
    deltaTSeconds,
    deltaTContinuous,
    dynamicalDaysOfJd,
    centuriesOf,
    frameShiftOf,
    sinD,
    cosD,
    arcminOfJya,
    formatCoordinate,
    getSunriseUT,
    calculateDrikPlaces,
    calculateDrikPanchanga,
    KALI_JD0,
    KALI_LANKA_JD0,
    LANKA_OFFSET,
    N_SPANDAS,
    SPANDAS_PER_DEG,
    BIJA_SPAN_CENTURIES,
    TIME_ANCHORS
  };
