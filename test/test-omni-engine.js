'use strict';
/**
 * test-omni-engine.js — Verification Suite for All 24 Vargas, Gocāra Transits, Multi-Daśās & Master Orchestrator
 */

const assert = require('assert');
const { Rational, Q, N_SPANDAS } = require('../yantra/spanda-lattice');
const { evaluateAll24Vargas, evaluateShodashavargas, RASHIS } = require('../yantra/parashara-hora-vargas');
const {
  computeAshtottariDasha,
  computeYoginiDasha,
  computeMicroDashaAtInstant,
} = require('../yantra/parashara-dasha-engine');
const {
  evaluateFullGochara,
  analyzeSadeSati,
  computeTarabala,
  getKakshyaInfo,
} = require('../yantra/purnanka-gochar-transits');
const { evaluateOmniCosmicSystem } = require('../yantra/omni-cosmic-orchestrator');

console.log('================================================================');
console.log('   OMNI-COSMIC ENGINE VERIFICATION: 24 VARGAS, GOCĀRA, DAŚĀS    ');
console.log('================================================================\n');

let totalTests = 0;
let passedTests = 0;

function runTest(name, fn) {
  totalTests++;
  process.stdout.write(`Testing: ${name}... `);
  const start = Date.now();
  try {
    fn();
    const elapsed = Date.now() - start;
    console.log(`PASSED (${elapsed} ms)`);
    passedTests++;
  } catch (err) {
    console.log(`FAILED!`);
    console.error(err);
    process.exit(1);
  }
}

// ── Test 1: Complete 24 Classical Vargas ─────────────────────────────────────
runTest('All 24 Classical Vargas (D1 to D144) + D150 Nādī on Spanda Lattice', () => {
  // Sample position: Moon in Sagittarius (Dhanu) at 5° 15' = 245° 15' = 14,715'
  const arcminQ = Q(14715n, 1n);
  const vargas = evaluateAll24Vargas(arcminQ);

  const keys = Object.keys(vargas);
  assert.strictEqual(keys.length, 25, 'Should evaluate 24 vargas + D150 Nādī (total 25 keys)');

  // Verify core varga assignments
  assert.strictEqual(vargas.d1.rashi.name, 'Dhanu (धनु)', 'D1 should be Dhanu');
  assert.strictEqual(vargas.d9.division, 'D9', 'D9 present');
  assert.strictEqual(vargas.d10.division, 'D10', 'D10 present');
  assert.strictEqual(vargas.d5.division, 'D5', 'D5 present');
  assert.strictEqual(vargas.d6.division, 'D6', 'D6 present');
  assert.strictEqual(vargas.d8.division, 'D8', 'D8 present');
  assert.strictEqual(vargas.d11.division, 'D11', 'D11 present');
  assert.strictEqual(vargas.d72.division, 'D72', 'D72 present');
  assert.strictEqual(vargas.d81.division, 'D81', 'D81 present');
  assert.strictEqual(vargas.d108.division, 'D108', 'D108 present');
  assert.strictEqual(vargas.d144.division, 'D144', 'D144 present');
  assert.strictEqual(vargas.d150Nadi.division, 'D150', 'D150 present');

  // Verify valid sign indices [0, 11]
  for (const [k, v] of Object.entries(vargas)) {
    if (v.rashiIndex !== undefined) {
      assert(v.rashiIndex >= 0 && v.rashiIndex <= 11, `${k} rashiIndex must be in [0, 11]`);
    }
  }
});

