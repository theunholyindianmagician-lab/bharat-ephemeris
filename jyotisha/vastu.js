'use strict';
/**
 * प्रमाण: पद्धति (Bṛhat Saṃhitā Ch. 53 · Samarāṅgaṇa Sūtradhāra · Mayamata) · गणित
 * vastu.js — Classical Vāstu Puruṣa Maṇḍala & Site Geometry:
 *   - Aṣṭa-Dik (8 cardinal/intercardinal directions) & Navagraha-Dik mapping
 *   - 3 Maṇḍala Grids: Paramāśāyika (9×9 = 81 padas), Maṇḍūka (8×8 = 64 padas), Sthaṇḍila (7×7 = 49 padas)
 *   - Brahma-Sthāna core geometry & structural site evaluation (D11 compliant)
 */

const {
  PRAMANA,
  withD11,
  norm360,
} = require('./ethics');

const ASHTA_DIK = Object.freeze([
  { code: 'N',  name: 'Uttara (North)',        bearingDeg: 0,   deity: 'Kubera',  element: 'Jala / Flow' },
  { code: 'NE', name: 'Ishanya (North-East)',  bearingDeg: 45,  deity: 'Ishana',  element: 'Jala / Light' },
  { code: 'E',  name: 'Purva (East)',          bearingDeg: 90,  deity: 'Indra',   element: 'Surya / Air' },
  { code: 'SE', name: 'Agneya (South-East)',   bearingDeg: 135, deity: 'Agni',    element: 'Tejas / Fire' },
  { code: 'S',  name: 'Dakshina (South)',      bearingDeg: 180, deity: 'Yama',    element: 'Prithvi / Weight' },
  { code: 'SW', name: 'Nairritya (South-West)',bearingDeg: 225, deity: 'Nirrti',  element: 'Prithvi / Anchor' },
  { code: 'W',  name: 'Paschima (West)',       bearingDeg: 270, deity: 'Varuna',  element: 'Vayu / Balance' },
  { code: 'NW', name: 'Vayavya (North-West)',  bearingDeg: 315, deity: 'Vayu',    element: 'Vayu / Motion' },
]);

const NAVAGRAHA_DIK = Object.freeze({
  E:      { graha: 'Sun',     element: 'Agni-Surya', role: 'Morning light & prana entry' },
  SE:     { graha: 'Venus',   element: 'Agni',       role: 'Thermal & hearth quadrant' },
  S:      { graha: 'Mars',    element: 'Tejas-Mass', role: 'Structural load & foundation' },
  SW:     { graha: 'Rahu',    element: 'Prithvi',    role: 'Heaviest anchor & master stability' },
  W:      { graha: 'Saturn',  element: 'Vayu',       role: 'Storage & discipline' },
  NW:     { graha: 'Moon',    element: 'Jala-Vayu',  role: 'Circulation & guest flux' },
  N:      { graha: 'Mercury', element: 'Jala-Artha', role: 'Treasury & unobstructed openness' },
  NE:     { graha: 'Jupiter', element: 'Jala-Akasha',role: 'Sanctum, water & light receptivity' },
  CENTER: { graha: 'Ketu',    element: 'Akasha',     role: 'Brahma-Sthana open sky/ventilation' },
});

const MANDALA_VARIANTS = Object.freeze({
  paramashayika: { id: 'paramashayika', size: 9, padas: 81, description: '9x9 Residential Mandala (Brahma-Sthana 3x3 central core)' },
  manduka:       { id: 'manduka',       size: 8, padas: 64, description: '8x8 Temple/Sanctum Mandala (Brahma-Sthana 2x2 central core)' },
  sthandila:     { id: 'sthandila',     size: 7, padas: 49, description: '7x7 Altar/Pavilion Mandala (Brahma-Sthana 1x1 or 3x3 core)' },
});

function directionFromBearing(deg) {
  const b = norm360(deg);
  const idx = Math.floor(((b + 22.5) % 360) / 45);
  return ASHTA_DIK[idx];
}

function brahmaSthanaCells(variant = 'paramashayika') {
  const spec = MANDALA_VARIANTS[variant] || MANDALA_VARIANTS.paramashayika;
  const n = spec.size;
  const cells = [];
  if (n % 2 === 1) {
    const mid = Math.floor(n / 2);
    const r = n === 7 ? 0 : 1; // 9x9 has 3x3 center, 7x7 has 1x1 center
    for (let row = mid - r; row <= mid + r; row++) {
      for (let col = mid - r; col <= mid + r; col++) {
        cells.push([row, col]);
      }
    }
  } else {
    const mid = n / 2;
    for (let row = mid - 1; row <= mid; row++) {
      for (let col = mid - 1; col <= mid; col++) {
        cells.push([row, col]);
      }
    }
  }
  return cells;
}

