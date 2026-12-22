'use strict';
/**
 * test/chakra-sbc.test.js — Sarvatobhadra Cakra 9x9 grid & Narapati-jayacarya motion vedha.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  buildSBCGrid,
  sbcVedhaLines,
  sbcGrahaVedha,
  SBC_MEAN_DAILY_SPEED_DEG,
} = require('../jyotisha/chakra-sbc.js');

const mid27 = (idx27) => (idx27 + 0.5) * (360 / 27);

test('buildSBCGrid populates all 81 cells with 28 nakshatras, 16 svaras, 20 vyanjanas, 12 rashis, 5 tithi groups', () => {
  const { grid } = buildSBCGrid();
  const counts = {};
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      assert.ok(grid[r][c], `cell (${r},${c}) must not be null`);
      counts[grid[r][c].type] = (counts[grid[r][c].type] || 0) + 1;
    }
  }
  assert.deepEqual(counts, { nakshatra: 28, svara: 16, vyanjana: 20, rashi: 12, tithi: 5 });
});

test('Krittika worked example: sammukha -> Shravana, dakshina -> Bharani, vama -> Vishakha', () => {
  const lines = sbcVedhaLines(2); // Krittika at (0,1)
  assert.equal(lines.sourceName, 'Krittika');
  assert.equal(lines.sammukha.name, 'Shravana');
  assert.equal(lines.dakshina.name, 'Bharani');
  assert.equal(lines.vama.name, 'Vishakha');
});

test('sbcGrahaVedha follows Narapati-jayacarya: retro->dakshina, fast->vama, mean->sammukha; Sun/Moon/Rahu/Ketu->all 3', () => {
  const krittikaLon = mid27(2); // Krittika -> nak28 = 2
  const res = sbcGrahaVedha({
    janmaNak28: 1, // Bharani (hit by Krittika dakshina)
    transitLons: {
      Sun: krittikaLon,
      Moon: krittikaLon,
      Rahu: krittikaLon,
      Ketu: krittikaLon,
      Mars: krittikaLon,
      Jupiter: krittikaLon,
      Saturn: krittikaLon,
    },
    transitSpeeds: {
      Sun: 1.0,
      Moon: 13.2,
      Rahu: -0.05,
      Ketu: -0.05,
      Mars: -0.25,                               // retrograde -> dakshina (Bharani)
      Jupiter: SBC_MEAN_DAILY_SPEED_DEG.Jupiter * 2, // fast -> vama (Vishakha)
      Saturn: SBC_MEAN_DAILY_SPEED_DEG.Saturn * 0.5, // mean -> sammukha (Shravana)
    },
  });

  for (const g of ['Sun', 'Moon', 'Rahu', 'Ketu']) {
    assert.equal(res.perGraha[g].activeRays.length, 3, `${g} uses all 3 rays`);
    assert.equal(res.perGraha[g].hitsJanma, true, `${g} hits Bharani via dakshina`);
  }

  assert.equal(res.perGraha.Mars.motion, 'retrograde');
  assert.deepEqual(res.perGraha.Mars.activeRays.map((x) => x.name), ['Bharani']);
  assert.equal(res.perGraha.Mars.hitsJanma, true);

  assert.equal(res.perGraha.Jupiter.motion, 'fast');
  assert.deepEqual(res.perGraha.Jupiter.activeRays.map((x) => x.name), ['Vishakha']);
  assert.equal(res.perGraha.Jupiter.hitsJanma, false);

  assert.equal(res.perGraha.Saturn.motion, 'mean');
  assert.deepEqual(res.perGraha.Saturn.activeRays.map((x) => x.name), ['Shravana']);
  assert.equal(res.perGraha.Saturn.hitsJanma, false);
});
