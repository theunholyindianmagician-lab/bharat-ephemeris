'use strict';
/**
 * purnanka-bandha-tantra.js — बन्ध-तन्त्र: the closed system of the Sūrya-Siddhānta's integers
 *
 * Nothing here is fitted and nothing is compared. Every quantity is the text's own integer or an exact rational built from
 * it (BigInt), so every identity below either holds exactly or is reported with its exact residual.
 *
 *   1  Frame    the circle 21,600′ = 2⁵·3³·5², the turn 30⁸ = 2⁸·3⁸·5⁸ spandas (owner D1/D1a: the nākṣatra ahorātra), the mahāyuga 4,320,000 = 2⁸·3³·5⁴ years
 *   2  Motion   θ_k = R_k·t (turns, t in mahāyugas), R_k the integer bhagaṇa (SS 1.29–1.44); exact rational at every instant
 *   3  Locks    φ = p·θ_j ∓ q·θ_k; rate p·R_j ∓ q·R_k (an integer per yuga), corners p−q and p+q; it closes |rate| times a yuga.
 *               The basis: 8 rate locks (the frame lock Earth−Sun = the civil day, and the 7 relative locks k−Sun) + 1 phase lock
 *               (Ketu = Rāhu + half a turn). The calendar's own integers (SS 1.35–1.40) are these locks.
 *   4  Pulse    z = a·e^{iθ} + b·e^{iθ′}: the mean point and its epicycle (SS 2.34–2.42); |z|² = a² + b² + 2ab·cos Δ, the karṇa;
 *               the epicycle breathes, p(κ) = p_even − (p_even − p_odd)·|sin κ|/R (SS 2.38)
 *   5  Abhijit  R_k/R_{k+1} = N_k + f_k down the chain; the product telescopes exactly; C/M = 27 + f (the 28th, Abhijit),
 *               M/S = 13 + f′ where f′·S = the adhika months (12 + 1); Rāhu/Ketu = 1 with leftover 0
 *   6  ℤ/9      owner's numbering 0 Earth, 1 Moon, 2 Sun, 3 Maṅgala, 4 Budha, 5 Guru, 6 Śukra, 7 Śani, 8 Rāhu, 9 Ketu (≡ 0)
 *   7  Rings    an N-ring and an M-ring share gcd(N, M) points, N·M = gcd·lcm, 0 is common to all; 108 = 12·9 = 27·4
 *   8  Axis     0 (Earth) is the fixed point of every map on every ring
 *
 * The four steps (SS 2.43–2.45) that turn θ into the true place stay those of purnanka-graha-engine.js; `sthiti` reads them.
 * §9–10, the bandha tier, complete the system from the owner's own gravity (bandha-patra.json): the same frame, motion, locks and
 * pulses with his integers, epochs and amplitudes — see there.
 */

const { Q, Rational, gcdBigInt, integerSqrt, N_SPANDAS, YUGA_CIVIL_DAYS, YUGA_STAR_TURNS, YUGA_SOLAR_YEARS, YUGA_LUNAR_MONTHS,
  YUGA_ADHIKA_MASA, YUGA_KSHAYA_TITHI, KALPA_MAHAYUGAS, SAVANA_DAY_SPANDAS, turnSpandasOfDays, daysOfTurnSpandas } = require('./spanda-lattice.js');
const G = require('./purnanka-graha-engine.js');

const B = G.BHAGANAS;
const R = G.R_SINE; // 3438′

// ── 0. small exact helpers ──────────────────────────────────────────────────
const absB = (x) => (x < 0n ? -x : x);
const gcdAll = (xs) => xs.reduce((g, x) => gcdBigInt(g, x), 0n);
const lcmB = (a, b) => (a === 0n || b === 0n ? 0n : absB(a * b) / gcdBigInt(a, b));
const modB = (a, m) => ((a % m) + m) % m;
const powMod = (b, e, m) => { let r = 1n % m, x = modB(b, m); while (e > 0n) { if (e & 1n) r = (r * x) % m; x = (x * x) % m; e >>= 1n; } return r; };
function factor(n) {
  n = absB(BigInt(n)); const f = {};
  for (let p = 2n; p * p <= n; p += (p === 2n ? 1n : 2n)) while (n % p === 0n) { f[p] = (f[p] || 0) + 1; n /= p; }
  if (n > 1n) f[n] = (f[n] || 0) + 1;
  return f;
}
const smooth235 = (n) => Object.keys(factor(n)).every((p) => ['2', '3', '5'].includes(p));

// ── 1. Frame ────────────────────────────────────────────────────────────────
const CIRCLE_ARCMIN = 21600n;
// The closed system's lattice is the engine's: N = 30⁸ = 2⁸·3⁸·5⁸ = 656,100,000,000 spandas in a turn of the star-wheel — the
// nākṣatra ahorātra of SS 1.11–12 — and in the circle (owner D1/D1a, 2026-10-29), so one arcminute of arc is one prāṇa of time
// (30,375,000 spandas) and 1″ is 506,250. Time is the turn (D1c): a civil (sāvana) day is N·R/S spandas, an exact rational that
// is never whole (R/S = 1,582,237,828/1,577,917,828). (2026-10-28 → 29 the engine counted 2⁷·3⁸·5⁹ per civil day; until
// 2026-10-28 this tier counted 30⁷ and the engine 2⁷·3⁸·5⁸.)
const N_DAY = N_SPANDAS;
// the 16-rung ladder (owner, 2026-10-27, Bhāgavata 3.11.5–8): 2 paramāṇu = 1 aṇu, 3 aṇu = 1 trasareṇu, 3 trasareṇu = 1 truṭi, then
// 100 truṭi = vedha, 3 vedha = lava, 3 lava = nimeṣa, 3 nimeṣa = kṣaṇa, 5 kṣaṇa = kāṣṭhā, 15 kāṣṭhā = laghu, 15 laghu = ghaṭikā.
// The rungs are of the TURN (D1a; the paramāṇu read on the turn is स्वामी-परम्परा, O4). On 30⁸ the truṭi is 3,600 spandas, the
// trasareṇu 1,200, the aṇu 400 and the paramāṇu 200: every rung is a whole number of spandas and a whole number of units a turn
// (only the tatpara of arc, 1/60″, is not: 16,875/2). spandasQ is exact on every rung; spandas is the whole number. (On 2⁷·3⁸·5⁹
// the paramāṇu was 500; on 30⁷ it was 20/3 and the aṇu 40/3; until 2026-10-27 the paramāṇu was 5 spandas, 8 to the trasareṇu.)
const LADDER = (() => {
  const truti = N_DAY / 182250000n;                                // 3,600 spandas (the truṭi: 3 trasareṇu; 182,250,000 truṭi a turn)
  const rows = [['Spanda', Q(1n), '—'], ['Paramāṇu', Q(truti, 18n), '⅙ trasareṇu'], ['Aṇu', Q(truti, 9n), '2 paramāṇu'], ['Trasareṇu', Q(truti, 3n), '3 aṇu'],
    ['Truṭi', Q(truti), '3 trasareṇu'], ['Vedha', Q(truti * 100n), '100 truṭi'], ['Lava', Q(truti * 300n), '3 vedha'], ['Nimeṣa', Q(truti * 900n), '3 lava'],
    ['Kṣaṇa', Q(truti * 2700n), '3 nimeṣa'], ['Kāṣṭhā', Q(truti * 13500n), '5 kṣaṇa'], ['Laghu', Q(truti * 202500n), '15 kāṣṭhā'], ['Ghaṭikā', Q(truti * 3037500n), '15 laghu']];
  const gh = rows[11][1];
  rows.push(['Muhūrta', gh.mul(Q(2n)), '2 ghaṭikā'], ['Horā', gh.mul(Q(5n, 2n)), '2½ ghaṭikā'], ['Prahāra', gh.mul(Q(15n, 2n)), '7½ ghaṭikā'], ['Nākṣatra ahorātra', gh.mul(Q(60n)), '60 ghaṭikā (one turn, SS 1.12)']);
  return Object.freeze(rows.map(([name, q, from], i) => {
    const perDay = Q(N_DAY).div(q), whole = q.eq(Q(q.floor()));
    if (!perDay.eq(Q(perDay.floor()))) throw new Error(`ladder: ${name} is not a whole number a day`);
    return Object.freeze({ rung: i + 1, name, spandasQ: q, spandas: whole ? q.floor() : null, perDay: perDay.floor(), from });
  }));
})();
const rungOf = (name) => LADDER.find((r) => r.name === name);
const PALA = rungOf('Ghaṭikā').spandas / 60n, VIPALA = PALA / 60n;
const FRAME = Object.freeze({
  circle: CIRCLE_ARCMIN,          // 2⁵·3³·5²
  daySpandas: N_DAY,              // 30⁸ = 2⁸·3⁸·5⁸: the turn (nākṣatra ahorātra)
  engineDaySpandas: N_SPANDAS,    // the same N
  savanaDaySpandas: SAVANA_DAY_SPANDAS,   // the civil day on the turn clock: N·R/S (exact rational, D1c)
  yugaYears: YUGA_SOLAR_YEARS,    // 2⁸·3³·5⁴
  yugaCivilDays: YUGA_CIVIL_DAYS,
  yugaStarTurns: YUGA_STAR_TURNS,
  kalpaYugas: KALPA_MAHAYUGAS,
});

// ── 2. Motion: the nine in the owner's numbering, rates in revolutions per mahāyuga (sidereal) ─────────────────────
// 0 Earth turns under the stars (SS 1.34: star-days); the Sun's mean place stands for Budha's and Śukra's (their bhagaṇas are
// the śīghroccas, SS 1.30–1.32), so both rates are carried: `rate` (the śīghra, the body's own wheel) and the geocentric mean.
const NAVA = Object.freeze([
  { n: 0, key: 'earth',   name: 'Bhū',     rate: YUGA_STAR_TURNS },
  { n: 1, key: 'moon',    name: 'Candra',  rate: B.moon },
  { n: 2, key: 'sun',     name: 'Sūrya',   rate: B.sun },
  { n: 3, key: 'mars',    name: 'Maṅgala', rate: B.mars },
  { n: 4, key: 'mercury', name: 'Budha',   rate: B.mercury_sighra, geocentricMean: B.sun },
  { n: 5, key: 'jupiter', name: 'Guru',    rate: B.jupiter },
  { n: 6, key: 'venus',   name: 'Śukra',   rate: B.venus_sighra, geocentricMean: B.sun },
  { n: 7, key: 'saturn',  name: 'Śani',    rate: B.saturn },
  { n: 8, key: 'rahu',    name: 'Rāhu',    rate: -B.moon_node },
  { n: 9, key: 'ketu',    name: 'Ketu',    rate: -B.moon_node, phase: Q(1n, 2n) },
]);
const byKey = Object.fromEntries(NAVA.map((b) => [b.key, b]));
const rateOf = (k) => (typeof k === 'bigint' ? k : byKey[k].rate);

