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

// The 28 rim cells of the 9×9 grid. East is at the top, south right, west
// bottom, north left; clockwise from Krittika: top 2..8, right 9..15,
// bottom 16..22 (Abhijit 21), left 23..27, 0, 1. Index 0 is Ashwini.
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

// Inner content, each ring clockwise from its top-left corner. The tradition
// names the Narapati-jayacarya; no edition of it is held here. The cells are
// those of the later handbooks, pinned by the Khemraj edition's worked example
// (graha in Krittika). Same grid as bharat-ephemeris-web lib/chakra-sarvatobhadra.ts.
const SVARAS = Object.freeze([
  'a', 'ā', 'i', 'ī', 'u', 'ū', 'ṛ', 'ṝ', 'ḷ', 'ḹ', 'e', 'ai', 'o', 'au', 'aṃ', 'aḥ',
]);
const VYANJANAS = Object.freeze([
  'a', 'va', 'ka', 'ha', 'ḍa', 'ma', 'ṭa', 'pa', 'ra', 'ta',
  'na', 'ya', 'bha', 'ja', 'kha', 'ga', 'sa', 'da', 'ca', 'la',
]);
const TITHI_GROUPS = Object.freeze([
  { label: 'Nandā', tithis: [1, 6, 11], varas: ['Sun', 'Mars'] },
  { label: 'Bhadrā', tithis: [2, 7, 12], varas: ['Moon', 'Mercury'] },
  { label: 'Jayā', tithis: [3, 8, 13], varas: ['Jupiter'] },
  { label: 'Riktā', tithis: [4, 9, 14], varas: ['Venus'] },
  { label: 'Pūrṇā', tithis: [5, 10, 15, 30], varas: ['Saturn'] },
]);

/** Cells of one square ring, clockwise from its top-left corner. */
function ringCoords(ring) {
  const lo = ring, hi = 8 - ring, out = [];
  for (let k = lo; k < hi; k++) out.push([lo, k]);
  for (let k = lo; k < hi; k++) out.push([k, hi]);
  for (let k = hi; k > lo; k--) out.push([hi, k]);
  for (let k = hi; k > lo; k--) out.push([k, lo]);
  return out;
}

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
  const put = ([row, col], cell) => { grid[row][col] = { ...cell, row, col }; };
  RIM_COORDS.forEach((rc, i) => put(rc, { type: 'nakshatra', nakIdx28: i, label: NAK28[i] }));
  for (let ring = 0; ring < 4; ring++) {
    const side = 8 - 2 * ring;
    let i = 0;
    ringCoords(ring).forEach((rc, k) => {
      if (k % side === 0) put(rc, { type: 'svara', label: SVARAS[ring * 4 + k / side] });
      else if (ring === 1) put(rc, { type: 'vyanjana', label: VYANJANAS[i++] });
      else if (ring === 2) {
        const rashiIdx = (++i) % 12; // Vrishabha first
        put(rc, { type: 'rashi', rashiIdx, label: RASHI_NAMES[rashiIdx] });
      } else if (ring === 3) put(rc, { type: 'tithi', ...TITHI_GROUPS[i++] });
    });
  }
  put([4, 4], { type: 'tithi', ...TITHI_GROUPS[4] });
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
    sammukha, // Front / Orthogonal (madhya / mean motion)
    vama,     // Left / Fast (shighra) diagonal ray
    dakshina, // Right / Retrograde (vakra) diagonal ray
    allTargets: [sammukha, vama, dakshina].filter(Boolean),
  };
}

// Sūrya-Siddhānta Mahāyuga mean daily speeds (deg/day = 360 * rev / 1577917828; SS 1.29-37).
// Mercury and Venus share the Sun's mean geocentric motion.
const SBC_MEAN_DAILY_SPEED_DEG = Object.freeze({
  Mars: (360 * 2296832) / 1577917828,
  Mercury: (360 * 4320000) / 1577917828,
  Jupiter: (360 * 364220) / 1577917828,
  Venus: (360 * 4320000) / 1577917828,
  Saturn: (360 * 146568) / 1577917828,
});
const SBC_ALL_THREE_GRAHAS = new Set(['Sun', 'Moon', 'Rahu', 'Ketu']);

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
    const lines = sbcVedhaLines(src28);
    // Narapati-jayacarya Svarodaya rule (same as bharat-ephemeris-web /sarvatobhadra):
    //   "vakrage dakshina drishtir vama-drishtis ca shighrage,
    //    madhyacare tatha madhya jneya bhaumadi-pancake"
    //   - Surya, Candra, Rahu, Ketu: all three rays (sammukha, dakshina, vama)
    //   - Five taragrahas (Mars..Saturn):
    //       retrograde (sp < 0) -> dakshina
    //       fast (sp > SS mean daily speed) -> vama
    //       mean / direct (otherwise) -> sammukha
    let motion;
    let activeRays;
    if (SBC_ALL_THREE_GRAHAS.has(g)) {
      motion = g === 'Rahu' || g === 'Ketu' ? 'retrograde' : 'direct';
      activeRays = [lines.sammukha, lines.dakshina, lines.vama].filter(Boolean);
    } else if (typeof sp === 'number' && sp < 0) {
      motion = 'retrograde';
      activeRays = [lines.dakshina].filter(Boolean);
    } else if (typeof sp === 'number' && typeof SBC_MEAN_DAILY_SPEED_DEG[g] === 'number' && sp > SBC_MEAN_DAILY_SPEED_DEG[g]) {
      motion = 'fast';
      activeRays = [lines.vama].filter(Boolean);
    } else {
      motion = 'mean';
      activeRays = [lines.sammukha].filter(Boolean);
    }
    const hitsJanma = activeRays.some((t) => t.nakIdx28 === j) || src28 === j;
    const entry = {
      graha: g,
      sourceNak28: src28,
      sourceName: NAK28[src28],
      motion,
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
  SBC_MEAN_DAILY_SPEED_DEG,
  KAKSHYA_ORDER,
  KAKSHYA_SPAN_DEG,
  computeSarvatobhadraRing,
  buildSBCGrid,
  sbcVedhaLines,
  sbcVedha,
  sbcGrahaVedha,
  computeKakshyaPrastara,
};
