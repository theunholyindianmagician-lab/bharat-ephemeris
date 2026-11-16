'use strict';
/**
 * yantra/anka-sarani.js — अङ्क-सारणी: verified गणित on the text's integer counts (Phase B, STEP 4a).
 * प्रमाण: गणित (exact BigInt arithmetic, continued fractions, ring residues, Pisano periods, power sums) ·
 * पाठ (counts read from sphuta.js, ss-graha.js, purnanka-graha-engine.js, purnanka-bandha-tantra.js, ss-kalpa.js) ·
 * स्वामी-परम्परा (Pardeep Sehrawat): A1 (numbering 0..9), A3 (walks), A8 (shesha scale), A10 (power chain) ·
 * दर्शन: noted explicitly where a reading is interpretive and not a mathematical identity ·
 * D11: computation and mathematical structure only, never prediction; served apart on the 'anka' channel and never feeds a shastra number.
 *
 * No bhagana or day count is typed in this file: every count is imported from the canonical engine modules.
 * Every section carries {value, sutra, pramana, source} with ASCII digits.
 */
const S = require('./patha/sphuta.js');
const SG = require('./patha/ss-graha.js');
const SK = require('./patha/sukshma-kala.js');
const SSK = require('./patha/ss-kalpa.js');
const KV = require('./patha/kala-vibhaga.js');
const PG = require('./purnanka-graha-engine.js');
const BT = require('./purnanka-bandha-tantra.js');
const { DISCLAIMER } = require('./omni-cosmic-orchestrator');

const SVAMI = 'स्वामी-परम्परा (Pardeep Sehrawat)';
const V = (value, sutra, pramana, source, extra) => Object.freeze({ value, sutra, pramana, source, ...(extra || {}) });

const gcdB = (a, b) => {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b !== 0n) { const t = a % b; a = b; b = t; }
  return a;
};
const modB = (a, m) => ((a % m) + m) % m;
const mod9NonZero = (a) => { const r = Number(modB(BigInt(a), 9n)); return r === 0 ? 9 : r; };

// ── Read all counts from canonical modules (zero typed bhaganas) ────────────────────────────────────────────────────────
const COUNTS = Object.freeze({
  earthCivilDays: S.YUGA_DAYS,
  earthStarTurns: S.RISINGS,
  candra: S.REV.moon,
  surya: S.REV.sun,
  mangala: SG.PLANETS.mars.rev,
  budha: SG.PLANETS.mercury.rev,
  guru: SG.PLANETS.jupiter.rev,
  shukra: SG.PLANETS.venus.rev,
  shani: SG.PLANETS.saturn.rev,
  candrocca: S.REV.moonApogee,
  rahuUnsigned: S.REV.node,
  rahuSigned: -S.REV.node,
  lunations: S.REV.moon - S.REV.sun,
});

// ── A1: Owner's numbering 0..9 (never mixed with Vimshottari LORDS) ────────────────────────────────────────────────────
const GRAHA_NAMES_1_TO_9 = Object.freeze({
  1: { key: 'moon', name: 'Candra', sa: 'चन्द्र' },
  2: { key: 'sun', name: 'Surya', sa: 'सूर्य' },
  3: { key: 'mars', name: 'Mangala', sa: 'मङ्गल' },
  4: { key: 'mercury', name: 'Budha', sa: 'बुध' },
  5: { key: 'jupiter', name: 'Guru', sa: 'गुरु' },
  6: { key: 'venus', name: 'Shukra', sa: 'शुक्र' },
  7: { key: 'saturn', name: 'Shani', sa: 'शनि', role: 'boundary' },
  8: { key: 'rahu', name: 'Rahu', sa: 'राहु' },
  9: { key: 'ketu', name: 'Ketu', sa: 'केतु' },
});

