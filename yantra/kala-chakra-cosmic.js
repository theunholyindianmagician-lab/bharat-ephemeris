'use strict';
/**
 * प्रमाण: पाठ SS 1.11–23 (the time ladder: prāṇa to kalpa, the yugas and manvantaras) · गणित (whole counts on the lattice)
 * kala-chakra-cosmic.js — Micro-Time to Macro-Time Cosmic Chronometry
 *
 * Implements the complete chronological architecture of Surya-Siddhanta Chapter 1:
 * - From the micro-spanda (0.26 µs) and human breath (prāṇa = 4s)
 * - Through civil days, synodic lunar months (pitṛ-ahorātra) and solar years (divya-ahorātra)
 * - To the Caturyuga 4:3:2:1 dharma harmonic, Manvantaras, Sandhyās
 * - To the Day of Brahmā (Kalpa = 4.32 billion years) and the 100-year Lifespan of Brahmā (311.04 trillion years)
 *
 * All values are maintained as exact integers and rational fractions.
 */

const {
  Q,
  Rational,
  SPANDAS_PER_DAY,
  SPANDAS_PER_PRANA,
  SPANDAS_PER_GHATI,
  YUGA_CIVIL_DAYS,
  YUGA_STAR_TURNS,
  YUGA_SOLAR_YEARS,
  KALPA_MAHAYUGAS,
  KALPA_SOLAR_YEARS,
} = require('./spanda-lattice.js');

// ── 1. Sūkṣma-Kāla (Micro-Time Hierarchy, SS 1.11–12) ────────────────────────
// 10 Gurvakṣara = 1 Prāṇa (breath)
// 6 Prāṇa = 1 Vināḍī (Pala) = 24 seconds
// 60 Vināḍī = 1 Nāḍī (Ghaṭī) = 24 minutes = 1440 seconds
// 60 Nāḍī = 1 Ahorātra (Civil Day) = 86,400 seconds
// 1 Circle = 360° = 21,600' (Kalā) = 21,600 Prāṇas of Star-Wheel Turn

const MICRO_TIME = Object.freeze({
  GURVAKSHARA_PER_PRANA: 10n,
  PRANA_PER_VINADI: 6n,
  VINADI_PER_NADI: 60n,
  NADI_PER_AHORATRA: 60n,
  PRANA_PER_AHORATRA: 21600n, // 60 * 60 * 6 = 21,600 breaths per day

  // Civil Savana Prāṇa (Mean Solar) = 86,400s / 21,600 = 4.000000 s
  SAVANA_PRANA_SECONDS: Q(4n, 1n),

  // Nākṣatra Prāṇa (Sidereal Turn, SS 1.11-12) = 4s * 1577917828 / 1582237828 ≈ 3.989078 s
  NAKSATRA_PRANA_SECONDS: Q(4n * YUGA_CIVIL_DAYS, YUGA_STAR_TURNS),

  // Spandas per unit
  // (spandas of the TURN, 30⁸ to it: D1/D1a; the civil day is SAVANA_DAY_SPANDAS = N·R/S, not whole — spanda-lattice.js)
  SPANDAS_PER_GURVAKSHARA: SPANDAS_PER_PRANA / 10n, // 3,037,500 spandas
  SPANDAS_PER_PRANA,                               // 30,375,000 spandas
  SPANDAS_PER_GHATI,                               // 10,935,000,000 spandas
  SPANDAS_PER_DAY,                                 // 656,100,000,000 spandas (the nākṣatra ahorātra)
});

// ── 2. Divya & Pitṛ Kāla (Celestial Scales, SS 1.13–14, 14.14) ───────────────
const CELESTIAL_TIME = Object.freeze({
  // 1 Pitṛ Ahorātra = 1 Synodic Lunar Month (चान्द्र मास) ≈ 29.53059 days
  // Kṛṣṇa pakṣa = Day (noon at Amāvāsyā); Śukla pakṣa = Night (midnight at Pūrṇimā)

  // 1 Divya Ahorātra = 1 Human Solar Year (मानव सौर वर्ष) ≈ 365.258756 days
  // Uttarāyaṇa (6 solar months) = Day of the Devas
  // Dakṣiṇāyana (6 solar months) = Night of the Devas
  DIVYA_AHORATRA_SOLAR_YEARS: Q(1n, 1n),

  // 1 Divya Year (दिव्य वर्ष) = 360 Divya Ahorātras = 360 Solar Years
  SOLAR_YEARS_PER_DIVYA_YEAR: 360n,
});