// ── Test 2: Gocāra Transits with Veddha and Father-Son Exemptions ────────────
runTest('Classical Gocāra Transits with Veddha & Father-Son Exceptions', () => {
  const natal = {
    moonRashiIdx: 8, // Sagittarius
    moonNakshatra: 19, // Mūla
    lagnaRashiIdx: 1, // Taurus
  };

  // Transits: Sun in 11th from Moon (Libra, sign 6 => house 11 from Dhanu)
  // Mars in 5th from Moon (Aries, sign 0 => house 5 from Dhanu, which causes Veddha to Sun in 11!)
  const transits = {
    Sun: 200,      // Libra (house 11 from Dhanu) -> benefic, Veddha house = 5
    Moon: 45,      // Taurus (house 6 from Dhanu)
    Mars: 15,      // Aries (house 5 from Dhanu) -> causes Veddha to Sun!
    Mercury: 210,  // Libra
    Jupiter: 65,   // Gemini
    Venus: 140,    // Leo
    Saturn: 325,   // Aquarius (house 3 from Dhanu -> benefic)
    Rahu: 18,      // Aries
    Ketu: 198,     // Libra
  };

  const res = evaluateFullGochara(natal, transits);
  assert(res.transits.Sun.isNaturallyBenefic, 'Sun in 11th from Moon is naturally benefic');
  assert(res.transits.Sun.hasVeddha, 'Mars in 5th house causes Veddha to Sun in 11th');
  assert.strictEqual(res.transits.Sun.veddhaHouse, 5, 'Veddha house should be 5');

  // Father-Son Veddha exception test:
  // Sun in 3rd from Moon (Aquarius), Saturn in 9th (Leo).
  // Ordinarily house 9 causes Veddha to house 3 for Sun, but Saturn is exempted!
  const transitsExempt = {
    Sun: 315,     // Aquarius (3rd from Sagittarius)
    Moon: 45,
    Mars: 180,
    Mercury: 210,
    Jupiter: 65,
    Venus: 85,    // Gemini (house 7 from Dhanu)
    Saturn: 135,  // Leo (9th from Sagittarius -> Veddha position for Sun, but Saturn is Sun's son!)
    Rahu: 18,
    Ketu: 198,
  };

  const resExempt = evaluateFullGochara(natal, transitsExempt);
  assert(resExempt.transits.Sun.isNaturallyBenefic, 'Sun in 3rd is naturally benefic');
  assert.strictEqual(resExempt.transits.Sun.hasVeddha, false, 'Saturn in 9th cannot cause Veddha to Sun (Father-Son exemption)');
});

// ── Test 3: Sāḍe Sātī & Dhayyā Phase Detection ──────────────────────────────
runTest('Sāḍe Sātī 3-Phase Progression & Kantaka / Aṣṭama Dhayyā', () => {
  const natalMoonRashi = 8; // Sagittarius (Dhanu)

  // 1. Saturn in Scorpio (sign 7) => 12th from Dhanu => Phase 1 Rising
  const p1 = analyzeSadeSati(natalMoonRashi, 7, 15.5);
  assert.strictEqual(p1.isSadeSati, true);
  assert(p1.phase.includes('Phase 1'), 'Must be Phase 1 Rising');

  // 2. Saturn in Sagittarius (sign 8) => 1st from Dhanu => Phase 2 Peak
  const p2 = analyzeSadeSati(natalMoonRashi, 8, 12.0);
  assert.strictEqual(p2.isSadeSati, true);
  assert(p2.phase.includes('Phase 2'), 'Must be Phase 2 Peak');

  // 3. Saturn in Capricorn (sign 9) => 2nd from Dhanu => Phase 3 Setting
  const p3 = analyzeSadeSati(natalMoonRashi, 9, 25.0);
  assert.strictEqual(p3.isSadeSati, true);
  assert(p3.phase.includes('Phase 3'), 'Must be Phase 3 Setting');

  // 4. Saturn in Pisces (sign 11) => 4th from Dhanu => Kantaka Dhayyā
  const k = analyzeSadeSati(natalMoonRashi, 11, 10.0);
  assert.strictEqual(k.isSadeSati, false);
  assert.strictEqual(k.isDhayya, true);
  assert(k.dhayyaType.includes('Kantaka'), 'Must be Kantaka Shani');

  // 5. Saturn in Cancer (sign 3) => 8th from Dhanu => Aṣṭama Dhayyā
  const a = analyzeSadeSati(natalMoonRashi, 3, 5.0);
  assert.strictEqual(a.isDhayya, true);
  assert(a.dhayyaType.includes('Aṣṭama'), 'Must be Ashtama Shani');
});