function buildNumbering() {
  const rows = BT.NAVA.map((b) => Object.freeze({
    n: b.n,
    key: b.key,
    name: b.name,
    rate: b.rate,
    role: b.n === 0 ? 'point-and-axis' : b.n === 7 ? 'boundary' : b.n === 9 ? 'zero-congruent' : 'graha',
  }));
  return V(
    Object.freeze({
      rows: Object.freeze(rows),
      vimshottariSeparateNote: `Never mixed with sukshma-kala.LORDS (${SK.LORDS.join(', ')}), which is the Vimshottari nakshatra-lord index.`,
    }),
    '0 = Prthvi (point/axis), 1 = Candra, 2 = Surya, 3 = Mangala, 4 = Budha, 5 = Guru, 6 = Shukra, 7 = Shani (boundary), 8 = Rahu, 9 = Ketu === 0 (mod 9)',
    SVAMI,
    'A1: owner 2026-11-09T16:53Z, 19:42Z, 20:29Z; yantra/purnanka-bandha-tantra.js NAVA'
  );
}

// ── A2: Z/9 unit group, 3-6-9 ideal, inverse x5, opposite pairs x8 ─────────────────────────────────────────────────────
function buildZ9() {
  const unitOrbit2 = Object.freeze(BT.Z9.orbit(1, 2)); // [1, 2, 4, 8, 7, 5]
  const unitOrbit5 = Object.freeze(BT.Z9.orbit(1, 5)); // [1, 5, 7, 8, 4, 2]
  const ideal369 = Object.freeze({
    elements: Object.freeze([3, 6, 9]),
    plus3Walk: Object.freeze([3, 6, 9]),
    underTimes2: Object.freeze({ 3: mod9NonZero(6), 6: mod9NonZero(12), 9: mod9NonZero(18) }),
    note: 'x2 swaps 3 and 6 and fixes 9 (not a 3-cycle)',
  });
  const oppositePairs = Object.freeze([
    Object.freeze({ pair: Object.freeze([1, 8]), names: Object.freeze(['Candra', 'Rahu']), sumMod9: 9 }),
    Object.freeze({ pair: Object.freeze([2, 7]), names: Object.freeze(['Surya', 'Shani']), sumMod9: 9 }),
    Object.freeze({ pair: Object.freeze([3, 6]), names: Object.freeze(['Mangala', 'Shukra']), sumMod9: 9 }),
    Object.freeze({ pair: Object.freeze([4, 5]), names: Object.freeze(['Budha', 'Guru']), sumMod9: 9 }),
    Object.freeze({ pair: Object.freeze([9, 9]), names: Object.freeze(['Ketu', 'Ketu']), sumMod9: 9, fixed: true }),
  ]);
  return V(
    Object.freeze({ unitOrbit2, unitOrbit5, ideal369, oppositePairs }),
    '(Z/9)^x = <2> = [1, 2, 4, 8, 7, 5]; ideal 3Z/9 = {3, 6, 9} (x2 swaps 3 <-> 6, fixes 9); x5 = x2^-1; x8 = -1 gives (g, 9 - g)',
    `गणित (ring structure) + ${SVAMI} (graha assignment)`,
    'A2: owner 2026-11-09T16:53Z, 17:35Z; yantra/purnanka-bandha-tantra.js Z9'
  );
}