/** θ in turns at t mahāyugas from a common zero (Ketu carries its half turn). Exact; reduced to [0, 1). */
function theta(key, tYugaQ) {
  const b = byKey[key];
  let x = Rational.from(tYugaQ).mul(Q(b.rate)).add(b.phase || Q(0n));
  return x.sub(Q(x.floor()));
}
/** the same from civil days: t = days / C. */
const thetaDays = (key, daysQ) => theta(key, Rational.from(daysQ).div(Q(YUGA_CIVIL_DAYS)));

// ── 3. Locks ────────────────────────────────────────────────────────────────
/**
 * φ = p·θ_j − s·q·θ_k with s = +1 (expanding, difference) or −1 (collapsing, sum).
 * rate (integer revolutions per yuga), period in years and civil days (exact rationals), corners p−q and p+q.
 */
function lock(p, j, q, k, kind = 'expanding') {
  p = BigInt(p); q = BigInt(q);
  const s = kind === 'collapsing' ? -1n : 1n;
  const rate = p * rateOf(j) - s * q * rateOf(k);
  return {
    p, j, q, k, kind, rate,
    corners: { diff: p - q, sum: p + q },
    closesPerYuga: absB(rate),
    periodYears: rate === 0n ? null : Q(YUGA_SOLAR_YEARS, absB(rate)),
    periodDays: rate === 0n ? null : Q(YUGA_CIVIL_DAYS, absB(rate)),
  };
}
/** a lock on any number of bodies: Σ c_k θ_k (integer coefficients); coefficient sum = the d'Alembert count. */
function lockN(terms) {
  let rate = 0n, csum = 0n;
  for (const [c, k] of terms) { rate += BigInt(c) * rateOf(k); csum += BigInt(c); }
  return { terms, rate, coefficientSum: csum, periodYears: rate === 0n ? null : Q(YUGA_SOLAR_YEARS, absB(rate)) };
}

// the 8 rate locks: the frame (Earth − Sun) and the 7 relative (k − Sun); + the phase lock Ketu − Rāhu = ½ turn
const RATE_LOCKS = Object.freeze([
  ['frame: civil day', 'earth', 'sun'],
  ['Candra − Sūrya: lunar month', 'moon', 'sun'],
  ['Maṅgala − Sūrya', 'mars', 'sun'],
  ['Budha − Sūrya', 'mercury', 'sun'],
  ['Guru − Sūrya', 'jupiter', 'sun'],
  ['Śukra − Sūrya', 'venus', 'sun'],
  ['Śani − Sūrya', 'saturn', 'sun'],
  ['Rāhu − Sūrya: eclipse year', 'rahu', 'sun'],
].map(([label, j, k]) => ({ label, ...lock(1, j, 1, k) })));
const PHASE_LOCK = Object.freeze({ label: 'Ketu − Rāhu', rate: byKey.ketu.rate - byKey.rahu.rate, phase: byKey.ketu.phase });

// the text's named locks
const NAMED_LOCKS = Object.freeze({
  civilDay: lock(1, 'earth', 1, 'sun'),                                   // = YUGA_CIVIL_DAYS
  lunarMonth: lock(1, 'moon', 1, 'sun'),                                  // = YUGA_LUNAR_MONTHS
  tithi: lock(30, 'moon', 30, 'sun'),                                     // 30 tithis a month
  kshaya: lockN([[30, 'moon'], [-30, 'sun'], [-1, 'earth'], [1, 'sun']]), // tithis − civil days = kṣaya tithis
  adhika: lockN([[1, 'moon'], [-13, 'sun']]),                             // lunar months − 12 solar months = adhika
  shukra8_13: lockN([[8, 'venus'], [-13, 'sun']]),                        // 8 Śukra wheels on 13 years: corners 5, 21
  guruShani5_2: lock(2, 'jupiter', 5, 'saturn'),                          // 2θ_G − 5θ_Ś: corners −3, 7
  suryaMangalaGuru: lockN([[1, 'sun'], [-2, 'mars'], [1, 'jupiter']]),    // (1, −2, 1)
  fourth: lockN([[4, 'sun'], [-8, 'mars'], [3, 'jupiter']]),              // coefficient sum −1
});

/** the first instant (in yugas) at which every listed wheel is back at its start together: 1/gcd(rates). */
function closure(keys) {
  const g = gcdAll(keys.map((k) => absB(rateOf(k))));
  return { gcd: g, firstReturnYugas: Q(1n, g) };
}
/** with the apsides and nodes (kalpa revolutions, SS 1.41–1.44): rates in revolutions per kalpa. */
function kalpaClosure() {
  const rates = [...NAVA.slice(0, 9).map((b) => absB(b.rate) * KALPA_MAHAYUGAS), ...Object.values(G.KALPA_APSIS_REVS), ...Object.values(G.KALPA_NODE_REVS), B.moon_apogee * KALPA_MAHAYUGAS];
  const g = gcdAll(rates);
  return { gcd: g, firstReturnKalpas: Q(1n, g) };
}

// ── 4. Pulse: mean point (radius R) + epicycle (radius r = p·R/360) ───────────────────────────────────────────────
const cosR = (kappaArcmin) => G.ssSineRational(Q(5400n).sub(Rational.from(kappaArcmin))); // R·cos κ, κ in [0, 5400′]
/**
 * The pulse for one body, kind 'manda' or 'sighra', at the bhuja κ ∈ [0, 5400′] (the quadrant argument).
 * Returns the breathing circumference p(κ) (degrees), r, the doḥ- and koṭi-phala, and the karṇa² = (R + koṭi)² + doḥ² —
 * the |a e^{iθ} + b e^{iθ′}|² with a = R, b = r, Δ = κ, all exact rationals on the text's 24 R-sines.
 */
function pulse(key, kind, kappaArcminQ) {
  const ep = G.EPICYCLES[key];
  const even = kind === 'manda' ? ep.mandaEven : ep.sighraEven, odd = kind === 'manda' ? ep.mandaOdd : ep.sighraOdd;
  const sinK = G.ssSineRational(kappaArcminQ), cosK = cosR(kappaArcminQ);
  const p = even.sub(even.sub(odd).mul(sinK).div(Q(R)));        // SS 2.38
  const r = p.mul(Q(R)).div(Q(360n));                            // arcmin on the R-circle
  const doh = r.mul(sinK).div(Q(R)), koti = r.mul(cosK).div(Q(R));
  const karna2 = Q(R).add(koti).mul(Q(R).add(koti)).add(doh.mul(doh));
  return { p, r, doh, koti, karna2, interference: Q(R * R).add(r.mul(r)).add(Q(2n * R).mul(r).mul(cosK).div(Q(R))) };
}
/** the Pythagorean residual of the text's sines: sin² + cos² − R², at κ (exact). It is the only gap between the two forms. */
const pythagoreanResidual = (kappaArcminQ) => { const s = G.ssSineRational(kappaArcminQ), c = cosR(kappaArcminQ); return s.mul(s).add(c.mul(c)).sub(Q(R * R)); };

// ── 5. Abhijit chain ────────────────────────────────────────────────────────
/** a chain of integer rates (or day-counts) a_0, a_1, …: each a_k/a_{k+1} = N_k + f_k; the product telescopes to a_0/a_n. */
function chain(values) {
  const steps = [];
  let prod = Q(1n);
  for (let i = 0; i + 1 < values.length; i++) {
    const x = Q(absB(values[i]), absB(values[i + 1])), N = x.floor();
    steps.push({ ratio: x, N, f: x.sub(Q(N)) });
    prod = prod.mul(x);
  }
  return { steps, product: prod, telescoped: Q(absB(values[0]), absB(values[values.length - 1])) };
}
const C = YUGA_CIVIL_DAYS, M = B.moon, S = B.sun;
const ABHIJIT = Object.freeze({
  chain: chain([C, M, S]),                                              // days → sidereal months → years
  daysPerMonth: Q(C, M),                                                // 27 + f
  monthsPerYear: Q(M, S),                                               // 13 + f′
  fMonth: Q(C - 27n * M, M),
  fYear: Q(M - 13n * S, S),                                             // = adhika / years
  slipArcmin: Q(CIRCLE_ARCMIN * (C - 27n * M), C),                      // the Moon's slip behind the 27-grid each sidereal month
  abhijitSpanArcmin: Q(253n, 1n).add(Q(1n, 3n)),                        // 4°13′20″ = 253⅓′ (the Uttarāṣāḍhā quarter + Śravaṇa's 15th)
  rahuKetu: { ratio: Q(byKey.ketu.rate, byKey.rahu.rate), leftover: Q(byKey.ketu.rate - byKey.rahu.rate) },
});

// ── 6. ℤ/9 ──────────────────────────────────────────────────────────────────
const Z9 = Object.freeze({
  mod: (a) => Number(modB(BigInt(a), 9n)),
  double: (a) => Number(modB(2n * BigInt(a), 9n)),
  half: (a) => Number(modB(5n * BigInt(a), 9n)),                       // 5 = 2⁻¹ mod 9
  midpoint: (a, b) => Number(modB(5n * (BigInt(a) + BigInt(b)), 9n)),
  orbit: (start, mult = 2) => { const o = []; let x = modB(BigInt(start), 9n); do { o.push(Number(x)); x = modB(x * BigInt(mult), 9n); } while (Number(x) !== o[0]); return o; },
});
/** orbits of ×2 on ℤ/3^k (the cascade 2·3^{k−1} + 2·3^{k−2} + … + 2 + 1 = 3^k). */
function doublingOrbits(modulus) {
  const m = BigInt(modulus), seen = new Set(), sizes = [];
  for (let a = 0n; a < m; a++) {
    if (seen.has(a)) continue;
    let x = a, n = 0;
    do { seen.add(x); x = modB(2n * x, m); n++; } while (x !== a);
    sizes.push(n);
  }
  return sizes.sort((a, b) => b - a);
}

// ── 7. Rings ────────────────────────────────────────────────────────────────
/** an N-ring and an M-ring on the one circle: their common points (in arcmin), count = gcd. */
function ringMeet(N, M) {
  N = BigInt(N); M = BigInt(M);
  const g = gcdBigInt(N, M), l = lcmB(N, M);
  return { gcd: g, lcm: l, product: N * M, common: Array.from({ length: Number(g) }, (_, i) => Q(CIRCLE_ARCMIN * BigInt(i), g)) };
}
/** vargottama on the 108: navāṁśa index i (0…107) whose navāṁśa sign (i mod 12) equals its rāśi (⌊i/9⌋). */
const VARGOTTAMA_108 = Object.freeze(Array.from({ length: 108 }, (_, i) => i).filter((i) => i % 12 === Math.floor(i / 9)));
/** gaṇḍānta: where a rāśi boundary (12-ring) falls on a nakṣatra boundary (27-ring), in nakṣatra counts. */
const GANDANTA = Object.freeze(ringMeet(12, 27).common.map((a) => a.mul(Q(27n)).div(Q(CIRCLE_ARCMIN))));

// ── 8. Axis and the place ───────────────────────────────────────────────────
/** the nine in the owner's order at Kali-day `days`: θ (mean, exact), and the text's true place by its four steps. */
function sthiti(daysQ) {
  const t = G.computeAllSpashtaGrahasSS(daysQ);
  return NAVA.map((b) => (b.key === 'earth'
    ? { n: 0, key: 'earth', name: b.name, axis: true, thetaTurns: Q(0n) }
    : { n: b.n, key: b.key, name: b.name, meanArcmin: t[b.key].mean, spashtaArcmin: t[b.key].spashta }));
}

