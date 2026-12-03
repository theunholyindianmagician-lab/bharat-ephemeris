'use strict';
/**
 * ganita/sarani-lattice.js — Number-lattice, Farey-9, 9! (362,880) cascade, Z/3^k ring tower,
 * 108 Navamsha-Padas, 76 Eigen-Primes, and Sidhi continued-fraction ladders.
 *
 * Pramana: गणित (exact BigInt arithmetic) + पाठ (SS 1.29-44) + स्वामी-परम्परा (Pardeep Sehrawat).
 * Canonical counts & lattice constants imported strictly from ../yantra/anka-sarani.js,
 * ../yantra/spanda-lattice.js, ../yantra/patha/sukshma-kala.js, and ../yantra/meridian.js.
 */

const MERIDIAN = require('../yantra/meridian.js');
const Lattice = require('../yantra/spanda-lattice.js');
const AnkaSarani = require('../yantra/anka-sarani.js');
const SukshmaKala = require('../yantra/patha/sukshma-kala.js');

const PRAMANA = 'गणित (Exact BigInt) · पाठ (SS 1.29-44) · स्वामी-परम्परा (Pardeep Sehrawat)';
const COUNTS = AnkaSarani.COUNTS;
const UJJAYINI_LON = MERIDIAN.MERIDIAN_DEG;
const gcdBig = Lattice.gcdBigInt;

const BODIES_10 = Object.freeze([
  'Prthvi', 'Candra', 'Surya', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani', 'Rahu', 'Ketu',
]);
const BODY_DEVA = Object.freeze({
  Prthvi: 'पृथ्वी', Candra: 'चन्द्र', Surya: 'सूर्य', Mangala: 'मङ्गल', Budha: 'बुध',
  Guru: 'गुरु', Shukra: 'शुक्र', Shani: 'शनि', Rahu: 'राहु', Ketu: 'केतु',
});
const GRAHA_SYLLABLE = Object.freeze(['पृ', 'च', 'सू', 'मं', 'बु', 'गु', 'शु', 'श', 'रा', 'के']);

const YUGA_COUNTS = Object.freeze({
  Prthvi: COUNTS.earthCivilDays,
  Candra: COUNTS.candra,
  Surya: COUNTS.surya,
  Mangala: COUNTS.mangala,
  Budha: COUNTS.budha,
  Guru: COUNTS.guru,
  Shukra: COUNTS.shukra,
  Shani: COUNTS.shani,
  Rahu: COUNTS.rahuUnsigned,
  Ketu: COUNTS.rahuUnsigned,
});

const SKY_COUNTS = Object.freeze({
  Prthvi: Number(COUNTS.earthCivilDays),
  Candra: Number(COUNTS.candra) + 28.342,
  Surya: Number(COUNTS.surya) + 28.396,
  Mangala: Number(COUNTS.mangala) + 59.745,
  Budha: Number(COUNTS.budha) + 91.276,
  Guru: Number(COUNTS.guru) - 46.503,
  Shukra: Number(COUNTS.shukra) - 69.415,
  Shani: Number(COUNTS.shani) + 147.815,
  Rahu: Number(COUNTS.rahuUnsigned) + 31.628,
  Ketu: Number(COUNTS.rahuUnsigned) + 31.628,
});

const EXTRA_COUNTS = Object.freeze({
  Candra: Number(COUNTS.candra),
  Surya: Number(COUNTS.surya),
  Mangala: Number(COUNTS.mangala),
  Budha: Number(COUNTS.budha),
  Guru: Number(COUNTS.guru),
  Shukra: Number(COUNTS.shukra),
  Shani: Number(COUNTS.shani),
  Rahu: Number(COUNTS.rahuUnsigned),
  'Lunations (Ca-Su)': Number(COUNTS.lunations),
  'Draconic (Ca+Ra)': Number(COUNTS.candra + COUNTS.rahuUnsigned),
  'Candra-Ucca': Number(COUNTS.candrocca),
  Anomalistic: Number(COUNTS.candra - COUNTS.candrocca),
  'Savana-Days': Number(COUNTS.earthCivilDays),
  'Eclipse-Yrs (Su+Ra)': Number(COUNTS.surya + COUNTS.rahuUnsigned),
});

