'use strict';
/**
 * प्रमाण: स्वामी-परम्परा (Decision D11) · पाठ (BPHS / Jaimini / Śrīpati / Sūrya-Siddhānta) · पद्धति · गणित
 * index.js — Canonical Barrel for `@vakyantra/bharat-ephemeris/jyotisha`.
 *
 * Exports all consolidated Jyotiṣa submodules under camelCase namespaces plus flattened
 * helpers, shared D11 ethics guards, and Pramāṇa classification tags.
 */

const ethics = require('./ethics');
const ayanamsaSchools = require('./ayanamsa-schools');
const bhavaSystems = require('./bhava-systems');
const dashaSystems = require('./dasha-systems');
const specialLagnasExtended = require('./special-lagnas-extended');
const balaExtended = require('./bala-extended');
const jaimini = require('./jaimini');
const tajika = require('./tajika');
const melapaka = require('./melapaka');
const kp = require('./kp');
const prashna = require('./prashna');
const yogas = require('./yogas');
const dosha = require('./dosha');
const chakraKota = require('./chakra-kota');
const chakraSbc = require('./chakra-sbc');
const muhurtaTables = require('./muhurta-tables');
const rectify = require('./rectify');
const vargaD144 = require('./varga-d144');
const vastu = require('./vastu');

module.exports = {
  // Mandatory Decision D11 Ethics & Pramāṇa Infrastructure
  D11_DISCLAIMER: ethics.D11_DISCLAIMER,
  PRAMANA: ethics.PRAMANA,
  assertNoD11Violation: ethics.assertNoD11Violation,
  withD11: ethics.withD11,

  // Complete Submodule Namespaces
  ethics,
  ayanamsaSchools,
  bhavaSystems,
  dashaSystems,
  specialLagnasExtended,
  balaExtended,
  jaimini,
  tajika,
  melapaka,
  kp,
  prashna,
  yogas,
  dosha,
  chakraKota,
  chakraSbc,
  muhurtaTables,
  rectify,
  vargaD144,
  vastu,

  // Key Flattened Helpers
  DEFAULT_AYANAMSA_SCHOOL: ayanamsaSchools.DEFAULT_AYANAMSA_SCHOOL,
  getAyanamsa: ayanamsaSchools.getAyanamsa,
  compareAyanamsaSchools: ayanamsaSchools.compareAyanamsaSchools,
  computeBhavaCusps: bhavaSystems.computeBhavaCusps,
  placeGrahasInBhavas: bhavaSystems.placeGrahasInBhavas,
  charaDasha: dashaSystems.charaDasha,
  narayanaDasha: dashaSystems.narayanaDasha,
  dvisaptatiSamaDasha: dashaSystems.dvisaptatiSamaDasha,
  shulaDasha: dashaSystems.shulaDasha,
  computeInduLagna: specialLagnasExtended.computeInduLagna,
  computeSriLagna: specialLagnasExtended.computeSriLagna,
  computeKalaVelaUpagrahas: specialLagnasExtended.computeKalaVelaUpagrahas,
  computeArgala: balaExtended.computeArgala,
  computeGrahavasthas: balaExtended.computeGrahavasthas,
  computePlanetaryRashmis: balaExtended.computePlanetaryRashmis,
  computeSudarshanaChakra: balaExtended.computeSudarshanaChakra,
  ishtaKashtaBala: balaExtended.ishtaKashtaBala,
  computeVimshopakaBala: balaExtended.computeVimshopakaBala,
  computeChandraKalaNadi: balaExtended.computeChandraKalaNadi,
  NADI_AMSHA_NAMANI: balaExtended.NADI_AMSHA_NAMANI,
  rashiDrishti: jaimini.rashiDrishti,
  charaKarakas: jaimini.charaKarakas,
  arudhaPadas: jaimini.arudhaPadas,
  karakamsha: jaimini.karakamsha,
  jaiminiYogas: jaimini.jaiminiYogas,
  solveSolarReturnJd: tajika.solveSolarReturnJd,
  computeVarshaphala: tajika.computeVarshaphala,
  computeAshtakoota: melapaka.computeAshtakoota,
  evaluateMelapaka: melapaka.evaluateMelapaka,
  get249SubTable: kp.get249SubTable,
  kpSubLordChain: kp.kpSubLordChain,
  kpRulingPlanets: kp.kpRulingPlanets,
  kpSignificators: kp.kpSignificators,
  ashtamangala: prashna.ashtamangala,
  mookPrashna: prashna.mookPrashna,
  analyzePrashna: prashna.analyzePrashna,
  evaluateYogas: yogas.evaluateYogas,
  kujaDosha: dosha.kujaDosha,
  kaalSarpa: dosha.kaalSarpa,
  pushkara: dosha.pushkara,
  kruraBhaga: dosha.kruraBhaga,
  buildKotaCakra: chakraKota.buildKotaCakra,
  kotaTransitAnalysis: chakraKota.kotaTransitAnalysis,
  computeSarvatobhadraRing: chakraSbc.computeSarvatobhadraRing,
  buildSBCGrid: chakraSbc.buildSBCGrid,
  sbcVedhaLines: chakraSbc.sbcVedhaLines,
  computeKakshyaPrastara: chakraSbc.computeKakshyaPrastara,
  muhurtaForMoment: muhurtaTables.muhurtaForMoment,
  sadhayahKalaKhandas: muhurtaTables.sadhayahKalaKhandas,
  choghadiyaForDay: muhurtaTables.choghadiyaForDay,
  horasForDay: muhurtaTables.horasForDay,
  evaluateD30D60SpandaMargins: rectify.evaluateD30D60SpandaMargins,
  sweepLagnaCuspSensitivity: rectify.sweepLagnaCuspSensitivity,
  rectifyBirthTime: rectify.rectifyBirthTime,
  computeVargaD144: vargaD144.computeVargaD144,
  evaluateChartD144AndD150: vargaD144.evaluateChartD144AndD150,
  buildMandala: vastu.buildMandala,
  evaluatePlot: vastu.evaluatePlot,
};
