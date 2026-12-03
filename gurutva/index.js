'use strict';
/**
 * प्रमाण: गणित + आधुनिक (pure runtime N-body integrators, variational STM, metric proper time,
 * lunar Euler physical libration, and derived gravitational lunar models)
 *
 * gurutva/index.js — Clean runtime entry for pure physics and integrators.
 * Excludes prototype/borrowed-constant modules (gurutva-purna.js, gurutva.js,
 * purnanka-gurutva-jala.js) and build scripts (derive-*.cjs).
 */

const dop853 = require('./dop853-nbody.js');
const radau = require('./radau.js');
const lunarEulerLibration = require('./lunar-euler-libration.js');
const purnankaNBody = require('./purnanka-nbody-engine.js');
const gurutvaCandra = require('./gurutva-candra.js');
const gurutvaPurnaCandra = require('./gurutva-purna-candra.js');
const metricTime = require('./metric-time-integrator.js');
const variationalSTM = require('./variational-stm-solver.js');
const symplecticLeapfrog = require('./symplectic-leapfrog.js');

module.exports = {
  // Namespaced runtime physics & integrator modules
  dop853,
  radau,
  lunarEulerLibration,
  purnankaNBody,
  gurutvaCandra,
  gurutvaPurnaCandra,
  metricTime,
  variationalSTM,
  symplecticLeapfrog,

  // Collision-free direct helper re-exports
  // DOP853 (8th-order Prince-Dormand N-body)
  propagate: dop853.propagate,
  evalRhs: dop853.evalRhs,
  STANDARD_GM: dop853.STANDARD_GM,
  BODY_NAMES: dop853.BODY_NAMES,
  physicalLibration: dop853.physicalLibration,
  setEarthOrientation: dop853.setEarthOrientation,

  // Gauss-Radau (15th-order)
  integrate: radau.integrate,
  radauNodes: radau.radauNodes,

  // Lunar 3D physical libration
  propagateLibration: lunarEulerLibration.propagateLibration,
  getPAtoMEMatrix: lunarEulerLibration.getPAtoMEMatrix,
  getMEtoPAMatrix: lunarEulerLibration.getMEtoPAMatrix,
  BETA_LUNAR: lunarEulerLibration.BETA_LUNAR,
  GAMMA_LUNAR: lunarEulerLibration.GAMMA_LUNAR,
  ALPHA_LUNAR: lunarEulerLibration.ALPHA_LUNAR,

  // Purnanka integer N-body
  INTEGER_GRAHA_MASSES: purnankaNBody.INTEGER_GRAHA_MASSES,
  MEAN_ORBIT_RADII_MICRO_AU: purnankaNBody.MEAN_ORBIT_RADII_MICRO_AU,
  integerSqrt: purnankaNBody.integerSqrt,
  integerDistance2D: purnankaNBody.integerDistance2D,
  computeMutualGravitationalPerturbation: purnankaNBody.computeMutualGravitationalPerturbation,
  simulateJupiterSaturnIntegerResonance: purnankaNBody.simulateJupiterSaturnIntegerResonance,
  simulateSunEarthMoonThreeBodyTides: purnankaNBody.simulateSunEarthMoonThreeBodyTides,
  simulateVenusEarthPentagramResonance: purnankaNBody.simulateVenusEarthPentagramResonance,
  evaluateIntegerNBodySystem: purnankaNBody.evaluateIntegerNBodySystem,

  // Derived lunar gravity models (namespaced to prevent LON/LAT/RATES/placesAt collision)
  candraPlacesAt: gurutvaCandra.placesAt,
  purnaCandraPlacesAt: gurutvaPurnaCandra.placesAt,

  // Metric proper time (TCB/TDB - TT)
  computeMetricDilationRate: metricTime.computeMetricDilationRate,
  integrateProperTime: metricTime.integrateProperTime,
  L_B: metricTime.L_B,

  // Variational state transition matrix solver
  propagateSTM: variationalSTM.propagateSTM,
  computeGravityJacobian: variationalSTM.computeGravityJacobian,

  // Symplectic leapfrog
  SymplecticLeapfrogEngine: symplecticLeapfrog.SymplecticLeapfrogEngine,
  Vector3D: symplecticLeapfrog.Vector3D,
};
