'use strict';
/**
 * aside/drik-horizon.js — Drik / Svami-parampara horizon depression, site palabha, and JD/IST/spanda time bridge.
 *
 * Pramana: आधुनिक / ऐतिहासिक (AS-03 — comparison only; never alters canonical patha sunrise or sites).
 * Svami-parampara (Pardeep Sehrawat):
 *   Sun  h0 = -50' (upper limb: -34' refraction - 16' semi-diameter)
 *   Moon h0 = -34' - 16' + HP
 * Anchor imported strictly from ../yantra/meridian.js (KALI_JD0, MERIDIAN_DEG, UJJAYINI_LAT_DEG).
 */

const MERIDIAN = require('../yantra/meridian.js');
const Lattice = require('../yantra/spanda-lattice.js');
const Aryabhatiya = require('../yantra/patha/aryabhatiya.js');
const SSChaya = require('../yantra/patha/ss-chaya.js');
const JyaSukshma = require('../yantra/patha/jya-sukshma.js');

const { Q, Rational } = Lattice;
const SS = Aryabhatiya.PARAM_SETS.SS;
const N = Aryabhatiya.N;
const KALA = Aryabhatiya.KALA;
const AMSHA = Aryabhatiya.AMSHA;
const R = Q(Aryabhatiya.R, 1n);

const PRAMANA = 'आधुनिक / ऐतिहासिक (AS-03) + svami-parampara (Pardeep Sehrawat); comparison only, never served';
const UJJAYINI_LON_DEG = Rational.from(MERIDIAN.MERIDIAN_DEG);
const OWNER_UJJAYINI_LAT_DEG = Rational.from(MERIDIAN.UJJAYINI_LAT_DEG);
const JD_0H_UT_EPOCH_DAY = Q(BigInt(Math.round(MERIDIAN.KALI_JD0 * 2)), 2n);
const KALI_EPOCH_JD = JD_0H_UT_EPOCH_DAY.sub(UJJAYINI_LON_DEG.div(360n));
const IST_OFFSET_SECONDS = 19800;

const REFRACTION_KALA = Q(34n, 1n);
const SEMI_DIAMETER_KALA = Q(16n, 1n);
const SUN_H0_KALA = Q(-50n, 1n);
const DRIK_MEAN_HP_KALA = Q(57n, 1n).add(Q(27n, 600n)); // 57'02.7"
const COMMENTARIAL_PALABHA = Q(77n, 15n); // 5;8 angula

function qFromDecimalStringOrNumber(val) {
  if (val instanceof Rational) return val;
  if (typeof val === 'bigint') return Q(val, 1n);
  if (typeof val === 'number') return Rational.from(val);
  if (typeof val === 'string') {
    const s = val.trim();
    if (!s.includes('.')) return Q(BigInt(s), 1n);
    const neg = s.startsWith('-');
    const body = neg ? s.slice(1) : s;
    const [ip, fp] = body.split('.');
    const den = 10n ** BigInt(fp.length);
    const num = BigInt(ip || '0') * den + BigInt(fp || '0');
    return Q(neg ? -num : num, den);
  }
  return Rational.from(val);
}

// --- Gregorian JDN / IST / Spanda aside bridge ---
function jdnGregorian(y, m, d) {
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
}

function gregorianFromJdn(j) {
  const a = j + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  return [
    100 * b + d - 4800 + Math.floor(m / 10),
    m + 3 - 12 * Math.floor(m / 10),
    e - Math.floor((153 * m + 2) / 5) + 1,
  ];
}

function jdToSpanda(jdUt, ps = SS) {
  const days = Rational.from(jdUt).sub(KALI_EPOCH_JD);
  return days.mul(Q(N * (ps.savana + ps.bh.surya), ps.savana));
}

function spandaToJd(t, ps = SS) {
  return KALI_EPOCH_JD.add(Rational.from(t).mul(Q(ps.savana, N * (ps.savana + ps.bh.surya))));
}

