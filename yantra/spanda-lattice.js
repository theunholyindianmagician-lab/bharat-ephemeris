'use strict';
/**
 * प्रमाण: गणित (exact integers and rationals on the lattice) · स्वामी-परम्परा D1/D1a/D1c: N = 30⁸ per nākṣatra turn, the pure turn clock · पाठ SS 1.11–12, 1.34, 1.37 (the units of the turn; R and S)
 * spanda-lattice.js — The Fundamental Integer & Rational Arithmetic Lattice
 *
 * In Surya-Siddhanta, space and time are not continuous floating-point approximations;
 * they are discrete, harmonic integer partitions of the star-wheel's revolution (bhacakra).
 *
 * 1 Star-Wheel Turn (नाक्षत्र अहोरात्र) = 360° = 21,600' = 1,296,000"
 * On the Spanda Lattice: N = 30⁸ = 656,100,000,000 Spandas (2^8 * 3^8 * 5^8) to the TURN — owner decisions D1/D1a
 * (2026-10-29; the nākṣatra ahorātra of SS 1.11–12; until then 2^7 * 3^8 * 5^9). The Bhāgavata 3.11 ladder is whole on it:
 * paramāṇu 200, aṇu 400, trasareṇu 1,200, truṭi 3,600 … ghaṭikā 10,935,000,000, muhūrta 30⁷; 1" = 506,250.
 * Pure turn clock (D1c, Design A): EVERY time count is in spandas of the turn. A civil (sāvana) day is not a whole number of
 * them: it is N·R/S = 259,526,559,737,700,000,000 / 394,479,457 spandas (R/S = 1,582,237,828 / 1,577,917,828, SS 1.34/1.37;
 * 394,479,457 is prime), so civil days enter only through turnSpandasOfDays, exactly. The nākṣatra second (1/86,400 of the
 * turn) is 7,593,750 spandas; the civil second is 3,003,779,626,593,750 / 394,479,457 ≈ 7,614,540.056 (D1d).
 *
 * 1 Spanda = 1/30⁸ of the turn ≈ 0.1313 microseconds of (sidereal) time
 * 1 Arc-Spanda ≈ 1.975 micro-arcseconds of space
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
// Total Spandas in one star-wheel revolution: 30⁸ = 2^8 * 3^8 * 5^8 = 656,100,000,000 (D1; D1a: of the nākṣatra turn)
const SPANDAS_PER_TURN = 656100000000n;
const N_SPANDAS = SPANDAS_PER_TURN;
const DESIGN = 'A';                                        // D1c: the pure turn clock — every time count is in spandas of the turn

// Micro-time on the Spanda Lattice (every unit of the TURN: SS 1.11–12, a prāṇa is one kalā of it)
const SPANDAS_PER_ARCMIN = N_SPANDAS / 21600n;            // 30,375,000 spandas = 1'
const SPANDAS_PER_ARCSEC = SPANDAS_PER_ARCMIN / 60n;        // 506,250 spandas = 1" (2·3⁴·5⁵)
const SPANDAS_PER_PRANA  = SPANDAS_PER_ARCMIN;             // 30,375,000 spandas = 1 prāṇa of the turn (3.98908 civil s)
const SPANDAS_PER_PALA   = SPANDAS_PER_PRANA * 6n;         // 182,250,000 spandas = 1 vināḍī (pala) of the turn
const SPANDAS_PER_GHATI  = SPANDAS_PER_PALA * 60n;         // 10,935,000,000 spandas = 1 nāḍī (ghaṭī) of the turn = 6°
const SPANDAS_PER_DAY    = SPANDAS_PER_GHATI * 60n;        // 656,100,000,000 spandas = the nākṣatra ahorātra (one turn, SS 1.12)

// Panchanga Partition Constants (Exact Divisors of N)
const SPANDAS_PER_TITHI    = N_SPANDAS / 30n;              // 21,870,000,000 spandas (2 ghaṭīs of turn = a muhūrta = 30⁷)
const SPANDAS_PER_KARANA   = N_SPANDAS / 60n;              // 10,935,000,000 spandas (1 ghaṭī of turn)
const SPANDAS_PER_NAKSHATRA= N_SPANDAS / 27n;              // 24,300,000,000 spandas (13°20')
const SPANDAS_PER_PADA     = N_SPANDAS / 108n;             // 6,075,000,000 spandas (200 prāṇas, 3°20')
const SPANDAS_PER_RASHI    = N_SPANDAS / 12n;              // 54,675,000,000 spandas (30°)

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

// ── The pure turn clock (D1c, Design A): civil time enters as an exact rational of the turn ──────────────────────
// A civil day is R/S turns (SS 1.34, 1.37: R = 1,582,237,828 star-risings while S = 1,577,917,828 civil days pass). gcd(R, S) = 4,
// and R/4 = 395,559,457 and S/4 = 394,479,457 are both prime, so the civil day is never a whole number of spandas:
// N·R/S = 259,526,559,737,700,000,000 / 394,479,457 ≈ 657,896,260,837.988. Mean motions on this clock are counted on N·R
// (frac(rev·τ/(N·R))), which is the text's own count by the civil day (SS 14.19) exactly: τ/(N·R) = days/S.
const SAVANA_DAY_SPANDAS   = Q(N_SPANDAS * YUGA_STAR_TURNS, YUGA_CIVIL_DAYS);   // spandas of the turn in one civil day (exact)
const NAKSHATRA_SECOND_SPANDAS = N_SPANDAS / 86400n;       // 7,593,750: 1/86,400 of the turn (D1d)
const CIVIL_SECOND_SPANDAS = SAVANA_DAY_SPANDAS.div(Q(86400n));  // 3,003,779,626,593,750 / 394,479,457 ≈ 7,614,540.056 (D1d)
const PARAMANU_SPANDAS     = N_SPANDAS / 3280500000n;      // 200: the Bhāgavata 3.11 paramāṇu, read on the turn (स्वामी-परम्परा, O4)
// the units that are not whole on 30⁸ are carried as exact rationals (O7): the tatpara (1/60″ of arc), and the turn's millisecond
// and microsecond (of the nākṣatra second)
const TATPARA_SPANDAS      = Q(N_SPANDAS, 77760000n);      // 16,875/2
const NAKSHATRA_MS_SPANDAS = Q(N_SPANDAS, 86400000n);      // 30,375/4
const NAKSHATRA_US_SPANDAS = Q(N_SPANDAS, 86400000000n);   // 243/32
const floorDivB = (a, b) => { const q = a / b; return (a % b !== 0n && (a < 0n) !== (b < 0n)) ? q - 1n : q; };
/**
 * Civil days (since any civil origin) → spandas of the turn, the one door of civil time (D1c). A BigInt, a Rational or a
 * whole number is carried EXACTLY (days·N·R/S, a rational with denominator dividing 394,479,457); a fractional float number of
 * days (a measured or bracketing instant) is put on the turn lattice: the nearest whole spanda (≤ ½ spanda = 66 ns).
 */
