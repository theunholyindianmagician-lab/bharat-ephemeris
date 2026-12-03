'use strict';
/**
 * प्रमाण: गणित (AS-09 zero-parameter reduction to the ecliptic & Apamandala-Calana moving ecliptic of date)
 *
 * apamandala.js — Moving Ecliptic of Date (Apamandala-Calana, AS-09).
 * Rotates J2000-inertial orbital node & inclination onto the ecliptic of date
 * using Laskar's moving ecliptic tilt eta(T) = 47.0029"/cty about Pi_0 = 174.876 deg
 * and IAU general precession p_A(T), plus the closed zero-parameter reduction to the ecliptic.
 * Ported cleanly from sphuta/engine-src/L1-jyoti/kerala/planet-helpers.ts.
 */

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

/** Linear general precession in longitude (deg / Julian century). */
const PRECESSION_DEG_PER_CTY = 1.396971;

const normalize360 = (deg) => {
  const r = deg % 360;
  const n = r < 0 ? r + 360 : r;
  return n === 360 ? 0 : n;
};

const fold180 = (deg) => {
  let d = deg % 360;
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return d;
};

/**
 * Laskar moving-ecliptic plane parameters at Julian centuries T from J2000.0.
 */
function eclipticTiltParams(T) {
  const etaDeg = (47.0029 * T - 0.06603 * T * T + 0.000598 * T ** 3) / 3600;
  const piDeg = 174.876384 + (-869.8089 * T + 0.03536 * T * T) / 3600;
  const pADeg = (5029.0966 * T + 1.11113 * T * T - 0.000006 * T ** 3) / 3600;
  return {
    etaDeg,
    piDeg,
    pADeg,
    psiDeg: piDeg + pADeg,
  };
}

/**
 * Reduce J2000-inertial orbital node & inclination to the moving ecliptic of date (AS-09).
 * Inputs (node, nodeRInertial, i, iRInertial) are J2000-inertial (not precession-baked),
 * in degrees and degrees/Julian century; T is Julian centuries from J2000.0.
 */
function eclipticOfDate(node, nodeRInertial, i, iRInertial, T) {
  const sinD = (x) => Math.sin(x * DEG2RAD);
  const cosD = (x) => Math.cos(x * DEG2RAD);
  const Om0 = node + nodeRInertial * T;
  const i0 = i + iRInertial * T;
  const { etaDeg, piDeg, psiDeg } = eclipticTiltParams(T);
  const d = Om0 - piDeg;
  const A = sinD(i0) * sinD(d);
  const B = -sinD(etaDeg) * cosD(i0) + cosD(etaDeg) * sinD(i0) * cosD(d);
  const iOfDate =
    RAD2DEG *
    Math.atan2(
      Math.hypot(A, B),
      cosD(i0) * cosD(etaDeg) + sinD(i0) * sinD(etaDeg) * cosD(d)
    );
  const nodeOfDate = psiDeg + RAD2DEG * Math.atan2(A, B);
  return { i: iOfDate, node: normalize360(nodeOfDate) };
}

/**
 * AS-09 zero-parameter reduction to the ecliptic (2nd-order in tan^2(i/2)), degrees:
 *   Delta_lambda_red = -tan^2(i/2) * sin(2u) + 0.5 * tan^4(i/2) * sin(4u)
 */
function zeroParamEclipticReductionDeg(argumentOfLatitudeDeg, inclDeg) {
  const u = argumentOfLatitudeDeg * DEG2RAD;
  const t = Math.tan(0.5 * inclDeg * DEG2RAD);
  const t2 = t * t;
  const t4 = t2 * t2;
  return (-t2 * Math.sin(2 * u) + 0.5 * t4 * Math.sin(4 * u)) * RAD2DEG;
}

/**
 * Exact spherical reduction to the ecliptic atan2(cos(i)*sin(u), cos(u)) - u, degrees.
 */
function exactEclipticReductionDeg(argumentOfLatitudeDeg, inclDeg) {
  const uRad = argumentOfLatitudeDeg * DEG2RAD;
  const iRad = inclDeg * DEG2RAD;
  const redDeg = Math.atan2(Math.cos(iRad) * Math.sin(uRad), Math.cos(uRad)) * RAD2DEG;
  return fold180(redDeg - argumentOfLatitudeDeg);
}

module.exports = {
  PRECESSION_DEG_PER_CTY,
  eclipticTiltParams,
  eclipticOfDate,
  zeroParamEclipticReductionDeg,
  exactEclipticReductionDeg,
};