// ── A3 & A4: Walks g..9g and the (10m + 1)k === (m + 1)k (mod 9) series ────────────────────────────────────────────────
function buildWalksAndSeries() {
  const walks = [];
  for (let g = 1; g <= 9; g++) {
    const steps = [];
    for (let k = 1; k <= 9; k++) steps.push(mod9NonZero(g * k));
    walks.push(Object.freeze({
      g,
      graha: GRAHA_NAMES_1_TO_9[g].name,
      sa: GRAHA_NAMES_1_TO_9[g].sa,
      walk: Object.freeze(steps),
    }));
  }
  const series10mPlus1 = [];
  for (let m = 1; m <= 9; m++) {
    const n = 10 * m + 1;
    const residue = mod9NonZero(m + 1);
    let holdsAll = true;
    const sample = [];
    for (let k = 1; k <= 9; k++) {
      const lhs = mod9NonZero(n * k), rhs = mod9NonZero((m + 1) * k);
      if (lhs !== rhs) holdsAll = false;
      sample.push(lhs);
    }
    series10mPlus1.push(Object.freeze({
      m,
      multiplier: n,
      residueMod9: residue,
      graha: GRAHA_NAMES_1_TO_9[residue].name,
      sa: GRAHA_NAMES_1_TO_9[residue].sa,
      walkMod9: Object.freeze(sample),
      holds: holdsAll,
    }));
  }
  return Object.freeze({
    walks: V(Object.freeze(walks), 'walk(g) = [g, 2g, ..., 9g] mod 9 (0 written as 9)', `${SVAMI} + गणित`, 'A3: owner 2026-11-09T19:42Z, 20:29Z'),
    series10mPlus1: V(Object.freeze(series10mPlus1), '(10m + 1) k === (m + 1) k (mod 9) since 10 === 1 (mod 9): 11->2 Surya, 21->3 Mangala, ..., 91->1 Candra',
      `गणित + ${SVAMI} (graha reading)`, 'A4: owner 2026-11-09T17:55Z'),
  });
}

// ── A5: Residues and nu3 of every count in Z/3^k, k = 2..9 ─────────────────────────────────────────────────────────────
function buildRings() {
  const exponents = [2, 3, 4, 5, 6, 7, 8, 9];
  const moduli = exponents.map((k) => ({ k, modulus: 3n ** BigInt(k) }));
  const countEntries = [
    ['candra', 'Candra', COUNTS.candra],
    ['surya', 'Surya', COUNTS.surya],
    ['mangala', 'Mangala', COUNTS.mangala],
    ['budha', 'Budha-shighrocca', COUNTS.budha],
    ['guru', 'Guru', COUNTS.guru],
    ['shukra', 'Shukra-shighrocca', COUNTS.shukra],
    ['shani', 'Shani', COUNTS.shani],
    ['candrocca', 'Candrocca', COUNTS.candrocca],
    ['rahuUnsigned', 'Rahu (+rev, printed)', COUNTS.rahuUnsigned],
    ['rahuSigned', 'Rahu (-rev, westward)', COUNTS.rahuSigned],
    ['earthCivilDays', 'Earth (civil days, SS 1.37)', COUNTS.earthCivilDays],
    ['earthStarTurns', 'Earth (star turns, SS 1.34)', COUNTS.earthStarTurns],
  ];
  const rows = countEntries.map(([key, label, val]) => {
    const v3 = SK.nu3(val);
    const threeFree = (val < 0n ? -val : val) / (3n ** BigInt(v3));
    const residues = {};
    for (const { k, modulus } of moduli) {
      residues[`3^${k}`] = Number(modB(val, modulus));
    }
    return Object.freeze({
      key,
      label,
      count: val,
      nu3: v3,
      unitMod3: v3 === 0,
      threeFreePart: val < 0n ? -threeFree : threeFree,
      residues: Object.freeze(residues),
    });
  });
  const tower = moduli.map(({ k, modulus }) => {
    const units = 2n * (3n ** BigInt(k - 1));
    // Exact cascade of x2 orbits on Z/3^k: [2*3^(k-1), 2*3^(k-2), ..., 2, 1] (verified directly via BT.doublingOrbits up to k=6)
    const orbits = k <= 6
      ? BT.doublingOrbits(modulus)
      : [...Array.from({ length: k }, (_, j) => Number(2n * (3n ** BigInt(k - 1 - j)))), 1];
    return Object.freeze({
      k,
      modulus: Number(modulus),
      unitsCount: Number(units),
      primitiveRoot: 2,
      doublingOrbitSizes: Object.freeze(orbits),
      circleNote: k === 5 ? '1/243 of the circle = 1/9 nakshatra (no पाठ name)' : undefined,
    });
  });
  return V(
    Object.freeze({
      exponents: Object.freeze(exponents),
      tower: Object.freeze(tower),
      counts: Object.freeze(rows),
      generatorNote: SK.GENERATOR_NOTE,
      towerNote: SK.TOWER_NOTE,
    }),
    'for m = 3^k (k = 2..9): residue = count mod m in [0, m - 1], nu_3 = max r with 3^r | count; 2 is a primitive root of every Z/3^k with |<2>| = 2 x 3^(k-1)',
    `गणित (residues, nu_3, primitive root) + ${SVAMI} (tower Z/3^k; Rahu unsigned/signed and Earth civil/star shown side by side pending Q19-Q20)`,
    'A5: sukshma-kala.js nu3, generatorOrbits; purnanka-bandha-tantra.js doublingOrbits'
  );
}