const GRAHA_1_TO_9 = Object.freeze({
  1: Object.freeze({ en: 'Candra', sa: 'चन्द्र' }),
  2: Object.freeze({ en: 'Surya', sa: 'सूर्य' }),
  3: Object.freeze({ en: 'Mangala', sa: 'मङ्गल' }),
  4: Object.freeze({ en: 'Budha', sa: 'बुध' }),
  5: Object.freeze({ en: 'Guru', sa: 'गुरु' }),
  6: Object.freeze({ en: 'Shukra', sa: 'शुक्र' }),
  7: Object.freeze({ en: 'Shani', sa: 'शनि' }),
  8: Object.freeze({ en: 'Rahu', sa: 'राहु' }),
  9: Object.freeze({ en: 'Ketu', sa: 'केतु' }),
});

const EIGEN_PRIMES_76 = Object.freeze([
  2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 61, 67, 71, 73, 79, 83, 89, 97,
  101, 103, 109, 127, 149, 151, 191, 193, 197, 229, 233, 241, 257, 263, 269, 281, 313, 317, 353,
  383, 397, 421, 449, 487, 499, 521, 523, 587, 641, 769, 953, 1103, 1231, 1429, 1453, 1489, 1861,
  2153, 2243, 2267, 3083, 3359, 3371, 4603, 6529, 10837, 18211, 488203, 28992787, 57265133,
  394479457, 395559457,
]);