// ── 9. The bandha tier: the closed system completed from the owner's own gravity ─────────────────────────────────────
// bandha-patra.json (scripts/bandha/build-bandha-patra.js, from his series fitted to his EIH-1PN N-body) gives
//   2  Motion   every fundamental angle as a whole number of revolutions per kalpa R and a whole-spanda epoch E at the Kali start:
//               A(τ) = E + R·τₛ/(K·R⊕) spandas, τₛ = τ in spandas of the turn (D1c: τ·N·R⊕/S) — time is angle; the same
//               rational as E + R·τ·N/KD, exact (rounding R to the kalpa costs ≤ 0.015″ a century)
//   3  Locks    every term's argument is a lock Σ mⱼ·Aⱼ (whole numbers mⱼ) — an exact whole number of spandas
//   4  Pulse    each term an amplitude × jyā/koṭijyā of its lock (Mādhava's series, the argument reduced exactly on the lattice);
//               the bodies' places composed as vectors: geocentric = the graha's heliocentric vector − the Earth's (the śīghra
//               triangle, exactly), the Moon's own geocentric vector, light's time, the Sun's bending and the annual aberration
//   1  Frame    Citrā-pakṣa (Citrā at 180°, SS 8): one constant of spandas from the series' sidereal frame
// τ is uniform time (TT days from Laṅkā midnight at the Kali start): the civil ahargaṇa + the kāla-bīja (bija-patra.json).
// Every place is a whole number of spandas, read from its vector by bisection on the lattice (argS). No library trigonometry.
const SP_ARCMIN = N_SPANDAS / CIRCLE_ARCMIN;                      // 30,375,000 spandas = 1′ = 1 prāṇa (of the turn)
const RM = Q(12375888n, 3600n);                                   // Mādhava's R, arcmin
const snap = (aQ) => { const a = Rational.from(aQ).mod(Q(CIRCLE_ARCMIN)); return a.mul(Q(SP_ARCMIN)).round(); }; // → spandas (BigInt)
const arcOf = (k) => Q(k, SP_ARCMIN);                             // spandas → arcmin
/** sin and cos on the unit circle, exact rationals (Mādhava), of an angle in spandas. */
function sinS(k) {
  k = modB(k, N_SPANDAS); let sign = 1n;
  if (k >= N_SPANDAS / 2n) { k -= N_SPANDAS / 2n; sign = -1n; }
  if (k > N_SPANDAS / 4n) k = N_SPANDAS / 2n - k;
  const v = G.madhavaSineRational(arcOf(k)).div(RM);
  return sign < 0n ? v.neg() : v;
}
const cosS = (k) => sinS(N_SPANDAS / 4n - k);
/** the angle of (x, y), in whole spandas: the largest k with tan k ≤ y/x, by bisection in the first octant. */
function argS(x, y) {
  const ax = x.abs(), ay = y.abs();
  if (ax.eq(0) && ay.eq(0)) return 0n;
  const swap = ay.gt(ax), u = swap ? ay : ax, v = swap ? ax : ay;
  let lo = 0n, hi = N_SPANDAS / 8n + 1n;
  while (hi - lo > 1n) { const m = (lo + hi) / 2n; if (sinS(m).mul(u).lte(cosS(m).mul(v))) lo = m; else hi = m; }
  let k = swap ? N_SPANDAS / 4n - lo : lo;
  if (x.lt(0)) k = N_SPANDAS / 2n - k;
  if (y.lt(0)) k = N_SPANDAS - k;
  return modB(k, N_SPANDAS);
}
const NN = Number(N_SPANDAS), QUARTER = NN / 4, TWO_PI_OVER_N = 2 * Math.PI / NN;
/** Mādhava's jyā and koṭijyā (unit circle) of a whole-spanda angle: the quadrant taken in integers, the remainder by his series. */
function jyaK(k) {
  k = ((k % NN) + NN) % NN;
  let q = Math.round(k / QUARTER); const r = (k - q * QUARTER) * TWO_PI_OVER_N; q &= 3;   // r ∈ [−π/4, π/4]
  const r2 = r * r; let ts = r, s = r, tc = 1, c = 1;
  for (let i = 1; i < 12; i++) { ts *= -r2 / ((2 * i) * (2 * i + 1)); s += ts; tc *= -r2 / ((2 * i - 1) * (2 * i)); c += tc; if (Math.abs(ts) < 1e-18 && Math.abs(tc) < 1e-18) break; }
  return q === 0 ? [s, c] : q === 1 ? [c, -s] : q === 2 ? [-s, -c] : [-c, s];
}
const degToSp = (d) => Math.round(d * NN / 360);
const radOfLat = (deg) => deg * Math.PI / 180;
function jyaR(x) { const k = x / TWO_PI_OVER_N; return jyaK(k); }   // for the small latitude angle (not on the lattice)

let BP = null;
function patra() {
  if (BP) return BP;
  BP = require('./_records.js').load('bandha-patra.json');
  // the record is made on one lattice (its epochs E and frame offset are whole spandas of it): refuse any other (D1b)
  if (!BP.lattice || BigInt(BP.lattice.spandasPerTurn) !== N_SPANDAS) { const got = BP.lattice && BP.lattice.spandasPerTurn; BP = null; throw new Error(`bandha: bandha-patra.json is on a lattice of ${got} spandas a turn, the engine's is ${N_SPANDAS} — re-derive it (scripts/bandha/build-bandha-patra.js)`); }
  BP._keys = Object.keys(BP.angles);
  for (const a of Object.values(BP.angles)) { a._R = BigInt(a.R); a._E = BigInt(a.E); }
  BP._tau0 = Q(BigInt(BP.lattice.tauJ2000.n), BigInt(BP.lattice.tauJ2000.d)); BP._tau0f = BP._tau0.toNumber();
  BP._frame = Number(BP.frame.offsetSpandas);
  let maxM = 0;
  for (const b of Object.values(BP.bodies)) for (const c of ['lon', 'lat', 'r']) {
    if (!b[c]) continue; if (!b[c].slow) b[c].slow = [];
    for (const T of b[c].terms.concat(b[c].slow)) {
      T._k = Object.keys(T.arg); T._m = T._k.map((k) => T.arg[k]); maxM = Math.max(maxM, T._m.reduce((s, m) => s + Math.abs(m), 0));
      for (const k of ['s', 'c', 'st', 'ct', 's2', 'c2', 's3', 'c3', 's4', 'c4', 's5', 'c5', 's6', 'c6']) if (T[k] === undefined) T[k] = 0;
    }
  }
  if (maxM * NN >= Number.MAX_SAFE_INTEGER) throw new Error('bandha: a lock would leave the exact integer range');
  BP._maxLockOrder = maxM;
  return BP;
}
const KR_B = KALPA_MAHAYUGAS * YUGA_STAR_TURNS;                     // turns of the wheel in a kalpa
const roundDivB = (a, b) => { const q = a / b, r = a % b; return 2n * (r < 0n ? -r : r) >= b ? q + (a < 0n ? -1n : 1n) : q; };
/** the lattice angles at τ (uniform days): lin (E + R·τₛ/(K·R⊕), τₛ the spandas of the turn — exact) and A (lin + the angle's
 *  slow parts, to the spanda). */
