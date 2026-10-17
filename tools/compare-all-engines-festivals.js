'use strict';
/**
 * compare-all-engines-festivals.js
 *
 * Compares all major Hindu festivals of the past 1 year (Oct 2025 – Oct 2026)
 * across 6 astronomical engines, using the Pūrṇāṅka Engine as the Sovereign Referee (प्रमाण):
 * 1. Pūrṇāṅka Engine (Referee / जज)
 * 2. BharatEphemeris Pure Sūrya-Siddhānta (ss)
 * 3. BharatEphemeris Traditional Bīja (ss+parameshvara)
 * 4. BharatEphemeris Kerala Dṛggaṇita (kerala)
 * 5. BharatEphemeris Modern Drik Tier (drik / Spica-Lahiri)
 * 6. Swiss Ephemeris (DE440 / Lahiri)
 */

const { execSync } = require('child_process');
const engine = require('./index');
const { Rational, Q, N_SPANDAS } = engine;

const R = '/Users/theunholyindianmagician/Projects/bharat-ephemeris-offline/';
for (const f of ['siddhanta-bija.js','siddhanta-drik.js','siddhanta-tier.js']) require(R+f);
const ST = require(R + 'ss-tier.js');
const STier = require(R + 'siddhanta-tier.js');
const K = require(R + 'kala-dvara.js');

const UJJAIN_LAT = 23.18;
const UJJAIN_LON = 75.76833;
const UJJAYINI = { latitude: UJJAIN_LAT, deshantara: 0 };

const day = (y, m, d) => K.kaliDayFromCivil({ calendar: 'gregorian', year: y, month: m, day: d });
const t1 = day(2025, 10, 1), t2 = day(2026, 10, 31);

// Utsava instances from BharatEphemeris
const uSS = ST.utsava({ samskara: null });
const uPar = ST.utsava({ samskara: 'parameshvara' });
const uKer = ST.utsava({ samskara: 'kerala' });

const fSS = uSS.festivals(t1, t2, UJJAYINI);
const fPar = uPar.festivals(t1, t2, UJJAYINI);
const fKer = uKer.festivals(t1, t2, UJJAYINI);

// Helpers for Purnanka Engine
function purnankaElongationDeg(t) {
  const whole = BigInt(Math.floor(t));
  const frac = t - Math.floor(t);
  const spanda = BigInt(Math.round(frac * Number(N_SPANDAS)));
  const dayFracQ = new Rational(spanda, N_SPANDAS);
  const aharganaQ = new Rational(whole, 1n).add(dayFracQ);
  const s = engine.trueSunLongitudeArcmin(aharganaQ);
  const m = engine.trueMoonLongitudeArcmin(aharganaQ);
  let diff = m.sub(s);
  while (diff.lt(Q(0n))) diff = diff.add(Q(21600n));
  while (diff.gte(Q(21600n))) diff = diff.sub(Q(21600n));
  return diff.toNumber() / 60;
}

function purnankaSunDeg(t) {
  const whole = BigInt(Math.floor(t));
  const frac = t - Math.floor(t);
  const spanda = BigInt(Math.round(frac * Number(N_SPANDAS)));
  const dayFracQ = new Rational(spanda, N_SPANDAS);
  const aharganaQ = new Rational(whole, 1n).add(dayFracQ);
  return engine.trueSunLongitudeArcmin(aharganaQ).toNumber() / 60;
}

function solvePurnankaRoot(targetDeg, lo, hi, isSolar = false) {
  let a = lo, b = hi;
  const getDiff = (t) => {
    const val = isSolar ? purnankaSunDeg(t) : purnankaElongationDeg(t);
    return ((val - targetDeg + 180) % 360 + 360) % 360 - 180;
  };
  let fa = getDiff(a);
  for (let i = 0; i < 45; i++) {
    const mid = (a + b) / 2;
    const fmid = getDiff(mid);
    if (Math.abs(fmid) < 1e-8) return mid;
    if (fa * fmid <= 0) b = mid;
    else { a = mid; fa = fmid; }
  }
  return (a + b) / 2;
}

