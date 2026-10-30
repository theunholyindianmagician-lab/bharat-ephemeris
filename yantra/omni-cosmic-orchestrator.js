'use strict';
/**
 * omni-cosmic-orchestrator.js — the one report
 *
 * From an ahargaṇa (civil days since the Kali start, SS 1.45–1.53) and an iṣṭakāla (ghaṭīs since sunrise) at a place
 * given by its palabhā:
 *   • the nine grahas by the Sūrya-Siddhānta (purnanka-graha-engine) with the SS 3.9–3.12 ayanāṃśa of that very ahargaṇa;
 *   • lagna and madhya-lagna by SS 3.10, 3.42–3.50 (purnanka-bhava-guna-engine → shastra-patha/ss-udaya); Śrīpati bhāvas;
 *   • the 16 BPHS vargas (and the later extensions, labelled as such), vaiśeṣikāṃśa; Viṃśottarī / Aṣṭottarī / Yoginī on the
 *     SS saura year; Parāśara special lagnas (iṣṭakāla in ghaṭīs) and upagrahas; ṣaḍbala by BPHS 27; aṣṭakavarga, ārūḍha,
 *     chara-kārakas; gocāra; eclipses, pāta, heliacal limits, yogatārās by the SS;
 *   • the owner's own research blocks (bhṛgu paddhati, n-body resonances, Śrī-yantra, cosmic constants, brahmāṇḍa geometry)
 *     are served under their own keys and never feed a śāstra number.
 */

const { Rational, Q, N_SPANDAS, SPANDAS_PER_ARCMIN, turnSpandasOfDays, daysOfTurnSpandas } = require('./spanda-lattice');
// the default instant: 1637/3600 of civil day 1,872,865 (10:54:48 after Laṅkā midnight), as the nearest spanda of the turn (D1c):
// 1637/3600 × N·R/S = 299,160,049,719.94 → 299,160,049,720 (7.8 ns later than the exact civil instant)
const OMNI_DEFAULT = Object.freeze({ ahargana: 1872865, subDaySpanda: turnSpandasOfDays(Q(1637n, 3600n)).round() });
const { computeParamparikAhargana } = require('./paramparik-ganita');
const { computeAllSpashtaGrahasSS, computeAllSpashtaGrahasBija, computeAllSpashtaGrahasPatha } = require('./purnanka-graha-engine');
const { YUGA_CIVIL_DAYS, YUGA_SOLAR_YEARS } = require('./spanda-lattice');
const { UJJAIN_PALABHA_ANGULA } = require('./paramparik-ganita');
const UB = require('./udaya-bija');
const BM = require('./bija-samskara');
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
  verifyBhriguPranaZodiacIdentity,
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
const {
  PLANETARY_EGG_PARAMETERS,
  NESTED_COSMIC_EGG_HIERARCHY,
  SUBSTRATE_RING_CONSTANTS,
  calculatePlanetaryEggOrbit,
  locateNestedCosmicEggShell,
  evaluateCosmicEggAudit,
} = require('./purnanka-brahmanda-egg-geometry');
const {
  evaluateBrahmandaExpansionAudit,
  calculateKalpaScaleFactor,
} = require('./purnanka-brahmanda-expansion');