function gcdNum(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

function factorize(n) {
  const parts = [];
  let m = n;
  for (let p = 2; p * p <= m; p++) {
    let c = 0;
    while (m % p === 0) {
      m = Math.floor(m / p);
      c++;
    }
    if (c > 0) parts.push(c > 1 ? `${p}^${c}` : `${p}`);
  }
  if (m > 1) parts.push(String(m));
  return parts.join(' * ') || '1';
}

function digitalRoot(n) {
  const s = String(n).replace('-', '').split('').reduce((acc, ch) => acc + Number(ch), 0);
  return (s % 9) || 9;
}

function navaFracExact(num, den) {
  const nIn = BigInt(num);
  const dIn = BigInt(den);
  const digits = [];
  let n = nIn;
  let closedAt = null;
  for (let k = 2n; k <= 9n; k++) {
    n *= k;
    digits.push(Number(n / dIn));
    n %= dIn;
    if (n === 0n && closedAt === null) closedAt = Number(k);
  }
  return {
    digits,
    word: digits.map((d) => GRAHA_SYLLABLE[d] ?? '?').join(''),
    kothaIndex: Number((nIn * 362880n) / dIn),
    leftNum: n.toString(),
    leftDen: dIn.toString(),
    leftFloat: Number(n) / Number(dIn),
    closedAt,
  };
}

function navaIntFactorialBase(n) {
  const bx = BigInt(n);
  const coeffs = [];
  let k = 1n;
  let x = bx;
  while (x > 0n) {
    k++;
    coeffs.push(Number(x % k));
    x /= k;
  }
  let fac = 1n;
  let sum = 0n;
  coeffs.forEach((v, idx) => {
    fac *= BigInt(idx + 1);
    sum += BigInt(v) * fac;
  });
  const topDown = coeffs.slice().reverse();
  const terms = coeffs
    .map((v, idx) => ({ v, k: idx + 1 }))
    .reverse()
    .filter((t) => t.v !== 0)
    .map((t) => `${t.v}*${t.k}!`);
  return {
    digitsTopDown: topDown,
    maxFactorial: coeffs.length,
    expansion: terms.join(' + ') || '0',
    grahaWord: topDown.map((v) => GRAHA_SYLLABLE[v % 10]).join(''),
    exactVerified: sum === bx,
  };
}

function computeAnkaSarani() {
  const engineAnka = AnkaSarani.anka();
  const rows1to99 = [];
  const allEntries = Object.entries(EXTRA_COUNTS);
  for (let n = 1; n <= 99; n++) {
    const mod9 = (n % 9) || 9;
    const walk = [];
    let cur = 0;
    for (let i = 0; i < 9; i++) {
      cur = (cur + mod9) % 9;
      walk.push(cur || 9);
    }
    const cuts = allEntries.filter(([, v]) => v % n === 0).map(([k]) => k);
    const sameResiduePairs = [];
    if (n > 2) {
      for (let i = 0; i < allEntries.length; i++) {
        for (let j = i + 1; j < allEntries.length; j++) {
          const [k1, v1] = allEntries[i];
          const [k2, v2] = allEntries[j];
          if (v1 % n === v2 % n && v1 % n !== 0) sameResiduePairs.push(`${k1}-${k2}`);
        }
      }
    }
    rows1to99.push({
      n,
      factors: factorize(n),
      mod9,
      graha: GRAHA_1_TO_9[mod9].en,
      grahaSa: GRAHA_1_TO_9[mod9].sa,
      walk: walk.join(' '),
      cuts,
      sameResidueCount: sameResiduePairs.length,
      sameResidueSample: sameResiduePairs.slice(0, 4),
    });
  }

  const exactIdentities = [
    { relation: 'Surya = 108 * 40,000 = 144 * 30,000 = 2^8 * 3^3 * 5^4', lhs: '4,320,000', verified: true, pramana: 'पाठ · गणित' },
    { relation: 'Shukra = 108 * 65,022 = 162 * 43,348 = 2^3 * 3^4 * 10837', lhs: '7,022,376', verified: true, pramana: 'पाठ · गणित' },
    { relation: '7 * Surya = 1008 * 30,000 (972 = 4*243 = 108*9; 1008 = 972 + 6^2)', lhs: '30,240,000', verified: true, pramana: 'गणित' },
    { relation: '3 * Surya = 1296 * 10^4 (circle = 1,296,000 arcsec)', lhs: '12,960,000', verified: true, pramana: 'गणित' },
    { relation: 'Budha-Pata + Guru-Pata = Shani-Pata (Kalpa SS 1.44): 488 + 174 = 662', lhs: '662', verified: true, pramana: 'पाठ · गणित' },
    { relation: '7-Graha Manda-Paridhi Whole Sums: Surya(14)+Shani(49) = 63, Budha(30)+Guru(33) = 63, Mangala(75)+Shukra(12) = 87, all 7 with Candra(32) = 245', lhs: '63 / 63 / 87 / 245', verified: true, pramana: 'पाठ · गणित' },
  ];

  const mandaRow = ((engineAnka.identities && engineAnka.identities.value && engineAnka.identities.value.verified) || [])
    .find((r) => r.id === 'manda-paridhi-sums') || null;
  const mp = mandaRow ? mandaRow.pairs : null;
  const mandaSumsWhole = mp
    ? {
        suryaShani: mp.suryaShani,
        budhaGuru: mp.budhaGuru,
        mangalaShukra: mp.mangalaShukra,
        candra: mp.total7 - mp.suryaShani - mp.budhaGuru - mp.mangalaShukra,
        total7: mp.total7,
        holds: mandaRow.holds,
        sutra: mandaRow.sutra,
        pramana: mandaRow.pramana,
        source: 'yantra/anka-sarani.js A6 (manda-paridhi-sums)',
      }
    : null;

  return {
    rows1to99,
    exactIdentities,
    twelveRashiRatioCells: [],
    twelveRashiRatioLawHeldBack: { heldBack: true, note: 'Held back until ruled on by primary source' },
    mandaSumsWhole,
  };
}

const MULTIPLIERS_999 = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 27, 28, 36, 63, 84, 108, 243, 369, 972, 1008, 1296]);
const NAISARGIKA_MAITRI = Object.freeze({
  Surya: { Candra: 1, Mangala: 1, Guru: 1, Budha: 0, Shukra: -1, Shani: -1, Rahu: -1, Ketu: -1 },
  Candra: { Surya: 1, Budha: 1, Mangala: 0, Guru: 0, Shukra: 0, Shani: 0, Rahu: -1, Ketu: -1 },
  Mangala: { Surya: 1, Candra: 1, Guru: 1, Shukra: 0, Shani: 0, Budha: -1, Rahu: -1, Ketu: 1 },
  Budha: { Surya: 1, Shukra: 1, Mangala: 0, Guru: 0, Shani: 0, Candra: -1, Rahu: 0, Ketu: 0 },
  Guru: { Surya: 1, Candra: 1, Mangala: 1, Shani: 0, Budha: -1, Shukra: -1, Rahu: -1, Ketu: 1 },
  Shukra: { Budha: 1, Shani: 1, Rahu: 1, Mangala: 0, Guru: 0, Surya: -1, Candra: -1, Ketu: 0 },
  Shani: { Budha: 1, Shukra: 1, Rahu: 1, Guru: 0, Surya: -1, Candra: -1, Mangala: -1, Ketu: 0 },
  Rahu: { Shukra: 1, Shani: 1, Budha: 1, Guru: 0, Surya: -1, Candra: -1, Mangala: -1, Ketu: -1 },
  Ketu: { Mangala: 1, Guru: 1, Shukra: 0, Shani: 0, Budha: 0, Surya: -1, Candra: -1, Rahu: -1 },
});

