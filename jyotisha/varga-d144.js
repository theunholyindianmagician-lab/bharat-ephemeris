'use strict';
/**
 * प्रमाण: पाठ (Dvādaśāṃśa-Dvādaśāṃśa BPHS Tradition) · गणित (N = 30^8 Spanda Lattice)
 * varga-d144.js — D144 (Dvādaśāṃśa-Dvādaśāṃśa: 0°12'30" per slice) & D150 Linkage:
 *   - Supports BOTH classical Cyclic-from-Self `(rashi + part) mod 12` AND
 *     compositional `computeD144` via `yantra/parashara-hora-vargas.js`
 *   - Exact Spanda margin to nearest 12'30" cusp
 *   - Unified chart D144 + D150 evaluator linking `bala-extended.js`
 */

const {
  computeD144,
  RASHIS,
} = require('../yantra/parashara-hora-vargas');
const {
  SPANDAS_PER_RASHI,
  SPANDAS_PER_ARCSEC,
} = require('../yantra/spanda-lattice');
const { computeChandraKalaNadi } = require('./bala-extended');
const {
  PRAMANA,
  withD11,
  RASHI_NAMES,
  RASHI_LORDS,
  norm360,
  signOf,
  degInSignOf,
  degToArcminQ,
} = require('./ethics');

const D144_SPAN_DEG = 30 / 144; // 0.208333...° = 12'30" = 750"

function computeVargaD144(lonDeg) {
  const lon = norm360(lonDeg);
  const s = signOf(lon);
  const d = degInSignOf(lon);
  const part0 = Math.min(143, Math.floor(d / D144_SPAN_DEG));

  // Method A: Classical Cyclic-from-Self
  const cyclicSignIdx = (s + part0) % 12;

  // Method B: Engine compositional D12 x D12 from yantra/parashara-hora-vargas.js
  const comp = computeD144(degToArcminQ(lon));

  // Exact Spanda boundary margin within 750" cell
  const stepSpandas = SPANDAS_PER_RASHI / 144n;
  const microArcsec = BigInt(Math.round(d * 3600 * 1000));
  const inSignSpandas = (microArcsec * SPANDAS_PER_ARCSEC) / 1000n;
  const remSpandas = inSignSpandas % stepSpandas;
  const marginSpandas = remSpandas < stepSpandas - remSpandas ? remSpandas : stepSpandas - remSpandas;
  const marginArcsec = Number(marginSpandas) / Number(SPANDAS_PER_ARCSEC);

  return withD11(
    {
      division: 'D144',
      name: 'Dvādaśāṃśa-Dvādaśāṃśa',
      spanArcmin: 12.5,
      part1Based: part0 + 1,
      d1SignIdx: s,
      d1SignName: RASHI_NAMES[s],
      cyclicFromSelf: {
        rashiIndex: cyclicSignIdx,
        rashiName: RASHI_NAMES[cyclicSignIdx],
        lord: RASHI_LORDS[cyclicSignIdx],
      },
      compositionalD12xD12: {
        rashiIndex: comp.rashiIndex,
        rashiName: comp.rashi?.name || RASHIS[comp.rashiIndex]?.name || RASHI_NAMES[comp.rashiIndex],
        lord: comp.lord || RASHI_LORDS[comp.rashiIndex],
        yantraResult: comp,
      },
      marginSpandas: marginSpandas.toString(),
      marginArcsec: Number(marginArcsec.toFixed(3)),
    },
    PRAMANA.PATHA_BPHS
  );
}

function evaluateChartD144AndD150({ lagnaLon, grahaLons }) {
  const lagna = {
    d144: computeVargaD144(lagnaLon),
    d150: computeChandraKalaNadi(lagnaLon),
  };
  const grahas = {};
  for (const [g, lon] of Object.entries(grahaLons || {})) {
    grahas[g] = {
      d144: computeVargaD144(lon),
      d150: computeChandraKalaNadi(lon),
    };
  }
  return withD11({ lagna, grahas }, PRAMANA.PATHA_BPHS);
}

module.exports = {
  D144_SPAN_DEG,
  computeVargaD144,
  evaluateChartD144AndD150,
};