const ANG_CACHE = new Map();
function anglesAt(tau) {
  const key = tau.n + '/' + tau.d; if (ANG_CACHE.has(key)) return ANG_CACHE.get(key);
  const P = patra(), tf = tau.toNumber() - P._tau0f, lin = {}, A = {}, ts = turnSpandasOfDays(tau);
  for (const k of P._keys) { const a = P.angles[k]; lin[k] = Number(modB(a._E + roundDivB(a._R * ts.n, KR_B * ts.d), N_SPANDAS)); }
  for (const k of P._keys) {
    const a = P.angles[k]; let d = 0;
    if (a.secular) { const S = a.secular, x = (tf - S.tc) / S.ts; let T0 = 1, T1 = x; d = S.coef[0] + (S.coef[1] || 0) * x; for (let q = 2; q < S.coef.length; q++) { const T2 = 2 * x * T1 - T0; d += S.coef[q] * T2; T0 = T1; T1 = T2; } }
    if (a.corr) for (const c of a.corr) { let th = 0; for (const n in c.arg) th += c.arg[n] * lin[n]; const [s, co] = jyaK(th); d += c.s * s + c.c * co; }
    A[k] = (((lin[k] + degToSp(d)) % NN) + NN) % NN;
  }
  const out = { lin, A, tf };
  if (ANG_CACHE.size > 4000) ANG_CACHE.clear();
  ANG_CACHE.set(key, out); return out;
}
/** one coordinate of a body: Σ over its lock-pulse terms (+ its secular polynomial, + its base angle for the longitude). */
function coordB(body, c, ang) {
  const B = patra().bodies[body][c], An = B.linearAngles ? ang.lin : ang.A, tn = (ang.tf - B.tc) / B.ts;
  let v = 0;
  if (B.secularBasis === 'chebyshev') { let t0 = 1, t1 = tn; v = B.secular[0] + (B.secular.length > 1 ? B.secular[1] * tn : 0); for (let d = 2; d < B.secular.length; d++) { const t2 = 2 * tn * t1 - t0; v += B.secular[d] * t2; t0 = t1; t1 = t2; } }
  else { let pw = 1; for (let d = 0; d < B.secular.length; d++) { v += B.secular[d] * pw; pw *= tn; } }
  const tn2 = tn * tn, tn3 = tn2 * tn, tn4 = tn2 * tn2;
  for (const T of B.terms) {
    let th = 0; for (let j = 0; j < T._k.length; j++) th += T._m[j] * An[T._k[j]];
    const [s, co] = jyaK(th);
    v += T.s * s + T.c * co + (T.st * s + T.ct * co) * tn + (T.s2 * s + T.c2 * co) * tn2;
    if (T.s3 || T.c3 || T.s4 || T.c4 || T.s5 || T.c5 || T.s6 || T.c6) v += (T.s3 * s + T.c3 * co) * tn3 + (T.s4 * s + T.c4 * co) * tn4 + (T.s5 * s + T.c5 * co) * tn4 * tn + (T.s6 * s + T.c6 * co) * tn4 * tn2;
  }
  for (const T of B.slow) { let th = 0; for (let j = 0; j < T._k.length; j++) th += T._m[j] * An[T._k[j]]; const [s, co] = jyaK(th); v += T.s * s + T.c * co; }
  return { base: B.base ? An[B.base] : 0, v };
}
/** heliocentric (Earth, planets) or geocentric (Moon) vector, AU, in the series' sidereal ecliptic of date. */
const VEC_CACHE = new Map();
function vectorB(body, tau) {
  const key = body + tau.n + '/' + tau.d; if (VEC_CACHE.has(key)) return VEC_CACHE.get(key);
  const ang = anglesAt(tau), lo = coordB(body, 'lon', ang), la = coordB(body, 'lat', ang).v, r = coordB(body, 'r', ang).v;
  const lonSp = lo.base + degToSp(lo.v), [sl, cl] = jyaK(lonSp), [sb, cb] = jyaR(radOfLat(la));
  const out = [r * cb * cl, r * cb * sl, r * sb];
  if (VEC_CACHE.size > 4000) VEC_CACHE.clear();
  VEC_CACHE.set(key, out); return out;
}
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], scl3 = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nrm3 = (a) => Math.sqrt(dot3(a, a)), unit3 = (a) => scl3(a, 1 / nrm3(a));
const C_AUDAY = 173.1446326847695, GM_SUN = 2.9591220828411951e-4;   // the owner's N-body constants
const dayQ = (x) => Q(BigInt(Math.round(x * 1e12)), 10n ** 12n);
const qOf = (x) => Q(BigInt(Math.round(x * 1e15)), 10n ** 15n);
const SERIES_BODY = { sun: 'SUN', moon: 'M', mars: 'Ma', mercury: 'Me', jupiter: 'Ju', venus: 'Ve', saturn: 'Sa' };
/** the apparent geocentric direction of one graha at τ: light's time, the Sun's bending, the annual aberration (the owner's reduction). */
function apparentB(key, tau) {
  const b = SERIES_BODY[key], E = vectorB('E', tau);
  if (b === 'M') { let geo = vectorB('M', tau); for (let k = 0; k < 2; k++) geo = vectorB('M', tau.sub(dayQ(nrm3(geo) / C_AUDAY))); return { u: unit3(geo), dist: nrm3(geo) }; }
  let geo, dist;
  if (b === 'SUN') { geo = scl3(E, -1); dist = nrm3(geo); }
  else { let P = vectorB(b, tau); geo = sub3(P, E); for (let k = 0; k < 2; k++) { P = vectorB(b, tau.sub(dayQ(nrm3(geo) / C_AUDAY))); geo = sub3(P, E); } dist = nrm3(geo); }
  let p = unit3(geo);
  if (b !== 'SUN') {
    const Ed = nrm3(E), e = scl3(E, 1 / Ed), q = unit3(sub3(geo, scl3(E, -1)));
    const gg = 2 * GM_SUN / (C_AUDAY * C_AUDAY * Ed), pq = dot3(p, q), ep = dot3(e, p), qe = dot3(q, e);
    const d = [pq * e[0] - ep * q[0], pq * e[1] - ep * q[1], pq * e[2] - ep * q[2]];
    p = unit3([p[0] + gg * d[0] / (1 + qe), p[1] + gg * d[1] / (1 + qe), p[2] + gg * d[2] / (1 + qe)]);
  }
  const h = Q(1n, 50n), Ev = scl3(sub3(vectorB('E', tau.add(h)), vectorB('E', tau.sub(h))), 25);
  const V = scl3(Ev, 1 / C_AUDAY), binv = Math.sqrt(1 - dot3(V, V)), pV = dot3(p, V), f2 = 1 + pV / (1 + binv);
  return { u: unit3(scl3([binv * p[0] + f2 * V[0], binv * p[1] + f2 * V[1], binv * p[2] + f2 * V[2]], 1 / (1 + pV))), dist };
}
let BM_ = null;
const BMk = () => (BM_ || (BM_ = require('./bija-samskara.js')));
/** civil ahargaṇa t (exact) → uniform τ: + the kāla-bīja (measured TT − civil, seconds), to the nanosecond. */
/** the engine's civil day t → the record's own day (meridian.RECORD_OFFSET_Q, owner rule A: the record's epochs E are record days) → + the kāla-bīja */
function tauOf(tQ) { const MO = require('./meridian.js').RECORD_OFFSET_Q, t = Rational.from(tQ).add(Q(MO.num, MO.den)), M = BMk(); return t.add(Q(BigInt(Math.round(M.kalaBija(t.toNumber(), M.patra().params.kala) * 1e9)), 86400n * 10n ** 9n)); }
/** one graha at civil t: Citrā-pakṣa longitude and latitude in whole spandas, distance (AU). */
function bandhaGraha(key, tQ) {
  const tau = tauOf(tQ), P = patra();
  if (key === 'rahu' || key === 'ketu') {
    const k = modB(BigInt(anglesAt(tau).lin.N_M) - BigInt(P._frame), N_SPANDAS);
    return { key, spandas: key === 'ketu' ? modB(k + N_SPANDAS / 2n, N_SPANDAS) : k, latSpandas: 0n };
  }
  const { u, dist } = apparentB(key, tau);
  const lon = modB(argS(qOf(u[0]), qOf(u[1])) - BigInt(P._frame), N_SPANDAS);
  let lat = argS(qOf(Math.sqrt(u[0] * u[0] + u[1] * u[1])), qOf(u[2])); if (lat > N_SPANDAS / 2n) lat -= N_SPANDAS;
  return { key, spandas: lon, latSpandas: lat, distAU: dist };
}
const GRAHA_KEYS = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu'];
const toDeg = (k) => Number(k) / NN * 360;
/** the nine on the bandha tier, with motion by difference over one day (SS 2.47–2.51: negative = vakra). */
function bandhaGrahas(tQ, { motion = true } = {}) {
  const t = Rational.from(tQ), out = {};
  for (const k of GRAHA_KEYS) {
    const g = bandhaGraha(k, t);
    g.deg = toDeg(g.spandas); g.arcmin = arcOf(g.spandas); g.latDeg = toDeg(g.latSpandas);
    if (motion && k !== 'ketu') {
      const a = bandhaGraha(k, t.sub(Q(1n, 2n))).spandas, b = bandhaGraha(k, t.add(Q(1n, 2n))).spandas;
      let d = modB(b - a, N_SPANDAS); if (d > N_SPANDAS / 2n) d -= N_SPANDAS;
      g.dailyMotionArcmin = arcOf(d); g.vakra = d < 0n;
    }
    out[k] = g;
  }
  if (motion) { out.ketu.dailyMotionArcmin = out.rahu.dailyMotionArcmin; out.ketu.vakra = out.rahu.vakra; }
  return out;
}

// ── 10. The bandha pañcāṅga ──────────────────────────────────────────────────────────────────────────────────────
// tithi, karaṇa: the lock θ_Candra − θ_Sūrya on the 30- and 60-rings; nakṣatra, pāda: θ_Candra on the 27- and 108-rings;
// yoga: the collapsing lock θ_Candra + θ_Sūrya on the 27-ring; vāra: the frame lock (civil day), begun at the place's sunrise
// (udaya-bija.js: the measured frame — ε, ayanāṃśa, the star-rotation — with this tier's Sun, the text's horizon).
// Every boundary is an integer division of whole spandas; every end instant is found by bisection on the time lattice.
const LOCKS_P = {
  tithi:    { ring: 30n, f: (s, m) => m - s },
  karana:   { ring: 60n, f: (s, m) => m - s },
  nakshatra:{ ring: 27n, f: (s, m) => m },
  pada:     { ring: 108n, f: (s, m) => m },
  yoga:     { ring: 27n, f: (s, m) => s + m },
};
const sunMoon = (t) => [bandhaGraha('sun', t).spandas, bandhaGraha('moon', t).spandas];
const limbIndex = (lk, t) => { const [s, m] = sunMoon(t); return (modB(lk.f(s, m), N_SPANDAS) * lk.ring) / N_SPANDAS; };
/** the instant (civil Kali days, on the time lattice: whole spandas of the turn after t, D1c) at which a limb leaves its present index. */
function limbEnd(name, tQ, spanDays = 2n) {
  const lk = LOCKS_P[name], t0 = Rational.from(tQ), i0 = limbIndex(lk, t0);
  let lo = 0n, hi = turnSpandasOfDays(spanDays).ceil();
  while (hi - lo > 1n) { const mid = (lo + hi) / 2n; if (limbIndex(lk, t0.add(daysOfTurnSpandas(mid))) === i0) lo = mid; else hi = mid; }
  return t0.add(daysOfTurnSpandas(hi));
}
/** a float civil day count → the nearest whole spanda of the turn, as civil days (the time lattice, D1c) */
const onTimeLattice = (x) => daysOfTurnSpandas(turnSpandasOfDays(x).round());
const UJJAYINI = Object.freeze({ lat: Q(BigInt(Math.round(require('./meridian.js').UJJAYINI_LAT_DEG * 10000)), 10000n), lon: Q(BigInt(Math.round(require('./meridian.js').MERIDIAN_DEG * 10000)), 10000n) });   // Mahākāleśvara (meridian.js: D13 meridian, latitude owner 2026-11-13), exact
let UB_ = null;
/** the sunrise of the civil day that contains t at a place, on the time lattice. */
function sunrise(tQ, place = UJJAYINI) {
  if (!UB_) UB_ = require('./udaya-bija.js');
  const t = Rational.from(tQ), lat = place.lat.toNumber(), lon = place.lon.toNumber(), desh = require('./meridian.js').deshantaraDays(lon);
  const sunAt = (x) => ({ lam: toDeg(bandhaGraha('sun', Q(BigInt(Math.round(x * 1e9)), 10n ** 9n)).spandas), beta: 0 });
  const rise = (d) => { const r = UB_.sunRiseSet(d - desh, lat, lon, sunAt, 'text').rise; return onTimeLattice(r); };
  let day = Math.floor(t.toNumber() + desh), r = rise(day);
  if (t.lt(r)) { day -= 1; r = rise(day); }
  return { civilDay: BigInt(day), rise: r, nextRise: rise(day + 1) };
}
let PAN = null;
/** the five limbs at t for a place, each with the instant it ends. */
function bandhaPanchanga(tQ, place = UJJAYINI) {
  if (!PAN) PAN = require('./purnanka-panchanga.js');
  const t = Rational.from(tQ), [s, m] = sunMoon(t);
  const idx = (name) => Number(limbIndex(LOCKS_P[name], t));
  const sr = sunrise(t, place), vi = Number(modB(sr.civilDay + 5n, 7n));
  const ti = idx('tithi'), ni = idx('nakshatra'), yi = idx('yoga'), ki = idx('karana');
  return {
    tier: 'bandha',
    sunDeg: toDeg(s), moonDeg: toDeg(m), elongationDeg: toDeg(modB(m - s, N_SPANDAS)),
    vara: { ...PAN.VARAS[vi], sunrise: sr.rise, nextSunrise: sr.nextRise },
    tithi: { index: ti + 1, name: `${ti < 15 ? 'Śukla' : 'Kṛṣṇa'} ${PAN.TITHI_NAMES[ti]}`, ends: limbEnd('tithi', t) },
    nakshatra: { index: ni + 1, name: PAN.NAKSHATRAS[ni].name, lord: PAN.NAKSHATRAS[ni].lord, pada: idx('pada') % 4 + 1, ends: limbEnd('nakshatra', t), padaEnds: limbEnd('pada', t) },
    yoga: { index: yi + 1, name: PAN.YOGAS[yi], ends: limbEnd('yoga', t) },
    karana: { index: ki + 1, name: PAN.getKaranaName(ki + 1).name, ends: limbEnd('karana', t) },
  };
}
/** civil time at a meridian ↔ Kali days from Laṅkā midnight, exact (Gregorian, the zone's offset in minutes east). */
function kaliDayFromCivilTime(y, mo, d, h, mi, sec, zoneMinutes = 330) {
  const KD = require('./patha/kala-dvara.js');
  const k = BigInt(KD.kaliDayFromCivil({ calendar: 'gregorian', year: y, month: mo, day: d }));
  const ut = Q(BigInt(h * 3600 + mi * 60) * 1000n + BigInt(Math.round(sec * 1000)), 86400000n).sub(Q(BigInt(zoneMinutes), 1440n));
  return Q(k).add(ut).add(UJJAYINI.lon.div(Q(360n)));
}
function civilTimeFromKaliDay(tQ, zoneMinutes = 330) {
  const KD = require('./patha/kala-dvara.js');
  const t = Rational.from(tQ).sub(UJJAYINI.lon.div(Q(360n))).add(Q(BigInt(zoneMinutes), 1440n));
  const day = t.floor(), c = KD.civilFromKaliDay(Number(day), 'gregorian');
  const secs = t.sub(Q(day)).mul(Q(86400n)).toNumber();
  return { ...c, h: Math.floor(secs / 3600), m: Math.floor(secs % 3600 / 60), s: secs % 60 };
}

