'use strict';
/**
 * tiers.js — AS-30 D-TIER 30-item dual-reading registry (पाठ vs मुख्य / स्वामी-परम्परा)
 * and canonical resolution/probe API.
 *
 * प्रमाण: पाठ + स्वामी-परम्परा (Pardeep Sehrawat, D-TIER) + गणित (exact Rational on N = 30^8).
 */

const {
  Rational,
  Q,
  N_SPANDAS,
  SPANDAS_PER_RASHI,
  SPANDAS_PER_ARCMIN,
  SPANDAS_PER_GHATI,
  SPANDAS_PER_PALA,
  SPANDAS_PER_PRANA,
} = require('../spanda-lattice');
const AB = require('./aryabhatiya.js');
const YU = require('./ss-yuti.js');
const PT = require('./ss-pata.js');

const {
  N, HALF, QUARTER, RASHI, AMSHA, KALA, NADI, R, JYA_EPS, SHANKU,
  qOf, posMod, floorDiv, qTrunc, qClamp, signedHalfTurn,
  jya, kotijya, dhanus,
  PARIDHI_MANDA, PARAM_SETS, withParidhiReading,
  savanaDaySpanda, epochOffset, rate, dhruvaMahayugaBody, ayanamsha,
  mandaPhala, nodeSpashta, spashtaGraha, spashtaSurya, spashtaCandra, sayanaSun,
  akshajya, lambajya, krantijya, dyujyaPatha, charaSpandaPatha, rightAscension, dinamana,
  SHARA_OUTER, SHARA_INNER, KENDRA_PATHA_RULE, KENDRA_MUKHYA_RULE, sharaReport,
  dailyMotion, dailyMotionAntara,
  bimbaKala, suryaBimbaKalaReadings, KAKSHA_YOJANA, BHA_KAKSHA_12_80, SURYA_YOJANA_BOTH,
} = AB;

const PRANA = SPANDAS_PER_PRANA;
const DEG = AMSHA;
const TIER_NAMES = Object.freeze(['patha', 'mukhya']);
const TIER_LABEL = Object.freeze({ patha: 'पाठ', mukhya: 'मुख्य (bina-patha)' });
const T_SVAMI = 'स्वामी-परम्परा (Pardeep Sehrawat)';

const ED_FILE = 'surya-siddhanta-purnanka-engine/shastra-patha/editions/surya-siddhanta-full-edition.html';
const SVG_FILE = 'sangraha/svami-ganita/SVAMI-GANITA-SANGRAHA-2026-11-01.md';
const T_PAL = Q(77n, 15n); // Ujjayini commentarial palabha 5;8
const PROBE_SHUKLA_D = Q(11779n, 100n).mul(AMSHA);
const PROBE_UNNATA = Q(1n);
const PROBE_DINARDHA = Q(3n);
const PROBE_YUTI = ['mangala', 'guru', Q(10n * KALA), Q(-5n * KALA), Q(30n), Q(2n), Q(7n, 2n)];

// ── Embedded Rational Helpers for Tier Evaluators ─────────────────────────────
const SHUKLA_PATHA_PRAMANA =
  'पाठ SS 10.9 (ED:4396-4397) + गणित: (Moon - Sun) lipta / 900 x bimba-angula / 12';
const SHUKLA_SVAMI_PRAMANA =
  'स्वामी-परम्परा (Pardeep Sehrawat): 12 x (1 - cos D) / 2 = 6 x utkrama-jya(D) / R, on SS 2.15-22 jya table (R = 3438)';

function foldElongation(d) {
  const e = qOf(d).mod(N);
  return e.lte(HALF) ? e : qOf(N).sub(e);
}
function shuklaAngulaPatha(d, bimbaAngula) {
  return foldElongation(d).div(KALA).div(900n).mul(qOf(bimbaAngula)).div(12n);
}
function shuklaAngulaSvami(d) {
  const utkrama = qOf(R).sub(kotijya(foldElongation(d)));
  return utkrama.mul(6n).div(R);
}
function elongation(ps, t) {
  return spashtaCandra(ps, t).sub(spashtaSurya(ps, t)).mod(N);
}
function sitamshaAngula(ps, t) {
  let e = elongation(ps, t).div(KALA);
  if (e.gt(10800n)) e = Q(21600n).sub(e);
  return qClamp(e.div(900n), Q(0n), Q(12n));
}

const STATION_DEG = Object.freeze({ mangala: 164n, budha: 144n, guru: 130n, shukra: 163n, shani: 115n });
const PRAMANA_VALANA_PATHA = 'पाठ SS 4.24-4.25 (ED:2927-2928, 2939-2940) + गणित on the jya table';
const PRAMANA_VALANA_SVAMI =
  'स्वामी-परम्परा (Pardeep Sehrawat): ayana sinV = sin eps cos lam / cos dec; aksha sinV = sin phi sin H / cos a; eps = 24 deg';

function clampedDhanus(j) {
  const jq = qOf(j);
  if (jq.abs().gt(R)) return [dhanus(jq.gt(0n) ? qOf(R) : qOf(-R)), true];
  return [dhanus(jq), false];
}
const valanaAngula = (arc) => jya(arc).div(KALA).div(70n);

function madhyaLagnaSayanaSimple(ps, t, palabha, deshantara) {
  const dsav = savanaDaySpanda(ps);
  const localMidnight = (k) => Q(k).mul(dsav).sub(qOf(deshantara));
  const VARA_SUNRISE_STEPS = 12;
  const shiftFn = (T) => {
    const m = AB.meanLongitude(ps, 'surya', T);
    const mp = mandaPhala(m, AB.ucca(ps, 'surya', T), ps.paridhiManda.surya);
    const sun = m.add(mp).add(ayanamsha(ps, T)).mod(N);
    return [sun, mp.neg().add(sun.sub(rightAscension(sun)))];
  };
  const sunriseOfDay = (k) => {
    let tt = localMidnight(k).add(dsav.div(4n));
    let prev = null;
    for (let i = 0; i < VARA_SUNRISE_STEPS; i++) {
      const T = tt.floor();
      const [sun, sh] = shiftFn(T);
      const c = charaSpandaPatha(palabha, sun);
      const tNext = localMidnight(k).add(dsav.mul(qOf(QUARTER).sub(c).sub(sh)).div(N));
      if (tNext.floor() === T) return tNext;
      if (prev !== null && tNext.sub(prev).abs().lt(1n)) return tt.add(tNext).div(2n);
      prev = tt;
      tt = tNext;
    }
    return tt;
  };
  const T = qOf(BigInt(t));
  let k = T.add(qOf(deshantara)).sub(QUARTER).div(dsav).floor();
  while (sunriseOfDay(k).gt(T)) k -= 1n;
  while (sunriseOfDay(k + 1n).lte(T)) k += 1n;
  const tRise = sunriseOfDay(k);
  const sunRise = sayanaSun(ps, qTrunc(tRise));
  const base = (() => {
    const x = qOf(sunRise).mod(N);
    let oa = rightAscension(x).sub(charaSpandaPatha(palabha, x)).mod(N);
    while (oa.sub(x).gt(HALF)) oa = oa.sub(N);
    while (x.sub(oa).gt(HALF)) oa = oa.add(N);
    return oa;
  })();
  const target = base.add(Q(BigInt(t)).sub(tRise));
  let lo = qTrunc(sunRise);
  let hi = lo + N;
  while (hi - lo > 1n) {
    const mid = floorDiv(lo + hi, 2n);
    const x = Q(mid).mod(N);
    let oa = rightAscension(x).sub(charaSpandaPatha(palabha, x)).mod(N);
    while (oa.sub(x).gt(HALF)) oa = oa.sub(N);
    while (x.sub(oa).gt(HALF)) oa = oa.add(N);
    while (oa.lt(base.sub(1n))) oa = oa.add(N);
    if (oa.lte(target)) lo = mid;
    else hi = mid;
  }
  const lg = Q(posMod(lo, N));
  const raTarget = rightAscension(lg).sub(charaSpandaPatha(palabha, lg)).sub(QUARTER).mod(N);
  let mlo = 0n;
  let mhi = N;
  while (mhi - mlo > 1n) {
    const mid = floorDiv(mlo + mhi, 2n);
    if (rightAscension(Q(mid)).lte(raTarget)) mlo = mid;
    else mhi = mid;
  }
  return Q(mlo);
}

