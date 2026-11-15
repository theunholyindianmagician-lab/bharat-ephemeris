'use strict';
/**
 * प्रमाण: पाठ SS ch. 3–14 (ayanāṃśa 3.9–12, eclipses ch. 4–6, pāta ch. 11, udayāsta ch. 9, the yogatārās ch. 8, saṅkrānti) · गणित
 * purnanka-siddhanta-advanced.js — Advanced Sūrya-Siddhānta Cosmological & Astronomical Engine
 *
 * Implements the remaining foundational chapters of Sūrya-Siddhānta on the Spanda Lattice:
 *
 * 1. Ayanāṃśa Engine (अयनांश, SS 3.9–12):
 *    - Canonical Trepidation (दोलन: 600 rev/Mahāyuga, ±27°, 54"/yr, zero at 499 CE)
 *    - Linear Sūrya-Siddhānta (54"/yr continuous)
 *    - (referee only, never default) the 1955 committee ayanāṃśa, for comparison against modern almanacs
 *    - Sāyana (Tropical) ⟷ Nirayana (Sidereal) exact conversions
 *
 * 2. Eclipses (सूर्यग्रहण एवं चन्द्रग्रहण, SS Chapters 4, 5, 6):
 *    - Angular Diameters (Bimbamāna): Sun, Moon, and Earth's shadow (तमोबिम्ब)
 *    - Lunar Eclipse (Candra Grahaṇa): Syzygy, shadow contact, magnitude (Grāsa), totality (Pūrṇa/Khaṇḍa)
 *    - Solar Eclipse (Sūrya Grahaṇa): Syzygy, Parallax in Longitude (Lambana / लम्बन) and Latitude (Nati / नति); seen at a place
 *      only while the Sun is above its horizon (the half-day of SS 2.60–2.63 from the Sun's declination, shastra-patha/ss-udaya)
 *
 * 3. Mahāpāta / Pāta Sādhana (वैधृत एवं व्यतीपात, SS Chapter 11):
 *    - Krānti-Sāmya (Equal Declination of Sun and Moon)
 *    - Vaidhṛta (same side, sum ≈ 360°) and Vyatīpāta (opposite side, sum ≈ 180°)
 *
 * 4. Heliacal Risings & Settings (उदयास्ताधिकार, SS Chapter 9):
 *    - Kālāṃśa limits: Moon 12°, Mars 17°, Jupiter 11°, Saturn 15°, Mercury 14°/12°, Venus 10°/8°
 *    - Prāg/Paścad Udaya and Asta detection
 *
 * 5. 27 Nakṣatra Yogotārā Coordinates (भग्रहयुति, SS Chapter 8):
 *    - Canonical polar longitudes (Dhruvaka) and latitudes (Vikṣepa)
 *    - Rohiṇī Śakaṭa Bheda (रोहिणी शकट भेद) detection
 *
 * 6. Saṅkrānti & Adhika / Kṣaya Māsa Detection:
 *    - Exact solar ingress into 12 signs
 *    - Amānta lunar month naming and Adhika (intercalary) / Kṣaya (lost) month resolution
 */

const { Rational, Q } = require('./spanda-lattice');
const {
  meanLongitudeArcmin,
  mandaphalaArcmin,
  computeRawSpashtaLongitude,
  computeSpashtaGrahaSS,
  PARAMA_VIKSHEPA_ARCMIN,
} = require('./purnanka-graha-engine');
const SSU = require('./patha/ss-udaya.js');   // the place's horizon for the solar eclipse: the half-day (SS 2.60–2.63) and the palabhā

// ── 1. AYANĀṂŚA ENGINE (SS 3.9–12) ──────────────────────────────────────────

/**
 * Computes Sūrya-Siddhānta Canonical Trepidation Ayanāṃśa (त्रैराशिक दोलन अयनांश).
 *
 * In SS 3.9–12:
 * In a Mahāyuga, the asterisms oscillate 600 times.
 * Period of 1 complete cycle = 4,320,000 / 600 = 7,200 solar years.
 * Amplitude = ±27° (1620 arcminutes). Rate = 54 arcseconds per solar year.
 * Zero-point: Year 3600 of Kali Yuga (499 CE, epoch of Āryabhaṭa).
 *
 * @param {number} yearCE - Astronomical year (e.g. 2026.8)
 * @returns {number} Ayanamsha in degrees
 */