function turnSpandasOfDays(days) {
  if (typeof days === 'bigint' || Number.isSafeInteger(days)) return Q(BigInt(days)).mul(SAVANA_DAY_SPANDAS);
  if (days instanceof Rational) return days.mul(SAVANA_DAY_SPANDAS);
  if (typeof days !== 'number' || !Number.isFinite(days)) throw new TypeError('turnSpandasOfDays: days must be a BigInt, a Rational or a finite number');
  const whole = Math.floor(days), w = BigInt(whole) * SAVANA_DAY_SPANDAS.n, q = floorDivB(w, SAVANA_DAY_SPANDAS.d), r = w - q * SAVANA_DAY_SPANDAS.d;
  return Q(q + BigInt(Math.round(Number(r) / Number(SAVANA_DAY_SPANDAS.d) + (days - whole) * SAVANA_DAY_SPANDAS.toNumber())));
}
/** Spandas of the turn (BigInt or Rational) → civil days, exact: τ·S/(N·R). */
function daysOfTurnSpandas(tau) { return Rational.from(tau).div(SAVANA_DAY_SPANDAS); }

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
  DESIGN,
  SAVANA_DAY_SPANDAS,
  NAKSHATRA_SECOND_SPANDAS,
  CIVIL_SECOND_SPANDAS,
  PARAMANU_SPANDAS,
  TATPARA_SPANDAS,
  NAKSHATRA_MS_SPANDAS,
  NAKSHATRA_US_SPANDAS,
  turnSpandasOfDays,
  daysOfTurnSpandas,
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
