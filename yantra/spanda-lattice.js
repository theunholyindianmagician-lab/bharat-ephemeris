'use strict';
/**
 * spanda-lattice.js — The Fundamental Integer & Rational Arithmetic Lattice
 *
 * In Surya-Siddhanta, space and time are not continuous floating-point approximations;
 * they are discrete, harmonic integer partitions of the star-wheel's revolution (bhacakra).
 *
 * 1 Star-Wheel Turn (नाक्षत्र अहोरात्र) = 360° = 21,600' = 1,296,000"
 * On the Spanda Lattice: N = 1,640,250,000,000 Spandas (2^7 * 3^8 * 5^9) — the owner's final N (2026-10-28; until then
 * 2^7 * 3^8 * 5^8, a fifth of it). The Bhāgavata 3.11 ladder is whole on it: paramāṇu 500, aṇu 1,000, trasareṇu 3,000,
 * truṭi 9,000 … ghaṭikā 27,337,500,000; 1" = 1,265,625.
 *
 * 1 Spanda ≈ 0.0525 microseconds of time
 * 1 Arc-Spanda ≈ 0.790 micro-arcseconds of space
 *
 * Every celestial calculation is represented as an exact rational [numerator, denominator]
 * evaluated with BigInt arithmetic with zero floating-point rounding error.
 */

// ── Greatest Common Divisor (Euclidean on BigInt) ───────────────────────────
function gcdBigInt(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b !== 0n) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a;
}

// ── Exact Rational Class Q ──────────────────────────────────────────────────
class Rational {
  constructor(n, d = 1n) {
    n = BigInt(n);
    d = BigInt(d);
    if (d === 0n) throw new RangeError('Rational: Division by zero');
    if (d < 0n) {
      n = -n;
      d = -d;
    }
    const g = gcdBigInt(n, d) || 1n;
    this.n = n / g;
    this.d = d / g;
  }

  add(other) {
    const o = Rational.from(other);
    return new Rational(this.n * o.d + o.n * this.d, this.d * o.d);
  }

  sub(other) {
    const o = Rational.from(other);
    return new Rational(this.n * o.d - o.n * this.d, this.d * o.d);
  }

  mul(other) {
    const o = Rational.from(other);
    return new Rational(this.n * o.n, this.d * o.d);
  }

  div(other) {
    const o = Rational.from(other);
    if (o.n === 0n) throw new RangeError('Rational: Division by zero');
    return new Rational(this.n * o.d, this.d * o.n);
  }

  neg() {
    return new Rational(-this.n, this.d);
  }

  abs() {
    return this.n < 0n ? new Rational(-this.n, this.d) : this;
  }

  cmp(other) {
    const o = Rational.from(other);
    const diff = this.n * o.d - o.n * this.d;
    return diff < 0n ? -1 : diff > 0n ? 1 : 0;
  }

  eq(other) { return this.cmp(other) === 0; }
  lt(other) { return this.cmp(other) < 0; }
  lte(other) { return this.cmp(other) <= 0; }
  gt(other) { return this.cmp(other) > 0; }
  gte(other) { return this.cmp(other) >= 0; }

  floor() {
    const q = this.n / this.d;
    return this.n < 0n && q * this.d !== this.n ? q - 1n : q;
  }

  ceil() {
    const q = this.n / this.d;
    return this.n > 0n && q * this.d !== this.n ? q + 1n : q;
  }

  round() {
    return this.add(new Rational(1n, 2n)).floor();
  }

  mod(modulus) {
    const m = Rational.from(modulus);
    const k = this.div(m).floor();
    return this.sub(m.mul(k));
  }

  toNumber() {
    if (this.d === 1n) return Number(this.n);
    let n = this.n;
    let d = this.d;
    while (n > 10n ** 200n || n < -(10n ** 200n) || d > 10n ** 200n) {
      n /= 10n ** 50n;
      d /= 10n ** 50n;
    }
    return Number(n) / Number(d);
  }

