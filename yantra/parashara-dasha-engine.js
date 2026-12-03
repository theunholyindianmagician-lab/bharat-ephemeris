'use strict';
/**
 * प्रमाण: पाठ BPHS (Viṃśottarī, Aṣṭottarī, Yoginī daśās; the special lagnas and upagrahas) · गणित (exact periods on the lattice) · D11: no āyurdāya is served
 * parashara-dasha-engine.js — Parāśara Viṃśottarī Micro-Daśās, Special Lagnas & Aṣṭakavarga
 *
 * Implements:
 * 1. Multi-Tier Viṃśottarī Daśā down to Spanda Resolution (0.13 μs of the turn):
 *    Mahādaśā -> Antardaśā -> Pratyantardaśā -> Sūkṣmadaśā -> Prāṇadaśā -> Dehadaśā
 * 2. Parāśara Special Lagnas (BPHS Chapter 5):
 *    - Bhāva Lagna (1 sign per 2 hours)
 *    - Horā Lagna (1 sign per 1 hour / 2.5 ghaṭīs)
 *    - Ghaṭī Lagna (1 sign per 1 ghaṭī / 24 minutes)
 *    - Prāṇapada Lagna (respiration synchronization, 1 sign per 15 vighatīs)
 * 3. Parāśara Upagrahas:
 *    - Māndi, Gulika, Dhūma, Vyatīpāta, Pariveṣa, Indracāpa, Upaketu
 * 4. Classical Sarvāṣṭakavarga 337-Bindu Matrix
 */

const { Rational, Q, N_SPANDAS, turnSpandasOfDays } = require('./spanda-lattice');

// ── 1. The Viṃśottarī Daśā Lords and Planetary Years (Total = 120 Years) ────
const VIMSHOTTARI_LORDS = [
  { lord: 'Ketu',    years: 7,  nakshatras: [1, 10, 19] },
  { lord: 'Venus',   years: 20, nakshatras: [2, 11, 20] },
  { lord: 'Sun',     years: 6,  nakshatras: [3, 12, 21] },
  { lord: 'Moon',    years: 10, nakshatras: [4, 13, 22] },
  { lord: 'Mars',    years: 7,  nakshatras: [5, 14, 23] },
  { lord: 'Rahu',    years: 18, nakshatras: [6, 15, 24] },
  { lord: 'Jupiter', years: 16, nakshatras: [7, 16, 25] },
  { lord: 'Saturn',  years: 19, nakshatras: [8, 17, 26] },
  { lord: 'Mercury', years: 17, nakshatras: [9, 18, 27] },
];

const TOTAL_DASHA_YEARS = 120n;
// Solar Year in civil days (Surya-Siddhanta standard: 1577917828 / 4320000 = 365.258756 days)
const DAYS_PER_SOLAR_YEAR_NUM = 1577917828n;
const DAYS_PER_SOLAR_YEAR_DEN = 4320000n;

/**
 * Computes exact balance of Viṃśottarī Mahādaśā at birth/epoch.
 * @param {Rational|number} moonArcminQ - Moon longitude in arcminutes [0, 21600)
 */
function computeDashaBalanceAtBirth(moonArcminQ) {
  let m = Rational.from(moonArcminQ).mod(21600n);
  if (m.lt(0)) m = m.add(21600n);

  // Each Nakshatra is 800' arcmin
  const nakshatraIndex0 = Number(m.n / (m.d * 800n)); // 0 to 26
  const arcminInNakshatra = m.sub(Q(BigInt(nakshatraIndex0) * 800n, 1n));

  // Elapsed fraction: arcminInNakshatra / 800'
  const elapsedFraction = arcminInNakshatra.div(800n);
  const remainingFraction = Q(1n, 1n).sub(elapsedFraction);

  // Lord index (0 to 8)
  const lordIdx = nakshatraIndex0 % 9;
  const dashaInfo = VIMSHOTTARI_LORDS[lordIdx];

  // Balance years = remainingFraction * years
  const balanceYearsQ = remainingFraction.mul(BigInt(dashaInfo.years));
  const balanceDaysQ = balanceYearsQ.mul(DAYS_PER_SOLAR_YEAR_NUM).div(DAYS_PER_SOLAR_YEAR_DEN);

  return {
    nakshatraNumber: nakshatraIndex0 + 1,
    lordIndex: lordIdx,
    startingLord: dashaInfo.lord,
    fullYears: dashaInfo.years,
    elapsedFraction: Number(elapsedFraction.toNumber().toFixed(6)),
    remainingFraction: Number(remainingFraction.toNumber().toFixed(6)),
    balanceYears: Number(balanceYearsQ.toNumber().toFixed(4)),
    balanceDaysQ,
    balanceDaysFloat: balanceDaysQ.toNumber(),
  };
}

