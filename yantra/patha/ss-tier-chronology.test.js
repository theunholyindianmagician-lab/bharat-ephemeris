'use strict';
/* ss-tier-chronology.test.js — one chronology inside every text tier (D13, rule A).
 *
 * A tier counts its civil day from a midnight on one meridian: the plain text on the served one (meridian.js MERIDIAN_DEG, D13),
 * every paramparā/measured tier on its record's (RECORD_MERIDIAN_DEG, rule A: a record keeps the day it was measured on). The
 * place's local time is t + deśāntara/360 only when the deśāntara is counted from the SAME meridian as t. Until 2026-11-15 the
 * record tiers took t on the record's day and the deśāntara from the served meridian, so their local time ran ahead by the record
 * offset ((RECORD_MERIDIAN_DEG − MERIDIAN_DEG)/360 d):
 * the meridian (and the lagna) 73″ east, sunrise and sunset 4.9 s early, against the physical instant they were measured on.
 * These tests fail on that code and hold on the fix (siteOn in ss-tier.js). pramāṇa: गणित (the identity) · दृक् (the referee).
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ST = require('./ss-tier.js');
const MER = require('../meridian.js');
const UB = require('../udaya-bija.js');
const BEO = require('../../tantra/_roots.js').BEO;

const wrap = (d) => ((d % 360) + 540) % 360 - 180;
const rms = (a) => Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length);
const SITES = [{ latitude: MER.UJJAYINI_LAT_DEG, longitude: MER.MERIDIAN_DEG }, { latitude: 28.6139, longitude: 77.209 }, { latitude: 13.0827, longitude: 80.2707 }];
const JDS = Array.from({ length: 60 }, (_, i) => 2397000.5 + 109000 * (i + 0.5) / 60 + (0.37 * i) % 1);   // 1850–2150, every hour of the day
const BARE = [{ samskara: null }, { samskara: 'parameshvara', measured: false }, { samskara: 'kerala', measured: false }];
const MEASURED = [{ samskara: 'parameshvara' }, { samskara: 'kerala' }];

test("SS 3.42 on every tier: the meridian puts the tier's mean Sun at the hour angle of the place's local mean time at the physical instant", () => {
  // the meridian of a bare tier is its mean Sun + its ayanāṃśa + the local hour − 12 h: so the mean Sun's hour angle IS the local
  // mean time of the place at that JD (UT + longitude/15 h) — on the plain text's day and on a record's day alike
  for (const opts of BARE) for (const site of SITES) for (const jd of JDS.filter((_, i) => i % 3 === 0)) {
    const m = ST.meridian(jd, site, opts), g = ST.grahas(jd, opts), A = ST.ayanamshaDeg(jd, opts);
    const lmt = 360 * (((jd + 0.5 + site.longitude / 360) % 1 + 1) % 1) - 180;
    const off = wrap(m.ramcDeg - (g.mean.surya + A) - lmt) * 3600;
    assert.ok(Math.abs(off) < 0.01, `${JSON.stringify(opts)} at ${site.longitude}° E, JD ${jd}: the mean Sun's hour angle is ${off.toFixed(3)}″ off the local mean time`);
  }
});

test('the measured tiers keep the sidereal time they were measured to: their meridian stands on the udaya-bīja rotation within its own error', () => {
  // two of the owner's measurements of the same sky, independent of each other: the tiers' measured rotation (fitted to the own
  // series' sidereal time) and the udaya-bīja star-rotation (fitted to the owner's sky, rms 2″). On one chronology they agree to a
  // few arcseconds; with the record's day and the served deśāntara mixed they stood 73″ apart (the record offset of the Earth's turning)
  for (const opts of MEASURED) {
    const d = [];
    for (const site of SITES) for (const jd of JDS) d.push(wrap(ST.meridian(jd, site, opts).ramcDeg - UB.lagna(MER.daysOfJd(jd), site.latitude, site.longitude).ramc) * 3600);
    assert.ok(rms(d) < 5 && Math.max(...d.map(Math.abs)) < 20, `${opts.samskara}: meridian − udaya-bīja rotation rms ${rms(d).toFixed(2)}″, max ${Math.max(...d.map(Math.abs)).toFixed(2)}″`);
  }
});

test('sunrise on a record tier is the physical sunrise of its own model: the same instant whichever meridian its day count starts from', () => {
  // the bare paramparā tier's sunrise, found on its record's day with the deśāntara on that day, equals the sunrise its calendar
  // gives when the same place is put on the record's meridian by hand (siteFor is that conversion, exposed for callers of calendar())
  const opts = BARE[1], cal = ST.calendar(opts);
  for (const site of SITES) for (const N of [1872000, 1872900, 1873500]) {
    const viaDoor = ST.dayEvents(N, site, opts).sunriseJd;
    const own = { latitude: site.latitude, deshantara: site.longitude - MER.RECORD_MERIDIAN_DEG };
    const byHand = MER.jdOfRecordDays(cal.sunrise(N, own));
    assert.ok(Math.abs(viaDoor - byHand) * 86400 < 1e-3, `${site.longitude}° E, day ${N}: ${((viaDoor - byHand) * 86400).toFixed(4)} s`);
    assert.deepEqual(ST.siteFor(site, opts), own);
  }
  assert.deepEqual(ST.siteFor(SITES[0], { samskara: null }), { latitude: MER.UJJAYINI_LAT_DEG, deshantara: 0 }, 'the plain text counts the served meridian: the site is on it');
});

test("with the archive (BEO_ARCHIVE): the measured tiers' lagna is the dṛk lagna they were fitted to, to 0.1″", { skip: !(process.env.BEO_ARCHIVE && fs.existsSync(BEO + 'siddhanta-tier.js')) && 'the archived siddhanta-tier.js (BEO_ARCHIVE) is not loaded' }, () => {
  require(BEO + 'math-core.js'); const SDT = require(BEO + 'siddhanta-tier.js');
  for (const opts of MEASURED) {
    const d = [];
    for (const site of SITES) for (const jd of JDS) { const own = SDT.lagna(jd, site.latitude, site.longitude), L = ST.lagna(jd, site, opts); d.push(wrap(L.longitude - own.asc) * 3600); }
    assert.ok(rms(d) < 0.1, `${opts.samskara}: lagna − the archive's dṛk lagna rms ${rms(d).toFixed(3)}″`);
  }
});
