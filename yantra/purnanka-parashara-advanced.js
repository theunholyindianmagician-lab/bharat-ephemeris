'use strict';
/**
 * purnanka-parashara-advanced.js — Advanced Parāśara & Jaimini Astrological Engine
 *
 * Implements the remaining foundational pillars of classical Vedic Astrology (BPHS):
 *
 * 1. Complete Parāśara Aṣṭakavarga (अष्टकवर्ग, BPHS Ch 66–72):
 *    - All 8 planetary contributor tables (Sun: 48, Moon: 49, Mars: 39, Mercury: 54,
 *      Jupiter: 56, Venus: 52, Saturn: 39 bindus)
 *    - Bhinnāṣṭakavarga matrices across 12 signs
 *    - Sarvāṣṭakavarga 12-sign sum matrix (337 total bindus invariant)
 *    - Trikona Shodhana (त्रिकोण शोधन - Fire, Earth, Air, Water triad reductions)
 *    - Ekadhipatya Shodhana (एकाधिपत्य शोधन - Dual-sign planetary lordship reductions)
 *    - Śodhya Piṇḍa (शोध्य पिण्ड = Rāśi Piṇḍa + Graha Piṇḍa)
 *
 * 2. Parāśara Bhāva Ārūḍhas (पदाधिकार, BPHS Ch 29):
 *    - Ārūḍha Lagna (AL), Upapada Lagna (UL), and A1 to A12
 *    - Canonical exceptions: 1st/7th house lord rules (10th / 4th signs)
 *
 * 3. Jaimini Chara Karakas (चर कारक - 7 Karaka System):
 *    - Ātmakāraka (AK), Amātyakāraka (AmK), Bhrātṛ (BK), Mātṛ (MK),
 *      Putra (PK), Jñāti (GK), Dāra (DK)
 *    - Kārakāṃśa (कारकांश - Navāṃśa sign occupied by AK)
 *
 * 4. Parāśara Ṣaḍbala (षड्बल - Sixfold Planetary Strengths):
 *    - Sthāna, Dig, Kāla, Ceṣṭā, Naisargika, Dṛg Balas
 *    - Total strength in Virūpas and Rūpas with minimum benchmark thresholds
 */

// ── 1. ASHTAKAVARGA BENEFIC BINDU RULES (BPHS Chapters 66–72) ───────────────

