'use strict';
/**
 * graha-ghadi.test.js — the graha clocks (Phase B STEP 1b): G1 the bhagana clock R = t·rev/Y of every graha, G2 one cut for every
 * clock, G3 Budha and Shukra as their shighroccas, G4 the own rising day, G5 the difference clocks, G6 the nine manas, G7 the pitr
 * face (पाठ) with M08 (मुख्य) beside it. The text's counts come from sphuta.js and ss-graha.js only; none is typed in the module.
 * pramana: गणित (tests).
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const GG = require('./graha-ghadi.js');
const KV = require('./kala-vibhaga.js');
const K = require('./kala-dvara.js');
const S = require('./sphuta.js');
const SK = require('./ss-kalpa.js');
const M = require('../meridian.js');

// the canon page instant (sangraha DECISIONS, Phase A record 764a7ba): Unix ms 1794262828223 carried to the engine's day by
// meridian.js alone (KALI_JD0, MERIDIAN_DEG), exactly; the Unix epoch is JD 2440587.5 = 4881175/2
const DAY_MS = 86400000n;
const qDec = (x) => { const s = String(x), neg = s.startsWith('-'), [i, f = ''] = s.replace('-', '').split('.'); const n = BigInt(i + f); return { num: neg ? -n : n, den: 10n ** BigInt(f.length) }; };
const whole = (num, den) => { assert.equal(num % den, 0n); return num / den; };
const canonT = () => { const k = qDec(M.KALI_JD0), m = qDec(M.MERIDIAN_DEG), u = { num: 4881175n, den: 2n };
  return { num: 1794262828223n + whole((u.num * k.den - k.num * u.den) * DAY_MS, u.den * k.den) + whole(m.num * DAY_MS, m.den * 360n), den: DAY_MS }; };
const num = (x) => Number(x.num) / Number(x.den);
const isV = (v) => v && typeof v === 'object' && 'value' in v && typeof v.sutra === 'string' && v.sutra && typeof v.pramana === 'string' && v.pramana && typeof v.source === 'string' && v.source;

test('[G1 G5] at the canon instant: the whole revolutions and remainders of the nine clocks; the tithi clock is exactly 63,422 lunations', () => {
  const g = GG.grahaGhadi(canonT());
  const want = { surya: [5127n, 0.568081], candra: [68549n, 0.574605], mangala: [2726n, 0.195012], budha: [21290n, 0.161189], guru: [432n, 0.306214],
    shukra: [8335n, 0.118295], shani: [173n, 0.966990], candrocca: [579n, 0.466231], rahu: [275n, 0.651888] };
  assert.deepEqual(Object.keys(g.bodies), Object.keys(want));
  for (const [k, [w, r]] of Object.entries(want)) {
    const v = g.bodies[k].revolutions.value;
    assert.equal(v.whole, w, `${k} whole revolutions`);
    assert.ok(Math.abs(num(v.r) - r) < 1e-6, `${k} remainder ${num(v.r)} vs ${r}`);
    assert.equal(v.R.num * v.r.den, (v.whole * v.r.den + v.r.num) * v.R.den, `${k}: R = whole + r, exact`);
  }
  assert.equal(g.tithi.value.whole, 63422n, 'lunations (Candra - Surya)');
  const L = g.tithi.value.R, C = g.bodies.candra.revolutions.value.R, Su = g.bodies.surya.revolutions.value.R;
  assert.equal(L.num * C.den * Su.den, (C.num * Su.den - Su.num * C.den) * L.den, 'the tithi clock is Candra - Surya, exact');
  assert.equal(g.tithi.value.tithis.whole, (30n * L.num) / L.den, '30 tithis a lunation');
  const Y = g.yoga.value.R; assert.equal(Y.num * C.den * Su.den, (C.num * Su.den + Su.num * C.den) * Y.den, 'the yoga clock is Candra + Surya');
});

test('[G4] own rising day (SS 1.34): Candra 24.84120 h, Mangala 23.96927 h, Guru 23.93998 h, Shani 23.93669 h', () => {
  const g = GG.grahaGhadi(canonT());
  const want = { candra: '24.84120', mangala: '23.96927', guru: '23.93998', shani: '23.93669' };
  for (const [k, h] of Object.entries(want)) {
    const d = g.bodies[k].ownDay;
    assert.ok(isV(d), k); assert.equal(d.value.hours.toFixed(5), h, k);
    const U = K.udayaCount('surya', g.bodies[k].rev.value);
    assert.equal(d.value.civilDays.num * U, S.YUGA_DAYS * d.value.civilDays.den, `${k}: one own day = Y/U civil days`);
  }
});

test('[G1] at t = 0 every graha stands at Mesha 0, the Moon\'s apogee at 90°, Rahu at 180°; Rahu\'s longitude falls as t grows', () => {
  const g0 = GG.grahaGhadi(0n);
  for (const k of ['surya', 'candra', 'mangala', 'budha', 'guru', 'shukra', 'shani']) assert.deepEqual(g0.bodies[k].longitude.value.exact, { num: 0n, den: 1n }, k);
  assert.deepEqual(g0.bodies.candrocca.longitude.value.exact, { num: 90n, den: 1n });
  assert.deepEqual(g0.bodies.rahu.longitude.value.exact, { num: 180n, den: 1n });
  const a = GG.grahaGhadi(1n).bodies.rahu.longitude.value.deg, b = GG.grahaGhadi(10n).bodies.rahu.longitude.value.deg;
  assert.ok(a < 180 && b < a, `Rahu 180 -> ${a} -> ${b}`);
  assert.ok(GG.grahaGhadi(1n).bodies.candrocca.longitude.value.deg > 90, 'the apogee runs forward');
});

test('[forbidden literals] none of the text\'s counts is typed in graha-ghadi.js (any grouping)', () => {
  const src = fs.readFileSync(path.join(__dirname, 'graha-ghadi.js'), 'utf8').replace(/(\d)[,_ ](?=\d)/g, '$1');
  for (const n of ['4320000', '57753336', '2296832', '17937060', '364220', '7022376', '146568', '488203', '232238', '1577917828', '1582237828'])
    assert.doesNotMatch(src, new RegExp(`(?<!\\d)${n}(?!\\d)`), n);
});

test('[G3] the Budha and Shukra rows are labelled shighrocca, and their mean longitude equals the Sun\'s', () => {
  for (const t of [canonT(), 0n, { num: 7n, den: 3n }]) {
    const g = GG.grahaGhadi(t);
    for (const k of ['budha', 'shukra']) {
      assert.equal(g.bodies[k].label, 'shighrocca', k); assert.match(g.bodies[k].revolutions.sutra + g.bodies[k].name, /shighrocca|शीघ्रोच्च/);
      assert.deepEqual(g.bodies[k].meanLongitude.value.exact, g.bodies.surya.longitude.value.exact, `${k} mean = the Sun's`);
    }
    assert.equal(g.bodies.mangala.label, undefined);
  }
});

test('[G7] the pitr face steps exactly at elongation 270°, and M08 (मुख्य) stands beside it', () => {
  const E = 10n ** 12n, before = GG.pitrFace({ num: 270n * E - 1n, den: E }), at = GG.pitrFace(270n);
  assert.equal(before.patha.value.ahoratra, -1n); assert.equal(before.patha.value.dinaRatri, 'ratri');
  assert.equal(at.patha.value.ahoratra, 0n); assert.equal(at.patha.value.dinaRatri, 'dina'); assert.deepEqual(at.patha.value.ghati, { num: 0n, den: 1n });
  const k = GG.pitrFace(360n * 63422n + 270n); assert.equal(k.patha.value.ahoratra, 63422n);
  assert.equal(GG.pitrFace(89n).patha.value.dinaRatri, 'dina', 'sunset at 90'); assert.equal(GG.pitrFace(90n).patha.value.dinaRatri, 'ratri');
  assert.equal(at.default, 'patha'); assert.equal(at.patha.tier, 'पाठ'); assert.equal(at.mukhya.tier, 'मुख्य');
  assert.ok(isV(at.patha) && isV(at.mukhya)); assert.match(at.mukhya.pramana, /M08/); assert.match(at.mukhya.pramana, /Pardeep Sehrawat/);
  assert.equal(at.mukhya.value.paksha, 'krishna'); assert.equal(at.mukhya.value.dinaRatri, 'dina', 'M08: krishna paksha = pitr day');
  assert.equal(GG.pitrFace(100n).mukhya.value.dinaRatri, 'ratri', 'M08: shukla paksha = pitr night');
  const g = GG.grahaGhadi(canonT());
  assert.ok(isV(g.pitr.patha) && isV(g.pitr.mukhya));
  const m = g.pitr.mukhya.value; assert.ok(m.ghati.num >= 0n && m.ghati.num < 30n * m.ghati.den, 'M08 ghati within the paksha (0..30)');
  assert.equal(m.ahoratra, g.manas.pitrya.value.whole, 'M08 ahoratra = the pitrya mana\'s whole units');
});

test('[G2 G6] one cut for every clock, and the nine manas at t', () => {
  const T = canonT(), g = GG.grahaGhadi(T);
  for (const [k, row] of Object.entries(g.bodies)) {
    const v = row.revolutions.value, p = row.longitude.value.exact;
    assert.deepEqual(row.cut, KV.vibhaga(v.r, { graha: true, place: { num: p.num, den: p.den * 360n } }), `${k}: the one cut`);
    for (const [ck, cv] of Object.entries(row.cut)) if (ck !== 'r') assert.ok(isV(cv), `${k}.${ck}`);
  }
  const mn = g.manas;
  assert.deepEqual(Object.keys(mn), ['savana', 'nakshatra', 'saura', 'candra', 'pitrya', 'barhaspatya', 'divya', 'prajapatya', 'brahma']);
  for (const [k, v] of Object.entries(mn)) assert.ok(isV(v), k);
  const R = (k) => g.bodies[k].revolutions.value.R, eq = (a, b) => a.num * b.den === b.num * a.den;
  assert.ok(eq(mn.savana.value.count, T));
  assert.ok(eq(mn.nakshatra.value.count, { num: T.num * S.RISINGS, den: T.den * S.YUGA_DAYS }), 'nakshatra = t·RISINGS/Y');
  const back = K.savanaFromNakshatra(mn.nakshatra.value.count.num); assert.ok(eq({ num: back.num, den: back.den * mn.nakshatra.value.count.den }, T), 'savanaFromNakshatra brings it back');
  assert.ok(eq(mn.saura.value.count, { num: 360n * R('surya').num, den: R('surya').den }));
  assert.ok(eq(mn.pitrya.value.count, g.tithi.value.R)); assert.equal(mn.pitrya.value.whole, 63422n);
  assert.ok(eq(mn.candra.value.count, { num: 30n * g.tithi.value.R.num, den: g.tithi.value.R.den }));
  assert.ok(eq(mn.barhaspatya.value.count, { num: 12n * R('guru').num, den: R('guru').den }));
  assert.ok(eq(mn.divya.value.count, R('surya'))); assert.equal(mn.divya.value.whole, 5127n);
  assert.equal(GG.grahaGhadi(0n).manas.brahma.value.yearsElapsed.num, SK.kalpaChronology(0).kalpaYearsElapsed, 'the kalpa\'s years at the Kali start (ss-kalpa)');
  assert.equal(mn.brahma.value.yearsElapsed.num / mn.brahma.value.yearsElapsed.den, SK.kalpaChronology(5127).kalpaYearsElapsed);
  assert.equal(mn.brahma.value.day, SK.K.CURRENT_BRAHMA_DAY); assert.equal(mn.prajapatya.value.manvantara, SK.K.CURRENT_MANVANTARA_INDEX);
  for (const k of ['surya', 'candra', 'mangala']) { assert.ok(isV(g.bodies[k].revolutions) && isV(g.bodies[k].longitude) && isV(g.bodies[k].ownDay)); }
});

test('[G2 as written] every clock: rashi floor(12 r), nakshatra floor(27 r); the place\'s rashi floor(12 p) and nakshatra floor(27 p) beside them (Candrocca and Rahu differ, flagged)', () => {
  const g = GG.grahaGhadi(canonT()), fl = (n, a, d) => Number((BigInt(n) * a) / d);
  for (const [k, row] of Object.entries(g.bodies)) {
    const r = row.revolutions.value.r, L = row.longitude.value.exact, c = row.cut;
    assert.equal(c.rashi.value, fl(12, r.num, r.den), `${k}: rashi = floor(12 r)`);
    assert.equal(c.nakshatra.value, fl(27, r.num, r.den), `${k}: nakshatra = floor(27 r)`);
    assert.equal(c.placeRashi.value, fl(12, L.num, 360n * L.den), `${k}: the place's rashi = floor(12 p), p = lambda/360`);
    assert.equal(c.placeNakshatra.value, fl(27, L.num, 360n * L.den), `${k}: the place's nakshatra = floor(27 p)`);
    assert.equal(c.placeRashi.flag !== undefined, k === 'candrocca' || k === 'rahu', `${k}: flagged only where p != r`);
  }
  const at = (k) => { const c = g.bodies[k].cut; return [c.rashi.value, c.nakshatra.value, c.placeRashi.value, c.placeNakshatra.value]; };
  assert.deepEqual(at('candrocca'), [5, 12, 8, 19], 'Candrocca (from 90 deg): r 0.466231 cuts to 5 and 12; its place 257.8434 deg is rashi 8, nakshatra 19');
  assert.deepEqual(at('rahu'), [7, 17, 10, 22], 'Rahu (from 180 deg, backward): r 0.651888 cuts to 7 and 17; its place 305.3203 deg is rashi 10, nakshatra 22');
  assert.deepEqual(at('surya'), [6, 15, 6, 15], 'Surya stood at Mesha 0: r 0.568081, the two agree');
});

test('[G1 by meaning] the years gone at the Kali start: SS 1.45-47 give 1,953,720,000 to the end of the Krta (ED:835-837); the Treta and the Dvapara (SS 1.17, ED:437-439) make 452 3/4 yugas', () => {
  const src = GG.grahaGhadi({ num: 0n, den: 1n }).bodies.rahu.longitude.source;
  assert.match(src, /SS 1\.45-47 \(1,953,720,000 years to the end of the Krta/);
  assert.match(src, /SS 1\.17 \(the Treta and the Dvapara, 3\/10 and 2\/10 of a yuga\)/);
  assert.match(src, /452 3\/4 yugas at the Kali start/);
  assert.doesNotMatch(src, /SS 1\.45-47 \(452 3\/4/, 'SS 1.45-47 do not state 452 3/4');
  const ed = fs.readFileSync(path.join(__dirname, 'editions/surya-siddhanta-full-edition.html'), 'utf8').split('\n');
  assert.match(ed[436], /id="v1-17"/); assert.match(ed[438], /युगस्य दशमो भागश्चतुस्त्रिद्व्येकसङ्गुणः/);
  assert.match(ed[834], /id="v1-47"/); assert.match(ed[836], /कृतस्यान्ते गता अमी/);
  const S = require('./sphuta.js'), G = require('./ss-graha.js');
  assert.equal(G.YEARS_GONE, 1953720000n + (3n + 2n) * S.REV.sun / 10n, 'YEARS_GONE = the end of the Krta + 3/10 + 2/10 of a yuga');
});
