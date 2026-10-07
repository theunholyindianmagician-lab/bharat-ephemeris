'use strict';
/*
 * kala-dvara.test.js — the time door of the sovereign engine, and the class-(ii) referee corpus that rests on it.
 * Every expected value is integer arithmetic, a calendar fact, a Sūrya-Siddhānta unit, or a number printed in a text.
 * No modern ephemeris, no ΔT, no Swiss, no JPL.
 *
 * Sources:
 *   [SS]  Sūrya-Siddhānta 1.11–12: 6 prāṇa = 1 vināḍī, 60 vināḍī = 1 nāḍikā, 60 nāḍikā = 1 ahorātra
 *         (editions/surya-siddhanta-full-edition.html:365-378). The lattice 328,050,000,000 spandas per ahorātra is lattice-invariants.test.js.
 *   [CAL] Kali epoch = Friday 18 Feb 3102 BCE Julian = proleptic Gregorian 23 Jan 3101 BCE (lattice-invariants.test.js:160);
 *         Julian 1582-10-05 = Gregorian 1582-10-15; 1 Jan 2025 is a Wednesday.
 *   [JM]  corpus/jyotirmimamsa/eclipses.json — Nīlakaṇṭha's Jyotirmīmāṃsā (ed. K. V. Sarma, 1977) quoting Parameśvara's eclipse list.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const K = require('./kala-dvara.js');
const KP = require('./katapayadi.js');
const corpus = JSON.parse(fs.readFileSync(path.join(__dirname, 'corpus', 'jyotirmimamsa', 'eclipses.json'), 'utf8'));

const jul = (y, m, d) => K.kaliDayFromCivil({ calendar: 'julian', year: y, month: m, day: d });
const gre = (y, m, d) => K.kaliDayFromCivil({ calendar: 'gregorian', year: y, month: m, day: d });

test('[CAL] Kali day 0 is Friday, 18 Feb 3102 BCE Julian, 23 Jan 3101 BCE Gregorian; JDN 588466', () => {
  assert.equal(K.KALI_JDN, 588466);
  assert.deepEqual(K.civilFromKaliDay(0, 'julian'), { year: -3101, month: 2, day: 18 });
  assert.deepEqual(K.civilFromKaliDay(0, 'gregorian'), { year: -3101, month: 1, day: 23 });
  assert.equal(K.varaOfKaliDay(0).name, 'śukravāra');
  assert.equal(jul(-3101, 2, 18), 0);
  assert.equal(gre(-3101, 1, 23), 0);
});

test('[CAL] the calendar seam and a modern anchor', () => {
  assert.equal(jul(1582, 10, 5), gre(1582, 10, 15));
  assert.equal(jul(1582, 10, 4) + 1, jul(1582, 10, 5));
  assert.equal(gre(2025, 1, 1), 1872211);
  assert.deepEqual(K.civilFromKaliDay(1872211, 'gregorian'), { year: 2025, month: 1, day: 1 });
  assert.equal(K.varaOfKaliDay(1872211).name, 'budhavāra');
});

test('[CAL] both calendars invert exactly over 2.2 million days and never skip or repeat a day', () => {
  let prev = null;
  for (let n = 0; n < 2200000; n += 7) {
    for (const calendar of ['julian', 'gregorian']) {
      const c = K.civilFromKaliDay(n, calendar);
      assert.equal(K.kaliDayFromCivil({ calendar, ...c }), n, `${calendar} ${JSON.stringify(c)}`);
    }
    const w = K.varaOfKaliDay(n).index;
    if (prev !== null) assert.equal(w, (prev + 7) % 7);
    prev = w;
  }
  let d = K.civilFromKaliDay(2000000, 'julian');
  for (let n = 2000001; n < 2000800; n++) {                       // two years, day by day: each date strictly follows the last
    const e = K.civilFromKaliDay(n, 'julian');
    const advanced = (e.year === d.year && e.month === d.month && e.day === d.day + 1)
      || (e.year === d.year && e.month === d.month + 1 && e.day === 1)
      || (e.year === d.year + 1 && e.month === 1 && e.day === 1);
    assert.ok(advanced, `${JSON.stringify(d)} → ${JSON.stringify(e)}`);
    d = e;
  }
});

test('[CAL] dates that do not exist are refused, not silently rolled over', () => {
  assert.doesNotThrow(() => jul(1900, 2, 29));                    // 1900 is a Julian leap year …
  assert.throws(() => gre(1900, 2, 29), RangeError);              // … and not a Gregorian one
  assert.throws(() => K.kaliDayFromCivil({ calendar: 'gregorian', year: 2025, month: 4, day: 31 }), RangeError);
  assert.throws(() => K.kaliDayFromCivil({ calendar: 'gregorian', year: 2025, month: 13, day: 1 }), RangeError);
  assert.throws(() => K.kaliDayFromCivil({ calendar: 'gregorian', year: 2025.5, month: 1, day: 1 }), TypeError);
  assert.throws(() => K.kaliDayFromCivil({ calendar: 'hijri', year: 2025, month: 1, day: 1 }), RangeError);
});

test('[SS] ghaṭī / vināḍī / prāṇa on the spanda lattice, exact', () => {
  assert.equal(K.SPANDAS_PER_DAY, 328050000000n);
  assert.equal(K.SPANDAS_PER_GHATI, 5467500000n);
  assert.equal(K.SPANDAS_PER_VINADI, 91125000n);
  assert.equal(K.SPANDAS_PER_PRANA, 15187500n);
  assert.equal(K.SPANDAS_PER_PRANA * 6n, K.SPANDAS_PER_VINADI);
  assert.equal(K.SPANDAS_PER_VINADI * 60n, K.SPANDAS_PER_GHATI);
  assert.equal(K.SPANDAS_PER_GHATI * 60n, K.SPANDAS_PER_DAY);
  assert.equal(K.kapalaToSpandas({ ghati: 60 }), K.SPANDAS_PER_DAY);
  assert.equal(K.kapalaToSpandas({ ghati: 15, vinadi: 30, prana: 4, spanda: 7 }), 15n * 5467500000n + 30n * 91125000n + 4n * 15187500n + 7n);
});

test('[SS] kapāla reading round-trips for every spanda class, and one ahorātra is the limit', () => {
  for (const s of [0n, 1n, 15187499n, 15187500n, 91124999n, 91125000n, 5467499999n, 5467500000n, 328049999999n]) {
    const k = K.spandasToKapala(s);
    assert.ok(k.ghati < 60n && k.vinadi < 60n && k.prana < 6n && k.spanda < 15187500n);
    assert.equal(K.kapalaToSpandas(k), s);
  }
  assert.throws(() => K.spandasToKapala(K.SPANDAS_PER_DAY), RangeError);
  assert.throws(() => K.spandasToKapala(-1n), RangeError);
  assert.equal(K.kaliSpandas(1, { ghati: 30 }), 328050000000n + 164025000000n);
});

test('[CROSS-CHECK] this module agrees with the repository\'s existing civil door, day for day (the only place math-core is loaded)', () => {
  const M = require('./math-core.js');
  for (const [y, m, d] of [[2025, 1, 1], [2000, 1, 1], [1900, 3, 1], [1582, 10, 15], [1600, 2, 29], [-3101, 1, 23], [2100, 12, 31]]) {
    const viaCore = M.aharganaSpandasFromCivil({ year: y, month: m, day: d, applyDeltaT: false }) / K.SPANDAS_PER_DAY;
    assert.equal(BigInt(gre(y, m, d)), viaCore, `${y}-${m}-${d}`);
  }
});

// ── the class-(ii) referee corpus ───────────────────────────────────────────────────────────────
const bhuta = (values) => Number([...values.map((v) => String(v).split('').reverse().join(''))].join('').split('').reverse().join(''));

test('[JM] every ahargaṇa Sarma prints is re-derived from the verse\'s own numeral words (units first)', () => {
  let checked = 0, unchecked = 0;
  for (const r of corpus.records) {
    if (r.katapayadi) continue;                                   // coded as a Kaṭapayādi word; checked in the next test
    if (r.words === null) { unchecked++; assert.ok(r.flag, `${r.id}: an unchecked record must say why`); continue; }
    assert.equal(r.words.split('-').length, r.word_values.length, `${r.id}: word count`);
    assert.equal(bhuta(r.word_values), r.printed_number, `${r.id}: ${r.words}`);
    checked++;
  }
  assert.equal(checked, 10);
  assert.equal(unchecked, 3);
  const e = corpus.parameshvara_epoch;
  assert.equal(e.ahargana_words.split('-').length, e.ahargana_word_values.length);
  assert.equal(bhuta(e.ahargana_word_values), e.ahargana_printed);
});

test('[JM] the Kaṭapayādi ahargaṇas decode to the printed numbers (the codec of katapayadi.js, not an editor\'s figure)', () => {
  for (const r of [...corpus.records.filter((x) => x.katapayadi), corpus.common_date]) {
    assert.equal(KP.decodeWord(r.katapayadi).value, BigInt(r.printed_number), r.katapayadi);
  }
});

test('[JM] civil dates of the records are integer arithmetic on the Kali day — and the editor\'s A.D. 1503 for the Trivandrum eclipse is not (it is 1502)', () => {
  const julianOf = (n) => { const c = K.civilFromKaliDay(n, 'julian'); return `${c.year}-${String(c.month).padStart(2, '0')}-${String(c.day).padStart(2, '0')}`; };
  const byId = Object.fromEntries(corpus.records.map((r) => [r.id, r]));
  assert.equal(julianOf(byId['SDip-77'].printed_number), '1398-11-09');
  assert.equal(K.varaOfKaliDay(byId['SDip-77'].printed_number).name, 'śanivāra');
  assert.equal(julianOf(byId['JM-Syanandurapura'].printed_number), '1502-10-02');
  assert.equal(julianOf(byId['JM-Harihara'].printed_number), '1517-06-20');
  assert.equal(julianOf(corpus.parameshvara_epoch.ahargana_printed), '1421-03-29');
  assert.equal(julianOf(corpus.common_date.printed_number), '1504-07-03');
  assert.equal(julianOf(1683112), '1507-03-30');                  // the day the text's own definition gives, 1000 days later
  assert.equal(1683112 - corpus.common_date.printed_number, 1000);
  // 8/7500 of a caturyuga of 1,577,917,500 days, and 8 × 210,389 (dhījagannūpura): the text's own definition of its common date
  assert.equal(1577917500n * 8n / 7500n, 1683112n);
  assert.equal(8n * KP.decodeWord('dhījagannūpura').value, 1683112n);
  for (const r of corpus.records) {                               // all fifteen lie between 1398 and 1517 — the lives of the authors
    const y = K.civilFromKaliDay(r.printed_number, 'julian').year;
    assert.ok(y >= 1398 && y <= 1517, `${r.id}: ${y}`);
  }
});

test('[JM] Parameśvara\'s four epoch values are inside their rāśi and in the order the text gives', () => {
  const v = corpus.parameshvara_epoch.values;
  for (const k of Object.keys(v)) {
    assert.ok(v[k].degrees >= 0 && v[k].degrees < 30 && v[k].minutes >= 0 && v[k].minutes < 60, k);
    assert.ok(v[k].rashi_index >= 0 && v[k].rashi_index < 12, k);
  }
  assert.equal(v.moon.rashi_index * 30, 300);                      // Kumbha begins at 300°
  assert.equal(v.apogee.rashi_index * 30, 90);                     // Karkaṭa begins at 90°
});

// ── the frame, as a gate ────────────────────────────────────────────────────────────────────────
test('[FRAME] the sovereign files and corpus name no modern ephemeris, no ΔT table, no IERS product, and import nothing', () => {
  const FORBIDDEN = /\b(?:DE4\d\d|VSOP\d*|ELP\d*|Swiss|swisseph|Gaia|IERS|DrikTier)\b|finals\.all|DeltaT|astronomy-engine/;
  for (const f of ['katapayadi.js', 'kala-dvara.js', 'parahita-madhyama.js', 'corpus/jyotirmimamsa/eclipses.json']) {
    const text = fs.readFileSync(path.join(__dirname, f), 'utf8');
    assert.equal(FORBIDDEN.test(text), false, `${f} mentions a forbidden source`);
  }
  for (const f of ['katapayadi.js', 'kala-dvara.js', 'parahita-madhyama.js']) {
    assert.equal(/\brequire\s*\(|\bimport\s/.test(fs.readFileSync(path.join(__dirname, f), 'utf8')), false, `${f} must have no imports`);
  }
});
