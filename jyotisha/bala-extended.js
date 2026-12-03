'use strict';
/**
 * प्रमाण: पाठ (BPHS Ch. 27, 28, 31, 45, 73, 74 · Candrakalā Nāḍī) · गणित
 * bala-extended.js — Extended Parāśara Strength, Avasthās, Argalā, Raśmis,
 * Sudarśana Cakra, Viṃśopaka Bala, Iṣṭa-Kaṣṭa Phala, and D150 Nāḍī-Aṃśa.
 *
 * Reuses `yantra/parashara-shadbala.js` and `yantra/parashara-hora-vargas.js`.
 */

const {
  computeShadbalaBPHS27,
  UCCA_DEG,
  MULATRIKONA,
  FRIENDS,
  ENEMIES,
  RASHI_LORD,
  pancadha,
} = require('../yantra/parashara-shadbala');
const {
  evaluateShodashavargas,
  computeD150Nadi,
} = require('../yantra/parashara-hora-vargas');
const {
  PRAMANA,
  withD11,
  RASHI_NAMES,
  SEVEN_GRAHAS,
  OWN_SIGNS,
  EXALT_SIGN,
  DEBIL_SIGN,
  NATURAL_BENEFICS,
  NATURAL_MALEFICS,
  norm360,
  signOf,
  degInSignOf,
  houseDist,
  nakIndexOf,
  degToArcminQ,
} = require('./ethics');

// ── 1. Argalā & Virodhārgalā (BPHS Ch. 31) ──────────────────────────────────
const ARGALA_PAIRS = Object.freeze([
  { sourceHouse: 2, obstacleHouse: 12, kind: 'primary-dhana' },
  { sourceHouse: 4, obstacleHouse: 10, kind: 'primary-sukha' },
  { sourceHouse: 11, obstacleHouse: 3, kind: 'primary-labha' },
  { sourceHouse: 5, obstacleHouse: 9, kind: 'secondary-putra' },
]);

function computeArgala({ targetSign, grahaSigns, grahaLons = null }) {
  const signs =
    grahaSigns ||
    Object.fromEntries(Object.entries(grahaLons || {}).map(([g, l]) => [g, signOf(l)]));

  const inRelativeHouse = (h) => {
    const relSign = (targetSign + h - 1) % 12;
    return Object.entries(signs)
      .filter(([, s]) => s === relSign)
      .map(([g]) => g);
  };

  const pairs = ARGALA_PAIRS.map(({ sourceHouse, obstacleHouse, kind }) => {
    const argalaPlanets = inRelativeHouse(sourceHouse);
    const virodhaPlanets = inRelativeHouse(obstacleHouse);
    const countA = argalaPlanets.length;
    const countV = virodhaPlanets.length;
    const isActive = countA > 0;
    const isObstructed = isActive && countV >= countA;
    return {
      kind,
      argalaHouse: sourceHouse,
      virodhaHouse: obstacleHouse,
      argalaPlanets,
      virodhaPlanets,
      active: isActive,
      obstructed: isObstructed,
      netEffective: isActive && !isObstructed,
    };
  });

  // BPHS 31.10-11: Viparīta Argalā from 3rd house when >= 3 malefics occupy it
  const thirdPlanets = inRelativeHouse(3);
  const thirdMalefics = thirdPlanets.filter((g) => NATURAL_MALEFICS.includes(g));
  const viparitaArgala = {
    active: thirdMalefics.length >= 3,
    house: 3,
    malefics: thirdMalefics,
  };

  return withD11(
    {
      targetSign,
      targetSignName: RASHI_NAMES[targetSign],
      pairs,
      viparitaArgala,
      netEffectiveCount: pairs.filter((p) => p.netEffective).length + (viparitaArgala.active ? 1 : 0),
    },
    PRAMANA.PATHA_BPHS
  );
}

// ── 2. Grahāvasthās (BPHS Ch. 45 — All 5 Systems) ────────────────────────────
const BALADI_ODD = Object.freeze(['Bala', 'Kumara', 'Yuva', 'Vriddha', 'Mrta']);
const BALADI_EVEN = Object.freeze(['Mrta', 'Vriddha', 'Yuva', 'Kumara', 'Bala']);

const SHAYANADI_NAMES = Object.freeze([
  'Shayana', 'Upaveshana', 'Netrapani', 'Prakashana', 'Gamana', 'Agamana',
  'Sabha', 'Agama', 'Bhojana', 'Nrityalipsa', 'Kautuka', 'Nidra',
]);

