'use strict';
/**
 * nasa-frame.js — the one way SSP is set beside NASA-JPL: NASA is moved into OUR frame, never the other way, at the same instant.
 *
 *   frame    geocentric apparent places on the ecliptic of date, nirayaṇa Citrā-pakṣa exactly as the owner's sky defines it
 *            (BEO siddhanta-tier: IAE 23°15′00.658″ at JD 2435553.5, moved by IAU 2006 p_A); longitude = the mean equinox of date
 *            less the mean ayanāṃśa (= the true equinox less the true one). The zero is that realisation: Citrā (α Vir) itself sits
 *            near 180° − 57″ in it (citra() below), the same for both sides, so it never enters a difference.
 *   instant  TT on both sides: the engine is given TT as its uniform days (t = jdTT − 588465.5 + Laṅkā's meridian), so no ΔT enters.
 *   NASA     DE432s read directly (spk.js): light-time, the Sun's light-bending (not for the Sun and Moon), relativistic annual
 *            aberration — then the owner's own precession–nutation matrix (EO), the very reduction his sky uses.
 * A comparison that subtracts any other ayanāṃśa (the text's SS 3.9, Swiss's, a linear one) from NASA is in another frame: biased.
 */
const SSP = require('path').join(__dirname, '..', 'yantra') + '/', BEO = (process.env.BEO_ARCHIVE || require('os').homedir() + '/Projects/bharat-ephemeris-offline') + '/';
require(BEO + 'math-core.js');
const ST = require(BEO + 'siddhanta-tier.js'), EO = require(BEO + 'siddhanta-drik.js').EO;
const SPK = require('./spk.js').open(process.env.DE432S || require('os').homedir() + '/de432s.bsp');
const MER = require('../yantra/meridian.js');
const C = 173.1446326847695, GMS = 2.9591220828411951e-4, AU = 149597870.7, J2000 = 2451545, D = 180 / Math.PI, LANKA = MER.MERIDIAN_DEG / 360;   // D13: the engine's civil day
const sub = (a, b) => a.map((x, i) => x - b[i]), add = (a, b) => a.map((x, i) => x + b[i]), scl = (a, s) => a.map((x) => x * s);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nrm = (a) => Math.sqrt(dot(a, a)), unit = (a) => scl(a, 1 / nrm(a));
const m360 = (x) => ((x % 360) + 360) % 360, wrap = (x) => ((x + 540) % 360 + 360) % 360 - 180;
const CH = { sun: [[10, 0]], mercury: [[1, 0], [199, 1]], venus: [[2, 0], [299, 2]], earth: [[3, 0], [399, 3]], moon: [[3, 0], [301, 3]], mars: [[4, 0]], jupiter: [[5, 0]], saturn: [[6, 0]] };
const spk = (b, jd) => CH[b].reduce((s, [t, c]) => add(s, SPK.pos(t, c, jd)), [0, 0, 0]).map((x) => x / AU);
const vel = (b, jd) => scl(sub(spk(b, jd + 1e-3), spk(b, jd - 1e-3)), 500);
function aberrate(p, Ev) { const V = scl(Ev, 1 / C), bi = Math.sqrt(1 - dot(V, V)), pV = dot(p, V); return unit(scl(add(scl(p, bi), scl(V, 1 + pV / (1 + bi))), 1 / (1 + pV))); }
/** NASA's apparent geocentric direction (GCRS) of a body ('sun' 'moon' 'mars' 'mercury' 'jupiter' 'venus' 'saturn') at jd TT. */
function nasaDir(b, jd) {
  const E = spk('earth', jd), Ev = vel('earth', jd); let tau = 0, P;
  for (let k = 0; k < 4; k++) { P = spk(b, jd - tau); tau = nrm(sub(P, E)) / C; }
  let p = unit(sub(P, E));
  if (b !== 'sun' && b !== 'moon') { const S = spk('sun', jd - tau), eV = sub(E, spk('sun', jd)), Ed = nrm(eV), e = scl(eV, 1 / Ed), q = unit(sub(P, S)), g = 2 * GMS / (C * C * Ed); p = unit(add(p, scl(sub(scl(e, dot(p, q)), scl(q, dot(e, p))), g / (1 + dot(q, e))))); }
  return aberrate(p, Ev);
}
/** A GCRS direction at jd TT → our frame: { lon (nirayaṇa Citrā-pakṣa, degrees), lat (ecliptic of date) }. */
const DH = require('../yantra/ss8-dhruva.js');
function inOurFrame(u, jd) { const e = EO.apparentEclipticOfDate(u, (jd - J2000) / 36525), a = ST.ayanamsha(jd, { timeScale: 'TT' }); return { lon: m360(e.lonMeanDeg - a.meanDeg + DH.dhruvaDeg(engineDayOfTT(jd))), lat: e.latDeg }; }   // the served zero: SS 8 Citrā (D21, 2026-10-31)
/** NASA's place of a body in our frame at jd TT. */
const nasa = (b, jd) => inOurFrame(nasaDir(b, jd), jd);
// Citrā, α Virginis (Hipparcos 2007): ICRS J2000 13h25m11.57937s −11°09′40.7501″, μα* −42.35, μδ −30.67 mas/yr
const SPICA = { ra: (13 + 25 / 60 + 11.57937 / 3600) * 15, dec: -(11 + 9 / 60 + 40.7501 / 3600), pmra: -42.35, pmdec: -30.67 };
/** Where Citrā's star itself sits in the frame at jd TT (proper motion and annual aberration; the light-bending is left out). */
function citra(jd) {
  const y = (jd - J2000) / 365.25, dec = SPICA.dec + SPICA.pmdec * y / 3.6e6, ra = SPICA.ra + SPICA.pmra * y / 3.6e6 / Math.cos(SPICA.dec / D);
  return inOurFrame(aberrate([Math.cos(dec / D) * Math.cos(ra / D), Math.cos(dec / D) * Math.sin(ra / D), Math.sin(dec / D)], vel('earth', jd)), jd);
}
/** Citrā's MEAN place of date in the frame (proper motion, precession; no aberration, no nutation) — the served zero's anchor since D21a. */
function citraMean(jd) { return { lon: m360(180 + require('./citra-dhruva.js').citraMeanOffsetArcsec(jd) / 3600 + DH.dhruvaDeg(engineDayOfTT(jd))), lat: null }; }
/** The engine's uniform day for a TT Julian day. */
const engineDayOfTT = (jd) => jd - 588465.5 + LANKA;
module.exports = { nasa, nasaDir, inOurFrame, citra, citraMean, engineDayOfTT, ST, EO, wrap, m360, LANKA, SPAN_TT: [2433282.5, 2469807.5] };