function computeAyanamshaSuryaSiddhantaTrepidation(yearCE) {
  const kaliYear = yearCE + 3101; // Kali Yuga began 3102 BCE (astronomical -3101)
  const yearsFromZero = kaliYear - 3600; // Zero at 499 CE

  // 1 cycle = 7200 years. Half-period = 3600 years. Quarter-period = 1800 years.
  const phaseInCycle = ((yearsFromZero % 7200) + 7200) % 7200;
  let deg;

  if (phaseInCycle <= 1800) {
    deg = (phaseInCycle * 27) / 1800; // Rising 0 to +27°
  } else if (phaseInCycle <= 5400) {
    deg = 27 - ((phaseInCycle - 1800) * 54) / 3600; // Falling +27° to -27°
  } else {
    deg = -27 + ((phaseInCycle - 5400) * 27) / 1800; // Rising -27° to 0
  }

  return Number(deg.toFixed(6));
}

/**
 * Computes Continuous Linear Sūrya-Siddhānta Ayanāṃśa (54 arcsec/yr).
 */
function computeAyanamshaSuryaSiddhantaLinear(yearCE) {
  const deltaYears = yearCE - 499;
  const deg = (deltaYears * 54) / 3600;
  return Number(deg.toFixed(6));
}

/**
 * REFEREE ONLY — not śāstra. The 1955 Calendar-Reform-Committee ("Citrā-pakṣa") ayanāṃśa: 23.853056° at J2000, 50.29″/yr.
 * It is NOT the Sūrya-Siddhānta's ayanāṃśa (3.9–3.12, the ±27° libration) and is never chosen by default. Kept only so a
 * modern almanac can be compared against the text; a foreign-frame number, labelled as such.
 */
function computeAyanamshaLahiri(yearCE) {
  const deltaYears = yearCE - 2000.0;
  const deg = 23.853056 + (deltaYears * 50.29) / 3600;
  return Number(deg.toFixed(6));
}

/**
 * Master Ayanāṃśa Selector.
 */
function computeAyanamsha(yearCE, model = 'surya_siddhanta') {
  if (model === 'surya_siddhanta' || model === 'trepidation') {
    return computeAyanamshaSuryaSiddhantaTrepidation(yearCE);
  }
  if (model === 'surya_siddhanta_linear') {
    return computeAyanamshaSuryaSiddhantaLinear(yearCE);
  }
  if (model === 'lahiri' || model === 'referee_1955') {
    return computeAyanamshaLahiri(yearCE);   // referee only — must be asked for by name
  }
  // Unknown model: the text's own libration, never a foreign frame by accident.
  return computeAyanamshaSuryaSiddhantaTrepidation(yearCE);
}

function sayanaToNirayana(sayanaDeg, ayanamshaDeg) {
  let nir = (sayanaDeg - ayanamshaDeg) % 360;
  if (nir < 0) nir += 360;
  return Number(nir.toFixed(6));
}

function nirayanaToSayana(nirayanaDeg, ayanamshaDeg) {
  let say = (nirayanaDeg + ayanamshaDeg) % 360;
  if (say < 0) say += 360;
  return Number(say.toFixed(6));
}

// ── 2. ECLIPSE COMPUTATION ENGINE (SS Chapters 4, 5, 6) ─────────────────────

/**
 * Sūrya-Siddhānta Bimbamāna (Angular Diameters of Sun, Moon, and Earth Shadow).
 * SS 4.1–5 gives:
 * Sun angular diameter at mean distance = 32.5' (1950")
 * Moon angular diameter at mean distance = 31.5' (1890")
 * Earth's shadow diameter at Moon distance (तमोबिम्ब) ≈ 80.0'
 */