  toFixed(digits = 6) {
    let n = this.n;
    let d = this.d;
    while (n > 10n ** 200n || n < -(10n ** 200n) || d > 10n ** 200n) {
      n /= 10n ** 50n;
      d /= 10n ** 50n;
    }
    const factor = 10n ** BigInt(digits);
    const scaled = (n * factor) / d;
    const sign = scaled < 0n ? '-' : '';
    const absVal = scaled < 0n ? -scaled : scaled;
    const intPart = absVal / factor;
    const fracPart = (absVal % factor).toString().padStart(digits, '0');
    return `${sign}${intPart}.${fracPart}`;
  }

  toString() {
    return this.d === 1n ? this.n.toString() : `${this.n}/${this.d}`;
  }

  static from(x) {
    if (x instanceof Rational) return x;
    if (typeof x === 'bigint') return new Rational(x);
    if (typeof x === 'number') {
      if (Number.isInteger(x)) return new Rational(BigInt(x));
      const s = x.toString();
      const dot = s.indexOf('.');
      if (dot !== -1) {
        const decimals = s.length - dot - 1;
        const factor = 10 ** Math.min(decimals, 9);
        return new Rational(BigInt(Math.round(x * factor)), BigInt(factor));
      }
      return new Rational(BigInt(Math.round(x * 1000000)), 1000000n);
    }
    if (Array.isArray(x) && x.length === 2) return new Rational(x[0], x[1]);
    throw new TypeError(`Cannot convert ${x} to Rational`);
  }
}

const Q = (n, d = 1n) => new Rational(n, d);

// ── Spanda Lattice Fundamental Constants ────────────────────────────────────
// Total Spandas in one star-wheel revolution (2^7 * 3^8 * 5^9 = 1,640,250,000,000)
const SPANDAS_PER_TURN = 1640250000000n;
const N_SPANDAS = SPANDAS_PER_TURN;

// Micro-time on the Spanda Lattice
const SPANDAS_PER_ARCMIN = N_SPANDAS / 21600n;            // 75,937,500 spandas = 1'
const SPANDAS_PER_ARCSEC = SPANDAS_PER_ARCMIN / 60n;        // 1,265,625 spandas = 1"
const SPANDAS_PER_PRANA  = SPANDAS_PER_ARCMIN;             // 75,937,500 spandas = 1 breath (4.0s)
const SPANDAS_PER_PALA   = SPANDAS_PER_PRANA * 6n;         // 455,625,000 spandas = 1 vināḍī (24s)
const SPANDAS_PER_GHATI  = SPANDAS_PER_PALA * 60n;         // 27,337,500,000 spandas = 1 nāḍī (24min)
const SPANDAS_PER_DAY    = SPANDAS_PER_GHATI * 60n;        // 1,640,250,000,000 spandas = 1 day (24h)

// Panchanga Partition Constants (Exact Divisors of N)
const SPANDAS_PER_TITHI    = N_SPANDAS / 30n;              // 54,675,000,000 spandas (2 ghaṭīs of turn)
const SPANDAS_PER_KARANA   = N_SPANDAS / 60n;              // 27,337,500,000 spandas (1 ghaṭī of turn)
const SPANDAS_PER_NAKSHATRA= N_SPANDAS / 27n;              // 60,750,000,000 spandas (13°20')
const SPANDAS_PER_PADA     = N_SPANDAS / 108n;             // 15,187,500,000 spandas (200 prāṇas, 3°20')
const SPANDAS_PER_RASHI    = N_SPANDAS / 12n;              // 136,687,500,000 spandas (30°)

// Mahāyuga Fundamental Integers (SS 1.29–37)
const YUGA_CIVIL_DAYS      = 1577917828n;                  // सावन दिन in 1 Mahāyuga
const YUGA_STAR_TURNS      = 1582237828n;                  // नाक्षत्र घूर्णन in 1 Mahāyuga
const YUGA_SOLAR_YEARS     = 4320000n;                     // सौर वर्ष in 1 Mahāyuga
const YUGA_LUNAR_MONTHS    = 53433336n;                    // चान्द्र मास in 1 Mahāyuga
const YUGA_ADHIKA_MASA     = 1593336n;                     // अधिक मास in 1 Mahāyuga
const YUGA_KSHAYA_TITHI    = 25082252n;                    // क्षय तिथि in 1 Mahāyuga