function valana(ps, t, lon, palabha, deshantara) {
  const p = qOf(palabha);
  const ml = madhyaLagnaSayanaSimple(ps, t, palabha, deshantara);
  const lonS = qOf(lon).add(ayanamsha(ps, t)).mod(N);
  const nata = signedHalfTurn(rightAscension(lonS).sub(rightAscension(ml)));
  const aksha = dhanus(jya(nata).mul(akshajya(p)).div(R));
  const ayana = dhanus(jya(lonS.add(QUARTER)).mul(JYA_EPS).div(R));
  const sphuta = aksha.add(ayana);
  const kj = krantijya(lonS);
  const dy = dyujyaPatha(kj);
  const ayJya = JYA_EPS.mul(kotijya(lonS)).div(dy);
  const [ayArc] = clampedDhanus(ayJya);
  const aj = akshajya(p);
  const lj = lambajya(p);
  const altJya = aj.mul(kj).add(lj.mul(dy).mul(kotijya(nata)).div(R)).div(R);
  const cosAlt = dyujyaPatha(altJya);
  let akArc = null;
  if (!cosAlt.eq(0n)) {
    [akArc] = clampedDhanus(aj.mul(jya(nata)).div(cosAlt));
  }
  const sv = akArc === null ? null : akArc.add(ayArc);
  return {
    valana_angula: valanaAngula(sphuta),
    svami: { valana_angula: sv === null ? null : valanaAngula(sv) },
  };
}

const ANGULA_READINGS = Object.freeze({
  dinardha: [
    "phala = (dinardha + unnata) / dinardha: the edition gloss reads 'dinamadhyardha' as the half-day arc",
    'पाठ: SS 4.26 (ED:2953-2954) in edition gloss reading (ED:2958-2961) + गणित',
  ],
  adhyardha: [
    "phala = 3/2 + unnata / dinardha: 'dinam adhyardham' (1 1/2), second witness & Burgess 1860",
    'itara पाठ-भेद: SS 4.26 second witness (ED:2965) and Burgess 1860 + गणित',
  ],
  dinamadhyardha: [
    "phala = (dinardha / 2 + unnata) / dinardha: 'dina-madhya-ardham' as half of the half-day",
    'भारतीय-सदृश (prior construction), no witness',
  ],
});

function angulaPhala(unnata, dinardha, reading = 'dinardha') {
  if (!(reading in ANGULA_READINGS)) throw new RangeError(`unknown angula reading: ${reading}`);
  if (qOf(dinardha).lte(0n)) throw new RangeError('dinardha must be positive');
  const u = qOf(unnata).div(dinardha);
  if (reading === 'dinamadhyardha') return Q(1n, 2n).add(u);
  if (reading === 'adhyardha') return Q(3n, 2n).add(u);
  return Q(1n).add(u);
}

// ── Stars (SS 8.10-12) ────────────────────────────────────────────────────────
class Candidate {
  constructor(dhruvakaDeg, vikshepaDeg, source) {
    this.dhruvaka = qOf(dhruvakaDeg).mul(DEG);
    this.vikshepa = qOf(vikshepaDeg).mul(DEG);
    this.source = source;
  }
}
const MAHATARA = Object.freeze({
  agastya: [
    new Candidate(90n, -80n, 'patha SS 8.10 (edition v8-10 :3906): end of Mithuna, 80 deg south'),
    new Candidate(80n, -80n, 'owner doc B table (alternate, labelled)'),
    new Candidate(90n, -76n, 'owner doc C (alternate, labelled)'),
  ],
  lubdhaka: [
    new Candidate(80n, -40n, 'patha SS 8.10-11 (v8-10 :3906, v8-11 :3918): 20th deg of Mithuna, 40 deg south'),
    new Candidate(86n, -40n, 'owner doc C (alternate, labelled)'),
  ],
  hutabhuj: [
    new Candidate(52n, 8n, 'patha SS 8.11-12 (v8-11 :3918, v8-12 :3929): 22nd deg of Vrisha, 8 deg north'),
  ],
  brahmahridaya: [
    new Candidate(52n, 30n, 'patha SS 8.11-12 (v8-11 :3918, v8-12 :3929): 22nd deg of Vrisha, 30 deg north'),
    new Candidate(49n, 87n, "owner doc C 'Prajapati/Dhruva' (alternate, labelled)"),
  ],
  abhijit: [
    new Candidate(Q(800n, 3n), 60n, 'owner docs A and C (266;40, +60); NOT PINNED in SS 8.10-12'),
  ],
});

function tierStarValues(patha) {
  const out = {};
  for (const [name, cands] of Object.entries(MAHATARA)) {
    const rows = cands.filter((c) => c.source.startsWith('patha') === patha).map((c) => [c.dhruvaka.div(AMSHA), c.vikshepa.div(AMSHA)]);
    if (rows.length) out[name] = patha ? rows[0] : rows;
  }
  return out;
}

