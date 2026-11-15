'use strict';
/**
 * test-advanced-audit-suite.js — Comprehensive Verification Suite for
 * Advanced Sūrya-Siddhānta Cosmological & Parāśara/Jaimini Astrological Modules.
 */

const assert = require('assert');
const {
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
  evaluateHeliacalVisibility,
  SS_YOGOTARA_CATALOG,
  checkRohiniShakataBheda,
  evaluateLunarMonthStatus,
} = require('../yantra/purnanka-siddhanta-advanced');

const {
  computeAshtakavarga,
  computeArudhaPadas,
  computeJaiminiCharaKarakas,
  computeShadbala,
} = require('../yantra/purnanka-parashara-advanced');

console.log('================================================================');
console.log('  RE-AUDIT VERIFICATION: ADVANCED SIDDHĀNTA & PARĀŚARA ENGINES  ');
console.log('================================================================\n');

function runTest(name, fn) {
  process.stdout.write(`Testing: ${name}... `);
  const t0 = Date.now();
  try {
    fn();
    console.log(`PASSED (${Date.now() - t0} ms)`);
  } catch (err) {
    console.log(`FAILED!\n`);
    console.error(err);
    process.exit(1);
  }
}

// ── Test 1: Sūrya-Siddhānta Ayanāṃśa (Trepidation & Lahiri) ─────────────────
runTest('Sūrya-Siddhānta Canonical Ayanāṃśa Trepidation & Conversions', () => {
  // Epoch 499 CE (Kali year 3600): Ayanamsha MUST be 0.000°
  const ayan499 = computeAyanamshaSuryaSiddhantaTrepidation(499);
  assert.strictEqual(ayan499, 0, 'Ayanamsha at 499 CE must be 0°');

  // Rate check: 1800 years after 499 CE (Year 2299 CE): Amplitude must reach peak +27.000°
  const ayanPeak = computeAyanamshaSuryaSiddhantaTrepidation(499 + 1800);
  assert.strictEqual(ayanPeak, 27, 'Ayanamsha at quarter-cycle must reach peak +27°');

  // Year 2000 CE checks
  const ayan2000SS = computeAyanamshaSuryaSiddhantaTrepidation(2000);
  assert(ayan2000SS > 22 && ayan2000SS < 23, 'SS trepidation in 2000 CE should be ~22.5°');

  const ayan2000Lahiri = computeAyanamshaLahiri(2000);
  assert(Math.abs(ayan2000Lahiri - 23.853) < 0.01, 'Lahiri at J2000 must be ~23.853°');

  // Conversion roundtrip
  const sayana = 180.0;
  const ayan = 24.0;
  const nirayana = sayanaToNirayana(sayana, ayan); // 156.0°
  assert.strictEqual(nirayana, 156);
  const backSayana = nirayanaToSayana(nirayana, ayan);
  assert.strictEqual(backSayana, 180);
});

// ── Test 2: Bimbamāna Angular Diameters & Eclipse Mechanics ─────────────────
runTest('Sūrya-Siddhānta Angular Diameters & Lunar/Solar Eclipse Sādhana', () => {
  const bimbas = computeBimbamanaArcmin(59.136, 790.58);
  assert(bimbas.sunDiameterArcmin > 32 && bimbas.sunDiameterArcmin < 33, 'Sun diameter must be ~32.5 arcmin');
  assert(bimbas.moonDiameterArcmin > 31 && bimbas.moonDiameterArcmin < 33, 'Moon diameter must be ~32.0 arcmin');
  assert(bimbas.shadowDiameterArcmin > 40 && bimbas.shadowDiameterArcmin < 50, 'Earth shadow must be valid');

  // Lunar Eclipse: Sun at 0°, Moon at 180° (Exact opposition), Moon latitude 5' (< half-sum)
  const lunarEc = evaluateLunarEclipse(0, 180, 5);
  assert.strictEqual(lunarEc.isSyzygy, true);
  assert.strictEqual(lunarEc.isEclipse, true);
  assert(lunarEc.magnitude > 0.8, 'Eclipse magnitude must be significant');
  assert(lunarEc.durationMinutes > 60, 'Eclipse duration must be calculated');

  // No eclipse when Moon latitude is 60' (well outside shadow)
  const noEc = evaluateLunarEclipse(0, 180, 60);
  assert.strictEqual(noEc.isEclipse, false);
  assert.strictEqual(noEc.magnitude, 0);

  // Solar Eclipse: Sun at 0°, Moon at 0° (New Moon), Moon latitude 3'
  const solarEc = evaluateSolarEclipse(0, 0, 3, 0, require('../yantra/meridian.js').UJJAYINI_LAT_DEG, 0);   // the site's latitude, local noon (the Sun up), ayanāṃśa 0
  assert.strictEqual(solarEc.isSyzygy, true);
  assert.strictEqual(solarEc.isEclipse, true);
  assert(solarEc.magnitude > 0);
});

