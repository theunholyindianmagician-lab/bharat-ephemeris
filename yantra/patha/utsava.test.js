'use strict';
/*
 * utsava.test.js — saṅkrānti, ṣaḍaśītimukha, ayana and festival days (utsava.js). The SS parts are checked against the
 * verse numbers (corpus/surya-siddhanta/numbers.json, "plain"); the festival rules are common practice and are tested
 * only for being applied consistently, never against a printed calendar.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const U = require('./utsava.js');
const P = require('./panchanga.js');
const K = require('./kala-dvara.js');
const reg = JSON.parse(fs.readFileSync(path.join(__dirname, 'corpus', 'surya-siddhanta', 'numbers.json'), 'utf8'));
const edition = fs.readFileSync(path.join(__dirname, 'editions', 'surya-siddhanta-full-edition.html'), 'utf8');
const plain = (v, what) => reg.plain.find((x) => x.v === v && x.what.startsWith(what)).n;
const UJJAYINI = { latitude: 23.18, deshantara: 0 };
const day = (y, m, d) => K.kaliDayFromCivil({ calendar: 'gregorian', year: y, month: m, day: d });
const block = (id) => edition.match(new RegExp(`<article class="verse" id="${id}">([\\s\\S]*?)</article>`))[1];

test('SS 14.4-14.6 are one computation: Tulā 0° + k × 86° gives 14.5\'s four degrees, and 4 × 86 + 16 = 360', () => {
  const step = plain('14.4', 'span'), count = plain('14.4', 'number');
  const want = reg.plain.filter((x) => x.v === '14.5').map((x) => x.rashi * 30 + x.n);
  const got = Array.from({ length: count }, (_, k) => (180 + step * (k + 1)) % 360);
  assert.deepEqual(got, want);
  assert.equal(count * step + plain('14.6', 'remaining'), 360);
  assert.deepEqual(U.SHADASHITI.map((x) => x.longitude), want);
});

test('SS 4.1-4.3 and 14.11: the Sun\'s disc is 32′25″ and every saṅkrānti\'s puṇya is 16.4436 nāḍī each side', () => {
  const mean = plain('4.1', "Sun's disc") * (4320000 / 57753336) / plain('4.3', 'divisor');
  assert.ok(Math.abs(mean - 32.4137) < 1e-3);
  const exact = 6500 * 1577917828 / (57753336 * 10800);           // the true motion cancels between 4.2 and 14.11
  const s = U.sankrantis(day(2026, 1, 1), day(2027, 1, 1));
  assert.equal(s.length, 12);
  for (const x of s) {
    assert.ok(Math.abs(x.punya.halfNadis - exact) < 1e-6, `${x.rashi}: ${x.punya.halfNadis}`);
    assert.ok(Math.abs(x.punya.to - x.at - (x.at - x.punya.from)) < 1e-9);
  }
  assert.ok(s.some((x) => Math.abs(x.punya.discArcmin - mean) > 0.3), 'the disc itself does vary with the true motion');
});

test('SS 14.7-14.9: viṣuva at Meṣa and Tulā, ayana at Makara and Karka; the sky\'s solstice comes earlier by the ayanāṃśa', () => {
  const s = U.sankrantis(day(2026, 1, 1), day(2027, 1, 1));
  const kind = (r) => s.find((x) => x.rashi === r).kind;
  assert.equal(kind('Meṣa'), 'viṣuva'); assert.equal(kind('Tulā'), 'viṣuva');
  assert.match(kind('Makara'), /uttarāyaṇa/); assert.match(kind('Karka'), /dakṣiṇāyana/);
  const sky = U.cardinalInSky(day(2026, 1, 1), day(2027, 1, 1)).find((x) => x.sayana === 270);
  const mk = U.sankrantis(day(2026, 6, 1), day(2027, 6, 1)).find((x) => x.rashi === 'Makara');
  assert.ok(mk.at - sky.at > 20 && mk.at - sky.at < 26, `${(mk.at - sky.at).toFixed(1)} days`);
});

test('SS 14.6: the pitṛ days run from Kanyā 14° to Tulā 0°, sixteen days of the Sun', () => {
  const [w] = U.pitrDays(day(2026, 9, 1), day(2026, 11, 1));
  assert.ok(Math.abs(P.placesAt(w.from).sun - 164) < 1e-5 && Math.abs(P.placesAt(w.to).sun - 180) < 1e-5);
  assert.ok(w.to - w.from > 15.5 && w.to - w.from < 17.5);
});

test('the corrected verses stay corrected: 14.5 reads animiṣa, 14.11 takes the disc and not a sign of 1800′', () => {
  const b5 = block('v14-05'), b11 = block('v14-11').replace(/<p><span class="lbl decode fix">[\s\S]*?<\/p>/g, '');
  assert.match(b5, /द्वाविंशेऽनिमिषस्य/);
  assert.doesNotMatch(b5.replace(/<p><span class="lbl decode fix">[\s\S]*?<\/p>/g, ''), /text: nimiṣa/);
  assert.doesNotMatch(b11, /1800′/);
  assert.match(b11, /32′ 24\.8″/);
});

test('2026 at Ujjayinī: each rule falls once, in its month, with its tithi in its window unless flagged', () => {
  const t1 = day(2026, 1, 1), t2 = day(2027, 1, 1);
  const fs_ = U.festivals(t1, t2, UJJAYINI);
  const ids = fs_.map((f) => f.id);
  for (const r of U.RULES) assert.equal(ids.filter((x) => x === r.id).length, 1, r.id);
  for (const f of fs_) {
    assert.match(f.status, /unverified/);
    if (!f.tithi || f.fallback) continue;
    const idx = (f.paksha === 'kṛṣṇa' ? 15 : 0) + f.tithi;
    const at = f.kala === 'sunrise' || f.kala === 'candrodaya' ? f.window[0] : (Math.max(f.window[0], f.tithiSpan.start) + Math.min(f.window[1], f.tithiSpan.end)) / 2;
    assert.equal(P.limbsAt(at).tithi, idx, `${f.id}: tithi ${idx} in its ${f.kala}`);
    const m = P.lunarMonth(at);
    assert.equal(m.adhika, false, `${f.id} is not in an adhika month`);
    assert.ok(f.month.startsWith(m.name), `${f.id}: ${m.name}`);
  }
  const by = (id) => fs_.find((f) => f.id === id).N;
  assert.equal(by('holi'), by('holika-dahana') + 1);
  assert.ok(by('ghatasthapana') < by('durga-ashtami') && by('durga-ashtami') < by('vijaya-dashami'));
  assert.ok(by('dhanteras') < by('dipavali') && by('dipavali') < by('bhratri-dvitiya'));
});
