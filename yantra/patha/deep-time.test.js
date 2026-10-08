'use strict';
/*
 * deep-time.test.js — the text tier over ±50,000 years: the 100,000-year calendar's invariants on a deterministic sample of
 * its years, run with the generator's own code (scripts/calendar-100k.cjs: buildYear, checkYear — the same
 * SSAhargana.yearOfKali a page's year panel uses), the pañcāṅga of each sampled year's first day, and the time door's round
 * trips there. When corpus/calendar/manifest-100k.json exists, each sampled year line must hash to the value the full run
 * recorded, which ties this test to that run.
 * Tier: the plain Sūrya-Siddhānta ('ss'), the one calendar the generator computes now. The text tier's default (owner
 * decision 2026-10-08: the Sūrya-Siddhānta with Parameśvara's saṃskāra, correcting only the Moon and the node) gets its
 * own manifest after Stage B; these tests then gain a second tier.
 * Referees: the text's own integers and identities (SS 1.37-1.39, 1.55, 14.10), calendar arithmetic; no modern ephemeris.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const C = require('./scripts/calendar-100k.cjs');
const A = require('./ss-ahargana.js');
const P = require('./panchanga.js');
const K = require('./kala-dvara.js');
const UJJAYINI = { latitude: 23.1765, deshantara: 0 };
const TIER = 'ss';

const range = C.rangeOf(TIER);
const samples = C.sampleKs(range);
const built = new Map();
const year = (k) => { if (!built.has(k)) built.set(k, C.buildYear(k, TIER)); return built.get(k); };

test('the tier is named: the plain Sūrya-Siddhānta is built as "ss" ("classical" accepted); a missing or other tier is refused with the reason', () => {
  assert.deepEqual(Object.keys(C.TIERS), ['ss']);
  assert.equal(C.tierOf('ss').calendar, P); assert.equal(C.tierOf('classical').id, 'ss');
  assert.equal(path.relative(__dirname, C.manifestPath('ss')), path.join('corpus', 'calendar', 'manifest-100k.json'));
  for (const bad of [undefined, '', 'drik', 'toString', '__proto__', 'calibrated']) {
    assert.throws(() => C.tierOf(bad), (e) => e instanceof RangeError && /Parameśvara's saṃskāra/.test(e.message) && /Stage B/.test(e.message), String(bad));
  }
  assert.throws(() => C.buildYear(5127), RangeError, 'buildYear needs the tier');
  assert.throws(() => C.runShard(5127, 5127), RangeError, 'runShard needs the tier');
  assert.equal(year(5127).tier, 'ss');
});

test('the span: every Kali year whose [start, end) meets proleptic Gregorian −50000-01-01 … 50000-12-31 is −46,897 … 53,099 (99,997 years)', () => {
  assert.equal(range.kaliFrom, -46897); assert.equal(range.kaliTo, 53099);
  assert.equal(range.gregorianFrom, '-50000-01-01'); assert.equal(range.gregorianTo, '50000-12-31');
  const lo = K.kaliDayFromCivil({ calendar: 'gregorian', year: -50000, month: 1, day: 1 }), hi = K.kaliDayFromCivil({ calendar: 'gregorian', year: 50000, month: 12, day: 31 }) + 1;
  const first = year(range.kaliFrom), last = year(range.kaliTo);
  assert.ok(first.y.start <= lo && first.y.end > lo, 'the first year holds −50000-01-01');
  assert.ok(last.y.start < hi && last.y.end >= hi, 'the last year holds 50000-12-31');
  assert.equal(first.line.start.gregorian, '-50001-12-20'); assert.equal(A.yearOfKali(range.kaliTo + 1, P).start >= hi, true);
  // the text's sidereal year drifts against the Gregorian one, about a day in 61.5 years: Caitra opens in December at the
  // start of the span and in May at its end [measured]
  assert.equal(last.line.start.gregorian.slice(6, 8), '05');
});

test(`the invariants hold on ${samples.length} sampled years (every 1,000th Gregorian year, JDN 0, the Kali epoch, ±2^23 Kali days, 2026, 2028, the span's ends)`, { timeout: 120000 }, () => {
  assert.equal(samples.length, 109, '101 thousand-year marks, 8 more years, the span\'s ends coincide with two of the marks');
  for (const k of [range.kaliFrom, range.kaliTo, 5127, 5129]) assert.ok(samples.includes(k), `${k} is sampled`);
  let adhika = 0, kshaya = 0, n13 = 0, finalAdhika = 0;
  for (const k of samples) {
    const b = year(k);
    assert.deepEqual(C.checkYear(b), [], `Kali ${k}`);
    adhika += b.line.counts.adhika; kshaya += b.line.counts.kshaya; n13 += b.line.counts.months === 13; finalAdhika += b.y.months.at(-1).adhika;
    assert.equal(JSON.parse(b.text).k, k);
  }
  // the year after each end of the span and after 2028-29 starts exactly where it ends (invariant 2), and the saṃvatsara carries over
  for (const k of [range.kaliFrom, 5129, range.kaliTo - 1]) {
    const a = year(k), b = year(k + 1);
    assert.deepEqual(C.checkSequence(C.tailOf(a, null), C.headOf(b)), [], `${k} → ${k + 1}`);
  }
  assert.equal(year(5129).y.months.at(-1).name, 'Caitra'); assert.equal(year(5129).y.months.at(-1).adhika, true, '2028-29 ends with an adhika Caitra');
  assert.ok(Math.abs(adhika - kshaya - samples.length * C.ADHIKA_PER_YEAR) < 0.15 * samples.length, `adhika ${adhika} − kṣaya ${kshaya} on ${samples.length} years`);
  assert.ok(n13 > 0.3 * samples.length && n13 < 0.45 * samples.length && finalAdhika >= 1);
});

test('each sampled year\'s first day: the pañcāṅga at Ujjayinī ends, its vāra steps with the Kali day, its month is the year\'s, and the date converts back in both calendars', { timeout: 120000 }, () => {
  const N0 = Math.floor(year(samples[0]).y.start), v0 = K.varaOfKaliDay(N0).index;
  for (const k of samples) {
    const b = year(k), N = Math.floor(b.y.start) + 1;               // the first civil day whose sunrise is inside the year
    const p = P.panchanga(N, UJJAYINI);
    assert.ok(p.sunrise < p.sunset && p.sunset < p.nextSunrise && p.sunrise > b.y.start, `Kali ${k}: day order`);
    assert.equal(p.vara, K.varaOfKaliDay(N).name);
    assert.equal(((K.varaOfKaliDay(N).index - v0 - (N - N0)) % 7 + 7) % 7, 0, `Kali ${k}: vāra continuity`);
    for (const key of ['tithi', 'nakshatra', 'yoga', 'karana']) assert.ok(p[key].length >= 1 && p[key].every((x) => Number.isInteger(x.index)), `Kali ${k} ${key}`);
    const m = b.y.months.find((x) => x.start <= p.sunrise && p.sunrise < x.end);
    assert.equal(p.month.name, m.name, `Kali ${k}: lunarMonth and yearOfKali name the month alike`); assert.equal(p.month.adhika, m.adhika);
    for (const calendar of ['gregorian', 'julian']) assert.equal(K.kaliDayFromCivil({ calendar, ...K.civilFromKaliDay(N, calendar) }), N);
  }
});

test('the full run: when corpus/calendar/manifest-100k.json exists, every sampled year line hashes to the value it recorded, and the manifest carries no absolute path', { timeout: 120000 }, (t) => {
  const file = C.manifestPath(TIER);
  if (!fs.existsSync(file)) { t.skip('no manifest yet: run node scripts/calendar-100k.cjs --tier ss --write-manifest'); return; }
  const text = fs.readFileSync(file, 'utf8'), man = JSON.parse(text);
  assert.doesNotMatch(text, /(?:^|["\s(])(?:\/home\/|\/tmp\/|\/root\/|\/Users\/|[A-Za-z]:\\)/, 'no absolute path');
  // the manifest says which calendar it is, and that the text tier's default is not it
  assert.equal(man.tier, 'ss'); assert.equal(man.tierLabel, C.TIERS.ss.label);
  assert.match(man.tierNote, /Parameśvara's saṃskāra/); assert.match(man.tierNote, /Stage B/);
  assert.deepEqual(man.range, range);
  assert.equal(man.years, 99997); assert.equal(man.failures, 0);
  assert.equal(man.shards.reduce((s, x) => s + x.lines, 0), man.years);
  for (const s of man.shards) assert.equal(path.basename(s.file), s.file, 'shard names only');
  assert.ok(Math.abs(man.adhikaMinusKshaya - man.expectedByTextRate) <= 2, 'adhika − kṣaya at the text\'s rate');
  assert.deepEqual(Object.keys(man.sampleHashes).map(Number).sort((a, b) => a - b), samples);
  for (const k of samples) assert.equal(C.sha256(year(k).text), man.sampleHashes[k], `Kali ${k}: the year line is the one the full run wrote (node ${man.node} there, ${process.version} here)`);
});