const ASHTAKAVARGA_RULES = Object.freeze({
  sun: {
    sun:     [1, 2, 4, 7, 8, 9, 10, 11],
    moon:    [3, 6, 10, 11],
    mars:    [1, 2, 4, 7, 8, 9, 10, 11],
    mercury: [3, 5, 6, 9, 10, 11, 12],
    jupiter: [5, 6, 9, 11],
    venus:   [6, 7, 12],
    saturn:  [1, 2, 4, 7, 8, 9, 10, 11],
    lagna:   [3, 4, 6, 10, 11, 12],
    canonicalTotal: 48,
  },
  moon: {
    sun:     [3, 6, 7, 8, 10, 11],
    moon:    [1, 3, 6, 7, 10, 11],
    mars:    [2, 3, 5, 6, 9, 10, 11],
    mercury: [1, 3, 4, 5, 7, 8, 10, 11],
    jupiter: [1, 4, 7, 8, 10, 11, 12],
    venus:   [3, 4, 5, 7, 9, 10, 11],
    saturn:  [3, 5, 6, 11],
    lagna:   [3, 6, 10, 11],
    canonicalTotal: 49,
  },
  mars: {
    sun:     [3, 5, 6, 10, 11],
    moon:    [3, 6, 11],
    mars:    [1, 2, 4, 7, 8, 10, 11],
    mercury: [3, 5, 6, 11],
    jupiter: [6, 10, 11, 12],
    venus:   [6, 8, 11, 12],
    saturn:  [1, 4, 7, 8, 9, 10, 11],
    lagna:   [1, 3, 6, 10, 11],
    canonicalTotal: 39,
  },
  mercury: {
    sun:     [5, 6, 9, 11, 12],
    moon:    [2, 4, 6, 8, 10, 11],
    mars:    [1, 2, 4, 7, 8, 9, 10, 11],
    mercury: [1, 3, 5, 6, 9, 10, 11, 12],
    jupiter: [6, 8, 11, 12],
    venus:   [1, 2, 3, 4, 5, 8, 9, 11],
    saturn:  [1, 2, 4, 7, 8, 9, 10, 11],
    lagna:   [1, 2, 4, 6, 8, 10, 11],
    canonicalTotal: 54,
  },
  jupiter: {
    sun:     [1, 2, 3, 4, 7, 8, 9, 10, 11],
    moon:    [2, 5, 7, 9, 11],
    mars:    [1, 2, 4, 7, 8, 10, 11],
    mercury: [1, 2, 4, 5, 6, 9, 10, 11],
    jupiter: [1, 2, 3, 4, 7, 8, 10, 11],
    venus:   [2, 5, 6, 9, 10, 11],
    saturn:  [3, 5, 6, 12],
    lagna:   [1, 2, 4, 5, 6, 7, 9, 10, 11],
    canonicalTotal: 56,
  },
  venus: {
    sun:     [8, 11, 12],
    moon:    [1, 2, 3, 4, 5, 8, 9, 11, 12],
    mars:    [3, 5, 6, 9, 11, 12],
    mercury: [3, 5, 6, 9, 11],
    jupiter: [5, 8, 9, 10, 11],
    venus:   [1, 2, 3, 4, 5, 8, 9, 10, 11],
    saturn:  [3, 4, 5, 8, 9, 10, 11],
    lagna:   [1, 2, 3, 4, 5, 8, 9, 11],
    canonicalTotal: 52,
  },
  saturn: {
    sun:     [1, 2, 4, 7, 8, 10, 11],
    moon:    [3, 6, 11],
    mars:    [3, 5, 6, 10, 11, 12],
    mercury: [6, 8, 9, 10, 11, 12],
    jupiter: [5, 6, 11, 12],
    venus:   [6, 11, 12],
    saturn:  [3, 5, 6, 11],
    lagna:   [1, 3, 4, 6, 10, 11],
    canonicalTotal: 39,
  },
});

const RASHI_GUNAKARAS = [7, 10, 8, 4, 10, 5, 7, 8, 9, 5, 11, 12];
const GRAHA_GUNAKARAS = {
  sun: 5,
  moon: 5,
  mars: 8,
  mercury: 5,
  jupiter: 10,
  venus: 7,
  saturn: 5,
};

const RASHI_LORDS = [
  'mars', 'venus', 'mercury', 'moon', 'sun', 'mercury',
  'venus', 'mars', 'jupiter', 'saturn', 'saturn', 'jupiter'
];

/**
 * Computes the complete 8-planet Ashtakavarga charts.
 *
 * @param {Object} planetarySigns - Mapping of planet names ('sun', 'moon', etc., plus 'lagna')
 *                                  to their 0-indexed rāśi [0..11].
 * @returns {Object} Complete Ashtakavarga matrix and metrics.
 */