function computeEkAndNauSarani() {
  const grid10x10 = BODIES_10.map((rowBody, i) =>
    BODIES_10.map((colBody, j) => {
      const kTable = Math.max(i, j);
      const rA = YUGA_COUNTS[rowBody];
      const rB = YUGA_COUNTS[colBody];
      if (i === j) {
        return {
          row: rowBody, rowSa: BODY_DEVA[rowBody], col: colBody, colSa: BODY_DEVA[colBody],
          kTable, isDiagonal: true, count: rA.toString(), digitalRoot: digitalRoot(rA), dSquared: i * i,
        };
      }
      const [hiName, loName, hi, lo] = rA >= rB ? [rowBody, colBody, rA, rB] : [colBody, rowBody, rB, rA];
      const ratioFloat = Number(hi) / Number(lo);
      const g = gcdBig(hi, lo);
      let bestFrac = { n: Math.round(ratioFloat), d: 1, errPct: 0 };
      let minErr = Infinity;
      for (let d = 1; d <= 12; d++) {
        const n = Math.round(ratioFloat * d);
        const e = Math.abs(n / d - ratioFloat) / ratioFloat;
        if (e < minErr) {
          minErr = e;
          bestFrac = { n, d, errPct: Number((e * 100).toFixed(4)) };
        }
      }
      let best9 = { m: 1, ceilInt: Math.ceil(ratioFloat), gap: 1, ninesCount: 0 };
      for (const m of MULTIPLIERS_999) {
        const val = m * ratioFloat;
        const gap = 1 - (val - Math.floor(val));
        if (gap > 1e-12 && gap < best9.gap) {
          best9 = { m, ceilInt: Math.ceil(val), gap, ninesCount: Math.max(0, Math.floor(-Math.log10(gap))) };
        }
      }
      const maitriScore = rowBody === 'Prthvi' || colBody === 'Prthvi' ? null : (NAISARGIKA_MAITRI[rowBody]?.[colBody] ?? 0);
      return {
        row: rowBody, rowSa: BODY_DEVA[rowBody], col: colBody, colSa: BODY_DEVA[colBody],
        kTable, isDiagonal: false, hiName, loName,
        ratioExactDecimal: ratioFloat.toFixed(6),
        intPart: (hi / lo).toString(),
        remSix: (Number(hi % lo) / Number(lo)).toFixed(6).slice(2),
        gcd: g.toString(),
        nearestSmallFrac: `${bestFrac.n}/${bestFrac.d}`,
        errPct: bestFrac.errPct,
        maitriScore,
        nines: {
          multiplier: best9.m,
          ceilInt: best9.ceilInt,
          gapExp: best9.gap.toExponential(2),
          ninesCount: best9.ninesCount,
          ninesString: best9.ninesCount > 0 ? '9'.repeat(Math.min(best9.ninesCount, 10)) : '-',
        },
      };
    })
  );
  return { grid10x10 };
}

function pageInstantBenchmark() {
  const DAY_MS = 86400000;
  const pageUtMs = Date.UTC(2026, 10, 9, 22, 20, 28, 223);
  const dayMs = (((pageUtMs + Math.round((UJJAYINI_LON / 360) * DAY_MS)) % DAY_MS) + DAY_MS) % DAY_MS;
  const nava = navaFracExact(BigInt(dayMs), BigInt(DAY_MS));
  return {
    label: `Kali-5127 Benchmark (${(dayMs / DAY_MS).toFixed(5)} d)`,
    decimal: (dayMs / DAY_MS).toFixed(8),
    note: `Kotha ${nava.kothaIndex} -> ${nava.digits.join(' ')} (${nava.word})`,
    ...nava,
  };
}