// Kalpa (Day of Brahmā) Constants
const KALPA_MAHAYUGAS      = 1000n;
const KALPA_SOLAR_YEARS    = YUGA_SOLAR_YEARS * KALPA_MAHAYUGAS; // 4,320,000,000 years
const KALPA_CIVIL_DAYS     = YUGA_CIVIL_DAYS * KALPA_MAHAYUGAS;  // 1,577,917,828,000 days
const YEARS_BEFORE_KALI    = 1955880000n;                  // Years elapsed in Kalpa before Kaliyuga

// ── Spanda-Level Integer Bisection (Root-Finding) ───────────────────────────
/**
 * Finds the exact Spanda instant t in [tLow, tHigh] where monotonic fn(t) crosses target.
 * Guarantees convergence to the single exact Spanda (zero rounding error).
 */
function integerBisection(fn, target, tLow, tHigh) {
  let lo = BigInt(tLow);
  let hi = BigInt(tHigh);
  const targetQ = Rational.from(target);

  while (hi - lo > 1n) {
    const mid = (lo + hi) / 2n;
    const val = fn(mid);
    if (val.lt(targetQ)) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return hi;
}

/**
 * Pure integer square root for BigInt by the successive-mean step (the mūla of the texts; Āryabhaṭīya Gaṇita 4 extracts the root digit by digit).
 * Returns floor(sqrt(n)).
 */
function integerSqrt(n) {
  n = BigInt(n);
  if (n < 0n) throw new RangeError('Square root of negative BigInt');
  if (n === 0n) return 0n;
  let x0 = n / 2n;
  if (x0 === 0n) return 1n;
  let x1 = (x0 + n / x0) / 2n;
  while (x1 < x0) {
    x0 = x1;
    x1 = (x0 + n / x0) / 2n;
  }
  return x0;
}

// ── Spanda Dual Dynamic Constants (उन्मेष एवं निमेष) ─────────────────────────
// Spanda Unmeṣa (Natural Growth / Expansion Constant, e ≈ 2.718281828459)
const SPANDA_GROWTH_E = Q(49171n, 18089n);

// Spanda Nimeṣa (Natural Contraction Constant, 1/e ≈ 0.367879441171)
const SPANDA_CONTRACTION_INV_E = Q(18089n, 49171n);

// Fundamental Invariant: Unmeṣa · Nimeṣa = 1 (अखण्ड पूर्णता)
const SPANDA_HARMONIC_PRODUCT = SPANDA_GROWTH_E.mul(SPANDA_CONTRACTION_INV_E); // exactly 1/1

module.exports = {
  Rational,
  Q,
  gcdBigInt,
  integerSqrt,
  SPANDA_GROWTH_E,
  SPANDA_CONTRACTION_INV_E,
  SPANDA_HARMONIC_PRODUCT,
  SPANDAS_PER_TURN,
  N_SPANDAS,
  SPANDAS_PER_ARCMIN,
  SPANDAS_PER_ARCSEC,
  SPANDAS_PER_PRANA,
  SPANDAS_PER_PALA,
  SPANDAS_PER_GHATI,
  SPANDAS_PER_DAY,
  SPANDAS_PER_TITHI,
  SPANDAS_PER_KARANA,
  SPANDAS_PER_NAKSHATRA,
  SPANDAS_PER_PADA,
  SPANDAS_PER_RASHI,
  YUGA_CIVIL_DAYS,
  YUGA_STAR_TURNS,
  YUGA_SOLAR_YEARS,
  YUGA_LUNAR_MONTHS,
  YUGA_ADHIKA_MASA,
  YUGA_KSHAYA_TITHI,
  KALPA_MAHAYUGAS,
  KALPA_SOLAR_YEARS,
  KALPA_CIVIL_DAYS,
  YEARS_BEFORE_KALI,
  integerBisection,
};
