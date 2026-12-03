'use strict';
/**
 * aryabhatiya.js — Āryabhaṭīya planetary parameters, Bhāskara I / Govindasvāmin
 * quadrant epicycle readings, Gītikā 9–11 apsides/nodes, Kālakriyā 22–24 steps,
 * and shared SS/AB exact Rational spanda kinematics.
 *
 * प्रमाण: पाठ (Āryabhaṭīya Gītikā 3–5, 9–11; Kālakriyā 22–24; Sūrya-Siddhānta 1.21–44,
 * 2.15–61, 3.9–12) · पाठ-टीका (Bhāskara I MBh IV.38–39 & Govindasvāmin quadrant readings;
 * Parameśvara 3-step inner-planet reading) · गणित (exact Rational on N = 30^8).
 */

const {
  Rational,
  Q,
  integerSqrt,
  N_SPANDAS,
  SPANDAS_PER_RASHI,
  SPANDAS_PER_ARCMIN,
  SPANDAS_PER_ARCSEC,
  SPANDAS_PER_GHATI,
} = require('../spanda-lattice');
const S = require('./sphuta.js');

const N = N_SPANDAS;
const HALF = N / 2n;
const QUARTER = N / 4n;
const RASHI = SPANDAS_PER_RASHI;
const AMSHA = RASHI / 30n;
const KALA = SPANDAS_PER_ARCMIN;
const VIKALA = SPANDAS_PER_ARCSEC;
const NADI = SPANDAS_PER_GHATI;

const qOf = (x) => (x instanceof Rational ? x : Rational.from(x));
const bigAbs = (n) => (n < 0n ? -n : n);
const posMod = (a, m) => ((a % m) + m) % m;
const floorDiv = (a, b) => {
  const q = a / b;
  return a % b !== 0n && (a < 0n) !== (b < 0n) ? q - 1n : q;
};
const qTrunc = (q) => q.n / q.d;
const qClamp = (x, lo, hi) => (x.lt(lo) ? lo : x.gt(hi) ? hi : x);
const sqrtFloor = (x, scale) => {
  const num = x.n * scale * scale;
  return Q(integerSqrt(num / x.d), scale);
};

// ── SS 2.15-22 24-term jyā table on exact Rational ────────────────────────────
const R = 3438n * KALA;
const STEP = 225n * KALA;
const JYA_TABLE = Object.freeze(S.JYA.map((v) => BigInt(v)));

function jya(a) {
  let x = qOf(a).mod(N);
  let sg = 1n;
  if (x.gt(HALF)) { x = x.sub(HALF); sg = -1n; }
  if (x.gt(QUARTER)) x = qOf(HALF).sub(x);
  if (x.eq(QUARTER)) return Q(sg * R, 1n);
  const k = Number(x.div(STEP).floor());
  const f = x.sub(BigInt(k) * STEP);
  const j0 = JYA_TABLE[k] * KALA;
  const j1 = JYA_TABLE[k + 1] * KALA;
  return qOf(j0).add(qOf(j1 - j0).mul(f).div(STEP)).mul(sg);
}
const kotijya = (a) => jya(qOf(a).add(QUARTER));

function dhanus(j) {
  const jq = qClamp(qOf(j), qOf(-R), qOf(R));
  const sg = jq.lt(0n) ? -1n : 1n;
  const y = jq.abs();
  if (y.eq(R)) return Q(sg * QUARTER, 1n);
  let k = 0;
  for (let i = 0; i < 24; i++) {
    if (y.gte(JYA_TABLE[i] * KALA) && y.lt(JYA_TABLE[i + 1] * KALA)) { k = i; break; }
  }
  const j0 = JYA_TABLE[k] * KALA;
  const j1 = JYA_TABLE[k + 1] * KALA;
  return qOf(BigInt(k) * STEP).add(qOf(STEP).mul(y.sub(j0)).div(j1 - j0)).mul(sg);
}

// ── SS & Āryabhaṭīya Epicycle Parameters ──────────────────────────────────────
const PARIDHI_MANDA = Object.freeze({
  surya: [Q(14n), Q(41n, 3n)],
  candra: [Q(32n), Q(95n, 3n)],
  mangala: [Q(75n), Q(72n)],
  budha: [Q(30n), Q(28n)],
  guru: [Q(33n), Q(32n)],
  shukra: [Q(12n), Q(11n)],
  shani: [Q(49n), Q(48n)],
});

const PARIDHI_SIGHRA = Object.freeze({
  mangala: [Q(235n), Q(232n)],
  budha: [Q(133n), Q(132n)],
  guru: [Q(70n), Q(72n)],
  shukra: [Q(262n), Q(260n)],
  shani: [Q(39n), Q(40n)],
});

const SPHUTA_SS = 'SS 2.43-45';
const SPHUTA_AB = 'Aryabhatiya Kalakriya 22-24';

