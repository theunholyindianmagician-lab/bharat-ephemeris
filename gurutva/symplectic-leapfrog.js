'use strict';
/**
 * प्रमाण: गणित (2nd-order kick-drift-kick symplectic leapfrog stepper; no empirical data)
 *
 * symplectic-leapfrog.js — Honest wrapper over ./ias15-integrator.js (which carries its
 * historical filename while implementing a 2nd-order kick-drift-kick symplectic leapfrog;
 * the 15th-order Gauss-Radau integrator lives in ./radau.js).
 * Kept separate from ias15-integrator.js so pinned line counts stay untouched.
 */

const IAS15Engine = require('./ias15-integrator.js');

/**
 * 2nd-order kick-drift-kick symplectic leapfrog N-body integrator.
 */
class SymplecticLeapfrogEngine extends IAS15Engine {}

// Extract the exact internal Vector3D constructor from IAS15Engine without altering ias15-integrator.js.
const _probe = new IAS15Engine();
_probe.addParticle(0, 0, 0, 0, 0, 0, 0);
const Vector3D = _probe.bodies[0].pos.constructor;

module.exports = {
  SymplecticLeapfrogEngine,
  Vector3D,
};