// ── Pitṛ Face & M08 Helpers ───────────────────────────────────────────────────
const TITHI_ARC = 12n * AMSHA;
const tithiIndex = (ps, t) => elongation(ps, t).div(TITHI_ARC).floor();
function prevTithiStart(ps, t, step) {
  const i0 = tithiIndex(ps, t);
  let lo = t - 2n * step;
  let hi = t;
  if (tithiIndex(ps, lo) === i0) throw new Error('prevTithiStart: step too small');
  while (hi - lo > 1n) {
    const mid = floorDiv(lo + hi, 2n);
    if (tithiIndex(ps, mid) === i0) hi = mid;
    else lo = mid;
  }
  return hi;
}
function nextBoundaryTithi(ps, t, step) {
  const s = qOf(step);
  const stepInt = s.n / s.d;
  const idx0 = tithiIndex(ps, t);
  let lo = t;
  let hi = t + 2n * stepInt;
  while (hi - lo > 1n) {
    const mid = floorDiv(lo + hi, 2n);
    if (tithiIndex(ps, mid) === idx0) lo = mid;
    else hi = mid;
  }
  return hi;
}
function trueElongationUnwrapped(ps, t) {
  const off = epochOffset(ps);
  const tt = off ? qOf(BigInt(t)).sub(off) : qOf(BigInt(t));
  const meanU = rate(ps, 'candra').sub(rate(ps, 'surya')).mul(tt)
    .add(dhruvaMahayugaBody(ps, 'candra')).sub(dhruvaMahayugaBody(ps, 'surya'));
  let d = elongation(ps, BigInt(t)).sub(meanU).mod(N);
  if (d.gt(HALF)) d = d.sub(N);
  return meanU.add(d);
}
function pitrFace(ps, t) {
  const phase = trueElongationUnwrapped(ps, t).sub(3n * QUARTER);
  const n = phase.div(N).floor();
  const f = phase.sub(n * N).div(N);
  return {
    pitr_ahoratra: n,
    pitr_dina_ratri: f.lt(Q(1n, 2n)) ? 'dina' : 'ratri',
    pitr_ghati: f.mul(60n),
    pitr_pramana: 'पाठ SS 12.74 + 14.14; midday at amavasya (गणित)',
  };
}
function pitrM08(ps, t) {
  const T = BigInt(t);
  const nakD = AB.nakDays(ps);
  const lunarMonthUnit = Q(N * nakD, ps.bh.candra - ps.bh.surya);
  const tithiUnit = lunarMonthUnit.div(30n);
  const off = epochOffset(ps);
  const ahoratra = (off ? qOf(T).sub(off) : qOf(T)).div(lunarMonthUnit).floor();
  const step = tithiUnit.floor();
  const i = tithiIndex(ps, T);
  const p = i >= 15n ? 15n : 0n;
  let s0 = prevTithiStart(ps, T, step);
  for (let n = 0; n < 31 && tithiIndex(ps, s0) !== p; n++) {
    const sPrev = prevTithiStart(ps, s0, step);
    s0 = sPrev === s0 ? prevTithiStart(ps, s0 - 1n, step) : sPrev;
  }
  const fwd = i >= 15n ? 30n - i : 15n - i;
  let se = T;
  for (let k = 0n; k < fwd; k++) se = nextBoundaryTithi(ps, se, tithiUnit);
  return {
    pitr_ahoratra: ahoratra,
    pitr_dina_ratri: i >= 15n ? 'dina' : 'ratri',
    pitr_ghati: Q(T - s0, se - s0).mul(30n),
    pitr_pramana: `${T_SVAMI} M08 — मुख्य tier`,
  };
}

// ── Miscellaneous Registry Constants ──────────────────────────────────────────
const SAMVATSARA_60 = Object.freeze([
  'Prabhava', 'Vibhava', 'Shukla', 'Pramoda', 'Prajapati', 'Angirasa', 'Shrimukha', 'Bhava',
  'Yuva', 'Dhatri', 'Ishvara', 'Bahudhanya', 'Pramathi', 'Vikrama', 'Vrisha', 'Citrabhanu',
  'Svabhanu', 'Tarana', 'Parthiva', 'Vyaya', 'Sarvajit', 'Sarvadhari', 'Virodhi', 'Vikriti',
  'Khara', 'Nandana', 'Vijaya', 'Jaya', 'Manmatha', 'Durmukhi', 'Hevilambi', 'Vilambi',
  'Vikari', 'Sharvari', 'Plava', 'Shubhakrit', 'Shobhana', 'Krodhi', 'Vishvavasu', 'Parabhava',
  'Plavanga', 'Kilaka', 'Saumya', 'Sadharana', 'Virodhakrit', 'Paridhavi', 'Pramadi', 'Ananda',
  'Rakshasa', 'Nala', 'Pingala', 'Kalayukti', 'Siddharthi', 'Raudra', 'Durmati', 'Dundubhi',
  'Rudhirodgari', 'Raktakshi', 'Krodhana', 'Kshaya',
]);
const SAMV_BS = Object.freeze({
  5: 'Angira', 12: 'Pramadhi', 16: 'Subhanu', 23: 'Vikrita', 29: 'Durmukha', 30: 'Hemalamba',
  35: 'Shobhakrit', 36: 'Shubhakrit', 49: 'Anala', 51: 'Kalayukta', 52: 'Siddhartha', 56: 'Udgari', 58: 'Krodha',
});
const SDIP82_WORD_VALUES = Object.freeze([5n, 4n, 6n, 5n, 5n, 6n, 1n]);
const unitsFirst = (vals) => BigInt([...vals].reverse().map(String).join(''));
const BPHS_46_15_WORDS = Object.freeze(['shad', 'dasha', 'ashva', 'gajendavah', 'nripala', 'navacandrah', 'navacandra', 'naga', 'nakhah']);
const BPHS_46_15_PRINTED = Object.freeze([6n, 10n, 7n, 18n, 16n, 19n, 19n, 7n, 20n]);
const BPHS_46_15_LORDS = Object.freeze(['surya', 'candra', 'mangala', 'rahu', 'guru', 'shani', 'budha', 'ketu', 'shukra']);
const VIMSHOTTARI = Object.freeze([
  ['ketu', 7n], ['shukra', 20n], ['surya', 6n], ['candra', 10n], ['mangala', 7n],
  ['rahu', 18n], ['guru', 16n], ['shani', 19n], ['budha', 17n],
]);
const BAV_CONTRIBUTORS = Object.freeze(['surya', 'candra', 'mangala', 'budha', 'guru', 'shukra', 'shani', 'lagna']);
const BPHS_66_KARANA_CANDRA = Object.freeze([
  ['lagna', 'surya', 'mangala', 'shani', 'shukra'],
  ['lagna', 'budha', 'surya', 'candra', 'shani', 'shukra'],
  ['guru'],
  ['surya', 'shani', 'candra', 'lagna', 'mangala'],
  ['lagna', 'candra', 'guru', 'surya'],
  ['shukra', 'budha', 'guru'],
  ['mangala', 'lagna', 'shani'],
  ['mangala', 'lagna', 'shani', 'shukra', 'candra'],
  ['lagna', 'surya', 'mangala', 'shani', 'budha', 'guru'],
  ['shani'],
  [],
  [...BAV_CONTRIBUTORS],
]);
const BPHS_66_20_COUNT = Object.freeze([5n, 6n, 1n, 5n, 4n, 3n, 3n, 5n, 6n, 1n, 0n, 8n]);

function bavFromKarana(karana) {
  const rows = Object.fromEntries(
    BAV_CONTRIBUTORS.map((b) => [b, [...Array(12).keys()].filter((h) => !karana[h].includes(b)).map((h) => BigInt(h + 1))])
  );
  return { rows, karana_count: karana.map((k) => BigInt(k.length)), total: Object.values(rows).reduce((a, r) => a + BigInt(r.length), 0n) };
}
function bavPhaladipika() {
  const k = BPHS_66_KARANA_CANDRA.map((x) => new Set(x));
  k[8].delete('mangala');
  k[8].add('candra');
  return bavFromKarana(k.map((x) => BAV_CONTRIBUTORS.filter((b) => x.has(b))));
}

const tAbQuad = (reading) => {
  const ps = withParidhiReading(PARAM_SETS.AB, reading);
  const o = {};
  for (const b of ['mangala', 'budha', 'guru', 'shukra', 'shani']) {
    o[`${b}_45`] = mandaPhala(45n * AMSHA, 0n, ps.paridhiManda[b]).div(KALA);
  }
  return o;
};
const tSum = (a) => a.reduce((x, y) => x + y, 0n);