// Āryabhaṭīya Gītikā 10-11 (units of 9/2 degree)
const AB_PARIDHI_UNIT = Q(9n, 2n);
const AB_MANDA_ODD = Object.freeze({ candra: 7n, surya: 3n, budha: 7n, shukra: 4n, mangala: 14n, guru: 7n, shani: 9n });
const AB_MANDA_EVEN = Object.freeze({ budha: 5n, shukra: 2n, mangala: 18n, guru: 8n, shani: 13n });
const AB_SIGHRA_ODD = Object.freeze({ shani: 9n, guru: 16n, mangala: 53n, shukra: 59n, budha: 31n });
const AB_SIGHRA_EVEN = Object.freeze({ shani: 8n, guru: 15n, mangala: 51n, shukra: 57n, budha: 29n });
const AB_PARIDHI_READINGS = Object.freeze(['bhaskara', 'govinda']);

function abParidhi(reading = 'bhaskara') {
  if (!AB_PARIDHI_READINGS.includes(reading)) {
    throw new RangeError(`aryabhatiya: reading must be one of ${AB_PARIDHI_READINGS.join(', ')}`);
  }
  const u = AB_PARIDHI_UNIT;
  const pair = (odd, even, atEnds) => (atEnds ? [u.mul(even), u.mul(odd)] : [u.mul(odd), u.mul(even)]);
  const manda = {};
  const sighra = {};
  for (const [b, n] of Object.entries(AB_MANDA_ODD)) {
    manda[b] = pair(n, AB_MANDA_EVEN[b] !== undefined ? AB_MANDA_EVEN[b] : n, reading === 'govinda');
  }
  for (const [b, n] of Object.entries(AB_SIGHRA_ODD)) {
    sighra[b] = pair(n, AB_SIGHRA_EVEN[b], false);
  }
  return [manda, sighra];
}

// Āryabhaṭīya Gītikā 9 fixed places in degrees from Meṣa 0
const AB_UCCA_DEG = Object.freeze({ surya: 78n, budha: 210n, shukra: 90n, mangala: 118n, guru: 180n, shani: 236n });
const AB_PATA_DEG = Object.freeze({ budha: 20n, shukra: 60n, mangala: 40n, guru: 80n, shani: 100n });
const degTable = (t) => Object.fromEntries(Object.entries(t).map(([b, d]) => [b, Q(d * AMSHA, 1n)]));
const [AB_MANDA, AB_SIGHRA] = abParidhi('bhaskara');

const PARAM_SETS = Object.freeze({
  SS: Object.freeze({
    key: 'SS',
    years: 4320000n,
    savana: 1577917828n,
    bh: Object.freeze({
      surya: 4320000n, candra: 57753336n, mangala: 2296832n, budha_sighra: 17937060n,
      guru: 364220n, shukra_sighra: 7022376n, shani: 146568n, candra_ucca: 488203n, rahu: -232238n,
    }),
    elapsed: Q(1811n, 4n),
    epoch: 'ardharatra',
    chronology: 'SS 1.21-24 (1811/4 mahayuga elapsed); SS 1.57 (counts from midnight)',
    paridhiManda: PARIDHI_MANDA,
    paridhiSighra: PARIDHI_SIGHRA,
    paridhiReading: 'SS 2.34-38',
    uccaFixed: null,
    pataFixed: null,
    trepidation: true,
    sphutaMethod: SPHUTA_SS,
  }),
  AB: Object.freeze({
    key: 'AB',
    years: 4320000n,
    savana: 1577917500n,
    bh: Object.freeze({
      surya: 4320000n, candra: 57753336n, mangala: 2296824n, budha_sighra: 17937020n,
      guru: 364224n, shukra_sighra: 7022388n, shani: 146564n, candra_ucca: 488219n, rahu: -232226n,
    }),
    elapsed: Q(1839n, 4n),
    epoch: 'audayika',
    chronology: 'Aryabhatiya Gitika 5 (1839/4 yuga elapsed, equal quarters); Gitika 4 (counts from sunrise at Lanka)',
    paridhiManda: AB_MANDA,
    paridhiSighra: AB_SIGHRA,
    paridhiReading: 'bhaskara',
    uccaFixed: Object.freeze(degTable(AB_UCCA_DEG)),
    pataFixed: Object.freeze(degTable(AB_PATA_DEG)),
    trepidation: false,
    sphutaMethod: SPHUTA_AB,
  }),
});

function withParidhiReading(ps, reading) {
  if (ps.sphutaMethod !== SPHUTA_AB) {
    throw new Error('aryabhatiya: only the Aryabhatiya set has two readings of its epicycles');
  }
  const [paridhiManda, paridhiSighra] = abParidhi(reading);
  return { ...ps, paridhiManda, paridhiSighra, paridhiReading: reading };
}

// ── Time, Chronology & Mean Motions ──────────────────────────────────────────
const MANVANTARA_YEARS = 71n * 4320000n + 1728000n;
const KALPA_YEARS = 1000n * 4320000n;
const KRTA_YEARS = 1728000n;
const TRETA_YEARS = 1296000n;
const DVAPARA_YEARS = 864000n;
const KALI_YEARS = 432000n;
const MAHAYUGA_YEARS = KRTA_YEARS + TRETA_YEARS + DVAPARA_YEARS + KALI_YEARS;
const CREATION_YEARS = 47400n * 360n;
const ELAPSED_AT_KALI_YEARS =
  6n * MANVANTARA_YEARS + KRTA_YEARS + 27n * MAHAYUGA_YEARS + (KRTA_YEARS + TRETA_YEARS + DVAPARA_YEARS) - CREATION_YEARS;