// ── 3. Caturyuga Proportions (4:3:2:1 Dharma Ratio, SS 1.15–17) ──────────────
const CATURYUGA = Object.freeze({
  DIVYA_YEARS: {
    SATYA: 4800n,   // 4,000 + 400 dawn + 400 dusk
    TRETA: 3600n,   // 3,000 + 300 dawn + 300 dusk
    DVAPARA: 2400n, // 2,000 + 200 dawn + 200 dusk
    KALI: 1200n,    // 1,000 + 100 dawn + 100 dusk
    TOTAL: 12000n,
  },
  SOLAR_YEARS: {
    SATYA: 1728000n, // 4,800 * 360 (4 legs of Dharma = 40%)
    TRETA: 1296000n, // 3,600 * 360 (3 legs of Dharma = 30%)
    DVAPARA: 864000n,// 2,400 * 360 (2 legs of Dharma = 20%)
    KALI: 432000n,   // 1,200 * 360 (1 leg of Dharma  = 10%)
    MAHAYUGA: 4320000n,
  },
  DHARMA_RATIOS: [4n, 3n, 2n, 1n],
});

// ── 4. Manvantara & Kalpa Hierarchy (SS 1.18–21) ──────────────────────────────
const KALPA_HIERARCHY = Object.freeze({
  MAHAYUGAS_PER_MANVANTARA: 71n,
  YEARS_PER_MANVANTARA: 71n * CATURYUGA.SOLAR_YEARS.MAHAYUGA, // 306,720,000 years
  MANVANTARAS_IN_KALPA: 14n,
  TOTAL_MANU_MAHAYUGAS: 14n * 71n,                          // 994 Mahāyugas

  // 15 Sandhyās (Sandhi / Cosmic Twilights)
  // Each Sandhyā duration = 1 Satya Yuga = 1,728,000 solar years = 0.4 Mahāyuga
  SANDHYAS_IN_KALPA: 15n,
  YEARS_PER_SANDHYA: CATURYUGA.SOLAR_YEARS.SATYA,           // 1,728,000 years
  TOTAL_SANDHYA_MAHAYUGAS: 6n,                              // 15 * 0.4 = 6 Mahāyugas

  // Day of Brahmā (1 Kalpa) = 994 + 6 = 1,000 Mahāyugas = 4,320,000,000 years (432 crore)
  TOTAL_KALPA_MAHAYUGAS: 1000n,
  KALPA_SOLAR_YEARS: 4320000000n,

  // Night of Brahmā (Pralaya) is of equal duration (SS 1.20)
  BRAHMA_AHORATRA_YEARS: 8640000000n,                       // 864 crore years

  // 1 Year of Brahmā = 360 Brahmā Ahorātras = 3,110,400,000,000 solar years
  BRAHMA_YEAR_SOLAR_YEARS: 8640000000n * 360n,

  // 100 Years of Brahmā (Mahā-Kalpa / Full Cosmic Lifespan) = 311.04 trillion solar years
  MAHA_KALPA_SOLAR_YEARS: 8640000000n * 360n * 100n,        // 311,040,000,000,000 years
});

// ── 5. Exact Chronometric Clock of Śveta Vārāha Kalpa (SS 1.21–24) ────────────
/**
 * Computes the exact elapsed time in the current Kalpa (Śveta Vārāha Kalpa,
 * 28th Mahāyuga of the 7th Manu Vaivasvata) up to Kaliyuga year k.
 */