// ── A6: Exact identities & explicit non-identities ─────────────────────────────────────────────────────────────────────
function buildIdentities() {
  const Su = COUNTS.surya, Ca = COUNTS.candra, Ma = COUNTS.mangala, Bu = COUNTS.budha;
  const Gu = COUNTS.guru, Sk = COUNTS.shukra, Sa = COUNTS.shani, Ra = COUNTS.rahuUnsigned;
  const kshana = BT.LADDER.find((r) => r.name === 'Kṣaṇa').spandas;

  const mSu = PG.EPICYCLES.sun.mandaEven.floor();
  const mCa = PG.EPICYCLES.moon.mandaEven.floor();
  const mMa = PG.EPICYCLES.mars.mandaEven.floor();
  const mBu = PG.EPICYCLES.mercury.mandaEven.floor();
  const mGu = PG.EPICYCLES.jupiter.mandaEven.floor();
  const mSk = PG.EPICYCLES.venus.mandaEven.floor();
  const mSa = PG.EPICYCLES.saturn.mandaEven.floor();

  const verified = Object.freeze([
    Object.freeze({ id: 'S-108-144', sutra: 'S = 108 x 40,000 = 144 x 30,000', lhs: Su, rhs: 108n * 40000n, holds: Su === 108n * 40000n && Su === 144n * 30000n, pramana: 'पाठ + गणित' }),
    Object.freeze({ id: '3S-1296', sutra: '3 S = 1296 x 10^4', lhs: 3n * Su, rhs: 1296n * 10000n, holds: 3n * Su === 1296n * 10000n, pramana: 'गणित' }),
    Object.freeze({ id: '7S-1008', sutra: '7 S = 1008 x 30,000', lhs: 7n * Su, rhs: 1008n * 30000n, holds: 7n * Su === 1008n * 30000n, pramana: 'गणित' }),
    Object.freeze({ id: '9S4-kshana', sutra: '9 S / 4 = 972 x 10^4 (= Bhagavata kshana in spandas on N = 30^8)', lhs: (9n * Su) / 4n, rhs: kshana, holds: 9n * Su === 4n * kshana && kshana === 9720000n, pramana: 'पाठ (Bhagavata 3.11) + गणित' }),
    Object.freeze({ id: '3S-2Ma-36Ra', sutra: '3 S - 2 Ma = 36 Ra + 5768 (5768 = 8 x 7 x 103)', lhs: 3n * Su - 2n * Ma, rhs: 36n * Ra + 5768n, remainder: 3n * Su - 2n * Ma - 36n * Ra, holds: 3n * Su - 2n * Ma === 36n * Ra + 5768n, pramana: 'गणित' }),
    Object.freeze({ id: 'Ma-Gu-11', sutra: 'Ma - Gu = 12 x 11^5', lhs: Ma - Gu, rhs: 12n * (11n ** 5n), holds: Ma - Gu === 12n * (11n ** 5n), pramana: 'गणित' }),
    Object.freeze({ id: 'Ca-Su-mod33', sutra: '(Ca - Su) mod 33 = 0', lhs: (Ca - Su) % 33n, rhs: 0n, lunations: Ca - Su, holds: (Ca - Su) % 33n === 0n, pramana: 'गणित' }),
    Object.freeze({ id: 'Ma-Ra-21', sutra: 'Ma - Ra = 21 x 98,314', lhs: Ma - Ra, rhs: 21n * 98314n, holds: Ma - Ra === 21n * 98314n, pramana: 'गणित' }),
    Object.freeze({ id: 'Ca-Sk-84', sutra: 'Ca - Sk = 84 x 603,940', lhs: Ca - Sk, rhs: 84n * 603940n, holds: Ca - Sk === 84n * 603940n, pramana: 'गणित' }),
    Object.freeze({ id: 'Su-Ma-28', sutra: 'Su - Ma = 28 x 72,256', lhs: Su - Ma, rhs: 28n * 72256n, holds: Su - Ma === 28n * 72256n, pramana: 'गणित' }),
    Object.freeze({ id: 'Sa-Ra-13', sutra: 'Sa - Ra = -13 x 6,590', lhs: Sa - Ra, rhs: -13n * 6590n, holds: Sa - Ra === -13n * 6590n, pramana: 'गणित' }),
    Object.freeze({
      id: 'manda-paridhi-sums',
      sutra: 'even manda-paridhi sums (SS 2.34-35): Surya(14) + Shani(49) = 63, Budha(30) + Guru(33) = 63, Mangala(75) + Shukra(12) = 87, all 7 with Candra(32) = 245',
      lhs: mSu + mCa + mMa + mBu + mGu + mSk + mSa,
      rhs: 245n,
      pairs: Object.freeze({ suryaShani: Number(mSu + mSa), budhaGuru: Number(mBu + mGu), mangalaShukra: Number(mMa + mSk), total7: Number(mSu + mCa + mMa + mBu + mGu + mSk + mSa) }),
      holds: mSu + mSa === 63n && mBu + mGu === 63n && mMa + mSk === 87n && mSu + mCa + mMa + mBu + mGu + mSk + mSa === 245n,
      pramana: 'पाठ (SS 2.34-35) + गणित',
    }),
  ]);

  const sOver972 = KV.q({ num: Su, den: 972n }); // 40000 / 9
  const pairGcds1008 = Object.freeze({
    suryaShani: Number(gcdB(7n * Su, 1008n)),
    candraRahu: Number(gcdB(Ca + Ra, 1008n)),
    budhaGuru: Number(gcdB(Bu + Gu, 1008n)),
    mangalaShukra: Number(gcdB(Ma + Sk, 1008n)),
  });

  const nonIdentities = Object.freeze([
    Object.freeze({
      id: 'S-div-972',
      statement: 'S / 972 = 40,000 / 9 (4444 + 4/9): 972 does NOT divide Surya bhagana evenly',
      exact: sOver972,
      whole: false,
      pramana: 'गणित',
    }),
    Object.freeze({
      id: 'opposite-pairs-1008',
      statement: 'At the bhagana level only Surya-Shani (7 S = 1008 x 30,000) meets 1008; Candra-Rahu, Budha-Guru and Mangala-Shukra do not (pending Q22)',
      suryaShaniHolds: (7n * Su) % 1008n === 0n,
      otherPairsGcdWith1008: pairGcds1008,
      pramana: 'गणित',
    }),
    Object.freeze({
      id: 'circle-243',
      statement: '1/243 of the circle = 1/9 nakshatra (no पाठ name); navamsha is 1/108 of the circle = 1/9 rashi = 1/4 nakshatra',
      pramana: 'पाठ + गणित',
    }),
  ]);

  return V(
    Object.freeze({ verified, nonIdentities }),
    'exact BigInt identities verified on the imported counts; non-identities stated explicitly',
    'गणित on पाठ integers',
    'A6: B-spec.md A6; sphuta.REV, ss-graha.PLANETS, purnanka-bandha-tantra.LADDER'
  );
}

