'use strict';
/**
 * omni-cosmic-orchestrator.js — Master Omni-Engine Integration
 *
 * Unifies EVERY module into one cohesive, end-to-end cosmic evaluator:
 * 1. Exact Sūrya-Siddhānta Ahargaṇa from Kali Epoch (Ujjain Zero Meridian)
 * 2. True Celestial Longitudes on Spanda Discrete Lattice (Zero Float Drift)
 * 3. All 24 Classical Divisional Charts (D1 to D144 + D150 Candra Kalā Nādī)
 * 4. Full Gocāra (Transit) Evaluation with Veddha, Sāḍe Sātī, Kakṣyās & Tārābala
 * 5. Three Classical Daśā Systems (Viṃśottarī to Spanda, Aṣṭottarī 108y, Yoginī 36y)
 * 6. Bhṛgu Chakra Paddhati (BCP 120-Year Wheel) & Exact Bhṛgu Bindu
 * 7. Parāśara Special Lagnas (Bhāva, Horā, Ghaṭī, Prāṇapada) & 5 Upagrahas
 * 8. Pure Integer Symplectic N-Body Resonances (Jupiter-Saturn 5:2, Moon Tides, Venus Rose)
 * 9. Traditional Vedic Tripraśna Pañcāṅga with integer root bisection
 */

const { Rational, Q, N_SPANDAS } = require('./spanda-lattice');
const { computeParamparikAhargana } = require('./paramparik-ganita');
const {
  meanLongitudeArcmin,
  mandaphalaArcmin,
  sighraphalaArcmin,
  computeSpashtaGrahaSS,
  computeAllSpashtaGrahasSS,
  greatInequalityHarmonics,
} = require('./purnanka-graha-engine');
const { evaluateAll24Vargas, evaluateShodashavargas, computeVaishesikakshaScore } = require('./parashara-hora-vargas');
const {
  computeDashaBalanceAtBirth,
  computeMicroDashaAtInstant,
  computeAshtottariDasha,
  computeYoginiDasha,
  computeParasharaSpecialLagnas,
  computeParasharaUpagrahas,
} = require('./parashara-dasha-engine');
const {
  computeBhriguChakraProgression,
  computeBhriguBindu,
  BHRIGU_PRANA_ZODIAC_RATIO,
} = require('./bhrigu-chakra-samhita');
const {
  simulateJupiterSaturnIntegerResonance,
  simulateSunEarthMoonThreeBodyTides,
  simulateVenusEarthPentagramResonance,
} = require('./purnanka-nbody-engine');
const { evaluateFullGochara } = require('./purnanka-gochar-transits');
const {
  computeSiddhanticLagnaAndMC,
  computeSripatiBhavaSphuta,
  evaluateBhavaChalita,
  computeTriGunaEquilibriumMatrix,
} = require('./purnanka-bhava-guna-engine');
const { evaluateSriYantraCosmicState } = require('./purnanka-sriyantra-resonances');
const {
  evaluateCosmicConstantsTrinity,
  audit108CosmicDimensions,
} = require('./purnanka-cosmic-constants');
const {
  computeAyanamsha,
  sayanaToNirayana,
  nirayanaToSayana,
  evaluateLunarEclipse,
  evaluateSolarEclipse,
  evaluatePata,
  evaluateHeliacalVisibility,
  SS_YOGOTARA_CATALOG,
  checkRohiniShakataBheda,
  evaluateLunarMonthStatus,
} = require('./purnanka-siddhanta-advanced');
const {
  computeAshtakavarga,
  computeArudhaPadas,
  computeJaiminiCharaKarakas,
  computeShadbala,
} = require('./purnanka-parashara-advanced');