function istToJd(y, mo, d, h, mi, s = 0) {
  return Q(BigInt(jdnGregorian(y, mo, d)), 1n)
    .sub(Q(1n, 2n))
    .add(Q(BigInt(h * 3600 + mi * 60 + s - IST_OFFSET_SECONDS), 86400n));
}

function istToSpanda(y, mo, d, h, mi, s = 0, ps = SS) {
  return jdToSpanda(istToJd(y, mo, d, h, mi, s), ps).floor();
}

function spandaToIst(t, ps = SS) {
  const jd = spandaToJd(t, ps).add(Q(BigInt(IST_OFFSET_SECONDS), 86400n)).add(Q(1n, 2n));
  const secTotal = jd.mul(86400n).round();
  const qDay = secTotal >= 0n ? secTotal / 86400n : -((-secTotal + 86399n) / 86400n);
  const sec = Number(secTotal - qDay * 86400n);
  const [y, m, d] = gregorianFromJdn(Number(qDay));
  const pad = (n) => String(n).padStart(2, '0');
  return `${String(y).padStart(4, '0')}-${pad(m)}-${pad(d)} ${pad(Math.floor(sec / 3600))}:${pad(Math.floor(sec / 60) % 60)}:${pad(sec % 60)} IST`;
}

// --- Site palabha / deshantara conversions (aside only) ---
function palabhaOfLatitude(latDeg, mode = 'table') {
  const a = qFromDecimalStringOrNumber(latDeg).mul(AMSHA);
  return Q(12n, 1n)
    .mul(JyaSukshma.jyaSukshma(a, mode))
    .div(JyaSukshma.jyaSukshma(a.add(Aryabhatiya.QUARTER), mode));
}

function latitudeOfPalabha(p) {
  const ak = Aryabhatiya.akshajya(qFromDecimalStringOrNumber(p));
  return Aryabhatiya.dhanus(ak).div(AMSHA);
}

function siteOf(name, latDeg, lonDeg, mode = 'table') {
  const latQ = qFromDecimalStringOrNumber(latDeg);
  const lonQ = qFromDecimalStringOrNumber(lonDeg);
  const p = palabhaOfLatitude(latQ, mode);
  const bhuParidhi = Q(Math.round(SSChaya.BHU_PARIDHI || 4967), 1n);
  const lj = Aryabhatiya.lambajya(p);
  const circum = bhuParidhi.mul(lj).div(R);
  const deshantaraDeg = lonQ.sub(UJJAYINI_LON_DEG);
  const deshantaraYojana = deshantaraDeg.div(360n).mul(circum);
  return Object.freeze({
    name,
    latitude: latQ.toNumber(),
    longitude: lonQ.toNumber(),
    deshantara: deshantaraDeg.toNumber(),
    palabhaAngula: p,
    palabha: p.toNumber(),
    deshantaraYojana,
    mode,
    note: `aside: lat ${latDeg} lon ${lonDeg} (drik input), palabha by 12 x tan on jya table (${mode})`,
  });
}

function toAngulaVyangula(p) {
  const pq = qFromDecimalStringOrNumber(p);
  const a = pq.floor();
  const v = pq.sub(Q(a, 1n)).mul(60n).toNumber();
  return `${a};${v.toFixed(4)}`;
}

function ujjayiniCompare() {
  const out = {
    ownerLatitudeDeg: OWNER_UJJAYINI_LAT_DEG,
    ownerPramana: 'svami-parampara (Pardeep Sehrawat)',
    commentarialPalabha: COMMENTARIAL_PALABHA,
    commentarialPramana: 'patha (commentarial 5;8)',
    latitudeImpliedBy5_8Deg: latitudeOfPalabha(COMMENTARIAL_PALABHA),
  };
  for (const mode of ['table', 'quadratic', 'madhava']) {
    out[`ownerPalabha_${mode}`] = palabhaOfLatitude(OWNER_UJJAYINI_LAT_DEG, mode);
  }
  out.differenceTableMinus5_8Vyangula = out.ownerPalabha_table.sub(COMMENTARIAL_PALABHA).mul(60n);
  return out;
}