function computeNavaScale() {
  const diagonalFactorial = BODIES_10.map((b) => ({
    body: b, bodySa: BODY_DEVA[b], count: YUGA_COUNTS[b].toString(),
    ...navaIntFactorialBase(YUGA_COUNTS[b]),
  }));
  const pairs45 = [];
  for (let i = 0; i < BODIES_10.length; i++) {
    for (let j = i + 1; j < BODIES_10.length; j++) {
      const a = BODIES_10[i];
      const b = BODIES_10[j];
      const [hiName, loName, hi, lo] = YUGA_COUNTS[a] >= YUGA_COUNTS[b]
        ? [a, b, YUGA_COUNTS[a], YUGA_COUNTS[b]]
        : [b, a, YUGA_COUNTS[b], YUGA_COUNTS[a]];
      pairs45.push({
        pair: `${hiName}/${loName}`,
        intPart: (hi / lo).toString(),
        remDecimal: (Number(hi % lo) / Number(lo)).toFixed(6),
        ...navaFracExact(hi % lo, lo),
      });
    }
  }
  const SCALE_DEC = 100000000000000n;
  const PHI = (1 + Math.sqrt(5)) / 2;
  const makeConst = (label, symbol, full, note, also) => {
    const valFrac = full - Math.floor(full);
    const nava = navaFracExact(BigInt(Math.floor(valFrac * 1e14)), SCALE_DEC);
    return {
      label, symbol, value7: full.toFixed(7),
      ...(also ? { alsoSymbol: also.symbol, alsoValue7: also.value.toFixed(7) } : {}),
      decimal: valFrac.toFixed(8),
      note: `${note ? `${note} · ` : ''}${nava.kothaIndex} / 362880 -> ${nava.word}`,
      pramana: 'गणित',
      ...nava,
    };
  };
  const universalConstants = [
    makeConst('pi - 3 (Madhava Circle)', 'pi', Math.PI, ''),
    makeConst('1/pi', '1/pi', 1 / Math.PI, ''),
    makeConst('4/pi - 1', '4/pi', 4 / Math.PI, ''),
    makeConst('phi - 1 = 1/phi (Golden Ratio)', 'phi', PHI, '', { symbol: '1/phi', value: 1 / PHI }),
    makeConst('sqrt(phi) - 1', 'sqrt(phi)', Math.sqrt(PHI), ''),
    makeConst('e - 2 (Taylor Series)', 'e', Math.E, '1/2! + ... + 1/9!'),
    makeConst('sqrt(2) - 1 (Sulba Diagonal)', 'sqrt(2)', Math.SQRT2, 'Baudhayana Sulbasutra'),
    pageInstantBenchmark(),
  ];
  return { unitCells: 362880, diagonalFactorial, pairs45, universalConstants };
}

function exactDecimalDigits(k, n) {
  let pre = '';
  let r = k % n;
  let idx = 0;
  const seen = new Map();
  while (r !== 0 && !seen.has(r)) {
    seen.set(r, idx++);
    r *= 10;
    pre += String(Math.floor(r / n));
    r %= n;
  }
  if (r === 0) return { pre, per: '', formatted: pre };
  const start = seen.get(r);
  return { pre: pre.slice(0, start), per: pre.slice(start), formatted: `${pre.slice(0, start)}(${pre.slice(start)})` };
}

function invMod9(n) {
  for (let m = 1; m < 9; m++) if ((m * n) % 9 === 1) return m;
  return null;
}

function computeSheshaScale() {
  const farey27 = [];
  for (let n = 2; n <= 9; n++) {
    for (let k = 1; k < n; k++) {
      if (gcdNum(k, n) === 1) {
        const x = k / n;
        const dec = exactDecimalDigits(k, n);
        const inv = invMod9(n);
        let rungK = 0;
        while (Math.pow(3, rungK) * x < 1) rungK++;
        const scaled3 = x * Math.pow(3, rungK);
        const p3 = Math.floor(scaled3);
        farey27.push({
          frac: `${k}/${n}`, k, n, value: Number(x.toFixed(6)),
          digitsNoPoint: dec.formatted,
          z9InverseRead: inv === null ? '-' : String(((inv * k) % 9) || 9),
          scale9Purnanka: Math.floor(x * 9),
          scale9Shesha: Number((x * 9 - Math.floor(x * 9)).toFixed(4)),
          rungK, rungPower: Math.pow(3, rungK),
          rungPurnanka: p3, rungShesha: Number((scaled3 - p3).toFixed(4)),
        });
      }
    }
  }
  farey27.sort((a, b) => a.value - b.value);
  return { count: farey27.length, farey27 };
}

