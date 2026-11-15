'use strict';
/**
 * test/maha-grantha-sthana.test.js — the Mahā-grantha edition says one thing about Ujjayinī's point, by meaning (2026-11-15).
 * Lines 4739, 4872 and 4874 contradicted each other: the observatory's place and the tīrtha's lat/lon were both the jyotirliṅga's
 * point (meridian.js UJJAYINI_LAT_DEG, MERIDIAN_DEG: the owner's meridian, D13), while the next line put the jyotirliṅga "~3 km"
 * from that very point.
 * Now: the point IS the jyotirliṅga (the text's meridian, SS 1.62), the Vedh Shala of 1730 stands elsewhere, and the jyotirliṅga
 * is at the tīrtha's lat/lon. The edition is line-pinned, so the three statements are held at their lines.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path');
const M = require('../yantra/meridian.js');

const lines = fs.readFileSync(path.join(__dirname, '..', 'yantra', 'patha', 'editions', 'maha-grantha-full-edition.html'), 'utf8').split('\n');
const POINT = `${M.UJJAYINI_LAT_DEG.toFixed(4)}°N ${M.MERIDIAN_DEG.toFixed(4)}°E`;

test('Ujjayinī\'s point in the Mahā-grantha edition is the jyotirliṅga itself, everywhere it is named', () => {
  assert.match(lines[4738 - 1], /उज्जयिनी \(महाकाल-meridian-observatory\)/);
  assert.ok(lines[4739 - 1].includes(`${POINT} is the jyotirliṅga itself`) && /not the Vedh Shala/.test(lines[4739 - 1]), 'the observatory: the point is the jyotirliṅga, the Vedh Shala elsewhere');
  assert.match(lines[4871 - 1], /उज्जैन — महाकाल-meridian/);
  assert.ok(lines[4872 - 1].includes(`${POINT} — the Mahākāleśvara jyotirliṅga itself`), 'the tīrtha locator is the jyotirliṅga');
  assert.match(lines[4874 - 1], /Mahakaleshwar Jyotirlinga — at the lat\/lon above/);
  for (const [i, l] of lines.entries()) assert.doesNotMatch(l, /Jyotirlinga \(~\s*\d+(\.\d+)?\s*km\)/i, `line ${i + 1} puts the jyotirliṅga at a distance from its own point`);
});