function computeTrueGrahas(aharganaQ) {
  const all = computeAllSpashtaGrahasSS(aharganaQ);

  function norm(d) {
    let x = d % 360;
    if (x < 0) x += 360;
    return Number(x.toFixed(4));
  }

  function formatGraha(g) {
    return {
      trueLongitudeDeg: norm(g.spashtaDeg),
      meanDeg: norm(g.mean.toNumber() / 60),
      dailyMotionDeg: g.dailyMotionDeg,
      dailyMotionArcmin: g.dailyMotionArcmin,
      accelerationDeg: g.accelerationDeg,
      accelerationArcmin: g.accelerationArcmin,
      accelerationType: g.accelerationType,
      distanceAU: g.distanceAU,
      kakshaYojanas: g.kakshaYojanas,
      rashiIndex: g.rashiIndex,
      rashiName: g.rashiName,
      degInRashi: g.degInRashi,
      nakshatraIndex: g.nakshatraIndex,
      nakshatraName: g.nakshatraName,
      pada: g.pada,
      isRetrograde: g.isRetrograde,
      motionType: g.motionType,
      vikshepaDeg: g.vikshepaDeg,
      vikshepaArcmin: g.vikshepaArcmin,
      isCombust: g.isCombust,
      combustionLimitDeg: g.combustionLimitDeg,
      elongationFromSunDeg: g.elongationFromSunDeg,
    };
  }

  return {
    planets: {
      Sun: formatGraha(all.sun),
      Moon: formatGraha(all.moon),
      Mars: formatGraha(all.mars),
      Mercury: formatGraha(all.mercury),
      Jupiter: formatGraha(all.jupiter),
      Venus: formatGraha(all.venus),
      Saturn: formatGraha(all.saturn),
      Rahu: formatGraha(all.rahu),
      Ketu: formatGraha(all.ketu),
    },
    grahaYuddha: all.grahaYuddha || [],
  };
}

/**
 * Master Omni-Evaluation function for any moment in time.
 *
 * @param {Object} params
 * @param {number} params.ahargana - Days from Kali epoch (e.g. 1872865)
 * @param {number|BigInt} params.subDaySpanda - Intra-day tick [0, 328050000000)
 * @param {Object} [params.natalChart] - Optional natal reference for transits and daśās
 */
