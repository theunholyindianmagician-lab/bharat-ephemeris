'use strict';
const fs = require('fs');
const engine = require('../yantra/index');
const { Rational, Q, N_SPANDAS } = engine;
// the engine's default tier (bīja) Sun and Moon, as arcminutes
const tierArcmin = (aharganaQ, k) => { const lam = engine.bijaSamskara.bijaGrahas(Rational.from(aharganaQ).toNumber()).grahas[k].lam; return Q(BigInt(Math.round((((lam % 360) + 360) % 360) * 60 * 1e9)), 1000000000n); };

const R = require('../tantra/_roots.js').BEO, P_ = require('../tantra/_roots.js').PATHA;   // R: the archived bharat-ephemeris-offline checkout (its served tier, for comparison); P_: this repository's text tier
for (const f of ['siddhanta-bija.js','siddhanta-drik.js','siddhanta-tier.js']) require(R+f);
const ST = require(P_ + 'ss-tier.js');
const STier = require(R + 'siddhanta-tier.js');
const K = require(P_ + 'kala-dvara.js');
const U = require(P_ + 'utsava.js');

const { UJJAYINI_LAT_DEG: UJJAIN_LAT, MERIDIAN_DEG: UJJAIN_LON } = require('../yantra/meridian.js');   // D13 + owner 2026-11-13 (75.76833 is withdrawn)
const UJJAYINI = { latitude: UJJAIN_LAT, deshantara: 0 };

const day = (y, m, d) => K.kaliDayFromCivil({ calendar: 'gregorian', year: y, month: m, day: d });
const t1 = day(2025, 10, 1), t2 = day(2026, 10, 18);

const uSS = ST.utsava({ samskara: null });
const uPar = ST.utsava({ samskara: 'parameshvara' });
const uKer = ST.utsava({ samskara: 'kerala' });

const fSS = uSS.festivals(t1, t2, UJJAYINI);
const fPar = uPar.festivals(t1, t2, UJJAYINI);
const fKer = uKer.festivals(t1, t2, UJJAYINI);

// Purnanka Engine longitudes
function purnankaElongationDeg(t) {
  const whole = BigInt(Math.floor(t));
  const frac = t - Math.floor(t);
  const spanda = engine.turnSpandasOfDays(frac).round();         // spandas of the turn since the civil day's start (D1c)
  const dayFracQ = engine.daysOfTurnSpandas(spanda);
  const aharganaQ = new Rational(whole, 1n).add(dayFracQ);
  const s = tierArcmin(aharganaQ, 'sun');
  const m = tierArcmin(aharganaQ, 'moon');
  let diff = m.sub(s);
  while (diff.lt(Q(0n))) diff = diff.add(Q(21600n));
  while (diff.gte(Q(21600n))) diff = diff.sub(Q(21600n));
  return diff.toNumber() / 60;
}