function kalpaChronometry(kaliYear = 5127n) {
  kaliYear = BigInt(kaliYear);

  // 6 Past Manvantaras (Svāyambhuva, Svārociṣa, Uttama, Tāmasa, Raivata, Cākṣuṣa)
  const pastManus = 6n * KALPA_HIERARCHY.YEARS_PER_MANVANTARA; // 1,840,320,000 years

  // 7 Past Sandhyās (1 at Kalpa dawn + 6 after each Manu)
  const pastSandhyas = 7n * KALPA_HIERARCHY.YEARS_PER_SANDHYA; // 120,960,000 years

  // 27 Past Mahāyugas in the 7th Manu (Vaivasvata)
  const pastMahayugasInManu = 27n * CATURYUGA.SOLAR_YEARS.MAHAYUGA; // 116,640,000 years

  // Past Yugas in the 28th Mahāyuga (Satya + Tretā + Dvāpara)
  const pastYugasIn28th = CATURYUGA.SOLAR_YEARS.SATYA +
                          CATURYUGA.SOLAR_YEARS.TRETA +
                          CATURYUGA.SOLAR_YEARS.DVAPARA; // 3,888,000 years

  // Total solar years elapsed in Kalpa up to start of Kaliyuga
  const kalpaYearsAtKaliEpoch = pastManus + pastSandhyas + pastMahayugasInManu + pastYugasIn28th;
  // Exact: 1,972,944,000 solar years

  // Total solar years elapsed up to Kali year k
  const totalKalpaElapsedYears = kalpaYearsAtKaliEpoch + kaliYear;
  // At 2026 CE (Kali 5127): 1,972,949,127 solar years

  // Fraction of Day of Brahmā elapsed
  const fractionElapsed = Q(totalKalpaElapsedYears, KALPA_HIERARCHY.KALPA_SOLAR_YEARS);
  const fractionNumber = fractionElapsed.toNumber();

  // Brahmā's 24-Hour Round Clock (00:00 to 24:00)
  const totalSeconds24h = fractionNumber * 86400;
  const hours24 = Math.floor(totalSeconds24h / 3600);
  const minutes24 = Math.floor((totalSeconds24h % 3600) / 60);
  const seconds24 = Math.floor(totalSeconds24h % 60);

  // Brahmā's Daytime 30-Ghaṭī Clock (06:00 to 18:00 daylight, SS 1.20)
  const totalGhati30 = fractionNumber * 30; // 13.701 ghaṭī
  const daylightSeconds = fractionNumber * 43200; // 12 hours = 43,200 s
  const daylightHours = 6 + Math.floor(daylightSeconds / 3600);
  const daylightMinutes = Math.floor((daylightSeconds % 3600) / 60);
  const daylightSec = Math.floor(daylightSeconds % 60);

  // Years remaining in the Day of Brahmā
  const remainingYears = KALPA_HIERARCHY.KALPA_SOLAR_YEARS - totalKalpaElapsedYears;

  // ── Sṛṣṭi-Kāla & Ahargaṇa Planetary Motion Epoch (SS 1.24) ────────────────
  // In SS 1.24, the Supreme Spirit spent 47,400 divine years (= 17,064,000 solar years)
  // in the creation of animate/inanimate worlds before the planets began their motion.
  const SRISTI_KALA_DIVYA_YEARS = 47400n;
  const SRISTI_KALA_SOLAR_YEARS = SRISTI_KALA_DIVYA_YEARS * 360n; // 17,064,000 years

  // Planetary motion elapsed years at Kali epoch:
  // 1,972,944,000 - 17,064,000 = 1,955,880,000 solar years
  const PLANETARY_YEARS_BEFORE_KALI = kalpaYearsAtKaliEpoch - SRISTI_KALA_SOLAR_YEARS;
  // Exactly 452.75 Mahāyugas (452 Mahāyugas + 3 yugas)

  // Civil Days elapsed from beginning of planetary motion to Kali epoch:
  // 452.75 * 1,577,917,828 civil days = 714,402,296,627 civil days
  const PLANETARY_CIVIL_DAYS_BEFORE_KALI = (195588n * YUGA_CIVIL_DAYS) / 432n;

  return {
    kaliYear,
    totalKalpaElapsedYears,
    fractionElapsed: fractionNumber,
    fractionPercentage: (fractionNumber * 100).toFixed(4) + '%',
    brahmaClock24h: `${hours24.toString().padStart(2, '0')}:${minutes24.toString().padStart(2, '0')}:${seconds24.toString().padStart(2, '0')}`,
    brahmaDaylightClock: `${daylightHours.toString().padStart(2, '0')}:${daylightMinutes.toString().padStart(2, '0')}:${daylightSec.toString().padStart(2, '0')}`,
    daylightGhati: totalGhati30.toFixed(3) + ' / 30 ghaṭī',
    remainingYears,
    sristiKalaSolarYears: SRISTI_KALA_SOLAR_YEARS,
    planetaryYearsBeforeKali: PLANETARY_YEARS_BEFORE_KALI,
    planetaryCivilDaysBeforeKali: PLANETARY_CIVIL_DAYS_BEFORE_KALI, // 714,402,296,627 days
  };
}

module.exports = {
  MICRO_TIME,
  CELESTIAL_TIME,
  CATURYUGA,
  KALPA_HIERARCHY,
  kalpaChronometry,
};
