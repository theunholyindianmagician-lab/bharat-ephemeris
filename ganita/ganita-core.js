'use strict';
/**
 * ganita/ganita-core.js — Classical Indian combinatorics, exact BigInt number theory,
 * infinite series, Sulbasutra rational approximations, and p-adic valuation helpers.
 *
 * Pramana: गणित (exact BigInt / rational / series arithmetic) + पाठ (Aryabhata, Brahmagupta,
 * Bhaskara II cakravala, Madhava, Pingala, Baudhayana Sulbasutra).
 * Excludes any speculative corrections or float approximations of Pell's equation.
 */

const Lattice = require('../yantra/spanda-lattice.js');

const PRAMANA = 'गणित + पाठ (classical Indian algebra, combinatorics, series, geometry; BigInt-exact where discrete)';

const ARYABHATA_JYA_24 = Object.freeze([
  225, 449, 671, 890, 1105, 1315, 1520, 1719,
  1910, 2093, 2267, 2431, 2585, 2728, 2859, 2978,
  3084, 3177, 3256, 3321, 3372, 3409, 3431, 3438,
]);

// ── 1. Aryabhata: 24-sine table, kuttaka linear Diophantine solver, pi ────────────────────
function aryabhataSineTable() {
  const R = 3438;
  const stepDeg = 3.75;
  const table = [];
  for (let i = 1; i <= 24; i++) {
    const jya = ARYABHATA_JYA_24[i - 1];
    table.push({
      index: i,
      angleDeg: (i * stepDeg).toFixed(2),
      angleArcmin: i * 225,
      jyaArcmin: jya,
      sinValue: (jya / R).toFixed(6),
    });
  }
  return table;
}

function aryabhataKuttaka(a, b, c) {
  function extGcd(n1, n2) {
    if (n2 === 0) return { g: n1, x: 1, y: 0 };
    const res = extGcd(n2, n1 % n2);
    return { g: res.g, x: res.y, y: res.x - Math.floor(n1 / n2) * res.y };
  }
  const { g, x: x0 } = extGcd(Math.abs(a), Math.abs(b));
  if (c % g !== 0) return { solvable: false, x: null, y: null };
  const scale = c / g;
  const bDiv = Math.abs(b) / g;
  let x = ((x0 * scale) % bDiv + bDiv) % bDiv;
  if (x === 0) x = bDiv;
  const y = (a * x - c) / b;
  return { solvable: true, x, y, gcd: g };
}

function aryabhataPi() {
  return {
    fraction: '62832 / 20000',
    value: 62832 / 20000,
    simplifiedFraction: '3927 / 1250',
    trijyaR: 3438,
    bhacakraArcmin: 21600,
    ahoratraPrana: 21600,
    modernPi: Math.PI,
    accuracyArcsec: Math.abs(62832 / 20000 - Math.PI) * (180 / Math.PI) * 3600,
  };
}

function aryabhataJya(angleArcmin) {
  let m = ((angleArcmin % 21600) + 21600) % 21600;
  let sign = 1;
  if (m > 10800) {
    m -= 10800;
    sign = -1;
  }
  if (m > 5400) m = 10800 - m;
  if (m === 0) return 0;
  if (m >= 5400) return sign * 3438;
  const idx = Math.floor(m / 225);
  const rem = m % 225;
  const j1 = idx === 0 ? 0 : ARYABHATA_JYA_24[idx - 1];
  const j2 = ARYABHATA_JYA_24[idx];
  return sign * Math.round(j1 + (j2 - j1) * (rem / 225));
}

function aryabhataKotiJya(angleArcmin) {
  return aryabhataJya(5400 - angleArcmin);
}

function aryabhataMandaCorrection(kendraDeg, mandaParidhiDeg) {
  const bhujaJya = aryabhataJya(Math.round(kendraDeg * 60));
  return ((mandaParidhiDeg * bhujaJya) / 360) / 60;
}