function baladiAvastha(lonDeg) {
  const s = signOf(lonDeg);
  const d = degInSignOf(lonDeg);
  const seg = Math.min(4, Math.floor(d / 6));
  const isOdd = s % 2 === 0;
  const state = isOdd ? BALADI_ODD[seg] : BALADI_EVEN[seg];
  const strengthFactor = state === 'Yuva' ? 1.0 : state === 'Kumara' ? 0.5 : state === 'Bala' ? 0.25 : state === 'Vriddha' ? 0.125 : 0;
  return { state, strengthFactor, degInSign: Number(d.toFixed(4)) };
}

const EN_TO_SA = Object.freeze({
  Sun: 'surya',
  Moon: 'chandra',
  Mars: 'mangala',
  Mercury: 'budha',
  Jupiter: 'guru',
  Venus: 'shukra',
  Saturn: 'shani',
});

function jagradadiAvastha(graha, signIdx) {
  const sa = EN_TO_SA[graha];
  if (EXALT_SIGN[graha] === signIdx || (OWN_SIGNS[graha] || []).includes(signIdx)) {
    return { state: 'Jagrata', factor: 1.0 };
  }
  const lordSa = RASHI_LORD[signIdx];
  const rel = sa && lordSa ? pancadha(sa, lordSa, { [sa]: signIdx * 30, [lordSa]: 0 }) : 'sama';
  const isNatFriend = (FRIENDS[sa] || []).includes(lordSa);
  const isNatEnemy = (ENEMIES[sa] || []).includes(lordSa);
  if (DEBIL_SIGN[graha] === signIdx || isNatEnemy) {
    return { state: 'Sushupta', factor: 0.25 };
  }
  return { state: isNatFriend || rel === 'mitra' || rel === 'adhimitra' ? 'Svapna' : 'Sushupta', factor: 0.5 };
}

function isMulaTrikona(graha, lonDeg) {
  const sa = EN_TO_SA[graha];
  const mt = MULATRIKONA[sa];
  if (!mt) return false;
  const s = signOf(lonDeg);
  const d = degInSignOf(lonDeg);
  return s === mt[0] && d >= mt[1] && d <= mt[2];
}

function computeDiptadi(graha, signIdx, lonDeg, grahaLons, sunLon, retroMap = {}) {
  const sa = EN_TO_SA[graha];
  if (EXALT_SIGN[graha] === signIdx) return 'Dipta';
  if ((OWN_SIGNS[graha] || []).includes(signIdx) || isMulaTrikona(graha, lonDeg)) return 'Svastha';
  if (retroMap[graha]) return 'Kopa';

  // Check proximity to Sun for Vikala / combustion (BPHS classical orbs)
  const combOrbs = { Moon: 12, Mars: 17, Mercury: 14, Jupiter: 11, Venus: 10, Saturn: 15 };
  if (graha !== 'Sun' && sunLon !== undefined) {
    const diff = Math.abs(((norm360(lonDeg - sunLon) + 180) % 360) - 180);
    if (diff <= (combOrbs[graha] || 15)) return 'Vikala';
  }
  if (DEBIL_SIGN[graha] === signIdx) return 'Dina';

  // Conjunction with Sun/Malefics vs Benefics
  const coTenants = Object.entries(grahaLons)
    .filter(([g, l]) => g !== graha && signOf(l) === signIdx)
    .map(([g]) => g);
  const withMalefic = coTenants.some((g) => NATURAL_MALEFICS.includes(g));
  const withBenefic = coTenants.some((g) => NATURAL_BENEFICS.includes(g));
  const lordSa = RASHI_LORD[signIdx];
  if ((FRIENDS[sa] || []).includes(lordSa)) return withBenefic ? 'Mudita' : 'Shanta';
  if (withMalefic) return 'Kopa';
  if ((ENEMIES[sa] || []).includes(lordSa)) return 'Dukha';
  return 'Khala';
}

function shayanadiAvastha(graha, lonDeg, moonNak1Based, lagnaSign0Based, ishtaGhati = 1) {
  const gIdx = SEVEN_GRAHAS.indexOf(graha) + 1;
  if (gIdx === 0) return { state: null, index: null };
  const c = gIdx; // planet index 1..7
  const nak = nakIndexOf(lonDeg) + 1; // 1..27
  const nav = (Math.floor(norm360(lonDeg) / (30 / 9)) % 9) + 1; // 1..9
  const lag = lagnaSign0Based + 1; // 1..12
  const gha = Math.max(1, Math.round(ishtaGhati));
  // BPHS 45.7: ((C * N * A) + M + G + L) mod 12
  const raw = (c * nak * nav + moonNak1Based + gha + lag) % 12;
  const idx = raw === 0 ? 12 : raw;
  const sub = ((idx * c) % 3) || 3; // Cheshta(1) / Drishti(2) / Vicheshta(3)
  const subNames = ['Cheshta', 'Drishti', 'Vicheshta'];
  return {
    index1Based: idx,
    state: SHAYANADI_NAMES[idx - 1],
    subState: subNames[sub - 1],
  };
}

