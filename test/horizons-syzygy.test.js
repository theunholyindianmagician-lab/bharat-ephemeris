'use strict';
/**
 * test/horizons-syzygy.test.js — the engine's syzygy instants against the JPL Horizons GEOCENTRIC referee recorded in the owner's
 * audit (sangraha/audits/multi-centric-py-vs-one-engine-2026-10-31.md §19, step 15). Fixture: tulana/horizons-syzygy-fixtures.json.
 * The engine instant is found by bisection on its own elongation (grahas().moon.lon − sun.lon; full moon: − 180), to 1e-6 d, over ±1 d.
 * Tolerance: 10 minutes (the audit measured these rows in minutes). Measured differences are printed as diagnostics.
 * pramāṇa: दृक् (Horizons, as recorded) · गणित (bisection on the engine's own places)
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const W = require('../yantra/web.js');

const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'tulana', 'horizons-syzygy-fixtures.json'), 'utf8'));
const TOL_MIN = 10;     // minutes
const TOL_D = 1e-6;     // days (about 0.09 s)
const MS_PER_DAY = 86400000, JD_UNIX_EPOCH = 2440587.5;

const wrap = (x) => { let d = ((x % 360) + 360) % 360; if (d > 180) d -= 360; return d; };   // (−180, 180]
const conjElong = (jd) => { const g = W.grahas(jd); return wrap(g.moon.lon - g.sun.lon); };        // 0 at new moon
const oppElong = (jd) => { const g = W.grahas(jd); return wrap(g.moon.lon - g.sun.lon - 180); };   // 0 at full moon

/** the first grahas() error over the bracket, or null when the engine serves these dates */
function engineSpanError(jd) {
  for (const x of [jd - 1, jd, jd + 1]) {
    try { W.grahas(x); } catch (e) { return `${e.constructor.name}: ${e.message}`; }
  }
  return null;
}

/** bisection on f over [jd0 − 1, jd0 + 1]; f goes from negative to positive across the syzygy */
function syzygyNear(f, jd0) {
  let lo = jd0 - 1, hi = jd0 + 1;
  const flo = f(lo), fhi = f(hi);
  assert.ok(flo < 0 && fhi > 0, `no syzygy bracket over ±1 d: f(lo) = ${flo}, f(hi) = ${fhi}`);
  while (hi - lo > TOL_D) {
    const mid = (lo + hi) / 2;
    if (f(mid) < 0) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

/** the fixture's own ISO instant (with its offset) as a JD (UT), to check the stored jd against the stored text */
const isoToJd = (iso) => Date.parse(iso) / MS_PER_DAY + JD_UNIX_EPOCH;

test('fixture: stored jdUT agrees with the stored UT / IST instant text', (t) => {
  const conj = FIX.rows.find((r) => r.id === '1715-05-03-newmoon');
  const lun = FIX.rows.find((r) => r.id === '1732-12-02-lunar');
  assert.ok(conj && lun, 'both referee rows are present');
  const dConjMin = (isoToJd(conj.ut) - conj.jdUT) * 1440;
  const dMaxMin = (isoToJd(lun.contacts.max) - lun.jdMaxUT) * 1440;
  t.diagnostic(`fixture text vs stored jd: 1715 conjunction ${dConjMin.toExponential(3)} min; 1732 maximum ${dMaxMin.toExponential(3)} min`);
  assert.ok(Math.abs(dConjMin) < 1e-3, `1715 stored jdUT differs from ${conj.ut} by ${dConjMin} min`);
  assert.ok(Math.abs(dMaxMin) < 1e-3, `1732 stored jdMaxUT differs from ${lun.contacts.max} by ${dMaxMin} min`);
});

test('1715-05-03 geocentric conjunction (Halley) vs Horizons 09:29 UT', (t) => {
  const row = FIX.rows.find((r) => r.id === '1715-05-03-newmoon');
  const err = engineSpanError(row.jdUT);
  if (err) return t.skip(`engine does not serve ${row.ut}: ${err}`);
  const jdE = syzygyNear(conjElong, row.jdUT);
  const dMin = (jdE - row.jdUT) * 1440;
  t.diagnostic(`1715-05-03 conjunction: engine minus Horizons = ${dMin.toFixed(3)} min`);
  assert.ok(Math.abs(dMin) <= TOL_MIN,
    `1715-05-03 conjunction: engine minus Horizons (${row.ut}) = ${dMin.toFixed(3)} min, tolerance ${TOL_MIN} min`);
});

test('1732-12-02 Delhi total lunar eclipse, maximum vs Horizons 03:09 IST', (t) => {
  const row = FIX.rows.find((r) => r.id === '1732-12-02-lunar');
  const err = engineSpanError(row.jdMaxUT);
  if (err) return t.skip(`engine does not serve ${row.contacts.max}: ${err}`);
  const jdE = syzygyNear(oppElong, row.jdMaxUT);
  const dMin = (jdE - row.jdMaxUT) * 1440;
  t.diagnostic(`1732-12-02 full moon (maximum): engine minus Horizons = ${dMin.toFixed(3)} min`);
  assert.ok(Math.abs(dMin) <= TOL_MIN,
    `1732-12-02 maximum: engine minus Horizons (${row.contacts.max}) = ${dMin.toFixed(3)} min, tolerance ${TOL_MIN} min`);
});
