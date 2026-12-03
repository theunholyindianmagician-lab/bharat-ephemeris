'use strict';
/**
 * प्रमाण: गणित + आधुनिक + दृक् (IAU 2006/2000A Earth orientation, first-principles EOP,
 * AS-36 light-time container, optical drk pipeline, AS-09 moving ecliptic, and Ledger 59 sarani-drik)
 *
 * frames/index.js — Clean CommonJS index exporting all ./frames modules and non-colliding helpers.
 */

const nutation2000a = require('./nutation-2000a.js');
const earthOrientation = require('./earth-orientation.js');
const eopFirstPrinciples = require('./eop-first-principles.js');
const container = require('./container.js');
const drkPipeline = require('./drk-pipeline.js');
const apamandala = require('./apamandala.js');
const saraniDrik = require('./sarani-drik.js');

module.exports = {
  // Module namespaces
  nutation2000a,
  earthOrientation,
  eopFirstPrinciples,
  container,
  drkPipeline,
  apamandala,
  saraniDrik,

  // Earth orientation (IAU 2006 P03 precession + 2000A/2000B nutation)
  J2000_JD: earthOrientation.J2000_JD,
  KALI_JD0: earthOrientation.KALI_JD0,
  daysOfJd: earthOrientation.daysOfJd,
  jdOfDays: earthOrientation.jdOfDays,
  centuriesOfJd: earthOrientation.centuriesOfJd,
  centuriesOfKaliDays: earthOrientation.centuriesOfKaliDays,
  generalPrecessionArcsec: earthOrientation.generalPrecessionArcsec,
  precessionMatrix: earthOrientation.precessionMatrix,
  eclipticOfDateMatrix: earthOrientation.eclipticOfDateMatrix,
  apparentEclipticOfDate: earthOrientation.apparentEclipticOfDate,
  eclipticJ2000: earthOrientation.eclipticJ2000,
  nutation: earthOrientation.nutation,
  nutation2000B: earthOrientation.nutation2000B,
  eqeqComplementary: earthOrientation.eqeqComplementary,
  eraDeg: earthOrientation.eraDeg,
  gmstDeg: earthOrientation.gmstDeg,
  gastDeg: earthOrientation.gastDeg,
  tdbMinusTTseconds: earthOrientation.tdbMinusTTseconds,

  // First-principles EOP
  computeERA: eopFirstPrinciples.computeERA,
  computePolarMotion: eopFirstPrinciples.computePolarMotion,
  computeDeltaUT1: eopFirstPrinciples.computeDeltaUT1,
  computeLOD: eopFirstPrinciples.computeLOD,
  computeCIPCoordinates: eopFirstPrinciples.computeCIPCoordinates,
  buildITRFtoGCRSMatrix: eopFirstPrinciples.buildITRFtoGCRSMatrix,
  buildGCRStoITRFMatrix: eopFirstPrinciples.buildGCRStoITRFMatrix,

  // AS-36 light-time & LRU container
  quantize: container.quantize,
  jdKey: container.jdKey,
  lagnaKey: container.lagnaKey,
  akashaKey: container.akashaKey,
  topocentricLightTime: container.topocentricLightTime,
  akashaLightKey: container.akashaLightKey,
  Container: container.Container,
  contained: container.contained,
  PersistentContainer: container.PersistentContainer,

  // Optical drk pipeline
  solveLightTime: drkPipeline.solveLightTime,
  lightTimeIterate: drkPipeline.lightTimeIterate,
  annualAberrationClassical: drkPipeline.annualAberrationClassical,
  observerRotationVelocityAuPerDay: drkPipeline.observerRotationVelocityAuPerDay,
  refractionFromApparent: drkPipeline.refractionFromApparent,
  refractionFromTrue: drkPipeline.refractionFromTrue,
  horizonDip: drkPipeline.horizonDip,
  equationOfTime: drkPipeline.equationOfTime,

  // AS-09 moving ecliptic
  eclipticTiltParams: apamandala.eclipticTiltParams,
  eclipticOfDate: apamandala.eclipticOfDate,
  zeroParamEclipticReductionDeg: apamandala.zeroParamEclipticReductionDeg,
  exactEclipticReductionDeg: apamandala.exactEclipticReductionDeg,

  // Ledger 59 sarani-drik (bandha-patra.json + purnanka-bandha-tantra.js)
  CERTIFIED: saraniDrik.CERTIFIED,
  inCertifiedSpan: saraniDrik.inCertifiedSpan,
  certification: saraniDrik.certification,
  grahaOfDate: saraniDrik.grahaOfDate,
  grahaJ2000: saraniDrik.grahaJ2000,
};
