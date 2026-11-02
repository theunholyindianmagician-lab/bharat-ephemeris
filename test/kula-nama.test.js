'use strict';
/** test/kula-nama.test.js — the family names: every family the kula-parīkṣā record names is either pinned to the text/a paramparā or ratified by the owner (2026-11-02, "Ratify all"); the engine record cites his edition line. pramāṇa: गणित. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const BV = require('../yantra/bija-vyakhya.js');
const KP = require('../tulana/kula-pariksha.json');

test('42 families, every one named: 12 pinned (पाठ / भारतीय-सदृश), 30 ratified in the owner\'s name', () => {
  const ids = new Set(); for (const rows of Object.values(KP.families)) for (const r of rows) ids.add(r.family);
  assert.equal(ids.size, 42); assert.equal(BV.RATIFIED_FAMILIES.ids.length, 30); assert.equal(BV.RATIFIED_FAMILIES.on, '2026-11-02');
  const src = fs.readFileSync(path.join(__dirname, '..', 'yantra', 'bija-vyakhya.js'), 'utf8');
  for (const id of ids) {
    if (BV.RATIFIED_FAMILIES.ids.includes(id)) continue;
    const m = src.match(new RegExp(`id: '${id}'[\\s\\S]*?pramana: '([^']*)'`));
    assert.ok(m && /पाठ|सदृश/.test(m[1]), `${id}: not ratified and not pinned to the text or a paramparā`);
  }
  assert.equal(new Set(BV.RATIFIED_FAMILIES.ids).size, 30);
});

test('familyOf carries the ratification: a ratified family says so in its pramāṇa; a pinned one does not', () => {
  const kk = (o) => { const k = new Array(13).fill(0); for (const [a, v] of Object.entries(o)) k[BV.IX[a]] = v; return k; };
  const f = BV.familyOf(kk({ Ma: 1, J: 1 }), 'mars'); assert.equal(f.id, 'mars-j-akarsana'); assert.equal(f.ratified, '2026-11-02'); assert.match(f.pramana, /ratified 2026-11-02/);
  const g = BV.familyOf(kk({ g: 1 }), 'moon'); assert.equal(g.id, 'candra-manda'); assert.equal(g.ratified, undefined); assert.match(g.pramana, /पाठ SS 2\.39/);
});

test('the engine record cites the owner\'s edition: svamiSutrani[kula-nama].editionLine holds id="svami-kula-nama" and lists the thirty', () => {
  const e = BV.PATHA.svamiSutrani.find((x) => x.editionId === 'svami-kula-nama'); assert.ok(e, 'entry present'); assert.match(e.by, /Pardeep Sehrawat/);
  const L = fs.readFileSync(path.join(__dirname, '..', 'yantra', 'patha', 'editions', 'surya-siddhanta-full-edition.html'), 'utf8').split('\n');
  assert.ok(L[e.editionLine - 1].includes('id="svami-kula-nama"'), `edition line ${e.editionLine}`);
  const art = L.slice(e.editionLine - 1, e.editionLine + 14).join('\n');
  for (const id of BV.RATIFIED_FAMILIES.ids) assert.ok(art.includes(`<code>${id}</code>`), `${id} named in the edition`);
});
