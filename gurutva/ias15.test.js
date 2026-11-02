// gurutva/ias15.test.js — the kick-drift-kick leapfrog that carries the historical name ias15-integrator.js, on a Kepler orbit: energy drift bound + a negative control that DOES fail. (The owner's real 15th-order Gauss–Radau is gurutva/radau.js.) pramāṇa: गणित.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const IAS15Engine = require('./ias15-integrator.js');

const T_TOTAL = 2 * Math.PI * 100; // 100 orbits (period 2π for a = 1, G = 1, M = 1)

// Sun at origin (mass 1); test particle (mass 1e-6) at perihelion of a = 1, e = 0.2.
function buildSim(dt) {
  const sim = new IAS15Engine(dt, 1.0);
  sim.addParticle(0, 0, 0, 0, 0, 0, 1.0);

  const a = 1.0;
  const e = 0.2;
  const r_peri = a * (1.0 - e);
  const v_peri = Math.sqrt((1.0 + e) / (1.0 - e));
  sim.addParticle(r_peri, 0, 0, 0, v_peri, 0, 1e-6);
  return sim;
}

// Relative energy drift after integrating T_TOTAL with step dt.
function measureDrift(dt) {
  const sim = buildSim(dt);
  const E0 = sim.calculateTotalEnergy();
  sim.run(T_TOTAL);
  const E_final = sim.calculateTotalEnergy();
  return Math.abs((E_final - E0) / E0);
}

const fineDrift = measureDrift(0.001);

test('energy drift over 100 orbits < 1e-6', (t) => {
  const dE_rel = fineDrift;
  t.diagnostic(`fine step dt=0.001 relative energy drift = ${dE_rel.toExponential(6)}`);
  assert.ok(dE_rel < 1e-6, `drift ${dE_rel}`);
});

test('negative control: coarse step drifts >100x more than fine step', (t) => {
  // Smallest coarse step in {0.05, 0.1, 0.2, 0.5} giving drift >= 100x the fine-step drift.
  const dt = 0.05;
  const coarseDrift = measureDrift(dt);
  t.diagnostic(`fine dt=0.001 drift = ${fineDrift.toExponential(6)}`);
  t.diagnostic(`coarse dt=${dt} drift = ${coarseDrift.toExponential(6)}, ratio = ${(coarseDrift / fineDrift).toExponential(3)}`);
  assert.ok(coarseDrift > 100 * fineDrift, `coarse drift ${coarseDrift} vs fine drift ${fineDrift}`);
  // The coarse run must also breach the 1e-6 bound, so the bound test would catch it.
  assert.ok(coarseDrift > 1e-6, `coarse drift ${coarseDrift} does not breach 1e-6`);
});

test('the file says what it is: a leapfrog, not Gauss–Radau IAS15 (step() is kick-drift-kick); the Gauss–Radau lives in radau.js', () => {
  const src = fs.readFileSync(require('node:path').join(__dirname, 'ias15-integrator.js'), 'utf8'), header = src.split('\n').slice(0, 5).join('\n');
  assert.ok(/leapfrog/i.test(header) && /NOT Everhart/.test(header), 'header must name the stepper honestly');
  assert.ok(/Half velocity step[\s\S]*Full position step[\s\S]*Second half velocity step/.test(src), 'step() is kick-drift-kick');
  assert.ok(fs.existsSync(require('node:path').join(__dirname, 'radau.js')), 'gurutva/radau.js (the Gauss–Radau) exists');
});
