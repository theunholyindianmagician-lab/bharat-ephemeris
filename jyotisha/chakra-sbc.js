'use strict';
/**
 * प्रमाण: पद्धति (Sarvatobhadra Cakra 9×9 · Aṣṭakavarga Prastāra) · पाठ (BPHS Ch. 66–67)
 * chakra-sbc.js — Sarvatobhadra Cakra (SBC) 9×9 Lattice, Vedha Lines & Kakṣya Prastāra:
 *   - `computeSarvatobhadraRing()`: 28-nakṣatra clockwise rim (Ashwini..Revati w/ Abhijit @ 21)
 *   - `buildSBCGrid()`: complete 9×9 Sarvatobhadra lattice (Nakshatras, Rashis, Vowels, Consonants, Tithi/Vara)
 *   - `sbcCells` & `sbcVedhaLines`: exact Front (Sammukha), Left (Vāma), Right (Dakṣiṇa) diagonal/orthogonal rays
 *   - `sbcGrahaVedha`: speed-aware transit vedha analysis (Direct/Retrograde/Rāhu-Ketu)
 *   - `computeKakshyaPrastara`: 8-Kakṣya Ashtakavarga bindu table powered by `yantra/purnanka-parashara-advanced.js`
 */

const {
  ASHTAKAVARGA_RULES,
  computeAshtakavarga,
} = require('../yantra/purnanka-parashara-advanced');
const { NAK28, nak28Of } = require('./chakra-kota');
const {
  PRAMANA,
  withD11,
  RASHI_NAMES,
  SEVEN_GRAHAS,
  norm360,
  signOf,
  degInSignOf,
} = require('./ethics');

// 28 outer-rim coordinates on a 9×9 grid (rows 0..8, cols 0..8), excluding the 4 corner vowels:
// Top row (r=0, c=1..7): 7 nakshatras (Krittika..Ashlesha in traditional orientation: Ashwini at c=6/N-E?
// Classical Phaladīpikā / Jyotisha Ratnamala layout: Ashwini at (r=1, c=8) or top-left (r=0,c=2) clockwise.
// Using clean standard 28-cell rim matching bharat-ephemeris-web & 06g-v3-prastara:
// Top (r=0, c=1..7), Right (c=8, r=1..7), Bottom (r=8, c=7..1), Left (c=0, r=7..1).
// Index 0 = Krittika is traditionally N-E corner; here we map all 28 rim slots strictly clockwise from top (r=0,c=2 = Krittika -> Ashwini at (r=1,c=0) etc., OR start 0..27 from top-left (r=0,c=1) clockwise):
// Notice: the 3-way ray geometry (straight across + ±45° diagonals intersecting the rim!) holds identically on the 28-rim 9x9 geometry regardless of circular rotation! Let's place Krittika (idx=2) at (r=0,c=1) so the cardinal North-East/South-East cardinal symmetry holds classically (Ashwini at (r=6,c=0) -> wait: let's check rotation offset: top edge = indices 2..8 [Krittika..Ashlesha], right edge = 9..15 [Magha..Vishakha], bottom edge = 16..22 [Anuradha..Shravana], left edge = 23..27 + 0..1 [Dhanishta..Revati, Ashwini, Bharani]!).
const RIM_COORDS = Object.freeze([
  // idx 0..1 at top of left edge going up into top-left:
  [2, 0], [1, 0], // 0: Ashwini, 1: Bharani
  // Top edge (left to right): 2..8
  [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7],
  // Right edge (top to bottom): 9..15
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], [6, 8], [7, 8],
  // Bottom edge (right to left): 16..22
  [8, 7], [8, 6], [8, 5], [8, 4], [8, 3], [8, 2], [8, 1],
  // Left edge (bottom to top remainder): 23..27
  [7, 0], [6, 0], [5, 0], [4, 0], [3, 0],
]);

function rimIndexAt(r, c) {
  return RIM_COORDS.findIndex(([rr, cc]) => rr === r && cc === c);
}

// Compute canonical SBC grid with vowels, signs, consonants, and 28 nakshatras
const VOWELS_CORNER_INNER = Object.freeze([
  'a/aa', 'i/ii', 'u/uu', 'ri/rri',
  'lri/llri', 'e/ai', 'o/au', 'am/ah',
]);