// ── A7: Exact continued fractions & convergents of any pair of counts ──────────────────────────────────────────────────
function continuedFraction(numIn, denIn, maxTerms = 64) {
  let a = BigInt(numIn), b = BigInt(denIn);
  if (b === 0n) throw new RangeError('anka-sarani: zero denominator in continuedFraction');
  if (b < 0n) { a = -a; b = -b; }
  const g0 = gcdB(a, b);
  const reduced = Object.freeze({ num: a / g0, den: b / g0 });
  a = reduced.num; b = reduced.den;
  const quotients = [], convergents = [];
  let pPrev = 1n, pCur = 0n, qPrev = 0n, qCur = 1n;
  while (b !== 0n && quotients.length < maxTerms) {
    const q = a / b, r = a % b;
    const qt = r !== 0n && a < 0n ? q - 1n : q;
    const rem = a - qt * b;
    quotients.push(Number(qt));
    const pNext = qt * pCur + pPrev;
    const qNext = qt * qCur + qPrev;
    convergents.push(Object.freeze({
      a: Number(qt),
      p: pNext,
      q: qNext,
      ratio: `${pNext}/${qNext}`,
    }));
    pPrev = pCur; pCur = pNext;
    qPrev = qCur; qCur = qNext;
    a = b; b = rem;
  }
  return Object.freeze({
    reduced,
    quotients: Object.freeze(quotients),
    convergents: Object.freeze(convergents),
  });
}

