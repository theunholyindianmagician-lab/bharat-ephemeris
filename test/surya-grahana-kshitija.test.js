'use strict';
/**
 * test/surya-grahana-kshitija.test.js — a solar eclipse is seen at a place only while the Sun is above that place's horizon.
 * The 2026-11-15 revision found evaluateSolarEclipse (yantra/purnanka-siddhanta-advanced.js) answering "Khaṇḍa … magnitude 0.967"
 * for the same conjunction at local noon and at local midnight. The horizon is the text's: the Sun is up while its hour angle is
 * within the half-day (SS 2.60–2.63), a quarter turn ± the cara of its declination (SS 2.28 on the Sun corrected by the ayanāṃśa,
 * SS 3.10) at the place's palabhā — the engine's own shastra-patha/ss-udaya halfDay and palabhaOf. Before the fix the midnight case
 * reported an eclipse (this file fails on the previous module).
 */
const test = require('node:test');
const assert = require('node:assert');
const A = require('../yantra/purnanka-siddhanta-advanced.js');
const U = require('../yantra/patha/ss-udaya.js');
const M = require('../yantra/meridian.js');
const O = require('../yantra/omni-cosmic-orchestrator.js');

const LAT = M.UJJAYINI_LAT_DEG, AYAN = 24;   // the site; an ayanāṃśa of this age (any value: it only places the Sun for its declination)

test('the same conjunction: an eclipse at local noon, none at local midnight (the Sun below the horizon)', () => {
  const noon = A.evaluateSolarEclipse(100, 100.2, 20, 0, LAT, AYAN), night = A.evaluateSolarEclipse(100, 100.2, 20, 180, LAT, AYAN);
  assert.strictEqual(noon.sunAboveHorizon, true); assert.strictEqual(noon.isEclipse, true); assert.ok(noon.magnitude > 0, noon.eclipseType);
  assert.strictEqual(night.sunAboveHorizon, false); assert.strictEqual(night.isEclipse, false);
  assert.strictEqual(night.eclipseType, 'None'); assert.strictEqual(night.magnitude, 0);
  assert.strictEqual(night.isSyzygy, true, 'still the amāvāsyā: only the place cannot see it');
});

test('the horizon is the text\'s half-day from the Sun\'s declination: a northern Sun is up beyond 90° of hour angle, a southern one is down before it', () => {
  const north = 100, south = 280;                                         // nirayaṇa; + 24° → sāyana 124° (δ north) and 304° (δ south)
  const hdN = U.halfDay(north + AYAN, U.palabhaOf(LAT)) / 60, hdS = U.halfDay(south + AYAN, U.palabhaOf(LAT)) / 60;   // degrees of hour angle
  assert.ok(hdN > 95 && hdS < 85, `half-days ${hdN}°, ${hdS}°`);
  assert.strictEqual(A.evaluateSolarEclipse(north, north, 0, 95, LAT, AYAN).sunAboveHorizon, true);
  assert.strictEqual(A.evaluateSolarEclipse(south, south, 0, 85, LAT, AYAN).sunAboveHorizon, false);
  assert.strictEqual(A.evaluateSolarEclipse(south, south, 0, -85, LAT, AYAN).sunAboveHorizon, false, 'morning as evening');
  for (const [lam, hd] of [[north, hdN], [south, hdS]]) {
    assert.strictEqual(A.evaluateSolarEclipse(lam, lam, 0, hd - 0.01, LAT, AYAN).sunAboveHorizon, true, 'just inside the half-day');
    assert.strictEqual(A.evaluateSolarEclipse(lam, lam, 0, hd + 0.01, LAT, AYAN).sunAboveHorizon, false, 'just outside it');
  }
  assert.strictEqual(A.evaluateSolarEclipse(south, south, 0, 89, 0, AYAN).sunAboveHorizon, true, 'at the equator the half-day is a quarter turn for every declination');
});

test('the ayanāṃśa is required (no Sun is put in for the caller), and the orchestrator passes its own', () => {
  assert.throws(() => A.evaluateSolarEclipse(100, 100.2, 20, 0, LAT), TypeError);
  const solar = (sub) => O.evaluateOmniCosmicSystem({ ahargana: 1872865, ...(sub === undefined ? {} : { subDaySpanda: sub }) }).advancedSiddhanta.eclipses.solar;
  assert.strictEqual(solar().sunAboveHorizon, true, 'the default report, before local noon');
  assert.strictEqual(solar(0n).sunAboveHorizon, false, 'Laṅkā midnight: the Sun is below the site\'s horizon');
});
