'use strict';
/**
 * test/bija-vyakhya.test.js — the reading of the measured phala terms (yantra/bija-vyakhya.js) covers the record: every large Sun
 * and Moon term has a family, the pāṭha lines point at the verses they cite, and the reading rides on patra() beside the numbers.
 * pramāṇa: गणित (coverage counts on the record as loaded) · पाठ (the edition's lines are checked, not assumed).
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const BM = require('../yantra/bija-samskara.js');
const V = require('../yantra/bija-vyakhya.js');

const amp = (e) => Math.hypot(e.amplitudeArcsec.s, e.amplitudeArcsec.c);
const largest = (ex, id) => Math.max(0, ...ex.filter((e) => e.family === id).map(amp));

test('pāṭha: SS 12.73, 12.75–77, 12.80 sit at the cited lines of the edition', () => {
  const lines = fs.readFileSync(path.join(__dirname, '..', 'yantra', 'patha', 'editions', 'surya-siddhanta-full-edition.html'), 'utf8').split('\n');
  for (const v of V.PATHA.verses) {
    const n = V.PATHA.lines[v];
    assert.ok(lines[n - 1].includes(`id="v12-${v.split('.')[1]}"`), `${v}: line ${n} is the verse anchor`);
    assert.ok(lines[n].includes(v), `${v}: the next line carries the number`);
    assert.ok(V.PATHA.iast[v].length > 40);
  }
  // the owner's own sūtra stands in his name, marked as his and not as a verse of the text
  assert.ok(V.PATHA.svami.sa.startsWith('समानगतयो') && V.PATHA.svami.by.includes('Pardeep Sehrawat') && /स्वामी-परम्परा/.test(V.PATHA.svami.pramana));
  assert.ok(lines[V.PATHA.svami.editionLine - 1].includes('समानगतयो'), 'his sūtra stands in his edition at the cited line');
  assert.ok(lines.slice(V.PATHA.svami.editionLine - 4, V.PATHA.svami.editionLine).some((l) => l.includes('id="svami-12-73-80"')), 'in the स्वामी-सूत्र article, not among the 500 verses');
  assert.equal(lines.filter((l) => l.includes('समानगतयो')).length, 1);
});

test('the Sun: every term above 0.1″ is read; the five families of 2026-10-31 carry their measured amplitudes', () => {
  const ex = V.explain(BM.patra().params.sun.terms, 'sun');
  assert.equal(ex.length, 114);
  const unread = ex.filter((e) => e.family === 'अव्याख्यात');
  assert.ok(unread.every((e) => amp(e) < 0.1), `unread Sun terms stay below 0.1″ (${unread.length})`);
  const near = (x, y, tol) => Math.abs(x - y) < tol;
  assert.ok(near(largest(ex, 'bhu-candra-kendra'), 6.47, 0.1), 'D on the Sun ≈ 6.47″ (the Earth about the Earth–Moon point)');
  assert.ok(near(largest(ex, 'surya-guru-kendra'), 7.22, 0.1), 'E − J ≈ 7.22″ (the Sun about the Sun–Jupiter point)');
  assert.ok(near(largest(ex, 'shukra-bhu-akarsana'), 5.52, 0.1), '2V − 2E ≈ 5.52″');
  assert.ok(near(largest(ex, 'bhauma-bhu-akarsana'), 2.05, 0.1), '2Ma − 2E ≈ 2.05″');
  assert.ok(largest(ex, 'guru-shani-mahayugma') > 1.0, '2J − 5Sa (the 5:2) is there');
});

test('the Moon: every term is read; the paramparā\'s named corrections carry their measured amplitudes', () => {
  const ex = V.explain(BM.patra().params.moon.terms, 'moon');
  assert.equal(ex.filter((e) => e.family === 'अव्याख्यात').length, 0, 'no unread Moon term');
  const within = (x, lo, hi) => x > lo && x < hi;
  assert.ok(within(largest(ex, 'pakshika'), 2360, 2380), 'the fortnightly term ≈ 2370″');
  assert.ok(within(largest(ex, 'varshika'), 660, 675), 'the yearly term ≈ 666″');
  assert.ok(within(largest(ex, 'pata-samskara'), 405, 418), 'the node term ≈ 412″');
  assert.ok(within(largest(ex, 'munjala-dvitiya-2'), 200, 220), '2D − 2g ≈ 212″');
  assert.ok(largest(ex, 'candra-graha-akarsana') < 10, 'the planets\' pull on the Moon is small');
});

test('the reading rides on patra() beside the numbers, not in them', () => {
  const rec = BM.patra();
  assert.ok(rec.vyakhya && rec.vyakhya.patha.verses.includes('12.73'));
  assert.equal(Object.keys(rec).includes('vyakhya'), false, 'non-enumerable: the record\'s JSON shape is unchanged');
  assert.equal(rec.vyakhya.explain('sun').length, 114);
  const g = BM.bijaGrahas(1872878.5);
  assert.ok(g.vyakhya && g.vyakhya.hi.includes('योजनों'));
  assert.equal(typeof g.grahas.sun.lam, 'number');
});