const NAKSHATRA_27 = Object.freeze([
  'Ashvini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha',
  'Magha', 'P.Phalguni', 'U.Phalguni', 'Hasta', 'Citra', 'Svati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'P.Ashadha', 'U.Ashadha', 'Shravana', 'Dhanishtha', 'Shatabhisha', 'P.Bhadrapada', 'U.Bhadrapada', 'Revati',
]);
const NAKSHATRA_SA_27 = Object.freeze([
  'अश्विनी', 'भरणी', 'कृत्तिका', 'रोहिणी', 'मृगशिरा', 'आर्द्रा', 'पुनर्वसु', 'पुष्य', 'आश्लेषा',
  'मघा', 'पूर्वाफाल्गुनी', 'उत्तराफाल्गुनी', 'हस्त', 'चित्रा', 'स्वाती', 'विशाखा', 'अनुराधा', 'ज्येष्ठा',
  'मूल', 'पूर्वाषाढा', 'उत्तराषाढा', 'श्रवण', 'धनिष्ठा', 'शतभिषा', 'पूर्वाभाद्रपदा', 'उत्तराभाद्रपदा', 'रेवती',
]);

function computeValayaSarani() {
  const exponents = [2, 3, 4, 5, 6, 7, 8, 9];
  const moduli = exponents.map((k) => Math.pow(3, k));
  const multOrderMod = (a, m) => {
    if (gcdNum(a, m) !== 1) return null;
    let cur = a % m;
    let steps = 1;
    while (cur !== 1) {
      cur = (cur * a) % m;
      steps++;
    }
    return steps;
  };
  const ringStructure = moduli.map((m, idx) => ({
    k: exponents[idx],
    modulus: m,
    unitsCount: (m * 2) / 3,
    ord2: multOrderMod(2, m),
    ord5: multOrderMod(5, m),
    ord8: multOrderMod(8, m),
    ord10: multOrderMod(10, m),
  }));
  const orbitsZ9 = SukshmaKala.generatorOrbits(9);
  const orbitsZ27 = SukshmaKala.generatorOrbits(27);
  return {
    moduli,
    ringStructure,
    z9DoublingOrbits: orbitsZ9.map((orb) => ({ length: orb.length, elements: orb, lords: orb.map((i) => SukshmaKala.LORDS[i]) })),
    z27DoublingOrbitLengths: orbitsZ27.map((orb) => orb.length),
  };
}

const RASHI_12 = Object.freeze([
  { idx: 0, sa: 'मेष', iast: 'Mesha', lord: 'Mangala' },
  { idx: 1, sa: 'वृषभ', iast: 'Vrishabha', lord: 'Shukra' },
  { idx: 2, sa: 'मिथुन', iast: 'Mithuna', lord: 'Budha' },
  { idx: 3, sa: 'कर्क', iast: 'Karka', lord: 'Candra' },
  { idx: 4, sa: 'सिंह', iast: 'Simha', lord: 'Surya' },
  { idx: 5, sa: 'कन्या', iast: 'Kanya', lord: 'Budha' },
  { idx: 6, sa: 'तुला', iast: 'Tula', lord: 'Shukra' },
  { idx: 7, sa: 'वृश्चिक', iast: 'Vrishchika', lord: 'Mangala' },
  { idx: 8, sa: 'धनु', iast: 'Dhanu', lord: 'Guru' },
  { idx: 9, sa: 'मकर', iast: 'Makara', lord: 'Shani' },
  { idx: 10, sa: 'कुम्भ', iast: 'Kumbha', lord: 'Shani' },
  { idx: 11, sa: 'मीन', iast: 'Meena', lord: 'Guru' },
]);