const ELAPSED_MAHAYUGA = Q(1811n, 4n);
const ELAPSED_KALPA = Q(ELAPSED_AT_KALI_YEARS, 1000n * MAHAYUGA_YEARS);

const KALPA_REV = Object.freeze({
  surya_ucca: 387n, mangala_ucca: 204n, budha_ucca: 368n, guru_ucca: 900n, shukra_ucca: 535n, shani_ucca: 39n,
  mangala_pata: -214n, budha_pata: -488n, guru_pata: -174n, shukra_pata: -903n, shani_pata: -662n,
});

const nakDays = (ps) => ps.savana + ps.bh.surya;
const savanaDaySpanda = (ps) => Q(N * nakDays(ps), ps.savana);
const epochOffset = (ps) => (ps.epoch === 'ardharatra' ? null : Q(N * nakDays(ps), 4n * ps.savana));
const rate = (ps, body) => Q(ps.bh[body], nakDays(ps));

function dhruvaMahayugaBody(ps, body) {
  return Q(ps.bh[body], 1n).mul(ps.elapsed).mod(1n).mul(N);
}
function dhruvaKalpaBody(key) {
  return Q(KALPA_REV[key], 1n).mul(ELAPSED_KALPA).mod(1n).mul(N);
}
function kalpaRate(key, ps) {
  return Q(KALPA_REV[key], 1000n * nakDays(ps));
}

function meanLongitude(ps, body, t) {
  const b = body === 'budha' || body === 'shukra' ? 'surya' : body;
  const off = epochOffset(ps);
  const tq = off ? qOf(BigInt(t)).sub(off) : qOf(BigInt(t));
  return Q(ps.bh[b], nakDays(ps)).mul(tq).add(dhruvaMahayugaBody(ps, b)).mod(N);
}

function ucca(ps, body, t) {
  if (body === 'candra') {
    const off = epochOffset(ps);
    const tq = off ? qOf(BigInt(t)).sub(off) : qOf(BigInt(t));
    return Q(ps.bh.candra_ucca, nakDays(ps)).mul(tq).add(dhruvaMahayugaBody(ps, 'candra_ucca')).mod(N);
  }
  if (ps.uccaFixed) return ps.uccaFixed[body];
  const key = `${body}_ucca`;
  return kalpaRate(key, ps).mul(BigInt(t)).add(dhruvaKalpaBody(key)).mod(N);
}

function pata(ps, body, t) {
  if (body === 'candra') {
    const off = epochOffset(ps);
    const tq = off ? qOf(BigInt(t)).sub(off) : qOf(BigInt(t));
    return Q(ps.bh.rahu, nakDays(ps)).mul(tq).add(dhruvaMahayugaBody(ps, 'rahu')).mod(N);
  }
  if (ps.pataFixed) return ps.pataFixed[body];
  const key = `${body}_pata`;
  return kalpaRate(key, ps).mul(BigInt(t)).add(dhruvaKalpaBody(key)).mod(N);
}

const TREPIDATION_REV_PER_MAHAYUGA = 600n;
const QN4 = N / 4n;
function ayanamsha(ps, t) {
  if (!ps.trepidation) return Q(0n);
  const phase = Q(TREPIDATION_REV_PER_MAHAYUGA * BigInt(t), nakDays(ps) * N).mod(1n);
  const theta = phase.mul(N);
  const q = theta.div(QN4).floor();
  const rem = theta.sub(q * QN4);
  const bhuja = q === 0n || q === 2n ? rem : qOf(QN4).sub(rem);
  const mag = bhuja.mul(Q(3n, 10n));
  return phase.gte(Q(1n, 2n)) ? mag : mag.neg();
}

// ── Manda, Śīghra & True Places (SS + AB) ────────────────────────────────────
function paridhiAt(kendra, pair) {
  const [even, odd] = pair;
  return even.add(odd.sub(even).mul(jya(kendra).abs()).div(R));
}

function mandaPhala(lon, mandocca, pair) {
  const kendra = qOf(lon).sub(mandocca).mod(N);
  return dhanus(jya(kendra).mul(paridhiAt(kendra, pair)).div(360n)).neg();
}

function karnaSquare(kendra, pair) {
  const k = qOf(kendra).mod(N);
  const p = paridhiAt(k, pair);
  const bhuja = jya(k).mul(p).div(360n);
  const x = qOf(R).add(kotijya(k).mul(p).div(360n));
  return x.mul(x).add(bhuja.mul(bhuja));
}

function defaultSighrocca(ps, body, t) {
  return ['mangala', 'guru', 'shani'].includes(body)
    ? meanLongitude(ps, 'surya', t)
    : meanLongitude(ps, `${body}_sighra`, t);
}

