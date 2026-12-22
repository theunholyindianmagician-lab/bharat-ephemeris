'use strict';
/**
 * test/sunrise-rules.test.js — the sunrise rule is a NAMED OPTION on the web door (APEX §3.9; owner 2026-10-28 "purana tareeka option
 * mein", 2026-11-02 "you pick"): W.SUNRISE_RULES = patha (default: the text's own rule), sphere, refracted, drk. The default is what the door
 * always served (the 30-instant seal stays); the others differ from it by the physics each names. pramāṇa: गणित (a regression on the door).
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('../yantra/web.js');
const UJJ = [require('../yantra/meridian.js').UJJAYINI_LAT_DEG, W.MERIDIAN_DEG], JD = [2461347.0, 2451545.0, 2456000.25, 2466000.75];   // 2026-11-02, J2000, 2012, 2039
const sec = (a, b) => (a - b) * 86400;

test('the table: four named rules, patha first (the default), each with a machine and a note', () => {
  assert.deepEqual(Object.keys(W.SUNRISE_RULES), ['patha', 'sphere', 'refracted', 'drk']);
  for (const [k, r] of Object.entries(W.SUNRISE_RULES)) assert.ok(['text', 'sphere', 'drk'].includes(r.machine) && typeof r.note === 'string' && r.note.length > 20, k);
  assert.throws(() => W.panchanga(JD[0], ...UJJ, { sunrise: 'nope' }), /opts\.sunrise must be one of patha, sphere, refracted, drk/);
});

test('asking for nothing = patha: the same instants to the nanosecond (no served number moves)', () => {
  for (const jd of JD) {
    const a = W.civilDay(jd, ...UJJ), b = W.civilDay(jd, ...UJJ, { sunrise: 'patha' }), p = W.panchanga(jd, ...UJJ);
    assert.equal(a.sunrise, b.sunrise); assert.equal(a.sunset, b.sunset); assert.equal(a.N, b.N); assert.equal(p.sunriseRule, 'patha');
    assert.equal(p.sunrise, a.sunrise, 'panchanga and civilDay agree on the rise');
  }
});

test('the rules differ by what they name: sphere ≈ patha (< 60 s), refracted earlier than sphere by the 34′ dip (90–240 s at Ujjain), drk (upper limb + refraction, another machine) within 5 min and rising earliest', () => {
  for (const jd of JD) {
    const r = Object.fromEntries(Object.keys(W.SUNRISE_RULES).map((k) => [k, W.civilDay(jd, ...UJJ, { sunrise: k })]));
    for (const k of Object.keys(r)) { assert.ok(Number.isFinite(r[k].sunrise) && Number.isFinite(r[k].sunset), `${k} at ${jd}`); assert.equal(r[k].sunriseRule, k); assert.equal(r[k].N, r.patha.N, `${k}: the same civil day`); }
    assert.ok(Math.abs(sec(r.sphere.sunrise, r.patha.sunrise)) < 60, `sphere − patha rise ${sec(r.sphere.sunrise, r.patha.sunrise).toFixed(1)} s`);
    const dip = sec(r.sphere.sunrise, r.refracted.sunrise); assert.ok(dip > 90 && dip < 240, `refracted rises ${dip.toFixed(1)} s before the sphere`);
    const dipSet = sec(r.refracted.sunset, r.sphere.sunset); assert.ok(dipSet > 90 && dipSet < 240, `refracted sets ${dipSet.toFixed(1)} s after the sphere`);
    // drk is another machine (the measured rotation and ε, the upper limb): within 5 min of refracted, and its rise earlier (the semidiameter
    // 16′ ≈ 70 s, the rest the text's ε = 24° against the measured 23.44° and the text's meridian against the measured rotation)
    assert.ok(r.drk.sunrise < r.refracted.sunrise, `drk rises before refracted: ${sec(r.drk.sunrise, r.refracted.sunrise).toFixed(1)} s`);
    assert.ok(Math.abs(sec(r.drk.sunrise, r.refracted.sunrise)) < 300 && Math.abs(sec(r.drk.sunset, r.refracted.sunset)) < 300, `drk − refracted rise ${sec(r.drk.sunrise, r.refracted.sunrise).toFixed(1)} s, set ${sec(r.drk.sunset, r.refracted.sunset).toFixed(1)} s`);
  }
});

test('the vāra and the tithi at sunrise do not depend on the rule at these instants (the rules move the rise by minutes, not a day)', () => {
  for (const jd of JD) { const t = Object.keys(W.SUNRISE_RULES).map((k) => { const p = W.panchanga(jd, ...UJJ, { sunrise: k }); return `${p.vara && p.vara.name}|${p.tithi[0].index}`; }); assert.ok(t.every((x) => x === t[0]), t.join(' ')); }
});

test("by every rule the limbs are counted from the sunrise that is shown: the first limb holds at that rise and ends after it (days when a tithi ends between the text's rise and the visible one)", () => {
  for (const [year, month, day, drkTithi] of [[2032, 4, 11, 1], [2032, 2, 5, 23], [2031, 5, 31, 9], [2029, 6, 29, 18]]) {
    const jd = Date.UTC(year, month - 1, day, 6) / 864e5 + 2440587.5;
    for (const rule of Object.keys(W.SUNRISE_RULES)) {
      const p = W.panchanga(jd, ...UJJ, { sunrise: rule }), c = W.civilDay(jd, ...UJJ, { sunrise: rule }), at = W.limbsAt(c.sunriseJd);
      assert.equal(p.sunrise, c.sunrise); assert.equal(p.sunset, c.sunset); assert.equal(p.nextSunrise, c.nextSunrise);
      for (const k of ['tithi', 'nakshatra', 'yoga', 'karana']) { assert.equal(p[k][0].index, at[k], `${rule} ${year}-${month}-${day} ${k}`); assert.ok(p[k][0].end > p.sunrise, `${k} ends after the rise`); }
    }
    assert.equal(W.panchanga(jd, ...UJJ, { sunrise: 'drk' }).tithi[0].index, drkTithi, `${year}-${month}-${day}`);
  }
});

test('festivals honours opts.sunrise: 2032 Caitra Navaratri (ugadi) is 2032-04-11 on drk sunrise matching panchanga, 2032-04-10 on default patha', () => {
  const jd1 = Date.UTC(2032, 3, 1, 0) / 864e5 + 2440587.5;
  const jd2 = Date.UTC(2032, 3, 20, 0) / 864e5 + 2440587.5;
  const ugadiRule = W.utsavaRules.filter((r) => r.id === 'ugadi');
  const fPatha = W.festivals(jd1, jd2, ...UJJ, { rules: ugadiRule });
  const fDrk = W.festivals(jd1, jd2, ...UJJ, { rules: ugadiRule, sunrise: 'drk' });
  assert.equal(fPatha.length, 1);
  assert.equal(fDrk.length, 1);
  assert.deepEqual([fPatha[0].civil.year, fPatha[0].civil.month, fPatha[0].civil.day], [2032, 4, 10]);
  assert.deepEqual([fDrk[0].civil.year, fDrk[0].civil.month, fDrk[0].civil.day], [2032, 4, 11]);
});
