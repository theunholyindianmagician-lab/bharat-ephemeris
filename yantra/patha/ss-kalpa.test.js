"use strict";
// ss-kalpa.test.js — test suite for Sūrya-Siddhānta cosmic pūrṇāṅka chronometry (ss-kalpa.js)
const assert = require("node:assert/strict");
const { test } = require("node:test");
const SK = require("./ss-kalpa.js");

const K = SK.K;

test("[SS 1.11-12] micro-time lattice: 21,600 breaths = 21,600 kalā of the star-wheel turn", () => {
  assert.equal(K.PRANA_PER_DAY, 21600n);
  assert.equal(K.GURVAKSHARA_PER_DAY, 216000n);
  assert.equal(K.SECONDS_PER_DAY, 86400n);
  assert.equal(K.SECONDS_PER_PRANA, 4n);
  assert.equal(K.PRANA_PER_DAY * K.SECONDS_PER_PRANA, K.SECONDS_PER_DAY);

  // Spanda lattice (2⁸·3⁸·5⁸ = 30⁸ = 656,100,000,000 per turn, D1/D1a)
  assert.equal(K.SPANDAS_PER_DAY, 656100000000n);
  assert.equal(K.SPANDAS_PER_DAY / K.PRANA_PER_DAY, K.SPANDAS_PER_PRANA);
  assert.equal(K.SPANDAS_PER_PRANA, 30375000n);
  assert.equal(K.SPANDAS_PER_PRANA / 10n, K.SPANDAS_PER_GURVAKSHARA);
  assert.equal(K.SPANDAS_PER_GURVAKSHARA, 3037500n);
  assert.equal(K.SPANDAS_PER_DAY / 1296000n, K.SPANDAS_PER_ARCSEC);
  assert.equal(K.SPANDAS_PER_ARCSEC, 506250n);
});

test("[SS 1.15-17] Caturyuga 4:3:2:1 ratio and divine year identities", () => {
  assert.equal(K.DIVYA_YEARS_SATYA, 4800n);
  assert.equal(K.DIVYA_YEARS_TRETA, 3600n);
  assert.equal(K.DIVYA_YEARS_DVAPARA, 2400n);
  assert.equal(K.DIVYA_YEARS_KALI, 1200n);
  assert.equal(K.DIVYA_YEARS_MAHAYUGA, 12000n);
  assert.equal(K.DIVYA_YEARS_SATYA + K.DIVYA_YEARS_TRETA + K.DIVYA_YEARS_DVAPARA + K.DIVYA_YEARS_KALI, K.DIVYA_YEARS_MAHAYUGA);

  assert.equal(K.YEARS_SATYA, 1728000n);
  assert.equal(K.YEARS_TRETA, 1296000n);
  assert.equal(K.YEARS_DVAPARA, 864000n);
  assert.equal(K.YEARS_KALI, 432000n);
  assert.equal(K.YEARS_MAHAYUGA, 4320000n);
  assert.equal(K.YEARS_SATYA + K.YEARS_TRETA + K.YEARS_DVAPARA + K.YEARS_KALI, K.YEARS_MAHAYUGA);

  // Exact 4:3:2:1 percentages: 40%, 30%, 20%, 10%
  assert.equal(K.YEARS_SATYA * 100n / K.YEARS_MAHAYUGA, 40n);
  assert.equal(K.YEARS_TRETA * 100n / K.YEARS_MAHAYUGA, 30n);
  assert.equal(K.YEARS_DVAPARA * 100n / K.YEARS_MAHAYUGA, 20n);
  assert.equal(K.YEARS_KALI * 100n / K.YEARS_MAHAYUGA, 10n);
});