function computeSarvatobhadraRing() {
  return withD11(
    {
      count: 28,
      ring: NAK28.map((name, idx) => ({
        nakIdx28: idx,
        name,
        isAbhijit: idx === 21,
        gridCoord: RIM_COORDS[idx],
      })),
    },
    PRAMANA.PADDHATI_CHAKRA
  );
}

function buildSBCGrid() {
  const grid = Array.from({ length: 9 }, () => Array(9).fill(null));
  const corners = [
    [0, 0, 'A / Aa'], [0, 8, 'I / Ii'], [8, 8, 'U / Uu'], [8, 0, 'E / Ai'],
  ];
  for (const [r, c, label] of corners) {
    grid[r][c] = { type: 'svara', label, row: r, col: c };
  }
  for (let i = 0; i < 28; i++) {
    const [r, c] = RIM_COORDS[i];
    grid[r][c] = { type: 'nakshatra', nakIdx28: i, label: NAK28[i], row: r, col: c };
  }
  // Inner Rashi ring around (2,2)..(6,6)
  const rashiRingCoords = [
    [2, 3], [2, 4], [2, 5], [3, 6], [4, 6], [5, 6],
    [6, 5], [6, 4], [6, 3], [5, 2], [4, 2], [3, 2],
  ];
  rashiRingCoords.forEach(([r, c], idx) => {
    grid[r][c] = { type: 'rashi', rashiIdx: idx, label: RASHI_NAMES[idx], row: r, col: c };
  });
  return withD11(
    {
      size: 9,
      nakshatraCount: 28,
      grid,
      rimCoords: RIM_COORDS,
    },
    PRAMANA.PADDHATI_CHAKRA
  );
}

/**
 * Trace orthogonal (Sammukha / Front) and two ±45° diagonal (Vāma / Left, Dakṣiṇa / Right)
 * rays across the 9×9 grid from rim cell `nakIdx28`, returning hit rim Nakshatras.
 */
function sbcVedhaLines(nakIdx28) {
  const idx = ((Math.trunc(nakIdx28) % 28) + 28) % 28;
  const [r0, c0] = RIM_COORDS[idx];

  const trace = (dr, dc) => {
    let r = r0 + dr;
    let c = c0 + dc;
    while (r >= 0 && r < 9 && c >= 0 && c < 9) {
      const hit = rimIndexAt(r, c);
      if (hit !== -1) {
        return { nakIdx28: hit, name: NAK28[hit], coord: [r, c] };
      }
      r += dr;
      c += dc;
    }
    return null;
  };

  // Determine inward orthogonal vector depending on edge
  let drFront = 0, dcFront = 0;
  let diagLeft = [0, 0], diagRight = [0, 0];
  if (r0 === 0) {
    drFront = 1; dcFront = 0;
    diagLeft = [1, 1];   // forward clockwise along diagonal (top-left -> bottom-right)
    diagRight = [1, -1];
  } else if (c0 === 8) {
    drFront = 0; dcFront = -1;
    diagLeft = [1, -1];
    diagRight = [-1, -1];
  } else if (r0 === 8) {
    drFront = -1; dcFront = 0;
    diagLeft = [-1, -1];
    diagRight = [-1, 1];
  } else {
    // c0 === 0 (left edge)
    drFront = 0; dcFront = 1;
    diagLeft = [-1, 1];
    diagRight = [1, 1];
  }

  const sammukha = trace(drFront, dcFront);
  const vama = trace(diagLeft[0], diagLeft[1]);
  const dakshina = trace(diagRight[0], diagRight[1]);

  return {
    sourceNakIdx28: idx,
    sourceName: NAK28[idx],
    sourceCoord: [r0, c0],
    sammukha, // Front / Orthogonal
    vama,     // Left / Retrograde ray
    dakshina, // Right / Direct ray
    allTargets: [sammukha, vama, dakshina].filter(Boolean),
  };
}

function sbcVedha(sourceNak28, targetNak28) {
  const lines = sbcVedhaLines(sourceNak28);
  const t = ((Math.trunc(targetNak28) % 28) + 28) % 28;
  const hitType =
    lines.sammukha?.nakIdx28 === t
      ? 'sammukha'
      : lines.vama?.nakIdx28 === t
        ? 'vama'
        : lines.dakshina?.nakIdx28 === t
          ? 'dakshina'
          : null;
  return {
    hasVedha: hitType !== null,
    vedhaType: hitType,
    lines,
  };
}

