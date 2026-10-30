'use strict';
/**
 * test-purnanka-engine.js — Ultra-Fast Deterministic Verification Suite (< 500 ms)
 *
 * Verifies all 7 Mathematical, Chronometric, and Physical Pillars:
 * 1. Spanda Lattice Exact Rational Arithmetic & GCD
 * 2. Kāla-Chakra Hierarchies (Spanda to Kalpa to Mahākalpa)
 * 3. Planetary Mahāyuga Integer Bhagaṇas & Mādhava Sine Table
 * 4. Bounded Bounded 883-yr Great Inequality Harmonic (No Polynomial Divergence)
 * 5. Gravitational Accelerations on Human Body (Mars vs 70kg Companion at 0.5m)
 * 6. Navagraha Temple Maṇḍala Vāstu & Kepler 3rd Law Linearity
 * 7. Discrete Spanda Pañcāṅga (5 Limbs) & Integer Bisection
 */

const assert = require('assert');
const engine = require('../yantra/index');

console.log('================================================================');
console.log('  SŪRYA-SIDDHĀNTA PŪRṆĀṄKA COSMIC ENGINE — VERIFICATION SUITE   ');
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

// ── Test 1: Spanda Lattice & Rational Exact Arithmetic ──────────────────────
runTest('Spanda Lattice Rational BigInt Arithmetic & Normalization', () => {
  const r1 = new engine.Rational(1n, 3n);
  const r2 = new engine.Rational(2n, 3n);
  const sum = r1.add(r2);
  assert.strictEqual(sum.n, 1n);
  assert.strictEqual(sum.d, 1n);

  const sub = r2.sub(r1);
  assert.strictEqual(sub.n, 1n);
  assert.strictEqual(sub.d, 3n);

  const mul = r1.mul(r2);
  assert.strictEqual(mul.n, 2n);
  assert.strictEqual(mul.d, 9n);

  const div = r1.div(r2);
  assert.strictEqual(div.n, 1n);
  assert.strictEqual(div.d, 2n);

  // Exact lattice constant check: 30^8 = 2^8 * 3^8 * 5^8 (owner D1/D1a: spandas of the nākṣatra turn)
  const expectedLattice = 30n ** 8n;
  assert.strictEqual(engine.N_SPANDAS, expectedLattice);
  assert.strictEqual(engine.N_SPANDAS, 656100000000n); assert.strictEqual(expectedLattice, (2n ** 8n) * (3n ** 8n) * (5n ** 8n));
});

// ── Test 2: Chronometry & Mahāyuga Ratios ────────────────────────────────────
runTest('Kāla-Chakra Micro-to-Macro Invariants & Kalpa Chronometry', () => {
  const chrono = engine.kalpaChronometry();
  assert.strictEqual(engine.KALPA_HIERARCHY.TOTAL_KALPA_MAHAYUGAS, 1000n);
  assert.strictEqual(engine.KALPA_HIERARCHY.KALPA_SOLAR_YEARS, 4320000000n);
  assert.strictEqual(engine.KALPA_CIVIL_DAYS, 1577917828000n);
  assert.strictEqual(chrono.sristiKalaSolarYears, 17064000n);
  assert.strictEqual(chrono.planetaryCivilDaysBeforeKali, 714402296627n);

  // Caturyuga 4:3:2:1 dharma ratios
  assert.strictEqual(engine.CATURYUGA.SOLAR_YEARS.SATYA, 1728000n);
  assert.strictEqual(engine.CATURYUGA.SOLAR_YEARS.TRETA, 1296000n);
  assert.strictEqual(engine.CATURYUGA.SOLAR_YEARS.DVAPARA, 864000n);
  assert.strictEqual(engine.CATURYUGA.SOLAR_YEARS.KALI, 432000n);
});

// ── Test 3: Sūrya-Siddhānta Sine Table & Madhava Polynomial ─────────────────
runTest('SS 24-Sine Table & Mādhava Rational Trigonometry', () => {
  // Sine of 0° = 0
  assert.strictEqual(engine.ssSineRational(0n).n, 0n);

  // Sine of 90° (5400') = R = 3438'
  const sin90 = engine.ssSineRational(5400n);
  assert.strictEqual(sin90.n, 3438n);

  // Sine of 30° (1800') should be ~ 3438 / 2 = 1719'
  const sin30 = engine.ssSineRational(1800n);
  assert.strictEqual(sin30.n, 1719n);

  // Madhava rational polynomial matches sine table within 2.5 arcminutes (SS R=3438 vs true R=3437.75)
  const madhava90 = engine.madhavaSineRational(5400n);
  assert(Math.abs(madhava90.toNumber() - 3437.7467) < 0.01, "Mādhava R = 3437′44″48‴ at 90°");
});

