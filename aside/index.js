'use strict';
/**
 * aside/index.js — Barrel exports for all historical referee, horizon comparison,
 * Julian/Pillai inscription conversion, and observation-aside harnesses.
 *
 * Pramana: आधुनिक / ऐतिहासिक (AS-03: referee & conversion harnesses only; never alters canonical patha).
 */

const itihasa = require('./itihasa.js');
const masaPillai = require('./masa-pillai.js');
const pillaiJulian = require('./pillai-julian.js');
const sewellTable1 = require('./sewell-table1.js');
const drikHorizon = require('./drik-horizon.js');
const ownerRecords = require('./owner-records.js');

const PROVENANCE = Object.freeze({
  tier: 'AS-03',
  pramana: 'आधुनिक / ऐतिहासिक (aside comparison & referee conversion harnesses; never alters canonical patha)',
  modules: Object.freeze([
    'itihasa',
    'masa-pillai',
    'pillai-julian',
    'sewell-table1',
    'drik-horizon',
    'owner-records',
  ]),
});

module.exports = Object.freeze({
  PROVENANCE,
  itihasa,
  masaPillai,
  pillaiJulian,
  sewellTable1,
  drikHorizon,
  ownerRecords,
});