function computeBimbamanaArcmin(sunDailyMotionArcmin, moonDailyMotionArcmin) {
  // SS 4.1: Solar diameter proportional to daily motion: D_sun = v_sun * 11 / 20
  const sunDiameterArcmin = (sunDailyMotionArcmin * 11) / 20;
  // SS 4.2: Lunar diameter proportional to daily motion: D_moon = v_moon * 10 / 247
  const moonDiameterArcmin = (moonDailyMotionArcmin * 10) / 247;
  // SS 4.4–5: Shadow diameter (तमोबिम्ब):
  // Earth shadow at lunar orbit = (8/5) * D_moon - (1/5) * D_sun
  const shadowDiameterArcmin = (moonDiameterArcmin * 8) / 5 - (sunDiameterArcmin * 1) / 5;

  return {
    sunDiameterArcmin: Number(sunDiameterArcmin.toFixed(2)),
    moonDiameterArcmin: Number(moonDiameterArcmin.toFixed(2)),
    shadowDiameterArcmin: Number(shadowDiameterArcmin.toFixed(2)),
  };
}

/**
 * Lunar Eclipse Sādhana (चन्द्रग्रहण, SS Chapter 4).
 *
 * @param {number} sunNirayanaDeg - True Nirayana Sun position [0, 360)
 * @param {number} moonNirayanaDeg - True Nirayana Moon position [0, 360)
 * @param {number} moonVikshepaArcmin - Lunar latitude in arcminutes
 * @param {number} sunDailyMotionArcmin - Sun's daily motion (typically ~59.1')
 * @param {number} moonDailyMotionArcmin - Moon's daily motion (typically ~790')
 */
function evaluateLunarEclipse(
  sunNirayanaDeg,
  moonNirayanaDeg,
  moonVikshepaArcmin,
  sunDailyMotionArcmin = 59.136,
  moonDailyMotionArcmin = 790.58
) {
  // Opposition check (Pūrṇimā): Moon should be near Sun + 180°
  const oppSun = (sunNirayanaDeg + 180) % 360;
  let elongationFromOpp = Math.abs(moonNirayanaDeg - oppSun);
  if (elongationFromOpp > 180) elongationFromOpp = 360 - elongationFromOpp;

  const isSyzygy = elongationFromOpp <= 12.0; // Within 1 tithi of exact opposition

  const { moonDiameterArcmin, shadowDiameterArcmin } = computeBimbamanaArcmin(
    sunDailyMotionArcmin,
    moonDailyMotionArcmin
  );

  // Eclipse occurs if Moon's latitude |vikshepa| < half-sum of diameters
  const halfSum = (shadowDiameterArcmin + moonDiameterArcmin) / 2;
  const absVikshepa = Math.abs(moonVikshepaArcmin);
  const isEclipse = isSyzygy && absVikshepa < halfSum;

  let grasa = 0; // Magnitude
  let eclipseType = 'None';
  let durationMinutes = 0;
  let totalityMinutes = 0;

  if (isEclipse) {
    grasa = Number(((halfSum - absVikshepa) / moonDiameterArcmin).toFixed(3));
    if (grasa >= 1.0) {
      eclipseType = 'Pūrṇa (Total Lunar Eclipse)';
      const halfDiff = (shadowDiameterArcmin - moonDiameterArcmin) / 2;
      if (absVikshepa < halfDiff) {
        const relMotionPerHour = (moonDailyMotionArcmin - sunDailyMotionArcmin) / 24;
        totalityMinutes = Math.round((2 * Math.sqrt(halfDiff * halfDiff - absVikshepa * absVikshepa) / relMotionPerHour) * 60);
      }
    } else {
      eclipseType = 'Khaṇḍa (Partial Lunar Eclipse)';
    }

    const relMotionPerHour = (moonDailyMotionArcmin - sunDailyMotionArcmin) / 24;
    durationMinutes = Math.round((2 * Math.sqrt(halfSum * halfSum - absVikshepa * absVikshepa) / relMotionPerHour) * 60);
  }

  return {
    isSyzygy,
    isEclipse,
    eclipseType,
    magnitude: grasa,
    durationMinutes,
    totalityMinutes,
    moonVikshepaArcmin: Number(moonVikshepaArcmin.toFixed(2)),
    halfSumArcmin: Number(halfSum.toFixed(2)),
    shadowDiameterArcmin,
    moonDiameterArcmin,
  };
}