// ── Test 4: Bounded Multi-Century GI Harmonics vs Polynomial Drift ───────────
runTest('883-Year Great Inequality Harmonic Boundedness Across 5000 Years', () => {
  // Check that the harmonic does NOT explode at extreme times (-2500 BCE to +2500 CE)
  for (let yr = -2500; yr <= 2500; yr += 250) {
    const jupMeanDeg = (yr * 360) / 11.862;
    const satMeanDeg = (yr * 360) / 29.457;
    const gi = engine.greatInequalityHarmonics(jupMeanDeg, satMeanDeg);

    // Jupiter perturbation must strictly remain bounded within [-1500", +1500"]
    assert(Math.abs(gi.jupiterArcsec) <= 1500, `Jupiter GI exceeded bound at year ${yr}`);
    // Saturn perturbation must strictly remain bounded within [-3500", +3500"]
    assert(Math.abs(gi.saturnArcsec) <= 3500, `Saturn GI exceeded bound at year ${yr}`);
  }
});

// ── Test 5: Gravitational Forces: Mars vs 70kg Companion at 0.5m ─────────────
runTest('Newtonian Astro-Physical Gravity on Human Body', () => {
  const profile = engine.humanGravitationalProfile(70);
  assert.strictEqual(profile.marsLessThanHumanCompanion, true);

  // Mars acceleration at closest approach ~ 1.38e-8 m/s²
  assert(profile.marsAccelerationMs2 > 1.3e-8 && profile.marsAccelerationMs2 < 1.45e-8);
  // Human companion at 0.5m ~ 1.87e-8 m/s²
  assert(profile.companionAccelerationMs2 > 1.8e-8 && profile.companionAccelerationMs2 < 1.95e-8);

  // Rāhu & Ketu mass must be strictly 0
  assert.strictEqual(profile.profile.rahu.massKg, 0);
  assert.strictEqual(profile.profile.rahu.accelerationMs2, 0);
  assert.strictEqual(profile.profile.ketu.massKg, 0);
  assert.strictEqual(profile.profile.ketu.accelerationMs2, 0);

  // Ocean tides: Moon tidal differential must be ~2.18x Sun
  const tides = engine.oceanTidesComparison();
  assert(tides.moonToSunTidalRatio > 2.1 && tides.moonToSunTidalRatio < 2.3);

  // Solar fusion mass-loss = 4.26 Mt/s
  const fusion = engine.solarMassLossRate();
  assert(fusion.massLossRateMegatonsPerSec > 4.2 && fusion.massLossRateMegatonsPerSec < 4.3);
});

// ── Test 6: Navagraha Temple Maṇḍala & Kepler 3rd Law Log-Log Linearity ──────
runTest('Temple Vāstu Geometry & Kepler 3rd Law Slope = 1.5', () => {
  const kepler = engine.verifyKeplersThirdLaw();
  assert.strictEqual(kepler.logLogSlope, 1.5);
  for (const row of kepler.table) {
    // T² / a³ must equal 1.0 within 1.5%
    assert(Math.abs(row.ratioT2toA3 - 1.0) < 0.015, `Kepler ratio failed for ${row.planet}`);
  }

  // Sūrya-Siddhānta Moon period error must be <= 0.0001%
  const accuracy = engine.compareSuryaSiddhantaWithModern();
  const moonComp = accuracy.comparisons.find(c => c.graha.includes('Chandra'));
  assert(Math.abs(moonComp.errorPercent) < 0.0001, 'Moon accuracy exceeds 0.0001%');
});

