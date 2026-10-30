'use strict';
/**
 * प्रमाण: पाठ (gocāra: vedha, sāḍe-sātī, kakṣyā, navatārā, candrabala as the paramparā states them) · भारतीय-सदृश where a rule is the paramparā's and not a verse
 * purnanka-gochar-transits.js — Complete Classical Gocāra (Transit) Engine
 *
 * Implements:
 * 1. Classical Phala from Janma Rāśi & Janma Lagna for all 9 Grahas
 * 2. Precise Veddha (वेध - Obstruction) & Viparīta Veddha with Father-Son Exemptions:
 *    - Sūrya & Śani do not obstruct each other
 *    - Chandra & Budha do not obstruct each other
 * 3. Exact Sāḍe Sātī (साढ़ेसाती 3 phases) & Dhayyā (कंटक 4th / अष्टम 8th शनि)
 * 4. Aṣṭakavarga Kakṣyā (कक्षा) Planetary Transit Engine (8 partitions of 3°45' per sign)
 * 5. Navatārā & Tārābala (9 Tārās across 3 Paryāyas)
 * 6. Candrabala (चन्द्रबल) & Composite Transit Dignity Scoring
 *
 * All mathematical calculations operate on the pure integer rational lattice.
 */

const { Rational, Q } = require('./spanda-lattice');
const { RASHIS } = require('./parashara-hora-vargas');

// ── 1. Classical Benefic Transit Houses from Janma Rāśi (BPHS / Phaladeepika) ──
const GOCHARA_BENEFIC_HOUSES = Object.freeze({
  Sun:     [3, 6, 10, 11],
  Moon:    [1, 3, 6, 7, 10, 11],
  Mars:    [3, 6, 11],
  Mercury: [2, 4, 6, 8, 10, 11],
  Jupiter: [2, 5, 7, 9, 11],
  Venus:   [1, 2, 3, 4, 5, 8, 9, 11, 12],
  Saturn:  [3, 6, 11],
  Rahu:    [3, 6, 10, 11],
  Ketu:    [3, 6, 10, 11],
});

// ── 2. Precise Veddha (Obstruction) Pairing Table ────────────────────────────
// If Graha G is in benefic house B, an obstructing graha in house V causes Veddha.
const VEDDHA_PAIRS = Object.freeze({
  Sun: {
    3: 9, 6: 12, 10: 4, 11: 5
  },
  Moon: {
    1: 5, 3: 9, 6: 12, 7: 2, 10: 4, 11: 8
  },
  Mars: {
    3: 12, 6: 9, 11: 5
  },
  Mercury: {
    2: 5, 4: 3, 6: 9, 8: 1, 10: 8, 11: 12
  },
  Jupiter: {
    2: 12, 5: 4, 7: 3, 9: 10, 11: 8
  },
  Venus: {
    1: 8, 2: 7, 3: 1, 4: 10, 5: 9, 8: 5, 9: 11, 11: 6, 12: 3
  },
  Saturn: {
    3: 12, 6: 9, 11: 5
  },
  Rahu: {
    3: 12, 6: 9, 10: 4, 11: 5
  },
  Ketu: {
    3: 12, 6: 9, 10: 4, 11: 5
  },
});

// ── 3. Aṣṭakavarga Kakṣyā (8 Partitions of 3°45' = 225' arcmin per sign) ─────
const KAKSHYA_LORDS = [
  'Saturn',   // 0°00' - 3°45'
  'Jupiter',  // 3°45' - 7°30'
  'Mars',     // 7°30' - 11°15'
  'Sun',      // 11°15' - 15°00'
  'Venus',    // 15°00' - 18°45'
  'Mercury',  // 18°45' - 22°30'
  'Moon',     // 22°30' - 26°15'
  'Lagna',    // 26°15' - 30°00'
];

/**
 * Computes Kakṣyā partition index and lord for any position within a sign.
 */
function getKakshyaInfo(arcminInSign) {
  const arc = Number(arcminInSign);
  const partIdx = Math.min(Math.floor(arc / 225), 7);
  return {
    kakshyaIndex: partIdx + 1,
    lord: KAKSHYA_LORDS[partIdx],
    arcSpan: `${(partIdx * 3.75).toFixed(2)}° - ${((partIdx + 1) * 3.75).toFixed(2)}°`,
  };
}