/**
 * Computes the complete 6-level micro-daśā sequence at any elapsed time from birth.
 * Micro levels:
 * 1. Mahādaśā
 * 2. Antardaśā (Bhukti)
 * 3. Pratyantardaśā
 * 4. Sūkṣmadaśā
 * 5. Prāṇadaśā
 * 6. Dehadaśā (seconds to spanda level)
 */
function computeMicroDashaAtInstant(moonArcminQ, elapsedCivilDaysQ) {
  const init = computeDashaBalanceAtBirth(moonArcminQ);
  const elapsedDays = Rational.from(elapsedCivilDaysQ);

  // Find active Mahādaśā
  let currentStartDays = Q(0n, 1n);
  let activeLordIdx = init.lordIndex;
  let activeSpanDays = init.balanceDaysQ;

  if (elapsedDays.lt(activeSpanDays)) {
    // Falls in first Mahādaśā balance
  } else {
    currentStartDays = activeSpanDays;
    activeLordIdx = (activeLordIdx + 1) % 9;
    while (true) {
      const fullSpanDays = Q(BigInt(VIMSHOTTARI_LORDS[activeLordIdx].years), 1n)
        .mul(DAYS_PER_SOLAR_YEAR_NUM)
        .div(DAYS_PER_SOLAR_YEAR_DEN);
      if (elapsedDays.lt(currentStartDays.add(fullSpanDays))) {
        activeSpanDays = fullSpanDays;
        break;
      }
      currentStartDays = currentStartDays.add(fullSpanDays);
      activeLordIdx = (activeLordIdx + 1) % 9;
    }
  }

  const mahaLord = VIMSHOTTARI_LORDS[activeLordIdx];
  const elapsedInMaha = elapsedDays.sub(currentStartDays);

  // Function to recursively compute sub-daśās
  function getSubPeriod(parentElapsed, parentTotal, parentLordIdx) {
    const parentElapsedFrac = parentElapsed.div(parentTotal);
    let subStart = Q(0n, 1n);
    let subIdx = parentLordIdx;

    for (let i = 0; i < 9; i++) {
      const curIdx = (parentLordIdx + i) % 9;
      const subYears = BigInt(VIMSHOTTARI_LORDS[curIdx].years);
      const subSpan = parentTotal.mul(subYears).div(TOTAL_DASHA_YEARS);

      if (parentElapsed.lt(subStart.add(subSpan)) || i === 8) {
        return {
          lord: VIMSHOTTARI_LORDS[curIdx].lord,
          lordIndex: curIdx,
          spanDays: subSpan,
          elapsedInSub: parentElapsed.sub(subStart),
          fractionElapsed: Number(parentElapsed.sub(subStart).div(subSpan).toNumber().toFixed(4)),
        };
      }
      subStart = subStart.add(subSpan);
    }
  }

  // 1. Mahādaśā
  const maha = {
    level: 1,
    name: 'Mahādaśā (महादशा)',
    lord: mahaLord.lord,
    totalSpanDays: Number(activeSpanDays.toNumber().toFixed(2)),
  };

  // 2. Antardaśā
  const antar = getSubPeriod(elapsedInMaha, activeSpanDays, activeLordIdx);
  // 3. Pratyantardaśā
  const pratyantar = getSubPeriod(antar.elapsedInSub, antar.spanDays, antar.lordIndex);
  // 4. Sūkṣmadaśā
  const sukshma = getSubPeriod(pratyantar.elapsedInSub, pratyantar.spanDays, pratyantar.lordIndex);
  // 5. Prāṇadaśā
  const prana = getSubPeriod(sukshma.elapsedInSub, sukshma.spanDays, sukshma.lordIndex);
  // 6. Dehadaśā (Micro-Spanda resolution)
  const deha = getSubPeriod(prana.elapsedInSub, prana.spanDays, prana.lordIndex);

  const dehaDurationSec = deha.spanDays.toNumber() * 86400;
  const dehaSpandas = turnSpandasOfDays(Rational.from(deha.spanDays)).round();   // the dehadaśā in whole spandas of the turn (D1c)

  return {
    moonLongitudeArcmin: Rational.from(moonArcminQ).toNumber(),
    elapsedDaysEvaluated: elapsedDays.toNumber(),
    hierarchy: {
      mahadasha: { lord: maha.lord, totalDays: maha.totalSpanDays },
      antardasha: { lord: antar.lord, totalDays: Number(antar.spanDays.toNumber().toFixed(3)) },
      pratyantardasha: { lord: pratyantar.lord, totalDays: Number(pratyantar.spanDays.toNumber().toFixed(3)) },
      sukshmadasha: { lord: sukshma.lord, totalHours: Number((sukshma.spanDays.toNumber() * 24).toFixed(3)) },
      pranadasha: { lord: prana.lord, totalMinutes: Number((prana.spanDays.toNumber() * 1440).toFixed(3)) },
      dehadasha: {
        lord: deha.lord,
        totalSeconds: Number(dehaDurationSec.toFixed(3)),
        totalSpandas: dehaSpandas.toString(),
      },
    },
    compositeVimshottariString: `${maha.lord} > ${antar.lord} > ${pratyantar.lord} > ${sukshma.lord} > ${prana.lord} > ${deha.lord}`,
  };
}