// ── Test 7: Discrete Spanda Pañcāṅga & Bisection Root-Finder ────────────────
runTest('Spanda Pañcāṅga (5 Limbs) & Integer Bisection Root-Finder', () => {
  // Epoch test (Ahargaṇa 0) — the text's own pañcāṅga
  const pan0 = engine.computePurnankaPanchanga(0n, 0n, { tier: 'patha', patha: 'shuddha' });
  assert.strictEqual(pan0.vara.name, 'Śukravāra'); // Kaliyuga epoch is Friday
  assert.strictEqual(pan0.nakshatra.name, 'Aśvinī');
  assert.strictEqual(pan0.nakshatra.pada, 2); // Moon at 5.04° (pada 2) due to 90° apogee manda equation
  assert.strictEqual(pan0.tithi.paksha, 'Śukla Pakṣa');

  // Spanda-exact bisection on Day 1 (Tithi 2 to 3 transition)
  const anta = engine.findTithiAntaSpanda(1n, 2, { tier: 'patha', patha: 'shuddha' });
  assert(anta > 0n && anta < engine.SAVANA_DAY_SPANDAS.ceil());   // a tick of the turn within the civil day (D1c)
  // Verify that evaluated at (anta - 1000n), tithi is 2, and at (anta + 1000n), tithi has transitioned to 3
  const panBefore = engine.computePurnankaPanchanga(1n, anta - 1000n, { tier: 'patha', patha: 'shuddha' });
  const panAfter = engine.computePurnankaPanchanga(1n, anta + 1000n, { tier: 'patha', patha: 'shuddha' });
  assert.strictEqual(panBefore.tithi.index, 2);
  assert.strictEqual(panAfter.tithi.index, 3);

  // the bīja tier (the default): a tithi end found by the same bisection sits on the tithi's boundary of the bīja Sun and Moon
  let found = 0;
  for (let A = 1872900n; A < 1872906n && !found; A++) {
    const i = engine.computePurnankaPanchanga(A, 0n).tithi.index;
    if (i === 30) continue;                                                  // (the 360°→0° wrap is not a crossing the bisection sees)
    const a = engine.findTithiAntaSpanda(A, i);
    if (a <= 0n || a >= engine.SAVANA_DAY_SPANDAS.ceil()) continue;
    const g = require('../yantra/bija-samskara').bijaGrahas(Number(A) + engine.daysOfTurnSpandas(a).toNumber()).grahas;   // the tick in civil days (D1c)
    const el = ((g.moon.lam - g.sun.lam) % 360 + 360) % 360;
    assert(Math.abs(el - 12 * i) * 3600 < 1, `elongation at the end of tithi ${i}: ${el}`); found++;
  }
  assert(found, 'a tithi end inside the days tried');
  // vāra: just after Laṅkā midnight the bīja tier's day has not yet risen (udayād udayaṃ vāraḥ) — the text counts from midnight
  const pb = engine.computePurnankaPanchanga(1872865n, 0n), pt = engine.computePurnankaPanchanga(1872865n, 0n, { tier: 'patha' });
  assert.strictEqual(pb.tier, 'bija'); assert(pb.sunriseAhargana > 1872864 && pb.sunriseAhargana < 1872865);
  assert.strictEqual((pt.vara.index - pb.vara.index + 7) % 7, 1);
});

// ── Test 8: Pure Traditional Siddhāntic Ahargaṇa & Palabhā Geometry ──────────
runTest('Traditional Siddhāntic Ahargaṇa (No Julian Days) & Palabhā', () => {
  const trad = engine.computeParamparikAhargana(5127, 6, 5);
  // Must match exactly 1,872,865 civil days directly from SS ratios
  assert.strictEqual(trad.ahargana, '1872865');
  assert.strictEqual(trad.varaIndex, 6); // Shanivara (Saturday)

  const aksha = engine.ujjainAkshaGanita();
  assert.strictEqual(aksha.shankuAngula, 12);
  assert.strictEqual(aksha.deshantaraYojana, 0); // Ujjain Prime Meridian = 0
});

// ── Test 9: Paripūrṇa Vedic Siddhānta Engine End-to-End Execution ─────────────
runTest('Paripūrṇa Vedic Engine (Tripraśna, Palabhā, Dinamāna, Saṅkalpa)', () => {
  const v = engine.computeParipurnaVedicEngine();
  assert.strictEqual(v.sthana.nagari, 'अवन्तिका (उज्जयिनी)');
  assert.strictEqual(v.sthana.palabha, `${5 + 8 / 60} अङ्गुल (विषुवच्छाया)`);
  assert.strictEqual(v.panchanga.vara.name, 'शनिवासरः (मन्दवासरः)');
  assert.strictEqual(v.panchanga.tithi.name, 'शुक्ल पक्ष सप्तमी');
  assert.strictEqual(v.panchanga.nakshatra.name, 'पूर्वाषाढा (Pūrvāṣāḍhā)');
  assert.strictEqual(v.panchanga.yoga.name, 'अतिगण्ड');
  assert.strictEqual(v.panchanga.karana.name, 'गर');
  assert(v.sankalpa.includes('अवन्तिकापुर्यां'));
});