function buildStaircases(pairOpt) {
  const shukraSurya = continuedFraction(COUNTS.shukra, COUNTS.surya);
  const sauraYear = continuedFraction(COUNTS.earthCivilDays, COUNTS.surya);
  const candraSurya = continuedFraction(COUNTS.candra, COUNTS.surya);
  let custom = null;
  if (pairOpt && Array.isArray(pairOpt) && pairOpt.length === 2) {
    const resolve = (x) => (typeof x === 'string' && COUNTS[x] !== undefined ? COUNTS[x] : BigInt(x));
    custom = continuedFraction(resolve(pairOpt[0]), resolve(pairOpt[1]));
  }
  return V(
    Object.freeze({ shukraSurya, sauraYear, candraSurya, ...(custom ? { custom } : {}) }),
    'Euclidean continued fraction [a_0; a_1, ...] and exact convergents p_k / q_k on BigInt counts',
    `गणित (kuttaka / Euclidean chain) + ${SVAMI} (staircase reading)`,
    'A7: B-spec.md A7 (Sk/Su -> [1, 1, 1, 1, 2, 28, 29, 3], convergent 369/227)'
  );
}

// ── A8: Shesha scale (K9 digits + terminating decimal digit-sum theorem) ───────────────────────────────────────────────
function decimalExpansion(kIn, nIn) {
  let k = Number(kIn), n = Number(nIn);
  const g = Number(gcdB(BigInt(k), BigInt(n)));
  k /= g; n /= g;
  let pre = '', r = k % n, i = 0;
  const seen = new Map();
  while (r !== 0 && !seen.has(r)) {
    seen.set(r, i++);
    r *= 10;
    pre += String(Math.floor(r / n));
    r %= n;
  }
  if (r === 0) return { pre, per: '', terminating: true };
  const at = seen.get(r);
  return { pre: pre.slice(0, at), per: pre.slice(at), terminating: false };
}

function invMod9(n) {
  const r = ((n % 9) + 9) % 9;
  for (let m = 1; m < 9; m++) if ((r * m) % 9 === 1) return m;
  return null;
}