/** tier 'bija' (default): the text carried to the sky by the measured bīja (bija-patra.json); 'patha': the text alone. */
function computeTrueGrahas(aharganaQ, tier = 'bija', opts = {}) {
  // the text tier: its formulas on its re-measured, bound numbers (patha-bandha.json); opts.patha 'shuddha': the text's own numbers
  const all = tier === 'patha' ? computeAllSpashtaGrahasPatha(aharganaQ, { patha: opts.patha }) : computeAllSpashtaGrahasBija(aharganaQ);
  const ownerEggOrbits = {};

  function norm(d) {
    let x = d % 360;
    if (x < 0) x += 360;
    return Number(x.toFixed(4));
  }

  function formatGraha(g, sanskritKey) {
    const arcminQ = g.spashta || Q(0n, 1n);
    const spandasQ = arcminQ.mul(Q(SPANDAS_PER_ARCMIN, 1n));
    let spandas = spandasQ.round();
    spandas = ((spandas % N_SPANDAS) + N_SPANDAS) % N_SPANDAS;

    const digitalRoot = Number(spandas % 9n === 0n ? 9n : spandas % 9n);
    const pisanoSector = Number(spandas / (N_SPANDAS / 24n)); // N / 24
    const aditiIndex = Number(spandas / (N_SPANDAS / 324n));   // N / 324
    const ditiIndex = Number(spandas / (N_SPANDAS / 648n));     // N / 648

    // The owner's egg-orbit geometry (PROVENANCE §3) is computed apart from the served graha — see report.brahmandaEggGeometry.
    const mandoccaArcmin = g.mandocca ? g.mandocca.toNumber() : 0;
    let trueAnomalyDeg = (g.spashtaDeg - (mandoccaArcmin / 60)) % 360;
    if (trueAnomalyDeg < 0) trueAnomalyDeg += 360;
    if (sanskritKey && PLANETARY_EGG_PARAMETERS[sanskritKey]) ownerEggOrbits[sanskritKey] = calculatePlanetaryEggOrbit(sanskritKey, trueAnomalyDeg);

    return {
      spashta: arcminQ,
      arcminQ,
      spandas,
      trueLongitudeDeg: norm(g.spashtaDeg),
      meanDeg: norm(g.mean.toNumber() / 60),
      mandaspashtaDeg: g.mandaspashta ? norm(g.mandaspashta.toNumber() / 60) : undefined,
      sighroccaDeg: g.sighrocca ? norm(g.sighrocca.toNumber() / 60) : undefined,
      bimbaArcmin: g.bimbaArcmin,
      dailyMotionDeg: g.dailyMotionDeg,
      dailyMotionArcmin: g.dailyMotionArcmin,
      accelerationDeg: g.accelerationDeg,
      accelerationArcmin: g.accelerationArcmin,
      accelerationType: g.accelerationType,
      karnaRatio: g.karnaRatio,
      distanceYojanas: g.distanceYojanas,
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
      // Sovereign Invariants:
      digitalRoot,
      pisanoSector,
      aditiIndex,
      ditiIndex,
    };
  }

  return {
    planets: {
      Sun: formatGraha(all.sun, 'surya'),
      Moon: formatGraha(all.moon, 'candra'),
      Mars: formatGraha(all.mars, 'mangala'),
      Mercury: formatGraha(all.mercury, 'budha'),
      Jupiter: formatGraha(all.jupiter, 'guru'),
      Venus: formatGraha(all.venus, 'shukra'),
      Saturn: formatGraha(all.saturn, 'shani'),
      Rahu: formatGraha(all.rahu, null),
      Ketu: formatGraha(all.ketu, null),
    },
    grahaYuddha: all.grahaYuddha || [],
    ownerEggOrbits,
  };
}

/**
 * Master Omni-Evaluation function for any moment in time.
 *
 * @param {Object} params
 * @param {number} params.ahargana - Days from Kali epoch (e.g. 1872865)
 * @param {number|BigInt} params.subDaySpanda - Intra-day tick: spandas of the turn since the civil day's start, [0, ⌈N·R/S⌉) (D1c)
 * @param {Object} [params.natalChart] - Optional natal reference for transits and daśās
 */
