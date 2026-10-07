/* kala-dvara.js — काल-द्वार, the time door of the sovereign (vedha-yantra) engine.
 *
 * What it does: converts between a civil date (Julian or Gregorian, proleptic, whole days) and the
 * KALI-AHARGAṆA — the count of civil days elapsed since the Kali epoch (Friday, 18 Feb 3102 BCE Julian
 * = astronomical −3101-02-18, JD 588465.5 at 0h) — and between a time within the day and the lattice
 * of spandas (328,050,000,000 per ahorātra) through the Sūrya-Siddhānta chain
 *   6 prāṇa = 1 vināḍī,  60 vināḍī = 1 ghaṭī (nāḍikā),  60 ghaṭī = 1 ahorātra   (SS 1.11–12).
 *
 * What it refuses to do: it has NO imports, NO floating point on the date path, and no correction
 * for Earth-rotation drift. The only clock it knows is the day count and the kapāla/ghaṭī reading
 * of the observer. Whatever the drift between the old records and today is, it stays in the
 * observer's own dhruva (Parameśvara's method), never imported.
 *
 * Calendar facts used (pure arithmetic): JDN (noon-based day number) of Kali day n = 588466 + n;
 * weekday (Sunday = 0) = (JDN + 1) mod 7;  Julian 1582-10-05 = Gregorian 1582-10-15.
 * Browser: window.KalaDvara; node: module.exports.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.KalaDvara = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const KALI_JDN = 588466;                         // JDN of Kali day 0 (civil day beginning at JD 588465.5)
  const SPANDAS_PER_DAY = 328050000000n;           // 2⁷·3⁸·5⁸
  const PRANA_PER_VINADI = 6n, VINADI_PER_GHATI = 60n, GHATI_PER_DAY = 60n;
  const SPANDAS_PER_GHATI = SPANDAS_PER_DAY / GHATI_PER_DAY;               // 5,467,500,000
  const SPANDAS_PER_VINADI = SPANDAS_PER_GHATI / VINADI_PER_GHATI;         //    91,125,000
  const SPANDAS_PER_PRANA = SPANDAS_PER_VINADI / PRANA_PER_VINADI;         //    15,187,500
  const VARA = Object.freeze(["ravivāra", "somavāra", "maṅgalavāra", "budhavāra", "guruvāra", "śukravāra", "śanivāra"]);

  const fl = Math.floor;
  const isInt = (x) => Number.isInteger(x);

  function jdnFromCivil(calendar, y, m, d) {
    for (const [k, v] of Object.entries({ year: y, month: m, day: d })) {
      if (!isInt(v)) throw new TypeError(`kala-dvara: ${k} must be an integer, got ${v}`);
    }
    if (m < 1 || m > 12 || d < 1 || d > 31) throw new RangeError(`kala-dvara: invalid month/day ${m}/${d}`);
    if (calendar !== "julian" && calendar !== "gregorian") throw new RangeError(`kala-dvara: calendar must be "julian" or "gregorian"`);
    const a = fl((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    const base = d + fl((153 * mm + 2) / 5) + 365 * yy + fl(yy / 4);
    const jdn = calendar === "julian" ? base - 32083 : base - fl(yy / 100) + fl(yy / 400) - 32045;
    if (jdn < 0) throw new RangeError("kala-dvara: dates before JDN 0 are not supported");
    const back = civilFromJdn(calendar, jdn);                       // reject 30 Feb, 31 Apr, 29 Feb in a common year
    if (back.year !== y || back.month !== m || back.day !== d) throw new RangeError(`kala-dvara: ${y}-${m}-${d} does not exist in the ${calendar} calendar`);
    return jdn;
  }

  function civilFromJdn(calendar, jdn) {
    if (!isInt(jdn) || jdn < 0) throw new RangeError("kala-dvara: JDN must be a non-negative integer");
    let f = jdn + 1401;
    if (calendar === "gregorian") f += fl((fl((4 * jdn + 274277) / 146097) * 3) / 4) - 38;
    else if (calendar !== "julian") throw new RangeError(`kala-dvara: calendar must be "julian" or "gregorian"`);
    const e = 4 * f + 3, g = fl((e % 1461) / 4), h = 5 * g + 2;
    const day = fl((h % 153) / 5) + 1;
    const month = ((fl(h / 153) + 2) % 12) + 1;
    const year = fl(e / 1461) - 4716 + fl((12 + 2 - month) / 12);
    return { year, month, day };
  }

  /** Whole days elapsed from the Kali epoch to the civil day `year-month-day` (0 = Friday 18 Feb 3102 BCE Julian). */
  function kaliDayFromCivil({ calendar, year, month, day }) { return jdnFromCivil(calendar, year, month, day) - KALI_JDN; }
  /** Civil date of a Kali day, in the requested calendar (astronomical years: 1 BCE = 0, 3102 BCE = −3101). */
  function civilFromKaliDay(n, calendar) {
    if (!isInt(n)) throw new TypeError("kala-dvara: Kali day must be an integer");
    return civilFromJdn(calendar, KALI_JDN + n);
  }
  /** vāra of a Kali day: index 0 = ravivāra (Sunday) … 6 = śanivāra. */
  function varaOfKaliDay(n) {
    if (!isInt(n)) throw new TypeError("kala-dvara: Kali day must be an integer");
    const i = (((KALI_JDN + n + 1) % 7) + 7) % 7;
    return { index: i, name: VARA[i] };
  }

  const big = (x, what) => {
    if (typeof x === "bigint") return x;
    if (!isInt(x)) throw new TypeError(`kala-dvara: ${what} must be an integer`);
    return BigInt(x);
  };
  /** {ghaṭī, vināḍī, prāṇa, spanda} read off the observer's kapāla/ghaṭī count → spandas since the day's origin. */
  function kapalaToSpandas({ ghati = 0, vinadi = 0, prana = 0, spanda = 0 } = {}) {
    return big(ghati, "ghaṭī") * SPANDAS_PER_GHATI + big(vinadi, "vināḍī") * SPANDAS_PER_VINADI
      + big(prana, "prāṇa") * SPANDAS_PER_PRANA + big(spanda, "spanda");
  }
  /** Spandas since the day's origin (0 ≤ s < one ahorātra) → {ghaṭī, vināḍī, prāṇa, spanda}. */
  function spandasToKapala(s) {
    const x = big(s, "spandas");
    if (x < 0n || x >= SPANDAS_PER_DAY) throw new RangeError("kala-dvara: a kapāla reading lies within one ahorātra");
    return {
      ghati: x / SPANDAS_PER_GHATI,
      vinadi: (x % SPANDAS_PER_GHATI) / SPANDAS_PER_VINADI,
      prana: (x % SPANDAS_PER_VINADI) / SPANDAS_PER_PRANA,
      spanda: x % SPANDAS_PER_PRANA,
    };
  }
  /** Absolute count in spandas: Kali day + time of day from the day's origin (sunrise or the observed noon — the caller says which). */
  function kaliSpandas(kaliDay, kapala) { return BigInt(kaliDay) * SPANDAS_PER_DAY + kapalaToSpandas(kapala); }

  return Object.freeze({
    KALI_JDN, SPANDAS_PER_DAY, SPANDAS_PER_GHATI, SPANDAS_PER_VINADI, SPANDAS_PER_PRANA, VARA,
    kaliDayFromCivil, civilFromKaliDay, varaOfKaliDay, kapalaToSpandas, spandasToKapala, kaliSpandas,
  });
});
