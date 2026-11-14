/* kala-mana.js — काल-मान: the Sūrya-Siddhānta's time-measures as exact rationals, set beside the owner's own derived
 * प्रमाण: पाठ SS 14 (the nine measures of time) · गणित (exact rationals)
   series, plus the calendar pieces the panchang was missing (2026-10-14):
     1. pūrṇimānta month naming beside the amānta month (pure rule, no extra tier call);
     2. the adhika month's traditional names (पुरुषोत्तम / मल मास) and the kṣaya month label;
     3. adhika/kṣaya months across the own series' span (a table the build script computes from that series), and the
        text's MEAN adhimāsa (madhyama adhimāsa) as exact lattice instants — one every D/A civil days;
     4. the year comparison: the text's sidereal year, the own series' sidereal and tropical years, the Gregorian and
        Julian civil years (definitions), and the lunar year.
   Sources: Sūrya-Siddhānta 1.29-1.37 bhagaṇas and civil days (the text's integers); the own series' bhagaṇas and its
   ayanāṃśa rate through SiddhantaTier (siddhanta-tier.js). No foreign ephemeris enters: the comparison column is the
   owner's own derived series. Works in the browser (window.KalaMana) and in node (module.exports). */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.KalaMana = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  // ── the text's integers (SS 1.29-1.37), per mahāyuga ──────────────────────────────────────────────────────────────
  const SS = Object.freeze({
    civilDays: 1577917828n,      // sāvana days
    sun: 4320000n,               // solar revolutions = sidereal years
    moon: 57753336n,             // the Moon's sidereal revolutions
    moonApogee: 488203n,         // the Moon's apogee (direct)
    moonNode: 232238n,           // the Moon's node (retrograde)
    adhimasa: 1593336n,          // intercalary months
    kshayaTithi: 25082252n,      // omitted lunar days
    source: "Sūrya-Siddhānta 1.29-1.37 (bhagaṇas and civil days of the mahāyuga)",
  });
  const SYNODIC_REVS = SS.moon - SS.sun;                     // 53,433,336 lunations
  const LANKA_OFFSET_DAYS = (typeof require === 'function' ? require('../meridian.js').MERIDIAN_DEG : (typeof globalThis !== 'undefined' && globalThis.Meridian ? globalThis.Meridian.MERIDIAN_DEG : NaN)) / 360;   // D13 (meridian.js; a page loads it first): Laṅkā midnight precedes Greenwich midnight
  const KALI_EPOCH_JD = typeof require === 'function' ? require('../meridian.js').KALI_JD0 : (typeof globalThis !== 'undefined' && globalThis.Meridian ? globalThis.Meridian.KALI_JD0 : NaN);   // the JD ↔ day relation lives in meridian.js (the aside boundary)

  const MONTH_IAST = Object.freeze(["Caitra", "Vaiśākha", "Jyeṣṭha", "Āṣāḍha", "Śrāvaṇa", "Bhādrapada", "Āśvina", "Kārttika",
    "Mārgaśīrṣa", "Pauṣa", "Māgha", "Phālguna"]);
  const MONTH_SA = Object.freeze(["चैत्र", "वैशाख", "ज्येष्ठ", "आषाढ़", "श्रावण", "भाद्रपद", "आश्विन", "कार्तिक", "मार्गशीर्ष", "पौष",
    "माघ", "फाल्गुन"]);

  /** An exact rational num/den as a decimal string with `places` digits after the point (BigInt long division). */
  function ratioToDecimal(num, den, places = 12) {
    num = BigInt(num); den = BigInt(den);
    if (den <= 0n) throw new RangeError("kala-mana: denominator must be positive");
    const neg = num < 0n; if (neg) num = -num;
    const scale = 10n ** BigInt(places);
    let q = (num * scale) / den; const r = (num * scale) % den;
    if (r * 2n >= den) q += 1n;                                // round half up at the last place
    const s = q.toString().padStart(places + 1, "0");
    return (neg ? "-" : "") + s.slice(0, -places) + "." + s.slice(-places);
  }

  /** The text's time-measures as exact rationals (days = num/den), each with a 12-place decimal. */
  function ssPeriods() {
    const D = SS.civilDays;
    const rows = [
      { key: "siderealYear", sa: "सौर वर्ष (नाक्षत्र)", en: "sidereal year", num: D, den: SS.sun },
      { key: "sauraMasa", sa: "सौर मास (मध्यम)", en: "mean solar month", num: D, den: SS.sun * 12n },
      { key: "siderealMonth", sa: "नाक्षत्र मास", en: "sidereal month", num: D, den: SS.moon },
      { key: "synodicMonth", sa: "चान्द्र मास", en: "synodic (lunar) month", num: D, den: SYNODIC_REVS },
      { key: "tithi", sa: "तिथि (मध्यम)", en: "mean lunar day", num: D, den: SYNODIC_REVS * 30n },
      { key: "anomalisticMonth", sa: "केन्द्र-मास (मन्दोच्च से)", en: "anomalistic month", num: D, den: SS.moon - SS.moonApogee },
      { key: "draconicMonth", sa: "पात-मास", en: "draconic month", num: D, den: SS.moon + SS.moonNode },
      { key: "siderealDay", sa: "नाक्षत्र दिन", en: "sidereal day", num: D, den: D + SS.sun },
      { key: "adhimasaInterval", sa: "अधिमास-अन्तर (मध्यम)", en: "mean interval between adhimāsas", num: D, den: SS.adhimasa },
    ];
    return rows.map((r) => Object.freeze({ ...r, num: r.num.toString(), den: r.den.toString(),
      days: Number(r.num) / Number(r.den), decimal: ratioToDecimal(r.num, r.den, 12) }));
  }

  /** The same measures from the owner's own derived series (SiddhantaTier.bhaganas(): periodDays of the Earth, the
   *  Moon, the Moon's apogee and node, fitted by the owner). Returns null when the tier is not loaded. */
  function ownPeriods(tier) {
    const T = tier || (typeof globalThis !== "undefined" && globalThis.SiddhantaTier) || null;
    if (!T || typeof T.bhaganas !== "function") return null;
    const b = T.bhaganas();
    // periodDays are magnitudes; the sense of motion is the sign of revPerMahayuga (the node is retrograde).
    const signed = (o) => (o.revPerMahayuga < 0 ? -1 : 1) * Math.abs(o.periodDays);
    const yr = signed(b.L_E), mo = signed(b.L_M), ap = signed(b.P_M), nd = signed(b.N_M);
    const syn = 1 / (1 / mo - 1 / yr);
    return Object.freeze({
      siderealYear: yr, sauraMasa: yr / 12, siderealMonth: mo, synodicMonth: syn, tithi: syn / 30,
      anomalisticMonth: 1 / (1 / mo - 1 / ap), draconicMonth: 1 / (1 / mo - 1 / nd),   // nd < 0: the node is retrograde
      siderealDay: yr / (yr + 1), adhimasaInterval: adhimasaIntervalOf(yr, syn),
      source: "own series (SiddhantaTier.bhaganas, the owner's fitted bhagaṇas)",
    });
  }
  /** Mean days between adhimāsas for a year and a synodic month: one extra lunation per (lunations − 12·years) count. */
  function adhimasaIntervalOf(year, synodic) { return 1 / (1 / synodic - 12 / year); }

  /** काल-मान table: each measure, the text's exact value, the own series' value, and text − own in seconds. */
  function kalaManaTable(tier) {
    const own = ownPeriods(tier);
    return ssPeriods().map((r) => {
      const o = own ? own[r.key] : null;
      return Object.freeze({ ...r, own: o, diffSeconds: o == null ? null : (r.days - o) * 86400 });
    });
  }

  /** The year comparison. Gregorian and Julian are definitions (calendar rules), not measurements; the own tropical year
   *  follows from its sidereal year and its own precession rate (the ayanāṃśa rate of SiddhantaTier). */
  function yearComparison(tier) {
    const T = tier || (typeof globalThis !== "undefined" && globalThis.SiddhantaTier) || null;
    const ss = Number(SS.civilDays) / Number(SS.sun);
    const ssSyn = Number(SS.civilDays) / Number(SYNODIC_REVS);
    const rows = [{ key: "ssSidereal", sa: "सूर्य-सिद्धान्त सौर वर्ष", days: ss, kind: "text", decimal: ratioToDecimal(SS.civilDays, SS.sun, 10) },
      { key: "ssLunar", sa: "सूर्य-सिद्धान्त चान्द्र वर्ष (12 मास)", days: 12 * ssSyn, kind: "text" }];
    if (T && typeof T.bhaganas === "function") {
      const own = ownPeriods(T);
      let rate = null;
      try { const a = T.ayanamsha(2451545.0); rate = a && a.rateArcsecPerYear; } catch (e) { rate = null; }
      rows.push({ key: "ownSidereal", sa: "अपनी श्रेणी — नाक्षत्र वर्ष", days: own.siderealYear, kind: "own" });
      if (Number.isFinite(rate)) {
        const pDegPerDay = rate / 3600 / 365.25;
        rows.push({ key: "ownTropical", sa: "अपनी श्रेणी — सायन वर्ष", days: 360 / (360 / own.siderealYear + pDegPerDay), kind: "own",
          note: `नाक्षत्र वर्ष + अपनी अयन-गति ${rate.toFixed(4)}″/वर्ष` });
      }
      rows.push({ key: "ownLunar", sa: "अपनी श्रेणी — चान्द्र वर्ष (12 मास)", days: 12 * own.synodicMonth, kind: "own" });
    }
    rows.push({ key: "gregorian", sa: "ग्रेगोरियन वर्ष (नियम)", days: 365.2425, kind: "definition", note: "97 लीप वर्ष / 400 वर्ष" },
      { key: "julian", sa: "जूलियन वर्ष (नियम)", days: 365.25, kind: "definition", note: "हर 4 वर्ष लीप" });
    const ref = rows.find((r) => r.key === "ownTropical");
    const lunar = (k) => k === "ssLunar" || k === "ownLunar";
    return rows.map((r) => Object.freeze({ ...r,
      vsOwnTropicalSeconds: ref && r.key !== "ownTropical" && !lunar(r.key) ? (r.days - ref.days) * 86400 : null,
      shortOfSolarDays: ref && lunar(r.key) ? ref.days - r.days : null }));
  }

  // ── the text's mean clock (madhyama) on the exact lattice ─────────────────────────────────────────────────────────
  /** Civil days since midnight at Laṅkā at the Kali epoch (the site rule: t = jd − 588465.5 + MERIDIAN_DEG/360, D13). */
  function aharganaOfJd(jd) { return jd - KALI_EPOCH_JD + LANKA_OFFSET_DAYS; }
  function jdOfAhargana(a) { return a + KALI_EPOCH_JD - LANKA_OFFSET_DAYS; }

  /** The text's mean elongation (Moon − Sun, degrees) at jd: frac(ahargaṇa · lunations / civil days) · 360. */
  function ssMeanElongationDeg(jd) {
    const x = aharganaOfJd(jd) * Number(SYNODIC_REVS) / Number(SS.civilDays);
    return (x - Math.floor(x)) * 360;
  }

  /** The text's mean (madhyama) adhimāsas whose completion falls in [jd0, jd1): the k-th completes at ahargaṇa
   *  k·D/A exactly (D civil days, A adhimāsas per mahāyuga); the day part is exact BigInt, the fraction a double. Each
   *  { k, jd, ahargana:{ days, fraction:{num, den} } }. This is the text's mean accrual, not a civil adhika month. */
  function madhyamaAdhimasas(jd0, jd1) {
    if (!(Number.isFinite(jd0) && Number.isFinite(jd1) && jd1 > jd0)) throw new RangeError("kala-mana: madhyamaAdhimasas needs jd1 > jd0");
    const D = SS.civilDays, A = SS.adhimasa;
    const a0 = aharganaOfJd(jd0), a1 = aharganaOfJd(jd1);
    let k = BigInt(Math.max(0, Math.ceil(a0 * Number(A) / Number(D)) - 1));
    const out = [];
    for (; ; k++) {
      const num = k * D, q = num / A, r = num % A;
      const a = Number(q) + Number(r) / Number(A);
      if (a < a0) continue;
      if (a >= a1) break;
      out.push(Object.freeze({ k: k.toString(), jd: jdOfAhargana(a),
        ahargana: { days: q.toString(), fraction: { num: r.toString(), den: A.toString() } } }));
    }
    return out;
  }

  // ── month naming ──────────────────────────────────────────────────────────────────────────────────────────────────
  const idxOf = (name) => { const i = MONTH_IAST.indexOf(name); if (i < 0) throw new RangeError(`kala-mana: unknown month name '${name}'`); return i; };

  /** Pūrṇimānta naming from the amānta month and the pakṣa (pure: no extra tier call).
   *  A pūrṇimānta month runs full moon → full moon; its kṛṣṇa pakṣa comes first and carries the name of the NEXT amānta
   *  month; the śukla pakṣa shares the amānta name; an adhika month is kept whole (new moon → new moon) between the two
   *  halves of the nija month [the standard North-Indian convention; no local text states it].
   *  masa: { name (IAST), adhika, kshaya, kshayaDropped } as the panchang serves it; paksha: "शुक्ल" | "कृष्ण". */
  function purnimanta(masa, paksha) {
    if (!masa || masa.refused || !masa.name) return null;
    const krishna = paksha === "कृष्ण" || paksha === "kṛṣṇa" || paksha === "krishna";
    let i = idxOf(masa.name), adhika = Boolean(masa.adhika);
    if (krishna && !adhika) {
      i = masa.kshaya && masa.kshayaDropped ? (idxOf(masa.kshayaDropped) + 1) % 12 : (i + 1) % 12;
    }
    return Object.freeze({ scheme: "pūrṇimānta", name: MONTH_IAST[i], nameSa: MONTH_SA[i], adhika,
      kshaya: !krishna && Boolean(masa.kshaya),
      rule: "पूर्णिमान्त: पूर्णिमा से पूर्णिमा; कृष्ण पक्ष अगले अमान्त मास का नाम लेता है, शुक्ल पक्ष वही; अधिक मास पूरा (अमावस्या से अमावस्या) निज मास के दो हिस्सों के बीच [उत्तर-भारतीय परम्परा]" });
  }

  /** The display label of a month: adhika → "अधिक X (पुरुषोत्तम / मल मास)", kṣaya → "X (क्षय मास · Y लुप्त)". */
  function masaLabelSa(m) {
    if (!m || m.refused || !m.name) return "—";
    const sa = MONTH_SA[idxOf(m.name)];
    if (m.adhika) return `अधिक ${sa} (पुरुषोत्तम / मल मास)`;
    if (m.kshaya) return `${sa} (क्षय मास${m.kshayaDropped ? ` · ${MONTH_SA[idxOf(m.kshayaDropped)]} लुप्त` : ""})`;
    return sa;
  }

  // ── adhika / kṣaya months across the own series' span ────────────────────────────────────────────────────────────
  /** Rows of the generated table (kala-mana-data.js) whose month overlaps [jd0, jd1). */
  function adhikaKshayaBetween(jd0, jd1, data) {
    const D = data || (typeof globalThis !== "undefined" && globalThis.KalaManaData) || null;
    if (!D || !Array.isArray(D.months)) return null;
    return D.months.filter((m) => m.end > jd0 && m.start < jd1);
  }
  /** The next n adhika months after jd from the generated table (n default 3). */
  function nextAdhika(jd, n = 3, data) {
    const D = data || (typeof globalThis !== "undefined" && globalThis.KalaManaData) || null;
    if (!D || !Array.isArray(D.months)) return null;
    return D.months.filter((m) => m.type === "adhika" && m.end > jd).slice(0, n);
  }

  /** A signed time difference in seconds as readable Hindi text (s / मिनट / घंटे / दिन). */
  function formatDiffSa(sec) {
    if (sec == null || !Number.isFinite(sec)) return "—";
    const sgn = sec < 0 ? "−" : "+", a = Math.abs(sec);
    if (a < 60) return `${sgn}${a.toFixed(3)} से.`;
    if (a < 3600) return `${sgn}${(a / 60).toFixed(2)} मिनट`;
    if (a < 86400) return `${sgn}${(a / 3600).toFixed(2)} घंटे`;
    return `${sgn}${(a / 86400).toFixed(3)} दिन`;
  }

  const SK = (typeof require === "function" ? (function () { try { return require("./ss-kalpa.js"); } catch (e) { return null; } })() : null)
    || (typeof globalThis !== "undefined" && globalThis.SSKalpa) || null;

  return Object.freeze({ formatDiffSa, SS, MONTH_IAST, MONTH_SA, ratioToDecimal, ssPeriods, ownPeriods, kalaManaTable, yearComparison,
    aharganaOfJd, jdOfAhargana, ssMeanElongationDeg, madhyamaAdhimasas, purnimanta, masaLabelSa,
    adhikaKshayaBetween, nextAdhika, adhimasaIntervalOf,
    kalpa: SK, kalpaChronology: (kali) => (SK ? SK.kalpaChronology(kali) : null), planetaryBhaganas: () => (SK ? SK.planetaryBhaganas() : []),
    seal: "SS integers exact (BigInt); comparison column = the owner's own derived series; no foreign ephemeris" });
});
