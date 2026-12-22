'use strict';
/**
 * test/melapaka-tables.test.js — Muhurta Cintamani Ashtakoota + Dasha-Porutham Vedhai tests.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  VASHYA_MATRIX,
  YONI_MATRIX,
  GANA_MATRIX,
  VEDHAI_PAIRS,
  vashyaGroupOf,
  computeAshtakoota,
  computeTenPorutham,
} = require('../jyotisha/melapaka.js');

const mid = (nak) => (nak + 0.5) * (360 / 27);

test('Vashya splits Dhanu (8) and Makara (9) at 15 degrees and matches Muhurta Cintamani 5x5 matrix', () => {
  assert.equal(vashyaGroupOf(245), 1); // Dhanu first half: Manava
  assert.equal(vashyaGroupOf(260), 0); // Dhanu second half: Chatushpada
  assert.equal(vashyaGroupOf(275), 0); // Makara first half: Chatushpada
  assert.equal(vashyaGroupOf(290), 3); // Makara second half: Jalachara

  const r1 = computeAshtakoota({ brideMoonLon: 245, groomMoonLon: 135 }); // Manava vs Simha (Vanachara) -> 0
  assert.equal(r1.kutas.vashya.score, 0);
  const r2 = computeAshtakoota({ brideMoonLon: 245, groomMoonLon: 290 }); // Manava vs Jalachara -> 0.5
  assert.equal(r2.kutas.vashya.score, 0.5);
  const r3 = computeAshtakoota({ brideMoonLon: 260, groomMoonLon: 275 }); // Chatushpada vs Chatushpada -> 2
  assert.equal(r3.kutas.vashya.score, 2);

  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) assert.equal(VASHYA_MATRIX[i][j], VASHYA_MATRIX[j][i]);
});

test('Yoni 14x14 matrix is symmetric with diagonal 4 and 7 sworn enemy pairs at 0', () => {
  assert.equal(YONI_MATRIX.length, 14);
  let zeros = 0;
  for (let i = 0; i < 14; i++) {
    assert.equal(YONI_MATRIX[i][i], 4);
    for (let j = 0; j < 14; j++) {
      assert.equal(YONI_MATRIX[i][j], YONI_MATRIX[j][i]);
      if (i < j && YONI_MATRIX[i][j] === 0) zeros++;
    }
  }
  assert.equal(zeros, 7);
});

test('Gana follows Muhurta Cintamani [groom][bride]: [[6,6,0],[5,6,0],[1,0,6]]', () => {
  assert.deepEqual(GANA_MATRIX.map((r) => [...r]), [[6, 6, 0], [5, 6, 0], [1, 0, 6]]);
  // Ashvini=Deva(0), Bharani=Manushya(1), Krittika=Rakshasa(2)
  assert.equal(computeAshtakoota({ brideMoonLon: mid(1), groomMoonLon: mid(0) }).kutas.gana.score, 6); // Deva groom x Manushya bride
  assert.equal(computeAshtakoota({ brideMoonLon: mid(0), groomMoonLon: mid(1) }).kutas.gana.score, 5); // Manushya groom x Deva bride
  assert.equal(computeAshtakoota({ brideMoonLon: mid(2), groomMoonLon: mid(1) }).kutas.gana.score, 0); // Manushya groom x Rakshasa bride
  assert.equal(computeAshtakoota({ brideMoonLon: mid(0), groomMoonLon: mid(2) }).kutas.gana.score, 1); // Rakshasa groom x Deva bride
  assert.equal(computeAshtakoota({ brideMoonLon: mid(2), groomMoonLon: mid(0) }).kutas.gana.score, 0); // Deva groom x Rakshasa bride
});

test('D-TIER rawTotalScore and totalScore expose raw vs parihara-adjusted scores transparently', () => {
  // Same sign Aries (0), different nakshatras Ashvini(0) vs Bharani(1) -> different nadi;
  // try Ashvini(0) pada 1 (2 deg) vs Ashvini(0) pada 2 (5 deg) -> same nadi with pada parihara
  const r = computeAshtakoota({ brideMoonLon: 2, groomMoonLon: 5 });
  assert.equal(r.kutas.nadi.rawScore, 0);
  assert.equal(r.kutas.nadi.pariharaApplied, true);
  assert.equal(r.kutas.nadi.score, 8);
  assert.equal(r.totalScore - r.rawTotalScore, 8);
});

test('10-Porutham Vedhai includes full 15 pairs including Mars Shiro-Rajju triad (4, 13, 22)', () => {
  assert.equal(VEDHAI_PAIRS.length, 15);
  for (const [a, b] of [[4, 13], [4, 22], [13, 22]]) {
    const p1 = computeTenPorutham({ brideMoonLon: mid(a), groomMoonLon: mid(b) });
    const p2 = computeTenPorutham({ brideMoonLon: mid(b), groomMoonLon: mid(a) });
    assert.equal(p1.checks.vedhai, false, `pair ${a}-${b} must fail vedhai`);
    assert.equal(p2.checks.vedhai, false, `pair ${b}-${a} must fail vedhai`);
  }
});
