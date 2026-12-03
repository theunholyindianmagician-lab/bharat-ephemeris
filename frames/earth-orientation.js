'use strict';
/**
 * प्रमाण: आधुनिक (IAU 2006 P03 precession, IAU 2006/2000A & 2000B nutation, IERS Conventions 2010)
 *
 * earth-orientation.js — Full 3D vector Earth-orientation reduction.
 *   - Precession: IAU 2006 (P03) via Fukushima-Williams angles (IERS 2010 section 5.6.4)
 *   - Nutation: IAU 2006/2000A (./nutation-2000a.js) and 77-term 2000B (nutation2000B)
 *   - General precession in longitude p_A (IAU 2006)
 *   - Earth rotation: ERA, GMST, GAST (IAU 2006)
 *   - TDB - TT periodic rate from heliocentric Earth state: 2 (r . v) / c^2
 *
 * Julian-day epoch conversions use ../yantra/meridian.js exclusively.
 */

const { KALI_JD0, daysOfJd, jdOfDays } = require('../yantra/meridian.js');
const NUT_A = (typeof NUTATION_2000A !== 'undefined') ? NUTATION_2000A : require('./nutation-2000a.js');

const AS2R = Math.PI / (180 * 3600);
const DEG = Math.PI / 180;
const TURNAS = 1296000.0;
const J2000_JD = 2451545.0;
const JULIAN_CENTURY_DAYS = 36525.0;
const J2000_KALI_DAYS = daysOfJd(J2000_JD);

const centuriesOfJd = (jdTT) => (jdTT - J2000_JD) / JULIAN_CENTURY_DAYS;
const centuriesOfKaliDays = (days) => (jdOfDays(days) - J2000_JD) / JULIAN_CENTURY_DAYS;

const poly = (c, t) => {
  let v = 0;
  for (let i = c.length - 1; i >= 0; i--) v = v * t + c[i];
  return v;
};

// ---- IAU 2006 Fukushima-Williams precession angles (arcsec) ----
const GAMB = [-0.052928, 10.556378, 0.4932044, -0.00031238, -0.000002788, 0.0000000260];
const PHIB = [84381.412819, -46.811016, 0.0511268, 0.00053289, -0.000000440, -0.0000000176];
const PSIB = [-0.041775, 5038.481484, 1.5584175, -0.00018522, -0.000026452, -0.0000000148];
const EPSA = [84381.406, -46.836769, -0.0001831, 0.00200340, -0.000000576, -0.0000000434];
// IAU 2006 general precession in longitude p_A (arcsec)
const PA = [0.0, 5028.796195, 1.1054348, 0.00007964, -0.000023857, -0.0000000383];

function fwAngles(T) {
  return {
    gamb: poly(GAMB, T) * AS2R,
    phib: poly(PHIB, T) * AS2R,
    psib: poly(PSIB, T) * AS2R,
    epsa: poly(EPSA, T) * AS2R,
  };
}

const meanObliquityRad = (T) => poly(EPSA, T) * AS2R;
const meanObliquityDeg = (T) => poly(EPSA, T) / 3600;
const generalPrecessionArcsec = (T) => poly(PA, T);

// SOFA-convention elementary rotations acting on a 3x3 matrix: r' = R_axis(angle) * r
function rx(phi, r) {
  const c = Math.cos(phi), s = Math.sin(phi);
  const a10 = c * r[1][0] + s * r[2][0], a11 = c * r[1][1] + s * r[2][1], a12 = c * r[1][2] + s * r[2][2];
  const a20 = -s * r[1][0] + c * r[2][0], a21 = -s * r[1][1] + c * r[2][1], a22 = -s * r[1][2] + c * r[2][2];
  r[1][0] = a10; r[1][1] = a11; r[1][2] = a12;
  r[2][0] = a20; r[2][1] = a21; r[2][2] = a22;
  return r;
}

function rz(psi, r) {
  const c = Math.cos(psi), s = Math.sin(psi);
  const a00 = c * r[0][0] + s * r[1][0], a01 = c * r[0][1] + s * r[1][1], a02 = c * r[0][2] + s * r[1][2];
  const a10 = -s * r[0][0] + c * r[1][0], a11 = -s * r[0][1] + c * r[1][1], a12 = -s * r[0][2] + c * r[1][2];
  r[0][0] = a00; r[0][1] = a01; r[0][2] = a02;
  r[1][0] = a10; r[1][1] = a11; r[1][2] = a12;
  return r;
}

