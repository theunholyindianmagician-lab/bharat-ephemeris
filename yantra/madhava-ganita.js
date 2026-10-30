'use strict';
/**
 * madhava-ganita.js — माधव-गणित: the sine, the arc and π of the Kerala school, for the bīja tier
 *
 *   ज्या (jyā)  Mādhava's sine series in Kaṭapayādi (Yuktidīpikā / Kriyākramakarī):
 *              Rsin s = s − (s/q)³·[c₁ − (s/q)²·[c₂ − (s/q)²·[c₃ − (s/q)²·[c₄ − (s/q)²·c₅]]]],   q = 5400′
 *              c₁ = 2220′39″40‴ nirviddhāṅganarendraruṅ, c₂ = 273′57″47‴ sarvārthaśīlasthiro, c₃ = 16′05″41‴ kavīśanicaya,
 *              c₄ = 33″06‴ tunnabala, c₅ = 44‴ vidvān;  R = 3437′44″48‴.
 *   सारणी     the 24 jyās at every 225′ from that series (Mādhava's table, "śreṣṭhaṃ nāma variṣṭhānāṃ …" reproduced to the third).
 *   चाप (cāpa) the arc from a jyā (SS 2.33's inverse) by Mādhava's arc series  arctan z = z − z³/3 + z⁵/5 − …  (Yuktibhāṣā 6),
 *              brought within |z| ≤ 2 − √3 by the tri-karaṇī step  arctan z = π/6 + arctan((√3·z − 1)/(√3 + z))  — the 1/√3 of the
 *              √12 series — so that a handful of terms suffice.
 *   π         Mādhava's √12 series (Tantrasaṅgraha 2.287 / Kriyākramakarī), √3 the tri-karaṇī of the Śulba (25-digit rational).
 * All in IEEE doubles for speed; every function agrees with the library's own trigonometry to better than 1e-12 of a degree
 * where it should, and with the Kaṭapayādi coefficients' rounding (≈ 1e-7 relative, 0.02″) where Mādhava's numbers set the limit.
 */
const { PI_RATIONAL, TRI_KARANI_SQRT3_RATIONAL } = require('./purnanka-cosmic-constants');

const PI = PI_RATIONAL.toNumber();                        // Mādhava √12 series
const SQRT3 = TRI_KARANI_SQRT3_RATIONAL.toNumber();       // tri-karaṇī
const TAN15 = 2 - SQRT3;                                  // tan 15°
const R_MIN = 3437 + 44 / 60 + 48 / 3600;                 // 3437′44″48‴ in minutes
const Q = 5400;
const C1 = 7994380 / 3600, C2 = 986267 / 3600, C3 = 57941 / 3600, C4 = 1986 / 3600, C5 = 44 / 3600;
const RAD = PI / 180;

/** Mādhava's Rsin for an arc s in minutes, 0 ≤ s ≤ 5400 (in minutes, on R = 3437′44″48‴). */
function rsinQuadrant(s) {
  const x = s / Q, x2 = x * x;
  return s - x * x2 * (C1 - x2 * (C2 - x2 * (C3 - x2 * (C4 - x2 * C5))));
}
/** jyā of an angle in degrees, as a unit sine (Rsin ÷ R), any angle. */
function jya(deg) {
  let d = deg % 360; if (d < 0) d += 360;
  let sign = 1;
  if (d >= 180) { d -= 180; sign = -1; }
  if (d > 90) d = 180 - d;
  return sign * rsinQuadrant(d * 60) / R_MIN;
}
/** koṭijyā (cosine) in degrees. */
const kojya = (deg) => jya(deg + 90);

/** Mādhava's arc series on |z| ≤ 2 − √3. */
function arcSeries(z) {
  const z2 = z * z; let term = z, sum = z;
  for (let k = 1; k < 40; k++) { term *= -z2; const add = term / (2 * k + 1); sum += add; if (Math.abs(add) < 1e-18) break; }
  return sum;
}
/** arctan z in radians: reciprocal for |z| > 1, the tri-karaṇī step for z > tan 15°, then Mādhava's series. */
function arctan(z) {
  if (z < 0) return -arctan(-z);
  if (z > 1) return PI / 2 - arctan(1 / z);
  if (z > TAN15) return PI / 6 + arcSeries((SQRT3 * z - 1) / (SQRT3 + z));
  return arcSeries(z);
}
/** cāpa of (y, x): the full-circle arc in degrees [0, 360) of the point (x, y). */
function capa(y, x) {
  if (x === 0 && y === 0) return 0;
  let a;
  if (Math.abs(x) >= Math.abs(y)) { a = arctan(y / x); if (x < 0) a += PI; }
  else { a = PI / 2 - arctan(x / y); if (y < 0) a += PI; }
  let d = a / RAD; d %= 360; if (d < 0) d += 360;
  return d;
}
/** cāpa of a unit jyā (arcsine), degrees in [−90, 90]: SS 2.33's inverse. */
function capaOfJya(s) {
  const c = Math.sqrt(Math.max(0, 1 - s * s));
  const d = capa(s, c);
  return d > 180 ? d - 360 : d;
}
/** Mādhava's table: the 24 Rsines at 225′ steps (minutes), from his series, rounded to the third. */
const MADHAVA_JYA_TABLE = Object.freeze(Array.from({ length: 24 }, (_, i) => Math.round(rsinQuadrant(225 * (i + 1)) * 3600) / 3600));

module.exports = { PI, SQRT3, R_MIN, jya, kojya, arctan, capa, capaOfJya, rsinQuadrant, MADHAVA_JYA_TABLE };