function aryabhataSighraCorrection(kendraDeg, sighraParidhiDeg) {
  const kendraArcmin = Math.round(kendraDeg * 60);
  const bhujaJya = aryabhataJya(kendraArcmin);
  const kotiJya = aryabhataKotiJya(kendraArcmin);
  const doPhala = (sighraParidhiDeg * bhujaJya) / 360;
  const kotiPhala = (sighraParidhiDeg * kotiJya) / 360;
  const sphutaKoti = 3438 + kotiPhala;
  const karna = Math.sqrt(sphutaKoti * sphutaKoti + doPhala * doPhala);
  return ((doPhala * 3438) / karna) / 60;
}

// ── 2. Brahmagupta: bhavana composition & cyclic quadrilateral area ────────────────────────
function brahmaguptaBhavana(sol1, sol2, N) {
  return {
    x: sol1.x * sol2.x + N * sol1.y * sol2.y,
    y: sol1.x * sol2.y + sol2.x * sol1.y,
    k: sol1.k * sol2.k,
  };
}

function brahmaguptaQuadrilateralArea(a, b, c, d) {
  const s = (a + b + c + d) / 2;
  if (s <= a || s <= b || s <= c || s <= d) return 0;
  return Math.sqrt((s - a) * (s - b) * (s - c) * (s - d));
}

function brahmaguptaZeroAlgebra() {
  return Object.freeze({
    addition: 'a + 0 = a',
    subtraction: 'a - 0 = a, 0 - a = -a',
    multiplication: 'a * 0 = 0',
    division: '0 / a = 0',
    positiveNegative: 'Positive * Positive = Positive, Negative * Negative = Positive',
  });
}

// ── 3. Bhaskara II: exact BigInt cakravala (x^2 - N*y^2 = 1) & differential element ────────
function bhaskaraChakravala(N) {
  if (!Number.isInteger(N) || N < 2) return { solvable: false, error: 'N must be an integer >= 2' };
  const n = BigInt(N);
  const r = Lattice.integerSqrt(n);
  if (r * r === n) return { solvable: false, error: 'N is a perfect square' };
  const absB = (v) => (v < 0n ? -v : v);
  let a = (r + 1n) * (r + 1n) - n < n - r * r ? r + 1n : r;
  let b = 1n;
  let k = a * a - n;
  let iterations = 0;
  while (k !== 1n && iterations < 10000) {
    iterations++;
    const ak = absB(k);
    let m0 = -1n;
    for (let t = 0n; t < ak; t++) {
      if ((a + b * t) % ak === 0n) {
        m0 = t;
        break;
      }
    }
    if (m0 < 0n) return { solvable: false, error: 'no admissible m (requires gcd(a,b)=1)' };
    const base = r - (((r - m0) % ak + ak) % ak);
    const cands = [base, base + ak].filter((m) => m > 0n);
    if (cands.length === 0) cands.push(m0 === 0n ? ak : m0);
    let m = cands[0];
    let best = absB(m * m - n);
    for (const c of cands) {
      const d = absB(c * c - n);
      if (d < best) {
        best = d;
        m = c;
      }
    }
    const a2 = (a * m + n * b) / ak;
    const b2 = (a + b * m) / ak;
    const k2 = (m * m - n) / k;
    a = a2;
    b = b2;
    k = k2;
  }
  if (k !== 1n) return { solvable: false, error: 'did not converge in 10000 cycles' };
  const verified = a * a - n * b * b === 1n;
  const safe = (v) => (v <= 9007199254740991n ? Number(v) : v);
  return {
    N,
    x: safe(a),
    y: safe(b),
    xBig: a.toString(),
    yBig: b.toString(),
    isIdentityVerified: verified,
    iterations,
    method: 'cakravala (BigInt-exact)',
  };
}

function bhaskaraDifferentialElement(thetaDeg, dThetaDeg = 0.01) {
  const theta = (thetaDeg * Math.PI) / 180;
  const dTheta = (dThetaDeg * Math.PI) / 180;
  const analyticDiff = Math.cos(theta) * dTheta;
  const finiteDiff = Math.sin(theta + dTheta) - Math.sin(theta);
  return {
    thetaDeg,
    analyticDiff,
    finiteDiff,
    cosTheta: Math.cos(theta),
    relativeError: Math.abs(analyticDiff - finiteDiff),
  };
}