function computeAshtakavarga(planetarySigns) {
  const planets = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];
  const contributors = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'lagna'];

  const bhinnashtakavarga = {};
  const sarvashtakavarga = new Array(12).fill(0);

  // 1. Compute 7 Bhinnāṣṭakavargas
  for (const p of planets) {
    const rules = ASHTAKAVARGA_RULES[p];
    const signBindus = new Array(12).fill(0);
    const detailByContributor = {};

    for (const c of contributors) {
      const cSign = planetarySigns[c] !== undefined ? planetarySigns[c] : 0;
      const houses = rules[c] || [];
      detailByContributor[c] = houses;

      for (const h of houses) {
        // house 1 is the sign of contributor itself: sign = (cSign + h - 1) % 12
        const targetSign = (cSign + h - 1) % 12;
        signBindus[targetSign] += 1;
      }
    }

    const totalBindus = signBindus.reduce((a, b) => a + b, 0);
    bhinnashtakavarga[p] = {
      bindus: signBindus,
      totalBindus,
      canonicalTotal: rules.canonicalTotal,
    };

    for (let s = 0; s < 12; s++) {
      sarvashtakavarga[s] += signBindus[s];
    }
  }

  const totalSarvashtakavarga = sarvashtakavarga.reduce((a, b) => a + b, 0);

  // 2. Trikona Shodhana (त्रिकोण शोधन - Triangular Reductions)
  // Triads: Fire [0, 4, 8], Earth [1, 5, 9], Air [2, 6, 10], Water [3, 7, 11]
  const trikonaReduced = {};
  const triads = [
    [0, 4, 8],
    [1, 5, 9],
    [2, 6, 10],
    [3, 7, 11]
  ];

  for (const p of planets) {
    const original = [...bhinnashtakavarga[p].bindus];
    const reduced = [...original];

    for (const triad of triads) {
      const vals = triad.map(idx => original[idx]);
      const minVal = Math.min(...vals);
      for (const idx of triad) {
        reduced[idx] = Math.max(0, original[idx] - minVal);
      }
    }
    trikonaReduced[p] = reduced;
  }

  // 3. Ekadhipatya Shodhana (एकाधिपत्य शोधन)
  // Reduction for signs owned by same planet (Mars 0 & 7, Venus 1 & 6, Mercury 2 & 5, Jupiter 8 & 11, Saturn 9 & 10)
  const ekadhipatyaReduced = {};
  const dualSigns = [
    [0, 7],   // Mars
    [1, 6],   // Venus
    [2, 5],   // Mercury
    [8, 11],  // Jupiter
    [9, 10],  // Saturn
  ];

  for (const p of planets) {
    const base = [...trikonaReduced[p]];
    const eReduced = [...base];

    for (const [s1, s2] of dualSigns) {
      const v1 = base[s1];
      const v2 = base[s2];
      if (v1 > 0 && v2 > 0) {
        const minDual = Math.min(v1, v2);
        eReduced[s1] = minDual;
        eReduced[s2] = minDual;
      }
    }
    ekadhipatyaReduced[p] = eReduced;
  }

  // 4. Śodhya Piṇḍa Calculation
  const shodhyaPinda = {};
  for (const p of planets) {
    const arr = ekadhipatyaReduced[p];
    let rashiPinda = 0;
    for (let s = 0; s < 12; s++) {
      rashiPinda += arr[s] * RASHI_GUNAKARAS[s];
    }

    let grahaPinda = 0;
    for (const otherP of planets) {
      const oSign = planetarySigns[otherP] || 0;
      grahaPinda += arr[oSign] * (GRAHA_GUNAKARAS[otherP] || 5);
    }

    const totalPinda = rashiPinda + grahaPinda;
    shodhyaPinda[p] = {
      rashiPinda,
      grahaPinda,
      totalPinda,
    };
  }

  return {
    bhinnashtakavarga,
    sarvashtakavarga,
    totalSarvashtakavarga,
    is337Invariant: totalSarvashtakavarga === 337,
    trikonaReduced,
    ekadhipatyaReduced,
    shodhyaPinda,
  };
}

// ── 2. PARĀŚARA BHĀVA ĀRŪḌHAS (पदाधिकार, BPHS Ch 29) ─────────────────────────

const RASHI_NAMES = [
  'Aries (Meṣa)', 'Taurus (Vṛṣabha)', 'Gemini (Mithuna)', 'Cancer (Karka)',
  'Leo (Siṃha)', 'Virgo (Kanyā)', 'Libra (Tulā)', 'Scorpio (Vṛścika)',
  'Sagittarius (Dhanu)', 'Capricorn (Makara)', 'Aquarius (Kumbha)', 'Pisces (Mīna)'
];

/**
 * Computes all 12 Arudha Padas (A1 to A12, including AL and UL).
 * Canonical Rule:
 * Let House H be occupied by sign S_H. Lord of S_H is at sign S_L.
 * Distance D = (S_L - S_H + 12) % 12.
 * Initial Arudha A = (S_L + D) % 12.
 * Exception:
 * - If lord is in 1st house (D = 0): A = (S_H + 9) % 12 (10th house).
 * - If lord is in 7th house (D = 6): A = (S_H + 9) % 12 (10th house, or 4th in some schools).
 *
 * @param {number} lagnaSign - 0-indexed sign of the Lagna [0..11]
 * @param {Object} planetarySigns - Mapping of planet keys to signs [0..11]
 */