// ── 11. The lokas, top-down: every wheel and lock of the text, kalpa → mahāyuga → kaliyuga → century → year → month → day → the ladder ─
// Wheels as revolutions per kalpa (SS 1.29–1.44; the ayana 600 a mahāyuga, 3.9). A lock Σ cⱼRⱼ is an exact integer per kalpa; it
// stands at the level of the largest unit its period reaches. Rate 0 is the axis: the lock never moves.
const LOKA_WHEELS = Object.freeze({
  bhu: KALPA_MAHAYUGAS * YUGA_STAR_TURNS, surya: KALPA_MAHAYUGAS * B.sun, candra: KALPA_MAHAYUGAS * B.moon, mangala: KALPA_MAHAYUGAS * B.mars,
  budhaSighra: KALPA_MAHAYUGAS * B.mercury_sighra, guru: KALPA_MAHAYUGAS * B.jupiter, shukraSighra: KALPA_MAHAYUGAS * B.venus_sighra,
  shani: KALPA_MAHAYUGAS * B.saturn, candrocca: KALPA_MAHAYUGAS * B.moon_apogee, rahu: -KALPA_MAHAYUGAS * B.moon_node,
  suryaUcca: G.KALPA_APSIS_REVS.sun_apogee, mangalaUcca: G.KALPA_APSIS_REVS.mars_apogee, budhaUcca: G.KALPA_APSIS_REVS.mercury_apogee,
  guruUcca: G.KALPA_APSIS_REVS.jupiter_apogee, shukraUcca: G.KALPA_APSIS_REVS.venus_apogee, shaniUcca: G.KALPA_APSIS_REVS.saturn_apogee,
  mangalaPata: -G.KALPA_NODE_REVS.mars_node, budhaPata: -G.KALPA_NODE_REVS.mercury_node, guruPata: -G.KALPA_NODE_REVS.jupiter_node,
  shukraPata: -G.KALPA_NODE_REVS.venus_node, shaniPata: -G.KALPA_NODE_REVS.saturn_node, ayana: 600n * KALPA_MAHAYUGAS,
});
const KALPA_YEARS = KALPA_MAHAYUGAS * YUGA_SOLAR_YEARS;
// the units, in solar years (the month and the day as the text's own: C/M_syn and C per kalpa)
const LOKA_UNITS = Object.freeze([
  ['kalpa', Q(KALPA_YEARS)], ['mahāyuga', Q(YUGA_SOLAR_YEARS)], ['kaliyuga', Q(YUGA_SOLAR_YEARS, 10n)], ['century', Q(100n)], ['year', Q(1n)],
  ['month', Q(YUGA_SOLAR_YEARS, YUGA_LUNAR_MONTHS)], ['day', Q(YUGA_SOLAR_YEARS, YUGA_CIVIL_DAYS)],
  // below the day, the ladder's rungs (N spandas a TURN — the nākṣatra ahorātra, SS 1.11–12, D1a), from the prahāra down to the spanda
  ...LADDER.slice(0, -1).reverse().map((r) => [r.name.toLowerCase(), Q(YUGA_SOLAR_YEARS, YUGA_STAR_TURNS).mul(r.spandasQ.div(Q(N_DAY)))]),
]);
/** the level of a lock of rate R (revolutions per kalpa): the largest unit its period P = kalpa/|R| reaches; R = 0 → 'axis'. */
function lokaOf(R) {
  if (R === 0n) return 'axis';
  const P = Q(KALPA_YEARS, absB(R));
  for (const [u, y] of LOKA_UNITS) if (P.gte(y)) return u;
  return 'below a spanda';
}
/** every lock of up to three wheels, |c| ≤ maxPair for two, ≤ maxTriple for three: { level → [{ terms, R, order }] } (lowest order first). */
function lokas({ maxPair = 13, maxTriple = 8, wheels = LOKA_WHEELS } = {}) {
  const names = Object.keys(wheels), v = names.map((k) => wheels[k]), seen = new Set(), out = {};
  const add = (terms) => {
    let R = 0n, order = 0; for (const [c, j] of terms) { R += BigInt(c) * v[j]; order += Math.abs(c); }
    if (R < 0n) { R = -R; terms = terms.map(([c, j]) => [-c, j]); }
    const g = terms.reduce((x, [c]) => gcdBigInt(x, BigInt(Math.abs(c))), 0n); if (g > 1n) return;   // a multiple of a lower lock
    const key = terms.map(([c, j]) => c + ':' + names[j]).sort().join(' '); if (seen.has(key)) return; seen.add(key);
    (out[lokaOf(R)] = out[lokaOf(R)] || []).push({ terms: terms.map(([c, j]) => [c, names[j]]), R, order });
  };
  for (let a = 0; a < names.length; a++) add([[1, a]]);
  for (let a = 0; a < names.length; a++) for (let b = a + 1; b < names.length; b++) for (let p = 1; p <= maxPair; p++) for (let q = -maxPair; q <= maxPair; q++) if (q) add([[p, a], [q, b]]);
  for (let a = 0; a < names.length; a++) for (let b = a + 1; b < names.length; b++) for (let c = b + 1; c < names.length; c++)
    for (let p = 1; p <= maxTriple; p++) for (let q = -maxTriple; q <= maxTriple; q++) for (let r = -maxTriple; r <= maxTriple; r++) if (q && r) add([[p, a], [q, b], [r, c]]);
  for (const k in out) out[k].sort((x, y) => x.order - y.order || (x.R < y.R ? -1 : x.R > y.R ? 1 : 0));
  return out;
}
/** returns of a lock in each unit above it (exact rationals): per kalpa it is R itself, a whole number. */
const returnsPer = (R) => Object.fromEntries(LOKA_UNITS.map(([u, y]) => [u, Q(absB(R)).mul(y).div(Q(KALPA_YEARS))]));

// ── 12. The N-body seed from the locks (the text's own bīja), at the Kali start (Laṅkā midnight, ahargaṇa 0) ───────────────
// Fixed by the locks:  each body's rate n (its bhagaṇa), its mean place, ucca and pāta (1.29–1.44, 1.45–1.47 elapsed), the
// epicycles (2.34–2.38) and the greatest latitudes (1.68–1.70). From them, with one choice each, stated:
//   e = p̄_manda/720        the manda epicycle is twice the eccentricity (the equation's greatest value ≈ 2e)
//   a = 360/p̄_śīghra       outer grahas (Earth's orbit = 1);  a = p̄_śīghra/360 for Budha and Śukra
//   p̄ = p_even − (p_even − p_odd)·2/π   the breathing epicycle averaged over a turn (|sin κ| averages 2/π)
//   ucca = aphelion (apogee for Sūrya, Candra); for Budha and Śukra the manda belongs to their own wheel (as Nīlakaṇṭha set it)
//   i = parama-vikṣepa; Ω = the pāta (ascending)
// GM☉ by Kepler's third law on the text's own sidereal year (C/S civil days) with Earth's orbit as the unit: GM☉ = n⊕²·1³.
// Every other planet's a is then fixed twice — by Kepler (n) and by its śīghra epicycle; both are given, and their ratio.
// Not fixed by the locks: the planets' masses, the Earth–Moon system's scale in AU (the yojana is not tied to the AU), and
// therefore Earth's GM; the seed is the two-body (Kepler) state of each graha about the Sun, the Moon's about the Earth in
// Earth radii from its kakṣyā (12.85: 324,000 yojanas; Earth's diameter 1,600 yojanas, 1.59).
const SEED_KEYS = { mars: ['mars', 'mars_apogee', 'mars_node'], jupiter: ['jupiter', 'jupiter_apogee', 'jupiter_node'], saturn: ['saturn', 'saturn_apogee', 'saturn_node'],
  mercury: ['mercury_sighra', 'mercury_apogee', 'mercury_node'], venus: ['venus_sighra', 'venus_apogee', 'venus_node'] };