function evaluateOmniCosmicSystem(params = {}) {
  const ahargana = params.ahargana !== undefined ? params.ahargana : OMNI_DEFAULT.ahargana;
  const subDaySpanda = params.subDaySpanda !== undefined ? BigInt(params.subDaySpanda) : OMNI_DEFAULT.subDaySpanda;

  // 1. Compute True Celestial Longitudes via Sūrya-Siddhānta Integer Epicycles
  const aharganaQ = Q(BigInt(ahargana), 1n).add(daysOfTurnSpandas(subDaySpanda));
  const tier = params.tier === 'patha' ? 'patha' : 'bija';
  const { planets, grahaYuddha, ownerEggOrbits } = computeTrueGrahas(aharganaQ, tier, { patha: params.patha });

  // SS 3.9–3.12 ayanāṃśa of this very ahargaṇa (Kali years = days × 4,320,000 ÷ 1,577,917,828; year CE = Kali − 3101)
  const kaliYears = aharganaQ.mul(Q(YUGA_SOLAR_YEARS, 1n)).div(Q(YUGA_CIVIL_DAYS, 1n)).toNumber();
  const yearCE = params.yearCE !== undefined ? params.yearCE : Number((kaliYears - 3101).toFixed(4));
  const ayanamshaSS = computeAyanamsha(yearCE, 'surya_siddhanta');

  // lagna, madhya-lagna, sunrise, istakāla — needed by the daśā-like and bala steps below.
  //  bīja tier: from the instant and the place, on the udaya-bīja frame (the text's ε, ayanāṃśa and star-rotation with measured
  //    bīja) and the bīja Sun: the day's sunrise is solved, the istakāla follows from it (a passed istakalaGhati is not used);
  //  patha tier: the text alone (SS 3.10, 3.42–3.50) from the istakāla and palabhā the caller gives.
  const palabhaAngula = params.palabhaAngula !== undefined ? params.palabhaAngula : UJJAIN_PALABHA_ANGULA;
  const site = { lat: params.latitudeDeg !== undefined ? params.latitudeDeg : (params.palabhaAngula !== undefined ? Math.atan(params.palabhaAngula / 12) * 180 / Math.PI : 23.1765),
    lon: params.longitudeDeg !== undefined ? params.longitudeDeg : 75.7885 };
  let istakalaGhati, lagnaAndMC, ayanamshaUsed, sunriseSunDeg = null;
  if (tier === 'bija') {
    const t = aharganaQ.toNumber(), f = UB.frame(t), L = UB.lagna(t, site.lat, site.lon);
    const sunAt = (x) => ({ lam: BM.bijaGrahas(x).grahas.sun.lam, beta: 0 });
    const desh = (site.lon - 75.7885) / 360;                                  // deśāntara from Laṅkā's meridian, in days
    let dayStart = Math.floor(t + desh) - desh;                                // the place's mean midnight that starts its civil day
    let rs = UB.sunRiseSet(dayStart, site.lat, site.lon, sunAt, params.sunriseConvention || 'text');
    if (rs.rise !== null && t < rs.rise) { dayStart -= 1; rs = UB.sunRiseSet(dayStart, site.lat, site.lon, sunAt, params.sunriseConvention || 'text'); }
    istakalaGhati = rs.rise !== null ? (t - rs.rise) * 60 : 27.5;
    if (rs.rise !== null) sunriseSunDeg = sunAt(rs.rise).lam;
    ayanamshaUsed = f.ayan;
    lagnaAndMC = { lagnaDeg: Number(L.lagna.toFixed(6)), madhyaLagnaDeg: Number(L.madhyaLagna.toFixed(6)), mcDeg: Number(L.madhyaLagna.toFixed(6)),
      ishtakalaGhati: Number(istakalaGhati.toFixed(6)), sunriseAhargana: rs.rise, sunsetAhargana: rs.set, sunriseConvention: rs.convention,
      dinamanaGhati: rs.rise !== null && rs.set !== null ? Number(((rs.set - rs.rise) * 60).toFixed(6)) : undefined,
      ayanamshaDeg: f.ayan, epsilonDeg: f.eps, ramcDeg: L.ramc, site,
      model: "udaya-bīja: the text's ε 24°, ayanāṃśa (SS 3.9–3.12) and star-rotation (SS 1.34) with measured bīja; the sphere's relations in R-sine form (Mādhava)" };
  } else {
    istakalaGhati = params.istakalaGhati !== undefined ? params.istakalaGhati : 27.5;
    // the text's ayanāṃśa formula (SS 3.9–3.12): on its own numbers ('shuddha'), or re-measured like the places (udaya-bīja's,
    // the same formula with its measured bīja) — one frame with the bound places
    ayanamshaUsed = params.patha === 'shuddha' ? ayanamshaSS : UB.ayanamsha(aharganaQ.toNumber());
    lagnaAndMC = computeSiddhanticLagnaAndMC(planets.Sun.trueLongitudeDeg, istakalaGhati, palabhaAngula, ayanamshaUsed);
  }
  const lagnaSign = Math.floor(lagnaAndMC.lagnaDeg / 30);

  // 2. Compute All 24 Classical Vargas for each Graha on Pure Spanda Lattice
  const vargasByGraha = {};
  for (const [grahaName, p] of Object.entries(planets)) {
    const arcmin = p.arcminQ || Q(p.spandas, SPANDAS_PER_ARCMIN);
    vargasByGraha[grahaName] = {
      spandas: p.spandas,
      trueLongitudeDeg: p.trueLongitudeDeg,
      vargas24: evaluateAll24Vargas(arcmin),
      vaishesikaksha: computeVaishesikakshaScore(grahaName, arcmin),
    };
  }

  // 3. Daśā Calculations (Moon's exact position on Spanda Lattice)
  const moonArcmin = planets.Moon.arcminQ || Q(planets.Moon.spandas, SPANDAS_PER_ARCMIN);
  const vimsottariBalance = computeDashaBalanceAtBirth(moonArcmin);

  // Elapsed time (say age 32.5 years or user-defined)
  const elapsedYears = params.elapsedYears !== undefined ? params.elapsedYears : 32.5;
  const elapsedDaysQ = Q(BigInt(Math.round(elapsedYears * 1000000)), 1000000n).mul(Q(YUGA_CIVIL_DAYS, 1n)).div(Q(YUGA_SOLAR_YEARS, 1n));   // SS saura year 1,577,917,828 ÷ 4,320,000, exact
  const vimsottariMicro = computeMicroDashaAtInstant(moonArcmin, elapsedDaysQ);
  const ashtottari = computeAshtottariDasha(moonArcmin, elapsedYears);
  const yogini = computeYoginiDasha(moonArcmin, elapsedYears);

  // 4. Bhṛgu Saṃhitā: BCP Wheel & Bhṛgu Bindu
  const userAge = params.age !== undefined ? params.age : 33;
  const bcp = computeBhriguChakraProgression(userAge, lagnaSign);   // the second argument is the lagna rāśi

  const rahuArcmin = planets.Rahu.arcminQ || Q(planets.Rahu.spandas, SPANDAS_PER_ARCMIN);
  const bhriguBindu = computeBhriguBindu(moonArcmin, rahuArcmin);

  // 5. Parāśara Special Lagnas & Upagrahas
  // BPHS 5: the special lagnas count from the Sun AT SUNRISE (udaya-kālika ravi); the engine's API takes hours = ghaṭī × 2/5
  const sunArcmin = planets.Sun.arcminQ || Q(planets.Sun.spandas, SPANDAS_PER_ARCMIN);
  const sunriseSunArcmin = sunriseSunDeg !== null ? Q(BigInt(Math.round(sunriseSunDeg * 60 * 1e9)), 1000000000n)          // the bīja Sun at the day's sunrise
    : sunArcmin.sub(Q(BigInt(Math.round(planets.Sun.dailyMotionArcmin * istakalaGhati / 60 * 1000000)), 1000000n)).mod(21600n);
  const istakalaHoursQ = Q(BigInt(Math.round(istakalaGhati * 1000000)), 1000000n).mul(2n).div(5n);
  const specialLagnas = computeParasharaSpecialLagnas(sunriseSunArcmin, istakalaHoursQ);
  const upagrahas = computeParasharaUpagrahas(sunArcmin);

  // 6. Gocāra (Transit) Evaluation
  // Use either provided natal chart or reference defaults
  const natal = params.natalChart || {
    moonRashiIdx: 8, // Dhanu (Mūla)
    moonNakshatra: 19,
    lagnaRashiIdx: 1, // Vṛṣabha (Kṛttikā)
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

  // 8. The 12 bhāvas (lagna and madhya-lagna computed above; Śrīpati cusps, sandhis, bhāva chalita)
  const bhavaSphuta = computeSripatiBhavaSphuta(lagnaAndMC.lagnaDeg, lagnaAndMC.madhyaLagnaDeg);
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
  const sunNirayana = planets.Sun.trueLongitudeDeg;
  const moonNirayana = planets.Moon.trueLongitudeDeg;
  const moonVikshepa = planets.Moon.vikshepaArcmin || 0;
  const sunSayana = nirayanaToSayana(sunNirayana, ayanamshaUsed);
  const moonSayana = nirayanaToSayana(moonNirayana, ayanamshaUsed);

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
      usedDeg: ayanamshaUsed,
      used: tier === 'bija' ? 'udaya-bīja: the text\'s libration + measured bīja' : 'the text\'s libration',
      model: 'Sūrya-Siddhānta 3.9–3.12 libration (±27°, 600 per mahāyuga, zero at Kali 3600)',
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
    yogotaraCatalog: SS_YOGOTARA_CATALOG.map(({ modern, ...rest }) => rest),   // SS 8 names and places only; no foreign star names on the default report
  };

  // 13. Advanced Parāśara & Jaimini Astrological Suite
  const planetarySigns = {};
  const planetaryDegrees = {};
  for (const [gName, p] of Object.entries(planets)) {
    const k = gName.toLowerCase();
    planetarySigns[k] = Math.floor(p.trueLongitudeDeg / 30);
    planetaryDegrees[k] = p.trueLongitudeDeg;
  }
  planetarySigns.lagna = lagnaSign;

  const ashtakavarga = computeAshtakavarga(planetarySigns);
  const arudhaPadas = computeArudhaPadas(lagnaSign, planetarySigns);
  const charaKarakas = computeJaiminiCharaKarakas(planetaryDegrees);
  const vargasForBala = {};
  for (const [gName, v] of Object.entries(vargasByGraha)) vargasForBala[gName] = v.vargas24;
  const shadbala = computeShadbala(planets, {
    lagnaDeg: lagnaAndMC.lagnaDeg, madhyaLagnaDeg: lagnaAndMC.madhyaLagnaDeg, ayanamshaDeg: ayanamshaUsed, ahargana,
    ishtakalaGhati: istakalaGhati, dinamanaGhati: lagnaAndMC.dinamanaGhati, vargas: vargasForBala, yuddha: grahaYuddha,
  });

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
      kaliYears: Number(kaliYears.toFixed(4)),
      yearCE,
      tier,
      ayanamshaDeg: ayanamshaUsed,
      ayanamshaTextDeg: ayanamshaSS,
      palabhaAngula,
      site,
      lagnaDeg: lagnaAndMC.lagnaDeg,
      ishtakalaGhati: istakalaGhati,
    },
    planets,
    grahaYuddha,
    // राहु-केतु सन्धि: the Moon's real crossings of the Sun's path around this instant, the Rāhu and Ketu they make, and the two laws
    // (place: Sūrya against the pāta; time: Candra's apogee against the pāta) — the served Rāhu/Ketu (planets.Rahu/Ketu) are these
    // crossing tracks; each carries meanPataDeg, the mean pāta beside it
    rahuKetuSandhi: tier === 'bija' ? require('./rahu-ketu-sandhi').sandhi(aharganaQ.toNumber()) : null,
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
      pranaRespirationLaw: verifyBhriguPranaZodiacIdentity(),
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
    brahmandaSpaceExpansion: evaluateBrahmandaExpansionAudit(),
    brahmandaEggGeometry: { ...evaluateCosmicEggAudit(), planetaryEggOrbits: ownerEggOrbits },
    substrateRing: {
      constants: SUBSTRATE_RING_CONSTANTS,
      rahuKetuAntipodalResidueSum: (planets.Rahu.digitalRoot + planets.Ketu.digitalRoot) % 9,
      isNilpotentInvariant: (planets.Rahu.digitalRoot + planets.Ketu.digitalRoot) % 9 === 0,
    },
  };
}

module.exports = {
  evaluateOmniCosmicSystem,
  OMNI_DEFAULT,
};
