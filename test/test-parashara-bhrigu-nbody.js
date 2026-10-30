'use strict';
/**
 * test-parashara-bhrigu-nbody.js
 *
 * Deterministic Verification Suite for:
 * 1. Parāśara Ṣoḍaśavargas (D1–D60) & Candra Kalā Nādī D150
 * 2. Parāśara Viṃśottarī Micro-Daśā to Spanda level & Special Lagnas
 * 3. Bhṛgu Chakra Paddhati (BCP), Bhṛgu Bindu & Prāṇa-Zodiac 1:1 Law
 * 4. Pure Integer Symplectic N-Body Gravitational Resonances
 */

const assert = require('assert');
const engine = require('../yantra/index');

console.log('================================================================');
console.log('  PARĀŚARA · BHṚGU · INTEGER N-BODY ENGINE VERIFICATION SUITE   ');
console.log('================================================================\n');

let testsPassed = 0;

function runTest(name, fn) {
  try {
    process.stdout.write(`Testing: ${name}... `);
    const start = Date.now();
    fn();
    const elapsed = Date.now() - start;
    console.log(`PASSED (${elapsed} ms)`);
    testsPassed++;
  } catch (err) {
    console.log(`FAILED!`);
    console.error(err);
    process.exit(1);
  }
}

// ── Test 1: Parāśara Ṣoḍaśavargas (D1–D60) Exact Rational Divisions ─────────
runTest('Parāśara Ṣoḍaśavargas (D1 to D60) & Candra Kalā Nādī D150', () => {
  // Test position: Sun at 5° Leo (4 * 1800' + 300' = 7500' arcmin)
  const sunArcmin = engine.Q(7500n, 1n);
  const vargas = engine.evaluateShodashavargas(sunArcmin);

  // D1: Leo
  assert.strictEqual(vargas.d1.rashi.name, 'Siṃha (सिंह)');
  assert.strictEqual(vargas.d1.rashiIndex, 4);

  // D2: Horā (Leo is odd sign, 5° is in first 15° -> ruled by Sun/Leo)
  assert.strictEqual(vargas.d2.rashiIndex, 4);
  assert.strictEqual(vargas.d2.rashi.name, 'Siṃha (सिंह)');

  // D3: Drekkāṇa (0 to 10° is 1st decanate -> same sign = Leo)
  assert.strictEqual(vargas.d3.rashiIndex, 4);

  // D9: Navāṃśa (Leo is Fire sign, starts from Aries. 5° is in 2nd pada (3°20' to 6°40') = Taurus)
  assert.strictEqual(vargas.d9.rashiIndex, 1);
  assert.strictEqual(vargas.d9.rashi.name, 'Vṛṣabha (वृषभ)');

  // D60: Ṣaṣṭyaṃśa (5° = 300' / 30' = 10th part -> index 11)
  assert.strictEqual(vargas.d60.shashtyamshaIndex, 11);
  assert.strictEqual(vargas.d60.deity.includes('Māyā'), true);

  // D150: Candra Kalā Nādī (300' / 12' = 25th part -> index 26)
  assert.strictEqual(vargas.d150Nadi.nadiIndex, 26);
  assert.strictEqual(vargas.d150Nadi.bhaga, 'Pūrva Bhāga (0–6\')');

  // Vaiśeṣikāṃśa scoring
  const score = engine.computeVaishesikakshaScore('Sun', sunArcmin);
  assert(score.beneficialVargaHits >= 2);
});

// ── Test 2: Parāśara Viṃśottarī Micro-Daśā Down to Spandas ───────────────────
runTest('Viṃśottarī Daśā 6-Tier Hierarchy down to Spanda Resolution', () => {
  // Total years must strictly equal 120
  const sumYears = engine.VIMSHOTTARI_LORDS.reduce((sum, item) => sum + item.years, 0);
  assert.strictEqual(sumYears, 120);

  // Moon at 0° Aries (Aśvinī Nakṣatra, ruled by Ketu, 7 years)
  const balance = engine.computeDashaBalanceAtBirth(engine.Q(0n, 1n));
  assert.strictEqual(balance.startingLord, 'Ketu');
  assert.strictEqual(balance.balanceYears, 7);

  // Evaluate at 1000 days from birth
  const micro = engine.computeMicroDashaAtInstant(engine.Q(0n, 1n), engine.Q(1000n, 1n));
  assert(micro.hierarchy.mahadasha.lord);
  assert(micro.hierarchy.antardasha.lord);
  assert(micro.hierarchy.pratyantardasha.lord);
  assert(micro.hierarchy.sukshmadasha.totalHours > 0);
  assert(micro.hierarchy.pranadasha.totalMinutes > 0);
  assert(micro.hierarchy.dehadasha.totalSeconds > 0);
  assert(BigInt(micro.hierarchy.dehadasha.totalSpandas) > 0n);
});

