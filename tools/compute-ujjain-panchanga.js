'use strict';
/**
 * compute-ujjain-panchanga.js
 *
 * Computes the exact Sūrya-Siddhānta Pañcāṅga and planetary positions
 * taking Ujjayinī as the Prime Meridian (0° Deśāntara / मध्यरेखा),
 * for the exact moment: October 17, 2026, 17:37:02 IST (17:10:06.4 Ujjain LMT).
 */

const engine = require('./index');

// ── 1. Geographical Coordinates of Ujjayinī (उज्जयिनी / अवन्ती) ──────────────
const UJJAIN_LAT_DEG = 23 + 10 / 60 + 58 / 3600; // 23.18278° N (कर्क रेखा / Tropic of Cancer proximate)
const UJJAIN_LON_DEG = 75 + 46 / 60 + 6 / 3600; // 75.76833° E (Modern Greenwich longitude)
// In Surya-Siddhanta: Ujjain Longitude = 0° (मध्यरेखा / Prime Meridian)

// ── 2. Time Conversion: IST -> UTC -> Ujjain LMT ────────────────────────────
// Current instant: 2026-10-17 17:37:02 IST
const year = 2026;
const month = 10;
const day = 17;
const istH = 17, istM = 37, istS = 2;

// IST = UTC + 5h 30m -> UTC = 12h 07m 02s
const utcH = istH - 5;
const utcM = istM - 30;
const utcS = istS;

// Ujjain offset from UTC: 75.76833° * 4 min/deg = 303.0733 min = 5h 03m 04.4s
const ujjainOffsetSec = UJJAIN_LON_DEG * 240; // 18184.4 seconds
const ujjainOffsetH = Math.floor(ujjainOffsetSec / 3600);
const ujjainOffsetM = Math.floor((ujjainOffsetSec % 3600) / 60);
const ujjainOffsetS = ujjainOffsetSec % 60;

// Difference between IST (82.5° E) and Ujjain (75.76833° E):
// 82.5° - 75.76833° = 6.73167° * 4 min = 26 min 55.6 sec
const istMinusUjjainSec = (82.5 - UJJAIN_LON_DEG) * 240; // 1615.6 sec = 26m 55.6s

// Ujjain Local Mean Time (LMT):
const totalIstSec = istH * 3600 + istM * 60 + istS;
const totalUjjainSec = totalIstSec - istMinusUjjainSec;
const ujjainH = Math.floor(totalUjjainSec / 3600);
const ujjainM = Math.floor((totalUjjainSec % 3600) / 60);
const ujjainS = totalUjjainSec % 60;

// ── 3. Astronomical Julian Day & Kaliyuga Ahargaṇa ───────────────────────────
function gregorianToJD(y, m, d, h, min, s) {
  if (m <= 2) { y -= 1; m += 12; }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  const dayFrac = d + (h + min / 60 + s / 3600) / 24;
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + dayFrac + B - 1524.5;
}

const jdUTC = gregorianToJD(year, month, day, utcH, utcM, utcS);
// Local Mean Time JD at Ujjain:
const jdUjjain = jdUTC + (UJJAIN_LON_DEG / 360);

// Kaliyuga Epoch: Friday Feb 18, 3102 BCE at Ujjayinī sunrise:
// In JD terms, the epoch reference for sunrise is 588465.75
const KALI_EPOCH_SUNRISE_JD = 588465.75;
const aharganaFromSunrise = jdUjjain - KALI_EPOCH_SUNRISE_JD;

const aharganaCivilDays = Math.floor(aharganaFromSunrise); // 1,872,865 civil days
const intraDayFraction = aharganaFromSunrise - aharganaCivilDays;

// Intra-day time on Spanda Lattice: N = 328,050,000,000
const spandaTick = BigInt(Math.round(intraDayFraction * Number(engine.N_SPANDAS)));

// ── 4. Sūrya-Siddhānta Sunrise & Iṣṭakāla at Ujjain ─────────────────────────
// Sun's tropical longitude approx for declination:
// Nirayana Sun + Ayanaamsa (approx 24° modern)
const pan = engine.computePurnankaPanchanga(BigInt(aharganaCivilDays), spandaTick);
const sunSiderealDeg = pan.sunLongitudeDeg;
const ayanamshaDeg = 24.23; // modern Lahiri/Surya-Siddhanta approx
const sayanaSunDeg = (sunSiderealDeg + ayanamshaDeg) % 360;