/**
 * Solar Eclipse Sādhana (सूर्यग्रहण, SS Chapters 5 & 6).
 * Incorporates Parallax in Longitude (लम्बन / Lambana) and Parallax in Latitude (नति / Nati).
 *
 * @param {number} sunNirayanaDeg
 * @param {number} moonNirayanaDeg
 * @param {number} moonVikshepaArcmin
 * @param {number} localHourAngleDeg - the Sun's hour angle from the place's meridian (0 = local noon)
 * @param {number} observerLatDeg - the place's latitude; required: no place is put in for the caller (the old default 23.176
 *   was the withdrawn city point, and every place was answered for it)
 * @param {number} ayanamshaDeg - the instant's ayanāṃśa; required: the Sun's declination is taken from its place corrected by
 *   it (SS 3.10), so that the place's horizon can be judged: no eclipse is seen at a place while the Sun is below its horizon
 */
function evaluateSolarEclipse(
  sunNirayanaDeg,
  moonNirayanaDeg,
  moonVikshepaArcmin,
  localHourAngleDeg,
  observerLatDeg,
  ayanamshaDeg
) {
  if (!Number.isFinite(localHourAngleDeg) || !Number.isFinite(observerLatDeg)) {
    throw new TypeError('evaluateSolarEclipse: the hour angle and the latitude of the place must be given');
  }
  if (!Number.isFinite(ayanamshaDeg)) throw new TypeError('evaluateSolarEclipse: the ayanāṃśa of the instant must be given (the Sun\'s declination, SS 3.10)');
  // the place's horizon (SS 2.60–2.63): the Sun is up while its hour angle is within the half-day, a quarter turn ± the cara of its
  // declination (SS 2.28, the text's table, from the Sun corrected by the ayanāṃśa) at the place's palabhā (its latitude by the 24
  // jyās): shastra-patha/ss-udaya halfDay and palabhaOf; the hour angle in asus, 21,600 to a turn
  const halfDayAsus = SSU.halfDay(nirayanaToSayana(sunNirayanaDeg, ayanamshaDeg), SSU.palabhaOf(observerLatDeg));
  const sunAboveHorizon = Math.abs(((((localHourAngleDeg % 360) + 540) % 360) - 180) * 60) <= halfDayAsus;
  let elongation = Math.abs(moonNirayanaDeg - sunNirayanaDeg);
  if (elongation > 180) elongation = 360 - elongation;

  const isSyzygy = elongation <= 12.0; // Near Amāvāsyā

  const { sunDiameterArcmin, moonDiameterArcmin } = computeBimbamanaArcmin(59.136, 790.58);
  const halfSum = (sunDiameterArcmin + moonDiameterArcmin) / 2;

  // SS 5.7–5.9: the greatest parallax is one-fifteenth of the daily motion (4 ghaṭīs = 1/15 of a day); for the nati the
  // difference of the Moon's and Sun's motions ÷ 15 (= (790′35″ − 59′08″)/15 ≈ 48′45″), scaled by the dṛkkṣepa sine ÷ R.
  // Mean motions are the text's (SS 1.29–1.30 bhagaṇas ÷ civil days); the full text chain — lambana and nati by the
  // dṛkkṣepa and the rising-times — is in shastra-patha/ss-grahana.js (SS 5.1–5.17); this is the text's short form.
  const SS_MOON_MEAN_ARCMIN = 790.5813; // 57,753,336 × 21,600 ÷ 1,577,917,828
  const SS_SUN_MEAN_ARCMIN = 59.1364;   // 4,320,000 × 21,600 ÷ 1,577,917,828
  const maxNatiArcmin = (SS_MOON_MEAN_ARCMIN - SS_SUN_MEAN_ARCMIN) / 15;
  const haRad = (localHourAngleDeg * Math.PI) / 180;
  const latRad = (observerLatDeg * Math.PI) / 180;
  const cosZenith = Math.cos(latRad) * Math.cos(haRad); // Approx for Sun on meridian
  const sinZenith = Math.sqrt(Math.max(0, 1 - cosZenith * cosZenith));
  const natiArcmin = maxNatiArcmin * sinZenith;

  // Apparent latitude:
  const apparentVikshepa = Math.abs(moonVikshepaArcmin - natiArcmin);
  const isEclipse = isSyzygy && sunAboveHorizon && apparentVikshepa < halfSum;

  let grasa = 0;
  let eclipseType = 'None';

  if (isEclipse) {
    grasa = Number(((halfSum - apparentVikshepa) / sunDiameterArcmin).toFixed(3));
    if (grasa >= 1.0) {
      eclipseType = moonDiameterArcmin >= sunDiameterArcmin
        ? 'Pūrṇa (Total Solar Eclipse)'
        : 'Kaṅkaṇa (Annular Solar Eclipse)';
    } else {
      eclipseType = 'Khaṇḍa (Partial Solar Eclipse)';
    }
  }

  return {
    isSyzygy,
    sunAboveHorizon,
    isEclipse,
    eclipseType,
    magnitude: grasa,
    apparentVikshepaArcmin: Number(apparentVikshepa.toFixed(2)),
    natiArcmin: Number(natiArcmin.toFixed(2)),
    halfSumArcmin: Number(halfSum.toFixed(2)),
    sunDiameterArcmin,
    moonDiameterArcmin,
  };
}

