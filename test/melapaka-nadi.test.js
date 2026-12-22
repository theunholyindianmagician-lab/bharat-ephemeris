'use strict';
/* The nadi of the 27 nakshatras runs Adi-Madhya-Antya, Antya-Madhya-Adi and so on
   without a break, so each group of three is the mirror of the one before it. */
const test = require('node:test');
const assert = require('node:assert');
const { computeAshtakoota } = require('../jyotisha/melapaka.js');

const NADI = (r) => r.kutas.nadi.score;
const mid = (nak) => (nak + 0.5) * (360 / 27);
const ADI = [0, 5, 6, 11, 12, 17, 18, 23, 24];
const MADHYA = [1, 4, 7, 10, 13, 16, 19, 22, 25];
const ANTYA = [2, 3, 8, 9, 14, 15, 20, 21, 26];
const nadiOf = (n) => (ADI.includes(n) ? 0 : MADHYA.includes(n) ? 1 : 2);

test('the three nadis hold nine nakshatras each', () => {
  assert.deepStrictEqual([...ADI, ...MADHYA, ...ANTYA].sort((a, b) => a - b), [...Array(27).keys()]);
});

test('every pair of different nadi scores 8', () => {
  for (let b = 0; b < 27; b++) for (let g = 0; g < 27; g++) {
    if (nadiOf(b) === nadiOf(g)) continue;
    const r = computeAshtakoota({ brideMoonLon: mid(b), groomMoonLon: mid(g) });
    assert.strictEqual(NADI(r), 8, `${b}-${g}`);
  }
});

test('Magha with Jyeshtha is free, Magha with Revati is the same nadi', () => {
  assert.strictEqual(NADI(computeAshtakoota({ brideMoonLon: mid(9), groomMoonLon: mid(17) })), 8);
  assert.strictEqual(NADI(computeAshtakoota({ brideMoonLon: mid(9), groomMoonLon: mid(26) })), 0);
});