function sighraPhala(kendra, pair) {
  const k = qOf(kendra).mod(N);
  const p = paridhiAt(k, pair);
  const bhuja = jya(k).mul(p).div(360n);
  const koti = kotijya(k).mul(p).div(360n);
  const x = qOf(R).add(koti);
  const k2 = x.mul(x).add(bhuja.mul(bhuja));
  const karna = integerSqrt(k2.n * k2.d) / k2.d;
  const ratio = qClamp(bhuja.mul(R).div(karna), qOf(-R), qOf(R));
  return [dhanus(ratio), karna];
}

const GRAHA_NODES = Object.freeze(['rahu', 'ketu']);
const NODE_PRAMANA =
  'patha SS 1.33 (vamam patasya) + SS 1.57 + ganita: mean pata of the Moon; ketu = rahu + half turn';
const SPASHTA_PRAMANA_SURYA_CANDRA =
  'पाठ: SS 2.39 manda phala with SS 2.34-38 paridhi, one manda step (SS 2.43), sign SS 2.45 + गणित';
const SPASHTA_PRAMANA_TARA =
  'पाठ: SS 2.43-44 four steps (half sighra, half manda, whole manda, whole sighra) + गणित';
const SPASHTA_PRAMANA_AB =
  'पाठ: Aryabhatiya (Gitika 9-11, Kalakriya 22-24) + गणित; मुख्य inside it: 3 steps for Mercury/Venus (Parameshvara) and quadrant placement';

function spashtaPramana(ps, body) {
  if (body === 'rahu' || body === 'ketu') return NODE_PRAMANA;
  if (ps.sphutaMethod === SPHUTA_AB) return `${SPASHTA_PRAMANA_AB}; epicycle reading ${ps.paridhiReading}`;
  return body === 'surya' || body === 'candra' ? SPASHTA_PRAMANA_SURYA_CANDRA : SPASHTA_PRAMANA_TARA;
}

function nodeSpashta(ps, body, t) {
  if (!GRAHA_NODES.includes(body)) throw new RangeError(`${body} is not a node (rahu, ketu)`);
  const p = pata(ps, 'candra', BigInt(t));
  const lon = body === 'rahu' ? p : p.add(HALF).mod(N);
  return {
    body,
    mean: lon,
    spashta: lon,
    pata_spanda: p,
    steps: body === 'rahu' ? ['mean pata (no manda, no sighra)'] : ['mean pata (no manda, no sighra)', '+ half turn'],
    pramana: NODE_PRAMANA,
  };
}

function spashtaGraha(ps, body, t, mandocca = null, sighrocca = null) {
  if (GRAHA_NODES.includes(body)) {
    if (mandocca !== null || sighrocca !== null) {
      throw new RangeError(`${body} is a node: mandocca and sighrocca do not apply`);
    }
    return nodeSpashta(ps, body, t);
  }
  const m = meanLongitude(ps, body, t);
  const u = mandocca === null ? ucca(ps, body, t) : qOf(mandocca);
  const mp = ps.paridhiManda[body];
  if (body === 'surya' || body === 'candra') {
    const ph = mandaPhala(m, u, mp);
    return { mean: m, manda_phala: ph, spashta: m.add(ph).mod(N), steps: ['manda'] };
  }
  const sp = ps.paridhiSighra[body];
  const s = sighrocca === null ? defaultSighrocca(ps, body, t) : qOf(sighrocca);
  const half = (q) => q.div(2n);
  if (ps.sphutaMethod === SPHUTA_AB) {
    if (['mangala', 'guru', 'shani'].includes(body)) {
      const l1 = m.add(half(mandaPhala(m, u, mp))).mod(N);
      const l2 = l1.add(half(sighraPhala(s.sub(l1), sp)[0])).mod(N);
      const l3 = m.add(mandaPhala(l2, u, mp)).mod(N);
      const [s2, karna] = sighraPhala(s.sub(l3), sp);
      return {
        mean: m, l1, l2, manda_spashta: l3, spashta: l3.add(s2).mod(N),
        sighra_karna_spanda: karna,
        steps: ['half manda', 'half sighra', 'whole manda', 'whole sighra'],
        method: SPHUTA_AB,
      };
    }
    const u1 = u.sub(half(sighraPhala(s.sub(m), sp)[0])).mod(N);
    const l1 = m.add(mandaPhala(m, u1, mp)).mod(N);
    const [s2, karna] = sighraPhala(s.sub(l1), sp);
    return {
      mean: m, mandocca_corrected: u1, manda_spashta: l1, spashta: l1.add(s2).mod(N),
      sighra_karna_spanda: karna,
      steps: ['half sighra on the mandocca, reversed', 'whole manda', 'whole sighra'],
      method: SPHUTA_AB,
    };
  }
  const l1 = m.add(half(sighraPhala(s.sub(m), sp)[0])).mod(N);
  const l2 = l1.add(half(mandaPhala(l1, u, mp))).mod(N);
  const l3 = m.add(mandaPhala(l2, u, mp)).mod(N);
  const [s2, karna] = sighraPhala(s.sub(l3), sp);
  return {
    mean: m, l1, l2, manda_spashta: l3, spashta: l3.add(s2).mod(N),
    sighra_karna_spanda: karna,
    steps: ['half sighra', 'half manda', 'whole manda', 'whole sighra'],
  };
}