// ── 4. Madhava of Sangamagrama: infinite series & paridhi bhutasamkhya verse ──────────────
function madhavaSineSeries(xRad, maxTerms = 6) {
  let sum = 0;
  let term = xRad;
  const terms = [];
  for (let n = 1; n <= maxTerms; n++) {
    sum += term;
    terms.push({ termIndex: n, value: term, runningSum: sum });
    term = (-term * xRad * xRad) / (2 * n * (2 * n + 1));
  }
  return {
    xRad,
    madhavaSin: sum,
    builtinSin: Math.sin(xRad),
    difference: Math.abs(sum - Math.sin(xRad)),
    terms,
  };
}

function madhavaCosineSeries(xRad, maxTerms = 6) {
  let sum = 0;
  let term = 1;
  const terms = [];
  for (let n = 1; n <= maxTerms; n++) {
    sum += term;
    terms.push({ termIndex: n, value: term, runningSum: sum });
    term = (-term * xRad * xRad) / ((2 * n - 1) * (2 * n));
  }
  return {
    xRad,
    madhavaCos: sum,
    builtinCos: Math.cos(xRad),
    difference: Math.abs(sum - Math.cos(xRad)),
    terms,
  };
}

const MADHAVA_PARIDHI_VERSE = Object.freeze({
  sa: 'विबुधनेत्रगजाहिहुताशनत्रिगुणवेदभवारणबाहवः ।\nनवनिखर्वमिते वृतिविस्तरे परिधिमानमिदं जगदुर्बुधाः ॥',
  iast: 'vibudhanetragajahihutasanatrigunavedabhavaranabahavah /\nnavanikharvamite vrtivistare paridhimānam idam jagadur budhah //',
  words: Object.freeze([
    Object.freeze({ sa: 'विबुध', iast: 'vibudha', value: 33, sense: 'the gods (33 devas)' }),
    Object.freeze({ sa: 'नेत्र', iast: 'netra', value: 2, sense: 'eyes' }),
    Object.freeze({ sa: 'गज', iast: 'gaja', value: 8, sense: 'elephants of the quarters' }),
    Object.freeze({ sa: 'अहि', iast: 'ahi', value: 8, sense: 'serpents' }),
    Object.freeze({ sa: 'हुताशन', iast: 'hutasana', value: 3, sense: 'sacred fires' }),
    Object.freeze({ sa: 'त्रि', iast: 'tri', value: 3, sense: 'three' }),
    Object.freeze({ sa: 'गुण', iast: 'guna', value: 3, sense: 'three gunas' }),
    Object.freeze({ sa: 'वेद', iast: 'veda', value: 4, sense: 'four Vedas' }),
    Object.freeze({ sa: 'भ', iast: 'bha', value: 27, sense: '27 nakshatras' }),
    Object.freeze({ sa: 'वारण', iast: 'varana', value: 8, sense: 'elephants of the quarters' }),
    Object.freeze({ sa: 'बाहवः', iast: 'bahavah', value: 2, sense: 'arms' }),
  ]),
  diameterWords: Object.freeze({ sa: 'नवनिखर्व', iast: 'nava-nikharva', nava: 9, nikharvaPowerOfTen: 11 }),
});

function bhutasamkhyaPlaceValue(values) {
  return BigInt(values.slice().reverse().map((v) => String(v)).join(''));
}

function madhavaParidhiVerseDecode() {
  const V = MADHAVA_PARIDHI_VERSE;
  const C = bhutasamkhyaPlaceValue(V.words.map((w) => w.value));
  const D = BigInt(V.diameterWords.nava) * 10n ** BigInt(V.diameterWords.nikharvaPowerOfTen);
  const PLACES = 15n;
  const q = ((C * 10n ** PLACES) / D).toString();
  const circumference = Number(C);
  const diameter = Number(D);
  return {
    system: 'bhutasamkhya (word-numerals)',
    rule: 'ankanam vamato gatih (first word = lowest place)',
    verseSa: V.sa,
    verseIast: V.iast,
    words: V.words.map((w) => ({ ...w })),
    diameterWords: { ...V.diameterWords },
    circumference,
    diameter,
    ratio: circumference / diameter,
    ratioFraction: `${C}/${D}`,
    ratioDecimal: `${q.slice(0, q.length - Number(PLACES))}.${q.slice(-Number(PLACES))}`,
  };
}

