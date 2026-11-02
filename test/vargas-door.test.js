'use strict';
/** test/vargas-door.test.js — W.vargas cuts the sixteen ṣoḍaśavargas on the served places (BPHS ch. 6–7 via parashara-hora-vargas.js). */
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('../yantra/web.js'), PV = require('../yantra/parashara-hora-vargas.js');
const { Q } = require('../yantra/spanda-lattice');

test('W.vargas: every body and the lagna carry the 16 vargas; D1 is the rāśi of the served place; D9 agrees with the module', () => {
  const jd = 2449456.75, lat = 28.9, lon = 76.6, v = W.vargas(jd, lat, lon), g = W.grahas(jd), L = W.lagna(jd, lat, lon);
  assert.deepEqual(v.vargas, ['d1', 'd2', 'd3', 'd4', 'd7', 'd9', 'd10', 'd12', 'd16', 'd20', 'd24', 'd27', 'd30', 'd40', 'd45', 'd60']);
  assert.equal(Object.keys(v.bodies).length, 10);
  for (const [k, b] of Object.entries(v.bodies)) {
    const place = k === 'lagna' ? L.lagna : g[k].lon;
    for (const key of v.vargas) assert.ok(Number.isInteger(b[key]) && b[key] >= 0 && b[key] < 12, `${k}.${key}`);
    assert.equal(b.d1, Math.floor(place / 30), `${k} D1 = the rāśi`);
    assert.equal(b.d9, PV.computeD9(Q(BigInt(Math.round(place * 60 * 1e6)), 1000000n)).rashiIndex, `${k} D9`);
    assert.ok(b.navamsaPada >= 1 && b.navamsaPada <= 9);
  }
  assert.equal(v.lagna, L.lagna);
});