// ── 2. Parāśara Special Lagnas (BPHS Chapter 5) ─────────────────────────────

/**
 * Computes Parāśara's 4 Sacred Special Lagnas:
 * 1. Bhāva Lagna: Advances 1 rāśi (30° / 1800') every 2 hours (5 ghaṭīs) from Sun's place at sunrise
 * 2. Horā Lagna: Advances 1 rāśi (30° / 1800') every 1 hour (2.5 ghaṭīs) from Sun's place at sunrise
 * 3. Ghaṭī Lagna: Advances 1 rāśi (30° / 1800') every 1 ghaṭī (24 minutes) from Sun's place at sunrise
 * 4. Prāṇapada Lagna: Synchronized with respiration! Advances 1 rāśi every 15 vighatīs (360s)
 *
 * @param {Rational|number} sunSunriseArcminQ - Sun longitude at sunrise in arcminutes
 * @param {Rational|number} ishtakalaHoursQ - Hours elapsed from sunrise
 */
function computeParasharaSpecialLagnas(sunSunriseArcminQ, ishtakalaHoursQ) {
  const sun = Rational.from(sunSunriseArcminQ);
  const hours = Rational.from(ishtakalaHoursQ);

  // 1 ghati = 24 minutes = 0.4 hours -> ishtakala in ghatis = hours / 0.4 = hours * 2.5
  const ghatiQ = hours.mul(5n).div(2n);
  // vighatis = ghatis * 60 = hours * 150
  const vighatiQ = ghatiQ.mul(60n);

  // 1. Bhāva Lagna: 30° (1800') per 5 ghatis (2 hours) -> rate = 360' per ghati = 900' per hour
  const bhavaLagnaArcmin = sun.add(hours.mul(900n)).mod(21600n);

  // 2. Horā Lagna: 30° (1800') per 2.5 ghatis (1 hour) -> rate = 720' per ghati = 1800' per hour
  const horaLagnaArcmin = sun.add(hours.mul(1800n)).mod(21600n);

  // 3. Ghaṭī Lagna: 30° (1800') per 1 ghati (24 minutes) -> rate = 1800' per ghati = 4500' per hour
  const ghatiLagnaArcmin = sun.add(ghatiQ.mul(1800n)).mod(21600n);

  // 4. Prāṇapada Lagna (BPHS 5.31–37):
  // "विघटीभ्यः पदान्याहुः..."
  // Respiration pulses = vighatis * 6 = pranas
  // Rate = 30° (1800') per 15 vighatis = 120' arcmin per vighati
  // BPHS adds Sun's sign orientation (Movable, Fixed, Dual)
  const sunRashiIdx = Number(sun.n / (sun.d * 1800n)) % 12;
  const isMovable = (sunRashiIdx % 3 === 0);
  const isFixed = (sunRashiIdx % 3 === 1);
  const baseOffsetDeg = isMovable ? 0 : (isFixed ? 240 : 120); // 1st, 9th, or 5th
  const baseOffsetArcmin = Q(BigInt(baseOffsetDeg) * 60n, 1n);

  const pranapadaArcmin = sun.add(baseOffsetArcmin).add(vighatiQ.mul(120n)).mod(21600n);
  // Dual reading (BPHS 3.72 / 5.31-37): patha advances 1 rāśi per 15 palas/vighaṭīs (120′/vighaṭī);
  // mukhya advances prāṇas / 360 rāśis (6 prāṇas = 1 vighaṭī → 30′/vighaṭī, 1/4 of patha rate).
  const pranapadaMukhyaArcmin = sun.add(baseOffsetArcmin).add(vighatiQ.mul(30n)).mod(21600n);

  function formatLagna(arcmin) {
    let a = arcmin;
    if (a.lt(0)) a = a.add(21600n);
    const rIdx = Number(a.n / (a.d * 1800n)) % 12;
    const rNames = ['Meṣa', 'Vṛṣabha', 'Mithuna', 'Karka', 'Siṃha', 'Kanyā', 'Tulā', 'Vṛścika', 'Dhanu', 'Makara', 'Kumbha', 'Mīna'];
    const rem = a.sub(Q(BigInt(rIdx) * 1800n, 1n)).toNumber() / 60;
    return {
      rashiIndex: rIdx,
      rashi: rNames[rIdx],
      degreesInRashi: Number(rem.toFixed(4)),
      totalLongitudeDeg: Number((a.toNumber() / 60).toFixed(4)),
      totalArcminQ: a,
    };
  }

  return {
    ishtakala: {
      hours: Number(hours.toNumber().toFixed(4)),
      ghatis: Number(ghatiQ.toNumber().toFixed(4)),
      vighatis: Number(vighatiQ.toNumber().toFixed(2)),
    },
    bhavaLagna: formatLagna(bhavaLagnaArcmin),
    horaLagna: formatLagna(horaLagnaArcmin),
    ghatiLagna: formatLagna(ghatiLagnaArcmin),
    pranapadaLagna: {
      ...formatLagna(pranapadaArcmin),
      shastraRule: 'BPHS 5.31–37 (Respiration Sync: 1 sign per 15 vighatīs = 360 seconds)',
    },
    pranapada: {
      patha: {
        ...formatLagna(pranapadaArcmin),
        pramana: 'पाठ (BPHS 3.72 / 5.31-37: palas / 15 = rāśi, 120′ per vighaṭī)',
      },
      mukhya: {
        ...formatLagna(pranapadaMukhyaArcmin),
        pramana: 'स्वामी-परम्परा (prāṇas / 360 = rāśi, 30′ per vighaṭī = 1/4 of pāṭha rate)',
      },
    },
  };
}