const spashtaSurya = (ps, t) => spashtaGraha(ps, 'surya', t).spashta;
const spashtaCandra = (ps, t) => spashtaGraha(ps, 'candra', t).spashta;
function truePlace(ps, body, t) {
  if (body === 'surya') return spashtaSurya(ps, t);
  if (body === 'candra') return spashtaCandra(ps, t);
  return spashtaGraha(ps, body, t).spashta;
}
const sayanaSun = (ps, t) => spashtaSurya(ps, t).add(ayanamsha(ps, t)).mod(N);

// ── Desha, Krānti, Vikṣepa, Bhukti, Root helpers ─────────────────────────────
const JYA_EPS = jya(24n * AMSHA);
const SHANKU = 12n;

function akshakarna(p) {
  const pq = qOf(p);
  return sqrtFloor(qOf(SHANKU * SHANKU).add(pq.mul(pq)), 216000n);
}
const akshajya = (p) => qOf(R).mul(qOf(p)).div(akshakarna(p));
const lambajya = (p) => qOf(R * SHANKU).div(akshakarna(p));
const krantijya = (sayanaLon) => jya(sayanaLon).mul(JYA_EPS).div(R);
const dyujya = (kj) => sqrtFloor(qOf(R * R).sub(qOf(kj).mul(kj)), 1n);
const dyujyaPatha = (kj) => jya(qOf(QUARTER).sub(dhanus(qOf(kj).abs())));

function charaSpandaPatha(p, sayanaLon) {
  const kj = krantijya(sayanaLon);
  const cj = qOf(p).mul(kj).div(SHANKU).mul(R).div(dyujyaPatha(kj));
  return dhanus(qClamp(cj, qOf(-R), qOf(R)));
}

function rightAscension(sayanaLon) {
  const x = qOf(sayanaLon).mod(N);
  const q = x.div(QUARTER).floor();
  const r = x.sub(q * QUARTER);
  const b = q === 0n || q === 2n ? r : qOf(QUARTER).sub(r);
  const a = dhanus(jya(b).mul(dyujyaPatha(JYA_EPS)).div(dyujyaPatha(krantijya(b))));
  return [a, qOf(HALF).sub(a), qOf(HALF).add(a), qOf(N).sub(a)][Number(q)];
}

function dinamana(palabha, sayanaLon) {
  const c = charaSpandaPatha(palabha, sayanaLon);
  const halfDaySpanda = qOf(QUARTER).add(c);
  const sunriseAfterMidnight = qOf(QUARTER).sub(c);
  return {
    chara_spanda: c,
    dinamana_spanda: halfDaySpanda.mul(2n),
    dinamana_nadi: halfDaySpanda.mul(2n).div(NADI),
    sunrise_after_local_midnight_spanda: sunriseAfterMidnight,
  };
}

function bracketSignChange(F, lo, hi, step) {
  const out = [];
  let a = BigInt(lo);
  let fa = qOf(F(a));
  const h = BigInt(hi);
  const st = BigInt(step);
  while (a < h) {
    const b = a + st > h ? h : a + st;
    const fb = qOf(F(b));
    if (fa.eq(0n) || fb.eq(0n) || (fa.lt(0n) && fb.gt(0n)) || (fa.gt(0n) && fb.lt(0n))) {
      out.push([a, b]);
    }
    a = b;
    fa = fb;
  }
  return out;
}

function bisectRoot(F, lo, hi) {
  let a = BigInt(lo);
  let b = BigInt(hi);
  let fa = qOf(F(a));
  if (fa.eq(0n)) return a;
  let fb = qOf(F(b));
  if (fb.eq(0n)) return b;
  while (b - a > 1n) {
    const mid = floorDiv(a + b, 2n);
    const fm = qOf(F(mid));
    if (fm.eq(0n)) return mid;
    if ((fa.lt(0n) && fm.lt(0n)) || (fa.gt(0n) && fm.gt(0n))) {
      a = mid;
      fa = fm;
    } else {
      b = mid;
      fb = fm;
    }
  }
  return a;
}

const rootsIn = (F, lo, hi, step) => bracketSignChange(F, lo, hi, step).map(([a, b]) => bisectRoot(F, a, b));

const signedHalfTurn = (a) => {
  const x = qOf(a).mod(N);
  return x.gt(HALF) ? x.sub(N) : x;
};

// ── Vikṣepa (SS 1.68-70, 2.56-57) & Bhukti (SS 2.47-49) ───────────────────────
const PARAMA_VIKSHEPA_KALA = Object.freeze({ candra: 270n, mangala: 90n, budha: 120n, guru: 60n, shukra: 120n, shani: 120n });
const PARAMA_VIKSHEPA = Object.freeze(Object.fromEntries(Object.entries(PARAMA_VIKSHEPA_KALA).map(([b, v]) => [b, v * KALA])));
const NODES = Object.freeze(['rahu', 'ketu']);
const NO_SHARA = Object.freeze(['surya', ...NODES]);
const SHARA_OUTER = Object.freeze(['mangala', 'guru', 'shani']);
const SHARA_INNER = Object.freeze(['budha', 'shukra']);