// --- Horizon depression rules ---
function moonH0Kala(hpKala) {
  return REFRACTION_KALA.neg().sub(SEMI_DIAMETER_KALA).add(qFromDecimalStringOrNumber(hpKala));
}

function moonHpKala(t, ps = SS) {
  const candraDaily = Aryabhatiya.dailyMotion(ps, 'candra', t);
  const candraMean = Aryabhatiya.meanDailyMotion(ps, 'candra');
  const ratio = candraDaily.div(candraMean);
  const earthRadiusYojana = Q(Aryabhatiya.BHU_VYASA_YOJANA, 2n);
  return {
    hpYojanaFormKala: earthRadiusYojana.div(Aryabhatiya.MOON_ORBIT_YOJANA_PER_KALA).mul(ratio),
    hpGatiBy15Kala: candraDaily.div(KALA).div(15n),
    hpDrikMeanKala: DRIK_MEAN_HP_KALA,
  };
}

function halfDayArc(h0Kala, palabha, sayanaLon) {
  const pQ = qFromDecimalStringOrNumber(palabha);
  const lamQ = qFromDecimalStringOrNumber(sayanaLon);
  const h0Q = qFromDecimalStringOrNumber(h0Kala);
  const aj = Aryabhatiya.akshajya(pQ);
  const lj = Aryabhatiya.lambajya(pQ);
  const kj = Aryabhatiya.krantijya(lamQ);
  const dj = Aryabhatiya.dyujya(kj);
  const jyaH0 = Aryabhatiya.jya(h0Q.mul(KALA));
  const k = R.mul(jyaH0.mul(R).sub(aj.mul(kj))).div(lj.mul(dj));
  return Q(Aryabhatiya.QUARTER, 1n).sub(Aryabhatiya.dhanus(k));
}

function riseShiftPrana(h0Kala, palabha, sayanaLon) {
  return halfDayArc(h0Kala, palabha, sayanaLon).sub(halfDayArc(Q(0n, 1n), palabha, sayanaLon)).div(KALA);
}

function ujjayiniExamples(tMoon = null, ps = SS) {
  const t = tMoon === null ? istToSpanda(2026, 11, 3, 0, 0, 0, ps) : tMoon;
  const p = COMMENTARIAL_PALABHA;
  const out = {
    place: 'Ujjayini palabha 5;8',
    pramana: PRAMANA,
    sunH0Kala: SUN_H0_KALA,
    sunShiftPranaEquinox: riseShiftPrana(SUN_H0_KALA, p, Q(0n, 1n)),
    sunShiftPranaSummerSolstice: riseShiftPrana(SUN_H0_KALA, p, Q(Aryabhatiya.QUARTER, 1n)),
    sunShiftPranaWinterSolstice: riseShiftPrana(SUN_H0_KALA, p, Q(3n * Aryabhatiya.QUARTER, 1n)),
  };
  const hp = moonHpKala(t, ps);
  Object.assign(out, hp);
  for (const [k, v] of Object.entries(hp)) {
    const h0 = moonH0Kala(v);
    out[`moonH0_${k}`] = h0;
    out[`moonShiftPranaEquinox_${k}`] = riseShiftPrana(h0, p, Q(0n, 1n));
  }
  return out;
}

module.exports = Object.freeze({
  PRAMANA,
  UJJAYINI_LON_DEG,
  OWNER_UJJAYINI_LAT_DEG,
  JD_0H_UT_EPOCH_DAY,
  KALI_EPOCH_JD,
  IST_OFFSET_SECONDS,
  REFRACTION_KALA,
  SEMI_DIAMETER_KALA,
  SUN_H0_KALA,
  DRIK_MEAN_HP_KALA,
  COMMENTARIAL_PALABHA,
  jdnGregorian,
  gregorianFromJdn,
  jdToSpanda,
  spandaToJd,
  istToJd,
  istToSpanda,
  spandaToIst,
  palabhaOfLatitude,
  latitudeOfPalabha,
  siteOf,
  toAngulaVyangula,
  ujjayiniCompare,
  moonH0Kala,
  moonHpKala,
  halfDayArc,
  riseShiftPrana,
  ujjayiniExamples,
});