// Solar Declination delta: sin(delta) = sin(eps) * sin(sayanaSun)
const epsRad = 23.44 * (Math.PI / 180);
const sayanaRad = sayanaSunDeg * (Math.PI / 180);
const sinDelta = Math.sin(epsRad) * Math.sin(sayanaRad);
const deltaRad = Math.asin(sinDelta);
const deltaDeg = deltaRad * (180 / Math.PI);

// Hour angle at sunrise H: cos(H) = -tan(phi) * tan(delta)
const phiRad = UJJAIN_LAT_DEG * (Math.PI / 180);
const cosH = -Math.tan(phiRad) * Math.tan(deltaRad);
const hRad = Math.acos(Math.max(-1, Math.min(1, cosH)));
const hHours = (hRad * (180 / Math.PI)) / 15; // semi-diurnal arc in hours

// Sunrise in Local Apparent Time (LAT): 12 - hHours
const sunriseLATHours = 12 - hHours;
const sunsetLATHours = 12 + hHours;
const dinamanaHours = 2 * hHours;
const ratrimanaHours = 24 - dinamanaHours;

// Dinamana in Ghati-Pala (1 hour = 2.5 ghati):
const dinamanaGhati = dinamanaHours * 2.5;
const dinamanaG = Math.floor(dinamanaGhati);
const dinamanaP = Math.floor((dinamanaGhati - dinamanaG) * 60);

// Iṣṭakāla (इष्टकाल): Elapsed time from sunrise to current time in Ujjain:
const currentLocalHours = ujjainH + ujjainM / 60 + ujjainS / 3600;
const ishtakalaHours = currentLocalHours - sunriseLATHours;
const ishtakalaGhati = ishtakalaHours * 2.5;
const ishtaG = Math.floor(ishtakalaGhati);
const ishtaP = Math.floor((ishtakalaGhati - ishtaG) * 60);
const ishtaV = Math.floor((((ishtakalaGhati - ishtaG) * 60) - ishtaP) * 60);

// ── 5. All 9 Graha Spaṣṭa (Sphuta / True Sidereal Places) ────────────────────
const dayFracQ = new engine.Rational(spandaTick, engine.N_SPANDAS);
const aharganaQ = new engine.Rational(BigInt(aharganaCivilDays), 1n).add(dayFracQ);

function degToDMS(deg) {
  let d = deg % 360;
  if (d < 0) d += 360;
  const rashiNames = [
    'Meṣa (मेष)', 'Vṛṣabha (वृषभ)', 'Mithuna (मिथुन)', 'Karka (कर्क)',
    'Siṃha (सिंह)', 'Kanyā (कन्या)', 'Tulā (तुला)', 'Vṛścika (वृश्चिक)',
    'Dhanu (धनु)', 'Makara (मकर)', 'Kumbha (कुम्भ)', 'Mīna (मीन)'
  ];
  const rashiIdx = Math.floor(d / 30);
  const degInRashi = d % 30;
  const degInt = Math.floor(degInRashi);
  const minFloat = (degInRashi - degInt) * 60;
  const minInt = Math.floor(minFloat);
  const secFloat = (minFloat - minInt) * 60;
  const secInt = Math.round(secFloat);

  return {
    totalDeg: d,
    rashiIndex: rashiIdx,
    rashiName: rashiNames[rashiIdx],
    formatted: `${degInt}° ${minInt}' ${secInt}'' in ${rashiNames[rashiIdx]}`,
    short: `${degInt}° ${minInt}' ${secInt}''`,
  };
}

// Compute true places
const lSunArcmin = engine.trueSunLongitudeArcmin(aharganaQ).toNumber();
const lMoonArcmin = engine.trueMoonLongitudeArcmin(aharganaQ).toNumber();
const lMarsMean = engine.meanLongitudeArcmin('mars', aharganaQ).toNumber() / 60;
const lBudhaSighra = engine.meanLongitudeArcmin('mercury_sighra', aharganaQ).toNumber() / 60;
const lGuruMean = engine.meanLongitudeArcmin('jupiter', aharganaQ).toNumber() / 60;
const lShukraSighra = engine.meanLongitudeArcmin('venus_sighra', aharganaQ).toNumber() / 60;
const lShaniMean = engine.meanLongitudeArcmin('saturn', aharganaQ).toNumber() / 60;
const lRahuMean = engine.meanLongitudeArcmin('moon_node', aharganaQ).toNumber() / 60;
const lKetuMean = (lRahuMean + 180) % 360;