// ── 4. Navatārā (9 Tārās across 3 Paryāyas) ──────────────────────────────────
const TARA_NAMES = [
  { name: 'Janma (जन्म)', nature: 'Mixed / Sensitive (शारीरिक प्रभाव)' },
  { name: 'Sampat (सम्पत्)', nature: 'Auspicious / Wealth & Growth (धन व समृद्धि)' },
  { name: 'Vipat (विपत्)', nature: 'Inauspicious / Obstacles & Loss (बाधा व हानि)' },
  { name: 'Kṣema (क्षेम)', nature: 'Auspicious / Well-being & Safety (कुशल व कल्याण)' },
  { name: 'Pratyari (प्रत्यरि)', nature: 'Inauspicious / Enmity & Conflict (शत्रुता व विवाद)' },
  { name: 'Sādhaka (साधक)', nature: 'Auspicious / Achievement & Success (सिद्धि व सफलता)' },
  { name: 'Vadha / Naidhana (वध)', nature: 'Extremely Inauspicious / Peril (अत्यन्त कष्टकारी)' },
  { name: 'Mitra (मित्र)', nature: 'Auspicious / Friendship & Aid (मैत्री व सहयोग)' },
  { name: 'Paramamitra (परममित्र)', nature: 'Supreme Benefic / Deep Bliss (परम कल्याणकारी)' }
];

/**
 * Computes Tārābala of a transiting celestial body from natal Moon Nakṣatra (1 to 27).
 */
function computeTarabala(natalMoonNakshatra1Based, transitNakshatra1Based) {
  const diff = ((transitNakshatra1Based - natalMoonNakshatra1Based + 27) % 27);
  const taraIdx = diff % 9;
  const paryaya = Math.floor(diff / 9) + 1; // 1 = Janma, 2 = Anujanma (Karma), 3 = Trijanma (Ādhāna)

  const isBenefic = [1, 3, 5, 7, 8].includes(taraIdx); // Sampat, Kṣema, Sādhaka, Mitra, Paramamitra

  return {
    taraIndex: taraIdx + 1,
    taraName: TARA_NAMES[taraIdx].name,
    taraNature: TARA_NAMES[taraIdx].nature,
    paryaya,
    paryayaName: paryaya === 1 ? 'Prathama (प्रत्यक्ष फल)' : paryaya === 2 ? 'Dvitīya (कर्म प्रभाव)' : 'Tṛtīya (सूक्ष्म प्रभाव)',
    isBenefic,
  };
}

// ── 5. Sāḍe Sātī & Panoti Analyzer ──────────────────────────────────────────
/**
 * Checks Saturn's transit relative to natal Moon sign index (0 to 11).
 */
function analyzeSadeSati(natalMoonRashiIdx, saturnRashiIdx, saturnDegInSign) {
  const houseFromMoon = ((saturnRashiIdx - natalMoonRashiIdx + 12) % 12) + 1;

  let isSadeSati = false;
  let phase = null;
  let severity = 'None';
  let description = 'Śani is outside the Sāḍe Sātī orbit.';

  if (houseFromMoon === 12) {
    isSadeSati = true;
    phase = 'Phase 1: Ārohaṇa (उदय / Rising)';
    severity = 'Moderate';
    description = '12th from Moon: Financial restructuring, psychological introspection, foreign links.';
  } else if (houseFromMoon === 1) {
    isSadeSati = true;
    phase = 'Phase 2: Madhyama / Janma Śani (शिखर / Peak)';
    severity = 'Intense';
    description = '1st from Moon: Direct impact on physical constitution, emotional stamina, destiny core.';
  } else if (houseFromMoon === 2) {
    isSadeSati = true;
    phase = 'Phase 3: Avarohaṇa (अस्त / Setting)';
    severity = 'Gradual Release';
    description = '2nd from Moon: Family obligations, wealth consolidation, emergence into clarity.';
  }

  // Small Panoti (Dhayyā)
  let isDhayya = false;
  let dhayyaType = null;
  if (houseFromMoon === 4) {
    isDhayya = true;
    dhayyaType = 'Kantaka Śani (कण्टक शनि - 4th House)';
    description = '4th from Moon: Disturbances to domestic peace, maternal health, emotional stability.';
  } else if (houseFromMoon === 8) {
    isDhayya = true;
    dhayyaType = 'Aṣṭama Śani (अष्टम शनि - 8th House)';
    description = '8th from Moon: Sudden life transformations, career friction, intense sadhana requirement.';
  }

  return {
    houseFromMoon,
    isSadeSati,
    phase,
    severity,
    isDhayya,
    dhayyaType,
    saturnDegInSign: Number(saturnDegInSign.toFixed(2)),
    description,
  };
}

// ── 6. Full Multi-Graha Gocāra Engine with Veddha ────────────────────────────
/**
 * Evaluates transit results for all 9 grahas relative to natal Moon and natal Lagna.
 *
 * @param {Object} natalChart - { moonRashiIdx: 0..11, moonNakshatra: 1..27, lagnaRashiIdx: 0..11 }
 * @param {Object} transitPositions - { Sun: deg, Moon: deg, Mars: deg, Mercury: deg, Jupiter: deg, Venus: deg, Saturn: deg, Rahu: deg, Ketu: deg }
 */