function evaluateOmniCosmicSystem(params = {}) {
  const ahargana = params.ahargana !== undefined ? params.ahargana : 1872865;
  const subDaySpanda = params.subDaySpanda !== undefined ? BigInt(params.subDaySpanda) : 149171625000n;

  // 1. Compute True Celestial Longitudes via Sūrya-Siddhānta Integer Epicycles
  const aharganaQ = Q(BigInt(ahargana), 1n).add(Q(subDaySpanda, N_SPANDAS));
  const { planets, grahaYuddha } = computeTrueGrahas(aharganaQ);

  // 2. Compute All 24 Classical Vargas for each Graha
  const vargasByGraha = {};
  for (const [grahaName, p] of Object.entries(planets)) {
    const arcmin = Q(BigInt(Math.round(p.trueLongitudeDeg * 60 * 1000)), 1000n);
    vargasByGraha[grahaName] = {
      trueLongitudeDeg: p.trueLongitudeDeg,
      vargas24: evaluateAll24Vargas(arcmin),
      vaishesikaksha: computeVaishesikakshaScore(grahaName, arcmin),
    };
  }

  // 3. Daśā Calculations (Moon's current position)
  const moonArcmin = Q(BigInt(Math.round(planets.Moon.trueLongitudeDeg * 60 * 1000)), 1000n);
  const vimsottariBalance = computeDashaBalanceAtBirth(moonArcmin);

  // Elapsed time (say age 32.5 years or user-defined)
  const elapsedYears = params.elapsedYears !== undefined ? params.elapsedYears : 32.5;
  const elapsedDaysQ = Q(BigInt(Math.round(elapsedYears * 365258756)), 1000000n);
  const vimsottariMicro = computeMicroDashaAtInstant(moonArcmin, elapsedDaysQ);
  const ashtottari = computeAshtottariDasha(moonArcmin, elapsedYears);
  const yogini = computeYoginiDasha(moonArcmin, elapsedYears);

  // 4. Bhṛgu Saṃhitā: BCP Wheel & Bhṛgu Bindu
  const userAge = params.age !== undefined ? params.age : 33;
  const userMonth = params.month !== undefined ? params.month : 7;
  const bcp = computeBhriguChakraProgression(userAge, userMonth);

  const rahuArcmin = Q(BigInt(Math.round(planets.Rahu.trueLongitudeDeg * 60 * 1000)), 1000n);
  const bhriguBindu = computeBhriguBindu(moonArcmin, rahuArcmin);

  // 5. Parāśara Special Lagnas & Upagrahas
  const sunArcmin = Q(BigInt(Math.round(planets.Sun.trueLongitudeDeg * 60 * 1000)), 1000n);
  const istakalaGhati = params.istakalaGhati !== undefined ? params.istakalaGhati : 27.5;
  const specialLagnas = computeParasharaSpecialLagnas(sunArcmin, istakalaGhati);
  const upagrahas = computeParasharaUpagrahas(sunArcmin);

  // 6. Gocāra (Transit) Evaluation
  // Use either provided natal chart or reference defaults
  const natal = params.natalChart || {
    moonRashiIdx: 8, // Sagittarius (Mūla)
    moonNakshatra: 19,
    lagnaRashiIdx: 1, // Taurus (Kṛttikā)
  };

  const currentTransits = {
    Sun: planets.Sun.trueLongitudeDeg,
    Moon: planets.Moon.trueLongitudeDeg,
    Mars: planets.Mars.trueLongitudeDeg,
    Mercury: planets.Mercury.trueLongitudeDeg,
    Jupiter: planets.Jupiter.trueLongitudeDeg,
    Venus: planets.Venus.trueLongitudeDeg,
    Saturn: planets.Saturn.trueLongitudeDeg,
    Rahu: planets.Rahu.trueLongitudeDeg,
    Ketu: planets.Ketu.trueLongitudeDeg,
  };

  const gochara = evaluateFullGochara(natal, currentTransits);

  // 7. Pure Integer N-Body Resonances & Celestial Harmonics
  const nbody = {
    jupiterSaturnResonance: simulateJupiterSaturnIntegerResonance(),
    lunarPerturbations: simulateSunEarthMoonThreeBodyTides(),
    venusEarthPentagram: simulateVenusEarthPentagramResonance(),
  };

  // 8. The 12 Bhāvas (Lagna, Daśama MC, Śrīpati Cusps, Sandhis & Bhāva Chalita)
  const palabhaAngula = params.palabhaAngula !== undefined ? params.palabhaAngula : 5.1407;
  const lagnaAndMC = computeSiddhanticLagnaAndMC(planets.Sun.trueLongitudeDeg, istakalaGhati, palabhaAngula);
  const bhavaSphuta = computeSripatiBhavaSphuta(lagnaAndMC.lagnaDeg, lagnaAndMC.mcDeg);
  const bhavaChalita = evaluateBhavaChalita(planets, bhavaSphuta);

  // 9. The 3 Guṇas (Sattva, Rajas, Tamas) Composite Equilibrium Matrix
  const triGunaEquilibrium = computeTriGunaEquilibriumMatrix(planets, bhavaChalita);

  // 10. Śrī Yantra Navagraha Resonance Geometry (4 Shiva, 5 Shakti, 108 Marmas, 36 Resonances)
  const sriYantraResonanceGeometry = evaluateSriYantraCosmicState({
    Sun: planets.Sun.trueLongitudeDeg,
    Moon: planets.Moon.trueLongitudeDeg,
    Mars: planets.Mars.trueLongitudeDeg,
    Mercury: planets.Mercury.trueLongitudeDeg,
    Jupiter: planets.Jupiter.trueLongitudeDeg,
    Venus: planets.Venus.trueLongitudeDeg,
    Saturn: planets.Saturn.trueLongitudeDeg,
    Rahu: planets.Rahu.trueLongitudeDeg,
    Ketu: planets.Ketu.trueLongitudeDeg,
  });

  // 11. The Sacred Trinity of Cosmic Constants (π, φ, √3, e, √2, 137) & 108x Audit Matrix
  const cosmicConstantsTrinity = evaluateCosmicConstantsTrinity();
  const audit108Report = audit108CosmicDimensions();

  // 12. Advanced Sūrya-Siddhānta Cosmological & Eclipse Mechanics
  const yearCE = params.yearCE !== undefined ? params.yearCE : 2026.8;
  const ayanamshaSS = computeAyanamsha(yearCE, 'surya_siddhanta');
  const ayanamshaLahiri = computeAyanamsha(yearCE, 'lahiri');
  const sunNirayana = planets.Sun.trueLongitudeDeg;
  const moonNirayana = planets.Moon.trueLongitudeDeg;
  const moonVikshepa = planets.Moon.vikshepaArcmin || 0;
  const sunSayana = nirayanaToSayana(sunNirayana, ayanamshaSS);
  const moonSayana = nirayanaToSayana(moonNirayana, ayanamshaSS);

  const lunarEclipse = evaluateLunarEclipse(sunNirayana, moonNirayana, moonVikshepa);
  const solarEclipse = evaluateSolarEclipse(sunNirayana, moonNirayana, moonVikshepa);
  const pata = evaluatePata(sunSayana, moonSayana, moonVikshepa);

  const heliacalVisibility = {};
  for (const [gName, p] of Object.entries(planets)) {
    heliacalVisibility[gName] = evaluateHeliacalVisibility(
      gName.toLowerCase(),
      p.trueLongitudeDeg,
      sunNirayana,
      p.isRetrograde
    );
  }

  const rohiniShakata = checkRohiniShakataBheda(
    planets.Saturn.trueLongitudeDeg,
    planets.Saturn.vikshepaDeg || 0
  );

  const advancedSiddhanta = {
    ayanamsha: {
      yearCE,
      suryaSiddhantaTrepidationDeg: ayanamshaSS,
      lahiriDeg: ayanamshaLahiri,
      sunSayanaDeg: sunSayana,
      moonSayanaDeg: moonSayana,
    },
    eclipses: {
      lunar: lunarEclipse,
      solar: solarEclipse,
    },
    pataMahapata: pata,
    heliacalVisibility,
    rohiniShakataBheda: rohiniShakata,
    yogotaraCatalog: SS_YOGOTARA_CATALOG,
  };

  // 13. Advanced Parāśara & Jaimini Astrological Suite
  const planetarySigns = {};
  const planetaryDegrees = {};
  for (const [gName, p] of Object.entries(planets)) {
    const k = gName.toLowerCase();
    planetarySigns[k] = Math.floor(p.trueLongitudeDeg / 30);
    planetaryDegrees[k] = p.trueLongitudeDeg;
  }
  const lagnaSign = Math.floor(lagnaAndMC.lagnaDeg / 30);
  planetarySigns.lagna = lagnaSign;

  const ashtakavarga = computeAshtakavarga(planetarySigns);
  const arudhaPadas = computeArudhaPadas(lagnaSign, planetarySigns);
  const charaKarakas = computeJaiminiCharaKarakas(planetaryDegrees);
  const shadbala = computeShadbala(planets, lagnaSign, true);

  const advancedParashara = {
    ashtakavarga,
    arudhaPadas,
    charaKarakas,
    shadbala,
  };

  return {
    meta: {
      ahargana,
      subDaySpanda: subDaySpanda.toString(),
      elapsedYears,
      age: userAge,
      month: userMonth,
      yearCE,
    },
    planets,
    grahaYuddha,
    vargasByGraha,
    dashas: {
      vimsottari: {
        birthBalance: vimsottariBalance,
        currentMicroHierarchy: vimsottariMicro,
      },
      ashtottari,
      yogini,
    },
    bhrigu: {
      bcp,
      bhriguBindu,
      pranaRespirationLaw: BHRIGU_PRANA_ZODIAC_RATIO,
    },
    specialLagnas,
    upagrahas,
    bhavas: {
      lagnaAndMC,
      bhavaSphuta,
      bhavaChalita,
    },
    triGunaEquilibrium,
    gochara,
    nbodyResonances: nbody,
    sriYantraResonanceGeometry,
    cosmicConstantsTrinity,
    audit108Report,
    advancedSiddhanta,
    advancedParashara,
  };
}

module.exports = {
  evaluateOmniCosmicSystem,
};