const KENDRA_PATHA_RULE =
  "patha SS 2.56 'kujarkigurupatanam grahavac chighrajam phalam / vamam tritiyakam mandam budhabhargavayoh phalam' + SS 2.57";
const KENDRA_MUKHYA_RULE =
  'engine reading: kendra = manda-spashta - own pata for all five tara-grahas';

function pataOf(ps, body, t) {
  if (body === 'candra') return pata(ps, 'candra', t);
  if (['mangala', 'budha', 'guru', 'shukra', 'shani'].includes(body)) return pata(ps, body, t);
  throw new RangeError(`${body} has no node of its own`);
}

function shara(ps, body, lon, t, karna = null) {
  if (NO_SHARA.includes(body)) return Q(0n);
  const kendra = qOf(lon).sub(pataOf(ps, body, t)).mod(N);
  const divisor = body === 'candra' || karna === null ? qOf(R) : qOf(BigInt(karna));
  return qOf(PARAMA_VIKSHEPA[body]).mul(jya(kendra)).div(divisor);
}

function pataKendraPatha(ps, body, t, sp = null) {
  if (!SHARA_OUTER.includes(body) && !SHARA_INNER.includes(body)) {
    throw new RangeError(`${body}: the SS 2.56 kendra is a rule of the five tara-grahas`);
  }
  const sg = sp === null ? spashtaGraha(ps, body, t) : sp;
  const p = pataOf(ps, body, t);
  if (SHARA_OUTER.includes(body)) {
    const phala = signedHalfTurn(sg.spashta.sub(sg.manda_spashta));
    const pataS = p.add(phala).mod(N);
    return {
      kendra_spanda: sg.spashta.sub(pataS).mod(N),
      pata_sphuta_spanda: pataS,
      phala_on_pata_spanda: phala,
      how: 'spashta - (pata + whole sighra phala)',
    };
  }
  const phala = signedHalfTurn(sg.manda_spashta.sub(sg.mean));
  const pataS = p.sub(phala).mod(N);
  return {
    kendra_spanda: meanLongitude(ps, `${body}_sighra`, t).sub(pataS).mod(N),
    pata_sphuta_spanda: pataS,
    phala_on_pata_spanda: phala,
    how: 'sighrocca - (pata - third manda phala)',
  };
}

function sharaReport(ps, body, t) {
  if (NO_SHARA.includes(body)) {
    return { body, shara_spanda: Q(0n), rule: 'node or Sun: shara 0 (SS 2.57 form)', pramana: 'patha' };
  }
  const sp = spashtaGraha(ps, body, t);
  const pramana = 'patha (form) + ganita; parama value SS 1.68-70';
  if (body === 'candra') {
    const s = shara(ps, body, sp.spashta, t);
    return {
      body, t: BigInt(t), pata_spanda: pataOf(ps, body, t), shara_spanda: s, shara_kala: s.div(KALA),
      rule: 'parama x jya(candra - rahu) / R; SS 2.57', pramana,
    };
  }
  const karna = sp.sighra_karna_spanda;
  const pk = pataKendraPatha(ps, body, t, sp);
  const s = qOf(PARAMA_VIKSHEPA[body]).mul(jya(pk.kendra_spanda)).div(qOf(BigInt(karna)));
  const oldK = sp.manda_spashta.sub(pataOf(ps, body, t)).mod(N);
  const old = shara(ps, body, sp.manda_spashta, t, karna);
  return {
    body, t: BigInt(t), pata_spanda: pataOf(ps, body, t), shara_spanda: s, shara_kala: s.div(KALA),
    rule: `parama x jya(kendra) / sighra-karna; kendra = ${pk.how} (SS 2.56-57)`,
    pramana, tier: 'पाठ',
    kendra_spanda: pk.kendra_spanda, pata_sphuta_spanda: pk.pata_sphuta_spanda,
    phala_on_pata_spanda: pk.phala_on_pata_spanda, kendra_pramana: KENDRA_PATHA_RULE,
    mukhya: { tier: 'मुख्य', kendra_spanda: oldK, shara_spanda: old, shara_kala: old.div(KALA), rule: KENDRA_MUKHYA_RULE },
  };
}

function dailyMotionAntara(ps, body, t) {
  const Dsav = savanaDaySpanda(ps);
  const a = truePlace(ps, body, t);
  const b = truePlace(ps, body, qTrunc(qOf(BigInt(t)).add(Dsav)));
  const d = b.sub(a).mod(N);
  return d.gt(HALF) ? d.sub(N) : d;
}