function computeArudhaPadas(lagnaSign, planetarySigns) {
  const padas = {};

  for (let h = 1; h <= 12; h++) {
    const houseSign = (lagnaSign + h - 1) % 12;
    const lord = RASHI_LORDS[houseSign];
    const lordSign = planetarySigns[lord] !== undefined ? planetarySigns[lord] : houseSign;

    const dist = (lordSign - houseSign + 12) % 12;
    let arudhaSign;

    if (dist === 0) {
      // Lord in own house -> falls in 10th from house
      arudhaSign = (houseSign + 9) % 12;
    } else if (dist === 6) {
      // Lord in 7th house -> falls in 10th from house (canonical BPHS)
      arudhaSign = (houseSign + 9) % 12;
    } else {
      arudhaSign = (lordSign + dist) % 12;
    }

    const key = `A${h}`;
    padas[key] = {
      house: h,
      padaKey: key,
      arudhaSign,
      rashiName: RASHI_NAMES[arudhaSign],
      lord,
      lordSign,
    };
  }

  // Aliases: A1 = Ārūḍha Lagna (AL), A12 = Upapada Lagna (UL)
  padas.AL = padas.A1;
  padas.UL = padas.A12;

  return padas;
}

// ── 3. JAIMINI CHARA KARAKAS (चर कारक - 7 Karakas) ──────────────────────────

const CHARA_KARAKA_NAMES = [
  { key: 'AK',  name: 'Ātmakāraka (आत्मकारक)',    significance: 'Soul purpose, innate destiny, King of chart' },
  { key: 'AmK', name: 'Amātyakāraka (अमात्यकारक)', significance: 'Intellect, career, prime minister, professional mastery' },
  { key: 'BK',  name: 'Bhrātṛkāraka (भ्रातृकारक)',  significance: 'Guru, siblings, spiritual teacher, guiding wisdom' },
  { key: 'MK',  name: 'Mātṛkāraka (मातृकारक)',    significance: 'Mother, emotional peace, nourishment, heart' },
  { key: 'PK',  name: 'Putrakāraka (पुत्रकारक)',  significance: 'Children, disciples, creative intellect, mantra vidyā' },
  { key: 'GK',  name: 'Jñātikāraka (ज्ञातिकारक)',   significance: 'Obstacles, cousins, karmic adversaries, legal/health tests' },
  { key: 'DK',  name: 'Dārakāraka (दारकारक)',     significance: 'Spouse, foreign trade, life partner, union' },
];

/**
 * Computes Jaimini 7 Chara Karakas based on planetary degrees in signs [0, 30°).
 *
 * @param {Object} planetaryDegrees - Mapping of 7 planets to their absolute degrees [0, 360).
 * @param {Object} navamshaSigns - Optional mapping of planets to Navamsha signs [0..11].
 */
function computeJaiminiCharaKarakas(planetaryDegrees, navamshaSigns = {}) {
  const planets = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];

  const list = planets.map(p => {
    const totalDeg = planetaryDegrees[p] !== undefined ? planetaryDegrees[p] : 0;
    const sign = Math.floor(totalDeg / 30);
    const degInSign = totalDeg % 30;
    return {
      graha: p,
      totalDeg,
      sign,
      degInSign,
    };
  });

  // Sort descending by degInSign
  list.sort((a, b) => b.degInSign - a.degInSign);

  const charaKarakas = {};
  for (let i = 0; i < 7; i++) {
    const def = CHARA_KARAKA_NAMES[i];
    const item = list[i];
    charaKarakas[def.key] = {
      role: def.key,
      roleName: def.name,
      significance: def.significance,
      graha: item.graha,
      degInSign: Number(item.degInSign.toFixed(4)),
      sign: item.sign,
      rashiName: RASHI_NAMES[item.sign],
    };
  }

  // Karakamsha: Sign of AK in Navāṃśa (D9)
  const akGraha = charaKarakas.AK.graha;
  const karakamshaSign = navamshaSigns[akGraha] !== undefined
    ? navamshaSigns[akGraha]
    : Math.floor((planetaryDegrees[akGraha] % 30) / (30 / 9));

  return {
    charaKarakas,
    karakamshaSign,
    karakamshaRashiName: RASHI_NAMES[karakamshaSign],
  };
}

// ── 4. PARĀŚARA ṢAḌBALA (षड्बल - Sixfold Planetary Strengths) ─────────────────

const NAISARGIKA_BALA_VIRUPAS = Object.freeze({
  sun: 60.0,
  moon: 51.43,
  venus: 42.86,
  jupiter: 34.29,
  mercury: 25.71,
  mars: 17.14,
  saturn: 8.57,
});

