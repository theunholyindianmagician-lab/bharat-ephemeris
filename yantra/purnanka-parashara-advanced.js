'use strict';
/**
 * प्रमाण: पाठ BPHS (aṣṭakavarga, ārūḍha) and Jaimini (cara-kārakas) · गणित · D11: served as computation, never as prediction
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

  // 3. Ekādhipatya śodhana (BPHS 68.2–68.6) — the two signs of one lord (Karka and Siṃha excluded), by occupancy:
  //   68.3 both occupied → no reduction;  68.4 one empty: empty richer → make it equal to the occupied, occupied richer →
  //   discard the empty;  68.5 both empty: equal → discard both, unequal → the richer keeps the difference, the poorer is
  //   discarded.  Occupancy = the seven grahas' signs (planetarySigns).
  const ekadhipatyaReduced = {};
  const dualSigns = [
    [0, 7],   // Maṅgala
    [1, 6],   // Śukra
    [2, 5],   // Budha
    [8, 11],  // Guru
    [9, 10],  // Śani
  ];
  const occupied = new Set(planets.map((pp) => planetarySigns[pp]).filter((x) => x !== undefined));

  for (const p of planets) {
    const base = [...trikonaReduced[p]];
    const eReduced = [...base];

    for (const [s1, s2] of dualSigns) {
      const v1 = base[s1], v2 = base[s2];
      const o1 = occupied.has(s1), o2 = occupied.has(s2);
      if (v1 === 0 || v2 === 0) continue;                       // nothing to reduce against
      if (o1 && o2) continue;                                   // 68.3
      if (o1 !== o2) {                                          // 68.4
        const [occ, emp] = o1 ? [s1, s2] : [s2, s1];
        if (base[emp] > base[occ]) eReduced[emp] = base[occ];
        else eReduced[emp] = 0;
      } else {                                                  // 68.5 both empty
        if (v1 === v2) { eReduced[s1] = 0; eReduced[s2] = 0; }
        else if (v1 > v2) { eReduced[s1] = v1 - v2; eReduced[s2] = 0; }
        else { eReduced[s2] = v2 - v1; eReduced[s1] = 0; }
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
  'Meṣa (मेष)', 'Vṛṣabha (वृषभ)', 'Mithuna (मिथुन)', 'Karka (कर्क)',
  'Siṃha (सिंह)', 'Kanyā (कन्या)', 'Tulā (तुला)', 'Vṛścika (वृश्चिक)',
  'Dhanu (धनु)', 'Makara (मकर)', 'Kumbha (कुम्भ)', 'Mīna (मीन)'
];

/**
 * Computes all 12 Arudha Padas (A1 to A12, including AL and UL).
 * Canonical Rule:
 * Let House H be occupied by sign S_H. Lord of S_H is at sign S_L.
 * Distance D = (S_L - S_H + 12) % 12.
 * Initial Arudha A = (S_L + D) % 12.
 * Exception (BPHS 29.4–29.5): the pada may fall neither in the house itself nor in its 7th —
 * - lord in the 1st or 7th (D = 0 or 6, pada would land in the house): A = 10th from the house;
 * - lord in the 4th or 10th (D = 3 or 9, pada would land in the 7th): A = 4th from the house.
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

    if (dist === 0 || dist === 6) {
      // BPHS 29.4: the pada would fall in the house itself → the 10th from the house
      arudhaSign = (houseSign + 9) % 12;
    } else if (dist === 3 || dist === 9) {
      // BPHS 29.5: the pada would fall in the 7th from the house → the 4th from the house
      arudhaSign = (houseSign + 3) % 12;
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

  // Kārakāṃśa: the navāṃśa SIGN of the AK (BPHS 6.6–6.9: the navāṃśas of a sign start from that sign's trine lord —
  // movable from itself, fixed from its 9th, dual from its 5th — i.e. the (sign×9 + part) mod 12 rule)
  const akGraha = charaKarakas.AK.graha;
  const akDeg = planetaryDegrees[akGraha];
  const karakamshaSign = navamshaSigns[akGraha] !== undefined
    ? navamshaSigns[akGraha]
    : (Math.floor(akDeg / 30) * 9 + Math.floor((akDeg % 30) * 9 / 30)) % 12;

  return {
    charaKarakas,
    karakamshaSign,
    karakamshaRashiName: RASHI_NAMES[karakamshaSign],
  };
}

// ── 4. PARĀŚARA ṢAḌBALA (षड्बल - Sixfold Planetary Strengths) ─────────────────

const { computeShadbalaBPHS27 } = require('./parashara-shadbala');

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
 * Parāśara ṣaḍbala — BPHS adhyāya 27, delegated to parashara-shadbala.js (the full six balas by the text).
 * Accepts the orchestrator's graha map (Sun/Moon… or sun/moon…, with trueLongitudeDeg|spashtaDeg, and when available the
 * SS mean / mandaspaṣṭa / śīghrocca in degrees) plus the context the text needs (lagna, madhya-lagna, ayanāṃśa, ahargaṇa,
 * iṣṭakāla, dinamāna, vargas). 1 rūpa = 60 virūpas.
 */
function computeShadbala(planetsPositions, lagnaSignOrCtx = 0, isDayBirth = true) {
  const ctx = (typeof lagnaSignOrCtx === 'object' && lagnaSignOrCtx !== null) ? lagnaSignOrCtx : { lagnaDeg: Number(lagnaSignOrCtx) * 30, isDay: isDayBirth };
  const grahas = {};
  for (const [k, v] of Object.entries(planetsPositions || {})) {
    if (!v) continue;
    const lon = v.trueLongitudeDeg !== undefined ? v.trueLongitudeDeg : v.spashtaDeg !== undefined ? v.spashtaDeg : v.lon;
    if (lon === undefined) continue;
    const toDeg = (x) => (x && x.toNumber) ? x.toNumber() / 60 : (typeof x === 'number' ? x : undefined);
    grahas[k] = { lon, isRetrograde: !!v.isRetrograde, vikshepaArcmin: v.vikshepaArcmin || 0,
      mean: v.meanDeg !== undefined ? v.meanDeg : toDeg(v.mean), mandaspashta: v.mandaspashtaDeg !== undefined ? v.mandaspashtaDeg : toDeg(v.mandaspashta), sighrocca: v.sighroccaDeg !== undefined ? v.sighroccaDeg : toDeg(v.sighrocca) };
  }
  const out = computeShadbalaBPHS27({ ...ctx, grahas });
  const EN = { surya: 'sun', chandra: 'moon', mangala: 'mars', budha: 'mercury', guru: 'jupiter', shukra: 'venus', shani: 'saturn' };
  for (const [sa, en] of Object.entries(EN)) if (out[sa] && !out[en]) Object.defineProperty(out, en, { value: out[sa], enumerable: false });   // English aliases (non-enumerable)
  return out;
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