// ── Test 10: Sūrya-Siddhānta Śīghraphala & Elongation Bounds ────────────────
runTest('Sūrya-Siddhānta Śīghraphala & Heliocentric Elongation Limits', () => {
  const aharganaQ = engine.Q(1872865n, 1n);
  const meanSun = engine.meanLongitudeArcmin('sun', aharganaQ);
  const mercSighra = engine.meanLongitudeArcmin('mercury_sighra', aharganaQ);
  const venSighra = engine.meanLongitudeArcmin('venus_sighra', aharganaQ);

  // In SS 1.29-34: Mercury and Venus mean motion = Mean Sun!
  // And their orbital revolutions around the Sun are their Śīghrocca.
  assert(mercSighra.toNumber() > 0);
  assert(venSighra.toNumber() > 0);

  // Compute full 4-step Spashta positions
  const merc = engine.computeSpashtaGrahaSS('mercury', aharganaQ);
  const ven = engine.computeSpashtaGrahaSS('venus', aharganaQ);
  const sun = engine.computeSpashtaGrahaSS('sun', aharganaQ);

  // Elongation relative to Sun
  let mercElong = Math.abs(merc.spashtaDeg - sun.spashtaDeg);
  if (mercElong > 180) mercElong = 360 - mercElong;
  let venElong = Math.abs(ven.spashtaDeg - sun.spashtaDeg);
  if (venElong > 180) venElong = 360 - venElong;

  // Mercury must never exceed ~28° elongation; Venus must never exceed ~47° elongation
  assert(mercElong <= 28.5, `Mercury elongation ${mercElong}° exceeds 28.5° limit!`);
  assert(venElong <= 47.5, `Venus elongation ${venElong}° exceeds 47.5° limit!`);

  // Verify across 10 distinct historical epochs (from Day 100,000 to Day 2,000,000)
  for (let d = 100000n; d <= 2000000n; d += 200000n) {
    const q = engine.Q(d, 1n);
    const m = engine.computeSpashtaGrahaSS('mercury', q);
    const v = engine.computeSpashtaGrahaSS('venus', q);
    const s = engine.computeSpashtaGrahaSS('sun', q);

    let me = Math.abs(m.spashtaDeg - s.spashtaDeg);
    if (me > 180) me = 360 - me;
    let ve = Math.abs(v.spashtaDeg - s.spashtaDeg);
    if (ve > 180) ve = 360 - ve;

    assert(me <= 28.5, `Historical Mercury elongation ${me}° exceeds 28.5° at day ${d}!`);
    assert(ve <= 47.5, `Historical Venus elongation ${ve}° exceeds 47.5° at day ${d}!`);
  }
});

// ── Test 11: Catvāraḥ Saṃskārāḥ (4-Step Correction, SS 2.43–45) Full System ──
runTest('Catvāraḥ Saṃskārāḥ (4-Step Epicyclic Correction SS 2.43–45)', () => {
  const aharganaQ = engine.Q(1872865n, 1n);
  const all = engine.computeAllSpashtaGrahasSS(aharganaQ);

  // Verify all 9 planets are defined and have finite, non-NaN coordinates
  const grahas = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu'];
  for (const g of grahas) {
    assert(all[g] !== undefined, `Missing planet: ${g}`);
    assert(!isNaN(all[g].spashtaDeg), `NaN detected for planet ${g}`);
    assert(all[g].spashtaDeg >= 0 && all[g].spashtaDeg < 360, `Out-of-bounds for ${g}: ${all[g].spashtaDeg}`);
  }

  // Verify that the 5 star-planets (Mars, Mercury, Jupiter, Venus, Saturn)
  // have non-zero Śīghraphala applied
  for (const tg of ['mars', 'mercury', 'jupiter', 'venus', 'saturn']) {
    const p = all[tg];
    assert(!p.sighraphala2.eq(0n), `${tg} has zero Śīghraphala! 4-step correction must be active.`);
    assert(!p.mandaphala2.eq(0n), `${tg} has zero Mandaphala! Manda correction must be active.`);
  }

  // Verify Ketu is exact opposition of Rahu (180° away)
  const diffRahuKetu = Math.abs(all.rahu.spashtaDeg - all.ketu.spashtaDeg);
  assert(Math.abs(diffRahuKetu - 180) < 1e-4, 'Ketu is not in exact 180° opposition to Rahu!');
});

console.log('\n================================================================');
console.log(`  ALL ${testsPassed}/11 TEST SUITES PASSED DETERMINISTICALLY!      `);
console.log('================================================================\n');