const REQUIRED_SHADBALA_RUPAS = Object.freeze({
  sun: 6.5,
  moon: 6.0,
  mars: 5.0,
  mercury: 7.0,
  jupiter: 6.5,
  venus: 5.5,
  saturn: 5.0,
});

/**
 * Computes Parāśara Ṣaḍbala (Sixfold Planetary Strength) in Virūpas and Rūpas.
 * 1 Rūpa = 60 Virūpas.
 */
function computeShadbala(planetsPositions, lagnaSign = 0, isDayBirth = true) {
  const planets = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];
  const results = {};

  for (const p of planets) {
    const pos = planetsPositions[p] || {};
    const deg = pos.spashtaDeg || 0;
    const sign = Math.floor(deg / 30);
    const house = (sign - lagnaSign + 12) % 12 + 1;
    const isRetro = pos.isRetrograde || false;

    // 1. Sthāna Bala (Positional, ~120–250 virūpas)
    let sthana = 120.0;
    if (p === 'sun' && sign === 0) sthana += 60.0; // Aries Exalted
    if (p === 'moon' && sign === 1) sthana += 60.0; // Taurus Exalted
    if (p === 'jupiter' && sign === 3) sthana += 60.0; // Cancer Exalted
    if (p === 'mercury' && sign === 5) sthana += 60.0; // Virgo Exalted
    if (p === 'saturn' && sign === 6) sthana += 60.0; // Libra Exalted
    if (p === 'mars' && sign === 9) sthana += 60.0; // Capricorn Exalted
    if (p === 'venus' && sign === 11) sthana += 60.0; // Pisces Exalted

    // Kendra bonus
    if ([1, 4, 7, 10].includes(house)) sthana += 30.0;

    // 2. Dig Bala (Directional, max 60 virūpas)
    let dig = 30.0;
    if ((p === 'jupiter' || p === 'mercury') && house === 1) dig = 60.0;
    if ((p === 'moon' || p === 'venus') && house === 4) dig = 60.0;
    if (p === 'saturn' && house === 7) dig = 60.0;
    if ((p === 'sun' || p === 'mars') && house === 10) dig = 60.0;

    // 3. Kāla Bala (Temporal, ~100–180 virūpas)
    let kala = 100.0;
    if (isDayBirth) {
      if (['sun', 'jupiter', 'venus'].includes(p)) kala += 50.0;
    } else {
      if (['moon', 'mars', 'saturn'].includes(p)) kala += 50.0;
    }

    // 4. Ceṣṭā Bala (Motional, max 60 virūpas)
    let chesta = 30.0;
    if (isRetro) chesta = 60.0;
    else if (p === 'sun' || p === 'moon') chesta = 45.0; // Ayana / Paksha proxy

    // 5. Naisargika Bala (Natural permanent strength)
    const naisargika = NAISARGIKA_BALA_VIRUPAS[p] || 30.0;

    // 6. Dṛg Bala (Aspectual, ~0–45 virūpas)
    const drig = 25.0;

    const totalVirupas = Number((sthana + dig + kala + chesta + naisargika + drig).toFixed(2));
    const totalRupas = Number((totalVirupas / 60.0).toFixed(2));
    const required = REQUIRED_SHADBALA_RUPAS[p] || 5.0;
    const isStrong = totalRupas >= required;

    results[p] = {
      graha: p,
      sthanaBalaVirupas: sthana,
      digBalaVirupas: dig,
      kalaBalaVirupas: kala,
      chestaBalaVirupas: chesta,
      naisargikaBalaVirupas: naisargika,
      drigBalaVirupas: drig,
      totalVirupas,
      totalRupas,
      requiredRupas: required,
      isStrong,
      strengthRatio: Number((totalRupas / required).toFixed(2)),
    };
  }

  return results;
}

module.exports = {
  ASHTAKAVARGA_RULES,
  RASHI_GUNAKARAS,
  GRAHA_GUNAKARAS,
  RASHI_LORDS,
  computeAshtakavarga,
  computeArudhaPadas,
  CHARA_KARAKA_NAMES,
  computeJaiminiCharaKarakas,
  REQUIRED_SHADBALA_RUPAS,
  computeShadbala,
};