function tPlacePatha(ps, t) {
  const s = sayanaSun(ps, t);
  const dsav = savanaDaySpanda(ps);
  let k = qOf(BigInt(t)).sub(QUARTER).div(dsav).floor();
  const rise = (kk) => {
    let tt = Q(kk).mul(dsav).add(dsav.div(4n));
    for (let i = 0; i < 12; i++) {
      const T = tt.floor();
      const m = AB.meanLongitude(ps, 'surya', T);
      const mp = mandaPhala(m, AB.ucca(ps, 'surya', T), ps.paridhiManda.surya);
      const sun = m.add(mp).add(ayanamsha(ps, T)).mod(N);
      const sh = mp.neg().add(sun.sub(rightAscension(sun)));
      const tn = Q(kk).mul(dsav).add(dsav.mul(qOf(QUARTER).sub(charaSpandaPatha(T_PAL, sun)).sub(sh)).div(N));
      if (tn.floor() === T) return tn;
      tt = tn;
    }
    return tt;
  };
  while (rise(k).gt(BigInt(t))) k -= 1n;
  while (rise(k + 1n).lte(BigInt(t))) k += 1n;
  return { chara_spanda: charaSpandaPatha(T_PAL, s), vara_sunrise_spanda: rise(k).toString() };
}
function tPlaceMukhya(ps, t) {
  const s = sayanaSun(ps, t);
  const kj = krantijya(s);
  const dy = AB.dyujya(kj);
  const c = dhanus(qClamp(T_PAL.mul(kj).div(SHANKU).mul(R).div(dy), qOf(-R), qOf(R)));
  const day = qOf(HALF).add(c.mul(2n));
  return {
    chara_spanda: c,
    dinamana_nadi: day.div(NADI),
    sunrise_after_local_midnight_spanda: qOf(QUARTER).sub(c),
  };
}

// ── AS-30: 30-Item TIERED Registry ────────────────────────────────────────────
const T_CLARK = 'sources/aryabhatiya-clark-1930/archive-TheAryabhatiyaOfAryabhata_djvu.txt';
const T_CODEX_AB = 'editions/aryabhata-full-edition.html';
const T_BS_IYER = 'sources/brihat-samhita-1865-1884/archive-b29353130-iyer-1884_djvu.txt';
const T_BS_KERN = 'sources/brihat-samhita-1865-1884/archive-dli.bengal.10689.6714-kern-1865_djvu.txt';