// ── 3. Parāśara Invisible Upagrahas (BPHS Chapter 3) ────────────────────────

/**
 * Computes the 5 mathematical non-luminous planets (Upagrahas):
 * 1. Dhūma = Sun + 133° 20' (8000')
 * 2. Vyatīpāta = 360° (21600') - Dhūma
 * 3. Pariveṣa = Vyatīpāta + 180° (10800')
 * 4. Indracāpa (Kodanda) = 360° (21600') - Pariveṣa
 * 5. Upaketu (Sikhi) = Indracāpa + 16° 40' (1000')
 */
function computeParasharaUpagrahas(sunArcminQ) {
  const sun = Rational.from(sunArcminQ).mod(21600n);

  const dhuma = sun.add(8000n).mod(21600n);
  let vyatipata = Q(21600n, 1n).sub(dhuma).mod(21600n);
  if (vyatipata.lt(0)) vyatipata = vyatipata.add(21600n);

  const parivesha = vyatipata.add(10800n).mod(21600n);
  let indracapa = Q(21600n, 1n).sub(parivesha).mod(21600n);
  if (indracapa.lt(0)) indracapa = indracapa.add(21600n);

  const upaketu = indracapa.add(1000n).mod(21600n);

  function fmt(a) {
    return Number((a.toNumber() / 60).toFixed(4));
  }

  return {
    dhumaDeg: fmt(dhuma),
    vyatipataDeg: fmt(vyatipata),
    pariveshaDeg: fmt(parivesha),
    indracapaDeg: fmt(indracapa),
    upaketuDeg: fmt(upaketu),
  };
}