// ── Test 3: Mahāpāta (Krānti-Sāmya / Vaidhṛta & Vyatīpāta) ──────────────────
runTest('Sūrya-Siddhānta Mahāpāta (Vaidhṛta & Vyatīpāta Sādhana)', () => {
  // Vyatīpāta case: Sun at 45° Sāyana, Moon at 135° Sāyana (Sum = 180°, opposite Ayana)
  const vyatipata = evaluatePata(45, 135, 0);
  assert.strictEqual(vyatipata.isPataActive, true);
  assert(vyatipata.pataType.includes('Vyatīpāta'));
  assert(vyatipata.declinationDiffDeg < 0.1);

  // Vaidhṛta case: Sun at 45° Sāyana, Moon at 315° Sāyana (Sum = 360°, same Ayana)
  const vaidhrita = evaluatePata(45, 315, 0);
  assert.strictEqual(vaidhrita.isPataActive, true);
  assert(vaidhrita.pataType.includes('Vaidhṛta'));
  assert(vaidhrita.declinationDiffDeg < 0.1);

  // Non-pāta case: Sun at 0°, Moon at 90°
  const noPata = evaluatePata(0, 90, 0);
  assert.strictEqual(noPata.isPataActive, false);
});

// ── Test 4: Heliacal Risings, Yogotārās, & Adhika/Kṣaya Māsa ─────────────────
runTest('Heliacal Risings (Kālāṃśas), Yogotārās & Adhika Māsa Sādhana', () => {
  // Jupiter Kālāṃśa = 11°. If Jupiter is 5° from Sun -> Must be Asta
  const jupAsta = evaluateHeliacalVisibility('jupiter', 105, 100);
  assert.strictEqual(jupAsta.isAsta, true);
  assert.strictEqual(jupAsta.isVisible, false);

  // Jupiter at 30° from Sun -> Must be Udaya
  const jupUdaya = evaluateHeliacalVisibility('jupiter', 130, 100);
  assert.strictEqual(jupUdaya.isAsta, false);
  assert.strictEqual(jupUdaya.isVisible, true);
  assert(jupUdaya.heliacalState.includes('Western Evening Star'));

  // 27 Yogotaras Catalog
  assert.strictEqual(SS_YOGOTARA_CATALOG.length, 27);
  const rohini = SS_YOGOTARA_CATALOG.find(y => y.name === 'Rohiṇī');
  assert.strictEqual(rohini.dhruvakaDeg, 49.5);
  assert.strictEqual(rohini.vikshepaDeg, -5.0);

  // Rohini Shakata Bheda
  const shakata = checkRohiniShakataBheda(49.0, -4.5);
  assert.strictEqual(shakata.isShakataBheda, true);

  // Adhika Māsa (0 solar ingresses between 2 new moons)
  const adhika = evaluateLunarMonthStatus(2, 2);
  assert.strictEqual(adhika.isAdhika, true);
  assert.strictEqual(adhika.isKshaya, false);

  // Normal Month (1 solar ingress)
  const normal = evaluateLunarMonthStatus(2, 3);
  assert.strictEqual(normal.isAdhika, false);
  assert.strictEqual(normal.status, 'Śuddha (Normal)');
});

// ── Test 5: Parāśara Complete Aṣṭakavarga (337 Bindus Invariant) ─────────────
runTest('Parāśara 8-Table Aṣṭakavarga & 337 Sarvāṣṭakavarga Invariant', () => {
  // Sample planetary signs:
  // Sun in Aries (0), Moon in Taurus (1), Mars in Gemini (2), Mercury in Aries (0),
  // Jupiter in Cancer (3), Venus in Pisces (11), Saturn in Libra (6), Lagna in Leo (4)
  const signs = {
    sun: 0,
    moon: 1,
    mars: 2,
    mercury: 0,
    jupiter: 3,
    venus: 11,
    saturn: 6,
    lagna: 4,
  };

  const av = computeAshtakavarga(signs);

  // Check individual Bhinnāṣṭakavarga totals match canonical totals exactly!
  assert.strictEqual(av.bhinnashtakavarga.sun.totalBindus, 48, 'Sun AV total must be 48');
  assert.strictEqual(av.bhinnashtakavarga.moon.totalBindus, 49, 'Moon AV total must be 49');
  assert.strictEqual(av.bhinnashtakavarga.mars.totalBindus, 39, 'Mars AV total must be 39');
  assert.strictEqual(av.bhinnashtakavarga.mercury.totalBindus, 54, 'Mercury AV total must be 54');
  assert.strictEqual(av.bhinnashtakavarga.jupiter.totalBindus, 56, 'Jupiter AV total must be 56');
  assert.strictEqual(av.bhinnashtakavarga.venus.totalBindus, 52, 'Venus AV total must be 52');
  assert.strictEqual(av.bhinnashtakavarga.saturn.totalBindus, 39, 'Saturn AV total must be 39');

  // Check Sarvāṣṭakavarga grand sum = EXACTLY 337!
  assert.strictEqual(av.totalSarvashtakavarga, 337, 'Sarvāṣṭakavarga total must be exactly 337');
  assert.strictEqual(av.is337Invariant, true);

  // Trikona & Ekadhipatya Shodhana
  for (const p of ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn']) {
    const origSum = av.bhinnashtakavarga[p].totalBindus;
    const trikonaSum = av.trikonaReduced[p].reduce((a, b) => a + b, 0);
    const ekadhipatyaSum = av.ekadhipatyaReduced[p].reduce((a, b) => a + b, 0);

    assert(trikonaSum <= origSum, 'Trikona reduction must reduce or maintain bindus');
    assert(ekadhipatyaSum <= trikonaSum, 'Ekadhipatya reduction must reduce or maintain bindus');
    assert(av.shodhyaPinda[p].totalPinda > 0, 'Shodhya Pinda must be non-zero');
  }
});