function sphutaBhukti(ps, body, t) {
  if (body !== 'surya' && body !== 'candra') {
    throw new RangeError('sphutaBhukti: Sun and Moon only (SS 2.47-49); planets use dailyMotion');
  }
  const T = BigInt(t);
  const Dsav = savanaDaySpanda(ps);
  const m = meanLongitude(ps, body, T);
  const u0 = ucca(ps, body, T);
  const u1 = ucca(ps, body, T + 1n);
  let uccaRate = qOf(u1).sub(u0).mod(N);
  if (uccaRate.gt(HALF)) uccaRate = uccaRate.sub(N);
  const meanRate = rate(ps, body);
  const kendra = m.sub(u0).mod(N);
  const x = kendra.mod(HALF);
  const bhuja = x.gt(QUARTER) ? qOf(HALF).sub(x) : x;
  let i = Number(bhuja.div(STEP).floor());
  if (i > 23) i = 23;
  const dorjyantara = JYA_TABLE[i + 1] - JYA_TABLE[i];
  const p = paridhiAt(kendra, ps.paridhiManda[body]);
  const phala = meanRate.sub(uccaRate).abs().mul(Q(dorjyantara, 225n)).mul(p).div(360n);
  const dhana = kendra.gte(QUARTER) && kendra.lt(3n * QUARTER);
  return (dhana ? meanRate.add(phala) : meanRate.sub(phala)).mul(Dsav);
}

function dailyMotion(ps, body, t) {
  return body === 'surya' || body === 'candra' ? sphutaBhukti(ps, body, t) : dailyMotionAntara(ps, body, t);
}

function meanDailyMotion(ps, body) {
  const key = body === 'budha' || body === 'shukra' ? 'surya' : body;
  return rate(ps, key).mul(savanaDaySpanda(ps));
}

// ── SS 4.1-5 / AB Stanza 5-7 Discs & Kakṣyās ────────────────────────────────
const BIMBA_YOJANA = Object.freeze({ surya: 6500n, candra: 480n });
const BHU_VYASA_YOJANA = 1600n;
const MOON_ORBIT_YOJANA_PER_KALA = 15n;
const SUN_ORBIT_YOJANA_PER_KALA = Q(6500n).div(Q(65n, 2n)); // 200
const TITHI = 15n;
const CLARK_FILE = 'sources/aryabhatiya-clark-1930/archive-TheAryabhatiyaOfAryabhata_djvu.txt';
const LABEL_SS_RULE_AB = 'SS rule applied to AB set';
const BIMBA_SET = Object.freeze({
  SS: Object.freeze({
    surya: 6500n, candra: 480n, bhu: 1600n, candra_yojana_per_kala: 15n,
    pramana: 'patha SS 4.1 (Sun 6,500, Moon 480 yojana), SS 1.59 (Earth 1,600), SS 4.3b tithyapta 15',
  }),
  AB: Object.freeze({
    surya: 4410n, candra: 315n, bhu: 1050n, candra_yojana_per_kala: 10n,
    pramana: `patha Aryabhatiya, Clark 1930 stanza 5 (= Gitika 7): Earth 1,050, Sun 4,410, Moon 315 yojana (${CLARK_FILE}:1941-1943); 10 yojana per kala`,
  }),
});
const AB_PLANET_VISHKAMBHA_FRACTION = Object.freeze({
  shukra: Q(1n, 5n), guru: Q(1n, 10n), budha: Q(1n, 15n), shani: Q(1n, 20n), mangala: Q(1n, 25n),
});
const AB_PLANET_PIN = `${CLARK_FILE}:1944-1946 (stanza 5: Venus, Jupiter, Mercury, Saturn, Mars = 1/5, 1/10, 1/15, 1/20, 1/25 of the Moon)`;

function bimbaSet(ps) {
  const b = BIMBA_SET[ps.key];
  if (!b) throw new RangeError(`aryabhatiya: no disc numbers for parameter set ${ps.key}`);
  return b;
}

const BHUKTI_READINGS = Object.freeze({ patha: dailyMotion, antara: dailyMotionAntara });
function bhuktiRatio(ps, body, t, bhukti = 'patha') {
  const f = BHUKTI_READINGS[bhukti];
  if (!f) throw new RangeError(`unknown bhukti reading: ${bhukti}`);
  return f(ps, body, t).div(meanDailyMotion(ps, body));
}

function suryaBimbaKalaPatha(ps, t, bhukti = 'patha') {
  const bs = bimbaSet(ps);
  const y = qOf(bs.surya).mul(bhuktiRatio(ps, 'surya', t, bhukti));
  return y.mul(Q(ps.bh.surya, ps.bh.candra)).div(bs.candra_yojana_per_kala);
}

function bimbaKala(ps, body, t, bhukti = 'patha') {
  if (body === 'candra') {
    const bs = bimbaSet(ps);
    return qOf(bs.candra).mul(bhuktiRatio(ps, body, t, bhukti)).div(bs.candra_yojana_per_kala);
  }
  if (body !== 'surya') throw new RangeError('bimbaKala: surya or candra');
  if (ps.key !== 'SS') return suryaBimbaKalaPatha(ps, t, bhukti);
  return qOf(BIMBA_YOJANA.surya).mul(bhuktiRatio(ps, body, t, bhukti)).div(SUN_ORBIT_YOJANA_PER_KALA);
}