// ── Test 4: Three Classical Daśā Systems ─────────────────────────────────────
runTest('Triple Daśā Systems: Viṃśottarī, Aṣṭottarī (108y) & Yoginī (36y)', () => {
  const moonArcminQ = Q(14715n, 1n); // Mūla Nakṣatra (Nakṣatra #19)
  const elapsedYears = 32.5;

  // Viṃśottarī Micro
  const elapsedDaysQ = Q(BigInt(Math.round(elapsedYears * 365258756)), 1000000n);
  const vims = computeMicroDashaAtInstant(moonArcminQ, elapsedDaysQ);
  assert(vims.hierarchy.mahadasha, 'Viṃśottarī Mahādaśā present');
  assert(vims.hierarchy.dehadasha, 'Viṃśottarī Dehadaśā present down to Spandas');

  // Aṣṭottarī
  const asht = computeAshtottariDasha(moonArcminQ, elapsedYears);
  assert.strictEqual(asht.totalCycleYears, 108);
  assert(asht.activeMahadasha, 'Aṣṭottarī active lord present');
  assert(asht.activeAntardasha, 'Aṣṭottarī antardaśā present');

  // Yoginī
  const yog = computeYoginiDasha(moonArcminQ, elapsedYears);
  assert.strictEqual(yog.totalCycleYears, 36);
  assert(yog.activeYogini, 'Yoginī active name present');
  assert(yog.grahaRuler, 'Yoginī planetary ruler present');
});

// ── Test 5: Master Omni-Engine Integration ──────────────────────────────────
runTest('Master Omni-Engine Orchestrator (End-to-End System Integration)', () => {
  const result = evaluateOmniCosmicSystem({
    ahargana: 1872865,
    subDaySpanda: 299160049720n,   // 1637/3600 of the civil day, the nearest spanda of the turn (D1c)
    age: 33,
    month: 7,
    elapsedYears: 32.5,
  });

  // Verify all sections exist and are populated
  assert(result.planets.Sun && result.planets.Moon, 'Planetary engine populated');
  assert(result.vargasByGraha.Sun.vargas24.d1, '24 Vargas calculated for Sun');
  assert(result.vargasByGraha.Moon.vargas24.d144, 'D144 calculated for Moon');
  assert(result.vargasByGraha.Jupiter.vargas24.d150Nadi, 'D150 Nādī calculated for Jupiter');

  // Verify Daśās
  assert(result.dashas.vimsottari.currentMicroHierarchy, 'Viṃśottarī micro-daśā exists');
  assert(result.dashas.ashtottari.activeMahadasha, 'Aṣṭottarī daśā exists');
  assert(result.dashas.yogini.activeYogini, 'Yoginī daśā exists');

  // Verify Bhṛgu
  assert(result.bhrigu.bcp.activeYearHouse.house >= 1 && result.bhrigu.bcp.activeYearHouse.house <= 12, 'BCP active house is valid (1-12)');
  assert(result.bhrigu.bhriguBindu.bhriguBinduDeg >= 0, 'Bhṛgu Bindu exists');

  // Verify Special Lagnas
  assert(result.specialLagnas.bhavaLagna.totalLongitudeDeg >= 0, 'Bhāva Lagna exists');
  assert(result.specialLagnas.pranapadaLagna.totalLongitudeDeg >= 0, 'Prāṇapada exists');

  // Verify Gocāra
  assert(result.gochara.transits.Saturn, 'Saturn transit evaluated');
  assert(result.gochara.compositeTransitScore !== undefined, 'Transit composite score evaluated');

  // Verify 12 Bhāvas (Cusps, Sandhis, Chalita)
  assert(result.bhavas.lagnaAndMC.lagnaDeg >= 0 && result.bhavas.lagnaAndMC.lagnaDeg < 360, 'Lagna validated');
  assert(result.bhavas.bhavaSphuta.bhavas.length === 12, '12 Bhāvas created');
  assert(result.bhavas.bhavaSphuta.sandhis.length === 12, '12 Bhāva Sandhis created');
  assert(result.bhavas.bhavaChalita.Saturn.assignedBhava >= 1 && result.bhavas.bhavaChalita.Saturn.assignedBhava <= 12, 'Bhāva Chalita validated for Saturn');

  // Verify 3 Guṇas (Sattva, Rajas, Tamas)
  assert(result.triGunaEquilibrium.percentages.sattva > 0, 'Sattva percentage evaluated');
  assert(result.triGunaEquilibrium.percentages.rajas > 0, 'Rajas percentage evaluated');
  assert(result.triGunaEquilibrium.percentages.tamas > 0, 'Tamas percentage evaluated');
  const sumGunaPct = result.triGunaEquilibrium.percentages.sattva + result.triGunaEquilibrium.percentages.rajas + result.triGunaEquilibrium.percentages.tamas;
  assert(Math.abs(sumGunaPct - 100) < 0.1, 'Guṇa percentages sum to 100%');

  // the n-body resonances and the Śrī-yantra geometry left the engine on 2026-10-30 (archived with surya-siddhanta-purnanka-engine)
});