// ── 3. MAHĀPĀTA / PĀTA SĀDHANA (SS Chapter 11) ──────────────────────────────

/**
 * Computes True Pāta (Krānti-Sāmya / क्रान्तिसाम्य: Equal Declination of Sun and Moon).
 * Sūrya-Siddhānta Chapter 11:
 * - Vaidhṛta (वैधृत): Occurs when Sun & Moon have equal declination in same hemisphere,
 *   and sum of Sāyana longitudes ≈ 360° (or 12 signs).
 * - Vyatīpāta (व्यतीपात): Occurs when Sun & Moon have equal declination in opposite hemispheres,
 *   and sum of Sāyana longitudes ≈ 180° (or 6 signs).
 */
function evaluatePata(sunSayanaDeg, moonSayanaDeg, moonVikshepaArcmin, epsDeg = 24) {   // SS 2.28: greatest declination 24° (R-sine 1397)
  const epsRad = (epsDeg * Math.PI) / 180;
  const sunRad = (sunSayanaDeg * Math.PI) / 180;
  const moonRad = (moonSayanaDeg * Math.PI) / 180;

  // Declination delta: sin(delta) = sin(eps) * sin(sayanaLong)
  const sinDeltaSun = Math.sin(epsRad) * Math.sin(sunRad);
  const deltaSunDeg = (Math.asin(sinDeltaSun) * 180) / Math.PI;

  const sinDeltaMoonNoVik = Math.sin(epsRad) * Math.sin(moonRad);
  const deltaMoonDeg = (Math.asin(sinDeltaMoonNoVik) * 180) / Math.PI + (moonVikshepaArcmin / 60);

  const sumDeg = (sunSayanaDeg + moonSayanaDeg) % 360;
  let distTo180 = Math.abs(sumDeg - 180);
  if (distTo180 > 180) distTo180 = 360 - distTo180;

  let distTo360 = Math.abs(sumDeg - 360);
  if (distTo360 > 180) distTo360 = 360 - distTo360;

  const declinationDiff = Math.abs(Math.abs(deltaSunDeg) - Math.abs(deltaMoonDeg));

  let pataType = 'None';
  let isPataActive = false;

  if (declinationDiff <= 1.5) {
    if (distTo180 <= 15.0) {
      pataType = 'Vyatīpāta (व्यतीपात महापात)';
      isPataActive = true;
    } else if (distTo360 <= 15.0) {
      pataType = 'Vaidhṛta (वैधृत महापात)';
      isPataActive = true;
    }
  }

  return {
    isPataActive,
    pataType,
    declinationDiffDeg: Number(declinationDiff.toFixed(4)),
    deltaSunDeg: Number(deltaSunDeg.toFixed(4)),
    deltaMoonDeg: Number(deltaMoonDeg.toFixed(4)),
    sayanaSumDeg: Number(sumDeg.toFixed(2)),
  };
}