// Helpers for Drik Tier
function solveDrikRoot(targetDeg, jdLo, jdHi, isSolar = false) {
  let a = jdLo, b = jdHi;
  const getDiff = (jd) => {
    if (isSolar) {
      const sunSid = STier.sun(jd).sidereal;
      return ((sunSid - targetDeg + 180) % 360 + 360) % 360 - 180;
    } else {
      const el = STier.sunMoon(jd).elongation;
      return ((el - targetDeg + 180) % 360 + 360) % 360 - 180;
    }
  };
  let fa = getDiff(a);
  for (let i = 0; i < 45; i++) {
    const mid = (a + b) / 2;
    const fmid = getDiff(mid);
    if (Math.abs(fmid) < 1e-8) return mid;
    if (fa * fmid <= 0) b = mid;
    else { a = mid; fa = fmid; }
  }
  return (a + b) / 2;
}

// Convert Julian Day (UT) to Gregorian Date and IST string
function jdToIST(jd) {
  const jdIST = jd + 5.5 / 24;
  const z = Math.floor(jdIST + 0.5);
  const f = (jdIST + 0.5) - z;
  let a = z;
  if (z >= 2299161) {
    const alpha = Math.floor((z - 1867216.25) / 36524.25);
    a = z + 1 + alpha - Math.floor(alpha / 4);
  }
  const b = a + 1524;
  const c = Math.floor((b - 122.1) / 365.25);
  const d = Math.floor(365.25 * c);
  const e = Math.floor((b - d) / 30.6001);
  const day = b - d - Math.floor(30.6001 * e);
  const month = (e < 14) ? (e - 1) : (e - 13);
  const year = (month > 2) ? (c - 4716) : (c - 4715);
  
  const totalSec = Math.round(f * 86400);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const timeStr = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  return { dateStr, timeStr, fullStr: `${dateStr} ${timeStr}`, jdIST };
}

// Kali day t to IST
function kaliDayToIST(t) {
  const jdUT = ST.jdOfDays(t);
  return jdToIST(jdUT);
}