function lajjitadiAvastha(graha, houseFromLagna, signIdx, grahaSigns, sunLon) {
  const sa = EN_TO_SA[graha];
  const lordSa = RASHI_LORD[signIdx];
  const states = [];
  const coTenants = Object.entries(grahaSigns)
    .filter(([g, s]) => g !== graha && s === signIdx)
    .map(([g]) => g);
  const inFifth = houseFromLagna === 5;
  const withRahuKetuSunSat = coTenants.some((g) => ['Rahu', 'Ketu', 'Sun', 'Saturn'].includes(g));
  const withJupiter = coTenants.includes('Jupiter');

  if (inFifth && withRahuKetuSunSat) states.push('Lajjita');
  if (EXALT_SIGN[graha] === signIdx || (MULATRIKONA[sa]?.[0] === signIdx)) states.push('Garvita');
  if (coTenants.some((g) => (ENEMIES[sa] || []).includes(EN_TO_SA[g]))) states.push('Kshudhita');
  if (coTenants.length === 0 && (ENEMIES[sa] || []).includes(lordSa)) {
    states.push('Trishita');
  }
  if ((FRIENDS[sa] || []).includes(lordSa) || withJupiter) states.push('Mudita');
  if (sunLon !== undefined && graha !== 'Sun' && Math.abs(((norm360(grahaSigns[graha] * 30 - sunLon) + 180) % 360) - 180) < 15) {
    states.push('Kshobhita');
  }
  return states.length > 0 ? states : ['Sadhana'];
}

function computeGrahavasthas({
  grahaLons,
  lagnaLon,
  moonLon = null,
  ishtaGhati = 1,
  retroMap = {},
}) {
  const lagnaSign = signOf(lagnaLon);
  const moonNak1Based = nakIndexOf(moonLon ?? grahaLons.Moon ?? 0) + 1;
  const sunLon = grahaLons.Sun;
  const grahaSigns = Object.fromEntries(
    Object.entries(grahaLons).map(([g, l]) => [g, signOf(l)])
  );

  const report = {};
  for (const g of SEVEN_GRAHAS) {
    if (grahaLons[g] === undefined) continue;
    const lon = norm360(grahaLons[g]);
    const s = signOf(lon);
    const h = houseDist(lagnaSign, s);
    report[g] = {
      graha: g,
      longitudeDeg: lon,
      rashiName: RASHI_NAMES[s],
      houseFromLagna: h,
      baladi: baladiAvastha(lon),
      jagradadi: jagradadiAvastha(g, s),
      diptadi: computeDiptadi(g, s, lon, grahaLons, sunLon, retroMap),
      shayanadi: shayanadiAvastha(g, lon, moonNak1Based, lagnaSign, ishtaGhati),
      lajjitadi: lajjitadiAvastha(g, h, s, grahaSigns, sunLon),
    };
  }

  return withD11({ lagnaSign: RASHI_NAMES[lagnaSign], grahas: report }, PRAMANA.PATHA_BPHS);
}

// ── 3. Planetary Raśmis (BPHS Ch. 73) ────────────────────────────────────────
const RASHMI_MAX_CONSTANTS = Object.freeze({
  Sun: 10,
  Moon: 9,
  Mars: 5,
  Mercury: 5,
  Jupiter: 7,
  Venus: 8,
  Saturn: 5,
});

function computePlanetaryRashmis({ grahaLons, retroMap = {}, combustMap = {} }) {
  const perGraha = {};
  let totalRashmis = 0;

  for (const g of SEVEN_GRAHAS) {
    if (grahaLons[g] === undefined) continue;
    const lon = norm360(grahaLons[g]);
    const ucca = UCCA_DEG[EN_TO_SA[g]];
    const nica = norm360(ucca + 180);
    const distFromNica = Math.abs(((norm360(lon - nica) + 180) % 360) - 180);
    const ratio = distFromNica / 180;
    let rashmi = ratio * RASHMI_MAX_CONSTANTS[g];
    let multiplier = 1;
    if (retroMap[g]) {
      multiplier = 2; // Vakra/Exalt boost
    }
    if (combustMap[g]) {
      multiplier = 0.5;
    }
    const finalRashmi = Number((rashmi * multiplier).toFixed(4));
    totalRashmis += finalRashmi;
    perGraha[g] = {
      maxConstant: RASHMI_MAX_CONSTANTS[g],
      ucchaFactor: Number(ratio.toFixed(4)),
      multiplier,
      rashmis: finalRashmi,
    };
  }

  return withD11(
    {
      perGraha,
      totalRashmis: Number(totalRashmis.toFixed(4)),
    },
    PRAMANA.PATHA_BPHS
  );
}