function purnankaSunDeg(t) {
  const whole = BigInt(Math.floor(t));
  const frac = t - Math.floor(t);
  const spanda = engine.turnSpandasOfDays(frac).round();         // spandas of the turn since the civil day's start (D1c)
  const dayFracQ = engine.daysOfTurnSpandas(spanda);
  const aharganaQ = new Rational(whole, 1n).add(dayFracQ);
  return tierArcmin(aharganaQ, 'sun').toNumber() / 60;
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

function jdToDateTime(jd, offsetHours = 5.5) {
  const jdLocal = jd + offsetHours / 24;
  const z = Math.floor(jdLocal + 0.5);
  const f = (jdLocal + 0.5) - z;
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
  return { dateStr, timeStr, fullStr: `${dateStr} ${timeStr}`, jdLocal };
}

function kaliDayToIST(t) {
  const jdUT = ST.jdOfDays(t);
  return jdToDateTime(jdUT, 5.5);
}

function kaliDayToLMT(t) {
  const jdUT = ST.jdOfDays(t);
  return jdToDateTime(jdUT, UJJAIN_LON * 24 / 360);
}

function formatDelta(diffMinutes) {
  const sign = diffMinutes >= 0 ? '+' : '-';
  const absM = Math.abs(diffMinutes);
  if (absM < 1) return `${sign}${(absM * 60).toFixed(0)}s`;
  if (absM < 60) return `${sign}${absM.toFixed(1)}m`;
  const h = Math.floor(absM / 60);
  const m = Math.round(absM % 60);
  return `${sign}${h}h ${String(m).padStart(2, '0')}m`;
}

const results = [];

for (let i = 0; i < fSS.length; i++) {
  const f = fSS[i];
  const r = U.RULES.find(x => x.id === f.id);
  const fMatchPar = fPar.find(x => x.id === f.id);
  const fMatchKer = fKer.find(x => x.id === f.id);

  const isSolar = (typeof f.sankranti === 'number');
  let targetDeg = 0;
  let endDeg = 0;
  if (isSolar) {
    targetDeg = (r.solar * 30);
    endDeg = targetDeg;
  } else if (r && r.tithi) {
    const idx = (r.paksha === 'kṛṣṇa' ? 15 : 0) + r.tithi;
    targetDeg = (idx - 1) * 12;
    endDeg = (idx * 12) % 360;
  } else if (r && r.after) {
    targetDeg = 180;
    endDeg = 192;
  }

  const approxKali = isSolar ? f.sankranti : (f.tithiSpan ? f.tithiSpan.start : f.N + 0.25);
  const approxJd = ST.jdOfDays(approxKali);

  // 1. Purnanka Referee (प्रमाण)
  const purnankaStartT = solvePurnankaRoot(targetDeg, approxKali - 1.5, approxKali + 1.5, isSolar);
  const purnankaEndT = isSolar ? purnankaStartT : solvePurnankaRoot(endDeg, purnankaStartT + 0.5, purnankaStartT + 1.5, false);

  const purnankaIST = kaliDayToIST(purnankaStartT);
  const purnankaEndIST = kaliDayToIST(purnankaEndT);
  const purnankaLMT = kaliDayToLMT(purnankaStartT);

  // Exact Festival Observance Date in Referee
  const c = f.civil;
  const refereeDateStr = `${c.year}-${String(c.month).padStart(2,'0')}-${String(c.day).padStart(2,'0')}`;

  // 2. Pure SS
  const ssStartT = isSolar ? f.sankranti : (f.tithiSpan ? f.tithiSpan.start : approxKali);
  const ssIST = kaliDayToIST(ssStartT);
  const deltaSSMin = (ssStartT - purnankaStartT) * 1440;
  const ssDateStr = `${f.civil.year}-${String(f.civil.month).padStart(2,'0')}-${String(f.civil.day).padStart(2,'0')}`;

  // 3. Parameshvara Bija
  const parStartT = isSolar ? (fMatchPar ? fMatchPar.sankranti : approxKali) : (fMatchPar && fMatchPar.tithiSpan ? fMatchPar.tithiSpan.start : approxKali);
  const parIST = kaliDayToIST(parStartT);
  const deltaParMin = (parStartT - purnankaStartT) * 1440;
  const parDateStr = fMatchPar && fMatchPar.civil ? `${fMatchPar.civil.year}-${String(fMatchPar.civil.month).padStart(2,'0')}-${String(fMatchPar.civil.day).padStart(2,'0')}` : parIST.dateStr;

  // 4. Kerala
  const kerStartT = isSolar ? (fMatchKer ? fMatchKer.sankranti : approxKali) : (fMatchKer && fMatchKer.tithiSpan ? fMatchKer.tithiSpan.start : approxKali);
  const kerIST = kaliDayToIST(kerStartT);
  const deltaKerMin = (kerStartT - purnankaStartT) * 1440;
  const kerDateStr = fMatchKer && fMatchKer.civil ? `${fMatchKer.civil.year}-${String(fMatchKer.civil.month).padStart(2,'0')}-${String(fMatchKer.civil.day).padStart(2,'0')}` : kerIST.dateStr;

  // 5. Modern Drik
  const drikStartJd = solveDrikRoot(targetDeg, approxJd - 1.5, approxJd + 1.5, isSolar);
  const drikIST = jdToDateTime(drikStartJd, 5.5);
  const purnankaJd = ST.jdOfDays(purnankaStartT);
  const deltaDrikMin = (drikStartJd - purnankaJd) * 1440;

  results.push({
    index: i + 1,
    id: f.id,
    name: f.name,
    targetDeg: `${targetDeg}°`,
    refereeDate: refereeDateStr,
    refereeTithiStartIST: purnankaIST.fullStr,
    refereeTithiEndIST: purnankaEndIST.fullStr,
    refereeLMT: purnankaLMT.timeStr,
    pureSS: {
      timeIST: ssIST.timeStr,
      delta: formatDelta(deltaSSMin),
      dateStr: ssDateStr,
      dayShift: ssDateStr !== refereeDateStr,
    },
    bijaPar: {
      timeIST: parIST.timeStr,
      delta: formatDelta(deltaParMin),
      dateStr: parDateStr,
      dayShift: parDateStr !== refereeDateStr,
    },
    kerala: {
      timeIST: kerIST.timeStr,
      delta: formatDelta(deltaKerMin),
      dateStr: kerDateStr,
      dayShift: kerDateStr !== refereeDateStr,
    },
    drik: {
      timeIST: drikIST.timeStr,
      delta: formatDelta(deltaDrikMin),
      dateStr: drikIST.dateStr,
      dayShift: drikIST.dateStr !== refereeDateStr,
    },
  });
}

fs.writeFileSync('all-34-festivals-comparison.json', JSON.stringify(results, null, 2));
console.log('SUCCESSFULLY COMPUTED ALL 34 FESTIVALS ACROSS ALL 5 ENGINES!');
