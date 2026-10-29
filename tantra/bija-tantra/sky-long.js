'use strict';
// sky-long.js — the owner's sky over 3000 years: BSE's IAS15 with its own force model and masses (relativistic EIH on; the
// Earth's and Moon's figures off: they need an orientation the run does not carry), from BSE's own stored anchor nearest J2000
// (data/bija-anchors.json — its metadata: NASA-JPL DE440s states), forward and backward 1500 years, every 20 days. The Earth and
// the Moon go in as their barycentre (the planets' pulses do not need the Moon). Writes heliocentric ecliptic-J2000 longitudes.
const fs = require('fs'), BSE = '/Users/theunholyindianmagician/Desktop/BHARAT-SOVEREIGN-ENGINE/';
const IAS = require(BSE + 'src/physics/ias15-gauss-radau.js'), NB = require(BSE + 'src/physics/dop853-nbody.js');
const A = JSON.parse(fs.readFileSync(BSE + 'data/bija-anchors.json', 'utf8')), names = A.meta.bodies;
const i0 = A.jd.reduce((b, j, i) => (Math.abs(j - 2451545) < Math.abs(A.jd[b] - 2451545) ? i : b), 0), jd0 = A.jd[i0];
const gm = Array.from(NB.STANDARD_GM).slice(0, names.length), iE = names.indexOf('earth'), iM = names.indexOf('moon');
const P = names.map((k) => A.pos[k][i0].slice()), V = names.map((k) => A.vel[k][i0].slice());
const mE = gm[iE], mM = gm[iM]; P[iE] = P[iE].map((x, q) => (mE * x + mM * P[iM][q]) / (mE + mM)); V[iE] = V[iE].map((x, q) => (mE * x + mM * V[iM][q]) / (mE + mM));
gm[iE] = mE + mM; gm[iM] = 0; P[iM] = [1e6, 0, 0]; V[iM] = [0, 0, 0];
const opt = { gm, relativistic: true, earthZonals: false, earthTides: false, lunarFigure: false, lunarTide: false, lunarLibration: false, sunJ2: false, figureSun: false, maxStep: 8 };
const YEARS = 1500, STEP = 20, days = []; for (let d = STEP; d <= YEARS * 365.25; d += STEP) days.push(d);
const eps = 84381.406 / 3600 * Math.PI / 180, ce = Math.cos(eps), se = Math.sin(eps);
const lonOf = (p, s) => { const x = p[0] - s[0], y = p[1] - s[1], z = p[2] - s[2]; return Math.atan2(y * ce + z * se, x); };
const BODY = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
function run(sign) {
  const t0 = Date.now(), res = IAS.propagate(P, V.map((v) => v.map((x) => sign * x)), days, { ...opt, timeSign: sign, jd0 }).results;
  console.log(`${sign > 0 ? 'forward' : 'backward'} ${YEARS} yr: ${res.length} samples in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  return res.map((r, k) => ({ jd: jd0 + sign * days[k], lon: BODY.map((b) => lonOf(r.bodies[names.indexOf(b)].pos, r.bodies[0].pos)) }));
}
const back = run(-1).reverse(), fwd = run(+1);
const rows = [...back, { jd: jd0, lon: BODY.map((b) => lonOf(P[names.indexOf(b)], P[0])) }, ...fwd];
const out = { frame: 'heliocentric, ecliptic J2000', bodies: BODY, jd: rows.map((r) => r.jd), lon: BODY.map((_, j) => rows.map((r) => r.lon[j])) };
fs.writeFileSync(__dirname + '/sky-long.json', JSON.stringify(out));
console.log('samples', rows.length, 'from JD', rows[0].jd, 'to', rows[rows.length - 1].jd);