function madhavaPiSeries(numTerms = 15) {
  let quarterPi = 0;
  let fastPiSum = 0;
  for (let k = 0; k < numTerms; k++) {
    quarterPi += (k % 2 === 0 ? 1 : -1) / (2 * k + 1);
    fastPiSum += Math.pow(-1 / 3, k) / (2 * k + 1);
  }
  return {
    termsUsed: numTerms,
    standardSeriesPi: quarterPi * 4,
    rapidConvergencePi: Math.sqrt(12) * fastPiSum,
    modernPi: Math.PI,
    bhutasamkhyaMnemonic: madhavaParidhiVerseDecode(),
  };
}

// ── 5. Pingala: Meru Prastara, Matrameru, Binary Pratyaya ────────────────────────────────
function pingalaMeruPrastara(rows = 8) {
  const triangle = [];
  for (let n = 0; n < rows; n++) {
    const row = [1];
    for (let k = 1; k < n; k++) row.push(triangle[n - 1][k - 1] + triangle[n - 1][k]);
    if (n > 0) row.push(1);
    triangle.push(row);
  }
  return triangle;
}

function pingalaMatrameru(terms = 12) {
  if (terms <= 0) return [];
  if (terms === 1) return [1];
  const seq = [1, 1];
  for (let i = 2; i < terms; i++) seq.push(seq[i - 1] + seq[i - 2]);
  return seq;
}

function pingalaPratyayaBinary(numSyllables = 4) {
  const count = Math.pow(2, numSyllables);
  const permutations = [];
  for (let i = 0; i < count; i++) {
    const bin = i.toString(2).padStart(numSyllables, '0');
    const symbols = bin.split('').map((b) => (b === '0' ? '| (Laghu)' : 'S (Guru)')).join(' ');
    permutations.push({ index: i + 1, binary: bin, symbols });
  }
  return { numSyllables, totalCombinations: count, permutations };
}

function pingalaNashtam(idx, length) {
  const out = [];
  let n = idx;
  for (let i = 0; i < length; i++) {
    if (n % 2 === 0) {
      out.push('L');
      n = Math.floor(n / 2);
    } else {
      out.push('G');
      n = Math.floor((n + 1) / 2);
    }
  }
  return out.join('');
}

function pingalaUddhistam(pattern) {
  let n = 1;
  for (const ch of pattern.split('').reverse()) {
    if (ch === 'G') n = 2 * n - 1;
    else if (ch === 'L') n = 2 * n;
  }
  return n;
}

const PINGALA_GANAS = Object.freeze([
  Object.freeze({ name: 'Na', pattern: 'LLL', bin: 0, antargana: 'Ma' }),
  Object.freeze({ name: 'Sa', pattern: 'LLG', bin: 1, antargana: 'Ta' }),
  Object.freeze({ name: 'Ja', pattern: 'LGL', bin: 2, antargana: 'Ra' }),
  Object.freeze({ name: 'Ya', pattern: 'LGG', bin: 3, antargana: 'Bha' }),
  Object.freeze({ name: 'Bha', pattern: 'GLL', bin: 4, antargana: 'Ya' }),
  Object.freeze({ name: 'Ra', pattern: 'GLG', bin: 5, antargana: 'Ja' }),
  Object.freeze({ name: 'Ta', pattern: 'GGL', bin: 6, antargana: 'Sa' }),
  Object.freeze({ name: 'Ma', pattern: 'GGG', bin: 7, antargana: 'Na' }),
]);

