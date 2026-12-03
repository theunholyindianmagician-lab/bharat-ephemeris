'use strict';
/**
 * ganita/sambandha108.js — The 108 x 108 framework on N = 30^8 turn spandas.
 * 30^8 / 108^2 = 56,250,000 spandas exact per fine cell (108^3 does not divide 30^8).
 *
 * Pramana: गणित (exact cell/navamsha modular relations) + दर्शन (interpretive framing).
 * Canonical N_SPANDAS and SPANDAS_PER_PADA imported strictly from ../yantra/spanda-lattice.js.
 */

const Lattice = require('../yantra/spanda-lattice.js');

const { N_SPANDAS, SPANDAS_PER_PADA, Rational } = Lattice;
const PRAMANA = 'गणित (108 x 108 spanda partition & modular navamsha-bhava distances) + दर्शन';

const CELL = N_SPANDAS / (108n * 108n);
if (CELL * 108n * 108n !== N_SPANDAS) {
  throw new Error('sambandha108: N_SPANDAS must divide cleanly by 108^2');
}

function spandaModTurn(x) {
  if (x instanceof Rational) {
    return x.mod(N_SPANDAS).floor();
  }
  const bx = BigInt(x);
  return ((bx % N_SPANDAS) + N_SPANDAS) % N_SPANDAS;
}

function cell(x) {
  const idx = Number(spandaModTurn(x) / CELL);
  return { cell: idx, navamsha: Math.floor(idx / 108), sub: idx % 108 };
}

function navamshaIndex(x) {
  return Number(spandaModTurn(x) / SPANDAS_PER_PADA); // 0..107
}

function relation(k1, k2) {
  const a = ((k1 % 108) + 108) % 108;
  const b = ((k2 % 108) + 108) % 108;
  const d = (b - a + 108) % 108;
  return {
    delta_navamsha: d,
    rashi_from_1: ((Math.floor(b / 9) - Math.floor(a / 9) + 12) % 12) + 1,
    navamsha_sign_from_1: (((b % 12) - (a % 12) + 12) % 12) + 1,
    nakshatra_from_1: ((Math.floor(b / 4) - Math.floor(a / 4) + 27) % 27) + 1,
    pada_2: (b % 4) + 1,
    vargottama_1: Math.floor(a / 9) === a % 12 ? 1 : 0,
    vargottama_2: Math.floor(b / 9) === b % 12 ? 1 : 0,
  };
}

function table(bodies) {
  const keys = Object.keys(bodies).sort();
  const ks = {};
  for (const b of keys) ks[b] = navamshaIndex(bodies[b]);
  const out = {};
  for (let i = 0; i < keys.length; i++) {
    for (let j = i + 1; j < keys.length; j++) {
      const a = keys[i];
      const b = keys[j];
      out[`${a}:${b}`] = relation(ks[a], ks[b]);
    }
  }
  return out;
}

module.exports = Object.freeze({
  PRAMANA,
  N: N_SPANDAS,
  PADA: SPANDAS_PER_PADA,
  CELL,
  cell,
  navamshaIndex,
  relation,
  table,
});