const ident = () => [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const apply = (m, v) => [
  m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
  m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
  m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
];
const transpose = (m) => [
  [m[0][0], m[1][0], m[2][0]],
  [m[0][1], m[1][1], m[2][1]],
  [m[0][2], m[1][2], m[2][2]],
];

/** GCRS -> mean ECLIPTIC & mean equinox of date (x = mean equinox, z = ecliptic pole of date). */
function eclipticOfDateMatrix(T) {
  const { gamb, phib, psib } = fwAngles(T);
  return rz(-psib, rx(phib, rz(gamb, ident())));
}

/** GCRS -> mean EQUATOR & equinox of date (bias + precession, IAU 2006). */
function precessionMatrix(T) {
  const { gamb, phib, psib, epsa } = fwAngles(T);
  return rx(-epsa, rz(-psib, rx(phib, rz(gamb, ident()))));
}

/** Unit vector (GCRS) of the mean celestial pole of date. */
function meanPoleOfDate(T) {
  return apply(transpose(precessionMatrix(T)), [0, 0, 1]);
}

/** Unit vector (GCRS) of the mean ecliptic pole of date. */
function eclipticPoleOfDate(T) {
  return apply(transpose(eclipticOfDateMatrix(T)), [0, 0, 1]);
}

// ---- IAU 2000B nutation (77 luni-solar terms; units 0.1 microarcsec) ----
const NUT2000B = [
  [0, 0, 0, 0, 1, -172064161, -174666, 33386, 92052331, 9086, 15377],
  [0, 0, 2, -2, 2, -13170906, -1675, -13696, 5730336, -3015, -4587],
  [0, 0, 2, 0, 2, -2276413, -234, 2796, 978459, -485, 1374],
  [0, 0, 0, 0, 2, 2074554, 207, -698, -897492, 470, -291],
  [0, 1, 0, 0, 0, 1475877, -3633, 11817, 73871, -184, -1924],
  [0, 1, 2, -2, 2, -516821, 1226, -524, 224386, -677, -174],
  [1, 0, 0, 0, 0, 711159, 73, -872, -6750, 0, 358],
  [0, 0, 2, 0, 1, -387298, -367, 380, 200728, 18, 318],
  [1, 0, 2, 0, 2, -301461, -36, 816, 129025, -63, 367],
  [0, -1, 2, -2, 2, 215829, -494, 111, -95929, 299, 132],
  [0, 0, 2, -2, 1, 128227, 137, 181, -68982, -9, 39],
  [-1, 0, 2, 0, 2, 123457, 11, 19, -53311, 32, -4],
  [-1, 0, 0, 2, 0, 156994, 10, -168, -1235, 0, 82],
  [1, 0, 0, 0, 1, 63110, 63, 27, -33228, 0, -9],
  [-1, 0, 0, 0, 1, -57976, -63, -189, 31429, 0, -75],
  [-1, 0, 2, 2, 2, -59641, -11, 149, 25543, -11, 66],
  [1, 0, 2, 0, 1, -51613, -42, 129, 26366, 0, 78],
  [-2, 0, 2, 0, 1, 45893, 50, 31, -24236, -10, 20],
  [0, 0, 0, 2, 0, 63384, 11, -150, -1220, 0, 29],
  [0, 0, 2, 2, 2, -38571, -1, 158, 16452, -11, 68],
  [0, -2, 2, -2, 2, 32481, 0, 0, -13870, 0, 0],
  [-2, 0, 0, 2, 0, -47722, 0, -18, 477, 0, -25],
  [2, 0, 2, 0, 2, -31046, -1, 131, 13238, -11, 59],
  [1, 0, 2, -2, 2, 28593, 0, -1, -12338, 10, -3],
  [-1, 0, 2, 0, 1, 20441, 21, 10, -10758, 0, -3],
  [2, 0, 0, 0, 0, 29243, 0, -74, -609, 0, 13],
  [0, 0, 2, 0, 0, 25887, 0, -66, -550, 0, 11],
  [0, 1, 0, 0, 1, -14053, -25, 79, 8551, -2, -45],
  [-1, 0, 0, 2, 1, 15164, 10, 11, -8001, 0, -1],
  [0, 2, 2, -2, 2, -15794, 72, -16, 6850, -42, -5],
  [0, 0, -2, 2, 0, 21783, 0, 13, -167, 0, 13],
  [1, 0, 0, -2, 1, -12873, -10, -37, 6953, 0, -14],
  [0, -1, 0, 0, 1, -12654, 11, 63, 6415, 0, 26],
  [-1, 0, 2, 2, 1, -10204, 0, 25, 5222, 0, 15],
  [0, 2, 0, 0, 0, 16707, -85, -10, 168, -1, 10],
  [1, 0, 2, 2, 2, -7691, 0, 44, 3268, 0, 19],
  [-2, 0, 2, 0, 0, -11024, 0, -14, 104, 0, 2],
  [0, 1, 2, 0, 2, 7566, -21, -11, -3250, 0, -5],
  [0, 0, 2, 2, 1, -6637, -11, 25, 3353, 0, 14],
  [0, -1, 2, 0, 2, -7141, 21, 8, 3070, 0, 4],
  [0, 0, 0, 2, 1, -6302, -11, 2, 3272, 0, 4],
  [1, 0, 2, -2, 1, 5800, 10, 2, -3045, 0, -1],
  [2, 0, 2, -2, 2, 6443, 0, -7, -2768, 0, -4],
  [-2, 0, 0, 2, 1, -5774, -11, -15, 3041, 0, -5],
  [2, 0, 2, 0, 1, -5350, 0, 21, 2695, 0, 12],
  [0, -1, 2, -2, 1, -4752, -11, -3, 2719, 0, -3],
  [0, 0, 0, -2, 1, -4940, -11, -21, 2720, 0, -9],
  [-1, -1, 0, 2, 0, 7350, 0, -8, -51, 0, 4],
  [2, 0, 0, -2, 1, 4065, 0, 6, -2206, 0, 1],
  [1, 0, 0, 2, 0, 6579, 0, -24, -199, 0, 2],
  [0, 1, 2, -2, 1, 3579, 0, 5, -1900, 0, 1],
  [1, -1, 0, 0, 0, 4725, 0, -6, -41, 0, 3],
  [-2, 0, 2, 0, 2, -3075, 0, -2, 1313, 0, -1],
  [3, 0, 2, 0, 2, -2904, 0, 15, 1233, 0, 7],
  [0, -1, 0, 2, 0, 4348, 0, -10, -81, 0, 2],
  [1, -1, 2, 0, 2, -2878, 0, 8, 1232, 0, 4],
  [0, 0, 0, 1, 0, -4230, 0, 5, -20, 0, -2],
  [-1, -1, 2, 2, 2, -2819, 0, 7, 1207, 0, 3],
  [-1, 0, 2, 0, 0, -4056, 0, 5, 40, 0, -2],
  [0, -1, 2, 2, 2, -2647, 0, 11, 1129, 0, 5],
  [-2, 0, 0, 0, 1, -2294, 0, -10, 1266, 0, -4],
  [1, 1, 2, 0, 2, 2481, 0, -7, -1062, 0, -3],
  [2, 0, 0, 0, 1, 2179, 0, -2, -1129, 0, -2],
  [-1, 1, 0, 1, 0, 3276, 0, 1, -9, 0, 0],
  [1, 1, 0, 0, 0, -3389, 0, 5, 35, 0, -2],
  [1, 0, 2, 0, 0, 3339, 0, -13, -107, 0, 1],
  [-1, 0, 2, -2, 1, -1987, 0, -6, 1073, 0, -2],
  [1, 0, 0, 0, 2, -1981, 0, 0, 854, 0, 0],
  [-1, 0, 0, 1, 0, 4026, 0, -353, -553, 0, -139],
  [0, 0, 2, 1, 2, 1660, 0, -5, -710, 0, -2],
  [-1, 0, 2, 4, 2, -1521, 0, 9, 647, 0, 4],
  [-1, 1, 0, 1, 1, 1314, 0, 0, -700, 0, 0],
  [0, -2, 2, -2, 1, -1283, 0, 0, 672, 0, 0],
  [1, 0, 2, 2, 1, -1331, 0, 8, 663, 0, 4],
  [-2, 0, 2, 2, 2, 1383, 0, -2, -594, 0, -2],
  [-1, 0, 0, 0, 2, 1405, 0, 4, -610, 0, 2],
  [1, 1, 2, -2, 2, 1290, 0, 0, -556, 0, 0],
];
const U2AS = 1e-7; // 0.1 microarcsec -> arcsec
const fmod = (a, b) => a - b * Math.trunc(a / b);

/** Delaunay arguments (rad), ERFA nut00b 2-term form. */
function delaunay(T) {
  return {
    l:  fmod(485868.249036 + 1717915923.2178 * T, TURNAS) * AS2R,
    lp: fmod(1287104.79305 + 129596581.0481 * T, TURNAS) * AS2R,
    F:  fmod(335779.526232 + 1739527262.8478 * T, TURNAS) * AS2R,
    D:  fmod(1072260.70369 + 1602961601.2090 * T, TURNAS) * AS2R,
    Om: fmod(450160.398036 - 6962890.5431 * T, TURNAS) * AS2R,
  };
}

/** IAU 2000B nutation: { dpsi, deps } in ARCSEC. */
function nutation2000B(T) {
  const { l, lp, F, D, Om } = delaunay(T);
  let dp = 0, de = 0;
  for (let i = NUT2000B.length - 1; i >= 0; i--) {
    const r = NUT2000B[i];
    const arg = fmod(r[0] * l + r[1] * lp + r[2] * F + r[3] * D + r[4] * Om, 2 * Math.PI);
    const s = Math.sin(arg), c = Math.cos(arg);
    dp += (r[5] + r[6] * T) * s + r[7] * c;
    de += (r[8] + r[9] * T) * c + r[10] * s;
  }
  return { dpsi: dp * U2AS - 0.135e-3, deps: de * U2AS + 0.388e-3 };
}

/** IAU 2006/2000A nutation: { dpsi, deps } in ARCSEC. */
function nutation(T) {
  return NUT_A.nutation(T);
}

/** True obliquity in radians / degrees (mean obliquity + delta epsilon). */
function trueObliquityRad(T) {
  return meanObliquityRad(T) + nutation(T).deps * AS2R;
}
function trueObliquityDeg(T) {
  return trueObliquityRad(T) / DEG;
}

/** The complementary terms of the equation of the equinoxes (ARCSEC). */
function eqeqComplementary(T) {
  return NUT_A.eqeqComplementary(T);
}

/** GCRS vector -> apparent ecliptic of date: { lonDeg (true equinox of date), latDeg, lonMeanDeg }. */
function apparentEclipticOfDate(vGcrs, T) {
  const w = apply(eclipticOfDateMatrix(T), vGcrs);
  const lonMean = Math.atan2(w[1], w[0]) / DEG;
  const lat = Math.atan2(w[2], Math.hypot(w[0], w[1])) / DEG;
  const { dpsi } = nutation(T);
  const lon = lonMean + dpsi / 3600;
  return {
    lonDeg: ((lon % 360) + 360) % 360,
    latDeg: lat,
    lonMeanDeg: ((lonMean % 360) + 360) % 360,
  };
}

/** GCRS vector -> fixed J2000 ecliptic (eps0 = 84381.406"): { lonDeg, latDeg }. */
const EPS0 = 84381.406 * AS2R, cE0 = Math.cos(EPS0), sE0 = Math.sin(EPS0);
function eclipticJ2000(v) {
  const y = v[1] * cE0 + v[2] * sE0;
  const z = -v[1] * sE0 + v[2] * cE0;
  const lon = Math.atan2(y, v[0]) / DEG;
  return {
    lonDeg: ((lon % 360) + 360) % 360,
    latDeg: Math.atan2(z, Math.hypot(v[0], y)) / DEG,
  };
}

// ---- Earth rotation (IAU 2006) ----
/** Earth Rotation Angle (deg) from UT1 Julian day. */
function eraDeg(jdUT1) {
  const du = jdUT1 - J2000_JD;
  const f = du % 1.0;
  const t = (0.7790572732640 + 0.00273781191135448 * du + f) % 1.0;
  return ((t * 360) % 360 + 360) % 360;
}

/** GMST (deg), IAU 2006: ERA + polynomial in TT centuries (Capitaine et al. 2005). */
function gmstDeg(jdUT1, T) {
  const p =
    0.014506 +
    4612.156534 * T +
    1.3915817 * T * T -
    0.00000044 * T * T * T -
    0.000029956 * T ** 4 -
    0.0000000368 * T ** 5;
  const g = eraDeg(jdUT1) + p / 3600;
  return ((g % 360) + 360) % 360;
}

/** Apparent sidereal time (deg) = GMST + dpsi * cos(eps_A) + complementary terms (IAU 2006/2000A). */
function gastDeg(jdUT1, T) {
  const { dpsi } = nutation(T);
  const g = gmstDeg(jdUT1, T) + (dpsi * Math.cos(meanObliquityRad(T)) + eqeqComplementary(T)) / 3600;
  return ((g % 360) + 360) % 360;
}

// ---- TDB - TT from Earth's heliocentric state: 2 (r . v) / c^2 ----
const C_AUDAY = 173.1446326847695;
function tdbMinusTTseconds(rHelioAU, vHelioAUday) {
  const rv =
    rHelioAU[0] * vHelioAUday[0] +
    rHelioAU[1] * vHelioAUday[1] +
    rHelioAU[2] * vHelioAUday[2];
  return (2 * rv / (C_AUDAY * C_AUDAY)) * 86400;
}

module.exports = {
  KALI_JD0,
  J2000_JD,
  J2000_KALI_DAYS,
  daysOfJd,
  jdOfDays,
  centuriesOfJd,
  centuriesOfKaliDays,
  fwAngles,
  meanObliquityRad,
  meanObliquityDeg,
  trueObliquityRad,
  trueObliquityDeg,
  generalPrecessionArcsec,
  eclipticOfDateMatrix,
  precessionMatrix,
  meanPoleOfDate,
  eclipticPoleOfDate,
  nutation,
  nutation2000B,
  eqeqComplementary,
  delaunay,
  apparentEclipticOfDate,
  eclipticJ2000,
  eraDeg,
  gmstDeg,
  gastDeg,
  tdbMinusTTseconds,
  apply,
  transpose,
  NUT2000B,
  AS2R,
};