function bimbaKalaPatha(ps, body, t, bhukti = 'patha') {
  return body === 'surya' ? suryaBimbaKalaPatha(ps, t, bhukti) : bimbaKala(ps, body, t, bhukti);
}

function suryaDiscPramana(ps) {
  if (ps.key === 'SS') {
    return {
      patha: 'पाठ: patha SS 4.2b + 4.3b + ganita',
      mukhya: 'मुख्य: svami-parampara (Pardeep Sehrawat): 6500 yojana = 32;30 kala (/ 200)',
    };
  }
  return {
    patha: `पाठ: ${BIMBA_SET[ps.key].pramana}; bhukti SS 2.47-49 and SS 4.2a: ${LABEL_SS_RULE_AB}`,
    mukhya: `मुख्य = पाठ for the ${ps.key} set`,
  };
}

const KAKSHA_YOJANA = Object.freeze({
  candra: 324000n, budha_sighra: 1043209n, shukra_sighra: 2664637n, surya: 4331500n,
  mangala: 8146909n, candra_ucca: 38328484n, guru: 51375764n, rahu: 80572864n,
  shani: 127668255n, bha: 259890012n, brahmanda: 18712080864000000n, budha: 4331500n, shukra: 4331500n,
});
const BHA_KAKSHA_12_80 = KAKSHA_YOJANA.surya * 60n;
const SURYA_YOJANA_BOTH = Object.freeze({
  patha: Object.freeze({ yojana: KAKSHA_YOJANA.surya, quantity: "kaksha = circumference of the Sun's orbit", pramana: 'patha SS 12.86 (ED:5806-5807)' }),
  svami: Object.freeze({ yojana: 18562917n, yojana_km: 8n, quantity: 'measured Earth-Sun distance (8-km yojana)', pramana: 'svami-parampara (Pardeep Sehrawat) · drik-measured' }),
  note: 'different quantities (orbit circumference in SS yojana vs distance in 8-km yojana); not compared',
});

module.exports = Object.freeze({
  N, HALF, QUARTER, RASHI, AMSHA, KALA, VIKALA, NADI, R, STEP, JYA_TABLE, JYA_EPS, SHANKU,
  qOf, bigAbs, posMod, floorDiv, qTrunc, qClamp, sqrtFloor, signedHalfTurn,
  jya, kotijya, dhanus,
  PARIDHI_MANDA, PARIDHI_SIGHRA, SPHUTA_SS, SPHUTA_AB,
  AB_PARIDHI_UNIT, AB_MANDA_ODD, AB_MANDA_EVEN, AB_SIGHRA_ODD, AB_SIGHRA_EVEN,
  AB_PARIDHI_READINGS, abParidhi, AB_UCCA_DEG, AB_PATA_DEG, AB_MANDA, AB_SIGHRA,
  PARAM_SETS, withParidhiReading,
  MANVANTARA_YEARS, KALPA_YEARS, ELAPSED_AT_KALI_YEARS, ELAPSED_MAHAYUGA, ELAPSED_KALPA, KALPA_REV,
  nakDays, savanaDaySpanda, epochOffset, rate, dhruvaMahayugaBody, dhruvaKalpaBody, kalpaRate,
  meanLongitude, ucca, pata, ayanamsha,
  paridhiAt, mandaPhala, karnaSquare, defaultSighrocca, sighraPhala,
  GRAHA_NODES, NODE_PRAMANA, SPASHTA_PRAMANA_SURYA_CANDRA, SPASHTA_PRAMANA_TARA, SPASHTA_PRAMANA_AB,
  spashtaPramana, nodeSpashta, spashtaGraha, spashtaSurya, spashtaCandra, truePlace, sayanaSun,
  akshakarna, akshajya, lambajya, krantijya, dyujya, dyujyaPatha, charaSpandaPatha, rightAscension, dinamana,
  bracketSignChange, bisectRoot, rootsIn,
  PARAMA_VIKSHEPA_KALA, PARAMA_VIKSHEPA, NODES, NO_SHARA, SHARA_OUTER, SHARA_INNER,
  KENDRA_PATHA_RULE, KENDRA_MUKHYA_RULE, pataOf, shara, pataKendraPatha, sharaReport,
  dailyMotionAntara, sphutaBhukti, dailyMotion, meanDailyMotion,
  BIMBA_YOJANA, BHU_VYASA_YOJANA, MOON_ORBIT_YOJANA_PER_KALA, SUN_ORBIT_YOJANA_PER_KALA, TITHI,
  LABEL_SS_RULE_AB, BIMBA_SET, AB_PLANET_VISHKAMBHA_FRACTION, AB_PLANET_PIN, bimbaSet,
  suryaBimbaKalaPatha, bimbaKala, bimbaKalaPatha, suryaDiscPramana,
  KAKSHA_YOJANA, BHA_KAKSHA_12_80, SURYA_YOJANA_BOTH,
});