// ── 4. HELIACAL RISINGS & SETTINGS (SS Chapter 9) ───────────────────────────

/**
 * Classical Kālāṃśas (degrees of time from Sun, SS 9.6–9).
 */
const KALAMSHAS = Object.freeze({
  moon: 12.0,
  mars: 17.0,
  mercury_direct: 14.0,
  mercury_retro: 12.0,
  jupiter: 11.0,
  venus_direct: 10.0,
  venus_retro: 8.0,
  saturn: 15.0,
});

/**
 * Evaluates Heliacal Visibility and Risings/Settings (उदयास्ताधिकार).
 */
function evaluateHeliacalVisibility(grahaKey, grahaDeg, sunDeg, isRetrograde = false) {
  if (grahaKey === 'sun' || grahaKey === 'rahu' || grahaKey === 'ketu') {
    return { isVisible: true, heliacalState: 'N/A', elongationDeg: 0 };
  }

  let limit = KALAMSHAS[grahaKey] || 15.0;
  if (grahaKey === 'mercury') {
    limit = isRetrograde ? KALAMSHAS.mercury_retro : KALAMSHAS.mercury_direct;
  } else if (grahaKey === 'venus') {
    limit = isRetrograde ? KALAMSHAS.venus_retro : KALAMSHAS.venus_direct;
  }

  let elong = grahaDeg - sunDeg;
  while (elong > 180) elong -= 360;
  while (elong < -180) elong += 360;

  const absElong = Math.abs(elong);
  const isAsta = absElong <= limit;

  let heliacalState;
  if (isAsta) {
    heliacalState = elong > 0 ? 'Paścad-Asta (Western Setting)' : 'Prāg-Asta (Eastern Setting)';
  } else {
    heliacalState = elong > 0 ? 'Paścad-Udaya (Western Evening Star)' : 'Prāg-Udaya (Eastern Morning Star)';
  }

  return {
    grahaKey,
    isVisible: !isAsta,
    isAsta,
    heliacalState,
    elongationDeg: Number(elong.toFixed(4)),
    kalamshaLimitDeg: limit,
  };
}

// ── 5. 27 NAKṢATRA YOGOTĀRĀ CATALOG (SS Chapter 8) ──────────────────────────

/**
 * Classical Polar Coordinates (ध्रुवक Dhruvaka and विक्षेप Vikṣepa)
 * for all 27 Asterisms according to Sūrya-Siddhānta 8.1–12.
 */