// ── Test 3: Parāśara Special Lagnas & Respiration Sync ───────────────────────
runTest('Parāśara 4 Special Lagnas & Prāṇapada Respiration Rectification', () => {
  // Sun at 0° Aries, 2 hours (5 ghatis) elapsed from sunrise
  const lagnas = engine.computeParasharaSpecialLagnas(engine.Q(0n, 1n), engine.Q(2n, 1n));

  // Bhāva Lagna: Advances 1 sign (30°) every 2 hours -> after 2h, must be exactly Taurus (1)
  assert.strictEqual(lagnas.bhavaLagna.rashiIndex, 1);
  assert.strictEqual(lagnas.bhavaLagna.degreesInRashi, 0);

  // Horā Lagna: Advances 1 sign every 1 hour -> after 2h, must be exactly Gemini (2)
  assert.strictEqual(lagnas.horaLagna.rashiIndex, 2);
  assert.strictEqual(lagnas.horaLagna.degreesInRashi, 0);

  // Prāṇapada Lagna: 2 hours = 300 vighatis
  // BPHS 5.31–37: rate = 120' per vighati -> 300 * 120' = 36,000' = 600° = 1.666 turns = 240° (Sagittarius)
  assert(lagnas.pranapadaLagna.rashi);
  assert(lagnas.pranapadaLagna.totalLongitudeDeg >= 0);

  // Sarvāṣṭakavarga sum invariant = 337 bindus
  assert.strictEqual(engine.ASHTAKAVARGA_BINDU_TOTALS.TotalSarvashtakavarga, 337);
});

// ── Test 4: Bhṛgu Chakra Paddhati & Bhṛgu Bindu Destiny Point ─────────────────
runTest('Bhṛgu Chakra Paddhati (BCP) & Bhṛgu Bindu Midpoint', () => {
  // Native at age 27.5 (28th running year)
  // 28 mod 12 = 4 -> activates 4th house!
  const bcp = engine.computeBhriguChakraProgression(27.5, 0);
  assert.strictEqual(bcp.currentRunningYear, 28);
  assert.strictEqual(bcp.bcpCycleNumber, 3);
  assert.strictEqual(bcp.activeYearHouse.house, 4);
  assert.strictEqual(bcp.activeYearHouse.name, 'Sukha Bhāva');

  // Bhṛgu Bindu: Moon at 30° (Taurus 0° = 1800'), Rahu at 90° (Cancer 0° = 5400')
  // Midpoint should be exactly 60° (Gemini 0° = 3600')
  const bb = engine.computeBhriguBindu(engine.Q(1800n, 1n), engine.Q(5400n, 1n));
  assert.strictEqual(bb.bhriguBinduDeg, 60);
  assert.strictEqual(bb.rashi, 'Mithuna');

  // Bhṛgu Prāṇa-Zodiac 1:1 Identity
  const pranaLaw = engine.verifyBhriguPranaZodiacIdentity();
  assert.strictEqual(pranaLaw.pranasPerNakshatraAhoratra, 21600);
  assert.strictEqual(pranaLaw.arcminutesInZodiac, 21600);
  assert.strictEqual(pranaLaw.exactPranaToZodiacRatio, '1/1');
  assert.strictEqual(pranaLaw.isPerfectIsomorphism, true);
});

// ── Test 5: Pure Integer Symplectic N-Body Gravitational Resonances ─────────
runTest('Integer N-Body 5:2 Jupiter-Saturn Resonance & Tidal Perturbation', () => {
  const nbody = require('../gurutva/purnanka-nbody-engine').evaluateIntegerNBodySystem();   // the owner's integer n-body engine lives in gurutva/ since 2026-10-30 (not served by yantra/)

  // Jupiter-Saturn 5:2 resonance cycle must equal ~882.8 years
  const js = nbody.jupiterSaturnResonance;
  assert(js.emergentResonanceCycleYears > 880 && js.emergentResonanceCycleYears < 885);

  // 3-Body Sun-Earth-Moon Evection must be ~75.6' arcmin and Variation ~37.8'
  const tides = nbody.sunEarthMoonThreeBody;
  assert(tides.emergentEvectionArcmin > 70 && tides.emergentEvectionArcmin < 80);
  assert(tides.emergentVariationArcmin > 35 && tides.emergentVariationArcmin < 40);

  // Venus-Earth 13:8 resonance pentagram must produce 5 petals at 72°
  const venus = nbody.venusEarthPentagram;
  assert.strictEqual(venus.pentagramPetals, 5);
  assert.strictEqual(venus.angleBetweenPetalsDeg, 72);
  assert(venus.resonancePrecisionPercent > 99.9);
});

console.log('\n================================================================');
console.log(`  ALL ${testsPassed}/5 TEST SUITES PASSED DETERMINISTICALLY!      `);
console.log('================================================================\n');
