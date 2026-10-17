'use strict';
/**
 * test-bhava-guna.js — Verification Suite for the Four Pillars of Cosmogony:
 * 1. २७ नक्षत्र (27 Nakṣatras) — 3 Paryāyas & Traiguṇya
 * 2. १२ भाव (12 Bhāvas) — SS Tripraśna Lagna, MC, Śrīpati Cusps, Sandhis & Chalita
 * 3. ९ ग्रह (9 Grahas) — Sūrya-Siddhānta 4-Step Spashta Positions
 * 4. ३ गुण (3 Guṇas) — Sattva, Rajas, Tamas Composite Equilibrium Matrix
 */

const assert = require('assert');
const engine = require('./index');

console.log('================================================================');
console.log('  FOUR PILLARS OF COSMOGONY: 27 NAKṢATRAS · 12 BHĀVAS · 3 GUṆAS ');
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
    console.log('FAILED!');
    console.error(err);
    process.exit(1);
  }
}

// ── Test 1: Sūrya-Siddhānta Svadīya Udayapramāṇa & 21,600 Asu Invariant ──────
runTest('SS Svadīya Udayapramāṇa Rising Time Sum = Exactly 21,600 Asus (60 Ghaṭīs)', () => {
  const rising = engine.computeSiddhanticRisingTimes(5.1407); // Ujjayinī Palabhā
  assert.strictEqual(rising.lankodaya.length, 12);
  assert.strictEqual(rising.svadeshUdayaAsus.length, 12);

  // The 12 signs rising sum must equal exactly 21,600 asus (prāṇas) = 1 full sidereal day!
  const total = rising.totalAsus;
  assert.strictEqual(Math.round(total), 21600);
});

// ── Test 2: Sūrya-Siddhānta Lagna & Daśama (MC) Sādhana ──────────────────────
runTest('Sūrya-Siddhānta Tripraśna Lagna & Daśama (MC) Sādhana', () => {
  const sunDeg = 179.0619; // Kanyā 29°04'
  const ishtakalaGhati = 27.2692; // ~10h 55m from sunrise
  const coords = engine.computeSiddhanticLagnaAndMC(sunDeg, ishtakalaGhati, 5.1407);

  // At 17:10 LMT, sunset is at ~17:44 LMT -> Lagna must be in Pisces (Mīna, 330° to 360°)
  assert(coords.lagnaDeg >= 330 && coords.lagnaDeg < 360, `Lagna ${coords.lagnaDeg}° is not in Pisces!`);

  // MC must be in Sagittarius (Dhanu, 240° to 270°)
  assert(coords.mcDeg >= 240 && coords.mcDeg < 270, `MC ${coords.mcDeg}° is not in Sagittarius!`);
});

// ── Test 3: Śrīpati Bhāva Sphuṭa (12 Cusps & 12 Sandhis) ────────────────────
runTest('Śrīpati Bhāva Sphuṭa: 12 Cusps, 12 Sandhis & Trisaptaka Quadrants', () => {
  const sphuta = engine.computeSripatiBhavaSphuta(337.0125, 253.9486);
  assert.strictEqual(sphuta.bhavas.length, 12);
  assert.strictEqual(sphuta.sandhis.length, 12);

  // Verify opposite cusps are exactly 180° apart
  const L1 = sphuta.bhavas[0].cuspDeg;
  const L7 = sphuta.bhavas[6].cuspDeg;
  const diff1_7 = Math.abs(L7 - L1);
  assert(Math.abs(diff1_7 - 180) < 1e-3, 'Lagna and 7th Cusp must be exactly 180° apart');

  const L10 = sphuta.bhavas[9].cuspDeg;
  const L4 = sphuta.bhavas[3].cuspDeg;
  const diff4_10 = Math.abs(L10 - L4);
  assert(Math.abs(diff4_10 - 180) < 1e-3, 'MC (10th) and 4th Cusp must be exactly 180° apart');
});

// ── Test 4: Bhāva Chalita Resident Graha Allocation ─────────────────────────
runTest('Bhāva Chalita Planetary Allocation & Sandhi Crossing', () => {
  const result = engine.evaluateFourPillarsCosmicSystem();
  assert(result.bhavaChalita.Saturn, 'Saturn evaluated in Chalita');

  // Saturn at 336°45' with Lagna at 337°00' must be in Bhāva 1 (Tanu Bhāva)!
  assert.strictEqual(result.bhavaChalita.Saturn.assignedBhava, 1, 'Saturn must be in 1st House (Lagna)');
  assert.strictEqual(result.bhavaChalita.Saturn.houseInRashiChart, 1, 'Saturn house in Rashi chart must be 1');
  assert.strictEqual(result.bhavaChalita.Saturn.isShiftedFromRashi, false, 'Saturn in Pisces with Lagna in Pisces should NOT be shifted from Rashi chart');

  // Moon at 254°55' with MC at 253°56' must be in Bhāva 10 (Karma Bhāva)!
  assert.strictEqual(result.bhavaChalita.Moon.assignedBhava, 10, 'Moon must be in 10th House (MC)');

  // Mars at 106°50' must be in Bhāva 5 (Putra Bhāva)!
  assert.strictEqual(result.bhavaChalita.Mars.assignedBhava, 5, 'Mars must be in 5th House');
});

// ── Test 5: 27 Nakṣatras Traiguṇya (9 Rajas, 9 Tamas, 9 Sattva) ─────────────
runTest('27 Nakṣatras 3-Cycle Traiguṇya Partitioning', () => {
  const catalog = engine.NAKSHATRA_TRAIGUNYA_CATALOG;
  assert.strictEqual(catalog.length, 27);

  const cycle1 = catalog.filter(n => n.paryaya === 1);
  const cycle2 = catalog.filter(n => n.paryaya === 2);
  const cycle3 = catalog.filter(n => n.paryaya === 3);

  assert.strictEqual(cycle1.length, 9);
  assert.strictEqual(cycle2.length, 9);
  assert.strictEqual(cycle3.length, 9);

  // Cycle 1 is Rajas (Creation / Utpatti)
  cycle1.forEach(n => assert.strictEqual(n.cycleGuna, 'Rajas'));

  // Cycle 2 is Tamas (Preservation / Sthiti)
  cycle2.forEach(n => assert.strictEqual(n.cycleGuna, 'Tamas'));

  // Cycle 3 is Sattva (Dissolution / Laya / Liberation)
  cycle3.forEach(n => assert.strictEqual(n.cycleGuna, 'Sattva'));
});

// ── Test 6: Tri-Guṇa Composite Equilibrium Matrix ───────────────────────────
runTest('Tri-Guṇa Composite Matrix (100% Invariant & Dominant Prakṛti)', () => {
  const result = engine.evaluateFourPillarsCosmicSystem();
  const matrix = result.triGunaEquilibrium;

  assert(matrix.percentages.sattva > 0, 'Sattva > 0%');
  assert(matrix.percentages.rajas > 0, 'Rajas > 0%');
  assert(matrix.percentages.tamas > 0, 'Tamas > 0%');

  const totalPct = matrix.percentages.sattva + matrix.percentages.rajas + matrix.percentages.tamas;
  assert(Math.abs(totalPct - 100) < 0.1, `Guṇa sum ${totalPct}% must equal 100%`);
  assert(matrix.dominantPrakriti.length > 0, 'Dominant Prakṛti determined');
});

console.log('\n================================================================');
console.log(`  ALL ${testsPassed}/6 BHAVA-GUNA TEST SUITES PASSED DETERMINISTICALLY! `);
console.log('================================================================\n');
