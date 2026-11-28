'use strict';
/**
 * meridian.js — the Laṅkā–Ujjayinī meridian (SS 1.62: the line through Laṅkā, Rohītaka, Avantī, Kurukṣetra) as one number, in one place.
 *
 * प्रमाण: पाठ SS 1.45–47 (civil days counted from midnight at Laṅkā at the Kali start), SS 1.62 (the meridian) · स्वामी-परम्परा — owner
 * ruling D13 (2026-11-01, "75.7682 (Recommended)"): Ujjayinī = Mahākāleśvara, longitude 75.7682° E, ASIDE ONLY — it enters where a
 * civil day number meets a Julian day, a clock, or a place's deśāntara; the core counts whole civil days and spandas and never sees it.
 *
 * Two chronologies meet here and must not be confused:
 *   • the TEXT's civil day: ahargaṇa t = (JD − 588465.5) + MERIDIAN_DEG/360 — Laṅkā midnight at the D13 meridian (K1 epoch, K2 meridian);
 *   • a MEASURED record's own day: bija-patra.json, udaya-bija.json, rahu-ketu-sandhi.json, candra-bandha.json, patha-bandha.json and the
 *     gurutva-sāraṇī were all measured with their time written as "civil ahargaṇa … = JD − 588465.5 + 75.7885/360". Those numbers are
 *     sealed (sha256) and must not be re-interpreted: a record carries its own chronology (owner, DES-2, 2026-11-01).
 * The two differ by (75.7885 − 75.7682)/360 day = 4.872 s. recordDays() below is the one door between them.
 */
(function (root) {   // one scope: in node module.exports, in a page window.Meridian (no global names besides it)
const MERIDIAN_DEG = 75.7682;           // D13: the served meridian (aside only)
const UJJAYINI_LAT_DEG = 23.1830;       // the default site's latitude: the Mahākāleśvara jyotirliṅga itself (OSM 23.18297° N, 75.76819° E), owner 2026-11-13;
                                        // 23.1765 came with a city geocoder point (75.7885, a highway in Freeganj) and is withdrawn as a default
const RECORD_MERIDIAN_DEG = 75.7885;    // the meridian every sealed record was measured on (their "time" field)
const KALI_JD0 = 588465.5;              // JD at 0h UT of Friday 18 Feb 3102 BCE (Julian); Laṅkā midnight = KALI_JD0 − MERIDIAN_DEG/360
/** record day − engine day, as an exact rational of days: (75.7885 − 75.7682)/360 = +203/3,600,000 (the record's midnight is 4.872 s earlier) */
const RECORD_OFFSET_Q = Object.freeze({ num: 203n, den: 3600000n });
const WITHDRAWN = Object.freeze([75.7849, 75.7685, 75.76833, 75.778889]);   // other values on disk (never use; 75.7849 is not on disk at all)

/** civil days from midnight at the D13 meridian ↔ Julian day (UT) */
const daysOfJd = (jd) => jd - KALI_JD0 + MERIDIAN_DEG / 360;
const jdOfDays = (t) => t + KALI_JD0 - MERIDIAN_DEG / 360;
/** a place's deśāntara (days) east of the served meridian */
const deshantaraDays = (lonEast) => (lonEast - MERIDIAN_DEG) / 360;

/**
 * recordDays(t, recordMeridianDeg) — carry an engine civil day t (counted from the D13 meridian) to a measured record's own day count.
 * Every record door (bija-samskara.grahasAt / bijaGrahas / correctedMeans, udaya-bija.*, rahu-ketu-sandhi.moonCivil, the patha-bandha
 * evaluator, gurutva-sarani.grahasAt, ss8-dhruva.dhruvaDeg) will call this on entry, so that a served place at a given JD does not move
 * when the meridian label changes, and so that the sealed records stay byte-identical.
 *
 * The three readings that were put to the owner (2026-11-01): A the record keeps its own chronology (served sky at a JD unchanged, only
 * the ahargaṇa label of an instant shifts by 4.872 s, no record re-sealed); B one chronology for everything (the served sky at a JD moves
 * by 4.872 s of motion — Moon 2.6″ — and every sealed record is re-sealed); C as A with the 4.872 s folded into the kāla-bīja (a label
 * inside a measured quantity). Owner ruling A (2026-11-02, "A: record apni chronology").
 *
 * Derivation of the sign: at one instant JD, t_engine = JD − KALI_JD0 + MERIDIAN_DEG/360 and t_record = JD − KALI_JD0 + record/360, so
 * t_record − t_engine = (record − MERIDIAN_DEG)/360 = +203/3,600,000 d (= +4.872 s: the record's meridian lies further east, its
 * midnight comes earlier, its day count at a given instant is larger).
 */
function recordDays(t, recordMeridianDeg = RECORD_MERIDIAN_DEG) {
  return t + (recordMeridianDeg - MERIDIAN_DEG) / 360;
}
/** the inverse: a record's day count back to the engine's civil day */
const engineDays = (tRec, recordMeridianDeg = RECORD_MERIDIAN_DEG) => tRec - (recordMeridianDeg - MERIDIAN_DEG) / 360;
/** a record's own day count → Julian day (UT): the record's chronology, jd = t_rec + KALI_JD0 − record/360 (gurutva-sāraṇī) */
const jdOfRecordDays = (tRec, recordMeridianDeg = RECORD_MERIDIAN_DEG) => tRec + KALI_JD0 - recordMeridianDeg / 360;

/** India historical timezone offset (hours east of UTC): pre-1906 LMT, Indian War Time (1942-09-01..1945-10-15 < 02:00 = +6.5), IST (+5.5) */
function indiaHistoricalTzInfo(year, month, day, hour = 12, lonEast = MERIDIAN_DEG) {
  const y = Math.trunc(Number(year)), m = Math.trunc(Number(month)), d = Math.trunc(Number(day)), h = Number(hour);
  if (y < 1906) {
    const offsetHours = (typeof lonEast === 'number' && Number.isFinite(lonEast) ? lonEast : MERIDIAN_DEG) / 15;
    return { offsetHours, label: 'LMT', isWarTime: false };
  }
  const ymd = y * 10000 + m * 100 + d;
  if (ymd >= 19420901 && (ymd <= 19451014 || (ymd === 19451015 && h < 2))) {
    return { offsetHours: 6.5, label: 'IWT', isWarTime: true };
  }
  return { offsetHours: 5.5, label: 'IST', isWarTime: false };
}
function indiaHistoricalTz(year, month, day, hour = 12, lonEast = MERIDIAN_DEG) {
  return indiaHistoricalTzInfo(year, month, day, hour, lonEast).offsetHours;
}

const API = Object.freeze({ MERIDIAN_DEG, UJJAYINI_LAT_DEG, RECORD_MERIDIAN_DEG, KALI_JD0, WITHDRAWN, RECORD_OFFSET_Q, daysOfJd, jdOfDays, deshantaraDays, recordDays, engineDays, jdOfRecordDays, indiaHistoricalTz, indiaHistoricalTzInfo });
// node and bundlers: module.exports; a page that loads the patha modules as scripts loads this file first (window.Meridian), and
// ss-tier.js / kala-mana.js read it there — no module carries a typed copy of these numbers
if (typeof module === 'object' && module.exports) module.exports = API;
else root.Meridian = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