// ── 4. Sudarśana Cakra (BPHS Ch. 74) ─────────────────────────────────────────
function computeSudarshanaChakra({ lagnaLon, moonLon, sunLon, grahaLons }) {
  const refL = signOf(lagnaLon);
  const refC = signOf(moonLon ?? grahaLons.Moon);
  const refS = signOf(sunLon ?? grahaLons.Sun);

  const houses = [];
  for (let h = 1; h <= 12; h++) {
    const lagnaSign = (refL + h - 1) % 12;
    const chandraSign = (refC + h - 1) % 12;
    const suryaSign = (refS + h - 1) % 12;
    const grahasIn = (s) =>
      Object.entries(grahaLons)
        .filter(([, lon]) => signOf(lon) === s)
        .map(([g]) => g);

    houses.push({
      houseNumber: h,
      fromLagna: { signIdx: lagnaSign, signName: RASHI_NAMES[lagnaSign], grahas: grahasIn(lagnaSign) },
      fromChandra: { signIdx: chandraSign, signName: RASHI_NAMES[chandraSign], grahas: grahasIn(chandraSign) },
      fromSurya: { signIdx: suryaSign, signName: RASHI_NAMES[suryaSign], grahas: grahasIn(suryaSign) },
    });
  }

  return withD11(
    {
      anchors: {
        lagna: RASHI_NAMES[refL],
        chandra: RASHI_NAMES[refC],
        surya: RASHI_NAMES[refS],
      },
      houses,
    },
    PRAMANA.PATHA_BPHS
  );
}

// ── 5. Iṣṭa-Kaṣṭa Phala (BPHS Ch. 28) ────────────────────────────────────────
function ishtaKashtaBala({ uccaBalaVirupa, cheshtaBalaVirupa }) {
  const u = Math.max(0, Math.min(60, Number(uccaBalaVirupa)));
  const c = Math.max(0, Math.min(60, Number(cheshtaBalaVirupa)));
  const ishta = Math.sqrt(u * c);
  const kashta = Math.sqrt((60 - u) * (60 - c));
  return withD11(
    {
      uccaBalaVirupa: Number(u.toFixed(4)),
      cheshtaBalaVirupa: Number(c.toFixed(4)),
      ishtaPhala: Number(ishta.toFixed(4)),
      kashtaPhala: Number(kashta.toFixed(4)),
      subhaPhala: ishta > kashta ? Number((ishta - kashta).toFixed(4)) : 0,
      asubhaPhala: kashta > ishta ? Number((kashta - ishta).toFixed(4)) : 0,
    },
    PRAMANA.PATHA_BPHS
  );
}

function computeChartIshtaKashta(shadbalaChartInput) {
  const sb =
    shadbalaChartInput.surya && shadbalaChartInput.chandra
      ? shadbalaChartInput
      : computeShadbalaBPHS27(shadbalaChartInput);
  const perGraha = {};
  for (const g of SEVEN_GRAHAS) {
    const row = sb[EN_TO_SA[g]] || sb.perGraha?.[g] || sb[g];
    if (!row) continue;
    perGraha[g] = ishtaKashtaBala({
      uccaBalaVirupa: row.sthana?.ucca ?? row.sthanaBala?.ucca ?? row.uccha ?? 30,
      cheshtaBalaVirupa: row.chestaBalaVirupas ?? row.cheshtaBala ?? row.cheshta ?? 30,
    });
  }
  return withD11({ perGraha }, PRAMANA.PATHA_BPHS);
}