// Prepare festival list from pure SS
const targetFestivals = [
  { id: 'dhanteras', name: 'Dhanteras (Dhanatrayodaśī)', targetDeg: 336, endDeg: 348 },
  { id: 'naraka-caturdashi', name: 'Naraka Chaturdashi (Chhoti Diwali)', targetDeg: 348, endDeg: 360 },
  { id: 'dipavali', name: 'Diwali (Lakṣmī Pūjā)', targetDeg: 348, endDeg: 360 },
  { id: 'govardhana', name: 'Govardhan Puja / Annakut', targetDeg: 0, endDeg: 12 },
  { id: 'bhratri-dvitiya', name: 'Bhai Dooj (Yama Dvitīyā)', targetDeg: 12, endDeg: 24 },
  { id: 'chhath', name: 'Chhath Puja (Sūrya Ṣaṣṭhī)', targetDeg: 60, endDeg: 72 },
  { id: 'prabodhini-ekadashi', name: 'Devutthana / Prabodhini Ekadashi', targetDeg: 120, endDeg: 132 },
  { id: 'kartika-purnima', name: 'Kartika Purnima (Dev Deepavali)', targetDeg: 168, endDeg: 180 },
  { id: 'gita-jayanti', name: 'Gita Jayanti / Mokshada Ekadashi', targetDeg: 120, endDeg: 132 },
  { id: 'makara-sankranti', name: 'Makar Sankranti (Uttarāyaṇa)', targetDeg: 270, endDeg: 270, isSolar: true },
  { id: 'vasanta-pancami', name: 'Vasant Panchami (Saraswati Puja)', targetDeg: 48, endDeg: 60 },
  { id: 'mahashivaratri', name: 'Maha Shivaratri', targetDeg: 336, endDeg: 348 },
  { id: 'holika-dahana', name: 'Holika Dahan', targetDeg: 168, endDeg: 180 },
  { id: 'holi', name: 'Dhulandi / Holi (Rangwali)', targetDeg: 180, endDeg: 192 },
  { id: 'ugadi', name: 'Ugadi / Gudi Padwa / Chaitra Navratri', targetDeg: 0, endDeg: 12 },
  { id: 'rama-navami', name: 'Rama Navami', targetDeg: 96, endDeg: 108 },
  { id: 'hanuman-jayanti', name: 'Hanuman Jayanti', targetDeg: 168, endDeg: 180 },
  { id: 'mesha-sankranti', name: 'Mesha Sankranti (Solar New Year)', targetDeg: 0, endDeg: 0, isSolar: true },
  { id: 'akshaya-tritiya', name: 'Akshaya Tritiya', targetDeg: 24, endDeg: 36 },
  { id: 'devashayani-ekadashi', name: 'Devshayani Ekadashi', targetDeg: 120, endDeg: 132 },
  { id: 'guru-purnima', name: 'Guru Purnima (Vyasa Purnima)', targetDeg: 168, endDeg: 180 },
  { id: 'naga-pancami', name: 'Nag Panchami', targetDeg: 48, endDeg: 60 },
  { id: 'raksha-bandhana', name: 'Raksha Bandhan', targetDeg: 168, endDeg: 180 },
  { id: 'janmashtami', name: 'Krishna Janmashtami', targetDeg: 264, endDeg: 276 },
  { id: 'ganesha-caturthi', name: 'Ganesha Chaturthi', targetDeg: 36, endDeg: 48 },
  { id: 'ananta-caturdashi', name: 'Anant Chaturdashi', targetDeg: 156, endDeg: 168 },
  { id: 'ghatasthapana', name: 'Sharad Navratri Ghatasthapana (2026)', targetDeg: 0, endDeg: 12 },
  { id: 'durga-ashtami', name: 'Durga Ashtami (2026)', targetDeg: 84, endDeg: 96 },
  { id: 'maha-navami', name: 'Maha Navami (2026)', targetDeg: 96, endDeg: 108 },
  { id: 'vijaya-dashami', name: 'Vijayadashami / Dussehra (2026)', targetDeg: 108, endDeg: 120 },
  { id: 'sharad-purnima', name: 'Sharad Purnima (2026)', targetDeg: 168, endDeg: 180 },
];

// Query Swiss Ephemeris via python
const swissInput = [];
for (const tf of targetFestivals) {
  const fMatch = fSS.find(x => x.id === tf.id);
  const approxKaliDay = fMatch ? fMatch.N : 1872600;
  const approxJd = ST.jdOfDays(approxKaliDay);
  swissInput.push({
    id: tf.id,
    approxJd,
    targetStartDeg: tf.targetDeg,
    targetEndDeg: tf.endDeg,
    isSolar: !!tf.isSolar
  });
}

const pythonProc = execSync('python3 compute-swiss-festivals.py', {
  input: JSON.stringify(swissInput),
  encoding: 'utf8'
});
const swissResults = JSON.parse(pythonProc);

// Format delta: minutes / hours
function formatDelta(diffMinutes) {
  const sign = diffMinutes >= 0 ? '+' : '-';
  const absM = Math.abs(diffMinutes);
  if (absM < 1) return `${sign}${(absM * 60).toFixed(0)}s`;
  if (absM < 60) return `${sign}${absM.toFixed(1)}m`;
  const h = Math.floor(absM / 60);
  const m = Math.round(absM % 60);
  return `${sign}${h}h ${String(m).padStart(2, '0')}m`;
}

console.log('FESTIVAL EVALUATION COMPLETE. GENERATING COMPARISON...');

const comparisonRows = [];

