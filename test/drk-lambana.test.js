'use strict';
/**
 * test/drk-lambana.test.js — the graha from the surface (yantra/drk-lambana.js): the geometry's limits, the three distance laws,
 * the owner's audit instant (2026-10-30 23:21:37 IST, Ujjain: HP 59.80′, lambana +55.26′ by his standalone), and the doors.
 * pramāṇa: गणित (limits that must hold on any sphere) · दृक् (the audit numbers) — computation, not prediction.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const DL = require('../yantra/drk-lambana.js');
const W = require('../yantra/web.js');
const { ZI } = require('../spanda/zi-compat.js');

// REFEREE: the coordinate the owner's standalone audit computed its referee values at (HP 59.80′, lambana +55.26′) — the referee's, not the
// site; this repository cannot recompute that referee, so input and referee stay together (R5). UJJ: the site, for the tests that compare live.
const REFEREE = { lat: 23.1765, lon: 75.7885 }, UJJ = { lat: require('../yantra/meridian.js').UJJAYINI_LAT_DEG, lon: require('../yantra/meridian.js').MERIDIAN_DEG }, ms = Date.UTC(2026, 9, 30, 17, 51, 37), jd = ms / 86400000 + 2440587.5, t = W.daysOfJd(jd);

test('the audit instant: HP and the lambana agree with the standalone to 0.2′ on the area law; the two text laws are named and larger', () => {
  const a = DL.topocentric(t, REFEREE.lat, REFEREE.lon, 'moon');
  assert.equal(a.distanceLaw, 'area');
  assert.ok(Math.abs(a.horizontalParallaxArcmin - 59.80) < 0.2, `HP ${a.horizontalParallaxArcmin}`);
  assert.ok(Math.abs(a.lambanaArcmin - 55.26) < 0.2, `lambana ${a.lambanaArcmin}`);
  assert.ok(a.altitudeDeg > 19 && a.altitudeDeg < 22 && a.hourAngleDeg < -70, 'the Moon low in the east');
  for (const law of ['text-linear', 'karna']) { const x = DL.topocentric(t, REFEREE.lat, REFEREE.lon, 'moon', { distanceLaw: law }); assert.equal(x.distanceLaw, law); assert.ok(x.horizontalParallaxArcmin > 61 && x.horizontalParallaxArcmin < 64, `${law}: ${x.horizontalParallaxArcmin}`); }
  assert.ok(Math.abs(DL.TEXT_MEAN_DISTANCE - 64.46) < 0.01 && Math.abs(DL.MOON_MEAN_MOTION - 13.17635) < 1e-4);
});

test('limits on the sphere: near the zenith the shift is tiny, never above HP·sec β; the Sun\'s HP ≈ 8.8″', () => {
  let hi = null, lo = null;
  for (let d = 0; d < 30; d += 1 / 48) { const x = DL.topocentric(t + d, UJJ.lat, UJJ.lon); if (!hi || x.altitudeDeg > hi.altitudeDeg) hi = x; if (!lo || Math.abs(x.altitudeDeg) < Math.abs(lo.altitudeDeg)) lo = x; }
  assert.ok(hi.altitudeDeg > 85 && Math.abs(hi.lambanaArcmin) < 2, `zenith: alt ${hi.altitudeDeg}, lambana ${hi.lambanaArcmin}`);
  assert.ok(Math.abs(lo.lambanaArcmin) <= lo.horizontalParallaxArcmin / Math.cos(lo.geocentric.lat * Math.PI / 180) + 0.5, 'at the horizon the shift is at most HP·sec β');
  for (let d = 0; d < 30; d += 0.7) { const x = DL.topocentric(t + d, UJJ.lat, UJJ.lon); assert.ok(Math.hypot(x.lambanaArcmin * Math.cos(x.geocentric.lat * Math.PI / 180), x.natiArcmin) <= x.horizontalParallaxArcmin * 1.01); }
  const s = DL.topocentric(t, UJJ.lat, UJJ.lon, 'sun'); assert.ok(Math.abs(s.horizontalParallaxArcmin * 60 - 8.79) < 0.05);
});

test('the doors: web.topocentric and ZI.lambana serve the same place and the same shift in every ZI frame (owner D23a(2): a frame never moves a graha)', () => {
  const w = W.topocentric(jd, UJJ.lat, UJJ.lon), off = (a, b) => Math.abs((((a - b) % 360) + 540) % 360 - 180);
  for (const f of ['udaya-bija', 'patha']) {
    const was = ZI.frame; ZI.frame = f;
    try {
      const z = ZI.lambana(ZI.fromMs(ms), UJJ);
      assert.ok(Math.abs(ZI.toDeg(z.lambana) * 60 - w.lambanaArcmin) < 1e-6 && Math.abs(ZI.toDeg(z.nati) * 60 - w.natiArcmin) < 1e-6, `${f}: the shift`);
      assert.ok(off(ZI.toDeg(z.geo.sp), w.geocentric.lon) < 1e-6 && off(ZI.toDeg(z.sp), w.lon) < 1e-6, `${f}: ZI's geocentric and topocentric Moon are the web door's (${ZI.toDeg(z.geo.sp)} vs ${w.geocentric.lon})`);
      assert.equal(z.law, 'area'); assert.ok(z.alt > 19 && z.alt < 22);
    } finally { ZI.frame = was; }
  }
});
