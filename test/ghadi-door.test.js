'use strict';
/**
 * test/ghadi-door.test.js — the clock doors (Phase B STEP 1c): W.ghadi(jd, lat, lonEast, opts) and W.grahaGhadi(jd) in the kalpa
 * channel, and their lazy पाठ siblings on web-patha.js. r comes from W.civilDay, the faces are W.faces, the cut is kala-vibhaga's;
 * on 2026-06-21 at the site the named Abhijit holds mid-day while the equal 8th muhurta carries no name; every value is {value,
 * sutra, pramana, source}; every door object carries the D11 disclaimer. pramana: गणित (tests).
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), cp = require('node:child_process');
const W = require('../yantra/web.js');
const WP = require('../yantra/web-patha.js');
const KV = require('../yantra/patha/kala-vibhaga.js');
const K = require('../yantra/patha/kala-dvara.js');
const GG = require('../yantra/patha/graha-ghadi.js');
const M = require('../yantra/meridian.js');

const LAT = M.UJJAYINI_LAT_DEG, LON = M.MERIDIAN_DEG, JD = 2461212.5 + 7 / 24;      // 2026-06-21 07:00 UT, the site
const spanda = (x) => { const q = K.turnSpandasOfDays(x); return q.den === 1n ? q.num : (2n * q.num + q.den) / (2n * q.den); };   // the nearest whole spanda (K1)
const ut = (jd) => { const h = ((((jd - 0.5) % 1) + 1) % 1) * 24, H = Math.floor(h); return `${String(H).padStart(2, '0')}:${((h - H) * 60).toFixed(1).padStart(4, '0')}`; };
const qDec = (x) => { const s = String(x), neg = s.startsWith('-'), [i, f = ''] = s.replace('-', '').split('.'); const n = BigInt(i + f); return { num: neg ? -n : n, den: 10n ** BigInt(f.length) }; };
const isV = (v) => v && typeof v === 'object' && 'value' in v && typeof v.sutra === 'string' && v.sutra && typeof v.pramana === 'string' && v.pramana && typeof v.source === 'string' && v.source;
const SKIP = new Set(['jd', 'latitude', 'lonEast', 'sunriseRule', 'disclaimer', 'tier', 'pramana', 'rule', 'key', 'name', 'label', 'rev', 'default', 't', 'r']);
function walk(o, where, n = { v: 0 }) {
  for (const [k, v] of Object.entries(o)) {
    if (SKIP.has(k) && !(v && typeof v === 'object' && 'value' in v)) continue;
    if (v && typeof v === 'object' && 'value' in v) { assert.ok(isV(v), `${where}.${k} is {value, sutra, pramana, source}`); assert.doesNotMatch(v.sutra, /[\u0966-\u096F]/, `${where}.${k}: ASCII digits`); n.v += 1; }
    else if (v && typeof v === 'object') walk(v, `${where}.${k}`, n);
    else assert.fail(`${where}.${k} is a bare value (${typeof v})`);
  }
  return n.v;
}

test('W.ghadi: r is taken from W.civilDay (each instant at the whole spanda), the faces equal W.faces, the cut equals kala-vibhaga\'s', () => {
  const g = W.ghadi(JD, LAT, LON), c = W.civilDay(JD, LAT, LON);
  assert.equal(g.sunriseRule, 'patha'); assert.equal(g.civilDay.value.N, c.N); assert.equal(g.civilDay.value.sunriseJd, c.sunriseJd);
  const r = { num: spanda(W.daysOfJd(JD)) - spanda(c.sunrise), den: spanda(c.nextSunrise) - spanda(c.sunrise) };
  assert.deepEqual(g.r.value, KV.q(r));
  assert.deepEqual(g.cut, KV.vibhaga(r));
  assert.deepEqual(g.faces.value, W.faces(JD, LON));
  assert.deepEqual(g.yama.value, KV.yama(spanda(W.daysOfJd(JD)), spanda(c.sunrise), spanda(c.sunset), spanda(c.nextSunrise)).value);
  assert.equal(g.yama.value, 3, '07:00 UT is 1.3 min after mid-day (06:58.7, the end of yama 2): the third yama of the day');
  assert.equal(g.cut.prahara.value, 3, 'r = 0.2814: floor(8 r) + 1 = 3'); assert.equal(g.hora.value.index, g.cut.ghanta.value + 1);
  assert.equal(typeof g.hora.value.lord, 'string');
  const s = W.ghadi(JD, LAT, LON, { sunrise: 'sphere' }); assert.equal(s.sunriseRule, 'sphere'); assert.equal(s.civilDay.value.sunriseJd, W.civilDay(JD, LAT, LON, { sunrise: 'sphere' }).sunriseJd);
});

test('2026-06-21 at the site: the named Abhijit (06:31.7-07:25.6 UT) holds the mid-day 06:58.7 UT; the equal 8th muhurta (05:50.8-06:38.8 UT) carries no name', () => {
  const g = W.ghadi(JD, LAT, LON), named = g.muhurtas.named, equal = g.muhurtas.equal, ab = named.value.abhijit;
  assert.equal(ab.name, 'Abhijit'); assert.equal(ab.index, 8); assert.equal(ab.part, 'day');
  assert.equal(ut(ab.startJd), '06:31.7'); assert.equal(ut(ab.endJd), '07:25.6');
  const mid = (g.civilDay.value.sunriseJd + g.civilDay.value.sunsetJd) / 2;
  assert.equal(ut(mid), '06:58.7'); assert.ok(ab.startJd <= mid && mid < ab.endJd, 'Abhijit holds mid-day');
  assert.equal(equal.value.length, 30);
  const e8 = equal.value[7];
  assert.equal(e8.index, 8); assert.equal(ut(e8.startJd), '05:50.8'); assert.equal(ut(e8.endJd), '06:38.8');
  assert.ok(!('name' in e8), 'an equal muhurta carries no name'); assert.ok(!(e8.startJd <= mid && mid < e8.endJd));
  assert.match(equal.sutra, /no name/);
  assert.equal(named.tier, 'इतर'); assert.match(named.pramana, /इतर/);
  assert.equal(named.value.brahma.name, 'Brahma'); assert.equal(named.value.brahma.index, 29);
});

test('every value has sutra, pramana and source, and every door object carries the D11 disclaimer (polar too)', () => {
  const g = W.ghadi(JD, LAT, LON), gg = W.grahaGhadi(JD), p = W.ghadi(JD, 80, LON);
  for (const [o, name, n] of [[g, 'ghadi', 8], [gg, 'grahaGhadi', 8], [p, 'ghadi polar', 5]]) { assert.equal(o.disclaimer, W.DISCLAIMER, name); assert.ok(walk(o, name) >= n, name); }
  assert.equal(p.civilDay.value.polar, true); assert.equal(p.r.value, null); assert.match(p.r.reason, /polar/); assert.equal(p.yama.value, null);
  const a = WP.ghadi(JD, LAT, LON), b = WP.grahaGhadi(JD);
  for (const [o, name] of [[a.patha, 'ghadi.patha'], [b.patha, 'grahaGhadi.patha']]) { assert.equal(o.disclaimer, W.DISCLAIMER, name); assert.ok(walk(o, name) >= 8, name); }
});

test('W.grahaGhadi: graha-ghadi at the door\'s exact t; the pitr face on the served elongation, its पाठ sibling on the text\'s', () => {
  const gg = W.grahaGhadi(JD), k = qDec(M.KALI_JD0), m = qDec(M.MERIDIAN_DEG), j = qDec(JD);
  const t = KV.q({ num: (j.num * k.den - k.num * j.den) * m.den * 360n + m.num * j.den * k.den, den: j.den * k.den * m.den * 360n });
  assert.deepEqual(gg.t.value, t, 't = jd - KALI_JD0 + MERIDIAN_DEG/360, exact');
  const local = GG.grahaGhadi(t);
  for (const b of Object.keys(local.bodies)) assert.deepEqual(gg.bodies[b].revolutions.value, local.bodies[b].revolutions.value, b);
  assert.deepEqual(gg.manas.pitrya.value, local.manas.pitrya.value);
  const n = (q) => Number(q.num) / Number(q.den), md = (x) => ((x % 360) + 360) % 360;
  assert.ok(Math.abs(md(n(gg.pitr.patha.value.elongation)) - W.limbsAt(JD).elongation) < 1e-6, 'the served elongation (the bīja tier)');
  assert.equal(gg.pitr.default, 'patha'); assert.equal(gg.pitr.mukhya.label, 'M08');
  assert.ok(gg.pitr.mukhya.value.pakshaStartJd < JD && JD < gg.pitr.mukhya.value.pakshaEndJd, 'the paksha holds jd');
  const b = WP.grahaGhadi(JD);
  assert.ok(!Object.keys(b).includes('patha'));
  assert.ok(Math.abs(md(n(b.patha.pitr.patha.value.elongation)) - GG.textElongation(W.daysOfJd(JD))) < 1e-6, 'the text\'s elongation (sphuta.js)');
  assert.equal(b.patha.tier, 'patha');
});

test('channels.test.js passes unchanged (ghadi and grahaGhadi are kalpa names); ghadi.patha is lazy and the served numbers do not move', () => {
  // sha256 updated for c38bc3b (Phase B step 4: 7th 'anka' channel added to W.CHANNELS)
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, 'channels.test.js'))).digest('hex'), 'e073f9e7b8a494b9000134206a4e445f031acd2da4717b8af33abe212b79ec4c');
  const r = cp.spawnSync(process.execPath, ['--test', path.join(__dirname, 'channels.test.js')], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(W.CHANNELS.kalpa.names.includes('ghadi') && W.CHANNELS.kalpa.names.includes('grahaGhadi'));
  const a = WP.ghadi(JD, LAT, LON), before = a.cut.ghati.value, d = Object.getOwnPropertyDescriptor(a, 'patha');
  assert.ok(!Object.keys(a).includes('patha')); assert.equal(typeof d.get, 'function'); assert.equal(d.enumerable, false);
  const p = a.patha, day = WP.patha.day(JD, LAT, LON);
  assert.equal(a.patha, p, 'computed once'); assert.equal(p.tier, 'patha'); assert.equal(p.civilDay.value.N, day.N);
  const rt = { num: spanda(W.daysOfJd(JD)) - spanda(day.sunrise), den: spanda(day.nextSunrise) - spanda(day.sunrise) };
  assert.deepEqual(p.cut, KV.vibhaga(rt), 'the same cut on the text\'s civil day');
  assert.equal(a.cut.ghati.value, before); assert.deepEqual(a.cut, W.ghadi(JD, LAT, LON).cut, 'the served cut is web.js\'s');
  assert.equal(W.ghadi.length, 4); assert.equal(W.patha, undefined);
});

test('the named muhurtas say whose sunrise they stand on: the day\'s own on patha, sphere and refracted; on drk muhurta.js\'s (the text\'s rule), with a note giving the gap', () => {
  for (const rule of ['patha', 'sphere', 'refracted']) {
    const g = W.ghadi(JD, LAT, LON, { sunrise: rule });
    assert.equal(g.muhurtas.named.value.list[0].startJd, g.civilDay.value.sunriseJd, `${rule}: the first named muhurta starts at the day's sunrise`);
    assert.equal(g.muhurtas.named.note, undefined, `${rule}: no note`);
  }
  const d = W.ghadi(JD, LAT, LON, { sunrise: 'drk' }), named = d.muhurtas.named;
  const gap = (named.value.list[0].startJd - d.civilDay.value.sunriseJd) * 1440;
  assert.equal(d.sunriseRule, 'drk'); assert.ok(gap > 0.5, `the text's sunrise is later than the seen one (gap ${gap.toFixed(3)} min)`);
  assert.equal(typeof named.note, 'string', 'drk: the named muhurtas carry a note');
  assert.match(named.note, /muhurta\.js/); assert.match(named.note, /'drk'/); assert.match(named.note, new RegExp(`${gap.toFixed(1)} min later`));
  assert.ok(isV(named), 'still {value, sutra, pramana, source}');
});