const SS_YOGOTARA_CATALOG = Object.freeze([
  { index: 1,  name: 'Aśvinī',          modern: 'Aśvinī yogatārā',     dhruvakaDeg: 8.0,   vikshepaDeg: 10.0,  direction: 'North' },
  { index: 2,  name: 'Bharaṇī',         modern: '41 Arietis',              dhruvakaDeg: 20.0,  vikshepaDeg: 12.0,  direction: 'North' },
  { index: 3,  name: 'Kṛttikā',         modern: 'η Tauri (Alcyone / Pleiades)', dhruvakaDeg: 37.5,  vikshepaDeg: 5.0,   direction: 'North' },
  { index: 4,  name: 'Rohiṇī',          modern: 'α Tauri (Aldebaran)',      dhruvakaDeg: 49.5,  vikshepaDeg: -5.0,  direction: 'South' },
  { index: 5,  name: 'Mṛgaśīrṣā',       modern: 'λ Orionis (Meissa)',       dhruvakaDeg: 63.0,  vikshepaDeg: -10.0, direction: 'South' },
  { index: 6,  name: 'Ārdrā',           modern: 'α Orionis (Betelgeuse)',   dhruvakaDeg: 67.0,  vikshepaDeg: -11.0, direction: 'South' },
  { index: 7,  name: 'Punarvasu',       modern: 'β Geminorum (Pollux)',     dhruvakaDeg: 93.0,  vikshepaDeg: 6.0,   direction: 'North' },
  { index: 8,  name: 'Puṣya',           modern: 'δ Cancri (Asellus Australis)', dhruvakaDeg: 106.0, vikshepaDeg: 0.0,   direction: 'None' },
  { index: 9,  name: 'Āśleṣā',          modern: 'ε Hydrae',                dhruvakaDeg: 109.0, vikshepaDeg: -7.0,  direction: 'South' },
  { index: 10, name: 'Maghā',           modern: 'α Leonis (Regulus)',       dhruvakaDeg: 129.0, vikshepaDeg: 0.0,   direction: 'None' },
  { index: 11, name: 'Pūrvaphālgunī',   modern: 'δ Leonis (Zosma)',         dhruvakaDeg: 144.0, vikshepaDeg: 12.0,  direction: 'North' },
  { index: 12, name: 'Uttaraphālgunī',  modern: 'β Leonis (Denebola)',      dhruvakaDeg: 155.0, vikshepaDeg: 13.0,  direction: 'North' },
  { index: 13, name: 'Hasta',           modern: 'δ Corvi (Algorab)',        dhruvakaDeg: 170.0, vikshepaDeg: -11.0, direction: 'South' },
  { index: 14, name: 'Citrā',           modern: 'Citrā yogatārā',       dhruvakaDeg: 180.0, vikshepaDeg: -2.0,  direction: 'South' },
  { index: 15, name: 'Svātī',           modern: 'α Boötis (Arcturus)',      dhruvakaDeg: 199.0, vikshepaDeg: 37.0,  direction: 'North' },
  { index: 16, name: 'Viśākhā',         modern: 'α Librae (Zubenelgenubi)', dhruvakaDeg: 212.0, vikshepaDeg: -1.5,  direction: 'South' },
  { index: 17, name: 'Anurādhā',        modern: 'δ Scorpionis (Dschubba)',  dhruvakaDeg: 224.0, vikshepaDeg: -3.0,  direction: 'South' },
  { index: 18, name: 'Jyeṣṭhā',         modern: 'α Scorpionis (Antares)',   dhruvakaDeg: 229.5, vikshepaDeg: -4.0,  direction: 'South' },
  { index: 19, name: 'Mūla',            modern: 'λ Scorpionis (Shaula)',    dhruvakaDeg: 241.0, vikshepaDeg: -9.0,  direction: 'South' },
  { index: 20, name: 'Pūrvāṣāḍhā',      modern: 'δ Sagittarii (Kaus Media)', dhruvakaDeg: 254.0, vikshepaDeg: -5.5, direction: 'South' },
  { index: 21, name: 'Uttarāṣāḍhā',     modern: 'σ Sagittarii (Nunki)',     dhruvakaDeg: 260.0, vikshepaDeg: -5.0,  direction: 'South' },
  { index: 22, name: 'Śravaṇa',         modern: 'α Aquilae (Altair)',       dhruvakaDeg: 280.0, vikshepaDeg: 30.0,  direction: 'North' },
  { index: 23, name: 'Dhaniṣṭhā',       modern: 'β Delphini (Rotanev)',     dhruvakaDeg: 290.0, vikshepaDeg: 36.0,  direction: 'North' },
  { index: 24, name: 'Śatabhiṣā',       modern: 'λ Aquarii',               dhruvakaDeg: 320.0, vikshepaDeg: -0.5,  direction: 'South' },
  { index: 25, name: 'Pūrvabhādrapadā', modern: 'α Pegasi (Markab)',        dhruvakaDeg: 326.0, vikshepaDeg: 24.0,  direction: 'North' },
  { index: 26, name: 'Uttarabhādrapadā', modern: 'γ Pegasi (Algenib)',      dhruvakaDeg: 342.0, vikshepaDeg: 26.0,  direction: 'North' },
  { index: 27, name: 'Revatī',          modern: 'ζ Piscium',               dhruvakaDeg: 359.8, vikshepaDeg: 0.0,   direction: 'None' },
]);