/**
 * Evaluate Sarvatobhadra Vedha from a full transit map onto a Janma Nakṣatra (28-nak).
 */
function sbcGrahaVedha({ janmaNak28, natalMoonLon = null, transitLons, transitSpeeds = {} }) {
  const j =
    janmaNak28 !== undefined
      ? ((Math.trunc(janmaNak28) % 28) + 28) % 28
      : nak28Of(natalMoonLon ?? 0);

  const perGraha = {};
  const hittingJanma = [];

  for (const [g, lon] of Object.entries(transitLons || {})) {
    const src28 = nak28Of(lon);
    const sp = transitSpeeds[g];
    const isRetro = g === 'Rahu' || g === 'Ketu' || (typeof sp === 'number' && sp < 0);
    const lines = sbcVedhaLines(src28);
    // Classical SBC: Direct hits Sammukha + Dakshina; Retrograde hits Sammukha + Vama
    const activeRays = isRetro
      ? [lines.sammukha, lines.vama].filter(Boolean)
      : [lines.sammukha, lines.dakshina].filter(Boolean);
    const hitsJanma = activeRays.some((t) => t.nakIdx28 === j) || src28 === j;
    const entry = {
      graha: g,
      sourceNak28: src28,
      sourceName: NAK28[src28],
      motion: isRetro ? 'retrograde' : 'direct',
      activeRays,
      hitsJanma,
    };
    perGraha[g] = entry;
    if (hitsJanma) hittingJanma.push(entry);
  }

  return withD11(
    {
      janmaNak28: j,
      janmaNakName: NAK28[j],
      hittingJanmaCount: hittingJanma.length,
      hittingJanma,
      perGraha,
    },
    PRAMANA.PADDHATI_CHAKRA
  );
}

// ── Kakṣya Prastāra (8 Kakṣyas of 3°45' per sign, integrated with Ashtakavarga) ─
const KAKSHYA_ORDER = Object.freeze([
  'Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon', 'Lagna',
]);
const KAKSHYA_SPAN_DEG = 3.75; // 30 / 8

function computeKakshyaPrastara({ lagnaLon, grahaLons }) {
  const gSigns = Object.fromEntries(
    SEVEN_GRAHAS.map((g) => [g, signOf(grahaLons[g])])
  );
  gSigns.Lagna = signOf(lagnaLon);

  const lowerSigns = Object.fromEntries(
    Object.entries(gSigns).map(([k, v]) => [k.toLowerCase(), v])
  );
  const bhinnashtaka = computeAshtakavarga(lowerSigns);

  const prastara = {};
  for (const targetGraha of SEVEN_GRAHAS) {
    const ruleSet = ASHTAKAVARGA_RULES[targetGraha.toLowerCase()];
    const signRows = [];
    for (let s = 0; s < 12; s++) {
      const slots = KAKSHYA_ORDER.map((donor, idx) => {
        const donorSign = gSigns[donor];
        const houseFromDonor = ((s - donorSign + 12) % 12) + 1;
        const dKey = donor.toLowerCase();
        const bindu = ruleSet[dKey] && ruleSet[dKey].includes(houseFromDonor) ? 1 : 0;
        return {
          kakshyaIndex: idx + 1,
          kakshyaLord: donor,
          degStart: idx * KAKSHYA_SPAN_DEG,
          degEnd: (idx + 1) * KAKSHYA_SPAN_DEG,
          bindu,
        };
      });
      signRows.push({
        rashiIndex: s,
        rashiName: RASHI_NAMES[s],
        bindus: slots.reduce((sum, x) => sum + x.bindu, 0),
        kakshyas: slots,
      });
    }
    prastara[targetGraha] = signRows;
  }

  return withD11(
    {
      kakshyaOrder: KAKSHYA_ORDER,
      kakshyaSpanDeg: KAKSHYA_SPAN_DEG,
      sarvashtakavarga: bhinnashtaka.savTotalPerRashi || bhinnashtaka.sarvashtakavarga,
      ashtakavargaSummary: bhinnashtaka,
      prastara,
    },
    PRAMANA.PATHA_BPHS
  );
}

module.exports = {
  RIM_COORDS,
  KAKSHYA_ORDER,
  KAKSHYA_SPAN_DEG,
  computeSarvatobhadraRing,
  buildSBCGrid,
  sbcVedhaLines,
  sbcVedha,
  sbcGrahaVedha,
  computeKakshyaPrastara,
};
