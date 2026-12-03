'use strict';
/**
 * ganita/index.js — Barrel exports for all Ganita number-theory, combinatorics,
 * reversible codecs, sexagesimal formatters, 108x108 structure, lattice sarani,
 * and 1024-bit Mahasutra hash modules.
 *
 * Pramana: गणित + पाठ (pure algebraic & classical computational tools).
 */

const ganitaCore = require('./ganita-core.js');
const navagrahaCodec = require('./navagraha-codec.js');
const amshaFormat = require('./amsha-format.js');
const sambandha108 = require('./sambandha108.js');
const saraniLattice = require('./sarani-lattice.js');
const mahasutra = require('./mahasutra.js');
const numerology = require('./numerology.js');

const PROVENANCE = Object.freeze({
  pramana: 'गणित + पाठ (BigInt/rational number theory, classical series, reversible codecs, 1024-bit hash)',
  modules: Object.freeze([
    'ganita-core',
    'navagraha-codec',
    'amsha-format',
    'sambandha108',
    'sarani-lattice',
    'mahasutra',
    'numerology',
  ]),
});

module.exports = Object.freeze({
  PROVENANCE,
  ganitaCore,
  navagrahaCodec,
  amshaFormat,
  sambandha108,
  saraniLattice,
  mahasutra,
  numerology,
});