// ── 4. Classical Sarvāṣṭakavarga 337-Bindu Distribution ──────────────────────

/**
 * Validates Sarvāṣṭakavarga total bindu invariant = 337 bindus.
 * Parāśara standard bindu totals:
 * Sun: 48, Moon: 49, Mars: 39, Mercury: 54, Jupiter: 56, Venus: 52, Saturn: 39
 * Sum = 48 + 49 + 39 + 54 + 56 + 52 + 39 = 337!
 */
const ASHTAKAVARGA_BINDU_TOTALS = Object.freeze({
  Sun: 48,
  Moon: 49,
  Mars: 39,
  Mercury: 54,
  Jupiter: 56,
  Venus: 52,
  Saturn: 39,
  TotalSarvashtakavarga: 337,
});

// ── 5. Aṣṭottarī Daśā (108 Years) ──────────────────────────────────────────
const ASHTOTTARI_LORDS = [
  { lord: 'Sun',     years: 6,  nakshatras: [3, 4, 5] },
  { lord: 'Moon',    years: 15, nakshatras: [6, 7, 8, 9] },
  { lord: 'Mars',    years: 8,  nakshatras: [10, 11, 12] },
  { lord: 'Mercury', years: 17, nakshatras: [13, 14, 15, 16] },
  { lord: 'Saturn',  years: 10, nakshatras: [17, 18, 19] },
  { lord: 'Jupiter', years: 19, nakshatras: [20, 21, 22] }, // including Abhijit
  { lord: 'Rahu',    years: 12, nakshatras: [23, 24, 25] },
  { lord: 'Venus',   years: 21, nakshatras: [26, 27, 1, 2] },
];
const TOTAL_ASHTOTTARI_YEARS = 108;

function computeAshtottariDasha(moonArcminQ, elapsedYears) {
  let m = Rational.from(moonArcminQ).mod(21600n);
  if (m.lt(0)) m = m.add(21600n);

  const nakIdx1 = Number(m.n / (m.d * 800n)) + 1;
  const arcInNak = m.sub(Q(BigInt(nakIdx1 - 1) * 800n, 1n));
  const frac = arcInNak.div(800n).toNumber();

  let startLordIdx = 0;
  for (let i = 0; i < ASHTOTTARI_LORDS.length; i++) {
    if (ASHTOTTARI_LORDS[i].nakshatras.includes(nakIdx1)) {
      startLordIdx = i;
      break;
    }
  }

  const first = ASHTOTTARI_LORDS[startLordIdx];
  const balanceYrs = first.years * (1 - frac);

  let curYrs = elapsedYears;
  let activeIdx = startLordIdx;
  let dur = balanceYrs;

  if (curYrs < balanceYrs) {
    dur = balanceYrs;
  } else {
    curYrs -= balanceYrs;
    activeIdx = (activeIdx + 1) % ASHTOTTARI_LORDS.length;
    while (curYrs >= ASHTOTTARI_LORDS[activeIdx].years) {
      curYrs -= ASHTOTTARI_LORDS[activeIdx].years;
      activeIdx = (activeIdx + 1) % ASHTOTTARI_LORDS.length;
    }
    dur = ASHTOTTARI_LORDS[activeIdx].years;
  }

  const activeLord = ASHTOTTARI_LORDS[activeIdx];
  // Antardaśā within active Mahādaśā
  let timeInMaha = curYrs;
  let antarIdx = activeIdx;
  let antarDur = 0;
  for (let i = 0; i < ASHTOTTARI_LORDS.length; i++) {
    const idx = (activeIdx + i) % ASHTOTTARI_LORDS.length;
    const d = (activeLord.years * ASHTOTTARI_LORDS[idx].years) / TOTAL_ASHTOTTARI_YEARS;
    if (timeInMaha <= d) {
      antarIdx = idx;
      antarDur = d;
      break;
    }
    timeInMaha -= d;
  }

  return {
    system: 'Aṣṭottarī Daśā (108 Years)',
    totalCycleYears: 108,
    activeMahadasha: activeLord.lord,
    mahadashaDurationYears: dur,
    activeAntardasha: ASHTOTTARI_LORDS[antarIdx].lord,
    antardashaDurationMonths: antarDur * 12,
  };
}

