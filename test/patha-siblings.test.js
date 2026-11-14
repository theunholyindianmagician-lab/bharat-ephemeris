'use strict';
/**
 * test/patha-siblings.test.js — पाठ beside the served value on every door (APEX §3.10): yantra/web-patha.js = web.js + W.patha.* and a lazy
 * non-enumerable `.patha` on the answers of grahas, panchanga, civilDay, lagna. The served numbers are web.js's, untouched. pramāṇa: गणित.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('../yantra/web-patha.js');   // web.js + the text beside (a separate entry: web.js stays light)
const W0 = require('../yantra/web.js');
const ST = require('../yantra/patha/ss-tier.js');
const JD = 2461347.0, LAT = require('../yantra/meridian.js').UJJAYINI_LAT_DEG, LON = W.MERIDIAN_DEG, wrap = (x) => ((x + 540) % 360 + 360) % 360 - 180;

test('W.patha is labelled पाठ and is the plain text tier (ss-tier, samskara null) body for body', () => {
  assert.equal(W.patha.label.tier, 'patha'); assert.equal(W.patha.label.pramana, 'पाठ'); assert.match(W.patha.label.rule, /24 jyās/);
  const g = W.patha.grahas(JD), s = ST.grahas(JD, { samskara: null });
  for (const [k, sk] of Object.entries({ sun: 'surya', moon: 'candra', mars: 'mangala', mercury: 'budha', jupiter: 'guru', venus: 'shukra', saturn: 'shani', rahu: 'rahu', ketu: 'ketu' })) assert.equal(g[k].lon, s[sk], k);
  assert.equal(g.moon.lat, s.latitudeDeg.candra); assert.equal(g.sun.lat, 0); assert.equal(g.tier, 'patha');
  assert.ok(Math.abs(W.patha.ayanamsha(JD) - W.ayanamshaText(JD)) < 1e-6, 'the text ayanāṃśa by both roads (SS 3.9–12)');
});

test('the sibling hangs on every door, lazy and invisible to JSON and Object.keys; the served numbers do not move when it is read', () => {
  const g = W.grahas(JD), before = JSON.stringify(g), sun0 = g.sun.lon;
  assert.ok(!Object.keys(g).includes('patha') && !before.includes('"patha"'));
  assert.equal(g.patha.tier, 'patha'); assert.equal(g.patha.sun.lon, W.patha.grahas(JD).sun.lon); assert.equal(g.patha, g.patha, 'computed once');
  assert.equal(g.sun.lon, sun0); assert.equal(JSON.stringify(g), before);
  assert.equal(g.sun.lon, W0.grahas(JD).sun.lon, 'the served number is web.js\'s'); assert.equal(W0.patha, undefined, 'web.js itself carries no text tier');
  const p = W.panchanga(JD, LAT, LON); assert.ok(!Object.keys(p).includes('patha')); assert.equal(p.patha.tier, 'patha'); assert.equal(p.patha.limbs.tier, 'patha');
  const c = W.civilDay(JD, LAT, LON); assert.equal(c.patha.tier, 'patha');
  const L = W.lagna(JD, LAT, LON); assert.equal(L.patha.tier, 'patha'); assert.ok(!JSON.stringify(L).includes('"patha"'));
});

test('served and pāṭha differ by what they are: the Sun by the frame (ayanāṃśa 3.9–12 vs udaya-bīja: 1–2°) and the bīja; the same civil day; sunrise within 10 min; lagna within 3°', () => {
  const g = W.grahas(JD), dA = W.ayanamsha(JD) - W.patha.ayanamsha(JD);
  assert.ok(dA > 0.5 && dA < 2.5, `ayanāṃśa served − text = ${dA.toFixed(4)}°`);
  assert.ok(Math.abs(wrap(g.sun.lon - g.patha.sun.lon)) > 0.5 && Math.abs(wrap(g.sun.lon - g.patha.sun.lon)) < 3, 'the Sun: frame + bīja');
  const p = W.panchanga(JD, LAT, LON); assert.equal(p.patha.N, p.N, 'the same civil day');
  assert.ok(Math.abs(p.patha.sunrise - p.sunrise) * 1440 < 10, `sunrise text − served ${((p.patha.sunrise - p.sunrise) * 1440).toFixed(2)} min`);
  assert.ok(typeof p.patha.limbs.tithi === 'number' && Math.abs(p.patha.limbs.tithi - p.tithi[0].index) <= 1, 'the tithi index within one');
  const L = W.lagna(JD, LAT, LON); assert.ok(Math.abs(wrap(L.lagna - L.patha.lagna)) < 3 && Math.abs(wrap(L.madhyaLagna - L.patha.madhyaLagna)) < 3, `lagna ${wrap(L.lagna - L.patha.lagna).toFixed(3)}°, MC ${wrap(L.madhyaLagna - L.patha.madhyaLagna).toFixed(3)}°`);
  assert.match(L.patha.method, /SS 3\.42/);
});