// ── Test 6: Arudha Padas (AL/UL), Jaimini Chara Karakas & Ṣaḍbala ────────────
runTest('Arudha Padas (AL/UL), Jaimini 7 Chara Karakas & Ṣaḍbala Strengths', () => {
  const lagnaSign = 4; // Leo (Sun lord)
  const planetarySigns = {
    sun: 4,      // Sun in own sign Leo (1st house) -> AL falls in 10th (Taurus / sign 1)
    moon: 1,
    mars: 9,
    mercury: 5,
    jupiter: 8,
    venus: 1,
    saturn: 6,
  };

  const arudhas = computeArudhaPadas(lagnaSign, planetarySigns);
  // Exception rule: Lord in 1st house -> falls in 10th from house!
  // House 4 (Leo) + 9 = sign 1 (Taurus)
  assert.strictEqual(arudhas.AL.arudhaSign, 1, 'AL for Leo lagna with Sun in Leo must fall in Taurus (10th house)');
  assert(arudhas.UL !== undefined, 'Upapada Lagna (UL) must exist');
  assert(arudhas.A7 !== undefined, 'Dāra Pada (A7) must exist');

  // Jaimini Chara Karakas
  const planetaryDegrees = {
    sun: 14.5,     // 14.5°
    moon: 28.2,    // 28.2° -> Highest degree -> Ātmakāraka (AK)!
    mars: 2.1,     // 2.1°  -> Lowest degree  -> Dārakāraka (DK)!
    mercury: 21.8, // 21.8° -> 2nd highest   -> Amātyakāraka (AmK)
    jupiter: 19.4, // 19.4° -> 3rd highest   -> Bhrātṛkāraka (BK)
    venus: 16.3,   // 16.3° -> 4th highest   -> Mātṛkāraka (MK)
    saturn: 11.0,  // 11.0° -> 5th highest   -> Putrakāraka (PK)
  };

  const chara = computeJaiminiCharaKarakas(planetaryDegrees);
  assert.strictEqual(chara.charaKarakas.AK.graha, 'moon', 'Moon must be Atmakaraka');
  assert.strictEqual(chara.charaKarakas.AmK.graha, 'mercury', 'Mercury must be Amatyakaraka');
  assert.strictEqual(chara.charaKarakas.DK.graha, 'mars', 'Mars must be Darakaraka');
  assert(chara.karakamshaSign >= 0 && chara.karakamshaSign <= 11);

  // Parāśara Ṣaḍbala
  const mockPlanets = {
    sun: { spashtaDeg: 10, isRetrograde: false },     // Aries exalted
    moon: { spashtaDeg: 35, isRetrograde: false },    // Taurus exalted
    mars: { spashtaDeg: 280, isRetrograde: false },   // Capricorn exalted
    mercury: { spashtaDeg: 165, isRetrograde: false },// Virgo exalted
    jupiter: { spashtaDeg: 95, isRetrograde: true },  // Cancer exalted + retrograde
    venus: { spashtaDeg: 355, isRetrograde: false },  // Pisces exalted
    saturn: { spashtaDeg: 200, isRetrograde: false }, // Libra exalted
  };

  const shadbala = computeShadbala(mockPlanets, 0, true);
  for (const p of ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn']) {
    assert(shadbala[p].totalRupas > 0, `${p} must have positive total Rupas`);
    assert(shadbala[p].strengthRatio > 0, `${p} strength ratio must be positive`);
    assert.strictEqual(typeof shadbala[p].isStrong, 'boolean');
  }
});

console.log('\n================================================================');
console.log('  ALL 6/6 ADVANCED RE-AUDIT TEST SUITES PASSED DETERMINISTICALLY! ');
console.log('================================================================\n');