test("[SS 1.18-21] Manvantara & Kalpa: 14 Manus (994) + 15 Sandhyās (6) = 1,000 Mahāyugas exactly", () => {
  assert.equal(K.MAHAYUGA_PER_MANVANTARA, 71n);
  assert.equal(K.MANVANTARAS_IN_KALPA, 14n);
  assert.equal(K.SANDHYAS_IN_KALPA, 15n);

  const manuMahayugas = K.MANVANTARAS_IN_KALPA * K.MAHAYUGA_PER_MANVANTARA;  // 14 × 71 = 994
  assert.equal(manuMahayugas, 994n);

  // Each Sandhyā is 1 Satya Yuga = 1,728,000 yr = 0.4 Mahāyuga:
  // 15 × 1,728,000 = 25,920,000 yr = 6 Mahāyugas (6 × 4,320,000 = 25,920,000)
  const sandhyaYearsTotal = K.SANDHYAS_IN_KALPA * K.YEARS_SANDHYA;
  assert.equal(sandhyaYearsTotal, 25920000n);
  assert.equal(sandhyaYearsTotal / K.YEARS_MAHAYUGA, 6n);

  // Total Mahāyugas in a Kalpa = 994 + 6 = 1,000:
  assert.equal(manuMahayugas + 6n, 1000n);
  assert.equal(K.YEARS_KALPA, 4320000000n);
  assert.equal(1000n * K.YEARS_MAHAYUGA, K.YEARS_KALPA);

  // Brahmā Ahorātra (Day + Night) = 2 × 4.32 bn = 8.64 bn solar years
  assert.equal(K.YEARS_BRAHMA_AHORATRA, 8640000000n);
});

test("[SS 1.20-21] Brahmā's lifespan: 100 years = 36,000 days = 311.04 trillion solar years", () => {
  assert.equal(K.DAYS_IN_BRAHMA_YEAR, 360n);
  assert.equal(K.YEARS_IN_BRAHMA_LIFE, 100n);
  assert.equal(K.TOTAL_DAYS_BRAHMA, 36000n);

  // 1 Brahmā year = 360 × 8.64 billion = 3,110,400,000,000 yr (31 kharab 10 arab 40 crore)
  assert.equal(K.YEARS_BRAHMA_YEAR, 3110400000000n);
  assert.equal(K.DAYS_IN_BRAHMA_YEAR * K.YEARS_BRAHMA_AHORATRA, K.YEARS_BRAHMA_YEAR);

  // 100 Brahmā years = 311.04 trillion years
  assert.equal(K.YEARS_BRAHMA_LIFE, 311040000000000n);
  assert.equal(K.YEARS_IN_BRAHMA_LIFE * K.YEARS_BRAHMA_YEAR, K.YEARS_BRAHMA_LIFE);

  // First Parārdha (50 years = 18,000 days) completed; today is day 18,001:
  assert.equal(K.ELAPSED_BRAHMA_YEARS, 50n);
  assert.equal(K.ELAPSED_BRAHMA_DAYS, 18000n);
  assert.equal(K.CURRENT_BRAHMA_DAY, 18001n);
});