// ── 6. Viṃśopaka Bala (BPHS Ch. 6/7 — All 4 Classical Varga Groups) ───────────
const VIMSHOPAKA_WEIGHTS = Object.freeze({
  shadvarga: { d1: 6, d2: 2, d3: 4, d9: 5, d12: 2, d30: 1 },
  saptavarga: { d1: 5, d2: 2, d3: 3, d7: 2.5, d9: 4.5, d12: 2, d30: 1 },
  dashavarga: { d1: 3, d2: 1.5, d3: 1.5, d7: 1.5, d9: 1.5, d10: 1.5, d12: 1.5, d16: 1.5, d30: 1.5, d60: 5 },
  shodashavarga: {
    d1: 3.5, d2: 1, d3: 1, d4: 0.5, d7: 0.5, d9: 3, d10: 0.5, d12: 0.5,
    d16: 2, d20: 0.5, d24: 0.5, d27: 0.5, d30: 1, d40: 0.5, d45: 0.5, d60: 4,
  },
});

function vargaPoints20(graha, rashiIdx) {
  const sa = EN_TO_SA[graha];
  const lordSa = RASHI_LORD[rashiIdx];
  if (EXALT_SIGN[graha] === rashiIdx) return 20;
  if (lordSa === sa || (OWN_SIGNS[graha] || []).includes(rashiIdx)) return 20;
  if ((FRIENDS[sa] || []).includes(lordSa)) return 15;
  if ((ENEMIES[sa] || []).includes(lordSa)) return 5;
  return 10; // Neutral (Sama)
}

function computeVimshopakaBala(graha, lonDeg) {
  const vargas = evaluateShodashavargas(degToArcminQ(lonDeg));
  const groups = {};
  for (const [groupName, weights] of Object.entries(VIMSHOPAKA_WEIGHTS)) {
    let score = 0;
    for (const [vk, weight] of Object.entries(weights)) {
      const signIdx = vargas[vk]?.rashiIndex ?? signOf(lonDeg);
      const pts = vargaPoints20(graha, signIdx);
      score += (weight * pts) / 20;
    }
    groups[groupName] = Number(score.toFixed(4));
  }
  return withD11(
    {
      graha,
      lonDeg: norm360(lonDeg),
      groups,
      maxScore: 20,
    },
    PRAMANA.PATHA_BPHS
  );
}

// ── 7. Candrakalā Nāḍī D150 Wrapper (yantra/parashara-hora-vargas.js) ────────
// Verified classical first 25 Candrakalā-Nāḍī names (matches yantra/parashara-hora-vargas.js;
// unverified names beyond 25 are served as null rather than fabricated or wrapped mod 25).
const NADI_AMSHA_NAMANI = Object.freeze([
  'Vasudha', 'Vaishnavi', 'Brahmi', 'Kalodaki', 'Jalaprada',
  'Sumedha', 'Kanta', 'Kalatika', 'Ghora', 'Kumbhini',
  'Kutila', 'Prabha', 'Payasvini', 'Mala', 'Jagadisha',
  'Mata', 'Shobhana', 'Rupavati', 'Kalyani', 'Narmada',
  'Shashini', 'Gaja', 'Bhadraka', 'Chandrika', 'Vistarini',
]);

function computeChandraKalaNadi(lonDeg) {
  const d150 = computeD150Nadi(degToArcminQ(lonDeg));
  const inNak = norm360(lonDeg) % (360 / 27);
  const third = inNak / (360 / 81);
  const nadiKind = third < 1 ? 'adi' : third < 2 ? 'madhya' : 'antya';
  const amshaIdx = d150.nadiIndex; // 1..150
  const canonicalName =
    amshaIdx >= 1 && amshaIdx <= NADI_AMSHA_NAMANI.length
      ? NADI_AMSHA_NAMANI[amshaIdx - 1]
      : null;

  return withD11(
    {
      division: 'D150',
      totalSlotsPerSign: 150,
      verifiedNamedCount: NADI_AMSHA_NAMANI.length,
      nadiIndex: amshaIdx,
      canonicalName,
      yantraName: d150.nadiName,
      bhaga: d150.bhaga,
      arcminWithinNadi: d150.arcminWithinNadi,
      nakshatraNadiKind: nadiKind,
      cyclicRashiIndex: (signOf(lonDeg) + (amshaIdx - 1)) % 12,
      cyclicRashiName: RASHI_NAMES[(signOf(lonDeg) + (amshaIdx - 1)) % 12],
    },
    PRAMANA.PATHA_BPHS
  );
}

module.exports = {
  NADI_AMSHA_NAMANI,
  RASHMI_MAX_CONSTANTS,
  VIMSHOPAKA_WEIGHTS,
  computeArgala,
  computeGrahavasthas,
  computePlanetaryRashmis,
  computeSudarshanaChakra,
  ishtaKashtaBala,
  computeChartIshtaKashta,
  computeVimshopakaBala,
  computeChandraKalaNadi,
};
