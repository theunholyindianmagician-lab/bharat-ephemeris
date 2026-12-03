'use strict';
/**
 * प्रमाण: दृक् + आधुनिक (Ledger 59 drop-in replacement for bharat-sovereign-engine/drik-siddhanta.cjs,
 * backed 100% by ../yantra/purnanka-bandha-tantra.js, ../yantra/bandha-patra.json, and ./earth-orientation.js)
 *
 * sarani-drik.js — Evaluates the certified 1850-2150 CE Drik-Siddhanta series directly on the
 * spanda lattice (bandha-patra.json via purnanka-bandha-tantra.js) and transforms the sidereal
 * ecliptic-of-date apparent vectors to true-of-date (grahaOfDate) or fixed J2000 (grahaJ2000)
 * via ./earth-orientation.js.
 *
 * Julian-day epoch conversions use ../yantra/meridian.js exclusively.
 */

const BT = require('../yantra/purnanka-bandha-tantra.js');
const { Q, N_SPANDAS } = require('../yantra/spanda-lattice.js');
const { KALI_JD0, daysOfJd, jdOfDays } = require('../yantra/meridian.js');
const EO = require('./earth-orientation.js');

const J2000 = EO.J2000_JD;
const DEG = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const CERTIFIED = Object.freeze([1850, 2150]);

const GRAHA = Object.freeze({
  surya: 'SUN',
  budha: 'Me',
  shukra: 'Ve',
  mangala: 'Ma',
  guru: 'Ju',
  shani: 'Sa',
  chandra: 'M',
});

const BODY_PAIRS = Object.freeze([
  ['surya', 'sun'],
  ['budha', 'mercury'],
  ['shukra', 'venus'],
  ['mangala', 'mars'],
  ['guru', 'jupiter'],
  ['shani', 'saturn'],
  ['chandra', 'moon'],
]);

const n360 = (x) => ((x % 360) + 360) % 360;

/**
 * Exact rational day offset from J2000.0 for purnanka-bandha-tantra.
 * Splits whole and fractional days so double-precision products never exceed safe integers.
 */
function dayOffsetQ(dt) {
  const whole = Math.trunc(dt);
  const frac = dt - whole;
  return Q(BigInt(whole)).add(Q(BigInt(Math.round(frac * 1e12)), 10n ** 12n));
}

/**
 * Convert TT Julian day to uniform record days (tau) matching bandha-patra.json.
 * Anchored at patra()._tau0 (J2000 on the record meridian) and connected via meridian.js helpers.
 */
function tauOfJdTT(jdTT) {
  const P = BT.patra();
  return P._tau0.add(dayOffsetQ(jdTT - J2000));
}

function inCertifiedSpan(jdTT) {
  const yr = 2000 + (jdTT - J2000) / 365.25;
  return yr >= CERTIFIED[0] && yr <= CERTIFIED[1];
}

function periodicTermsCount(P) {
  return Object.values(P.bodies || {}).reduce(
    (n, b) => n + ['lon', 'lat', 'r'].reduce((m, c) => m + (b[c] ? b[c].terms.length : 0), 0),
    0
  );
}

/**
 * Certification metadata computed directly from bandha-patra.json without external series files.
 */
function certification() {
  const P = BT.patra();
  const rawCert = (P.source && P.source.certification) || {};
  const periodicTerms = periodicTermsCount(P);
  const inSamplePass = ['surya', 'chandra', 'budha', 'shukra', 'mangala', 'guru', 'shani']
    .every((k) => rawCert[k] && rawCert[k].lonMax < 1 && rawCert[k].latMax < 1);
  const check = rawCert.result || (inSamplePass ? 'in-sample PASS' : 'in-sample FAIL');

  return {
    ...rawCert,
    span: CERTIFIED,
    check,
    result: check,
    periodicTerms,
    sha256: P.source ? P.source.sha256 : null,
    built: P.source ? P.source.built : null,
    sourceFile: P.source ? P.source.file : null,
  };
}

let _cachedLoad = null;
/**
 * Drop-in loader compatible with 02-shunyabheda.js and 11-tulana-verifier.js metadata expectations.
 */
function load() {
  if (_cachedLoad) return _cachedLoad;
  const P = BT.patra();
  const cert = certification();
  _cachedLoad = {
    ...P,
    certification: cert,
    periodicTerms: cert.periodicTerms,
    sha256: cert.sha256,
    span: CERTIFIED,
  };
  return _cachedLoad;
}

/**
 * Apparent geocentric unit vectors & distances (sidereal ecliptic of date) at jdTT.
 */
function apparent(jdTT) {
  const tau = tauOfJdTT(jdTT);
  const vec = {};
  for (const [saKey, beKey] of BODY_PAIRS) {
    vec[saKey] = BT.apparentB(beKey, tau);
  }
  return {
    vec,
    t: jdTT - J2000,
    tau,
    ofDate: true,
  };
}