/**
 * Checks for Rohiṇī Śakaṭa Bheda (रोहिणी शकट भेद, SS 8.13).
 * The classical catastrophe when Saturn punctures the wain of Rohiṇī (Aldebaran).
 */
function checkRohiniShakataBheda(saturnDeg, saturnVikshepaDeg) {
  // Rohini is at ~49.5° (Taurus 19°30'). Wain occupies 45° to 52°
  const inLongitudeWain = saturnDeg >= 45.0 && saturnDeg <= 52.0;
  // South of the ecliptic near Rohini's latitude (-5°)
  const inLatitudeWain = saturnVikshepaDeg <= -2.0 && saturnVikshepaDeg >= -6.0;

  return {
    isShakataBheda: inLongitudeWain && inLatitudeWain,
    saturnDeg: Number(saturnDeg.toFixed(2)),
    saturnVikshepaDeg: Number(saturnVikshepaDeg.toFixed(2)),
  };
}

// ── 6. SAṄKRĀNTI & ADHIKA / KṢAYA MĀSA DETERMINATION ────────────────────────

const LUNAR_MONTH_NAMES = [
  'Caitra', 'Vaiśākha', 'Jyeṣṭha', 'Āṣāḍha', 'Śrāvaṇa', 'Bhādrapada',
  'Āśvina', 'Kārtika', 'Mārgaśīrṣa', 'Pauṣa', 'Māgha', 'Phālguna'
];

/**
 * Identifies Solar Saṅkrānti (सौर संक्रान्ति) and Intercalary / Lost Months.
 * Rule (Amānta System):
 * A lunar month begins at New Moon (Amāvāsyā).
 * - If 1 Solar Ingress occurs during the lunar month: Normal Māsa (named after the sign entered).
 * - If 0 Solar Ingress occurs: Adhika Māsa (अधिक मास / Intercalary Month).
 * - If 2 Solar Ingresses occur: Kṣaya Māsa (क्षय मास / Lost Month).
 *
 * @param {number} sunSignAtNewMoon1 - Solar sign [0..11] at New Moon 1
 * @param {number} sunSignAtNewMoon2 - Solar sign [0..11] at New Moon 2
 */
function evaluateLunarMonthStatus(sunSignAtNewMoon1, sunSignAtNewMoon2) {
  const ingresses = (sunSignAtNewMoon2 - sunSignAtNewMoon1 + 12) % 12;
  const targetSign = sunSignAtNewMoon2;
  const monthName = LUNAR_MONTH_NAMES[targetSign] || 'Caitra';

  let status = 'Śuddha (Normal)';
  let isAdhika = false;
  let isKshaya = false;

  if (ingresses === 0) {
    status = 'Adhika (अधिक मास / Intercalary)';
    isAdhika = true;
  } else if (ingresses >= 2) {
    status = 'Kṣaya (क्षय मास / Expunged)';
    isKshaya = true;
  }

  return {
    monthName,
    status,
    isAdhika,
    isKshaya,
    solarSignEntered: targetSign,
  };
}

module.exports = {
  computeAyanamshaSuryaSiddhantaTrepidation,
  computeAyanamshaSuryaSiddhantaLinear,
  computeAyanamshaLahiri,
  computeAyanamsha,
  sayanaToNirayana,
  nirayanaToSayana,
  computeBimbamanaArcmin,
  evaluateLunarEclipse,
  evaluateSolarEclipse,
  evaluatePata,
  KALAMSHAS,
  evaluateHeliacalVisibility,
  SS_YOGOTARA_CATALOG,
  checkRohiniShakataBheda,
  LUNAR_MONTH_NAMES,
  evaluateLunarMonthStatus,
};