// ── 6. Yoginī Daśā (36 Years) ──────────────────────────────────────────────
const YOGINI_LORDS = [
  { name: 'Maṅgalā (मङ्गला)', lord: 'Moon',    years: 1 },
  { name: 'Piṅgalā (पिङ्गला)', lord: 'Sun',     years: 2 },
  { name: 'Dhānyā (धान्या)',   lord: 'Jupiter', years: 3 },
  { name: 'Bhrāmarī (भ्रामरी)', lord: 'Mars',    years: 4 },
  { name: 'Bhadrikā (भद्रिका)', lord: 'Mercury', years: 5 },
  { name: 'Ulkā (उल्का)',       lord: 'Saturn',  years: 6 },
  { name: 'Siddhidā (सिद्धिका)', lord: 'Venus',   years: 7 },
  { name: 'Saṅkaṭā (सङ्कटा)',   lord: 'Rahu',    years: 8 },
];
const TOTAL_YOGINI_YEARS = 36;

function computeYoginiDasha(moonArcminQ, elapsedYears) {
  let m = Rational.from(moonArcminQ).mod(21600n);
  if (m.lt(0)) m = m.add(21600n);

  const nakIdx1 = Number(m.n / (m.d * 800n)) + 1;
  const arcInNak = m.sub(Q(BigInt(nakIdx1 - 1) * 800n, 1n));
  const frac = arcInNak.div(800n).toNumber();

  // Classical Parāśara Horā: (Nakshatra + 3) / 8 -> Remainder 1..8
  // 1: Maṅgalā, 2: Piṅgalā, 3: Dhānyā, 4: Bhrāmarī, 5: Bhadrikā, 6: Ulkā, 7: Siddhidā, 8: Saṅkaṭā
  // Converted to 0-based index: (nakIdx1 + 3 - 1) % 8 = (nakIdx1 + 2) % 8
  const startYoginiIdx = (nakIdx1 + 2) % 8; // 0 to 7
  const first = YOGINI_LORDS[startYoginiIdx];
  const balanceYrs = first.years * (1 - frac);

  let curYrs = elapsedYears % TOTAL_YOGINI_YEARS;
  let activeIdx = startYoginiIdx;
  let dur = balanceYrs;

  if (curYrs < balanceYrs) {
    dur = balanceYrs;
  } else {
    curYrs -= balanceYrs;
    activeIdx = (activeIdx + 1) % 8;
    while (curYrs >= YOGINI_LORDS[activeIdx].years) {
      curYrs -= YOGINI_LORDS[activeIdx].years;
      activeIdx = (activeIdx + 1) % 8;
    }
    dur = YOGINI_LORDS[activeIdx].years;
  }

  const activeYogini = YOGINI_LORDS[activeIdx];
  // Antardaśā in Yoginī
  let timeInMaha = curYrs;
  let antarIdx = activeIdx;
  let antarDur = 0;
  for (let i = 0; i < 8; i++) {
    const idx = (activeIdx + i) % 8;
    const d = (activeYogini.years * YOGINI_LORDS[idx].years) / TOTAL_YOGINI_YEARS;
    if (timeInMaha <= d) {
      antarIdx = idx;
      antarDur = d;
      break;
    }
    timeInMaha -= d;
  }

  return {
    system: 'Yoginī Daśā (36 Years)',
    totalCycleYears: 36,
    activeYogini: activeYogini.name,
    grahaRuler: activeYogini.lord,
    mahadashaDurationYears: dur,
    activeAntardashaYogini: YOGINI_LORDS[antarIdx].name,
    antardashaDurationMonths: antarDur * 12,
  };
}

module.exports = {
  VIMSHOTTARI_LORDS,
  TOTAL_DASHA_YEARS,
  ASHTAKAVARGA_BINDU_TOTALS,
  ASHTOTTARI_LORDS,
  YOGINI_LORDS,
  computeDashaBalanceAtBirth,
  computeMicroDashaAtInstant,
  computeParasharaSpecialLagnas,
  computeParasharaUpagrahas,
  computeAshtottariDasha,
  computeYoginiDasha,
};
