'use strict';
/**
 * kala-vibhaga.test.js — the one cut of any cycle (Phase B STEP 1a): K2 prahara, K4 our ghanta:minute:second from sunrise, K5 the
 * equal muhurta, K7 ghati·vinadi·prana, K8 vipala, K9 the nava digits, K3 the day's yama (Bhagavata 3.11.8, 3.11.10), every value
 * {value, sutra, pramana, source}; and the Bhagavata 3.11 corpus file, byte-identical to the website's (its sha256 is pinned here;
 * the website's folder is never read). pramana: गणित (tests).
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), vm = require('node:vm');
const KV = require('./kala-vibhaga.js');
const K = require('./kala-dvara.js');
const M = require('../meridian.js');
const W = require('../web.js');

// The canon page instant (sangraha DECISIONS, Phase A record 764a7ba): Unix ms 1794262828223, carried to the engine's day (civil days
// since midnight at Lanka on the D13 line) by meridian.js alone, exactly. The Unix epoch is JD 2440587.5 = 4881175/2.
const DAY_MS = 86400000n;
const qDec = (x) => { const s = String(x), neg = s.startsWith('-'), [i, f = ''] = s.replace('-', '').split('.'); const n = BigInt(i + f); return { num: neg ? -n : n, den: 10n ** BigInt(f.length) }; };
const whole = (num, den) => { assert.equal(num % den, 0n, `${num}/${den} is a whole number of ms`); return num / den; };
function pageDay() {
  const k = qDec(M.KALI_JD0), m = qDec(M.MERIDIAN_DEG), u = { num: 4881175n, den: 2n };
  const ms = 1794262828223n + whole((u.num * k.den - k.num * u.den) * DAY_MS, u.den * k.den) + whole(m.num * DAY_MS, m.den * 360n);
  return { days: ms / DAY_MS, r: { num: ms % DAY_MS, den: DAY_MS } };
}
const JD_0621 = 2461212.5;                         // 2026-06-21 0h UT
const LAT = M.UJJAYINI_LAT_DEG, LON = M.MERIDIAN_DEG;
const isV = (v) => v && typeof v === 'object' && 'value' in v && typeof v.sutra === 'string' && v.sutra && typeof v.pramana === 'string' && v.pramana && typeof v.source === 'string' && v.source;
const DEVA_DIGIT = /[\u0966-\u096F]/;

test('[K2 K4 K5 K7 K8 K9] at the canon page instant the day fraction cuts to the canon\'s digits, and K7 equals facesOfDays savana', () => {
  const { days, r } = pageDay();
  assert.equal(days, 1872889n);
  const c = KV.vibhaga(r);
  assert.deepEqual(c.nava.value, [0, 0, 3, 1, 5, 5, 3, 1]);
  assert.equal(c.ghanta.value, 3);
  assert.equal(c.ghanta.value, 12 * c.nava.value[0] + 4 * c.nava.value[1] + c.nava.value[2], 'ghanta 3 = 12·0 + 4·0 + 3');
  assert.equal(c.nava.check.holds, true);
  assert.equal(c.minute.value, 23); assert.equal(c.second.value, 32);
  assert.equal(c.prahara.value, 2); assert.equal(c.muhurta.value, 5);
  assert.equal(c.ghati.value, 8); assert.equal(c.vinadi.value, 28); assert.equal(c.prana.value, 5); assert.equal(c.vipala.value, 51);
  const f = W.facesOfDays(Number(days) + Number(r.num) / Number(r.den));      // the savana face: from midnight at the D13 meridian
  assert.deepEqual([f.savana.kapala.ghati, f.savana.kapala.vinadi, f.savana.kapala.prana], [c.ghati.value, c.vinadi.value, c.prana.value]);
  assert.deepEqual(c.r.value, { num: r.num / 1n, den: r.den }, 'r is carried exactly (already in lowest terms)');
});

test('[K9] the ghanta identity floor(24 r) = 12·d2 + 4·d3 + d4 holds for 200,000 random exact rationals (0 mismatches)', () => {
  let s = 0x9e3779b97f4a7c15n; const MASK = (1n << 64n) - 1n;
  const next = () => { s ^= (s << 13n) & MASK; s ^= s >> 7n; s ^= (s << 17n) & MASK; return s; };   // xorshift64, a fixed seed
  let bad = 0;
  for (let i = 0; i < 200000; i++) {
    const den = (next() & ((1n << 53n) - 1n)) + 1n, num = next() % den;
    const c = KV.vibhaga({ num, den }), d = c.nava.value;
    if ((24n * num) / den !== BigInt(12 * d[0] + 4 * d[1] + d[2]) || c.ghanta.value !== 12 * d[0] + 4 * d[1] + d[2]) bad += 1;
  }
  assert.equal(bad, 0, `${bad} mismatches`);
});

test('[edges] r = 0 gives prahara 1, muhurta 1, every digit 0; r = 7/8 gives prahara 8; r = (den-1)/den gives prahara 8, muhurta 30, ghati 59, vipala 59', () => {
  const z = KV.vibhaga({ num: 0n, den: 1n });
  assert.equal(z.prahara.value, 1); assert.equal(z.muhurta.value, 1);
  assert.deepEqual(z.nava.value, [0, 0, 0, 0, 0, 0, 0, 0]);
  for (const k of ['ghanta', 'minute', 'second', 'ghati', 'vinadi', 'prana', 'vipala']) assert.equal(z[k].value, 0, k);
  assert.equal(KV.vibhaga({ num: 7n, den: 8n }).prahara.value, 8);
  for (const den of [DAY_MS, K.SPANDAS_PER_DAY]) {
    const e = KV.vibhaga({ num: den - 1n, den });
    assert.equal(e.prahara.value, 8); assert.equal(e.muhurta.value, 30); assert.equal(e.ghati.value, 59); assert.equal(e.vipala.value, 59);
  }
  assert.throws(() => KV.vibhaga({ num: 1n, den: 1n }), RangeError, 'r = 1 is the next cycle');
  assert.throws(() => KV.vibhaga({ num: -1n, den: 3n }), RangeError);
});

test('[K3] yama: four by day and four by night; yama 4 ends at sunset, yama 8 at the next sunrise; a day yama on 2026-06-21 at the site is 3 h 22.0 min; a polar day returns null with the reason', () => {
  const s = { num: 7n, den: 12n }, eps = { num: 7n * 1000000n - 1n, den: 12n * 1000000n };
  const y = KV.yama({ num: 1n, den: 10n }, 0n, s, 1n);
  assert.equal(y.list.length, 8);
  assert.deepEqual(y.list[3].end, s, 'yama 4 ends at sunset');
  assert.deepEqual(y.list[7].end, { num: 1n, den: 1n }, 'yama 8 ends at the next sunrise');
  assert.equal(KV.yama(0n, 0n, s, 1n).value, 1);
  assert.equal(KV.yama(eps, 0n, s, 1n).value, 4, 'just before sunset: yama 4');
  assert.equal(KV.yama(s, 0n, s, 1n).value, 5, 'at sunset: yama 5');
  assert.equal(KV.yama({ num: 999999n, den: 1000000n }, 0n, s, 1n).value, 8, 'just before the next sunrise: yama 8');
  assert.throws(() => KV.yama(1n, 0n, s, 1n), RangeError, 'the next sunrise opens the next day');
  const jd = JD_0621 + 7 / 24, c = W.civilDay(jd, LAT, LON);
  assert.equal(c.sunriseRule, 'patha');
  const d = KV.yama(W.daysOfJd(jd), c.sunrise, c.sunset, c.nextSunrise), first = d.list[0];
  const min = (Number(first.end.num) / Number(first.end.den) - Number(first.start.num) / Number(first.start.den)) * 1440;
  assert.equal(`${Math.floor(min / 60)} h ${(min - 60 * Math.floor(min / 60)).toFixed(1)} min`, '3 h 22.0 min');
  assert.equal(d.part, 'day'); assert.equal(d.tier, 'पाठ');
  const p = W.civilDay(jd, 80, LON);
  assert.equal(p.polar, true);
  const n = KV.yama(W.daysOfJd(jd), p.sunrise, p.sunset, p.nextSunrise);
  assert.equal(n.value, null); assert.match(n.reason, /polar/);
  assert.match(n.words, /षड्यामः सप्त वा/, 'the text\'s words are printed, no number taken from them');
});

test('[labels] every value is {value, sutra, pramana, source}, sutras in ASCII digits; prana says SS 1.11, vipala says P1; prahara is मुख्य', () => {
  const c = KV.vibhaga({ num: 1n, den: 3n }), y = KV.yama({ num: 1n, den: 10n }, 0n, { num: 1n, den: 2n }, 1n);
  for (const [k, v] of Object.entries(c)) { if (k === 'r') continue; assert.ok(isV(v), k); assert.doesNotMatch(v.sutra, DEVA_DIGIT, k); }
  assert.ok(isV(y)); assert.doesNotMatch(y.sutra, DEVA_DIGIT);
  assert.match(`${c.prana.sutra} ${c.prana.source}`, /SS 1\.11/);
  assert.match(`${c.vipala.sutra} ${c.vipala.source}`, /P1/);
  assert.equal(c.prahara.tier, 'मुख्य');
  const g = KV.vibhaga({ num: 1n, den: 3n }, { graha: true });
  assert.equal(g.rashi.value, 4); assert.equal(g.nakshatra.value, 9); assert.ok(isV(g.rashi) && isV(g.nakshatra));
  assert.equal(c.rashi, undefined, 'the rashi and nakshatra cuts only for a graha\'s cycle');
});

test('[Bhagavata 3.11] the corpus file is the website\'s, byte for byte (sha256 pinned); time-units.json\'s muhurta and prahara entries cite it, their ids unchanged', () => {
  const file = path.join(__dirname, 'corpus/sources/bhagavata-3-11.json');
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'), 'c96bfca28578f53f34328f202054949c9e01d64081c32c1e28a290375d035cde');
  const B = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.match(B.source, /vedabase/); assert.deepEqual(B.verses.map((v) => v.id), ['3.11.4', '3.11.5', '3.11.6', '3.11.7', '3.11.8', '3.11.10']);
  const TU = JSON.parse(fs.readFileSync(path.join(__dirname, 'corpus/sources/time-units.json'), 'utf8'));
  assert.equal(TU.sources.Bhagavata.file, 'corpus/sources/bhagavata-3-11.json');
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  for (const id of ['muhurta', 'prahara']) {
    const u = TU.units.find((x) => x.id === id), cites = u.attestations.filter((a) => a.source === 'Bhagavata');
    assert.ok(cites.length >= 1, `${id} cites the Bhagavata`);
    for (const a of cites) for (const qt of a.quote) {
      const m = /^corpus\/sources\/bhagavata-3-11\.json:(\d+)$/.exec(qt.from); assert.ok(m, qt.from);
      assert.ok(lines[Number(m[1]) - 1].includes(qt.sa), `${qt.from} holds «${qt.sa}»`);
    }
  }
  const mu = TU.units.find((x) => x.id === 'muhurta').attestations.find((a) => a.source === 'Bhagavata' && a.states);
  assert.deepEqual(mu.states, { unit: 'muhurta', equals: 2, of: 'nadika' }, 'te dve muhurtah: two nadika');
});

test('[module] no dependencies, a browser global window.KalaVibhaga, no trigonometry', () => {
  const src = fs.readFileSync(path.join(__dirname, 'kala-vibhaga.js'), 'utf8');
  assert.doesNotMatch(src, /\brequire\s*\(/); assert.doesNotMatch(src, /Math\.(tan|PI|sin|cos)\b/);
  const ctx = {}; vm.runInNewContext(src, ctx);
  assert.equal(typeof ctx.KalaVibhaga.vibhaga, 'function');
  assert.equal(ctx.KalaVibhaga.vibhaga({ num: 1n, den: 2n }).prahara.value, 5);
});

test('[G2 as written] rashi = floor(12 r), nakshatra = floor(27 r); a place p given puts its rashi floor(12 p) and nakshatra floor(27 p) beside them, labelled, flagged where p != r', () => {
  const r = { num: 1n, den: 3n }, g = KV.vibhaga(r, { graha: true, place: { num: 3n, den: 4n } });   // a cycle that started at 150 deg: p = 5/12 + 1/3 = 3/4
  assert.deepEqual([g.rashi.value, g.nakshatra.value], [4, 9], 'G2 cuts r, not p');
  assert.deepEqual([g.placeRashi.value, g.placeNakshatra.value], [9, 20], 'the place stands in rashi 9 (Makara), nakshatra 20');
  for (const k of ['rashi', 'nakshatra', 'placeRashi', 'placeNakshatra']) { assert.ok(isV(g[k]), k); assert.doesNotMatch(g[k].sutra, DEVA_DIGIT, k); }
  assert.match(g.rashi.sutra, /floor\(12 r\)/); assert.match(g.nakshatra.sutra, /floor\(27 r\)/);
  assert.match(g.placeRashi.sutra, /floor\(12 p\)/); assert.match(g.placeNakshatra.sutra, /floor\(27 p\)/);
  assert.match(g.placeRashi.source, /SS 1\.28/); assert.match(g.placeNakshatra.source, /SS 2\.64/);
  assert.equal(g.rashi.pramana, KV.PRAMANA.G2); assert.equal(g.placeRashi.pramana, 'पाठ + गणित');
  assert.equal(g.placeRashi.beside, 'rashi'); assert.equal(g.placeNakshatra.beside, 'nakshatra');
  assert.match(g.placeRashi.flag, /owner/); assert.match(g.placeNakshatra.flag, /owner/);
  const same = KV.vibhaga(r, { graha: true, place: r });
  assert.deepEqual([same.rashi.value, same.placeRashi.value, same.nakshatra.value, same.placeNakshatra.value], [4, 4, 9, 9], 'p = r: the two agree');
  assert.equal(same.placeRashi.flag, undefined, 'no flag where p = r');
  const none = KV.vibhaga(r, { graha: true });
  assert.equal(none.placeRashi, undefined, 'no place given: no place cut'); assert.equal(none.placeNakshatra, undefined);
});

test('[K7 by meaning] SS 1.12 names the nakshatra ahoratra (ED:377-379); the civil day takes the same sixty-fold cut, kala-dvara\'s savana calibration', () => {
  const src = KV.vibhaga({ num: 1n, den: 3n }).ghati.source;
  assert.match(src, /SS 1\.12 \(60 nadika the nakshatra ahoratra/);
  assert.doesNotMatch(src, /60 nadika the ahoratra/, 'SS 1.12 is never quoted as the bare ahoratra');
  assert.match(src, /civil day/); assert.match(src, /'savana' calibration/);
  const ed = fs.readFileSync(path.join(__dirname, 'editions/surya-siddhanta-full-edition.html'), 'utf8').split('\n');
  assert.match(ed[364], /id="v1-11"/); assert.match(ed[366], /षड्भिः प्राणैर्विनाडी स्यात्तत्षष्ट्या नाडिका स्मृता/);
  assert.match(ed[376], /id="v1-12"/); assert.match(ed[378], /नाडीषष्ट्या तु नाक्षत्रं अहोरात्रं प्रकीर्तितम्/);
});