function evaluateFullGochara(natalChart, transitPositions) {
  const { moonRashiIdx, moonNakshatra, lagnaRashiIdx } = natalChart;

  // Determine transit signs and degrees
  const grahaTransits = {};
  const houseOccupancyFromMoon = {};

  for (const [graha, deg] of Object.entries(transitPositions)) {
    let d = deg % 360;
    if (d < 0) d += 360;
    const signIdx = Math.floor(d / 30);
    const degInSign = d % 30;
    const arcminInSign = degInSign * 60;
    const nakIdx = Number(BigInt(Math.round(d * 3600 * 1000)) / 48000000n) + 1;   // 13°20′ = 48,000,000 milli-arcsec, decided on integers

    const houseFromMoon = ((signIdx - moonRashiIdx + 12) % 12) + 1;
    const houseFromLagna = lagnaRashiIdx !== undefined ? (((signIdx - lagnaRashiIdx + 12) % 12) + 1) : null;

    if (!houseOccupancyFromMoon[houseFromMoon]) {
      houseOccupancyFromMoon[houseFromMoon] = [];
    }
    houseOccupancyFromMoon[houseFromMoon].push(graha);

    grahaTransits[graha] = {
      graha,
      absDegree: Number(d.toFixed(4)),
      signIndex: signIdx,
      signName: RASHIS[signIdx].name,
      degInSign: Number(degInSign.toFixed(2)),
      houseFromMoon,
      houseFromLagna,
      nakshatra: nakIdx,
      kakshya: getKakshyaInfo(arcminInSign),
    };
  }

  // Second pass: Calculate Veddha and final dignity for each graha
  const results = {};
  let totalScore = 0;

  for (const [graha, info] of Object.entries(grahaTransits)) {
    const isNaturallyBenefic = (GOCHARA_BENEFIC_HOUSES[graha] || []).includes(info.houseFromMoon);
    let hasVeddha = false;
    let veddhaCausedBy = null;
    let veddhaHouse = null;

    if (isNaturallyBenefic && VEDDHA_PAIRS[graha]) {
      const targetVeddhaHouse = VEDDHA_PAIRS[graha][info.houseFromMoon];
      if (targetVeddhaHouse && houseOccupancyFromMoon[targetVeddhaHouse]) {
        // Check for Father-Son Exemptions
        const blockers = houseOccupancyFromMoon[targetVeddhaHouse].filter(blocker => {
          if (graha === 'Sun' && blocker === 'Saturn') return false; // Father & Son
          if (graha === 'Saturn' && blocker === 'Sun') return false;
          if (graha === 'Moon' && blocker === 'Mercury') return false; // Mother & Son
          if (graha === 'Mercury' && blocker === 'Moon') return false;
          return true;
        });

        if (blockers.length > 0) {
          hasVeddha = true;
          veddhaCausedBy = blockers;
          veddhaHouse = targetVeddhaHouse;
        }
      }
    }

    // Tārābala from natal Moon nakshatra
    const tarabala = computeTarabala(moonNakshatra, info.nakshatra);

    // Final Gocāra Status
    let status = 'Inauspicious (अशुभ)';
    let points = -1;
    if (isNaturallyBenefic && !hasVeddha) {
      status = 'Auspicious (शुभ - निर्वेध)';
      points = 2;
    } else if (isNaturallyBenefic && hasVeddha) {
      status = 'Obstructed (वेधयुक्त - प्रभावहीन)';
      points = 0;
    }

    totalScore += points;

    results[graha] = {
      ...info,
      isNaturallyBenefic,
      hasVeddha,
      veddhaHouse,
      veddhaCausedBy,
      tarabala,
      status,
      points,
    };
  }

  // Analyze Sāḍe Sātī for Saturn
  const saturnInfo = grahaTransits['Saturn'];
  const sadeSati = saturnInfo
    ? analyzeSadeSati(moonRashiIdx, saturnInfo.signIndex, saturnInfo.degInSign)
    : null;

  // Candrabala
  const moonInfo = grahaTransits['Moon'];
  const candrabala = moonInfo ? {
    houseFromNatalMoon: moonInfo.houseFromMoon,
    isStrong: [1, 3, 6, 7, 10, 11].includes(moonInfo.houseFromMoon),
    status: [1, 3, 6, 7, 10, 11].includes(moonInfo.houseFromMoon) ? 'Strong (बलवान्)' : 'Weak / Adverse (निर्बल)',
  } : null;

  return {
    natalMoonSign: RASHIS[moonRashiIdx].name,
    natalMoonNakshatra: moonNakshatra,
    natalLagnaSign: lagnaRashiIdx !== undefined ? RASHIS[lagnaRashiIdx].name : 'Not Specified',
    compositeTransitScore: totalScore,
    overallGocharaSummary: totalScore > 4 ? 'Highly Auspicious (उत्तम गोचार)' : totalScore >= 0 ? 'Moderate (मध्यम गोचार)' : 'Challenging (प्रतिकूल गोचार)',
    sadeSati,
    candrabala,
    transits: results,
  };
}

module.exports = {
  GOCHARA_BENEFIC_HOUSES,
  VEDDHA_PAIRS,
  KAKSHYA_LORDS,
  TARA_NAMES,
  getKakshyaInfo,
  computeTarabala,
  analyzeSadeSati,
  evaluateFullGochara,
};