function buildMandala(variant = 'paramashayika') {
  const spec = MANDALA_VARIANTS[variant] || MANDALA_VARIANTS.paramashayika;
  const n = spec.size;
  const brahmaSet = new Set(brahmaSthanaCells(spec.id).map(([r, c]) => `${r},${c}`));
  const matrix = [];

  for (let r = 0; r < n; r++) {
    const rowArr = [];
    for (let c = 0; c < n; c++) {
      const isBrahma = brahmaSet.has(`${r},${c}`);
      const isOuterBoundary = r === 0 || r === n - 1 || c === 0 || c === n - 1;
      const zone = isBrahma ? 'Brahma-Sthana' : isOuterBoundary ? 'Paisacha (Outer)' : 'Daiva/Manusha';
      // Coordinate bearing relative to center (r=0 North, c=n-1 East)
      const dy = (n - 1) / 2 - r;
      const dx = c - (n - 1) / 2;
      const deg = isBrahma && dx === 0 && dy === 0 ? null : norm360((Math.atan2(dx, dy) * 180) / Math.PI);
      rowArr.push({
        row: r,
        col: c,
        zone,
        isBrahma,
        sector: deg === null ? 'CENTER' : directionFromBearing(deg).code,
      });
    }
    matrix.push(rowArr);
  }

  return withD11(
    {
      ...spec,
      brahmaCells: brahmaSthanaCells(spec.id),
      matrix,
    },
    PRAMANA.PADDHATI_MUHURTA
  );
}

/**
 * Evaluate architectural plot compliance against classical Directional & Maṇḍala rules.
 */
function evaluatePlot({
  facingDeg = 90,
  widthM = 10,
  lengthM = 15,
  variant = 'paramashayika',
  kitchenSector = 'SE',
  waterSector = 'NE',
  masterSector = 'SW',
  entranceSector = 'E',
  brahmaOpenAndClear = true,
} = {}) {
  const facing = directionFromBearing(facingDeg);
  const ratio = Math.max(widthM, lengthM) / Math.max(0.1, Math.min(widthM, lengthM));
  const aspectOk = ratio <= 2.0;

  const rules = [
    {
      rule: 'Plot Aspect Ratio (<= 1:2)',
      pass: aspectOk,
      detail: `Measured ratio 1:${ratio.toFixed(2)}`,
    },
    {
      rule: 'Brahma-Sthana Openness',
      pass: Boolean(brahmaOpenAndClear),
      detail: brahmaOpenAndClear ? 'Central Brahma-Sthana clear of heavy pillars/wet-loads' : 'Structural congestion inside Brahma-Sthana',
    },
    {
      rule: 'Water / Ishanya Placement (NE/N/E)',
      pass: ['NE', 'N', 'E'].includes(String(waterSector).toUpperCase()),
      detail: `Water feature in ${waterSector}`,
    },
    {
      rule: 'Hearth / Agneya Placement (SE/NW)',
      pass: ['SE', 'NW'].includes(String(kitchenSector).toUpperCase()),
      detail: `Kitchen / heat zone in ${kitchenSector}`,
    },
    {
      rule: 'Heavy Load / Anchor Placement (SW/S/W)',
      pass: ['SW', 'S', 'W'].includes(String(masterSector).toUpperCase()),
      detail: `Primary load zone in ${masterSector}`,
    },
    {
      rule: 'Main Entry Alignment (N/NE/E/SE/W/NW auspicious padas)',
      pass: ['N', 'NE', 'E', 'NW'].includes(String(entranceSector).toUpperCase()),
      detail: `Entrance placed in ${entranceSector}`,
    },
  ];

  const passedCount = rules.filter((r) => r.pass).length;
  return withD11(
    {
      facing,
      mandalaVariant: variant,
      dimensionsM: { widthM, lengthM, ratio: Number(ratio.toFixed(3)) },
      score: { passed: passedCount, total: rules.length, ratio: Number((passedCount / rules.length).toFixed(3)) },
      navagrahaDikMap: NAVAGRAHA_DIK,
      rules,
    },
    PRAMANA.PADDHATI_MUHURTA
  );
}

module.exports = {
  ASHTA_DIK,
  NAVAGRAHA_DIK,
  MANDALA_VARIANTS,
  directionFromBearing,
  brahmaSthanaCells,
  buildMandala,
  evaluatePlot,
};
