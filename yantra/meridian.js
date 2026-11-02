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
const MERIDIAN_DEG = 75.7682;           // D13: the served meridian (aside only)
const RECORD_MERIDIAN_DEG = 75.7885;    // the meridian every sealed record was measured on (their "time" field)
const KALI_JD0 = 588465.5;              // JD at 0h UT of Friday 18 Feb 3102 BCE (Julian); Laṅkā midnight = KALI_JD0 − MERIDIAN_DEG/360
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
 * TODO(human): write this rule (2–5 lines). The choice is the owner's — see the Learn-by-Doing note in the conversation:
 *   A  the record keeps its own chronology:   return t + (MERIDIAN_DEG - recordMeridianDeg) / 360;
 *      (served sky at a JD unchanged to the nanosecond; only the ahargaṇa LABEL of an instant shifts by 4.872 s; no record re-sealed)
 *   B  one chronology for everything:          return t;
 *      (the text's and the records' days are the same number; the served sky at a JD moves by 4.872 s of motion — Moon 2.6″, Sun 0.2″ —
 *      and every sealed record (bija-patra kāla, udaya-bija rotation, bandha epochs, the 30-instant seal, Spanda/web pins) is re-sealed)
 *   C  A, but the 4.872 s folded into the kāla-bīja instead of a day offset (same sky as A; the kāla table then carries a constant that
 *      is not Earth-rotation lag — a label inside a measured quantity).
 */
function recordDays(t, recordMeridianDeg = RECORD_MERIDIAN_DEG) {
  // TODO(human)
  throw new Error('meridian.recordDays: the record-chronology rule is not written yet (owner decision, see the TODO above)');
}
/** the inverse: a record's day count back to the engine's civil day */
const engineDays = (tRec, recordMeridianDeg = RECORD_MERIDIAN_DEG) => tRec - (recordDays(0, recordMeridianDeg) - 0);

module.exports = Object.freeze({ MERIDIAN_DEG, RECORD_MERIDIAN_DEG, KALI_JD0, WITHDRAWN, daysOfJd, jdOfDays, deshantaraDays, recordDays, engineDays });