// ── Test 6: Planetary Kinematics, Retrograde, Latitudes, Combustion & Graha Yuddha ──
runTest('Planetary Kinematics, Retrograde, Vikṣepa Latitude, Combustion & Graha Yuddha', () => {
  const result = evaluateOmniCosmicSystem({
    ahargana: 1872865,
    subDaySpanda: 299160049720n,   // 1637/3600 of the civil day, the nearest spanda of the turn (D1c)
    age: 33,
    month: 7,
    elapsedYears: 32.5,
  });

  const planets = result.planets;

  // 1. Sun daily motion ~ 0.99°/day (within [0.95, 1.05])
  assert(planets.Sun.dailyMotionDeg > 0.95 && planets.Sun.dailyMotionDeg < 1.05, 'Sun daily motion is canonical');
  assert.strictEqual(planets.Sun.isRetrograde, false, 'Sun is never retrograde');
  assert.strictEqual(planets.Sun.motionType, 'Mārgī', 'Sun is Mārgī');

  // 2. Saturn at Ahargaṇa 1872865 is retrograde
  assert.strictEqual(planets.Saturn.isRetrograde, true, 'Saturn is retrograde at epoch');
  assert.strictEqual(planets.Saturn.motionType, 'Vakrī', 'Saturn is Vakrī');
  assert(planets.Saturn.dailyMotionDeg < 0, 'Saturn daily motion is negative');

  // 3. Venus at Ahargaṇa 1872865 is retrograde
  assert.strictEqual(planets.Venus.isRetrograde, true, 'Venus is retrograde at epoch');
  assert.strictEqual(planets.Venus.motionType, 'Vakrī', 'Venus is Vakrī');

  // 4. Moon and Venus Vikṣepa (Latitude)
  assert(typeof planets.Moon.vikshepaDeg === 'number', 'Moon Vikṣepa is evaluated');
  assert(typeof planets.Venus.vikshepaDeg === 'number', 'Venus Vikṣepa is evaluated');
  assert(planets.Venus.vikshepaDeg !== 0, 'Venus Vikṣepa is non-zero (signed: south is negative, SS 2.57)');

  // 5. Rāhu and Ketu (served as the Moon's real crossing tracks) are vakrī at this epoch — as a rule; for about 9% of the time,
  //    near the eclipse seasons, a track goes mārgī
  assert.strictEqual(planets.Rahu.isRetrograde, true, 'Rāhu is vakrī at this epoch');
  assert.strictEqual(planets.Ketu.isRetrograde, true, 'Ketu is vakrī at this epoch');
  assert.strictEqual(planets.Rahu.motionType, 'Vakrī', 'Rahu is Vakrī');
  assert.strictEqual(planets.Ketu.motionType, 'Vakrī', 'Ketu is Vakrī');

  // 6. Graha Yuddha detection array exists
  assert(Array.isArray(result.grahaYuddha), 'Graha Yuddha array is present');

  // 7. Yoginī Daśā 0-based offset regression test
  // For Moon in Aśvinī nakshatra (index 1): (1 + 3) / 8 -> Remainder 4 -> 4th Yoginī is Bhrāmarī!
  // In 0-based array, index is (1 + 2) % 8 = 3 -> Bhrāmarī (Lord: Mars)
  const asviniArcmin = Q(400n, 1n); // middle of Aśvinī
  const yDasha = computeYoginiDasha(asviniArcmin, 0);
  assert(yDasha.activeYogini.includes('Bhrāmarī'), 'Aśvinī Moon must start with Bhrāmarī Yoginī');
  assert.strictEqual(yDasha.grahaRuler, 'Mars', 'Bhrāmarī lord is Mars');
});