const TIERED = Object.freeze({
  pitr_face: {
    title: "pitr face (the pitrs' day and night)", default_now: 'patha',
    patha: { pramana: 'पाठ SS 12.74 + 14.14 + गणित: midday at amavasya, from true elongation', pin: 'SS 12.74 ED:5665; SS 14.14 ED:6346', ref: { py: 'nava_mana.pitr_face', js: 'pitrFace' }, at: (ps, t) => pitrFace(ps, t) },
    mukhya: { pramana: `${T_SVAMI} M08: krishna paksha = pitr day, shukla = pitr night`, pin: 'nava_mana.M08_PRAMANA', ref: { py: 'nava_mana.pitr_m08', js: 'pitrM08' }, at: (ps, t) => pitrM08(ps, t) },
    itara: [],
  },
  surya_bimba: {
    title: 'Sun disc (kala)', default_now: 'mukhya',
    patha: { pramana: 'पाठ SS 4.2b + 4.3b + गणित: 6500 x ratio x Sun bhagana / Moon bhagana / 15', pin: 'SS 4.2 ED:2667; SS 4.3 ED:2679', ref: { py: 'bimba.surya_bimba_kala_readings[patha_4_2b]', js: 'suryaBimbaKalaReadings.patha_4_2b' }, at: (ps, t) => suryaBimbaKalaReadings(ps, t).patha_4_2b },
    mukhya: { pramana: `${T_SVAMI}: 6500 yojana = 32;30 kala, so 6500 x ratio / 200`, pin: 'bimba.SUN_ORBIT_YOJANA_PER_KALA = 200', ref: { py: 'bimba.bimba_kala(surya)', js: 'bimbaKala(surya)' }, at: (ps, t) => bimbaKala(ps, 'surya', t) },
    itara: [{ reading: 'patha_4_3a', pramana: 'पाठ SS 4.3a, kaksha SS 12.85-86 + गणित', pin: 'SS 4.3 ED:2679; SS 12.86 ED:5806' }],
  },
  bhukti: {
    title: 'bhukti for the discs (true daily motion, angle-spanda per savana day)', default_now: 'patha',
    patha: { pramana: 'पाठ SS 2.47-49 + गणित: sphuta-bhukti tatkalika at t', pin: 'SS 2.47 ED:1698; 2.48 ED:1710; 2.49 ED:1722', ref: { py: 'bimba.daily_motion', js: 'dailyMotion' }, at: (ps, t) => ({ surya: dailyMotion(ps, 'surya', t), candra: dailyMotion(ps, 'candra', t) }) },
    mukhya: { pramana: 'भारतीय-सदृश (antara reading): true-place difference over savana day from t', pin: 'bimba.daily_motion_antara', ref: { py: 'bimba.daily_motion_antara', js: 'dailyMotionAntara' }, at: (ps, t) => ({ surya: dailyMotionAntara(ps, 'surya', t), candra: dailyMotionAntara(ps, 'candra', t) }) },
    itara: [],
  },
  shuklangula: {
    title: 'shuklangula (lit digits of Moon); probe elongation 117.79 deg, bimba 12 angula', default_now: 'patha',
    patha: { pramana: SHUKLA_PATHA_PRAMANA, pin: 'SS 10.9 ED:4396', ref: { py: 'udaya.shukla_angula_patha', js: 'shuklaAngulaPatha' }, formula: '(Moon - Sun) lipta / 900 x bimba-angula / 12', probe: () => shuklaAngulaPatha(PROBE_SHUKLA_D, 12n) },
    mukhya: { pramana: SHUKLA_SVAMI_PRAMANA, pin: 'udaya.shukla_angula_svami', ref: { py: 'udaya.shukla_angula_svami', js: 'shuklaAngulaSvami' }, formula: '12 x (1 - cos D) / 2 = 6 x utkrama-jya(D) / R', probe: () => shuklaAngulaSvami(PROBE_SHUKLA_D) },
    itara: [],
  },
  valana: {
    title: 'valana angula (Moon at t, Ujjayini)', default_now: 'patha',
    patha: { pramana: PRAMANA_VALANA_PATHA, pin: 'SS 4.24 ED:2927; SS 4.25 ED:2939', ref: { py: 'grahana.valana[valana_angula]', js: 'valana.valana_angula' }, formula: 'aksha arc + ayana arc (alike sum, unlike difference); jya / 70', at: (ps, t) => valana(ps, t, spashtaCandra(ps, t), T_PAL, 0n).valana_angula },
    mukhya: { pramana: PRAMANA_VALANA_SVAMI, pin: 'grahana.valana[svami]', ref: { py: 'grahana.valana[svami][valana_angula]', js: 'valana.svami.valana_angula' }, formula: 'ayana sinV = sin eps cos lam / cos dec; aksha sinV = sin phi sin H / cos a; jya / 70', at: (ps, t) => valana(ps, t, spashtaCandra(ps, t), T_PAL, 0n).svami.valana_angula },
    itara: [],
  },
  phala_4_26: {
    title: 'SS 4.26 phala (divisor of the measures); probe unnata / dinardha = 1/3', default_now: 'patha',
    patha: { pramana: ANGULA_READINGS.dinardha[1], pin: 'SS 4.26 ED:2953-2954 (edition gloss 2958-2961)', ref: { py: 'grahana.angula_phala(dinardha)', js: 'angulaPhala(dinardha)' }, formula: ANGULA_READINGS.dinardha[0], probe: () => angulaPhala(PROBE_UNNATA, PROBE_DINARDHA, 'dinardha') },
    mukhya: { pramana: ANGULA_READINGS.dinamadhyardha[1], pin: 'grahana.ANGULA_READINGS[dinamadhyardha]', ref: { py: 'grahana.angula_phala(dinamadhyardha)', js: 'angulaPhala(dinamadhyardha)' }, formula: ANGULA_READINGS.dinamadhyardha[0], probe: () => angulaPhala(PROBE_UNNATA, PROBE_DINARDHA, 'dinamadhyardha') },
    itara: [{ reading: 'adhyardha', pramana: ANGULA_READINGS.adhyardha[1], pin: 'SS 4.26 second witness ED:2965; Burgess 1860', formula: ANGULA_READINGS.adhyardha[0], probe_value: angulaPhala(PROBE_UNNATA, PROBE_DINARDHA, 'adhyardha') }],
  },
  yuti_bimba: {
    title: "planet discs for yuti (yojana at the Moon's orbit; owner table in vikala at mean karna)", default_now: 'mukhya',
    patha: { pramana: 'पाठ SS 7.13 + SS 7.14 (sphuta = madhya x 2R / (K3 + K4), / 15) + गणित; exact enclosures', pin: 'SS 7.13 ED:3633; SS 7.14 ED:3646-3647', ref: { py: 'yuti.SS_7_13_VISHKAMBHA_YOJANA + bimba_readings', js: 'SS_7_13_VISHKAMBHA_YOJANA + bimbaReadings' }, value: { ...YU.SS_7_13_VISHKAMBHA_YOJANA } },
    mukhya: { pramana: `${T_SVAMI} G07 #11 PLANET_BIMBA_YOJANA and SVG:252 vikala table; both x R / K4`, pin: `yuti.PLANET_BIMBA_YOJANA; ${YU.PIN_SVAMI_YUDDHA}`, ref: { py: 'yuti.PLANET_BIMBA_YOJANA + SVAMI_BIMBA_VIKALA_MADHYA_KARNA', js: 'PLANET_BIMBA_YOJANA + SVAMI_BIMBA_VIKALA_MADHYA_KARNA' }, value: { engine: { ...YU.PLANET_BIMBA_YOJANA }, svami_vikala: { ...YU.SVAMI_BIMBA_VIKALA_MADHYA_KARNA } } },
    itara: [],
  },
  yuti_bheda_jayi: {
    title: "yuti classes and victor; probe mangala-guru, shara +10' / -5', d 30', B 2' / 3.5'", default_now: 'patha',
    patha: { pramana: 'पाठ SS 7.18 + SS 7.19-7.23: northern from shara, sthula from SS 7.14 discs; anu NOT DEFINED; rest दृक्', pin: 'SS 7.18-7.23 ED:3692-3750', ref: { py: 'yuti.yuddha_class_patha + yuti.jayi_patha', js: 'yuddhaClassPatha + jayiPatha' }, probe: () => ({ class: YU.yuddhaClassPatha(PROBE_YUTI[4]), jayi: YU.jayiPatha(PROBE_YUTI[0], PROBE_YUTI[1], PROBE_YUTI[2], PROBE_YUTI[3], PROBE_YUTI[4]) }) },
    mukhya: { pramana: `${T_SVAMI} numeric thresholds and victor (SVG:252-253)`, pin: YU.PIN_SVAMI_YUDDHA, ref: { py: 'yuti.svami_class + yuti.jayi_svami', js: 'svamiClass + jayiSvami' }, probe: () => ({ class: YU.svamiClass(PROBE_YUTI[4], PROBE_YUTI[5], PROBE_YUTI[6], PROBE_YUTI[0], PROBE_YUTI[1]), jayi: YU.jayiSvami(PROBE_YUTI[0], PROBE_YUTI[1], PROBE_YUTI[2], PROBE_YUTI[3], PROBE_YUTI[5], PROBE_YUTI[6]) }) },
    itara: [{ reading: 'engine label before 2026-11-03', pramana: `भारतीय-सदृश: ${YU.YUDDHA_CLASS_OLD_PRAMANA}`, pin: 'yuti.yuddha_class_engine_old', probe_value: YU.yuddhaClassEngineOld(PROBE_YUTI[4], PROBE_YUTI[5].div(2n), PROBE_YUTI[6].div(2n)) }],
  },
  mahapata_sthiti: {
    title: 'mahapata duration (sthityardha, nadika of the savana day)', default_now: 'patha',
    patha: { pramana: 'पाठ SS 11.14 + गणित: 60 x (Sun disc + Moon disc) / 2 / bhukti-antara', pin: 'SS 11.14 ED:4670', ref: { py: 'mahapata.sthityardha', js: 'sthityardha' }, at: (ps, t) => PT.sthityardha(ps, t).sthityardha_nadika_savana },
    mukhya: { pramana: `${T_SVAMI}: 4.25 ghati (total or half)`, pin: PT.PIN_SVAMI_PATA_STHITI, ref: { py: 'mahapata.svami_pata_sthiti', js: 'svamiPataSthiti' }, value: { ghati: PT.SVAMI_PATA_STHITI_GHATI, readings: ['total', 'half'] } },
    itara: [],
  },
  mahatara: {
    title: 'great stars SS 8.10-12 (dhruvaka deg, vikshepa deg, SS frame)', default_now: 'patha',
    patha: { pramana: 'पाठ SS 8.10-12 (pinned)', pin: 'SS 8.10 ED:3905; 8.11 ED:3917; 8.12 ED:3928', ref: { py: 'tara.MAHATARA[candidate 0]', js: 'MAHATARA[candidate 0]' }, value: tierStarValues(true) },
    mukhya: { pramana: `${T_SVAMI}: owner documents A, B, C (labelled alternates); Abhijit NOT PINNED`, pin: 'tara.MAHATARA[candidate >= 1]', ref: { py: 'tara.MAHATARA[owner candidates]', js: 'MAHATARA[owner candidates]' }, value: tierStarValues(false) },
    itara: [],
  },
  nati: {
    title: 'nati (parallax in latitude) form', default_now: 'patha',
    patha: { pramana: 'पाठ SS 5.10 (form) + गणित', pin: 'SS 5.10 ED:3098', ref: { py: 'grahana.parallax[nati_south_spanda]', js: 'parallax.nati_south_spanda' }, formula: 'nati = drikkshepa x (Moon mean motion - Sun mean motion) / (15 x R)' },
    mukhya: { pramana: `${T_SVAMI} (10.1 drk-lambana): value-only formula`, pin: `${SVG_FILE}:240`, ref: { py: 'none', js: 'none' }, formula: "observer vector on Earth's surface; r = madhya / sqrt(gati / madhya-gati)" },
    itara: [],
  },
  surya_yojana: {
    title: 'Sun yojana (two different quantities; not compared)', default_now: 'both',
    patha: { pramana: `${SURYA_YOJANA_BOTH.patha.pramana}: kaksha = circumference of Sun's orbit`, pin: 'SS 12.86 ED:5806', ref: { py: 'bimba.KAKSHA_YOJANA[surya]', js: 'KAKSHA_YOJANA.surya' }, value: KAKSHA_YOJANA.surya },
    mukhya: { pramana: `${T_SVAMI} drk-measured Earth-Sun distance, yojana of 8 km`, pin: 'bimba.SURYA_YOJANA_BOTH[svami]', ref: { py: 'bimba.SURYA_YOJANA_BOTH[svami]', js: 'SURYA_YOJANA_BOTH.svami' }, value: SURYA_YOJANA_BOTH.svami.yojana },
    itara: [],
  },
  bha_kaksha: {
    title: 'bha-kaksha (orbit of the stars, yojana)', default_now: 'patha',
    patha: { pramana: 'पाठ SS 12.89: the 12.89 number', pin: 'SS 12.89 ED:5839', ref: { py: 'bimba.KAKSHA_YOJANA[bha]', js: 'KAKSHA_YOJANA.bha' }, value: KAKSHA_YOJANA.bha },
    mukhya: { pramana: 'गणित from पाठ SS 12.80 (ED:5734): Sun kaksha x 60', pin: 'bimba.BHA_KAKSHA_12_80', ref: { py: 'bimba.BHA_KAKSHA_12_80', js: 'BHA_KAKSHA_12_80' }, value: BHA_KAKSHA_12_80 },
    itara: [],
  },
  ab_quad: {
    title: 'AB-QUAD: where in a quadrant the AB epicycles (Gitika 10-11) apply; probe manda phala at kendra 45 deg', default_now: 'mukhya',
    patha: { pramana: 'पाठ Aryabhatiya Gitika 10-11: odd- and even-quadrant epicycles only; point inside quadrant not stated', pin: `${T_CLARK}:2101, :2107`, ref: { py: 'parameters.ab_paridhi', js: 'abParidhi' }, value: null, formula: 'odd quadrants 7, 3, 7, 4, 14, 7, 9 x 4 1/2' },
    mukhya: { pramana: 'पाठ-टीका (Bhaskara I, MBh IV.38-39): sighra at beginnings, manda at ends', pin: 'aryabhatiya.withParidhiReading(AB, bhaskara)', ref: { py: "parameters.with_paridhi_reading(AB, 'bhaskara')", js: "withParidhiReading(AB, 'bhaskara')" }, probe: () => tAbQuad('bhaskara') },
    itara: [{ reading: 'govinda', pramana: 'पाठ-टीका (Govindasvamin): manda pair reversed', pin: 'aryabhatiya.withParidhiReading(AB, govinda)', probe_value: tAbQuad('govinda') }],
  },
  samv_order: {
    title: 'SAMV-ORDER: the 60 year names where Brihat Samhita 8 and the engine differ', default_now: 'mukhya',
    patha: { pramana: 'पाठ Brihat Samhita 8.27-52: 11 spelling variants and order of 8.41 (Shobhakrit, then Shubhakrit)', pin: `${T_BS_IYER}:4275; ${T_BS_KERN}:8929`, ref: { py: 'tiers.SAMV_BS', js: 'SAMV_BS' }, value: { ...SAMV_BS } },
    mukhya: { pramana: 'भारतीय-सदृश: later calendars list served by the engine', pin: 'SAMVATSARA_60', ref: { py: 'nava_mana.SAMVATSARA_60', js: 'SAMVATSARA_60' }, value: Object.fromEntries(Object.keys(SAMV_BS).map((i) => [i, SAMVATSARA_60[Number(i)]])) },
    itara: [],
  },
  ab_steps: {
    title: 'AB-STEPS: Mercury and Venus true place by three steps or two (Kalakriya 22-24)', default_now: 'mukhya',
    patha: { pramana: 'पाठ Aryabhatiya Kalakriya 22-24: count of steps not fixed in words', pin: `${T_CLARK}:4197, :4207`, ref: { py: 'none', js: 'none' }, value: null, formula: 'count of steps not stated in the words' },
    mukhya: { pramana: 'पाठ-टीका (Parameshvara): the three steps', pin: `${T_CLARK}:4130`, ref: { py: 'graha.spashta_ab', js: 'spashtaGraha(AB)' }, probe: () => spashtaGraha(PARAM_SETS.AB, 'budha', 0n).steps },
    itara: [{ reading: 'two steps', pramana: "दर्शन (Clark 1930's two-process reading)", pin: `${T_CLARK}:4197` }],
  },
  ab_moon_apogee: {
    title: 'AB Moon-apogee revolutions per yuga: printed word and emended reading', default_now: 'mukhya',
    patha: { pramana: "पाठ Aryabhatiya Gitika 4, printed word 'candroccam jushkhidha' = 88,219", pin: `${T_CODEX_AB}:361`, ref: { py: 'none', js: 'none' }, value: 88219n },
    mukhya: { pramana: "पाठ (Clark 1930 reading: 488,219) + गणित decode of 'rjushkhidha' = 488,219", pin: `${T_CLARK}:1657`, ref: { py: 'parameters.AB.bhagana[candra_ucca]', js: 'PARAM_SETS.AB.bh.candra_ucca' }, value: PARAM_SETS.AB.bh.candra_ucca },
    itara: [],
  },
  place_report: {
    title: 'place report / dinamana at Ujjayini: SS 2.60 day-radius + K3 sunrise vs sqrt day-radius and N/4', default_now: 'mukhya',
    patha: { pramana: 'पाठ SS 2.60 + SS 2.61 cara + K3 sunrise + गणित', pin: 'SS 2.60 ED:1864; SS 2.61 ED:1875', ref: { py: 'desha.chara_spanda_patha + vara.vara', js: 'charaSpandaPatha + vara' }, at: tPlacePatha },
    mukhya: { pramana: 'गणित: day-radius sqrt(R^2 - krantijya^2), sunrise = N/4 - cara', pin: 'yantra/desha.py dinamana', ref: { py: 'desha.dinamana', js: 'dinamana' }, at: tPlaceMukhya },
    itara: [],
  },
  d2_rahu: {
    title: 'D2: Rahu default, the mean pata or a true crossing', default_now: 'patha',
    patha: { pramana: 'पाठ SS 1.33 + 1.57 mean pata; SS 2.57 inside SS model', pin: 'SS 1.33 ED:662; 1.57 ED:958; 2.57 ED:1828', ref: { py: 'graha.node_spashta(rahu)', js: 'nodeSpashta(rahu)' }, at: (ps, t) => nodeSpashta(ps, 'rahu', t).spashta },
    mukhya: { pramana: 'दृक् / बीज (not served by core): true node crossing', pin: 'docs/OWNER-DECISION-BRIEF-2026-11-03.md 8.5', ref: { py: 'none', js: 'none' }, value: null, formula: 'node = instant Moon crosses ecliptic' },
    itara: [],
  },
  man_padas: {
    title: "man_padas: height in one's own padas (shadow rows)", default_now: 'none',
    patha: { pramana: 'पाठ: NOT FOUND locally', pin: 'corpus/jyotirmimamsa/readings.json:5', ref: { py: 'none', js: 'none' }, value: null },
    mukhya: { pramana: 'convention (BEO harness): 7 padas', pin: 'yantra/aside/itihasa.py:63', ref: { py: 'none', js: 'none' }, value: 7n },
    itara: [{ reading: 'sensitivity band', pramana: 'convention: 6.5 and 7.5 padas beside 7', pin: 'corpus/jyotirmimamsa/readings.json:5', probe_value: [Q(13n, 2n), Q(15n, 2n)] }],
  },
  sdip82: {
    title: 'SDip-82 ahargana (JM p.33 v.82): printed number vs isu -> 6 reading', default_now: 'patha',
    patha: { pramana: 'पाठ (corpus record): words isu-abdhi-shat-panca-bana-anga-ka, units first', pin: 'corpus/jyotirmimamsa/eclipses.json:36', ref: { py: 'tiers.SDIP82_WORD_VALUES', js: 'SDIP82_WORD_VALUES' }, probe: () => unitsFirst(SDIP82_WORD_VALUES) },
    mukhya: { pramana: 'पाठ-भेद (emendation): isu -> 6', pin: 'docs/VALUES-AND-DECISIONS-2026-11-03.md:98', ref: { py: 'tiers.SDIP82_WORD_VALUES', js: 'SDIP82_WORD_VALUES' }, probe: () => unitsFirst([6n, ...SDIP82_WORD_VALUES.slice(1)]) },
    itara: [{ reading: 'arithmetic candidate', pramana: 'गणित: civil day of nearest true full Moon', pin: 'docs/OWNER-DECISION-BRIEF-2026-11-03.md:45', probe_value: unitsFirst(SDIP82_WORD_VALUES) + 2n }],
  },
  bphs_nava_naga: {
    title: 'BPHS 46.15 Vimshottari years: printed words (122) vs reading naga (120)', default_now: 'mukhya',
    patha: { pramana: 'पाठ BPHS 46.15 printed words (nripala read nripa = 16)', pin: 'corpus/bphs/canon.json:10462', ref: { py: 'tiers.BPHS_46_15_PRINTED', js: 'BPHS_46_15_PRINTED' }, value: { words: [...BPHS_46_15_WORDS], lords: [...BPHS_46_15_LORDS], years: [...BPHS_46_15_PRINTED], sum: tSum(BPHS_46_15_PRINTED) } },
    mukhya: { pramana: 'पाठ-भेद (emendation): second navacandra read naga-candra = 17 (Budha); sum 120', pin: 'yantra/bphs.py VIMSHOTTARI', ref: { py: 'bphs.VIMSHOTTARI', js: 'VIMSHOTTARI' }, value: { years: BPHS_46_15_LORDS.map((b) => VIMSHOTTARI.find(([l]) => l === b)[1]), sum: tSum(VIMSHOTTARI.map(([, y]) => y)) } },
    itara: [],
  },
  shara_kendra: {
    title: 'planet shara kendra (SS 2.56-57): text kendra vs manda-spashta - own pata', default_now: 'patha',
    patha: { pramana: KENDRA_PATHA_RULE, pin: 'SS 2.56 ED:1813-1814; SS 2.57 ED:1828-1829', ref: { py: 'vikshepa.pata_kendra_patha + shara_report', js: 'pataKendraPatha + sharaReport' }, at: (ps, t) => Object.fromEntries([...SHARA_OUTER, ...SHARA_INNER].map((b) => [b, sharaReport(ps, b, t).shara_spanda])) },
    mukhya: { pramana: `भारतीय-सदृश: ${KENDRA_MUKHYA_RULE}`, pin: 'yantra/vikshepa.py shara_report mukhya', ref: { py: 'vikshepa.shara_report mukhya', js: 'sharaReport mukhya' }, at: (ps, t) => Object.fromEntries([...SHARA_OUTER, ...SHARA_INNER].map((b) => [b, sharaReport(ps, b, t).mukhya.shara_spanda])) },
    itara: [],
  },
  d12_frame: {
    title: 'D12: nirayana frame per tier (signed ayanamsha, angle-spanda at t)', default_now: 'patha',
    patha: { pramana: 'पाठ SS 3.9-12 + गणित: 600 turns per mahayuga, 3/10 of bhuja, phase 0 at Kali', pin: 'SS 3.9-12 ED:2089-2127', ref: { py: 'kali_dhruva.ayanamsha', js: 'ayanamsha' }, at: (ps, t) => ayanamsha(ps, t) },
    mukhya: { pramana: `${T_SVAMI} D20 frame 'udaya-bija': libration + owner measured bija`, pin: 'udaya-bija.json:2', ref: { py: 'none', js: 'none' }, value: null, formula: 'A_udaya_bija = A_patha + measured bija' },
    itara: [{ reading: 'D12 as written 2026-10-29', pramana: 'दृक् (comparison only): Citra-paksha on drk vs text tier', pin: 'sangraha/DECISIONS.md:27' }],
  },
  d14_moon_bav: {
    title: "D14: Moon BAV (Moon's own ashtakavarga): bindu houses per contributor", default_now: 'none',
    patha: { pramana: 'पाठ BPHS 66.20-23 (witness-b) + गणित: karana houses inverted to bindus', pin: 'corpus/bphs/witness-b.json:13092-13104', ref: { py: 'tiers.BPHS_66_KARANA_CANDRA', js: 'BPHS_66_KARANA_CANDRA' }, probe: () => bavFromKarana(BPHS_66_KARANA_CANDRA) },
    mukhya: { pramana: 'पाठ (Phaladipika 23 by reference): 9th-house bindu in Moon-from-Mars', pin: 'vedic-ghadi/frontend/lib/ashtakavarga.ts:88', ref: { py: 'tiers._bav_phaladipika', js: 'bavPhaladipika' }, probe: bavPhaladipika },
    itara: [{ reading: 'Varahamihira Jupiter row', pramana: 'पाठ by reference: Moon-from-Jupiter 1,4,7,8,10,11,12', pin: 'vedic-ghadi/frontend/lib/ashtakavarga.ts:92', probe_value: [1n, 4n, 7n, 8n, 10n, 11n, 12n] }],
  },
  ss2_35_shani_paridhi: {
    title: 'EMEND SS 2.35: Saturn manda paridhi at odd-quadrant end = 48', default_now: 'mukhya',
    patha: { pramana: "पाठ SS 2.35 printed word 'gajabdayah' (abda not in sankhya.BHUTA)", pin: 'SS 2.35 ED:1550', ref: { py: 'sankhya.BHUTA', js: 'BHUTA' }, value: null },
    mukhya: { pramana: "पाठ-भेद (emendation): 'gajabdhayah' = 48 = Saturn odd-end manda paridhi", pin: 'PARIDHI_MANDA.shani[1]', ref: { py: 'parameters.PARIDHI_MANDA[shani][1]', js: 'PARIDHI_MANDA.shani[1]' }, value: PARIDHI_MANDA.shani[1] },
    itara: [],
  },
  ss2_53_shukra_kendra: {
    title: 'EMEND SS 2.53: Venus first-station kendra (deg), gunashtibhih = 163', default_now: 'patha',
    patha: { pramana: "पाठ SS 2.53 'gunashtibhih' = 163; Burgess 1860 agrees", pin: 'SS 2.53 ED:1772', ref: { py: 'udaya.STATION_DEG[shukra]', js: 'STATION_DEG.shukra' }, value: STATION_DEG.shukra },
    mukhya: { pramana: `${T_SVAMI} D15 (2026-10-29): 163`, pin: '2-rajata-decisions.md:15', ref: { py: 'udaya.STATION_DEG[shukra]', js: 'STATION_DEG.shukra' }, value: 163n },
    itara: [
      { reading: 'e-text gunashtabhih', pramana: 'पाठ-भेद: guna 3, ashta 8 = 83', pin: 'numbers.json:1256', probe_value: 83n },
      { reading: 'Bhaskara II', pramana: 'पाठ-टीका by reference: 165', pin: '6-trapu-verses.md:167', probe_value: 165n },
    ],
  },
  ss10_9_disc_step: {
    title: 'EMEND SS 10.9 disc step: sphuta shukla x Moon-bimba-angula / 12 vs bimba = 12', default_now: 'mukhya',
    patha: { pramana: 'पाठ SS 10.9: Moon disc in angula is an input (no fixed default)', pin: 'SS 10.9 ED:4396', ref: { py: 'udaya.shukla_angula_patha', js: 'shuklaAngulaPatha' }, value: null, formula: '(Moon - Sun) lipta / 900 x candra-bimba-angula / 12' },
    mukhya: { pramana: 'भारतीय-सदृश: elongation kala / 900 with bimba taken as 12 angula, capped 0..12', pin: 'udaya.sitamsha_angula', ref: { py: 'udaya.sitamsha_angula', js: 'sitamshaAngula' }, at: (ps, t) => sitamshaAngula(ps, t) },
    itara: [],
  },
  pranapada_rate: {
    title: 'pranapada lagna rate past the base (angle-spanda); probe 1 ghati after sunrise', default_now: 'patha',
    patha: { pramana: 'पाठ BPHS 3.72 + गणित: ishta palas / 15 = rashi (4 rashi per ghati)', pin: 'corpus/bphs/canon.json:675, 681', ref: { py: 'bphs.special_lagnas[pranapada_lagna]', js: 'specialLagnas.pranapada_lagna' }, probe: () => Q(60n, 15n).mul(RASHI) },
    mukhya: { pramana: `${T_SVAMI}: pranas / 360 = rashi (1 rashi per ghati)`, pin: 'yantra/bphs.py special_lagnas', ref: { py: 'bphs.special_lagnas[pranapada_lagna_mukhya]', js: 'specialLagnas.pranapada_lagna_mukhya' }, probe: () => Q(NADI / PRANA, 360n).mul(RASHI) },
    itara: [
      { reading: 'edition gloss: palas / 15 = amsha', pramana: 'itara पाठ-भेद: edition ganita reads palas / 15 as amsha', pin: 'parashara-rahasya-full-edition.html:637', ref: { py: 'bphs.rate_amsha', js: 'specialLagnas.rate_amsha' }, probe_value: Q(60n, 15n).mul(AMSHA) },
      { reading: "witness-a 'bhanau': count from 0 of the base sign", pramana: 'itara पाठ-भेद: witness-a counts from 0 of base sign', pin: 'canon.json:681', ref: { py: 'bphs.base_bha_start', js: 'specialLagnas.base_bha_start' }, probe_value: Q(60n, 15n).mul(RASHI) },
    ],
  },
  yuddha_anu: {
    title: "SS 7.19b anu (minute body of graha-yuddha); probe mangala-guru discs 2' and 3.5'", default_now: 'both',
    patha: { pramana: `पाठ: ${YU.ANU_PATHA}`, pin: 'SS 7.19-20 ED:3703-3716', ref: { py: 'yuti.yuddha_text_verdict[verdict_patha]', js: 'yuddhaTextVerdict.verdict_patha' }, value: null },
    mukhya: { pramana: YU.ANU_MUKHYA, pin: 'ED:3722', ref: { py: 'yuti.yuddha_text_verdict[verdict_mukhya]', js: 'yuddhaTextVerdict.verdict_mukhya' }, probe: () => YU.yuddhaTextVerdict(PROBE_YUTI[0], PROBE_YUTI[1], PROBE_YUTI[2], PROBE_YUTI[3], YU.discExact(PROBE_YUTI[5]), YU.discExact(PROBE_YUTI[6])).conditions.anu.mukhya.value },
    itara: [{ reading: 'disc below a stated fraction of the other', pramana: YU.ANU_ITARA, pin: 'API anu_fraction', probe_value: YU.yuddhaTextVerdict(PROBE_YUTI[0], PROBE_YUTI[1], PROBE_YUTI[2], PROBE_YUTI[3], YU.discExact(PROBE_YUTI[5]), YU.discExact(PROBE_YUTI[6]), null, Q(1n, 2n)).conditions.anu.itara.value }],
  },
});

