'use strict';
/**
 * प्रमाण: पद्धति (Koṭa Cakra · 28-Nakṣatra Fortress Matrix with Abhijit) · गणित
 * chakra-kota.js — 28-Nakṣatra Koṭa Cakra:
 *   - Exact Abhijit (idx 21, 276°40' – 280°53'20") 28-nakṣatra coordinate mapper `nak28Of`
 *   - Concentric 4-ring allocation (`Stambha`, `Madhya`, `Prakara`, `Bahya`) anchored at Janma Nakṣatra
 *   - Koṭa Swāmī & Koṭa Pāla identification + directional transit analysis
 */

const {
  PRAMANA,
  withD11,
  RASHI_NAMES,
  RASHI_LORDS,
  NAKSHATRA_NAMES,
  NAKSHATRA_SPAN_DEG,
  norm360,
  signOf,
  nakIndexOf,
} = require('./ethics');

// Abhijit spans 276°40' to 280°53'20" (4th pada of Uttara Ashadha + 1st 15th of Shravana)
const ABHIJIT_START_DEG = 276 + 40 / 60;
const ABHIJIT_END_DEG = 280 + 53 / 60 + 20 / 3600;

// 28-Nakshatra wheel (0..27): Abhijit placed at index 21 between Uttara Ashadha (20) and Shravana (22)
const NAK28 = Object.freeze([
  ...NAKSHATRA_NAMES.slice(0, 21),
  'Abhijit',
  ...NAKSHATRA_NAMES.slice(21),
]);

// Kota ring offsets from Janma Nakshatra (0..27) per classical alternating fortress path:
// Outer entry/exit Bahya [0,6,7,13,14,20,21,27], Prakara [1,5,8,12,15,19,22,26],
// Madhya [2,4,9,11,16,18,23,25], inner Stambha pillar [3,10,17,24].
const KOTA_RING_OFFSETS = Object.freeze({
  stambha: [3, 10, 17, 24],
  madhya: [2, 4, 9, 11, 16, 18, 23, 25],
  prakara: [1, 5, 8, 12, 15, 19, 22, 26],
  bahya: [0, 6, 7, 13, 14, 20, 21, 27],
});

/**
 * Convert sidereal longitude [0, 360) to 28-nakṣatra index (0..27, Abhijit = 21).
 */
function nak28Of(lonDeg) {
  const l = norm360(lonDeg);
  if (l >= ABHIJIT_START_DEG && l < ABHIJIT_END_DEG) return 21;
  const idx27 = nakIndexOf(l);
  return idx27 <= 20 ? idx27 : idx27 + 1;
}

/**
 * Build full Koṭa Cakra concentric fortress table for a given 28-nakṣatra Janma index.
 */
function buildKotaCakra(janmaNak28) {
  const j = ((Math.trunc(janmaNak28) % 28) + 28) % 28;
  const ringForOffset = (off) => {
    for (const [ring, list] of Object.entries(KOTA_RING_OFFSETS)) {
      if (list.includes(off)) return ring;
    }
    return 'bahya';
  };

  const rings = { stambha: [], madhya: [], prakara: [], bahya: [] };
  const byNak28 = new Array(28);
  for (let off = 0; off < 28; off++) {
    const nakIdx28 = (j + off) % 28;
    const ring = ringForOffset(off);
    // Entry offsets go inward (0->3, 7->10, 14->17, 21->24); exit offsets return outward
    const motion =
      ring === 'stambha'
        ? 'center'
        : [0, 1, 2, 7, 8, 9, 14, 15, 16, 21, 22, 23].includes(off)
          ? 'entering'
          : 'exiting';
    const entry = {
      nakIdx28,
      nakName: NAK28[nakIdx28],
      offsetFromJanma: off,
      ring,
      motion,
    };
    rings[ring].push(entry);
    byNak28[nakIdx28] = entry;
  }

  return withD11(
    {
      janmaNak28: j,
      janmaNakName: NAK28[j],
      rings,
      byNak28,
    },
    PRAMANA.PADDHATI_CHAKRA
  );
}

function kotaRingOf(nakIdx28, janmaNak28) {
  const cakra = buildKotaCakra(janmaNak28);
  const idx = ((Math.trunc(nakIdx28) % 28) + 28) % 28;
  return cakra.byNak28[idx];
}

/**
 * Transit overlay onto a native's Koṭa Cakra.
 */
function kotaTransitAnalysis({
  natalMoonLon,
  transitLons,
  transitSpeeds = {},
}) {
  const janma28 = nak28Of(natalMoonLon);
  const moonSign = signOf(natalMoonLon);
  const kotaSwami = RASHI_LORDS[moonSign];
  const cakra = buildKotaCakra(janma28);

  const placements = {};
  const ringCounts = { stambha: 0, madhya: 0, prakara: 0, bahya: 0 };
  for (const [g, lon] of Object.entries(transitLons || {})) {
    const n28 = nak28Of(lon);
    const info = cakra.byNak28[n28];
    ringCounts[info.ring]++;
    placements[g] = {
      graha: g,
      longitudeDeg: norm360(lon),
      speed: transitSpeeds[g] ?? null,
      ...info,
    };
  }

  return withD11(
    {
      janmaNak28: janma28,
      janmaNakName: NAK28[janma28],
      moonRashi: RASHI_NAMES[moonSign],
      kotaSwami,
      ringCounts,
      placements,
      stambhaOccupants: Object.values(placements).filter((p) => p.ring === 'stambha'),
    },
    PRAMANA.PADDHATI_CHAKRA
  );
}

module.exports = {
  ABHIJIT_START_DEG,
  ABHIJIT_END_DEG,
  NAK28,
  KOTA_RING_OFFSETS,
  nak28Of,
  buildKotaCakra,
  kotaRingOf,
  kotaTransitAnalysis,
};