// ── Test 7: Pure Integer Spanda, Substrate Ring ℤ/9ℤ, Aditi/Diti 648 & Cosmic Egg Integration ──
runTest('Pure Integer Spanda, Substrate Ring ℤ/9ℤ, Aditi/Diti 648 & Cosmic Egg Integration', () => {
  // the ℤ/9ℤ ring is a property of the text's exact integers (its Rāhu is a lattice point of residue 0), so it is checked on the
  // text tier; the bīja tier's Rāhu is measured, not lattice-exact (its lattice invariants above still hold: BigInt, ranges)
  const result = evaluateOmniCosmicSystem({
    tier: 'patha',
    ahargana: 1872865,
    subDaySpanda: 299160049720n,   // 1637/3600 of the civil day, the nearest spanda of the turn (D1c)
    age: 33,
    month: 7,
    elapsedYears: 32.5,
  });

  const planets = result.planets;

  // 1. Exact Spandas and Rational Arcmin attached to every planet
  for (const [name, p] of Object.entries(planets)) {
    assert(typeof p.spandas === 'bigint', `${name} spandas must be BigInt`);
    assert(p.spandas >= 0n && p.spandas < 656100000000n, `${name} spandas in [0, N)`);
    assert(p.arcminQ instanceof Rational, `${name} arcminQ must be Rational`);
    assert(p.spashta instanceof Rational, `${name} spashta must be Rational`);

    // Aditi 324 & Diti 648 integer indices
    assert(Number.isInteger(p.aditiIndex), `${name} aditiIndex must be integer`);
    assert(p.aditiIndex >= 0 && p.aditiIndex < 324, `${name} aditiIndex in [0, 323]`);
    assert(Number.isInteger(p.ditiIndex), `${name} ditiIndex must be integer`);
    assert(p.ditiIndex >= 0 && p.ditiIndex < 648, `${name} ditiIndex in [0, 647]`);

    // Substrate Ring ℤ/9ℤ digital root
    assert(Number.isInteger(p.digitalRoot), `${name} digitalRoot must be integer`);
    assert(p.digitalRoot >= 1 && p.digitalRoot <= 9, `${name} digitalRoot in [1, 9]`);

    // Pisano sector
    assert(Number.isInteger(p.pisanoSector), `${name} pisanoSector must be integer`);
    assert(p.pisanoSector >= 0 && p.pisanoSector < 24, `${name} pisanoSector in [0, 23]`);
  }

  // 2. Rāhu–Ketu on the lattice: Ketu = Rāhu + N/2 exactly (the substrate ring, the egg geometry and the expansion audit left the engine on 2026-10-30)
  assert.strictEqual(((planets.Ketu.spandas - planets.Rahu.spandas) % N_SPANDAS + N_SPANDAS) % N_SPANDAS, N_SPANDAS / 2n, 'Ketu − Rāhu = N/2 exactly');
  assert.strictEqual((N_SPANDAS / 2n) % 9n, 0n, 'N/2 ≡ 0 mod 9');
  assert.strictEqual(planets.Ketu.digitalRoot, planets.Rahu.digitalRoot, 'Rāhu and Ketu share their ℤ/9 residue');
  assert(planets.Sun.eggOrbit === undefined && result.brahmandaEggGeometry === undefined && result.nbodyResonances === undefined, 'nothing speculative is served');
});

