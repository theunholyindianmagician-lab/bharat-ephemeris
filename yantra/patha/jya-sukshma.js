'use strict';
/**
 * jya-sukshma.js — सुक्ष्म ज्या साधन: 24-term jyā with second-difference quadratic
 * interpolation, Mādhava continuous series, linear table interpolation, and exact
 * 1-spanda bracket chord inverse.
 *
 * प्रमाण: पाठ (SS 2.15-22 24-term jyā table and its differences; Khaṇḍakhādyaka 9.8
 * quadratic interpolation form as specified) · गणित (rational chord inversion on the
 * spanda lattice N = 30^8; Mādhava sine via sphuta.js).
 */

const { Rational, Q, N_SPANDAS, SPANDAS_PER_ARCMIN } = require('../spanda-lattice');
const S = require('./sphuta.js');

const N = N_SPANDAS;
const HALF = N / 2n;
const QUARTER = N / 4n;
const KALA = SPANDAS_PER_ARCMIN;
const R_KALA = 3438n;
const R = R_KALA * KALA;
const STEP_KALA = 225n;
const STEP = STEP_KALA * KALA;
const JYA_TABLE = Object.freeze(S.JYA.map((v) => BigInt(v)));
const S_MADHAVA = S.withSine('madhava');

const qOf = (x) => (x instanceof Rational ? x : Rational.from(x));

/** Linear table interpolation on SS 2.15-22 24-term jyā table (exact Rational spandas). */
function jyaLinear(a) {
  let x = qOf(a).mod(N);
  let sg = 1n;
  if (x.gt(HALF)) {
    x = x.sub(HALF);
    sg = -1n;
  }
  if (x.gt(QUARTER)) x = qOf(HALF).sub(x);
  if (x.eq(QUARTER)) return Q(sg * R, 1n);
  const k = Number(x.div(STEP).floor());
  const f = x.sub(BigInt(k) * STEP);
  const j0 = JYA_TABLE[k] * KALA;
  const j1 = JYA_TABLE[k + 1] * KALA;
  const val = qOf(j0).add(qOf(j1 - j0).mul(f).div(STEP));
  return val.mul(sg);
}

/**
 * Brahmagupta / Khaṇḍakhādyaka 9.8 style second-difference quadratic interpolation on
 * the 24-entry SS 2.15-22 jyā table (inputs and outputs as exact Rational spandas).
 */
function jyaQuadraticSd(a) {
  let x = qOf(a).mod(N);
  let sg = 1n;
  if (x.gt(HALF)) {
    x = x.sub(HALF);
    sg = -1n;
  }
  if (x.gt(QUARTER)) x = qOf(HALF).sub(x);
  if (x.eq(QUARTER)) return Q(sg * R, 1n);

  let k = Number(x.div(STEP).floor());
  if (k < 0) k = 0;
  if (k > 23) k = 23;

  const f = x.sub(BigInt(k) * STEP);
  if (f.eq(0n)) return Q(sg * JYA_TABLE[k] * KALA, 1n);

  const theta = f.div(STEP);
  const Jk = JYA_TABLE[k];
  const Dk = k === 0 ? JYA_TABLE[1] - JYA_TABLE[0] : JYA_TABLE[k] - JYA_TABLE[k - 1];
  const Dk1 = JYA_TABLE[k + 1] - JYA_TABLE[k];

  const t1 = theta.mul(Q(Dk + Dk1, 2n));
  const t2 = theta.mul(theta).mul(Q(Dk1 - Dk, 2n));
  let valKala = qOf(Jk).add(t1).add(t2).mul(KALA);
  if (valKala.gt(R)) valKala = qOf(R);
  if (valKala.lt(0n)) valKala = qOf(0n);
  return valKala.mul(sg);
}

/** Continuous Mādhava sine evaluated via sphuta.withSine('madhava') in Rational spandas. */
function jyaMadhava(a) {
  const x = qOf(a).mod(N);
  const deg = (x.toNumber() * 360) / Number(N);
  const arcmin = S_MADHAVA.jya(deg);
  return Rational.from(arcmin).mul(KALA);
}

/** Sub-kalā jyā dispatcher: mode in {'quadratic' (default), 'madhava', 'table' | 'linear'}. */
function jyaSukshma(a, mode = 'quadratic') {
  if (mode === 'madhava') return jyaMadhava(a);
  if (mode === 'table' || mode === 'linear') return jyaLinear(a);
  return jyaQuadraticSd(a);
}

/**
 * Exact inverse jyā (dhanus) using binary search down to a 1-spanda bracket [lo, hi],
 * followed by exact rational chord interpolation on [lo, hi].
 */
function dhanusSukshma(j, mode = 'quadratic') {
  let jq = qOf(j);
  const negR = qOf(-R);
  const posR = qOf(R);
  if (jq.lt(negR)) jq = negR;
  if (jq.gt(posR)) jq = posR;

  const sg = jq.lt(0n) ? -1n : 1n;
  const y = jq.abs();
  if (y.eq(R)) return Q(sg * QUARTER, 1n);

  let k = 0;
  let found = false;
  for (let i = 0; i < 24; i++) {
    const j0t = JYA_TABLE[i] * KALA;
    const j1t = JYA_TABLE[i + 1] * KALA;
    if (y.gte(j0t) && y.lte(j1t)) {
      k = i;
      found = true;
      break;
    }
  }
  if (!found) {
    k = Number(y.div(STEP).floor());
    if (k > 23) k = 23;
  }

  let lo = BigInt(k) * STEP;
  let hi = BigInt(k + 1) * STEP;
  for (let iter = 0; iter < 200; iter++) {
    if (hi - lo <= 1n) break;
    const mid = (lo + hi) / 2n;
    const jm = jyaSukshma(mid, mode);
    if (jm.lt(y)) lo = mid;
    else hi = mid;
  }

  const vlo = jyaSukshma(lo, mode);
  const vhi = jyaSukshma(hi, mode);
  const res = vhi.eq(vlo)
    ? qOf(lo)
    : qOf(lo).add(y.sub(vlo).div(vhi.sub(vlo)).mul(hi - lo));
  return res.mul(sg);
}

module.exports = Object.freeze({
  N,
  HALF,
  QUARTER,
  KALA,
  R_KALA,
  R,
  STEP_KALA,
  STEP,
  JYA_TABLE,
  jyaLinear,
  jyaQuadraticSd,
  jyaMadhava,
  jyaSukshma,
  dhanusSukshma,
});
