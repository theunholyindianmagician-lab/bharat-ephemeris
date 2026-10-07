'use strict';
/*
 * ss-udaya.test.js — the Sūrya-Siddhānta's rising-times, lagna, kālāṃśa and first crescent (ss-udaya.js), checked against
 * the text's own statements, against its own internal identities, and against the sphere (only to measure how far the
 * text's arithmetic is from it — the sphere is not used to compute anything in the module).
 */
const assert = require('node:assert/strict');
const { test } = require('node:test');
const U = require('./ss-udaya.js');
const P = require('./panchanga.js');
const Ut = require('./utsava.js');
const K = require('./kala-dvara.js');
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const mod = (a, m) => ((a % m) + m) % m;
const EPS = Math.asin(1397 / 3438);                                         // the text's greatest declination, for the sphere comparisons
const UJJAIN = { latitude: 23.18, deshantara: 0.05 };

test('3.42-3.45: from 1397 the Laṅkā risings are 3.44\'s 1670, 1795, 1935 to within an asu; any place\'s twelve add to the turn', () => {
  const l = U.lankaRisings();
  [1670, 1795, 1935].forEach((v, i) => assert.ok(Math.abs(l[i] - v) < 1.5, `${v} vs ${l[i].toFixed(2)}`));
  assert.ok(Math.abs(l[0] + l[1] + l[2] - 5400) < 1e-9);
  for (const lat of [0, 12, 23.18, 28.6]) {
    const rs = U.risings(U.palabhaOf(lat));
    assert.ok(Math.abs(rs.reduce((a, b) => a + b) - 21600) < 1e-9, 'a turn is 21,600 asus');
    for (let i = 0; i < 6; i++) assert.equal(rs[i], rs[11 - i], '3.45: Tulā… Mīna are Meṣa… Kanyā reversed');
    if (lat > 0) assert.ok(rs[0] < l[0] && rs[5] > l[0], 'north of Laṅkā Meṣa rises faster and Kanyā slower');
  }
  assert.deepEqual(U.risings(0, { stated: true }).slice(0, 6), [1670, 1795, 1935, 1935, 1795, 1670]);
});

test('2.60-2.62: the cara by the table is the sphere\'s ascensional difference to within an asu', () => {
  for (const lat of [10, 23.18, 35]) {
    const pb = U.palabhaOf(lat);
    assert.ok(Math.abs(pb - 12 * Math.tan(lat * D2R)) < 0.01, 'palabhā = 12 tan φ by the table');
    for (let lam = 0; lam < 360; lam += 7.5) {
      const d = Math.asin(Math.sin(lam * D2R) * Math.sin(EPS));
      const exact = Math.asin(Math.tan(lat * D2R) * Math.tan(d)) * R2D * 60;
      assert.ok(Math.abs(U.caraAsus(lam, pb) - exact) < 1, `φ ${lat}, λ ${lam}`);
    }
  }
  assert.ok(Math.abs(U.halfDay(90, U.palabhaOf(23.18)) / 360 - 16.83) < 0.01, 'Ujjain\'s longest half-day ≈ 16.83 ghaṭīs: 15 + asin(tan φ tan ε) in asus');
});

test('3.46-3.50: the literal lagna equals the ascension rule; at sunrise the lagna is the Sun; 3.50 adds up', () => {
  const rs = U.risings(U.palabhaOf(23.18));
  for (const sun of [3, 47.5, 118, 181, 266.6, 359]) {
    assert.ok(Math.abs(mod(U.lagna(sun, 0, rs) - sun + 180, 360) - 180) < 1e-9, 'sunrise');
    for (const since of [100, 3000, 9000, 15000, 21000]) {
      const lit = U.lagna(sun, since, rs), asc = U.longitudeOfAscension(U.ascension(sun, rs) + since, rs);
      assert.ok(Math.abs(mod(lit - asc + 180, 360) - 180) < 1e-9);
      assert.ok(Math.abs(U.intervalAsus(sun, lit, rs) - since) < 1e-6, '3.50 gives back the asus');
    }
  }
});