function resolveTierIn(registry, item, tier) {
  if (!TIER_NAMES.includes(tier)) throw new RangeError(`tiers: unknown tier "${tier}" (use patha or mukhya)`);
  const e = registry[item];
  if (!e) throw new RangeError(`tiers: unknown item "${item}"`);
  return { ...e[tier], item, tier, label: TIER_LABEL[tier] };
}
function bothTiersIn(registry, item) {
  const e = registry[item];
  if (!e) throw new RangeError(`tiers: unknown item "${item}"`);
  return {
    item,
    title: e.title,
    default_now: e.default_now,
    patha: resolveTierIn(registry, item, 'patha'),
    mukhya: resolveTierIn(registry, item, 'mukhya'),
    itara: [...(e.itara || [])],
    note: e.note ?? null,
  };
}
const resolveTier = (item, tier) => resolveTierIn(TIERED, item, tier);
const bothTiers = (item) => bothTiersIn(TIERED, item);

function evaluateTier(item, tier, ps = PARAM_SETS.SS, t = null) {
  const r = resolveTier(item, tier);
  if (r.at) {
    if (t === null) throw new Error(`tiers: ${item}/${tier} depends on t`);
    return r.at(ps, BigInt(t));
  }
  if (r.probe) return r.probe();
  return r.value !== undefined ? r.value : r.formula;
}

