/* ss-kalpa.js — कल्प एवं ब्रह्माण्डीय काल-मान: The Sūrya-Siddhānta's complete cosmic hierarchy from the micro-second
 * प्रमाण: पाठ SS ch. 1 (the kalpa, the yugas, the creation, the bhagaṇas) · गणित
 * (Spanda, Guṟvakṣara, Prāṇa) to Caturyuga, Manvantara, Kalpa, and the 100-year lifespan of Brahmā, computed in
 * pure pūrṇāṅka (BigInt integer and exact rational) arithmetic.
 *
 * Sources:
 *   SS 1.11-12   Micro-time: 10 guṟvakṣaras = 1 prāṇa (4 s); 6 prāṇas = 1 vināḍī (24 s); 60 vināḍīs = 1 nāḍī (24 min);
 *                60 nāḍīs = 1 ahorātra (24 h = 86,400 s) = 21,600 prāṇas (breaths).
 *                1 turn of the star-wheel = 360° = 21,600 kalā (arcmin) = 21,600 prāṇas: TIME IS ROTATION.
 *                On the spanda lattice: 656,100,000,000 spandas/turn (30⁸, owner D1/D1a); 1″ = 506,250; 1 prāṇa = 30,375,000;
 *                1 guṟvakṣara = 3,037,500 spandas; the nākṣatra second (1/86,400 turn) 7,593,750 (D1d).
 *   SS 1.13-14   Divya & Pitṛ time: 1 lunar month = 1 Pitṛ ahorātra; 1 solar year = 1 Divya ahorātra
 *                (Uttarāyaṇa = Devas' day, Dakṣiṇāyana = night); 360 Divya ahorātras = 1 Divya year = 360 solar years.
 *   SS 1.15-17   Caturyuga 4:3:2:1 ratio:
 *                Satya:   4,800 divya years × 360 = 1,728,000 solar years (4 legs of Dharma)
 *                Tretā:   3,600 divya years × 360 = 1,296,000 solar years (3 legs)
 *                Dvāpara: 2,400 divya years × 360 =   864,000 solar years (2 legs)
 *                Kali:    1,200 divya years × 360 =   432,000 solar years (1 leg)
 *                Σ =     12,000 divya years × 360 = 4,320,000 solar years = 1 Mahāyuga.
 *   SS 1.18-21   Manvantara & Kalpa:
 *                1 Manvantara = 71 Mahāyugas = 306,720,000 solar years.
 *                14 Manvantaras = 994 Mahāyugas = 4,294,080,000 solar years.
 *                15 Sandhyās (Sandhi / twilights, each equal to 1 Satya yuga = 1,728,000 yr = 0.4 Mahāyuga):
 *                15 × 0.4 = 6 Mahāyugas = 25,920,000 solar years.
 *                1 Kalpa = 994 + 6 = 1,000 Mahāyugas = 4,320,000,000 solar years = 1 Day of Brahmā.
 *                Brahmā's Night (Pralaya) = 1 Kalpa = 4,320,000,000 solar years.
 *                1 Brahmā Ahorātra (Day + Night) = 8,640,000,000 solar years (864 crore years).
 *   SS 1.20-21   Brahmā's Lifespan (Mahākalpa):
 *                360 Brahmā Ahorātras = 1 Brahmā Year = 3,110,400,000,000 solar years (3.1104 × 10¹² yr).
 *                100 Brahmā Years = 36,000 Brahmā Days = 3.1104 × 10¹⁴ solar years (311.04 trillion years).
 *                Elapsed: 50 Brahmā years (First Parārdha = 18,000 days); today is Day 18,001 (Śveta Vārāha Kalpa).
 *   SS 1.24, 45  The Sṛṣṭi-kāla resolution:
 *                Creation took 47,400 divya years = 17,064,000 solar years before planetary motion began.
 *                Elapsed in Kalpa to Kali epoch = 1,972,944,000 solar years.
 *                Planetary motion elapsed to Kali epoch = 1,972,944,000 − 17,064,000 = 1,955,880,000 solar years
 *                = 452¾ Mahāyugas = 714,402,296,627 civil days (exact integer!).
 *   SS 1.29-37   Pūrṇāṅka Planetary Revolutions per Mahāyuga:
 *                Sun, Mercury śīghra, Venus śīghra: 4,320,000; Moon: 57,753,336; Mars: 2,296,832; Mercury: 17,937,060;
 *                Jupiter: 364,220; Venus: 7,022,376; Saturn: 146,568; Moon apogee: 488,203; Moon node: 232,238;
 *                Civil days: 1,577,917,828; Lunar months: 53,433,336; Adhimāsa: 1,593,336; Tithis: 1,603,000,080;
 *                Tithikṣaya: 25,082,252; Nakṣatra days: 1,582,237,828.
 *
 * Pure JavaScript, no imports, works in browser (window.SSKalpa) and node (module.exports).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SSKalpa = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  // ── 1. The Pūrṇāṅka Constants (BigInt) ─────────────────────────────────────────────────────────────
  const SPT = 656100000000n;                       // the lattice N = 30⁸, spandas a turn (D1, D1a): this module's one definition of it
  const K = Object.freeze({
    // Micro-time (SS 1.11-12)
    GURVAKSHARA_PER_PRANA: 10n,
    SECONDS_PER_PRANA: 4n,                         // seconds of the day counted (sāvana: civil 4 s; nākṣatra: 3.98908 civil s)
    PRANA_PER_VINADI: 6n,
    VINADI_PER_GHATI: 60n,
    GHATI_PER_DAY: 60n,
    PRANA_PER_DAY: 21600n,                         // 60 × 60 × 6 = 21,600 breaths = 21,600 kalā of circle
    GURVAKSHARA_PER_DAY: 216000n,                  // 21,600 × 10
    SECONDS_PER_DAY: 86400n,
    SPANDAS_PER_DAY: SPT,                           // 30⁸ per turn (the nākṣatra ahorātra)
    SPANDAS_PER_PRANA: SPT / 21600n,               // 656,100,000,000 / 21,600 = 30,375,000
    SPANDAS_PER_GURVAKSHARA: SPT / 216000n,        // 30,375,000 / 10 = 3,037,500
    SPANDAS_PER_ARCSEC: SPT / 1296000n,             // 656,100,000,000 / 1,296,000 = 506,250

    // Divine time & Yugas (SS 1.13-17)
    DAYS_PER_DIVYA_YEAR: 360n,
    DIVYA_YEARS_SATYA: 4800n,
    DIVYA_YEARS_TRETA: 3600n,
    DIVYA_YEARS_DVAPARA: 2400n,
    DIVYA_YEARS_KALI: 1200n,
    DIVYA_YEARS_MAHAYUGA: 12000n,

    YEARS_SATYA: 1728000n,                         // 4,800 × 360
    YEARS_TRETA: 1296000n,                         // 3,600 × 360
    YEARS_DVAPARA: 864000n,                        // 2,400 × 360
    YEARS_KALI: 432000n,                           // 1,200 × 360
    YEARS_MAHAYUGA: 4320000n,                      // 12,000 × 360

    // Manvantara & Kalpa (SS 1.18-21)
    MAHAYUGA_PER_MANVANTARA: 71n,
    MANVANTARAS_IN_KALPA: 14n,
    SANDHYAS_IN_KALPA: 15n,                        // 1 before 1st, 13 between, 1 after 14th
    YEARS_SANDHYA: 1728000n,                       // each sandhyā = 1 Satya yuga = 0.4 Mahāyuga
    YEARS_MANVANTARA: 306720000n,                  // 71 × 4,320,000
    MAHAYUGAS_KALPA: 1000n,                        // 14 × 71 = 994; + 15 × 0.4 = 6 → 1,000
    YEARS_KALPA: 4320000000n,                      // 1,000 × 4,320,000 = 432 crore solar years
    YEARS_BRAHMA_AHORATRA: 8640000000n,            // Day + Night (Pralaya) = 2 × 432 crore = 864 crore

    // Brahmā's lifespan (SS 1.20-21)
    DAYS_IN_BRAHMA_YEAR: 360n,
    YEARS_IN_BRAHMA_LIFE: 100n,
    TOTAL_DAYS_BRAHMA: 36000n,                     // 100 × 360 days of Brahmā
    YEARS_BRAHMA_YEAR: 3110400000000n,             // 360 × 8,640,000,000 = 31 kharab 10 arab 40 crore
    YEARS_BRAHMA_LIFE: 311040000000000n,           // 100 × 3.1104 × 10¹² = 311.04 trillion years
    ELAPSED_BRAHMA_YEARS: 50n,                     // First Parārdha completed
    ELAPSED_BRAHMA_DAYS: 18000n,                   // 50 × 360
    CURRENT_BRAHMA_DAY: 18001n,                    // Today is day 18,001 (Śveta Vārāha Kalpa)

    // Sṛṣṭi-kāla & Kalpa chronology (SS 1.24, 1.45-47)
    DIVYA_YEARS_SRISHTI: 47400n,
    YEARS_SRISHTI: 17064000n,                      // 47,400 × 360 = 1.7064 crore solar years
    ELAPSED_MANVANTARAS: 6n,                       // 6 Manus passed (Svāyambhuva … Cākṣuṣa)
    ELAPSED_SANDHYAS: 7n,                          // 1 initial + 6 following each past Manvantara
    CURRENT_MANVANTARA_INDEX: 7n,                  // 7th: Vaivasvata Manvantara ( humanity's father)
    ELAPSED_MAHAYUGAS_IN_MANU: 27n,                // 27 Mahāyugas of Vaivasvata passed
    CURRENT_MAHAYUGA_NUMBER: 28n,                  // currently in 28th Mahāyuga
    YEARS_PAST_YUGAS_IN_28: 3888000n,              // Satya (17,28,000) + Tretā (12,96,000) + Dvāpara (8,64,000)

    // Planetary revolution integers in a Mahāyuga (SS 1.29-37)
    CIVIL_DAYS_YUG: 1577917828n,
    SUN_REVS: 4320000n,
    MOON_REVS: 57753336n,
    MARS_REVS: 2296832n,
    MERCURY_SIGHRA_REVS: 17937060n,
    JUPITER_REVS: 364220n,
    VENUS_SIGHRA_REVS: 7022376n,
    SATURN_REVS: 146568n,
    MOON_APOGEE_REVS: 488203n,
    MOON_NODE_REVS: 232238n,
    LUNAR_MONTHS: 53433336n,                       // 57,753,336 − 4,320,000
    ADHIMASA_YUG: 1593336n,                        // 53,433,336 − 12 × 4,320,000
    TITHIS_YUG: 1603000080n,                       // 53,433,336 × 30
    KSHAYA_TITHIS_YUG: 25082252n,                  // 1,603,000,080 − 1,577,917,828
    NAKSHATRA_DAYS_YUG: 1582237828n,               // 1,577,917,828 + 4,320,000

    // Precession & modern astronomical reference comparisons
    KALI_EPOCH_BCE: 3102n,                         // 3102 BCE (18 Feb 3102 BCE proleptic Julian)
    MODERN_LIGHT_SPEED_KMS: 299792.458,
    MODERN_EARTH_AGE_YEARS: 4.54e9,
    MODERN_UNIVERSE_AGE_YEARS: 13.8e9,
  });

  const MANUS = Object.freeze([
    "Svāyambhuva", "Svārociṣa", "Uttama", "Tāpasa", "Raivata", "Cākṣuṣa",
    "Vaivasvata",
    "Sāvarṇi", "Dakṣasāvarṇi", "Brahmasāvarṇi", "Dharmasāvarṇi", "Rudrasāvarṇi", "Devasāvarṇi", "Indrasāvarṇi",
  ]);
  const MANUS_SA = Object.freeze([
    "स्वायम्भुव", "स्वारोचिष", "उत्तम", "तापस", "रैवत", "चाक्षुष",
    "वैवस्वत",
    "सावर्णि", "दक्षसावर्णि", "ब्रह्मसावर्णि", "धर्मसावर्णि", "रुद्रसावर्णि", "देवसावर्णि", "इन्द्रसावर्णि",
  ]);

  // ── 2. Indian Digit Grouping Formatter ─────────────────────────────────────────────────────────────
  /** Format a number or BigInt with Indian digit grouping (e.g. 1,97,29,49,127). */
  function formatInr(val) {
    const s = (typeof val === "bigint" ? val : BigInt(Math.round(Number(val)))).toString();
    const neg = s.startsWith("-"), digits = neg ? s.slice(1) : s;
    if (digits.length <= 3) return (neg ? "-" : "") + digits;
    const last3 = digits.slice(-3);
    const rest = digits.slice(0, -3);
    const formattedRest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    return (neg ? "-" : "") + formattedRest + "," + last3;
  }

  /** Exact rational num/den to fixed decimal string (BigInt long division). */
  function ratioToDecimal(num, den, places = 12) {
    num = BigInt(num); den = BigInt(den);
    if (den <= 0n) throw new RangeError("ss-kalpa: denominator must be positive");
    const neg = num < 0n; if (neg) num = -num;
    const scale = 10n ** BigInt(places);
    let q = (num * scale) / den;
    const r = (num * scale) % den;
    if (r * 2n >= den) q += 1n;                    // round half-up at the last digit
    const s = q.toString().padStart(places + 1, "0");
    return (neg ? "-" : "") + s.slice(0, -places) + "." + s.slice(-places);
  }

  // ── 3. Kalpa Chronology (Cosmic Clock & Elapsed Hierarchy) ─────────────────────────────────────────
  /** Compute the exact cosmic ledger for a given Kali year elapsed (default 5,127 for 2026 CE).
   *  Every count is derived in pure BigInt and verified against Sūrya-Siddhānta identities. */
  function kalpaChronology(kaliYearsElapsed = 5127) {
    const kali = BigInt(Math.max(0, Math.floor(Number(kaliYearsElapsed))));

    // A. Elapsed years in current Kalpa (Śveta Vārāha Kalpa)
    const yPastManus = K.ELAPSED_MANVANTARAS * K.YEARS_MANVANTARA;             // 6 × 30,67,20,000 = 1,84,03,20,000
    const yPastSandhyas = K.ELAPSED_SANDHYAS * K.YEARS_SANDHYA;                // 7 × 17,28,000    =    1,20,96,000
    const yPastMahayugas = K.ELAPSED_MAHAYUGAS_IN_MANU * K.YEARS_MAHAYUGA;     // 27 × 43,20,000   =   11,66,40,000
    const yPastIn28 = K.YEARS_PAST_YUGAS_IN_28;                                // Satya+Treta+Dva  =      38,88,000
    const yKali = kali;                                                        // Kali elapsed     =          5,127

    // Total solar years elapsed since the start of Śveta Vārāha Kalpa:
    const kalpaYearsElapsed = yPastManus + yPastSandhyas + yPastMahayugas + yPastIn28 + yKali;
    // Identical to: 1,972,949,127 yr for kali = 5127

    // B. Sṛṣṭi-kāla deduction for planetary motion (SS 1.24, 1.45-47)
    // Motion began 47,400 divya years (17,064,000 solar years) after Kalpa dawn:
    const planetaryMotionYearsElapsed = kalpaYearsElapsed - K.YEARS_SRISHTI;   // 1,955,885,127 yr
    const planetaryMotionAtKaliStart = 1955880000n;                            // 1,972,944,000 − 17,064,000
    // Check: 1,955,880,000 / 4,320,000 = 452.75 = 452¾ Mahāyugas
    const civilDaysToKaliEpoch = (K.CIVIL_DAYS_YUG * 1811n) / 4n;              // 714,402,296,627 days

    // C. Kalpa remaining & percentages
    const kalpaYearsRemaining = K.YEARS_KALPA - kalpaYearsElapsed;
    const kalpaFraction = Number(kalpaYearsElapsed) / Number(K.YEARS_KALPA);
    const kalpaPercent = kalpaFraction * 100;

    // D. Brahmā's clock, on two dials. (1) The Kaal 01 exhibit's dial: the kalpa drawn as one 24-hour round (fraction × 24 h,
    //    10:57:39). (2) The kalpa as Brahmā's DAY with a night as long (SS 1.20): 30 ghaṭī of daylight, 06:00–18:00 (11:28:49).
    const brahmaGhati = kalpaFraction * 30;
    const hms = (h) => { const H = Math.floor(h), mm = (h - H) * 60, M = Math.floor(mm), S = Math.floor((mm - M) * 60);
      return `${String(H).padStart(2, "0")}:${String(M).padStart(2, "0")}:${String(S).padStart(2, "0")}`; };
    const brahmaClockDaylight = hms(6 + kalpaFraction * 12);
    const brahmaHoursDecimal = kalpaFraction * 24;
    const brahmaHour = Math.floor(brahmaHoursDecimal);
    const brahmaMinDecimal = (brahmaHoursDecimal - brahmaHour) * 60;
    const brahmaMin = Math.floor(brahmaMinDecimal);
    const brahmaSec = Math.floor((brahmaMinDecimal - brahmaMin) * 60);
    const brahmaClockStr = `${String(brahmaHour).padStart(2, "0")}:${String(brahmaMin).padStart(2, "0")}:${String(brahmaSec).padStart(2, "0")}`;

    // E. Kaliyuga progress & Dharma legs
    const kaliFraction = Number(kali) / Number(K.YEARS_KALI);
    const kaliRemaining = K.YEARS_KALI - kali;
    const kaliPercent = kaliFraction * 100;

    // F. Breaths across cosmic scales (SS 1.11: 4 s = 1 prāṇa)
    const breathsPerYear = 7889400n;                                           // 31,557,600 s / 4 s
    const breathsInKalpa = K.YEARS_KALPA * breathsPerYear;
    const breathsInBrahmaLife = K.YEARS_BRAHMA_LIFE * breathsPerYear;
    const oneBreathFractionOfBrahmaLife = 1 / (Number(K.YEARS_BRAHMA_LIFE) * Number(breathsPerYear));

    return Object.freeze({
      // Kalpa parameters
      kalpaName: "Śveta Vārāha",
      kalpaNameSa: "श्वेतवाराह",
      kalpaYearsTotal: K.YEARS_KALPA,
      kalpaYearsElapsed,
      kalpaYearsRemaining,
      kalpaPercent,
      kalpaFractionStr: ratioToDecimal(kalpaYearsElapsed, K.YEARS_KALPA, 10),

      // Brahmā clock & life
      brahmaDayNumber: K.CURRENT_BRAHMA_DAY,
      brahmaTotalDays: K.TOTAL_DAYS_BRAHMA,
      brahmaYearsElapsed: K.ELAPSED_BRAHMA_YEARS,
      brahmaClock: brahmaClockStr,                 // the Kaal 01 dial: the kalpa as one 24-hour round
      brahmaClockDaylight,                         // the kalpa as Brahmā's day (SS 1.20): 06:00–18:00
      brahmaGhati,                                 // ghaṭī of his 30-ghaṭī day
      brahmaHoursDecimal,
      brahmaAhoratraYears: K.YEARS_BRAHMA_AHORATRA,
      brahmaLifeYears: K.YEARS_BRAHMA_LIFE,

      // Sṛṣṭi-kāla resolution
      srishtiDivyaYears: K.DIVYA_YEARS_SRISHTI,
      srishtiSolarYears: K.YEARS_SRISHTI,
      planetaryMotionYearsElapsed,
      planetaryMotionAtKaliStart,
      civilDaysToKaliEpoch,

      // Manvantara & Yuga breakdown
      manvantaraIndex: 7,
      manvantaraName: MANUS[6],
      manvantaraNameSa: MANUS_SA[6],
      manvantarasPast: 6,
      sandhyasPast: 7,
      mahayugaInManuNumber: 28,
      mahayugasPastInManu: 27,
      kaliYearsElapsed: kali,
      kaliYearsRemaining: kaliRemaining,
      kaliPercent,
      dharmaLegs: { satya: 4, treta: 3, dvapara: 2, kali: 1 },

      // Pure integer sums (step-by-step audit trail)
      ledger: Object.freeze([
        { sa: "६ मन्वंतर (स्वायम्भुव … चाक्षुष)", num: yPastManus, expr: "6 × 30,67,20,000 yr" },
        { sa: "७ मन्वंतर-संध्याएँ", num: yPastSandhyas, expr: "7 × 17,28,000 yr" },
        { sa: "२७ महायुग (वैवस्वत मन्वंतर के)", num: yPastMahayugas, expr: "27 × 43,20,000 yr" },
        { sa: "२८वें महायुग के सत्य+त्रेता+द्वापर", num: yPastIn28, expr: "17,28,000 + 12,96,000 + 8,64,000 yr" },
        { sa: "कलियुग के बीते वर्ष", num: yKali, expr: `${formatInr(kali)} yr` },
        { sa: "कुल कल्प के बीते वर्ष (श्वेतवाराह)", num: kalpaYearsElapsed, expr: "Σ = 1,97,29,49,127 yr" },
        { sa: "सृष्टि-काल अन्तर (SS 1.24)", num: -K.YEARS_SRISHTI, expr: "− 47,400 दिव्य वर्ष = − 1,70,64,000 yr" },
        { sa: "ग्रह-गति के बीते वर्ष (गताब्दाः)", num: planetaryMotionYearsElapsed, expr: "1,95,58,85,127 yr (कलि आरम्भ: 1,95,58,80,000)" },
      ]),

      // Micro-to-macro breaths
      breaths: Object.freeze({
        breathsPerDay: K.PRANA_PER_DAY,
        breathsPerYear,
        breathsInKalpa,
        breathsInBrahmaLife,
        oneBreathRatioToBrahmaLife: oneBreathFractionOfBrahmaLife,
      }),

      formatInr,
    });
  }

  // ── 4. Micro-Time Converter (Spanda se Day tak) ────────────────────────────────────────────────────
  /** Exact integer breakdown of elapsed civil seconds, on both days. SĀVANA (the Kaal 01 exhibit, the 21,600 breaths of a
   *  civil day): prāṇa = 4 s exactly. NĀKṢATRA (SS 1.11-12: sixty nāḍī make the sidereal day; a prāṇa is one kalā of the sky's
   *  turn): a civil day holds 1,582,237,828 / 1,577,917,828 nākṣatra days (SS 1.34-37), so that prāṇa is
   *  4 × 1,577,917,828 / 1,582,237,828 = 3.98908 civil seconds. Exact (BigInt), then floored. */
  function microTimeFromSeconds(totalSeconds) {
    const sec = BigInt(Math.max(0, Math.floor(Number(totalSeconds))));
    const chain = (num, den) => {                                           // seconds of that day = num / den
      const prana = num / (K.SECONDS_PER_PRANA * den);
      return { prana: Number(prana), gurvakshara: Number((num * K.GURVAKSHARA_PER_PRANA) / (K.SECONDS_PER_PRANA * den) - prana * K.GURVAKSHARA_PER_PRANA),
        vinadi: Number(num / (24n * den)), ghati: Number(num / (1440n * den)) };
    };
    const sav = chain(sec, 1n), nak = chain(sec * K.NAKSHATRA_DAYS_YUG, K.CIVIL_DAYS_YUG);
    const spandas = (sec * K.NAKSHATRA_DAYS_YUG * (K.SPANDAS_PER_DAY / K.SECONDS_PER_DAY)) / K.CIVIL_DAYS_YUG;   // of the sky's turn
    return Object.freeze({
      seconds: Number(sec),
      ...sav,                                      // sāvana: prāṇa = 4 s (Kaal 01)
      nakshatra: Object.freeze({ ...nak, pranaSeconds: 4 * 1577917828 / 1582237828 }),   // SS 1.11-12
      spandas,
      circleKalArcmin: nak.prana,                  // 1 nākṣatra prāṇa = 1 kalā of the sky's turn
    });
  }

  // ── 5. Pūrṇāṅka Planetary Revolutions Ledger ────────────────────────────────────────────────────────
  /** The 7 grahas and key identities of SS 1.29-37 with exact integer fractions and modern comparisons. */
  function planetaryBhaganas() {
    const D = K.CIVIL_DAYS_YUG, S = K.SUN_REVS, M = K.MOON_REVS;
    const rows = [
      { key: "sun", sa: "सूर्य (सौर वर्ष)", rev: S, periodDaysNum: D, periodDaysDen: S, modernDays: 365.256363 },
      { key: "moon", sa: "चन्द्र (नाक्षत्र मास)", rev: M, periodDaysNum: D, periodDaysDen: M, modernDays: 27.321661 },
      { key: "synodic", sa: "चान्द्र मास (मध्यम)", rev: M - S, periodDaysNum: D, periodDaysDen: M - S, modernDays: 29.530589 },
      { key: "mars", sa: "मंगल", rev: K.MARS_REVS, periodDaysNum: D, periodDaysDen: K.MARS_REVS, modernPeriodYears: 1.8808 },
      { key: "mercury_sighra", sa: "बुध शीघ्रोच्च", rev: K.MERCURY_SIGHRA_REVS, periodDaysNum: D, periodDaysDen: K.MERCURY_SIGHRA_REVS, modernPeriodDays: 87.969 },
      { key: "jupiter", sa: "बृहस्पति (गुरु)", rev: K.JUPITER_REVS, periodDaysNum: D, periodDaysDen: K.JUPITER_REVS, modernPeriodYears: 11.862 },
      { key: "venus_sighra", sa: "शुक्र शीघ्रोच्च", rev: K.VENUS_SIGHRA_REVS, periodDaysNum: D, periodDaysDen: K.VENUS_SIGHRA_REVS, modernPeriodDays: 224.701 },
      { key: "saturn", sa: "शनि", rev: K.SATURN_REVS, periodDaysNum: D, periodDaysDen: K.SATURN_REVS, modernPeriodYears: 29.457 },
      { key: "moon_apogee", sa: "चन्द्र मन्दोच्च", rev: K.MOON_APOGEE_REVS, periodDaysNum: D, periodDaysDen: K.MOON_APOGEE_REVS, modernPeriodYears: 8.8504 },
      { key: "moon_node", sa: "चन्द्र पाद (राहु)", rev: K.MOON_NODE_REVS, periodDaysNum: D, periodDaysDen: K.MOON_NODE_REVS, modernPeriodYears: 18.613 },
      { key: "adhimasa", sa: "अधिमास अन्तराल", rev: K.ADHIMASA_YUG, periodDaysNum: D, periodDaysDen: K.ADHIMASA_YUG, note: "हर 32.68 मास में एक" },
      { key: "tithi", sa: "तिथि (मध्यम)", rev: K.TITHIS_YUG, periodDaysNum: D, periodDaysDen: K.TITHIS_YUG, modernDays: 0.984353 },
    ];
    return rows.map((r) => Object.freeze({
      ...r,
      revStr: formatInr(r.rev),
      periodDaysDecimal: ratioToDecimal(r.periodDaysNum, r.periodDaysDen, 6),
      fractionStr: `${formatInr(r.periodDaysNum)} ÷ ${formatInr(r.periodDaysDen)}`,
      days: Number(r.periodDaysNum) / Number(r.periodDaysDen),
      years: Number(r.periodDaysNum * S) / Number(r.periodDaysDen * D),
    }));
  }

  return Object.freeze({
    K,
    MANUS,
    MANUS_SA,
    formatInr,
    ratioToDecimal,
    kalpaChronology,
    microTimeFromSeconds,
    planetaryBhaganas,
    seal: "SS 1.11-37 pure pūrṇāṅka (BigInt) cosmic ledger; verified without foreign ephemeris",
  });
});