function buildSheshaScale() {
  const farey9 = [];
  let theoremChecked = 0, theoremHolds = true;
  for (let n = 2; n <= 9; n++) {
    for (let k = 1; k < n; k++) {
      if (gcdB(BigInt(k), BigInt(n)) !== 1n) continue;
      const q = KV.q({ num: BigInt(k), den: BigInt(n) });
      const nava = KV.nava(q);
      const dec = decimalExpansion(k, n);
      const inv = invMod9(n);
      const invRead = inv === null ? null : mod9NonZero(k * inv);
      let digitSumMod9 = null;
      if (dec.terminating) {
        const dsum = [...dec.pre].reduce((s, c) => s + Number(c), 0);
        digitSumMod9 = mod9NonZero(dsum);
        theoremChecked += 1;
        if (digitSumMod9 !== invRead) theoremHolds = false;
      }
      let rung = 0;
      while ((3n ** BigInt(rung)) * BigInt(k) < BigInt(n)) rung += 1;
      farey9.push(Object.freeze({
        k,
        n,
        fraction: `${k}/${n}`,
        terminating: dec.terminating,
        digitsNoPoint: dec.terminating ? dec.pre : `${dec.pre}(${dec.per})`,
        digitSumMod9,
        kTimesInvMod9: invRead,
        theoremHolds: dec.terminating ? digitSumMod9 === invRead : null,
        navaDigits: nava,
        rung3k: rung,
        rungModulus: Number(3n ** BigInt(rung)),
      }));
    }
  }
  farey9.sort((a, b) => a.k * b.n - b.k * a.n);

  const factorialChain = [];
  let fac = 1n;
  for (let n = 2; n <= 9; n++) {
    fac *= BigInt(n);
    const q = KV.q({ num: 1n, den: fac });
    let rung = 0;
    while ((3n ** BigInt(rung)) < fac) rung += 1;
    factorialChain.push(Object.freeze({
      n,
      factorial: Number(fac),
      fraction: `1/${fac}`,
      navaDigits: KV.nava(q),
      rung3k: rung,
      rungModulus: Number(3n ** BigInt(rung)),
    }));
  }

  return V(
    Object.freeze({
      cells9Factorial: 362880,
      fareyCount: farey9.length,
      terminatingChecked: theoremChecked,
      terminatingTheoremHolds: theoremHolds,
      farey9: Object.freeze(farey9),
      factorialChain: Object.freeze(factorialChain),
    }),
    'shesha digits by K9 (kala-vibhaga.nava, 9! = 362,880 cells); theorem: for terminating k/n (n = 2^a 5^b), sum of digits without point === k x n^-1 (mod 9)',
    `गणित (Farey-9 = 27 fractions, digit-sum theorem) + ${SVAMI} (the shesha scale, 2026-11-10)`,
    'A8: kala-vibhaga.js nava; gen-shesha-scale.js:39'
  );
}

// ── A9: Pisano period of 3^k = 8 x 3^(k - 1), computed ─────────────────────────────────────────────────────────────────
function pisanoPeriod(modulus) {
  const m = Number(modulus);
  let a = 0, b = 1;
  const limit = m * m + 2;
  for (let step = 1; step <= limit; step++) {
    const next = (a + b) % m;
    a = b;
    b = next;
    if (a === 0 && b === 1) return step;
  }
  throw new Error(`anka-sarani: Pisano period did not close for modulus ${m}`);
}

function buildPisano3() {
  const rows = [];
  let allHold = true;
  for (let k = 1; k <= 6; k++) {
    const mod = 3 ** k;
    const computed = pisanoPeriod(mod);
    const formula = 8 * (3 ** (k - 1));
    if (computed !== formula) allHold = false;
    rows.push(Object.freeze({ k, modulus: mod, period: computed, formula, holds: computed === formula }));
  }
  return V(
    Object.freeze({ periods: Object.freeze(rows.map((r) => r.period)), rows: Object.freeze(rows), holds: allHold }),
    'pi(3^k) = 8 x 3^(k - 1) for k = 1..6: [8, 24, 72, 216, 648, 1944]',
    'गणित',
    'A9: Virahanka / matra-meru sequence mod 3^k'
  );
}