function tierEnc(x) {
  if (x === null || x === undefined) return 'null';
  if (typeof x === 'boolean') return x ? 'true' : 'false';
  if (typeof x === 'bigint') return x.toString();
  if (x instanceof Rational) return x.toString();
  if (typeof x === 'string') return x;
  if (Array.isArray(x)) return x.map(tierEnc);
  if (typeof x === 'object') {
    const o = {};
    for (const [k, v] of Object.entries(x)) o[k] = tierEnc(v);
    return o;
  }
  throw new TypeError(`tiers: cannot encode ${typeof x}`);
}

function tierRowTier(e) {
  const o = {};
  for (const k of ['pramana', 'pin', 'ref', 'value', 'formula']) if (e[k] !== undefined) o[k] = e[k];
  if (e.probe) o.probe_value = e.probe();
  o.depends_on_t = !!e.at;
  return o;
}

function tierRowsIn(registry) {
  return tierEnc(
    Object.entries(registry).map(([item, e]) => ({
      item,
      title: e.title,
      default_now: e.default_now,
      note: e.note ?? null,
      patha: tierRowTier(e.patha),
      mukhya: tierRowTier(e.mukhya),
      itara: [...(e.itara || [])],
    }))
  );
}
const tierRows = () => tierRowsIn(TIERED);

function tierRowsAt(ps, t) {
  const out = {};
  for (const [item, e] of Object.entries(TIERED)) {
    const r = {};
    for (const tier of TIER_NAMES) if (e[tier].at) r[tier] = e[tier].at(ps, BigInt(t));
    if (Object.keys(r).length) out[item] = r;
  }
  return tierEnc(out);
}

module.exports = Object.freeze({
  ED_FILE,
  SVG_FILE,
  TIER_NAMES,
  TIER_LABEL,
  SAMVATSARA_60,
  SAMV_BS,
  SDIP82_WORD_VALUES,
  BPHS_46_15_WORDS,
  BPHS_46_15_PRINTED,
  BPHS_46_15_LORDS,
  VIMSHOTTARI,
  BAV_CONTRIBUTORS,
  BPHS_66_KARANA_CANDRA,
  BPHS_66_20_COUNT,
  MAHATARA,
  Candidate,
  TIERED,
  bavFromKarana,
  bavPhaladipika,
  resolveTierIn,
  bothTiersIn,
  resolveTier,
  bothTiers,
  evaluateTier,
  tierEnc,
  tierRowsIn,
  tierRows,
  tierRowsAt,
});