// ── Test 8: the text tier's istakāla comes from the instant and the place, never a fixed number ──
runTest('Text-tier istakāla from the text\'s sunrise (SS 2.60–2.63), not a constant', () => {
  const { turnSpandasOfDays } = require('../yantra/spanda-lattice.js');
  const at = (frac, extra = {}) => evaluateOmniCosmicSystem({ tier: 'patha', ahargana: 1872891, subDaySpanda: turnSpandasOfDays(Q(BigInt(Math.round(frac * 1e9)), 1000000000n)).round(), ...extra }).meta;
  const morning = at(0.35), noon = at(0.6), evening = at(0.85);   // 08:24, 14:24, 20:24 local mean time, all after the text's sunrise
  // six hours of the civil day are fifteen ghaṭīs of istakāla (to the turn/civil difference), and the lagna moves with it
  assert(Math.abs((noon.ishtakalaGhati - morning.ishtakalaGhati) - 15) < 0.1, `istakāla advances 15 ghaṭī in a quarter day (got ${noon.ishtakalaGhati - morning.ishtakalaGhati})`);
  assert(new Set([morning.lagnaDeg, noon.lagnaDeg, evening.lagnaDeg].map((x) => x.toFixed(2))).size === 3, 'the lagna moves through the day');
  assert(/sunrise/.test(morning.istakalaSource), 'the source of the istakāla is named');
  // a caller's istakāla is still honoured and labelled so
  const given = at(0.5, { istakalaGhati: 10 });
  assert.strictEqual(given.ishtakalaGhati, 10); assert.strictEqual(given.istakalaSource, 'given by the caller');
  // the default site is the Mahākāleśvara jyotirliṅga (meridian.js): the owner's rulings pinned on the one place (D13 2026-11-01, latitude 2026-11-13)
  const M = require('../yantra/meridian.js'); assert.strictEqual(M.UJJAYINI_LAT_DEG, 23.1830); assert.strictEqual(M.MERIDIAN_DEG, 75.7682);
  assert.strictEqual(evaluateOmniCosmicSystem({ ahargana: 1872891 }).meta.site.lat, M.UJJAYINI_LAT_DEG, 'default site latitude = Mahākāleśvara');
  // the palabhā follows the place's latitude when only the latitude is given (Dehradun 30.3165° N: 12 × akṣajyā ÷ lambajyā by the text's 24 jyās = 7.02 aṅgula, D-TIER)
  const dun = at(0.6, { latitudeDeg: 30.3165, longitudeDeg: 78.0322 });
  const U = require('../yantra/patha/ss-udaya.js'), siteGiven = at(0.6, { latitudeDeg: M.UJJAYINI_LAT_DEG, longitudeDeg: M.MERIDIAN_DEG }), vy = (noon.palabhaAngula - 5) * 60;
  assert(dun.palabhaAngula === U.palabhaOf(30.3165) && noon.palabhaAngula === U.palabhaOf(M.UJJAYINI_LAT_DEG) && siteGiven.palabhaAngula === noon.palabhaAngula && Math.floor(vy) === 8 && Math.floor((vy - 8) * 60) === 7, 'palabhā from the latitude by the text\'s 24 jyās; by default the site\'s, 5;8,07 (D-TIER); the site\'s latitude given = no place given');
  // the bīja tier at the same instant (the day's sunrise by udaya-bīja) differs from the text tier by less than a ghaṭī
  const b = evaluateOmniCosmicSystem({ ahargana: 1872891, subDaySpanda: turnSpandasOfDays(Q(3n, 5n)).round() }).meta;
  assert(Math.abs(b.ishtakalaGhati - noon.ishtakalaGhati) < 1, `bīja and text istakāla within one ghaṭī (got ${b.ishtakalaGhati} vs ${noon.ishtakalaGhati})`);
});

console.log('\n================================================================');
console.log(`  ALL ${passedTests}/${totalTests} OMNI-ENGINE TEST SUITES PASSED DETERMINISTICALLY!      `);
console.log('================================================================\n');