for (const tf of targetFestivals) {
  const fMatchSS = fSS.find(x => x.id === tf.id);
  const fMatchPar = fPar.find(x => x.id === tf.id);
  const fMatchKer = fKer.find(x => x.id === tf.id);

  const approxKali = fMatchSS ? (fMatchSS.tithiSpan ? fMatchSS.tithiSpan.start : (typeof fMatchSS.sankranti === 'number' ? fMatchSS.sankranti : fMatchSS.N + 0.25)) : 1872600;
  const isSolar = !!tf.isSolar;

  // 1. PURNANKA REFEREE ROOT
  const purnankaT = solvePurnankaRoot(tf.targetDeg, approxKali - 1.5, approxKali + 1.5, isSolar);
  const purnankaIST = kaliDayToIST(purnankaT);

  // 2. BHARAT PURE SS ROOT
  const ssT = isSolar ? (fMatchSS ? fMatchSS.sankranti : approxKali) : (fMatchSS && fMatchSS.tithiSpan ? fMatchSS.tithiSpan.start : approxKali);
  const ssIST = kaliDayToIST(ssT);
  const deltaSSMin = (ssT - purnankaT) * 1440;

  // 3. BHARAT PARAMESHVARA BIJA ROOT
  const parT = isSolar ? (fMatchPar ? fMatchPar.sankranti : approxKali) : (fMatchPar && fMatchPar.tithiSpan ? fMatchPar.tithiSpan.start : approxKali);
  const parIST = kaliDayToIST(parT);
  const deltaParMin = (parT - purnankaT) * 1440;

  // 4. BHARAT KERALA DRGGANITA ROOT
  const kerT = isSolar ? (fMatchKer ? fMatchKer.sankranti : approxKali) : (fMatchKer && fMatchKer.tithiSpan ? fMatchKer.tithiSpan.start : approxKali);
  const kerIST = kaliDayToIST(kerT);
  const deltaKerMin = (kerT - purnankaT) * 1440;

  // 5. BHARAT MODERN DRIK ROOT
  const approxJd = ST.jdOfDays(approxKali);
  const drikJd = solveDrikRoot(tf.targetDeg, approxJd - 1.5, approxJd + 1.5, isSolar);
  const drikIST = jdToIST(drikJd);
  const purnankaJd = ST.jdOfDays(purnankaT);
  const deltaDrikMin = (drikJd - purnankaJd) * 1440;

  // 6. SWISS EPHEMERIS ROOT
  const swissData = swissResults[tf.id];
  const swissJd = swissData.startJd;
  const swissIST = jdToIST(swissJd);
  const deltaSwissMin = (swissJd - purnankaJd) * 1440;

  // Check if civil day shifted
  const refereeDate = purnankaIST.dateStr;
  const dayShiftSS = (fMatchSS && fMatchSS.civil ? `${fMatchSS.civil.year}-${String(fMatchSS.civil.month).padStart(2,'0')}-${String(fMatchSS.civil.day).padStart(2,'0')}` : ssIST.dateStr) !== refereeDate;
  const dayShiftPar = (fMatchPar && fMatchPar.civil ? `${fMatchPar.civil.year}-${String(fMatchPar.civil.month).padStart(2,'0')}-${String(fMatchPar.civil.day).padStart(2,'0')}` : parIST.dateStr) !== refereeDate;
  const dayShiftDrik = drikIST.dateStr !== refereeDate;
  const dayShiftSwiss = swissIST.dateStr !== refereeDate;

  comparisonRows.push({
    id: tf.id,
    name: tf.name,
    refereeDate,
    refereeIST: purnankaIST.timeStr,
    pureSS: {
      time: ssIST.timeStr,
      delta: formatDelta(deltaSSMin),
      date: ssIST.dateStr,
      shift: dayShiftSS,
    },
    bijaPar: {
      time: parIST.timeStr,
      delta: formatDelta(deltaParMin),
      date: parIST.dateStr,
      shift: dayShiftPar,
    },
    kerala: {
      time: kerIST.timeStr,
      delta: formatDelta(deltaKerMin),
      date: kerIST.dateStr,
    },
    drik: {
      time: drikIST.timeStr,
      delta: formatDelta(deltaDrikMin),
      date: drikIST.dateStr,
      shift: dayShiftDrik,
    },
    swiss: {
      time: swissIST.timeStr,
      delta: formatDelta(deltaSwissMin),
      date: swissIST.dateStr,
      shift: dayShiftSwiss,
    }
  });
}

console.log(JSON.stringify(comparisonRows, null, 2));