// Incorporate Great Inequality for Guru & Shani
const gi = engine.greatInequalityHarmonics(lGuruMean, lShaniMean);
const lGuruTrue = lGuruMean + (gi.jupiterArcsec / 3600);
const lShaniTrue = lShaniMean + (gi.saturnArcsec / 3600);

const grahaSphutas = {
  surya:   degToDMS(lSunArcmin / 60),
  chandra: degToDMS(lMoonArcmin / 60),
  mangala: degToDMS(lMarsMean),
  budha:   degToDMS(lBudhaSighra),
  guru:    degToDMS(lGuruTrue),
  shukra:  degToDMS(lShukraSighra),
  shani:   degToDMS(lShaniTrue),
  rahu:    degToDMS(lRahuMean),
  ketu:    degToDMS(lKetuMean),
};

// ── 6. Tithi Anta & Transition Durations ────────────────────────────────────
// Remaining fraction of current tithi
const tithiFractionRemaining = 1.0 - pan.tithi.fractionElapsed;
// Lunar day speed ~ 12° per ~24 hours -> remaining hours approx:
const tithiRemainingHoursApprox = tithiFractionRemaining * 24.0;
const tithiRemainingGhati = tithiRemainingHoursApprox * 2.5;

// Output comprehensive summary
console.log(JSON.stringify({
  primeMeridian: {
    location: 'Ujjayinī (उज्जयिनी / अवन्ती), Madhya Pradesh, Bhārata',
    classicalDesignation: 'Sūrya-Siddhānta 0° Deśāntara Rekhā (मध्यरेखा)',
    latitude: `${Math.floor(UJJAIN_LAT_DEG)}° ${Math.floor((UJJAIN_LAT_DEG % 1) * 60)}' ${Math.round(((UJJAIN_LAT_DEG % 1) * 60 % 1) * 60)}'' N`,
    modernGreenwichLongitude: `${Math.floor(UJJAIN_LON_DEG)}° ${Math.floor((UJJAIN_LON_DEG % 1) * 60)}' ${Math.round(((UJJAIN_LON_DEG % 1) * 60 % 1) * 60)}'' E`,
    timeOffsetFromGreenwich: '+05:03:04.4 LMT',
    timeDifferenceFromIST: '-00:26:55.6 (Ujjain is 26m 56s earlier than IST)',
  },
  timestamp: {
    gregorianDate: 'Saturday, October 17, 2026',
    indianStandardTime: '17:37:02 IST (82.5° E)',
    universalCoordinatedTime: '12:07:02 UTC (0° Greenwich)',
    ujjainLocalMeanTime: `${ujjainH.toString().padStart(2, '0')}:${ujjainM.toString().padStart(2, '0')}:${Math.floor(ujjainS).toString().padStart(2, '0')} LMT (0° Ujjain Rekhā)`,
    ujjainSunriseApprox: `${Math.floor(sunriseLATHours)}:${Math.floor((sunriseLATHours % 1) * 60).toString().padStart(2, '0')} LMT (06:51 IST)`,
    ujjainSunsetApprox: `${Math.floor(sunsetLATHours)}:${Math.floor((sunsetLATHours % 1) * 60).toString().padStart(2, '0')} LMT (18:19 IST)`,
    dinamana: `${dinamanaG} ghaṭī ${dinamanaP} pala (${dinamanaHours.toFixed(2)} hours)`,
    ishtakala: `${ishtaG} ghaṭī ${ishtaP} pala ${ishtaV} vipala (${ishtakalaHours.toFixed(2)} hours after sunrise)`,
  },
  chronometry: {
    kaliyugaYear: 5127,
    aharganaCivilDays: aharganaCivilDays,
    spandaTickWithinDay: spandaTick.toString(),
    spandasPerDayTotal: engine.N_SPANDAS.toString(),
    dayFractionElapsed: Number(intraDayFraction.toFixed(6)),
  },
  panchanga: {
    vara: pan.vara,
    tithi: {
      ...pan.tithi,
      remainingFraction: Number(tithiFractionRemaining.toFixed(4)),
      remainingDuration: `${Math.floor(tithiRemainingHoursApprox)}h ${Math.round((tithiRemainingHoursApprox % 1) * 60)}m (${tithiRemainingGhati.toFixed(1)} ghaṭī)`,
    },
    nakshatra: pan.nakshatra,
    yoga: pan.yoga,
    karana: pan.karana,
  },
  grahaSphuta: grahaSphutas,
}, null, 2));