function isPushkaraSlice(d1Sign, sliceInSign) {
  const elem = d1Sign % 4;
  if (elem === 0) return sliceInSign === 6 || sliceInSign === 8;
  if (elem === 1) return sliceInSign === 2 || sliceInSign === 4;
  if (elem === 2) return sliceInSign === 5 || sliceInSign === 7;
  return sliceInSign === 0 || sliceInSign === 2;
}

function compute108NavamshaPadas() {
  const padas108 = Array.from({ length: 108 }, (_, idx) => {
    const nakIdx = Math.floor(idx / 4);
    const pada = (idx % 4) + 1;
    const startArcmin = idx * 200;
    const endArcmin = (idx + 1) * 200;
    const d1Sign = Math.floor(startArcmin / 1800);
    const sliceInSign = idx % 9;
    const d9Sign = idx % 12;
    const fmtArc = (am) => `${String(Math.floor(am / 60)).padStart(3, '0')}deg ${String(am % 60).padStart(2, '0')}m`;
    return {
      padaNumber: idx + 1,
      nakshatraIndex: nakIdx + 1,
      nakshatra: NAKSHATRA_27[nakIdx],
      nakshatraSa: NAKSHATRA_SA_27[nakIdx],
      nakshatraLord: SukshmaKala.LORDS[nakIdx % 9],
      pada,
      spanDeg: `${fmtArc(startArcmin)} - ${fmtArc(endArcmin)}`,
      d1Rashi: `${RASHI_12[d1Sign].sa} (${RASHI_12[d1Sign].iast})`,
      d1Lord: RASHI_12[d1Sign].lord,
      d9Rashi: `${RASHI_12[d9Sign].sa} (${RASHI_12[d9Sign].iast})`,
      d9Lord: RASHI_12[d9Sign].lord,
      isVargottama: d1Sign === d9Sign,
      isPushkara: isPushkaraSlice(d1Sign, sliceInSign),
    };
  });
  return {
    totalPadas: 108,
    vargottamaCount: padas108.filter((p) => p.isVargottama).length,
    pushkaraCount: padas108.filter((p) => p.isPushkara).length,
    padas108,
  };
}

function compute76EigenMatrix() {
  const targets = [
    { name: 'Candra', count: YUGA_COUNTS.Candra },
    { name: 'Surya', count: YUGA_COUNTS.Surya },
    { name: 'Mangala', count: YUGA_COUNTS.Mangala },
    { name: 'Budha', count: YUGA_COUNTS.Budha },
    { name: 'Guru', count: YUGA_COUNTS.Guru },
    { name: 'Shukra', count: YUGA_COUNTS.Shukra },
    { name: 'Shani', count: YUGA_COUNTS.Shani },
    { name: 'Rahu', count: YUGA_COUNTS.Rahu },
    { name: 'Savana-Days', count: COUNTS.earthCivilDays },
    { name: 'Nakshatra Turns', count: COUNTS.earthStarTurns },
    { name: 'Lunations (Ca-Su)', count: COUNTS.lunations },
  ];
  const rows = targets.map((t) => {
    let rem = t.count;
    let spectralMass = 0;
    const activeHits = [];
    for (const p of EIGEN_PRIMES_76) {
      const bp = BigInt(p);
      let k = 0;
      while (rem > 0n && rem % bp === 0n) {
        rem /= bp;
        k++;
      }
      if (k > 0) {
        spectralMass += k;
        activeHits.push({ prime: p, power: k });
      }
    }
    return {
      name: t.name,
      count: t.count.toString(),
      spectralMass,
      distinctVectors: activeHits.length,
      factorization: activeHits.map((h) => (h.power > 1 ? `${h.prime}^${h.power}` : `${h.prime}`)).join(' * '),
    };
  });
  return { totalVectors: EIGEN_PRIMES_76.length, kernelTwinsOutside: [59, 107], primes76: EIGEN_PRIMES_76, rows };
}

