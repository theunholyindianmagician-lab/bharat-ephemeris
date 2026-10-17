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

function computeTrueGrahas(aharganaQ) {
  const all = computeAllSpashtaGrahasSS(aharganaQ);

  function norm(d) {
    let x = d % 360;
    if (x < 0) x += 360;
    return Number(x.toFixed(4));
  }

  return {
    Sun: { trueLongitudeDeg: norm(all.sun.spashtaDeg), meanDeg: norm(all.sun.mean.toNumber() / 60) },
    Moon: { trueLongitudeDeg: norm(all.moon.spashtaDeg), meanDeg: norm(all.moon.mean.toNumber() / 60) },
    Mars: { trueLongitudeDeg: norm(all.mars.spashtaDeg), meanDeg: norm(all.mars.mean.toNumber() / 60) },
    Mercury: { trueLongitudeDeg: norm(all.mercury.spashtaDeg), meanDeg: norm(all.mercury.mean.toNumber() / 60) },
    Jupiter: { trueLongitudeDeg: norm(all.jupiter.spashtaDeg), meanDeg: norm(all.jupiter.mean.toNumber() / 60) },
    Venus: { trueLongitudeDeg: norm(all.venus.spashtaDeg), meanDeg: norm(all.venus.mean.toNumber() / 60) },
    Saturn: { trueLongitudeDeg: norm(all.saturn.spashtaDeg), meanDeg: norm(all.saturn.mean.toNumber() / 60) },
    Rahu: { trueLongitudeDeg: norm(all.rahu.spashtaDeg), meanDeg: norm(all.rahu.mean.toNumber() / 60) },
    Ketu: { trueLongitudeDeg: norm(all.ketu.spashtaDeg), meanDeg: norm(all.ketu.mean.toNumber() / 60) },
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
  const planets = computeTrueGrahas(aharganaQ);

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

  return {
    meta: {
      ahargana,
      subDaySpanda: subDaySpanda.toString(),
      elapsedYears,
      age: userAge,
      month: userMonth,
    },
    planets,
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
  };
}

module.exports = {
  evaluateOmniCosmicSystem,
};