test('the text\'s lagna against the sphere: within 0.4° at Laṅkā and 1.1° at Ujjayinī — its linear interpolation within a sign', () => {
  const worst = (lat) => {
    const pb = U.palabhaOf(lat), phi = lat * D2R; let mx = 0, mxMC = 0;
    for (let r = 0; r < 360; r += 0.5) {
      const ramc = r * D2R;
      const asc = mod(Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(EPS) + Math.tan(phi) * Math.sin(EPS))) * R2D, 360);
      const mc = mod(Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(EPS)) * R2D, 360);
      for (const sun of [15, 100, 200, 290]) mx = Math.max(mx, Math.abs(mod(U.lagnaFromMeridian(sun, r * 60, pb) - asc + 180, 360) - 180));
      mxMC = Math.max(mxMC, Math.abs(mod(U.madhyaLagna(r * 60) - mc + 180, 360) - 180));
    }
    return [mx, mxMC];
  };
  const [l0, m0] = worst(0), [l23] = worst(23.18);
  assert.ok(l0 < 0.4 && m0 < 0.4 && l23 < 1.1, `Laṅkā ${l0.toFixed(3)}°, MC ${m0.toFixed(3)}°, Ujjayinī ${l23.toFixed(3)}°`);
  assert.ok(l23 > 0.5, 'and the difference is real, not rounding');
  // through the pañcāṅga: the same instant, both methods
  const t = K.kaliDayFromCivil({ calendar: 'gregorian', year: 2026, month: 4, day: 10 }) + 0.3;
  const a = P.lagnaAt(t, UJJAIN), b = P.lagnaAt(t, UJJAIN, { lagna: 'text' });
  assert.equal(b.method, 'SS 3.42-3.48');
  assert.ok(Math.abs(mod(a.longitude - b.longitude + 180, 360) - 180) < 1.1);
});

test('7.8-7.10 at the horizon: a northern latitude sets later (west +) and rises earlier (east −); āyana by the declination of λ + 90°', () => {
  const pb = U.palabhaOf(23.18);
  const w = U.drkkarma(100, 240, pb, 'west'), e = U.drkkarma(100, 240, pb, 'east');
  assert.ok(w.aksaArcmin > 0 && e.aksaArcmin < 0 && Math.abs(w.aksaArcmin + e.aksaArcmin) < 1e-12);
  assert.ok(Math.abs(w.aksaArcmin - 240 * pb / 12) < 1e-12);
  // λ = 0: λ + 90° is Karka, declination north; a northern latitude is "alike" → subtract (7.10)
  assert.ok(U.drkkarma(0, 240, pb, 'west').ayanaArcmin < 0 && U.drkkarma(180, 240, pb, 'west').ayanaArcmin > 0);
  assert.ok(Math.abs(U.drkkarma(0, 240, pb, 'west').ayanaArcmin + 240 * 24 / 60) < 0.2, '240′ × 24° = 5760″ = 96′');
});

test('10.1-10.4: candra-darśana in 2026 at Ujjayinī — after each amāvāsyā, a first evening with ≥ 12 kālāṃśa, within three', () => {
  const t0 = K.kaliDayFromCivil({ calendar: 'gregorian', year: 2026, month: 1, day: 1 });
  const all = Ut.candraDarshana(t0, t0 + 365, UJJAIN);
  assert.ok(all.length >= 12);
  for (const c of all) {
    assert.ok(c.first, `a first evening after ${c.amavasya}`);
    assert.ok(c.first.kalamsa >= 12 && c.first.hoursAfterConjunction > 0 && c.first.hoursAfterConjunction < 72);
    const before = c.evenings.filter((e) => !e.visible);
    for (const b of before) assert.ok(b.kalamsa < 12);
    for (let i = 1; i < c.evenings.length; i++) {
      const g = c.evenings[i].kalamsa - c.evenings[i - 1].kalamsa;
      assert.ok(g > 7 && g < 17, `kālāṃśa grows by a day\'s elongation in rising-time: ${g.toFixed(2)}`);
    }
    // 10.4: the Moon sets after the Sun by the iterated asus — a little more than the first estimate (the Moon runs ahead)
    assert.ok(c.first.moonset > c.first.sunset && c.first.moonsetAfterSunsetGhati * 6 >= c.first.kalamsa);
  }
  const hours = all.map((c) => c.first.hoursAfterConjunction);
  assert.ok(Math.min(...hours) > 20 && Math.max(...hours) < 60, `first sighting ${Math.min(...hours).toFixed(1)}–${Math.max(...hours).toFixed(1)} h after the conjunction`);
});