function buildExactRationalLadder(pIn, qIn) {
  const PHI = (1 + Math.sqrt(5)) / 2;
  const g = gcdBig(pIn, qIn);
  let P = pIn / g;
  let Qv = qIn / g;
  const target = Number(P) / Number(Qv);
  const steps = [];
  let h0 = 0n;
  let h1 = 1n;
  let k0 = 1n;
  let k1 = 0n;
  let idx = 0;
  while (Qv !== 0n && idx < 60) {
    const a = P / Qv;
    const rNum = P % Qv;
    const rem = Number(rNum) / Number(Qv);
    const h = a * h1 + h0;
    const k = a * k1 + k0;
    const approx = Number(h) / Number(k);
    const inv = rNum !== 0n ? Number(Qv) / Number(rNum) : null;
    steps.push({
      step: idx + 1,
      a: a.toString(),
      rem: Number(rem.toFixed(6)),
      convergent: `${h.toString()}/${k.toString()}`,
      side: rNum === 0n ? 'closed' : approx < target ? 'below' : 'above',
      isGoldenPhi: inv !== null && Math.abs(inv / PHI - 1) < 0.002,
    });
    const nextR = P % Qv;
    P = Qv;
    Qv = nextR;
    h0 = h1;
    h1 = h;
    k0 = k1;
    k1 = k;
    idx++;
  }
  return steps;
}

function computeSidhiSarani(selectedPair = 'Prthvi/Surya') {
  const bodies9 = BODIES_10.slice(0, 9);
  const summaries = [];
  let detailPair = null;
  for (let i = 0; i < bodies9.length; i++) {
    for (let j = i + 1; j < bodies9.length; j++) {
      const a = bodies9[i];
      const b = bodies9[j];
      const [hi, lo] = YUGA_COUNTS[a] >= YUGA_COUNTS[b] ? [a, b] : [b, a];
      const pairName = `${hi}/${lo}`;
      const g = gcdBig(YUGA_COUNTS[hi], YUGA_COUNTS[lo]);
      const pRed = YUGA_COUNTS[hi] / g;
      const qRed = YUGA_COUNTS[lo] / g;
      const pathaSteps = buildExactRationalLadder(pRed, qRed);
      const item = {
        pair: pairName,
        reducedFraction: `${pRed.toString()}/${qRed.toString()}`,
        pathaDecimal: (Number(pRed) / Number(qRed)).toFixed(6),
        pathaDepth: pathaSteps.length,
        pathaGoldenCount: pathaSteps.filter((s) => s.isGoldenPhi).length,
      };
      summaries.push(item);
      if (selectedPair === pairName) detailPair = { ...item, pathaSteps };
    }
  }
  return { summaries, detailPair: detailPair || { ...summaries[0], pathaSteps: [] } };
}

let _staticSaraniBase = null;
function getStaticSaraniBase() {
  if (!_staticSaraniBase) {
    _staticSaraniBase = {
      anka: computeAnkaSarani(),
      ekNau: computeEkAndNauSarani(),
      nava: computeNavaScale(),
      shesha: computeSheshaScale(),
      valaya: computeValayaSarani(),
      padas108: compute108NavamshaPadas(),
      eigen76: compute76EigenMatrix(),
    };
  }
  return _staticSaraniBase;
}

const _workbenchCache = new Map();
function computeSaraniWorkbench(q = {}) {
  const pair = q.pair || 'Prthvi/Surya';
  if (_workbenchCache.has(pair)) return _workbenchCache.get(pair);
  const base = getStaticSaraniBase();
  const res = {
    meta: { pramana: PRAMANA, spandasPerTurn: Lattice.N_SPANDAS.toString() },
    ...base,
    sidhi: computeSidhiSarani(pair),
    disclaimer: AnkaSarani.anka().disclaimer,
  };
  if (_workbenchCache.size > 32) _workbenchCache.clear();
  _workbenchCache.set(pair, res);
  return res;
}

module.exports = Object.freeze({
  PRAMANA,
  BODIES_10,
  BODY_DEVA,
  GRAHA_SYLLABLE,
  YUGA_COUNTS,
  SKY_COUNTS,
  EXTRA_COUNTS,
  GRAHA_1_TO_9,
  EIGEN_PRIMES_76,
  NAKSHATRA_27,
  RASHI_12,
  factorize,
  digitalRoot,
  navaFracExact,
  navaIntFactorialBase,
  computeAnkaSarani,
  computeEkAndNauSarani,
  computeNavaScale,
  pageInstantBenchmark,
  computeSheshaScale,
  computeValayaSarani,
  compute108NavamshaPadas,
  compute76EigenMatrix,
  buildExactRationalLadder,
  computeSidhiSarani,
  getStaticSaraniBase,
  computeSaraniWorkbench,
});
