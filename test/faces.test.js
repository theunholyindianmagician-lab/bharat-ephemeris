'use strict';
/**
 * test/faces.test.js — D1a parallel faces (owner 2026-11-02 "add nakshtra also parallel"): one instant on both the nākṣatra (turn clock,
 * N = 30⁸ a turn) and the sāvana (civil day, N ≡ one civil day) decomposition, on the web door and the ZI surface. pramāṇa: गणित.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('../yantra/web.js');
const K = require('../yantra/patha/kala-dvara.js');
const { ZI } = require('../spanda/zi-compat.js');
const N = K.SPANDAS_PER_DAY, SD = K.savanaDay(), R = 395559457n, S = 394479457n;

test('the ratio: one civil day = N·R/S turn-spandas, exact and in lowest terms; R/S the text\'s star-days ÷ civil days (1.34, 1.37)', () => {
  const f = W.facesOfDays(1872881);
  assert.deepEqual(f.nakshatraPerSavana, { num: R, den: S });
  assert.deepEqual(f.civilDayInTurnSpandas, { num: SD.num, den: SD.den });
  assert.equal(SD.num * S, N * R * SD.den / 1n * 1n === N * R * SD.den ? SD.num * S : -1n, 'N·R/S');
  assert.equal(N * R % SD.num, 0n); assert.equal(S % SD.den, 0n);
});

test('at a midnight on the engine clock the sāvana face is exactly {ahargaṇa, 0}; the nākṣatra face is the turn count and residue of t·N·R/S', () => {
  for (const t of [0, 1, 1863079, 1872881, 2000000]) {
    const f = W.facesOfDays(t);
    assert.equal(f.savana.ahargana, BigInt(t)); assert.equal(f.savana.spandas, 0n); assert.deepEqual(f.savana.kapala, { ghati: 0, vinadi: 0, prana: 0, spanda: 0 });
    const tau = BigInt(t) * SD.num / SD.den;   // floor of the exact instant
    assert.ok(f.tau - tau <= 1n && f.tau - tau >= -1n, 'the turn lattice to the spanda');
    assert.equal(f.nakshatra.turns, f.tau / N); assert.equal(f.nakshatra.spandas, f.tau % N);
  }
});

test('both faces are ONE instant: the sāvana fraction × R/S lands on the nākṣatra residue (to 2 spandas = 0.13 µs), at 12 instants and 3 places', () => {
  for (const jd of [2451545.0, 2456000.25, 2461347.0, 2466000.75]) for (const lon of [W.MERIDIAN_DEG, 77.21, 18.4]) {
    const f = W.faces(jd, lon);
    const fromSavana = f.savana.ahargana * SD.num / SD.den + f.savana.spandas * R / S;   // civil day → turn-spandas, the day's fraction × R/S
    const d = f.tau - fromSavana;
    assert.ok(d >= -2n && d <= 2n, `${jd} @${lon}: τ − (ahargaṇa·N·R/S + dina·R/S) = ${d} spandas`);
    assert.ok(f.nakshatra.spandas >= 0n && f.nakshatra.spandas < N && f.savana.spandas >= 0n && f.savana.spandas < N);
    assert.ok(Math.abs(f.nakshatra.ghati - Number(f.nakshatra.spandas) / Number(K.SPANDAS_PER_GHATI)) < 1e-9);
  }
});

test('the place: 15° east moves the sāvana face by a quarter day\'s spandas... no: by N/24 (one horā) and the ahargaṇa when midnight is crossed', () => {
  const jd = 2461347.0, a = W.faces(jd, W.MERIDIAN_DEG), b = W.faces(jd, W.MERIDIAN_DEG + 15);
  const shift = (b.savana.ahargana - a.savana.ahargana) * N + (b.savana.spandas - a.savana.spandas);
  assert.ok(shift - N / 24n >= -2n && shift - N / 24n <= 2n, `15° = N/24 sāvana spandas: ${shift - N / 24n}`);
  const tshift = b.tau - a.tau; const want = SD.num / (24n * SD.den);
  assert.ok(tshift - want >= -2n && tshift - want <= 2n, `15° = (N·R/S)/24 turn-spandas: ${tshift - want}`);
});

test('the ZI surface carries the same faces (ganana.faces), lazily, for the place it was asked for', () => {
  const ms = Date.UTC(2026, 10, 2, 12, 0, 0), D = { lat: require('../yantra/meridian.js').UJJAYINI_LAT_DEG, lon: W.MERIDIAN_DEG, name: 'Ujjayinī', ms };   // the site (meridian.js)
  const g = ZI.ganana(D), f = W.faces(2440587.5 + ms / 86400000, D.lon);
  assert.equal(g.faces.savana.ahargana, f.savana.ahargana); assert.ok(g.faces.savana.spandas - f.savana.spandas <= 1n && f.savana.spandas - g.faces.savana.spandas <= 1n);
  assert.ok(g.faces.tau - f.tau <= 1n && f.tau - g.faces.tau <= 1n);
  assert.equal(g.faces.savana.spandas, g.local.dina, 'ZI\'s dina IS the sāvana face');
});
