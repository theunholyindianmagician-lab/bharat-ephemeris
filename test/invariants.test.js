'use strict';
/**
 * test/invariants.test.js — भौतिक द्वारपाल: the laws of the sky the engine must never break, checked on its own output at many
 * instants. Not accuracy (that is tulana/ against a referee) — consistency: a result that breaks one of these is wrong whatever
 * any referee says. Owner, 2026-10-31 (from the standalone's "physical invariant gate").
 * pramāṇa: गणित (identities on the sphere and the lattice) · पाठ (SS 2.47–51 the true motion is the derivative of the true place;
 * 3.1–3.8 the noon shadow is north or south, never sideways; SS 1.15–1.16, 14.x the amānta month holds 0, 1 or 2 saṅkrāntis).
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('../yantra/web.js');
const DL = require('../yantra/drk-lambana.js');
const DU = require('../yantra/drk-udaya.js');
const RKS = require('../yantra/rahu-ketu-sandhi.js');

const UJJ = { lat: require('../yantra/meridian.js').UJJAYINI_LAT_DEG, lon: require('../yantra/meridian.js').MERIDIAN_DEG }, SITE = { latitude: UJJ.lat, deshantara: 0 };   // the site: the Mahākāleśvara jyotirliṅga, on the D13 meridian
const J2000 = 2451545, DAY = 86400;
let seed = 20261031; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const instants = Array.from({ length: 24 }, () => J2000 + (rnd() * 150 - 75) * 365.25);   // 1925–2075, random
const BODIES = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];
const wrap = (x) => ((x + 540) % 360 + 360) % 360 - 180;

test('the true motion is the derivative of the true place: the retrograde flag follows the sign of a 3-point difference', () => {
  for (const jd of instants) { const g = W.grahas(jd), g1 = W.grahas(jd - 0.25), g2 = W.grahas(jd + 0.25);
    for (const b of BODIES) { const d = wrap(g2[b].lon - g1[b].lon) * 2; assert.equal(g[b].retrograde, d < 0, `${b} at ${jd}: speed ${g[b].speed}, 3-point ${d}`); assert.ok(Math.abs(d - g[b].speed) < 0.02, `${b}: the two differences agree`); } }
});

test('at a syzygy the elongation is the target to 1″; new moon to new moon is 29.2–29.9 days; tithi ends are monotone', () => {
  for (const jd of instants.slice(0, 12)) { const t = W.daysOfJd(jd);
    for (const target of [0, 180]) { const s = W.calendar.syzygyNear(t, target, +1), l = W.calendar.limbsAt(s); assert.ok(Math.abs(wrap(l.elongation - target)) * 3600 < 1, `syzygy ${target}: ${wrap(l.elongation - target) * 3600}″`); }
    const a = W.calendar.syzygyNear(t, 0, +1), b = W.calendar.syzygyNear(a + 1, 0, +1); assert.ok(b - a > 29.2 && b - a < 29.9, `lunation ${b - a}`);
    const p = W.panchanga(jd, UJJ.lat, UJJ.lon); if (!p.polar) for (let i = 1; i < p.tithi.length; i++) if (p.tithi[i].end !== null && p.tithi[i - 1].end !== null) assert.ok(p.tithi[i].end > p.tithi[i - 1].end, 'tithi ends in order');
  }
});

test('the amānta month holds 0, 1 or 2 saṅkrāntis; an adhika month has none, a kṣaya month two', () => {
  const t0 = W.daysOfJd(J2000 - 365.25 * 20); let t = t0, n = 0, adhika = 0;
  while (n < 60) { const m = W.calendar.lunarMonth(t + 0.5); assert.ok([0, 1, 2].includes(m.sankrantis.length), `month ${m.name}: ${m.sankrantis.length} saṅkrāntis`);
    assert.equal(m.adhika, m.sankrantis.length === 0); assert.equal(!!m.kshaya, m.sankrantis.length === 2); if (m.adhika) adhika++; t = m.end + 0.5; n++; }
  assert.ok(adhika >= 1 && adhika <= 3, `adhika months in ~5 years: ${adhika}`);
});

test('Rāhu is where the Moon crosses the Sun\'s path: the Moon\'s latitude at the served crossing instants is 0 to 2″', () => {
  for (const jd of instants.slice(0, 10)) { const t = W.daysOfJd(jd), s = RKS.sandhi(t);
    for (const node of ['rahu', 'ketu']) for (const key of ['last', 'next']) { const x = s[node][key]; const tc = typeof x === 'number' ? x : (x && (x.t ?? x.at ?? x.days));
      if (typeof tc !== 'number') continue; const lat = W.calendar.limbsAt(tc).moonLatitude; assert.ok(Math.abs(lat) * 3600 < 2, `${node}.${key}: Moon latitude ${lat * 3600}″ at the crossing`); } }
});

test('parallax: zero at the zenith, at most HP·sec β anywhere, HP from the distance; the Sun\'s HP ≈ 8.8″', () => {
  for (const jd of instants.slice(0, 8)) { const t = W.daysOfJd(jd);
    for (let d = 0; d < 1; d += 1 / 24) { const x = DL.topocentric(t + d, UJJ.lat, UJJ.lon); const cb = Math.cos(x.geocentric.lat * Math.PI / 180);
      assert.ok(Math.hypot(x.lambanaArcmin * cb, x.natiArcmin) <= x.horizontalParallaxArcmin * 1.01 + 0.01, 'the shift never exceeds HP');
      if (x.altitudeDeg > 88) assert.ok(Math.abs(x.lambanaArcmin) < 2, 'near the zenith the shift vanishes');
      assert.ok(Math.abs(Math.asin(1 / x.distanceEarthRadii) * 180 / Math.PI * 60 - x.horizontalParallaxArcmin) < 1e-6, 'HP = asin(1/r)'); }
    const s = DL.topocentric(t, UJJ.lat, UJJ.lon, 'sun'); assert.ok(Math.abs(s.horizontalParallaxArcmin * 60 - 8.79) < 0.1); }
});

test('the dial and the gnomon: apparent − mean time within ±17 min; at apparent noon the shadow points north (here) and is 12·cot(alt)', () => {
  for (const jd of instants.slice(0, 10)) { const t = W.daysOfJd(jd), st = DU.solarTime(t, UJJ.lon); assert.ok(Math.abs(st.equationMinutes) < 17, `equation ${st.equationMinutes} min`);
    const tn = DU.apparentNoon(t, UJJ.lon), sh = DU.shadow(tn, UJJ.lat, UJJ.lon); assert.ok(Math.abs(DU.solarTime(tn, UJJ.lon).apparentHours - 12) * 3600 < 1, 'noon is 12:00:00 apparent');
    assert.ok(sh.sunUp && (sh.shadowAzimuthDeg < 1 || sh.shadowAzimuthDeg > 359 || Math.abs(sh.shadowAzimuthDeg - 180) < 1), `noon shadow azimuth ${sh.shadowAzimuthDeg}`);
    assert.ok(Math.abs(sh.chayaAngula - 12 / Math.tan(sh.sunAltitudeDeg * Math.PI / 180)) < 1e-6);
    assert.ok(Math.abs(sh.palabhaAngula - 12 * Math.tan(UJJ.lat * Math.PI / 180)) < 1e-6, 'palabhā = 12 tan φ'); }
});

test('rising and setting: the Moon rises in the east and sets in the west; the Sun\'s refracted limb rises before the text\'s centre, the Moon\'s within minutes either way (lambana > refraction)', () => {
  for (const jd of instants.slice(0, 8)) { const N = Math.floor(W.daysOfJd(jd));
    for (const body of ['sun', 'moon']) { const r = DU.riseSet(N, UJJ.lat, UJJ.lon, body, 'rise', { convention: 'drk' }), s = DU.riseSet(N, UJJ.lat, UJJ.lon, body, 'set', { convention: 'drk' }), r0 = DU.riseSet(N, UJJ.lat, UJJ.lon, body, 'rise', { convention: 'text' });
      if (r) assert.ok(r.azimuthDeg > 30 && r.azimuthDeg < 150, `${body} rises in the east (${r.azimuthDeg})`); if (s) assert.ok(s.azimuthDeg > 210 && s.azimuthDeg < 330, `${body} sets in the west`);
      if (r && r0) { const dt = (r0.t - r.t) * DAY; if (body === 'sun') assert.ok(dt > 0 && dt < 600, `sun: the refracted upper limb rises 0–10 min before the geometric centre (${dt} s)`); else assert.ok(Math.abs(dt) < 600, `moon: refraction (34′) lifts, lambana (~57′) lowers — within 10 min either way (${dt} s)`); } } }
});