/**
 * Geocentric apparent tropical longitudes of date (true equinox & ecliptic), degrees.
 * Top-level graha keys are numeric longitudes (for 02-shunyabheda.js & 11-tulana-verifier.js);
 * `_bodies` holds per-body { lonDeg, latDeg, distAU, lonMeanDeg } records alongside `_lonMean`, `_lat`, `_dist`.
 */
function grahaOfDate(jdTT) {
  const { vec, tau } = apparent(jdTT);
  const T = EO.centuriesOfJd(jdTT);
  const out = {
    _lat: {},
    _lonMean: {},
    _dist: {},
    _bodies: {},
    _outOfRange: !inCertifiedSpan(jdTT),
  };

  const dpsi = EO.nutation(T).dpsi / 3600;
  const pA = EO.generalPrecessionArcsec(T) / 3600;

  for (const [saKey] of BODY_PAIRS) {
    const { u, dist } = vec[saKey];
    const lonMean = n360(Math.atan2(u[1], u[0]) * RAD2DEG + pA);
    const lonDeg = n360(lonMean + dpsi);
    const latDeg = Math.asin(Math.max(-1, Math.min(1, u[2]))) * RAD2DEG;
    out[saKey] = lonDeg;
    out._lat[saKey] = latDeg;
    out._lonMean[saKey] = lonMean;
    out._dist[saKey] = dist;
    out._bodies[saKey] = { lonDeg, latDeg, distAU: dist, lonMeanDeg: lonMean };
  }

  const nmSpandas = BT.anglesAt(tau).lin.N_M;
  const nmDeg = (Number(nmSpandas) / Number(N_SPANDAS)) * 360;
  const lmN = n360(nmDeg + pA);
  out._lonMean.rahu = lmN;
  out._lonMean.ketu = n360(lmN + 180);
  out.rahu = n360(lmN + dpsi);
  out.ketu = n360(out.rahu + 180);
  out._lat.rahu = 0;
  out._lat.ketu = 0;
  out._bodies.rahu = { lonDeg: out.rahu, latDeg: 0, distAU: null, lonMeanDeg: out._lonMean.rahu };
  out._bodies.ketu = { lonDeg: out.ketu, latDeg: 0, distAU: null, lonMeanDeg: out._lonMean.ketu };

  out._T = T;
  out._dpsiDeg = dpsi;
  out._pADeg = pA;
  return out;
}

/**
 * Geocentric apparent positions rotated onto the fixed J2000 ecliptic.
 */
function grahaJ2000(jdTT) {
  const { vec, tau } = apparent(jdTT);
  const T = EO.centuriesOfJd(jdTT);
  const out = {
    _lat: {},
    _dist: {},
    _bodies: {},
    _outOfRange: !inCertifiedSpan(jdTT),
    _T: T,
  };

  const pARad = (EO.generalPrecessionArcsec(T) / 3600) * DEG;
  const cPA = Math.cos(pARad);
  const sPA = Math.sin(pARad);
  const M_T = EO.transpose(EO.eclipticOfDateMatrix(T));
  const toGcrs = (u) => EO.apply(M_T, [u[0] * cPA - u[1] * sPA, u[0] * sPA + u[1] * cPA, u[2]]);

  for (const [saKey] of BODY_PAIRS) {
    const { u, dist } = vec[saKey];
    const e = EO.eclipticJ2000(toGcrs(u));
    out[saKey] = e.lonDeg;
    out._lat[saKey] = e.latDeg;
    out._dist[saKey] = dist;
    out._bodies[saKey] = { lonDeg: e.lonDeg, latDeg: e.latDeg, distAU: dist };
  }

  const Om = (Number(BT.anglesAt(tau).lin.N_M) / Number(N_SPANDAS)) * 2 * Math.PI;
  const eNode = EO.eclipticJ2000(toGcrs([Math.cos(Om), Math.sin(Om), 0]));
  out.rahu = eNode.lonDeg;
  out.ketu = n360(eNode.lonDeg + 180);
  out._lat.rahu = eNode.latDeg;
  out._lat.ketu = -eNode.latDeg;
  out._bodies.rahu = { lonDeg: out.rahu, latDeg: out._lat.rahu, distAU: null };
  out._bodies.ketu = { lonDeg: out.ketu, latDeg: out._lat.ketu, distAU: null };

  return out;
}

module.exports = {
  KALI_JD0,
  daysOfJd,
  jdOfDays,
  J2000,
  GRAHA,
  CERTIFIED,
  inCertifiedSpan,
  tauOfJdTT,
  certification,
  load,
  apparent,
  grahaOfDate,
  grahaJ2000,
};