// ── A10: Power chain e(n) = 2 + floor((n - 1) / 10), and 108 / 243 lineages ────────────────────────────────────────────
function buildPowerChainAndLineages(maxN = 108) {
  const limit = Math.max(1, Math.min(243, Math.trunc(maxN)));
  const rows = [];
  let sum = 0n;
  for (let n = 1; n <= limit; n++) {
    const e = 2 + Math.floor((n - 1) / 10);
    const term = BigInt(n) ** BigInt(e);
    sum += term;
    rows.push(Object.freeze({ n, exponent: e, value: term }));
  }

  let sum108 = 0n;
  const lineage108Rows = [];
  for (let k = 1n; k <= 108n; k++) {
    const m = 108n * k;
    sum108 += m;
    lineage108Rows.push(m);
  }

  let sum243 = 0n;
  const lineage243Rows = [];
  for (let k = 1n; k <= 243n; k++) {
    const m = 243n * k;
    sum243 += m;
    lineage243Rows.push(m);
  }

  return Object.freeze({
    powerChain: V(
      Object.freeze({ maxN: limit, sum, rows: Object.freeze(rows) }),
      'e(n) = 2 + floor((n - 1) / 10); term(n) = n^e(n); sum_{n=1..108} n^e(n) = 14,063,782,926,885,608,685,941,408',
      `${SVAMI} (the exponent rule, 2026-11-10T03:35Z) + गणित (exact BigInt sum)`,
      'A10: owner 2026-11-10T03:35Z; B-spec.md A10'
    ),
    lineage108: V(
      Object.freeze({ base: 108, count: 108, sum: sum108, factorization: '2^3 x 3^6 x 109', values: Object.freeze(lineage108Rows) }),
      'sum_{k=1..108} (108 k) = 108 x 108 x 109 / 2 = 635,688',
      'गणित (exact sum); interpretive readings are दर्शन',
      'A10: B-spec.md A10 (lineage108 = 635,688)'
    ),
    lineage243: V(
      Object.freeze({ base: 243, count: 243, sum: sum243, factorization: '2 x 3^10 x 61', values: Object.freeze(lineage243Rows) }),
      'sum_{k=1..243} (243 k) = 243 x 243 x 244 / 2 = 7,203,978',
      'गणित (exact sum); interpretive readings are दर्शन',
      'A10: B-spec.md A10 (lineage243 = 7,203,978)'
    ),
  });
}

let _defaultCache = null;

/** Complete verified evolution / number-lattice report on the 'anka' channel. */
function anka(opts) {
  const o = opts || {};
  const isDefault = o.pair === undefined && (o.maxPowerChain === undefined || o.maxPowerChain === 108);
  if (isDefault && _defaultCache) return _defaultCache;

  const { walks, series10mPlus1 } = buildWalksAndSeries();
  const { powerChain, lineage108, lineage243 } = buildPowerChainAndLineages(o.maxPowerChain ?? 108);

  const res = Object.freeze({
    isolationNote: 'Served apart on the anka channel: pure BigInt arithmetic on the text counts; never feeds a shastra place, dasha or transit rule.',
    numbering: buildNumbering(),
    z9: buildZ9(),
    walks,
    series10mPlus1,
    rings: buildRings(),
    identities: buildIdentities(),
    staircases: buildStaircases(o.pair),
    sheshaScale: buildSheshaScale(),
    pisano3: buildPisano3(),
    powerChain,
    lineage108,
    lineage243,
    kalpaReference: V(
      Object.freeze({
        yearsMahayuga: SSK.K.YEARS_MAHAYUGA,
        yearsKalpa: SSK.K.YEARS_KALPA,
        civilDaysMahayuga: COUNTS.earthCivilDays,
      }),
      'cosmic time hierarchy read from ss-kalpa.js (SS 1.11-24), never a mixed-unit table',
      'पाठ (SS 1.11-24) + गणित',
      'patha/ss-kalpa.js'
    ),
    disclaimer: DISCLAIMER,
  });

  if (isDefault) _defaultCache = res;
  return res;
}

Object.defineProperties(anka, {
  continuedFraction: { value: continuedFraction },
  pisanoPeriod: { value: pisanoPeriod },
  COUNTS: { value: COUNTS },
});

module.exports = Object.freeze({
  anka,
  continuedFraction,
  pisanoPeriod,
  COUNTS,
});
