'use strict';
/** test/kula-door.test.js — W.kula lays the phala terms out one by one; their sums are what the served places add (termSum). */
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('../yantra/web.js'), BM = require('../yantra/bija-samskara.js');

test('W.kula: the parts of every array sum to termSum on the same basis, every term has a family or is avyakhyata', () => {
  for (const jd of [2451545.0, 2461347.25, 2436934.5]) {
    const k = W.kula(jd), P = BM.patra().params;
    assert.equal(k.jd, jd); assert.ok(Object.keys(k.basis).length === 12 && k.basis.kp === undefined);
    for (const [body, b] of Object.entries(k.bodies)) {
      for (const [key, parts] of Object.entries(b.arrays)) {
        const rec = P[body][key]; assert.equal(parts.length, rec.length, `${body}.${key} count`);
        const sum = parts.reduce((s, q) => s + q.value, 0);
        // rebuild the basis the door used from its own answer and check against termSum
        const B = BM.BASIS.map((n) => (n === 'kp' ? (b.kp || 0) : k.basis[n])); if (body === 'moon' && key === 'latTerms') B[3] = b.F;
        assert.ok(Math.abs(sum - BM.termSum(rec, B, b.Ts)) < 1e-9, `${body}.${key} Σ parts = termSum (${sum} vs ${BM.termSum(rec, B, b.Ts)})`);
        for (const q of parts) { assert.ok(typeof q.family === 'string' && q.family.length, 'family named'); assert.ok(q.a >= 0 && q.a < 360); assert.equal(q.unit, k.units[key]); }
      }
    }
    assert.ok(k.bodies.sun.arrays.terms.some((q) => q.family === 'surya-guru-kendra'), 'the Sun carries the Sun–Jupiter centre family');
  }
});

test('W.kula is display only: grahas unchanged by reading it', () => {
  const jd = 2461347.25, a = W.grahas(jd).sun.lon; W.kula(jd); assert.equal(W.grahas(jd).sun.lon, a);
});