function bijaSeed() {
  const C = Number(YUGA_CIVIL_DAYS), TWO_PI = 2 * Math.PI, deg = (k) => G.meanLongitudeArcmin(k, Q(0n)).toNumber() / 60;
  const pbar = (even, odd) => even.toNumber() - (even.toNumber() - odd.toNumber()) * 2 / Math.PI;
  const nOf = (R) => TWO_PI * Number(R) / C;                                   // rad / civil day
  const nE = nOf(B.sun), GM = nE * nE;                                        // AU³/day² with a⊕ = 1
  const D2R = Math.PI / 180;
  function kepler(a, e, iDeg, OmDeg, varpiDeg, LDeg, mu) {                    // ecliptic (the text's sidereal frame) position and velocity
    const M = ((LDeg - varpiDeg) * D2R) % TWO_PI; let E = M; for (let k = 0; k < 30; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    const n = Math.sqrt(mu / (a * a * a)), xo = a * (Math.cos(E) - e), yo = a * Math.sqrt(1 - e * e) * Math.sin(E);
    const Ed = n / (1 - e * Math.cos(E)), vxo = -a * Math.sin(E) * Ed, vyo = a * Math.sqrt(1 - e * e) * Math.cos(E) * Ed;
    const w = (varpiDeg - OmDeg) * D2R, Om = OmDeg * D2R, i = iDeg * D2R;
    const rot = (x, y) => { const xw = x * Math.cos(w) - y * Math.sin(w), yw = x * Math.sin(w) + y * Math.cos(w);
      return [xw * Math.cos(Om) - yw * Math.cos(i) * Math.sin(Om), xw * Math.sin(Om) + yw * Math.cos(i) * Math.cos(Om), yw * Math.sin(i)]; };
    return { pos: rot(xo, yo), vel: rot(vxo, vyo) };
  }
  const out = { epoch: 'Kali start, Laṅkā midnight (ahargaṇa 0)', frame: "the text's ecliptic, sidereal (Aśvinī's start), AU and AU/civil day",
    GMsun: GM, yearDays: C / Number(B.sun), bodies: {} };
  // Earth (from the Sun: its mean + 180°, perihelion = the Sun's ucca, e from the Sun's manda)
  { const L = deg('sun') + 180, ucca = deg('sun_apogee'), e = pbar(G.EPICYCLES.sun.mandaEven, G.EPICYCLES.sun.mandaOdd) / 720;
    out.bodies.earth = { n: nE, L, varpi: ucca, Om: 0, i: 0, e, aKepler: 1, aEpicycle: 1, ...kepler(1, e, 0, 0, ucca, L, GM) }; }
  for (const [k, [mk, uk, pk]] of Object.entries(SEED_KEYS)) {
    const ep = G.EPICYCLES[k], inner = k === 'mercury' || k === 'venus', R = inner ? BHAGANA_OF[mk] : BHAGANA_OF[mk];
    const n = nOf(R), L = deg(mk), ucca = deg(uk), varpi = (ucca + 180) % 360, Om = deg(pk), iDeg = Number(G.PARAMA_VIKSHEPA_ARCMIN[k]) / 60;
    const e = pbar(ep.mandaEven, ep.mandaOdd) / 720, ps = pbar(ep.sighraEven, ep.sighraOdd);
    const aEpi = inner ? ps / 360 : 360 / ps, aK = Math.cbrt(GM / (n * n));
    out.bodies[k] = { n, L, varpi, Om, i: iDeg, e, aKepler: aK, aEpicycle: aEpi, ratio: aEpi / aK, ...kepler(aK, e, iDeg, Om, varpi, L, GM) };
  }
  // the Moon about the Earth, in Earth radii: a = kakṣyā/(2π) ÷ 800 yojanas; its GM (Earth + Moon) by Kepler on its own month
  { const nM = nOf(B.moon), aER = 324000 / TWO_PI / 800, L = deg('moon'), ucca = deg('moon_apogee'), Om = deg('moon_node');
    const e = pbar(G.EPICYCLES.moon.mandaEven, G.EPICYCLES.moon.mandaOdd) / 720, mu = nM * nM * aER ** 3;
    out.bodies.moon = { n: nM, L, varpi: (ucca + 180) % 360, Om, i: 4.5, e, aEarthRadii: aER, GMearthMoon_ER3_per_day2: mu, unit: 'Earth radii, Earth radii/day (geocentric)', ...kepler(aER, e, 4.5, Om, (ucca + 180) % 360, L, mu) }; }
  out.fixes = ['every rate n (bhagaṇa ÷ civil days)', 'every mean place, ucca and pāta at the Kali start', 'e (manda), the orbit ratio (śīghra), i (vikṣepa)',
    "GM☉ in AU³/day² (Kepler on the text's year)", "the Moon's distance in Earth radii and so GM(Earth + Moon) in Earth-radius units"];
  out.doesNotFix = ['the planets\' masses (no lock carries a mutual pull\'s amplitude)', 'the AU in Earth radii (the yojana is not tied to the AU), so Earth\'s GM in AU³/day²',
    'any time but the civil day (no uniform-time scale)', 'the motion of the ecliptic plane (the text fixes it)'];
  return out;
}
const BHAGANA_OF = Object.freeze({ mars: B.mars, jupiter: B.jupiter, saturn: B.saturn, mercury_sighra: B.mercury_sighra, venus_sighra: B.venus_sighra });

// ── 13. The places through the lokas, top-down, on the day lattice N ───────────────────────────────────────────────────────
// The text's own integers only. A wheel R (revolutions a kalpa) at civil day t (Laṅkā midnight at the Kali start = 0) is read
// from the top (SS 1.45–1.47: 452¾ mahāyugas gone at the Kali start):
//   kalpa     the 452 whole mahāyugas: R·452/1000 turns — nothing for a wheel whose R is a multiple of 1000 (every graha);
//             only the ucca and pāta (and the ayana) carry it
//   kali      the ¾ mahāyuga before the Kali start: R·3/4000 turns — nothing for a bhagaṇa divisible by 4: every graha is at 0°;
//             the candrocca (≡ 3 mod 4) stands at 90°, Rāhu (≡ 2 mod 4) at 180°
//   within    R·t/(1000·C) turns
// The sum in [0, 1) turn is the mean place (exact), and in whole spandas of N. The true place is the text's, step by step,
// exactly as written (exact rationals throughout; purnanka-graha-engine.js mandaphalaArcmin / sighraphalaArcmin):
//   2.17-2.22  the 24 jyās of R = 3438′, linear between them; every arc by the same table
//   2.38       the epicycle p(κ) = p_even − (p_even − p_odd)·jyā(bhuja)/R
//   2.39       manda-phala = the arc of jyā(bhuja)·p/360
//   2.40-2.42  śīghra: koṭi-phala added to R from Makara, taken from Karka; karṇa = √((R ± koṭi-phala)² + bhuja-phala²);
//              śīghra-phala = the arc of bhuja-phala·R/karṇa
//   2.43-2.44  Sūrya and Candra one manda; the five: ½ śīghra on the mean → ½ manda (from that place) on that place →
//              the whole manda (from that place) on the mean → the whole śīghra (from the manda-true place) on it
//              (opts.halfMandaOn 'mean': the other reading of "tathā", the half manda on the mean)
//   2.45       added in Meṣa…Kanyā of the kendra, taken away from Tulā on;  Rāhu, and Ketu = Rāhu + ½ turn
const fracQ = (x) => x.sub(Q(x.floor()));
/** a wheel's place, read top-down: { kalpa, kali, within, turns } (exact rationals of a turn) and spandas (whole, of N). */
function lokaTurn(wheel, tQ) {
  const R = typeof wheel === 'bigint' ? wheel : LOKA_WHEELS[wheel], t = Rational.from(tQ);
  const kalpa = fracQ(Q(R * 452n, 1000n)), kali = fracQ(Q(R * 3n, 4000n)), within = fracQ(Q(R).mul(t).div(Q(1000n * YUGA_CIVIL_DAYS)));
  const turns = fracQ(kalpa.add(kali).add(within));
  return { kalpa, kali, within, turns, spandas: modB(turns.mul(Q(N_DAY)).round(), N_DAY) };
}
function sin30(k) {
  k = modB(k, N_DAY); let sign = 1n;
  if (k >= N_DAY / 2n) { k -= N_DAY / 2n; sign = -1n; }
  if (k > N_DAY / 4n) k = N_DAY / 2n - k;
  const v = G.madhavaSineRational(Q(k, SP_ARCMIN)).div(RM);
  return sign < 0n ? v.neg() : v;
}
const cos30 = (k) => sin30(N_DAY / 4n - k);
function arg30(x, y) {
  const ax = x.abs(), ay = y.abs();
  if (ax.eq(0) && ay.eq(0)) return 0n;
  const swap = ay.gt(ax), u = swap ? ay : ax, v = swap ? ax : ay;
  let lo = 0n, hi = N_DAY / 8n + 1n;
  while (hi - lo > 1n) { const m = (lo + hi) / 2n; if (sin30(m).mul(u).lte(cos30(m).mul(v))) lo = m; else hi = m; }
  let k = swap ? N_DAY / 4n - lo : lo;
  if (x.lt(0)) k = N_DAY / 2n - k;
  if (y.lt(0)) k = N_DAY - k;
  return modB(k, N_DAY);
}
// [mean wheel, ucca, śīghrocca] as the text assigns them (the Sun's mean for Budha and Śukra, their bhagaṇas the śīghroccas)
const LOKA_GRAHA = Object.freeze({
  sun: ['surya', 'suryaUcca', null], moon: ['candra', 'candrocca', null], mars: ['mangala', 'mangalaUcca', 'surya'],
  mercury: ['surya', 'budhaUcca', 'budhaSighra'], jupiter: ['guru', 'guruUcca', 'surya'], venus: ['surya', 'shukraUcca', 'shukraSighra'], saturn: ['shani', 'shaniUcca', 'surya'],
});
const ARC = (x) => { let a = x.mod(Q(CIRCLE_ARCMIN)); if (a.lt(0)) a = a.add(Q(CIRCLE_ARCMIN)); return a; };
const spOfArcmin = (a) => modB(ARC(a).mul(Q(SP_ARCMIN)).round(), N_DAY);
/** one graha at civil day t by the text's steps: { spandas (whole, of N), arcmin (exact), steps } */
function lokaGraha(key, tQ, opts = {}) {
  const t = Rational.from(tQ), am = (w) => lokaTurn(w, t).turns.mul(Q(CIRCLE_ARCMIN));     // a wheel's mean place, arcmin (exact)
  if (key === 'rahu' || key === 'ketu') { const r = am('rahu'), x = key === 'ketu' ? r.add(Q(10800n)) : r; return { key, arcmin: ARC(x), spandas: spOfArcmin(x) }; }
  const [mw, uw, sw] = LOKA_GRAHA[key], mean = am(mw), ucca = am(uw);
  if (!sw) {                                                               // 2.43: Sūrya and Candra, one manda
    const mf = G.mandaphalaArcmin(key, mean, ucca), tr = ARC(mean.add(mf.appliedArcmin));
    return { key, arcmin: tr, spandas: spOfArcmin(tr), steps: { mean, ucca, manda: mf } };
  }
  const sig = am(sw);                                                      // 2.43-2.44: the four operations
  const s1 = G.sighraphalaArcmin(key, mean, sig), p1 = ARC(mean.add(s1.appliedArcmin.div(Q(2n))));
  const m2 = G.mandaphalaArcmin(key, p1, ucca), p2 = ARC((opts.halfMandaOn === 'mean' ? mean : p1).add(m2.appliedArcmin.div(Q(2n))));
  const m3 = G.mandaphalaArcmin(key, p2, ucca), p3 = ARC(mean.add(m3.appliedArcmin));
  const s4 = G.sighraphalaArcmin(key, p3, sig), tr = ARC(p3.add(s4.appliedArcmin));
  return { key, arcmin: tr, spandas: spOfArcmin(tr), steps: { mean, ucca, sighrocca: sig, p1, p2, mandaTrue: p3, karna: s4.karna } };
}
const deg30 = (k) => Number(k) / Number(N_DAY) * 360;
/** the nine through the lokas, with motion by difference over a day (negative = vakra). */
function lokaGrahas(tQ, { motion = true } = {}) {
  const t = Rational.from(tQ), out = {};
  for (const k of ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu']) {
    const g = lokaGraha(k, t); g.deg = deg30(g.spandas); g.arcmin = Q(g.spandas, SP_ARCMIN);
    if (motion && k !== 'ketu') {
      let d = modB(lokaGraha(k, t.add(Q(1n, 2n))).spandas - lokaGraha(k, t.sub(Q(1n, 2n))).spandas, N_DAY); if (d > N_DAY / 2n) d -= N_DAY;
      g.dailyMotionArcmin = Q(d, SP_ARCMIN); g.vakra = d < 0n;
    }
    out[k] = g;
  }
  if (motion) { out.ketu.dailyMotionArcmin = out.rahu.dailyMotionArcmin; out.ketu.vakra = out.rahu.vakra; }
  return out;
}
// the pañcāṅga through the lokas: each limb an integer division of whole spandas — a tithi is N/30 (a muhūrta), a karaṇa a
// ghaṭikā's worth, a nakṣatra and a yoga N/27, a pāda N/108; vāra from the place's sunrise by the text's own rule (2.60-2.63, 3.42).
const LIMB30 = { tithi: [30n, (s, m) => m - s], karana: [60n, (s, m) => m - s], nakshatra: [27n, (s, m) => m], pada: [108n, (s, m) => m], yoga: [27n, (s, m) => s + m] };
const sunMoon30 = (t) => [lokaGraha('sun', t).spandas, lokaGraha('moon', t).spandas];
const limb30 = (name, t) => { const [ring, f] = LIMB30[name], [s, m] = sunMoon30(t); return modB(f(s, m), N_DAY) * ring / N_DAY; };
function limbEnd30(name, tQ, spanDays = 2n) {
  const t0 = Rational.from(tQ), i0 = limb30(name, t0); let lo = 0n, hi = turnSpandasOfDays(spanDays).ceil();
  while (hi - lo > 1n) { const m = (lo + hi) / 2n; if (limb30(name, t0.add(daysOfTurnSpandas(m))) === i0) lo = m; else hi = m; }
  return t0.add(daysOfTurnSpandas(hi));
}
function ayanamsha30(tQ) {                                           // signed: the arm of the ayana wheel × 3/10
  const k = lokaTurn('ayana', tQ).spandas;
  const arm = k <= N_DAY / 4n ? k : k <= 3n * N_DAY / 4n ? N_DAY / 2n - k : k - N_DAY;
  return -(arm * 3n) / 10n;
}
let PT_ = null;
/** the sunrise of the civil day that contains t: the text's own rule (2.60-2.63, 3.42 — shastra-patha/panchanga.js on the 24
 *  jyās, whose Sun is this tier's to the spanda), on the time lattice (whole spandas of the turn, D1c). */
function sunrise30(tQ, place = UJJAYINI) {
  if (!PT_) PT_ = require('./patha/panchanga.js');
  const t = Rational.from(tQ), site = { latitude: place.lat.toNumber(), deshantara: place.lon.sub(UJJAYINI.lon).toNumber() }, dd = place.lon.sub(UJJAYINI.lon).div(Q(360n));
  const rise = (day) => { const r = PT_.sunrise(Number(day), site); return r === null ? null : onTimeLattice(r); };
  let day = t.add(dd).floor(), r = rise(day); if (r && t.lt(r)) { day -= 1n; r = rise(day); }
  return { civilDay: day, rise: r, nextRise: rise(day + 1n) };
}
function lokaPanchanga(tQ, place = UJJAYINI) {
  if (!PAN) PAN = require('./purnanka-panchanga.js');
  const t = Rational.from(tQ), [s, m] = sunMoon30(t), ix = (n) => Number(limb30(n, t)), sr = sunrise30(t, place);
  const ti = ix('tithi'), ni = ix('nakshatra'), yi = ix('yoga'), ki = ix('karana');
  return {
    tier: 'loka', sunDeg: deg30(s), moonDeg: deg30(m), elongationDeg: deg30(modB(m - s, N_DAY)), ayanamshaDeg: deg30(ayanamsha30(t)),
    vara: { ...PAN.VARAS[Number(modB(sr.civilDay + 5n, 7n))], sunrise: sr.rise, nextSunrise: sr.nextRise },
    tithi: { index: ti + 1, name: `${ti < 15 ? 'Śukla' : 'Kṛṣṇa'} ${PAN.TITHI_NAMES[ti]}`, ends: limbEnd30('tithi', t) },
    nakshatra: { index: ni + 1, name: PAN.NAKSHATRAS[ni].name, pada: ix('pada') % 4 + 1, ends: limbEnd30('nakshatra', t), padaEnds: limbEnd30('pada', t) },
    yoga: { index: yi + 1, name: PAN.YOGAS[yi], ends: limbEnd30('yoga', t) },
    karana: { index: ki + 1, name: PAN.getKaranaName(ki + 1).name, ends: limbEnd30('karana', t) },
  };
}

// ── verification: every identity, exactly ───────────────────────────────────
function verify() {
  const out = [];
  const chk = (id, ok, detail) => out.push({ id, ok: !!ok, detail });
  const fstr = (n) => Object.entries(factor(n)).map(([p, e]) => (e > 1 ? `${p}^${e}` : p)).join('·');

  // 1 Frame
  chk('1.circle', fstr(CIRCLE_ARCMIN) === '2^5·3^3·5^2', `21600 = ${fstr(CIRCLE_ARCMIN)}`);
  chk('1.day', fstr(N_DAY) === '2^8·3^8·5^8' && N_DAY === 656100000000n && N_DAY === 30n ** 8n && N_SPANDAS === N_DAY, `[D1 guard] N = ${N_DAY} = ${fstr(N_DAY)} = 30⁸ a turn (owner D1/D1a); the engine's lattice is the same N`);
  chk('1.civil-day', SAVANA_DAY_SPANDAS.eq(Q(N_DAY * YUGA_STAR_TURNS, YUGA_CIVIL_DAYS)) && SAVANA_DAY_SPANDAS.d === 394479457n && fstr(SAVANA_DAY_SPANDAS.d) === '394479457' && !SAVANA_DAY_SPANDAS.eq(Q(SAVANA_DAY_SPANDAS.floor())),
    `the civil day on the turn clock (D1c) = N·R/S = ${SAVANA_DAY_SPANDAS} spandas: not whole, its denominator 394,479,457 prime`);
  chk('1.yuga', fstr(YUGA_SOLAR_YEARS) === '2^8·3^3·5^4', `4320000 = ${fstr(YUGA_SOLAR_YEARS)}`);
  chk('1.lattice', N_DAY % CIRCLE_ARCMIN === 0n && N_DAY % 108n === 0n && N_DAY % 27n === 0n && N_DAY % 28n !== 0n,
    `day/21600 = ${N_DAY / CIRCLE_ARCMIN}; 108, 27 divide the day, 28 does not (28 = 2²·7)`);
  const R_ = rungOf, bh = R_('Trasareṇu').spandasQ;
  chk('1.ladder', LADDER.length === 16 && LADDER.every((r) => r.spandasQ.mul(Q(r.perDay)).eq(Q(N_DAY))) && bh.eq(R_('Aṇu').spandasQ.mul(Q(3n))) && R_('Aṇu').spandasQ.eq(R_('Paramāṇu').spandasQ.mul(Q(2n)))
      && LADDER.every((r) => r.spandas !== null) && R_('Paramāṇu').spandas === 200n && R_('Truṭi').spandas === 3600n && R_('Ghaṭikā').spandas === 10935000000n
      && R_('Paramāṇu').perDay === 3280500000n && R_('Aṇu').perDay === 1640250000n,
    '16 rungs (Bhāgavata 3.11.5: 2 paramāṇu = aṇu, 3 aṇu = trasareṇu), every one whole, spandas × units a day = N on every one: ' + LADDER.map((r) => `${r.name} ${r.spandasQ} × ${r.perDay}`).join('; '));
  chk('1.ladder-factors', fstr(R_('Horā').spandas) === '2^5·3^7·5^8' && fstr(R_('Prahāra').spandas) === '2^5·3^8·5^8' && fstr(N_DAY / 1296000n) === '2·3^4·5^5',
    `horā ${R_('Horā').spandas} = ${fstr(R_('Horā').spandas)}; prahāra ${R_('Prahāra').spandas} = ${fstr(R_('Prahāra').spandas)}; arcsecond ${N_DAY / 1296000n} = ${fstr(N_DAY / 1296000n)}`);
  chk('1.powers', R_('Laghu').spandas === 30n ** 6n && R_('Muhūrta').spandas === 30n ** 7n && R_('Nākṣatra ahorātra').spandas === 30n ** 8n, '[D1 guard] laghu = 30⁶, muhūrta = 30⁷, the turn = 30⁸');
  chk('1.space-time', N_DAY / CIRCLE_ARCMIN === PALA / 6n && N_DAY / 30n === R_('Muhūrta').spandas && N_DAY / 60n === R_('Ghaṭikā').spandas && N_DAY / 12n === 5n * R_('Ghaṭikā').spandas
    && N_DAY / 360n === 10n * PALA && Q(N_DAY / 27n, PALA).eq(Q(400n, 3n)) && Q(N_DAY / 108n, PALA).eq(Q(100n, 3n)),
    `circle = turn: 1′ = 1 prāṇa = ${N_DAY / CIRCLE_ARCMIN}; a tithi (1/30 turn) = a muhūrta = 30⁷; a karaṇa (1/60) = a ghaṭikā; a rāśi = 5 ghaṭikā; 1° = 10 pala; a nakṣatra = 133⅓ pala; a navāṁśa = 33⅓ pala`);
  chk('1.tatpara', N_DAY % 77760000n !== 0n && Q(N_DAY, 77760000n).eq(Q(16875n, 2n)), `1/60″ = N/77,760,000 = ${Q(N_DAY, 77760000n).toNumber()} spandas: not whole (77,760,000 = ${fstr(77760000n)}; N carries 2⁸) — an exact rational (O7)`);
  const rates = NAVA.slice(0, 9).map((b) => [b.name, absB(b.rate)]);
  chk('1.smooth', true, 'the wheel counts in 2·3·5 only: ' + rates.map(([n, r]) => `${n} ${smooth235(r) ? 'yes' : 'no (' + fstr(r) + ')'}`).join('; '));

  // 2 Motion
  const allReturn = NAVA.every((b) => theta(b.key, Q(1n)).eq(b.phase || Q(0n)));
  chk('2.yuga-return', allReturn, 'θ_k(1 yuga) = θ_k(0) for all nine');
  const cl = closure(NAVA.slice(0, 9).map((b) => b.key));
  chk('2.first-return', cl.gcd === 2n && NAVA.every((b) => theta(b.key, Q(1n, 2n)).eq(b.phase || Q(0n))) && !NAVA.every((b) => theta(b.key, Q(1n, 4n)).eq(b.phase || Q(0n))),
    `gcd of the nine rates = ${cl.gcd} (every bhagaṇa even) → all nine, Ketu's half turn included, return together every ${cl.firstReturnYugas.n}/${cl.firstReturnYugas.d} yuga = ${Q(YUGA_SOLAR_YEARS, cl.gcd).toNumber()} yr, not sooner`);
  const clm = closure(['moon', 'sun', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu']);
  chk('2.first-return-8', true, `without Earth's turning: gcd = ${clm.gcd} → first common return 1/${clm.gcd} yuga = ${Q(YUGA_SOLAR_YEARS, clm.gcd).toNumber()} yr`);
  const kc = kalpaClosure();
  chk('2.kalpa', true, `with apsides and nodes: gcd per kalpa = ${kc.gcd} → first common return 1/${kc.gcd} kalpa`);
  const thd = thetaDays('sun', Q(C));
  chk('2.days', thd.eq(0), 'θ_Sūrya(C civil days) = 0 exactly');

  // 3 Locks — the calendar is the lock system
  chk('3.civil-day', NAMED_LOCKS.civilDay.rate === YUGA_CIVIL_DAYS, `star turns − Sun = ${NAMED_LOCKS.civilDay.rate} = civil days`);
  chk('3.month', NAMED_LOCKS.lunarMonth.rate === YUGA_LUNAR_MONTHS, `Moon − Sun = ${NAMED_LOCKS.lunarMonth.rate} = lunar months`);
  chk('3.kshaya', NAMED_LOCKS.kshaya.rate === YUGA_KSHAYA_TITHI, `30(Moon − Sun) − (Earth − Sun) = ${NAMED_LOCKS.kshaya.rate} = kṣaya tithis`);
  chk('3.adhika', NAMED_LOCKS.adhika.rate === YUGA_ADHIKA_MASA, `Moon − 13·Sun = ${NAMED_LOCKS.adhika.rate} = adhika months`);
  chk('3.shukra', NAMED_LOCKS.shukra8_13.rate === 19008n, `8·Śukra − 13·Sun = ${NAMED_LOCKS.shukra8_13.rate} → ${NAMED_LOCKS.shukra8_13.periodYears.toFixed(3)} yr; corners 13−8 = 5, 13+8 = 21`);
  const gs = NAMED_LOCKS.guruShani5_2;
  chk('3.guru-shani', gs.corners.diff === -3n && gs.corners.sum === 7n, `2·Guru − 5·Śani = ${gs.rate} → ${gs.periodYears.toFixed(3)} yr; corners −3, 7`);
  const sm = NAMED_LOCKS.suryaMangalaGuru, fo = NAMED_LOCKS.fourth;
  chk('3.triple', sm.coefficientSum === 0n, `Sūrya − 2·Maṅgala + Guru = ${sm.rate} → ${sm.periodYears.toFixed(3)} yr; coefficient sum 0`);
  chk('3.fourth', fo.coefficientSum === -1n, `4·Sūrya − 8·Maṅgala + 3·Guru = ${fo.rate} → ${fo.periodYears.toFixed(3)} yr; coefficient sum −1`);
  // basis: the 8 locks and the Sun reach every integer combination of the nine rates (unimodular)
  const basisOK = RATE_LOCKS.every((l) => l.rate === rateOf(l.j) - rateOf(l.k));
  chk('3.basis', basisOK && RATE_LOCKS.length === 8 && PHASE_LOCK.rate === 0n && PHASE_LOCK.phase.eq(Q(1n, 2n)),
    '8 rate locks (frame + 7 relative to the Sun) + 1 phase lock (Ketu − Rāhu: rate 0, phase ½); with θ_Sūrya they are a unimodular basis (det 1) of all Σ c_k θ_k');
  const ex = lock(1, 'moon', 1, 'sun', 'collapsing');
  chk('3.collapsing', ex.rate === M + S, `collapsing Moon + Sun = ${ex.rate} (the yoga wheel), corners 0 and 2`);

  // 4 Pulse
  const sp = pulse('sun', 'manda', Q(5400n)), s0 = pulse('sun', 'manda', Q(0n));
  chk('4.breath', sp.p.eq(G.EPICYCLES.sun.mandaOdd) && s0.p.eq(G.EPICYCLES.sun.mandaEven), `Sūrya manda p(0) = 14°, p(90°) = 13⅔° (SS 2.34): ${s0.p.toFixed(4)}, ${sp.p.toFixed(4)}`);
  const kk = pulse('mars', 'sighra', Q(2700n));
  const gap = kk.karna2.sub(kk.interference), res = pythagoreanResidual(Q(2700n));
  chk('4.karna', gap.eq(res.mul(kk.r).mul(kk.r).div(Q(R * R))), `(R + koṭi)² + doḥ² = R² + r² + 2Rr·cos κ + (r/R)²·(sin² + cos² − R²): exact at Maṅgala śīghra κ = 45°`);
  let worst = Q(0n), at = 0n;
  for (let a = 0n; a <= 5400n; a += 225n) { const e = pythagoreanResidual(Q(a)).abs(); if (e.gt(worst)) { worst = e; at = a; } }
  chk('4.table', true, `the 24 R-sines: max |sin² + cos² − R²| on the nodes = ${worst.toFixed(0)} (arcmin², at ${at}′) of R² = ${R * R}`);

  // 5 Abhijit chain
  const ab = ABHIJIT;
  chk('5.telescope', ab.chain.product.eq(ab.chain.telescoped), `(C/M)(M/S) = C/S = ${ab.chain.telescoped.toFixed(6)} days a year`);
  chk('5.27', ab.chain.steps[0].N === 27n, `C/M = 27 + ${ab.fMonth.toFixed(6)} → 27 + 1 = 28`);
  chk('5.13', ab.chain.steps[1].N === 13n && ab.fYear.eq(Q(YUGA_ADHIKA_MASA, S)), `M/S = 13 + ${ab.fYear.toFixed(6)}, and f′·S = ${ab.fYear.mul(Q(S)).toFixed(0)} = the adhika months (12 + 1)`);
  chk('5.slip', true, `the Moon's slip per sidereal month = ${ab.slipArcmin.toFixed(4)}′ ; Abhijit 4°13′20″ = ${ab.abhijitSpanArcmin.toFixed(4)}′ ; difference ${ab.slipArcmin.sub(ab.abhijitSpanArcmin).mul(Q(60n)).toFixed(2)}″`);
  chk('5.rahu-ketu', ab.rahuKetu.ratio.eq(1) && ab.rahuKetu.leftover.eq(0), 'Ketu/Rāhu = 1, leftover 0');
  const full = chain(NAVA.slice(0, 9).map((b) => b.rate));
  chk('5.full-chain', full.product.eq(full.telescoped), 'the nine-step chain 0 → 8 telescopes exactly: ' + full.steps.map((s) => `${s.N}+${s.f.toFixed(4)}`).join(' · '));

  // 6 ℤ/9
  chk('6.sum', Z9.mod(1 + 2) === 3 && Z9.mod(3 + 6) === 0 && Z9.mod(2 + 8) === 1, '1+2 = 3, 3+6 ≡ 0, 2+8 ≡ 1');
  chk('6.centre', Z9.midpoint(5, 7) === 6 && (7 - 5) / 2 === 1, '6 = (5+7)/2 (= 5·(5+7) mod 9), half-width 1');
  const o = Z9.orbit(1, 2);
  chk('6.hexagon', o.join() === '1,2,4,8,7,5' && o.every((x, i) => (x % 3) !== (o[(i + 1) % 6] % 3)), `×2: ${o.join(' → ')} → 1, alternating {1,4,7} ↔ {2,5,8}`);
  chk('6.axis-pair', Z9.double(3) === 6 && Z9.double(6) === 3 && Z9.double(0) === 0, '3 ↔ 6, 0 fixed');
  chk('6.meet', powMod(2n, 3n, 9n) === 8n && powMod(5n, 3n, 9n) === 8n && 8 === Z9.mod(-1), '2³ ≡ 5³ ≡ 8 ≡ −1 (mod 9): out (×2) and in (×5) meet at 8');
  chk('6.cubes', powMod(4n, 3n, 9n) === 1n && powMod(7n, 3n, 9n) === 1n, '4³ ≡ 7³ ≡ 1 (mod 9)');
  let lte = true;
  for (let n = 0n; n <= 12n; n++) { const k = n + 1n, e = 3n ** n; if (powMod(2n, e, 3n ** k) !== 3n ** k - 1n || powMod(2n, e, 3n ** (k + 1n)) === 3n ** (k + 1n) - 1n) lte = false; }
  chk('6.tower', lte, '2^(3ⁿ) ≡ −1 (mod 3ⁿ⁺¹) and ≢ −1 (mod 3ⁿ⁺²), n = 0…12');
  const c27 = doublingOrbits(27);
  chk('6.cascade', c27.join('+') === '18+6+2+1', `×2 on ℤ/27: orbits ${c27.join(' + ')} = 27`);

  // 7 Rings
  const pairs = [[3, 4], [9, 27], [27, 28], [12, 27], [12, 9], [27, 108], [12, 13]];
  chk('7.gcd-lcm', pairs.every(([a, b]) => { const r = ringMeet(a, b); return r.gcd * r.lcm === r.product && r.common[0].eq(0); }),
    pairs.map(([a, b]) => { const r = ringMeet(a, b); return `${a}∩${b}: ${r.gcd} pt, lcm ${r.lcm}`; }).join('; '));
  chk('7.trikona-kendra', ringMeet(3, 4).gcd === 1n, 'trikoṇa (3) ∩ kendra (4) = {0}');
  chk('7.108', 12 * 9 === 108 && 27 * 4 === 108, '108 = 12·9 = 27·4; D3 = 36, D7 = 84, D9 = 108, D27 = 324 (= 12·k)');
  const vq = VARGOTTAMA_108.map((i) => [Math.floor(i / 27), i % 27]);
  chk('7.vargottama', VARGOTTAMA_108.length === 12 && vq.every(([, r]) => [0, 13, 26].includes(r)),
    `12 vargottama navāṁśas at ${VARGOTTAMA_108.join(', ')} = 27q + {0, 13, 26}: offsets from the 8 directions 13.5·m are 0, −½, −1 navāṁśa`);
  chk('7.gandanta', GANDANTA.map((x) => x.toNumber()).join() === '0,9,18', `rāśi ∩ nakṣatra boundaries at nakṣatra ${GANDANTA.map((x) => x.toNumber()).join(', ')}`);

  // 8 Axis
  const allFix = [2, 4, 5, 7, 8].every((m) => Z9.mod(0 * m) === 0) && [3, 4, 9, 12, 27, 28, 108].every((n) => ringMeet(n, 1).common[0].eq(0));
  chk('8.axis', allFix && theta('earth', Q(1n)).eq(0), '0 is fixed by every ×m on ℤ/9 and is on every ring; Earth is the origin of every θ');

  return { pass: out.filter((c) => c.ok).length, total: out.length, checks: out };
}

module.exports = {
  FRAME, NAVA, theta, thetaDays, lock, lockN, RATE_LOCKS, PHASE_LOCK, NAMED_LOCKS, closure, kalpaClosure,
  pulse, pythagoreanResidual, chain, ABHIJIT, Z9, doublingOrbits, ringMeet, VARGOTTAMA_108, GANDANTA, sthiti,
  factor, verify,
  // the bandha tier
  sinS, cosS, argS, snap, jyaK, patra, tauOf, anglesAt, vectorB, apparentB, bandhaGraha, bandhaGrahas, bandhaPanchanga, limbEnd, sunrise,
  kaliDayFromCivilTime, civilTimeFromKaliDay, UJJAYINI,
  // the lokas
  LOKA_WHEELS, LOKA_UNITS, lokaOf, lokas, returnsPer,
  // the seed
  bijaSeed,
  // the day lattice N and the places through the lokas
  N_DAY, LADDER, lokaTurn, sin30, cos30, arg30, lokaGraha, lokaGrahas, lokaPanchanga, sunrise30, ayanamsha30,
};