test("[SS 1.24, 1.45-47] Kalpa elapsed chronology and the Sṛṣṭi-kāla resolution", () => {
  const c = SK.kalpaChronology(5127);

  // 1. Exact sum of past periods up to Kali 5127:
  // 6 Manus = 1,84,03,20,000
  // 7 Sandhyas = 1,20,96,000
  // 27 Mahayugas = 11,66,40,000
  // Satya+Treta+Dvapara = 38,88,000
  // Kali = 5,127
  // Sum = 1,97,29,49,127
  assert.equal(c.kalpaYearsElapsed, 1972949127n);
  assert.equal(c.kalpaYearsRemaining, 2347050873n);
  assert.equal(c.kalpaYearsElapsed + c.kalpaYearsRemaining, 4320000000n);

  // 2. Kalpa elapsed percentage ~ 45.6701%
  assert.ok(Math.abs(c.kalpaPercent - 45.6701) < 0.001);

  // 3. Brahmā clock on both dials: Kaal 01's 24-hour round 0.456701 × 24 h = 10:57; his 30-ghaṭī day (SS 1.20) 06:00 + 5.48 h = 11:28
  assert.ok(c.brahmaClock.startsWith("10:57"));
  assert.ok(c.brahmaClockDaylight.startsWith("11:28"));
  assert.ok(Math.abs(c.brahmaGhati - 13.701) < 0.001);
  assert.equal(c.brahmaDayNumber, 18001n);

  // 4. Sṛṣṭi-kāla resolution (SS 1.24):
  // 47,400 divine years = 17,064,000 solar years
  assert.equal(c.srishtiSolarYears, 17064000n);
  assert.equal(c.srishtiSolarYears, 47400n * 360n);

  // Planetary motion elapsed = 1,972,949,127 − 17,064,000 = 1,955,885,127
  assert.equal(c.planetaryMotionYearsElapsed, 1955885127n);

  // At Kali start (kali = 0): 1,955,880,000 solar years
  const c0 = SK.kalpaChronology(0);
  assert.equal(c0.planetaryMotionYearsElapsed, 1955880000n);

  // Exactly 452¾ Mahāyugas (1811/4):
  assert.equal(1955880000n * 4n / K.YEARS_MAHAYUGA, 1811n);
  assert.equal(c0.civilDaysToKaliEpoch, 714402296627n);
  assert.equal(c0.civilDaysToKaliEpoch, (K.CIVIL_DAYS_YUG * 1811n) / 4n);

  // Weekday of Kali epoch (Sunday = 0, Friday = 5):
  // 714,402,296,627 % 7 = 5 (Friday)
  assert.equal(714402296627n % 7n, 5n);
});

test("[SS 1.29-37] pure pūrṇāṅka planetary revolutions: exact quotients match modern observations", () => {
  const p = Object.fromEntries(SK.planetaryBhaganas().map((r) => [r.key, r]));

  // Synodic lunar month: 1,577,917,828 / 53,433,336 = 29.530588 d (NASA: 29.530589)
  assert.equal(p.synodic.fractionStr, "1,57,79,17,828 ÷ 5,34,33,336");
  assert.ok(Math.abs(p.synodic.days - 29.530589) < 0.000002);

  // Sidereal month: 1,577,917,828 / 57,753,336 = 27.321674 d (NASA: 27.321661)
  assert.ok(Math.abs(p.moon.days - 27.321661) < 0.00002);

  // Solar year: 1,577,917,828 / 4,320,000 = 365.258756 d (Modern: 365.256363)
  assert.ok(Math.abs(p.sun.days - 365.258756) < 0.000001);

  // Jupiter sidereal period: 4,320,000 / 364,220 = 11.86096 yr (Modern: 11.862)
  assert.ok(Math.abs(p.jupiter.years - 11.862) < 0.002);

  // Mars: 4,320,000 / 2,296,832 = 1.88085 yr (Modern: 1.8808)
  assert.ok(Math.abs(p.mars.years - 1.8808) < 0.0001);

  // Saturn: 4,320,000 / 146,568 = 29.474 yr (Modern: 29.457)
  assert.ok(Math.abs(p.saturn.years - 29.457) < 0.02);
});

test("micro-time conversion from civil seconds, sāvana (Kaal 01) and nākṣatra (SS 1.11-12)", () => {
  const m = SK.microTimeFromSeconds(3600); // 1 civil hour
  assert.equal(m.prana, 900);             // sāvana: 3600 / 4 = 900 breaths
  assert.equal(m.vinadi, 150);
  assert.equal(m.ghati, 2);
  assert.equal(m.nakshatra.prana, 902);   // 3600 × 1,582,237,828 / (4 × 1,577,917,828) = 902.46 prāṇa
  assert.equal(m.nakshatra.gurvakshara, 4);
  assert.equal(m.circleKalArcmin, 902);   // the sky turns 15.04° in a civil hour
  assert.ok(Math.abs(m.nakshatra.pranaSeconds - 3.98908) < 1e-5);
  assert.equal(SK.microTimeFromSeconds(0).prana, 0);
});