// ── 6. Baudhayana Sulbasutra: Triples, sqrt(2), circling the square ──────────────────────
const BAUDHAYANA_TRIPLES = Object.freeze([
  Object.freeze([3, 4, 5, 'Baudhayana (3, 4, 5)']),
  Object.freeze([5, 12, 13, 'Baudhayana (5, 12, 13)']),
  Object.freeze([8, 15, 17, 'Baudhayana (8, 15, 17)']),
  Object.freeze([7, 24, 25, 'Baudhayana (7, 24, 25)']),
  Object.freeze([12, 35, 37, 'Apastamba (12, 35, 37)']),
]);

function baudhayanaSquareRoot2() {
  const rationalValue = 1 + 1 / 3 + 1 / 12 - 1 / 408;
  return {
    fraction: '577 / 408',
    rationalValue,
    modernSqrt2: Math.SQRT2,
    errorFraction: Math.abs(rationalValue - Math.SQRT2),
  };
}

function baudhayanaPythagoreanTriple(m, n) {
  const a = Math.abs(m * m - n * n);
  const b = 2 * m * n;
  const c = m * m + n * n;
  return {
    m,
    n,
    triple: [a, b, c],
    isPythagorean: a * a + b * b === c * c,
    sulbaRule: 'dirghacaturasrasyaksnaya rajjuh parsvamani tiryanmani ca yat prthag bhute kurutas tad ubhayam karoti',
  };
}

function baudhayanaCircleSquareTransform(side = 10) {
  const r = (side / 2) * (1 + (Math.SQRT2 - 1) / 3);
  const squareArea = side * side;
  const circleArea = Math.PI * r * r;
  return {
    squareSide: side,
    squareArea,
    circleRadius: r,
    circleArea,
    relativeError: Math.abs(circleArea - squareArea) / squareArea,
  };
}

// ── 7. p-Adic valuation & ultrametric inequality ─────────────────────────────────────────
function padicValuation(x, p) {
  if (Math.abs(p) <= 1 || !Number.isInteger(p)) return 0;
  if (x === 0) return Infinity;
  let n = Math.abs(Math.round(x));
  if (n === 0) return Infinity;
  let v = 0;
  while (n > 0 && n % p === 0) {
    v++;
    n = Math.floor(n / p);
  }
  return v;
}

function padicNorm(x, p) {
  if (x === 0) return 0;
  const v = padicValuation(x, p);
  return v === Infinity ? 0 : Math.pow(p, -v);
}

function padicDistance(x, y, p) {
  return padicNorm(x - y, p);
}

function verifyUltrametricInequality(x, y, z, p) {
  const dXZ = padicDistance(x, z, p);
  const dXY = padicDistance(x, y, p);
  const dYZ = padicDistance(y, z, p);
  const maxRHS = Math.max(dXY, dYZ);
  return { isValid: dXZ <= maxRHS + 1e-12, dXZ, dXY, dYZ, maxRHS };
}

module.exports = Object.freeze({
  PRAMANA,
  Rational: Lattice.Rational,
  Q: Lattice.Q,
  gcdBigInt: Lattice.gcdBigInt,
  integerSqrt: Lattice.integerSqrt,
  ARYABHATA_JYA_24,
  aryabhataSineTable,
  aryabhataKuttaka,
  aryabhataPi,
  aryabhataJya,
  aryabhataKotiJya,
  aryabhataMandaCorrection,
  aryabhataSighraCorrection,
  brahmaguptaBhavana,
  brahmaguptaQuadrilateralArea,
  brahmaguptaZeroAlgebra,
  bhaskaraChakravala,
  bhaskaraDifferentialElement,
  madhavaSineSeries,
  madhavaCosineSeries,
  MADHAVA_PARIDHI_VERSE,
  bhutasamkhyaPlaceValue,
  madhavaParidhiVerseDecode,
  madhavaPiSeries,
  pingalaMeruPrastara,
  pingalaMatrameru,
  pingalaPratyayaBinary,
  pingalaNashtam,
  pingalaUddhistam,
  PINGALA_GANAS,
  BAUDHAYANA_TRIPLES,
  baudhayanaSquareRoot2,
  baudhayanaPythagoreanTriple,
  baudhayanaCircleSquareTransform,
  padicValuation,
  padicNorm,
  padicDistance,
  verifyUltrametricInequality,
});
