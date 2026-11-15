/* ss-tier.js — the text tier, as one adapter: a Julian day (UT) in, the Sūrya-Siddhānta's own quantities out, computed
 * प्रमाण: पाठ (the text tier's door) · स्वामी-परम्परा (the paramparā records: Parameśvara's saṃskāra, the Kerala means) · भारतीय-रूप·पुनर्मापित (the measured forms, on Mādhava's sine) · the plain text answers on the 24 jyās
 * only by the sovereign modules. math-core.js's text tiers ('ss+parameshvara', 'ss') call nothing else.
 *
 * TIME. The text counts civil days from midnight at Laṅkā at the start of the Kali-yuga (SS 1.45-1.47). Laṅkā is on the
 * Ujjayinī meridian (meridian.js MERIDIAN_DEG, D13: the Mahākāleśvara jyotirliṅga, east of Greenwich), so its midnight comes MERIDIAN_DEG/360 of a day before Greenwich's:
 *     t = jd − 588465.5 + MERIDIAN_DEG/360     (no clock correction of any kind: the text's day is the civil day)
 * The text's obliquity is the arc of 1397 on R = 3438 (SS 2.28; Dhruva.SS_EPSILON_DEG) and its ayanāṃśa is SS 3.9-3.10
 * (Sphuta.ayanamshaSS); both are used everywhere in this tier (lagna, madhya-lagna, sunrise, moonrise, the shadow).
 *
 * THE TEXT TIERS (owner, 2026-10-08; the fourth 2026-10-09). Every function takes opts.samskara, the tier's variant:
 *   'parameshvara' (the default, the page default): the text's model with Parameśvara's saṃskāra — the mean places that
 *       the paramparā record names (corpus/parampara/samskara.json, read through parampara.js samskaraParameshvara(),
 *       never typed here) moved by its arcminutes; the record moves them at its epoch and carries them at the text's own
 *       rates, so the shift is the same at every instant [theorem: no rate is changed]. Today the record corrects the
 *       Moon and the node, and the ayanāṃśa's zero: Parameśvara's own determination (15° complete in Kali 4536) as a
 *       phase of the text's libration (sphuta.js ayanamshaSS(spandas, phaseDeg)); the Moon's apogee would move only if
 *       the record named it. The Sun and the five star-planets are the text's. SINCE 2026-10-15 (owner: "Sun accurate ho gayā, ab
       candramā, aur phir bāki sab grah — ekdam perfectly accurate"; "jo hamāre pūrvajon se miss ho gaī vo bhī") the tier's DEFAULT
       carries its own joint measurement (corpus/research/parampara-apply.json, candidate parameshvara+all+bija, made by
       scripts/text-tier-measure.cjs): the frame onto Citrā, the bīja on every mean, the paramparā's forms, and the terms the
       paramparā never had — the Sun's perturbations, the Moon's long series, the latitudes, the true node, each star-planet's
       heliocentric, distance, geocentric and latitude series — every number measured against the own series, every term kept only
       if it improves a grid it was not fitted on; opts.measured: false gives the bare saṃskāra tier. SINCE 2026-10-16 (owner: "don't hold
       back"): the measured forms run in dynamical time (t + ΔT); the means take the own series' slow parts and the planets its
       long-period inequalities (Jupiter–Saturn, Uranus, Neptune) on its measured elements; the measured Nīlakaṇṭha form takes the
       śīghra epicycle at its mean size (exact geometry); the true node is the own series' crossing method on the tier's own Moon;
       every term's slow change is held at the fit window's edge (termHold). Measured on 1820-2180 so the served span lies inside.
 *   'kerala': the Kerala paramparā (Parahita + Dṛggaṇita) on the same geocentric model — the mean Sun, Moon, apogee and
 *       node of the Parahita karaṇa … (below); SINCE 2026-10-12 the tier's DEFAULT carries the joint measurement of
 *       corpus/research/parampara-apply.json (candidate kerala+all+bija: bīja on the means, the Moon's forms and terms, the five
 *       star-planets on Nīlakaṇṭha's placement with measured series — every number fitted against the dṛk tier, none typed;
 *       validated out of sample in corpus/research/validate-oos.json); opts.measured: false gives the bare paramparā. Then:
 *       node of parahita-madhyama.js (Āryabhaṭa's integers, Haridatta's Śakābda-saṃskāra, Parameśvara's fractions),
 *       counted from sunrise at Laṅkā as Āryabhaṭa's day is [reading; measured: his epoch Moon reproduced to 0.3′];
 *       Āryabhaṭa's Sun apogee 78° (registry ABH-apsides-G9); the text's epicycles on those means [reading: no local
 *       edition attests Āryabhaṭa's]; the ayanāṃśa by Nīlakaṇṭha's linear rule (registry NIL-ayanamsha-rate). The five
 *       star-planets are the text's: their Parahita integers are in the registry (PH-yugabhoga), their epicycles are not.
 *   null: the plain Sūrya-Siddhānta, exactly the text.
 * Everything a tier's places or ayanāṃśa touch — sunrise and the day, tithi, nakṣatra, yoga, karaṇa, the months and
 * the year, lagna, the shadow, daśā, moonrise, the eclipses — follows the tier (one code path each: the tier's calendar
 * is Panchanga.withPlaces on its places and its ayanāṃśa).
 *
 * THE PARAMPARĀ RECORD. In Node it is read from corpus/parampara/ on first use. In a browser the page loads the two JSON
 * files and calls SSTier.useParampara(Parampara.load({ registry, samskara })) before asking for the saṃskāra tier.
 *
 * Browser: window.SSTier (needs KalaDvara, Sphuta, Dhruva, SSUdaya, SSGraha, SSChaya, SSGrahana, SSAhargana, Panchanga,
 * Dasha, Muhurta, Utsava, Parampara; ParahitaMadhyama for the Kerala tier; Samskara for the corrected tiers' eclipses);
 * node: module.exports.
 * Exact arithmetic where the modules have it; no library trigonometry here.
 */
(function (root, factory) {
  // The modules' default sine is the text's 24-jyā table (owner, 2026-10-27: the formulary); the paramparā tiers and the measured
  // default keep Mādhava's sine, on which their records were measured — this instance is built on it, and the plain text
  // ({ samskara: null }) is answered by a second instance on the table (the routing at the end).
  const M = (m) => (m && typeof m.withSine === "function" ? m.withSine("madhava") : m);
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./kala-dvara.js"), M(require("./sphuta.js")), require("./dhruva.js"), M(require("./ss-udaya.js")), M(require("./ss-graha.js")),
      M(require("./ss-chaya.js")), M(require("./ss-grahana.js")), require("./ss-ahargana.js"), M(require("./panchanga.js")), M(require("./dasha.js")), M(require("./muhurta.js")),
      M(require("./utsava.js")), require("./parampara.js"),
      () => ({ registry: require("./corpus/parampara/registry.json"), samskara: require("./corpus/parampara/samskara.json") }),
      () => M(require("./samskara.js")), () => require("./parahita-madhyama.js"), () => require("./corpus/research/parampara-apply.json"));
  } else {
    root.SSTier = factory(root.KalaDvara, M(root.Sphuta), root.Dhruva, M(root.SSUdaya), M(root.SSGraha), M(root.SSChaya), M(root.SSGrahana), root.SSAhargana, M(root.Panchanga),
      M(root.Dasha), M(root.Muhurta), M(root.Utsava), root.Parampara, null, () => M(root.Samskara) || null, () => root.ParahitaMadhyama || null,
      () => (root.ParamparaRecord && root.ParamparaRecord.measured ? { measured: root.ParamparaRecord.measured } : null));
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function ssTierOf(K, S, D, U, G, C, GH, A, P, DA, MU, UT, PA, nodeCorpus, samskaraModule, parahitaModule, measuredModule, asTable) {
  "use strict";
  const need = { KalaDvara: K, Sphuta: S, Dhruva: D, SSUdaya: U, SSGraha: G, SSChaya: C, SSGrahana: GH, SSAhargana: A, Panchanga: P, Dasha: DA, Muhurta: MU, Utsava: UT };
  for (const [name, mod] of Object.entries(need)) if (!mod) throw new Error(`ss-tier: ${name} must be loaded before ss-tier.js`);

  const MER = typeof require === 'function' ? require('../meridian.js') : (typeof globalThis !== 'undefined' ? globalThis.Meridian : undefined);   // the meridians' one place (D13, aside only); a page loads meridian.js first (window.Meridian)
  if (!MER) throw new Error("ss-tier: Meridian (yantra/meridian.js) must be loaded before ss-tier.js");
  const MERIDIAN_DEG = MER.MERIDIAN_DEG;               // D13: the served meridian, the Mahākāleśvara jyotirliṅga (aside only)
  const KALI_JD0 = MER.KALI_JD0;                       // JD (UT) of Greenwich midnight opening Kali day 0 (the aside boundary)
  const LANKA_OFFSET = MERIDIAN_DEG / 360;           // Laṅkā midnight precedes Greenwich midnight by this part of a day (the text's day, D13)
  const RECORD_MERIDIAN_DEG = MER.RECORD_MERIDIAN_DEG; // the meridian the paramparā/measured records were measured on: owner rule A (D13, 2026-11-02) — a record keeps the chronology it was measured on
  const RECORD_OFFSET = RECORD_MERIDIAN_DEG / 360;   // their own day: Laṅkā midnight on that meridian, this part of a day before Greenwich's
  const SPAN_YEARS = Object.freeze([-50000, 50000]); // the span the text tier is tested over (deep-time.test.js, tier-unity.test.js)
  const EPSILON_DEG = D.SS_EPSILON_DEG;              // SS 2.28: arc of 1397 on R = 3438
  const SAVANA_DAY = S.SAVANA_DAY;                   // one civil day in spandas of the turn, exact { num, den } (D1c)
  const SAMSKARAS = Object.freeze(["parameshvara", "kerala", null]);
  const DEFAULT_SAMSKARA = "parameshvara";           // owner, 2026-10-08 (decision a): the text tier's primary default
  const SUNRISE_DAY = 0.25;                          // Āryabhaṭa's day begins at sunrise at Laṅkā: a quarter day after the text's midnight [reading: registry PAR-epoch-1651700]
  const TEXT_AYANAMSHA_RATE_ARCSEC = 600 * 360 / 4320000 * 0.3 * 3600;   // 54″ a year [theorem: 600 turns a yuga × 360° ÷ 4,320,000 years × 0.3]
  const wrap = (d) => mod(d + 180, 360) - 180;
  const mod = (a, m) => ((a % m) + m) % m;
  const fin = (x, what) => { if (typeof x !== "number" || !Number.isFinite(x)) throw new TypeError(`ss-tier: ${what} must be a finite number`); return x; };

  // ── time and place ─────────────────────────────────────────────────────────────────────────────────────
  /** Civil days since midnight at Laṅkā at the Kali epoch (SS 1.45-1.47) of a Julian day in UT. */
  const daysOfJd = (jd) => (fin(jd, "the day number (JD)") - KALI_JD0) + LANKA_OFFSET;
  /** The Julian day (UT) of a day count t. */
  const jdOfDays = (t) => (fin(t, "the day count") - LANKA_OFFSET) + KALI_JD0;
  const daysOfJdAt = (off, jd) => (fin(jd, "the day number (JD)") - KALI_JD0) + off, jdOfDaysAt = (off, t) => (fin(t, "the day count") - off) + KALI_JD0;   // a tier's own chronology (T.offset)
  const jdOrNull = (t) => (t === null || t === undefined ? null : jdOfDays(t));
  /** { latitude, longitude (east +) } → the text's site { latitude, deshantara = longitude − MERIDIAN_DEG } (palabha kept): the site on
   *  the served meridian. A caller of calendar(opts) on a record tier takes siteFor(site, opts) instead (the site on the tier's own day). */
  function siteOf(site) {
    if (!site || typeof site !== "object") throw new TypeError("ss-tier: a site is { latitude, longitude } in degrees (east +)");
    if (typeof site.deshantara === "number" && site.longitude === undefined) return site;
    const latitude = fin(site.latitude, "the latitude"), longitude = fin(site.longitude, "the longitude");
    const out = { latitude, deshantara: longitude - MERIDIAN_DEG };
    if (typeof site.palabha === "number") out.palabha = site.palabha;
    return out;
  }
  /** A site on a tier's own day count. Every tier counts its civil day from a midnight on one meridian — the served one (D13) for
   *  the plain text, the record's (RECORD_MERIDIAN_DEG, rule A) for every paramparā/measured tier — and t + deśāntara/360 is the
   *  place's local time only when the deśāntara is counted from that same meridian. A site comes in on the served meridian (a
   *  longitude east, or siteOf's deśāntara); on a record tier it is put on the record's meridian here, so that one chronology runs
   *  inside the tier and the physical instant gives the place's own local time: the same meridian, lagna, sunrise and muhūrtas of
   *  the tier's own model whichever day count it keeps. (Until 2026-11-15 the record tiers mixed the record's day with the served
   *  deśāntara: their local time ran ahead by (RECORD_MERIDIAN_DEG − MERIDIAN_DEG)/360 of a day — the meridian and lagna 73″ east,
   *  sunrise and sunset 4.9 s early.) */
  function siteOn(T, site) {
    const s = siteOf(site);
    if (T.offset === LANKA_OFFSET) return s;
    return { ...s, deshantara: typeof site.longitude === "number" ? site.longitude - RECORD_MERIDIAN_DEG : s.deshantara - (RECORD_MERIDIAN_DEG - MERIDIAN_DEG) };
  }
  /** The spandas of the turn ({num, den}, the engine's clock: D1c) of a day count. */
  const spandasOf = (t) => S.spandasOfDays(t);
  /** The spandas of the turn since midnight at Laṅkā at the Kali epoch of a Julian day (UT): one civil day = 30⁸·R/S of them. */
  const spandasOfJd = (jd) => S.spandasOfDays(daysOfJd(jd));
  /** The text's mean places at a day count (no saṃskāra): Sphuta.madhyama + SSGraha.meanPlaces. */
  function meanAtDays(t) {
    const m = S.madhyama(S.spandasOfDays(fin(t, "the day count")));
    return { t, sun: m.sun, moon: m.moon, moonApogee: m.moonApogee, node: m.node, sunApogee: m.sunApogee, planets: G.meanPlaces(t) };
  }
  /** A rational number of spandas of the turn { num, den } → civil days (float), exact up to the last division. */
  const daysOfSpandas = (r) => S.daysOfSpandas(r);
  /** A rational number of spandas of the turn { num, den } → the day number (JD, UT). */
  const jdOfSpandas = (r) => jdOfDays(daysOfSpandas(r));

  // ── the saṃskāra ──────────────────────────────────────────────────────────────────────────────────────
  let paramparaLoaded = null;
  const correctionCache = new Map();
  /** Give the tier a loaded paramparā record (Parampara.load({ registry, samskara })): the browser's way. */
  function useParampara(loaded) {
    if (!loaded || typeof loaded.samskaraParameshvara !== "function") throw new TypeError("ss-tier: useParampara takes Parampara.load({ registry, samskara })");
    paramparaLoaded = loaded; correctionCache.clear(); tiers.clear(); byObject = new WeakMap();
    return loaded;
  }
  function parampara() {
    if (paramparaLoaded) return paramparaLoaded;
    if (PA && nodeCorpus) return (paramparaLoaded = PA.load(nodeCorpus(), { spandasPerAhoratra: K.SPANDAS_PER_DAY }));   // the registry is checked against the engine's lattice
    throw new Error("ss-tier: Parameśvara's saṃskāra needs the paramparā record — load corpus/parampara/registry.json and samskara.json and call " +
      "SSTier.useParampara(Parampara.load({ registry, samskara })) first");
  }
  const BODY_FIELDS = Object.freeze({ moon: "moonArcmin", node: "nodeArcmin", moonApogee: "moonApogeeArcmin" });
  const resolveSamskara = (name) => {
    const s = name === undefined ? DEFAULT_SAMSKARA : name;
    if (!SAMSKARAS.includes(s)) throw new RangeError(`ss-tier: the tier's variant (opts.samskara) is 'parameshvara' (the default), 'kerala' or null (the plain text), not ${JSON.stringify(name)}`);
    return s;
  };
  function parahita() {
    const PM = parahitaModule ? parahitaModule() : null;
    if (!PM || typeof PM.parahitaArcsec !== "function") throw new Error("ss-tier: the Kerala tier needs parahita-madhyama.js loaded (window.ParahitaMadhyama)");
    return PM;
  }
  const textAyanamsha = (t) => S.ayanamshaSS(S.spandasOfDays(t));
  /** The libration's rate at t: 54″ a year × (27 + δ)/27 for a greatest value 27 + δ, signed by the change over a day. */
  const librationRate = (ayanamshaAt, amplitudeDeltaDeg = 0) => (t) => (ayanamshaAt(t + 0.5) >= ayanamshaAt(t - 0.5) ? 1 : -1) * TEXT_AYANAMSHA_RATE_ARCSEC * (27 + amplitudeDeltaDeg) / 27;
  /** The correction a tier applies: null for the plain text; else a frozen record { name, tierId, corrects, mean(t) →
   *  { sun, moon, moonApogee, node, sunApogee }, ayanamshaAt(t), ayanamshaRule, ayanamshaRateArcsecPerYear(t), modelDeltas,
   *  modelEpoch, modelAyanamsha (samskara.js model inputs for the eclipse search), label, labelSa, caption, epochKali, source,
   *  … }: 'parameshvara' from the paramparā record (shiftDeg/shiftArcmin of the Moon, node, apogee; ayanamshaPhaseDeg),
   *  'kerala' from parahita-madhyama.js and the registry (see keralaCorrection). */
  function correction(name) {
    const s = resolveSamskara(name);
    if (s === null) return null;
    if (correctionCache.has(s)) return correctionCache.get(s);
    const out = s === "kerala" ? keralaCorrection() : parameshvaraCorrection();
    correctionCache.set(s, out);
    return out;
  }
  function parameshvaraCorrection() {
    const rec = parampara().samskaraParameshvara();
    if (rec.offered !== true) throw new RangeError("ss-tier: the paramparā record does not offer Parameśvara's saṃskāra (its leave-one-out test does not improve on the plain text)");
    if (!Array.isArray(rec.corrects) || !rec.corrects.length) throw new RangeError("ss-tier: the saṃskāra record names nothing it corrects");
    const shiftDeg = { moon: 0, node: 0, moonApogee: 0 }, shiftArcmin = { moon: 0, node: 0, moonApogee: 0 };
    let ayanamshaPhaseDeg = 0, ayanamshaAmplitudeDeg = 0;
    for (const body of rec.corrects) {
      if (body === "ayanamsha") {
        for (const k of ["ayanamshaPhaseDeg", "ayanamshaAmplitudeDeg"]) if (typeof rec[k] !== "number" || !Number.isFinite(rec[k])) throw new RangeError(`ss-tier: the saṃskāra record corrects the ayanāṃśa but gives no ${k}`);
        ayanamshaPhaseDeg = rec.ayanamshaPhaseDeg; ayanamshaAmplitudeDeg = rec.ayanamshaAmplitudeDeg; continue;
      }
      const field = BODY_FIELDS[body];
      if (!field || typeof rec[field] !== "number" || !Number.isFinite(rec[field])) throw new RangeError(`ss-tier: the saṃskāra record corrects "${body}" but gives no ${field || "arcminutes"} for it`);
      shiftArcmin[body] = rec[field]; shiftDeg[body] = rec[field] / 60;
    }
    const modelDeltas = {};
    for (const body of rec.corrects) if (body !== "ayanamsha") modelDeltas[`${body}.epoch`] = shiftArcmin[body];
    if (rec.corrects.includes("ayanamsha")) { modelDeltas["ayanamsha.phase"] = ayanamshaPhaseDeg; modelDeltas["ayanamsha.amplitude"] = ayanamshaAmplitudeDeg; }
    const mean = (t) => {
      const m0 = S.madhyama(S.spandasOfDays(t));
      return { sun: m0.sun, moon: mod(m0.moon + shiftDeg.moon, 360), moonApogee: mod(m0.moonApogee + shiftDeg.moonApogee, 360), node: mod(m0.node + shiftDeg.node, 360), sunApogee: m0.sunApogee };
    };
    const ayanamshaAt = (t) => S.ayanamshaSS(S.spandasOfDays(t), ayanamshaPhaseDeg, ayanamshaAmplitudeDeg);
    return Object.freeze({ name: "parameshvara", tierId: "ss+parameshvara", calendarName: "sūrya-siddhānta + parameśvara-saṃskāra",
      shiftDeg: Object.freeze(shiftDeg), shiftArcmin: Object.freeze(shiftArcmin), corrects: Object.freeze(rec.corrects.slice()), label: rec.label, labelSa: rec.labelSa,
      caption: rec.caption, epochKali: rec.epochKali, julian: rec.julian, sigma: rec.sigma, moonArcmin: rec.moonArcmin, nodeArcmin: rec.nodeArcmin,
      ayanamshaPhaseDeg, ayanamshaAmplitudeDeg, ayanamsha: rec.ayanamsha, mean, ayanamshaAt, ayanamshaRateArcsecPerYear: librationRate(ayanamshaAt, ayanamshaAmplitudeDeg),
      ayanamshaRule: rec.corrects.includes("ayanamsha")
        ? `SS 3.9-3.10, the text's libration, fitted to the paramparā's three determinations (${rec.ayanamsha.records.map((r) => `${r.who}: ${r.stated}, residual ${r.residualArcmin}′`).join("; ")}): phase ${ayanamshaPhaseDeg}° of the libration angle, greatest value ${27 + ayanamshaAmplitudeDeg}° (the text's 27°), ±${rec.ayanamsha.rateArcsecPerYear}″ a year (the text's 54″) [paramparā]`
        : "SS 3.9-3.10, the text's libration: ±54″ a year",
      modelDeltas: Object.freeze(modelDeltas), modelEpoch: rec.epochKali, modelAyanamsha: null,
      default: rec.default === true, records: rec.records, rule: "the record's mean-place shifts at its epoch, carried at the text's own rates: the same shift at every instant [theorem]; the ayanāṃśa's zero moved by the record's phase",
      source: rec.source });
  }
  /** The Kerala paramparā (Parahita + Dṛggaṇita) as one correction record — see the header. Every number is read from
   *  parahita-madhyama.js or the registry; the samskara.js model for the eclipse search is the text's canon moved, at
   *  Parameśvara's epoch, by the difference of the two canons' mean places and, per yuga, by the difference of their rates
   *  (both linear in t, so the model is exact [theorem]; checked against the exact places in tier-unity.test.js). */
  function keralaCorrection() {
    const PM = parahita(), reg = parampara();
    const need = { "NIL-ayanamsha-rate": null, "PAR-ayanamsha-4536": null, "ABH-apsides-G9": null, "PAR-epoch-1651700": null, "PAR-fractions": null };
    for (const id of Object.keys(need)) { need[id] = reg.record(id); if (!need[id]) throw new RangeError(`ss-tier: the Kerala tier needs registry record ${id}`); }
    const nil = need["NIL-ayanamsha-rate"], par = need["PAR-ayanamsha-4536"], aps = need["ABH-apsides-G9"], ep = need["PAR-epoch-1651700"];
    const m = /^(\d+)°(\d+)′$/.exec(String(nil.value.ayanamshaAtTheEclipse));
    if (!m || typeof nil.value.rateArcminPerYear !== "number" || !Number.isInteger(nil.era.kaliDay)) throw new RangeError("ss-tier: NIL-ayanamsha-rate must give the ayanāṃśa as D°M′, its Kali day and rateArcminPerYear");
    if (!aps.value || typeof aps.value.mandoccaDegrees.sun !== "number") throw new RangeError("ss-tier: ABH-apsides-G9 must give the Sun's mandocca");
    const nilDeg = Number(m[1]) + Number(m[2]) / 60, nilDay = nil.era.kaliDay;
    const yearDays = Number(PM.YUGA_DAYS) / 4320000;                                      // Āryabhaṭa's year in civil days (Gītikā 3)
    // the ayanāṃśa: a line through the paramparā's three determinations (least squares) — Āryabhaṭa's zero in Kali 3600,
    // Nīlakaṇṭha's figure at his day, Parameśvara's 15° in Kali 4536; its slope is the rate the records imply, beside the
    // rule Nīlakaṇṭha states (0.9′ a year) which is kept as a cross-check
    const abh = reg.record("ABH-no-ayanacalana-3600");
    if (!abh || typeof abh.value.ayanamshaAtKali3600 !== "number" || !Number.isInteger(abh.era.kaliYear)) throw new RangeError("ss-tier: ABH-no-ayanacalana-3600 must give the ayanāṃśa and its Kali year");
    const pts = [[abh.era.kaliYear * yearDays, abh.value.ayanamshaAtKali3600], [nilDay, nilDeg], [par.value.kaliYearsElapsed * yearDays, par.value.ayanamshaDegrees]];
    const n = pts.length, sx = pts.reduce((s, q) => s + q[0], 0), sy = pts.reduce((s, q) => s + q[1], 0), sxx = pts.reduce((s, q) => s + q[0] * q[0], 0), sxy = pts.reduce((s, q) => s + q[0] * q[1], 0);
    const slope = (n * sxy - sx * sy) / (n * sxx - sx * sx), intercept = (sy - slope * sx) / n;   // degrees per civil day
    const ratePerYear = slope * yearDays;                                                 // degrees a year
    const lineResidualsArcmin = pts.map(([t, v]) => (intercept + slope * t - v) * 60);
    const sunApogee = aps.value.mandoccaDegrees.sun;
    const degOf = (r) => Number((r.num * 9007199254740992n) / r.den) / 9007199254740992 / 3600;
    const mean = (t) => {
      const Sp = S.spandasOfDays(t - SUNRISE_DAY), g = (b) => degOf(PM.parahitaArcsec(b, Sp, { parameshvara: true }));
      return { sun: g("sun"), moon: g("moon"), moonApogee: g("apogee"), node: g("node"), sunApogee };
    };
    const ayanamshaAt = (t) => intercept + slope * t;
    // the model's deltas: the difference of the canons at the epoch (arcmin) and its slope over a century (revolutions a yuga)
    const epochKali = ep.era.kaliDay, t0 = epochKali + SUNRISE_DAY, DT = 36525, YS = Number(S.YUGA_DAYS);
    const s0 = S.madhyama(S.spandasOfDays(t0)), s1 = S.madhyama(S.spandasOfDays(t0 + DT)), k0 = mean(t0), k1 = mean(t0 + DT);
    const modelDeltas = {}, shiftArcmin = {};
    for (const b of ["sun", "moon", "moonApogee", "node"]) {
      const d0 = wrap(k0[b] - s0[b]), d1 = wrap(k1[b] - s1[b]);
      shiftArcmin[b] = d0 * 60; modelDeltas[`${b}.epoch`] = d0 * 60;
      const slopeRevPerYuga = wrap(d1 - d0) / 360 * YS / DT;
      modelDeltas[`${b}.rev`] = b === "node" ? -slopeRevPerYuga : slopeRevPerYuga;        // samskara.js counts the node's revolutions retrograde
    }
    modelDeltas["sunApogee.epoch"] = wrap(sunApogee - s0.sunApogee) * 60;
    modelDeltas["sunApogee.rev"] = -wrap(s1.sunApogee - s0.sunApogee) / 360 * YS / DT;    // the text's apogee moves (SS 1.41); Āryabhaṭa's stands
    const epochPlaces = { sun: ep.value.sun, moon: ep.value.moon, apogee: ep.value.apogee, node: ep.value.node };
    return Object.freeze({ name: "kerala", tierId: "kerala", calendarName: "kerala-paramparā (parahita + dṛggaṇita)",
      label: "Kerala paramparā (Parahita + Dṛggaṇita)", labelSa: "केरल-परम्परा (परहित + दृग्गणित)",
      caption: `The mean Sun, Moon, apogee and node of the Parahita karaṇa (Āryabhaṭa's integers over ${PM.YUGA_DAYS.toLocaleString("en-US")} civil days, the Śakābda-saṃskāra from Śaka ${PM.SAKA_ZERO}) ` +
        `with Parameśvara's fractions (Jyotirmīmāṃsā: ${need["PAR-fractions"].value.moon}, node ${need["PAR-fractions"].value.node}, apogee ${need["PAR-fractions"].value.apogee}), counted from sunrise at Laṅkā; ` +
        `his epoch places at Kali day ${epochKali} (${ep.era.julian}, years of 365.25 days: Sun ${epochPlaces.sun}, Moon ${epochPlaces.moon}, apogee ${epochPlaces.apogee}, node ${epochPlaces.node}) are reproduced ` +
        `to the minute. Āryabhaṭa's Sun apogee ${sunApogee}°; the text's epicycles (SS 2.34-2.38) on these means [reading]; the ayanāṃśa a line through the paramparā's three determinations ` +
        `(Āryabhaṭa's zero in Kali ${abh.era.kaliYear}, Nīlakaṇṭha's ${nil.value.ayanamshaAtTheEclipse} at Kali day ${nilDay}, Parameśvara's ${par.value.ayanamshaDegrees}° in Kali ${par.value.kaliYearsElapsed}): ${(ratePerYear * 60).toFixed(4)}′ a year [reading]. The five star-planets, mean Guru and the rest are the text's.`,
      corrects: Object.freeze(["sun", "moon", "moonApogee", "node", "ayanamsha"]), shiftArcmin: Object.freeze(shiftArcmin),
      epochKali, julian: ep.era.julian, epochPlaces: Object.freeze(epochPlaces), sunApogeeDeg: sunApogee, sunriseDay: SUNRISE_DAY, yearDays,
      mean, ayanamshaAt, ayanamshaRateArcsecPerYear: () => ratePerYear * 3600, ayanamshaLine: Object.freeze({ intercept, slope, ratePerYear, residualsArcmin: Object.freeze(lineResidualsArcmin), statedRateArcminPerYear: nil.value.rateArcminPerYear }),
      ayanamshaRule: `linear through the paramparā's three determinations — Āryabhaṭa's ${abh.value.ayanamshaAtKali3600}° in Kali ${abh.era.kaliYear} (${abh.id}), Nīlakaṇṭha's ${nil.value.ayanamshaAtTheEclipse} at Kali day ${nilDay} (${nil.id}), Parameśvara's ${par.value.ayanamshaDegrees}° in Kali ${par.value.kaliYearsElapsed} (${par.id}) — ` +
        `by least squares: ${(ratePerYear * 60).toFixed(4)}′ a year, residuals ${lineResidualsArcmin.map((x) => x.toFixed(1) + '′').join(', ')} [reading]; Nīlakaṇṭha's stated rule, ${nil.value.rateArcminPerYear}′ a year, is the text's 54″ and is kept as a cross-check`,
      modelDeltas: Object.freeze(modelDeltas), modelEpoch: epochKali, modelAyanamsha: ayanamshaAt,
      default: false, records: Object.freeze([...Object.keys(need), abh.id]), sigma: null, moonArcmin: null, nodeArcmin: null,
      rule: "the Parahita + Dṛggaṇita mean places themselves (exact, parahita-madhyama.js), the text's equations on them; the ayanāṃśa linear [reading]",
      source: { means: "parahita-madhyama.js (Āryabhaṭīya Gītikā 3 in the local edition; the Śakābda rule and Parameśvara's fractions from the Jyotirmīmāṃsā)", registry: "corpus/parampara/registry.json: " + Object.keys(need).join(", "),
        planets: "the text's (ss-graha.js): the Parahita integers for them are in the registry (PH-yugabhoga), their epicycles are not attested locally" } });
  }
  /** A tier's true places at day count t, in the shape of Sphuta.sphutaAtDays, from its mean places: the text's equations
   *  (SS 2.29-2.45, 2.57) on them. The plain text is Sphuta.sphutaAtDays itself. */
  // ── the measured forms (an option on the Kerala tier) ────────────────────────────────────────────────
  // The forms are the sibling Kerala-corrections file's (SSEA / sphuta / bharat-ephemeris-web): Munjāla's second correction
  // (Laghumānasa c. 930 CE, the evection's argument), the variation, the annual equation, and a scale on each of the text's manda
  // epicycles. No amplitude is typed here: the caller passes them from corpus/research/parampara-apply.json (`measured`), where
  // scripts/parampara-apply.cjs fitted them by least squares against the dṛk tier over 1900–2100 and recorded their provenance.
  // ── the measured forms (the Kerala tier's option): every number comes from corpus/research/parampara-apply.json [measured] ──
  const AMPLITUDE_KEYS = Object.freeze(["dvitiya", "variation", "annual", "moonManda", "sunManda", "moonManda2", "reduction", "moonD", "moon2D2g", "moon2Dg", "moon2Dgp", "moonGgp", "sunManda2",
    "moonLatScale", "moonLat2DmF", "moonLatGpF", "moonLatGmF", "moonLat2DpF", "moonLat2DmGmF", "moonLat2DmGpF",            // the Moon's latitude: a scale on 2.57's 270′ and the next terms (degrees)
    "nodeTrue2SF", "nodeTrueG", "nodeTrueGp", "nodeTrue2G", "nodeTrue2SFmG"]);                                            // the true node: forms on the mean node (degrees), measured at the latitude's crossings
  const TERM_KEYS = Object.freeze(["moonTerms"]);
  /** The terms the paramparā never had (owner, 2026-10-15: "jo hamare pūrvajon se miss ho gayā"), on one wide basis: the tier's own
   *  D, g, g′, F and the text's mean Mercury, Venus (their śīghroccas), Sun, Mars, Jupiter and Saturn — the Sun's perturbations by the
   *  Moon and the planets, the Moon's long series, the Moon's latitude series. Every amplitude measured [measured]. */
  const X_TERM_KEYS = Object.freeze(["sunTerms", "moonTermsX", "moonLatTerms", "nodeTermsX"]);
  /** The Sun's and the Moon's terms on the own series' measured elements (LP_BASIS: its mean longitudes, perihelia and nodes, a0 + n·t):
   *  the arguments the text's means cannot carry — Uranus and Neptune (the text has neither), and the high multiples of Mars and Venus
   *  (3E − 4Ma, 2E − 4Ma, 5V − 8E …) whose phase the text's mean motions would lose over the centuries [measured]. */
  const LP_TERM_KEYS = Object.freeze(["sunTermsLP", "moonTermsLP"]);
  const X_BASIS = Object.freeze(["D", "g", "gp", "F", "Me", "V", "E", "Ma", "J", "Sa"]);
  /** The nutation the paramparā never had (Bradley, 1748): a measured series on the tier's ayanāṃśa ALONE (the sāyana frame), on
   *  the tier's own mean node, Sun and Moon — the sidereal places are untouched; the sāyana ones (lagna, sunrise) follow the true equinox. */
  const A_BASIS = Object.freeze(["node", "sun", "moon"]);
  /** The long-period inequalities of the planets' mean longitudes (the great inequality of Jupiter and Saturn, Uranus's and Neptune's
   *  pull — Uranus and Neptune are not in any paramparā): arguments on the OWN SERIES' measured mean elements (siddhanta-drik.js:
   *  a0 + n·(jd − J2000), the record carries them as `elements`), applied to the planet's heliocentric mean before the manda, as the
   *  own series applies them. Every amplitude measured. */
  const LP_BASIS = Object.freeze(["L_E", "L_Me", "L_Ve", "L_Ma", "L_Ju", "L_Sa", "L_Ur", "L_Ne", "P_Me", "P_Ve", "P_Ma", "P_Ju", "P_Sa", "N_Me", "N_Ve", "N_Ma", "N_Ju", "N_Sa"]);                                                                           // generic measured terms: [{ k: [integers], sin, cos }] (degrees) on an argument basis
  const MOON_BASIS = Object.freeze(["D", "g", "gp", "F"]), PLANET_BASIS = Object.freeze(["Me", "V", "E", "Ma", "J", "Sa"]);   // D = λ☾ − λ☉ (means), g, g′ the anomalies, F = λ☾ − node; the planets' mean heliocentric longitudes and the mean Sun
  function termsOf(x, n, what) {
    if (x === undefined || x === null) return [];
    if (!Array.isArray(x)) throw new TypeError(`ss-tier: ${what} is an array of { k, sin, cos }`);
    return Object.freeze(x.map((t, i) => { if (!t || !Array.isArray(t.k) || t.k.length !== n || !t.k.every((v) => Number.isInteger(v))) throw new TypeError(`ss-tier: ${what}[${i}].k is ${n} integers`); return Object.freeze({ k: Object.freeze(t.k.slice()), sin: finite(t.sin === undefined ? 0 : t.sin, `${what}[${i}].sin`), cos: finite(t.cos === undefined ? 0 : t.cos, `${what}[${i}].cos`),
      sinT: finite(t.sinT === undefined ? 0 : t.sinT, `${what}[${i}].sinT`), cosT: finite(t.cosT === undefined ? 0 : t.cosT, `${what}[${i}].cosT`),
      sinT2: finite(t.sinT2 === undefined ? 0 : t.sinT2, `${what}[${i}].sinT2`), cosT2: finite(t.cosT2 === undefined ? 0 : t.cosT2, `${what}[${i}].cosT2`) }); }));
  }
  /** Σ (sin + sinT·T + sinT2·T²)·sin(arg) + (cos + cosT·T + cosT2·T²)·cos(arg), arg = Σ k_i L_i, with the text's sine (degrees); T the bīja's held centuries
   *  (an amplitude that changes over the centuries, as the eccentricities do — 0 when the record gives no rate). */
  //  The text's sine is taken once per basis angle; every multiple and every combination is then built by complex multiplication
  //  (cos(a+b), sin(a+b) from the parts — exact arithmetic of the angle-sum rule, to ~1e-14): the same sums, many times faster.
  const COMPILED = new WeakMap();
  /** A term list compiled once: the nonzero argument entries flat, the amplitudes in typed arrays, the largest multiple per basis. */
  function compiledOf(terms) {
    let c = COMPILED.get(terms); if (c) return c;
    const dim = terms[0].k.length, km = new Int32Array(dim), start = new Int32Array(terms.length + 1), J = [], V = [];
    const A = { s: new Float64Array(terms.length), c: new Float64Array(terms.length), sT: new Float64Array(terms.length), cT: new Float64Array(terms.length), sT2: new Float64Array(terms.length), cT2: new Float64Array(terms.length) };
    terms.forEach((t, i) => { start[i] = J.length; for (let j = 0; j < dim; j++) { const v = t.k[j]; if (!v) continue; J.push(j); V.push(v); const a = v < 0 ? -v : v; if (a > km[j]) km[j] = a; }
      A.s[i] = t.sin || 0; A.c[i] = t.cos || 0; A.sT[i] = t.sinT || 0; A.cT[i] = t.cosT || 0; A.sT2[i] = t.sinT2 || 0; A.cT2[i] = t.cosT2 || 0; });
    start[terms.length] = J.length;
    c = { n: terms.length, dim, km, start, J: Int32Array.from(J), V: Int32Array.from(V), ...A, hasT: A.sT.some((x) => x) || A.cT.some((x) => x) || A.sT2.some((x) => x) || A.cT2.some((x) => x) };
    COMPILED.set(terms, c); return c;
  }
  const termSum = (terms, L, Tb = 0) => {
    if (!terms || !terms.length) return 0;
    const q = compiledOf(terms), T2 = Tb * Tb, PC = new Array(q.dim), PS = new Array(q.dim);
    for (let j = 0; j < q.dim; j++) { const n = q.km[j]; if (!n) continue;
      const c1 = cosD(L[j]), s1 = sinD(L[j]), c = new Float64Array(n + 1), s = new Float64Array(n + 1); c[0] = 1;
      for (let k = 1; k <= n; k++) { c[k] = c[k - 1] * c1 - s[k - 1] * s1; s[k] = s[k - 1] * c1 + c[k - 1] * s1; } PC[j] = c; PS[j] = s; }
    let out = 0;
    for (let i = 0; i < q.n; i++) { let C = 1, Sn = 0;
      for (let e = q.start[i]; e < q.start[i + 1]; e++) { const j = q.J[e], v = q.V[e], pc = PC[j][v < 0 ? -v : v], ps = v < 0 ? -PS[j][-v] : PS[j][v], nc = C * pc - Sn * ps; Sn = Sn * pc + C * ps; C = nc; }
      out += q.hasT ? (q.s[i] + q.sT[i] * Tb + q.sT2[i] * T2) * Sn + (q.c[i] + q.cT[i] * Tb + q.cT2[i] * T2) * C : q.s[i] * Sn + q.c[i] * C; }
    return out;
  };
  const BIJA_KEYS = Object.freeze(["sunMean", "sunApogee", "moonMean", "moonApogee", "node"]);                                   // {epochDeg, ratePerCentury} on a mean
  const MEASURED_KEYS = Object.freeze([...AMPLITUDE_KEYS, ...BIJA_KEYS, ...TERM_KEYS, ...X_TERM_KEYS, ...LP_TERM_KEYS, "planets", "frameRate", "ayanamshaTerms", "elements", "sunSecular", "moonSecular", "deltaT", "trueNodeByCrossing", "termHold", "ayanamshaModel", "obliquity", "rotation", "timeScale"]);
  const PLANET_EN = Object.freeze({ mangala: "mars", budha: "mercury", guru: "jupiter", shukra: "venus", shani: "saturn" });
  const PLANET_PARTS = Object.freeze(["mean", "sighrocca", "mandocca", "node"]), PLANET_SCALARS = Object.freeze(["mandaScale", "sighraScale", "manda2", "radialOwn", "radialSun", "latScale", "lat2", "moonPull"]);
  const PLANET_FORMS = Object.freeze(["text", "nilakantha"]), PLANET_FIELDS = Object.freeze([...PLANET_PARTS, ...PLANET_SCALARS, "form", "centre", "series", "radial", "terms", "geoTerms", "latTerms", "ratioTerms", "lpTerms", "lpSecular", "smoothSighra", "inPlane"]);
  const DEFAULT_CANDIDATE = "kerala+all+bija";                                                      // the Kerala tier's default (owner, 2026-10-12)
  /** Each paramparā tier's default measured candidate: Kerala's since 2026-10-12, the text tier's (Parameśvara) since 2026-10-15
   *  (owner: the Moon and every graha as exact as the Sun). The plain text (null) never carries one. */
  const DEFAULT_CANDIDATES = Object.freeze({ kerala: DEFAULT_CANDIDATE, parameshvara: "parameshvara+all+bija" });
  const cosD = (x) => S.jya(x + 90) / S.R;
  const centuriesOf = (t) => (Number(t) + KALI_JD0 - RECORD_OFFSET - 2451545) / 36525;          // Julian centuries from J2000 at the text's day count
  const finite = (n, what) => { if (typeof n !== "number" || !Number.isFinite(n)) throw new TypeError(`ss-tier: ${what} must be a finite number`); return n; };
  /** A bīja on a mean: an epoch (degrees) and a rate (degrees a Julian century from J2000); absent fields are 0. */
  const bijaOf = (q, what) => { if (q === null || typeof q !== "object") throw new TypeError(`ss-tier: ${what} is {epochDeg, ratePerCentury}`); return Object.freeze({ epochDeg: finite(q.epochDeg === undefined ? 0 : q.epochDeg, `${what}.epochDeg`), ratePerCentury: finite(q.ratePerCentury === undefined ? 0 : q.ratePerCentury, `${what}.ratePerCentury`) }); };
  /** A bīja is an epoch-bound correction: its rate is measured on 1900-2100 and HELD at the edge of ±5 Julian centuries from J2000
   *  (1500-2500); beyond, the shift is the edge's constant (continuous), never a linear extrapolation over the 100,000-year span. */
  const BIJA_SPAN_CENTURIES = 20, bijaT = (T) => Math.max(-BIJA_SPAN_CENTURIES, Math.min(BIJA_SPAN_CENTURIES, T));
  /** The T a measured term's slow change is evaluated at: held at the edge of the window it was measured on (the record's termHold,
   *  in centuries from J2000), else at the bīja's ±5 centuries. */
  const termTOf = (hold, T) => (hold ? Math.max(-hold, Math.min(hold, T)) : bijaT(T));
  const shiftBy = (v, b, T) => (b ? mod(v + (b.epochDeg || 0) + (b.ratePerCentury || 0) * bijaT(T), 360) : v);
  /** The measured nirayaṇa frame rate (2026-10-15): the paramparā ayanāṃśa turns faster than the stars (its 54″-class rate against
   *  the precession), so a tier fitted on the sāyana residual keeps a nirayaṇa frame that drifts. δ(t) = rate·T (T Julian centuries from
   *  J2000, held at ±5 like every bīja) is added to every nirayaṇa longitude and taken from the tier's ayanāṃśa: a pure rotation of the
   *  frame — the sāyana places, every kendra, the elongation and the latitudes are unchanged. 0 when the record carries no frameRate. */
  const frameShiftOf = (meas, t) => (meas && meas.frameRate ? (meas.frameRate.epochDeg || 0) + (meas.frameRate.ratePerCentury || 0) * bijaT(centuriesOf(t)) : 0);
  const rotateMeans = (means, d) => Object.fromEntries(Object.entries(means).map(([en, q]) => [en, q && typeof q === "object"
    ? Object.fromEntries(Object.entries(q).map(([k, v]) => [k, ["mean", "sighrocca", "mandocca", "node"].includes(k) && typeof v === "number" ? mod(v + d, 360) : v])) : q]));
  /** The planets' bīja: per graha, a bīja on the mean, the śīghrocca and the mandocca, a scale on each epicycle, and a second manda harmonic (degrees). */
  function planetsOf(x) {
    if (x === undefined || x === null) return null;
    if (typeof x !== "object") throw new TypeError("ss-tier: measured.planets is an object keyed by graha");
    const out = {};
    for (const [g, v] of Object.entries(x)) {
      if (!PLANET_EN[g]) throw new RangeError(`ss-tier: unknown graha "${g}" in measured.planets`);
      const o = {}; for (const part of PLANET_PARTS) o[part] = bijaOf(v[part] || {}, `measured.planets.${g}.${part}`);
      for (const k of PLANET_SCALARS) o[k] = finite(v[k] === undefined ? 0 : v[k], `measured.planets.${g}.${k}`);
      o.form = v.form === undefined ? "text" : v.form; if (!PLANET_FORMS.includes(o.form)) throw new RangeError(`ss-tier: measured.planets.${g}.form is "text" or "nilakantha"`);
      o.centre = v.centre === undefined ? "true" : v.centre; if (o.centre !== "true" && o.centre !== "mean") throw new RangeError(`ss-tier: measured.planets.${g}.centre is "true" (the tier's true Sun) or "mean" (the text's mean Sun, TS 2.70, 2.73-74)`);
      o.series = Object.freeze([0, 1, 2].map((i) => finite(v.series && v.series[i] !== undefined ? v.series[i] : 0, `measured.planets.${g}.series[${i}]`)));
      o.radial = Object.freeze([0, 1].map((i) => finite(v.radial && v.radial[i] !== undefined ? v.radial[i] : 0, `measured.planets.${g}.radial[${i}]`)));
      o.terms = termsOf(v.terms, PLANET_BASIS.length, `measured.planets.${g}.terms`);
      o.geoTerms = termsOf(v.geoTerms, PLANET_BASIS.length, `measured.planets.${g}.geoTerms`);   // on the geocentric longitude (degrees)
      o.latTerms = termsOf(v.latTerms, PLANET_BASIS.length, `measured.planets.${g}.latTerms`);   // on the latitude (degrees)
      o.ratioTerms = termsOf(v.ratioTerms, PLANET_BASIS.length, `measured.planets.${g}.ratioTerms`);   // on the śīghra epicycle's size (dimensionless)
      o.lpTerms = termsOf(v.lpTerms, LP_BASIS.length, `measured.planets.${g}.lpTerms`);   // the long-period inequalities of the heliocentric mean (degrees)
      o.smoothSighra = v.smoothSighra === true;                                     // the śīghra epicycle at its mean size (no odd/even-quadrant kink): exact karṇa geometry
      o.inPlane = v.inPlane === true;                                               // the planet's orbit projected on the ecliptic (r·cos β) in the śīghra
      if (v.lpSecular) {                                                           // the own series' slow part of the mean longitude: Chebyshev in (t − tc)/ts (degrees), held at ±1
        const q = v.lpSecular; if (!Array.isArray(q.coef) || !q.coef.length) throw new TypeError(`ss-tier: measured.planets.${g}.lpSecular is { tc, ts, coef[] }`);
        o.lpSecular = Object.freeze({ tc: finite(q.tc, `${g}.lpSecular.tc`), ts: finite(q.ts, `${g}.lpSecular.ts`), coef: Object.freeze(q.coef.map((x, i) => finite(x, `${g}.lpSecular.coef[${i}]`))) });
      }
      out[g] = Object.freeze(o);
    }
    return Object.keys(out).length ? Object.freeze(out) : null;
  }
  const sinD = (x) => S.jya(x) / S.R;                                               // the text's own sine (2.15-2.22), as everywhere in the tier
  /** The own series' mean elements for LP_BASIS: { name: { a0, n } } (degrees, degrees a day from J2000) → [[a0, n], …] in order. */
  /** A slow Chebyshev series { tc, ts, coef[] } (degrees; x = (jd − J2000 − tc)/ts held at ±1) — the own series' slow part of a mean. */
  function chebOf(q, what) {
    if (!q || !Array.isArray(q.coef) || !q.coef.length) throw new TypeError(`ss-tier: measured.${what} is { tc, ts, coef[] }`);
    if (!(Math.abs(finite(q.ts, `${what}.ts`)) > 0)) throw new RangeError(`ss-tier: measured.${what}.ts must be non-zero`);
    return Object.freeze({ tc: finite(q.tc, `${what}.tc`), ts: q.ts, coef: Object.freeze(q.coef.map((x, i) => finite(x, `${what}.coef[${i}]`))) });
  }
  /** Inside its window the Chebyshev sum. Beyond it, continuous at the edge, the window's own low-order trend goes on: its
   *  degree-1 truncation (the window's mean rate; a planet's slow part) or degree-2 (the Moon's: the tidal acceleration is a
   *  real T²) — never the high orders, which only describe the window. */
  const chebAt = (P, jd, order = 1) => {
    const x = (jd - 2451545 - P.tc) / P.ts, xc = Math.max(-1, Math.min(1, x));
    let t0 = 1, t1 = xc, d = P.coef[0] + (P.coef.length > 1 ? P.coef[1] * xc : 0);
    for (let q = 2; q < P.coef.length; q++) { const t2 = 2 * xc * t1 - t0; d += P.coef[q] * t2; t0 = t1; t1 = t2; }
    if (x !== xc) {                              // beyond the window: the low orders carry on (the mean motion, the Moon's tidal T²) as far as the bīja's span, then hold
      const B = BIJA_SPAN_CENTURIES * 36525, xe = Math.max((-B - P.tc) / P.ts, Math.min((B - P.tc) / P.ts, x));
      const low = (u) => (P.coef[1] || 0) * u + (order > 1 ? (P.coef[2] || 0) * (2 * u * u - 1) : 0); d += low(xe) - low(xc); }
    return d;
  };
  /** A measured slow model { poly: [c0, c1, c2] (degrees, T in Julian centuries from J2000), hold (centuries), continue: 'linear' |
   *  'hold', terms (A_BASIS) }: the own series' ayanāṃśa or obliquity as the tier serves it — the polynomial inside ±hold, beyond it
   *  continued along its slope at the edge ('linear': the precession goes on) or held ('hold': the obliquity's swing is bounded),
   *  plus the measured nutation terms. */
  function slowModelOf(q, what) {
    if (!q || !Array.isArray(q.poly) || q.poly.length < 1) throw new TypeError(`ss-tier: measured.${what} is { poly[], hold, continue, terms }`);
    const hold = finite(q.hold, `${what}.hold`); if (!(hold > 0)) throw new RangeError(`ss-tier: measured.${what}.hold must be positive`);
    if (q.continue !== "linear" && q.continue !== "hold") throw new RangeError(`ss-tier: measured.${what}.continue is 'linear' or 'hold'`);
    return Object.freeze({ poly: Object.freeze(q.poly.map((x, i) => finite(x, `${what}.poly[${i}]`))), hold, continue: q.continue, terms: termsOf(q.terms, A_BASIS.length, `measured.${what}.terms`) });
  }
  const polyAt = (M, T) => { const Tc = Math.max(-M.hold, Math.min(M.hold, T)), p = M.poly; let v = 0, dv = 0;
    for (let i = p.length - 1; i >= 0; i--) { dv = dv * Tc + v; v = v * Tc + p[i]; }
    return M.continue === "linear" ? v + dv * (T - Tc) : v; };
  /** The civil time scale the measurement carries (the Earth-rotation record: the leap-second staircase and UT1 − TAI every few days): inside it
   *  TT − UTC = 32.184 + (TAI − UTC) exactly and UT1 = UTC + (UT1 − UTC); outside, the ΔT table and UT1 = the civil time. */
  const SIDEREAL_DEG_PER_DAY = 36098564736629 / 1e11;   // the Earth's turn against the equinox in a day of UT, degrees (IAU 1982/2006)
  const TT_MINUS_TAI = 32184 / 1000;                  // seconds: Terrestrial Time − International Atomic Time (by definition)
  function timeScaleOf(q) {
    if (q.at) return q;
    if (!q || !Array.isArray(q.leaps) || !q.ut1tai || !Array.isArray(q.ut1tai.values)) throw new TypeError("ss-tier: measured.timeScale is { leaps, ut1tai: { mjd0, step, values } }");
    const leaps = q.leaps.map((r) => [finite(r[0], "timeScale.leaps"), finite(r[1], "timeScale.leaps")]), U = q.ut1tai, vals = U.values, n = vals.length - 1;
    const step = finite(U.step, "timeScale.ut1tai.step"); if (!(step > 0)) throw new RangeError("ss-tier: measured.timeScale.ut1tai.step must be positive");
    const a = finite(U.mjd0, "timeScale.ut1tai.mjd0"), b = a + step * n;
    const taiUtc = (mjd) => { let v = null; for (const [m, sec] of leaps) if (mjd >= m) v = sec; return v; };
    return Object.freeze({ leaps: Object.freeze(leaps), ut1tai: Object.freeze({ mjd0: a, step, values: Object.freeze(vals.slice()) }),
      at(jd) { const mjd = jd - 2400000.5; if (!(mjd >= a && mjd <= b)) return null; const x = (mjd - a) / step, i = Math.min(n - 1, Math.floor(x)), f = x - i, tu = taiUtc(mjd);
        return { ttMinusUtc: TT_MINUS_TAI + tu, ut1MinusUtc: vals[i] + (vals[i + 1] - vals[i]) * f + tu }; } });
  }
  function elementsOf(e) {
    if (Array.isArray(e)) {                                   // already [[a0, n], …] (a measured object passed back in): check, keep frozen
      if (e.length !== LP_BASIS.length || !e.every((q) => Array.isArray(q) && q.length === 2 && q.every(Number.isFinite))) throw new TypeError(`ss-tier: measured.elements is ${LP_BASIS.length} pairs [a0, n]`);
      return Object.isFrozen(e) ? e : Object.freeze(e.map((q) => Object.freeze(q.slice())));
    }
    if (typeof e !== "object" || e === null) throw new TypeError("ss-tier: measured.elements is { name: { a0, n } }");
    return Object.freeze(LP_BASIS.map((nm) => { const q = e[nm]; if (!q) throw new RangeError(`ss-tier: measured.elements lacks ${nm}`); return Object.freeze([finite(q.a0, `elements.${nm}.a0`), finite(q.n, `elements.${nm}.n`)]); }));
  }
  function measuredOf(x) {
    if (x === undefined || x === null || x === false) return null;
    if (typeof x !== "object") throw new TypeError("ss-tier: opts.measured is an object of amplitudes from the measurement record");
    const out = {};
    for (const k of Object.keys(x)) {
      if (!MEASURED_KEYS.includes(k)) throw new RangeError(`ss-tier: unknown measured form "${k}" (${MEASURED_KEYS.join(", ")})`);
      if (k === "planets") { const p = planetsOf(x[k]); if (p) out.planets = p; continue; }
      if (BIJA_KEYS.includes(k)) { if (x[k] !== undefined && x[k] !== null) out[k] = bijaOf(x[k], `measured.${k}`); continue; }
      if (k === "frameRate") { if (x[k] !== undefined && x[k] !== null) out.frameRate = bijaOf(x[k], "measured.frameRate"); continue; }
      if (TERM_KEYS.includes(k)) { const t = termsOf(x[k], MOON_BASIS.length, `measured.${k}`); if (t.length) out[k] = t; continue; }
      if (X_TERM_KEYS.includes(k)) { const t = termsOf(x[k], X_BASIS.length, `measured.${k}`); if (t.length) out[k] = t; continue; }
      if (LP_TERM_KEYS.includes(k)) { const t = termsOf(x[k], LP_BASIS.length, `measured.${k}`); if (t.length) out[k] = t; continue; }
      if (k === "elements") { if (x[k]) out.elements = elementsOf(x[k]); continue; }
      if (k === "timeScale") { if (x[k]) out.timeScale = timeScaleOf(x[k]); continue; }
      if (k === "ayanamshaModel" || k === "obliquity" || k === "rotation") { if (x[k]) out[k] = slowModelOf(x[k], k); continue; }
      if (k === "termHold") { const h = finite(x[k], "measured.termHold"); if (!(h > 0)) throw new RangeError("ss-tier: measured.termHold is a positive number of centuries"); out.termHold = h; continue; }
      if (k === "trueNodeByCrossing") { if (x[k] === true) out.trueNodeByCrossing = true; continue; }
      if (k === "deltaT") { if (x[k]) out.deltaT = deltaTableOf(x[k]); continue; }
      if (k === "sunSecular" || k === "moonSecular") { if (x[k]) out[k] = chebOf(x[k], k); continue; }
      if (k === "ayanamshaTerms") { const t = termsOf(x[k], A_BASIS.length, "measured.ayanamshaTerms"); if (t.length) out[k] = t; continue; }
      out[k] = finite(x[k], `measured.${k}`);
    }
    return Object.keys(out).length ? Object.freeze(out) : null;
  }
  /** The amplitudes of one measured candidate of corpus/research/parampara-apply.json (default 'kerala+all'); the candidates that carry
   *  the planets' bīja (the record says which, `planets: true`) get it from record.measured.planets.bodies. */
  function measuredFromRecord(record, candidate = "kerala+all") {
    const c = record && record.measured && record.measured.candidates && record.measured.candidates[candidate];
    if (!c) throw new RangeError(`ss-tier: the measurement record has no candidate "${candidate}"`);
    const bodies = c.planetBodies || (record.measured.planets && record.measured.planets.bodies);
    const planets = c.planets && bodies ? Object.fromEntries(Object.entries(bodies).map(([g, b]) => [g, Object.fromEntries(PLANET_FIELDS.filter((k) => b[k] !== undefined && (k !== "form" || PLANET_FORMS.includes(b[k]))).map((k) => [k, b[k]]))])) : undefined;
    return measuredOf({ ...(c.moonFit ? c.moonFit.amplitudes : {}), ...(c.sunFit ? c.sunFit.amplitudes : {}), ...(c.latFit ? c.latFit.amplitudes : {}), ...(c.nodeFit ? c.nodeFit.amplitudes : {}), ...(c.bija || {}), ...(c.moonTermsFit ? { moonTerms: c.moonTermsFit.terms } : {}), ...Object.fromEntries([...X_TERM_KEYS, ...LP_TERM_KEYS].filter((k) => c.termsFit && c.termsFit[k]).map((k) => [k, c.termsFit[k].terms])), ...(c.ayanamshaFit ? { ayanamshaTerms: c.ayanamshaFit.terms } : {}), ...(c.elements ? { elements: c.elements } : {}), ...(c.secular && c.secular.sun ? { sunSecular: c.secular.sun } : {}), ...(c.secular && c.secular.moon ? { moonSecular: c.secular.moon } : {}), ...(c.deltaT ? { deltaT: c.deltaT } : {}), ...(c.trueNodeByCrossing ? { trueNodeByCrossing: true } : {}), ...(c.ayanamshaModel ? { ayanamshaModel: c.ayanamshaModel } : {}), ...(c.obliquity ? { obliquity: c.obliquity } : {}), ...(c.rotation ? { rotation: c.rotation } : {}), ...(c.timeScale ? { timeScale: c.timeScale } : {}), ...(c.termHoldCenturies ? { termHold: c.termHoldCenturies } : {}), ...(planets ? { planets } : {}), ...(c.frameRate ? { frameRate: { epochDeg: c.frameRate.epochDeg || 0, ratePerCentury: c.frameRate.ratePerCentury } } : {}) });
  }
  let measuredLoaded = null;
  /** Give the tier the measurement record (corpus/research/parampara-apply.json, or an object carrying its `measured` block): the
   *  browser's way; parampara-record.js carries the block and calls this. Node reads the file. */
  function useMeasured(record) {
    if (!record || !record.measured || !record.measured.candidates) throw new TypeError("ss-tier: useMeasured takes corpus/research/parampara-apply.json (or an object with its `measured` block)");
    measuredLoaded = record; tiers.clear(); byObject = new WeakMap();
    return record;
  }
  function measuredRecord() {
    if (measuredLoaded) return measuredLoaded;
    const m = measuredModule ? measuredModule() : null;
    if (m) return (measuredLoaded = m);
    throw new Error("ss-tier: the Kerala tier's default is the joint measurement (corpus/research/parampara-apply.json → measured, candidate " + DEFAULT_CANDIDATE +
      ") — load the record and call SSTier.useMeasured(record) first (parampara-record.js carries it), or ask for the plain tier with { samskara: 'kerala', measured: false }");
  }
  /** A tier's default measured option: its joint candidate in the record (Kerala: required; the text tier: when the record has it). */
  const defaultMeasured = (s) => measuredFromRecord(measuredRecord(), DEFAULT_CANDIDATES[s]);
  function recordOffers(s) {
    if (s === "kerala") return true;                                        // the Kerala default asks for the record (and says so when it is missing)
    if (!DEFAULT_CANDIDATES[s]) return false;
    let rec = null; try { rec = measuredRecord(); } catch (e) { return false; }
    return !!(rec && rec.measured && rec.measured.candidates && rec.measured.candidates[DEFAULT_CANDIDATES[s]]);
  }
  /** The text's four steps (ss-graha fourSteps, 2.43-2.44, 2.56-2.57), the same arithmetic, on means shifted by a graha's bīja, with
   *  each epicycle scaled by (1 + scale) and a second manda harmonic manda2·sin 2(mandocca − place) at the third step [measured].
   *  With a zero bīja it is fourSteps to the last digit (measured-samskara.test.js). */
  /** sun: { lambda, anomaly } — the tier's true Sun (sidereal) and its mean anomaly (mean − apogee), for the Nīlakaṇṭha form's centre
   *  and for the radial variation with the Earth's distance; absent, the text's mean Sun stands and the Sun's radial term is 0. */
  function planetWithBija(en, means, bija, jd, sun, elements, hold) {
    const r = planetCore(en, means, bija, jd, sun, elements, hold), geo = bija.geoTerms, lat = bija.latTerms;
    if (!(geo && geo.length) && !(lat && lat.length)) return r;
    const all = G.meanPlaces(daysOfJdAt(RECORD_OFFSET, jd)), L = [all.mercury.sighrocca, all.venus.sighrocca, all.sun, all.mars.mean, all.jupiter.mean, all.saturn.mean], Tb = termTOf(hold, (jd - 2451545) / 36525);
    const dl = geo && geo.length ? termSum(geo, L, Tb) : 0, db = lat && lat.length ? termSum(lat, L, Tb) : 0;
    return { ...r, longitude: mod(r.longitude + dl, 360), latitude: r.latitude + db * 60, geoTermsDeg: dl, latTermsDeg: db };
  }
  function planetCore(en, means, bija, jd, sun, elements, hold) {
    const T = (jd - 2451545) / 36525, p = G.PLANETS[en];
    const m = { ...means, mean: shiftBy(means.mean, bija.mean, T), sighrocca: shiftBy(means.sighrocca, bija.sighrocca, T), mandocca: shiftBy(means.mandocca, bija.mandocca, T) };
    // the measured form may take the śīghra epicycle at its mean size (SS 2.34-2.38 change it between the odd and even quadrants, a corner
    // the sky does not have): with one size the text's 2.39-2.42 is the exact geometry of the two orbits, the distances measured
    const sPair = bija.smoothSighra ? [(p.sighra[0] + p.sighra[1]) / 2, (p.sighra[0] + p.sighra[1]) / 2] : p.sighra;
    const sunRadial = sun ? 1 + (bija.radialSun || 0) * cosD(sun.anomaly) : 1, sighraPair = (radial) => sPair.map((x) => x * (1 + (bija.sighraScale || 0)) * radial);
    if (bija.form === "nilakantha") {
      // Nīlakaṇṭha's placement — Tantrasaṅgraha 2.68b-74 (registry TS-2-68b-74-budha-shukra, read from the 1977 printed edition): Mercury's manda from
      // Mercury's own mean less its own mandocca, the śīghra then applied to the Sun [text]. Here: the manda on the planet's own heliocentric
      // mean (the śīghrocca for Mercury and Venus, the mean for the outer three) as a MEASURED series in its anomaly; the śīghra from the tier's
      // TRUE Sun where the text takes the mean Sun (रविमध्य, 2.70, 2.73-74) — this repository's measured choice, not the text's; the epicycle's
      // size varying with the planet's and the Earth's distances [measured]. The latitude on the manda-true place: Yuktidīpikā 1003 [text: commentary].
      // the centre is the tier's true Sun, carrying the bīja of the Sun's role (the mean for Mercury and Venus, the śīghrocca for the outer three)
      let helioMean = p.inner ? m.sighrocca : m.mean; const sr = bija.series, rd = bija.radial;
      if (bija.lpTerms && bija.lpTerms.length) {                                   // the long-period inequalities, on the own series' elements, before the manda
        if (!elements) throw new Error("ss-tier: the planets' long-period terms need the record's elements");
        const tE = jd - 2451545, LP = elementsOf(elements).map((q) => q[0] + q[1] * tE); helioMean = mod(helioMean + termSum(bija.lpTerms, LP, termTOf(hold, T)), 360);
      }
      if (bija.lpSecular) {                                                        // Chebyshev T0…Tn by the recurrence; x held at ±1 beyond the own series' window
        helioMean = mod(helioMean + chebAt(bija.lpSecular, jd), 360);
      }
      const centre = sun && bija.centre !== "mean" ? shiftBy(sun.lambda, p.inner ? bija.mean : bija.sighrocca, T) : (p.inner ? m.mean : m.sighrocca);   // "mean": the text's रविमध्य (TS 2.70, 2.73-74), the SS mean Sun with its bīja
      const mu = mod(helioMean - m.mandocca, 360), eq = sr[0] * sinD(mu) + sr[1] * sinD(2 * mu) + sr[2] * sinD(3 * mu), nu = mod(mu + eq, 360);
      let helio = mod(helioMean + eq, 360), Lall = null;
      const Lof = () => { if (!Lall) { const all = G.meanPlaces(daysOfJdAt(RECORD_OFFSET, jd)); Lall = [all.mercury.sighrocca, all.venus.sighrocca, all.sun, all.mars.mean, all.jupiter.mean, all.saturn.mean]; } return Lall; };
      if (bija.terms && bija.terms.length) helio = mod(helio + termSum(bija.terms, Lof(), termTOf(hold, T)), 360);   // the measured terms on the heliocentric place: arguments from the means of all six bodies
      // the measured series on the śīghra epicycle's size (the ratio of the two distances, planet's and Earth's, beyond the radial terms)
      const ratio = bija.ratioTerms && bija.ratioTerms.length ? 1 + termSum(bija.ratioTerms, Lof(), termTOf(hold, T)) : 1;
      const rfac = 1 + rd[0] * cosD(nu) + rd[1] * cosD(2 * nu);
      const node = shiftBy(m.node, bija.node, T), argument = mod(helio - node, 360);
      // the planet off the ecliptic (its heliocentric latitude): the longitude is the projection on the ecliptic, so the planet's orbit enters
      // at r·cos β — the epicycle against the deferent grows by 1/cos β for the outer three (their orbit is the deferent) and shrinks by cos β
      // for Mercury and Venus (their orbit is the epicycle) [geometry; bija.inPlane — measured 2026-10-16: no net gain over the ratio series, so the
      // record does not set it]
      const sinBeta = sinD(argument) * p.lat * (1 + (bija.latScale || 0)) / S.R, cosBeta = Math.sqrt(1 - sinBeta * sinBeta);
      const SP = sighraPair(rfac * sunRadial * ratio * (bija.inPlane ? (p.inner ? cosBeta : 1 / cosBeta) : 1));
      const sg = p.inner ? G.sighra(mod(helio - centre, 360), SP) : G.sighra(mod(centre - helio, 360), SP);
      // the Earth is not at the centre of the Earth–Moon pair: it circles their common centre opposite the Moon (the Moon's mass ÷ both,
      // × the Moon's distance). The part across the Sun's line is already in the tier's true Sun (its monthly term on D); the part along
      // it — the offset × cos D — moves the Earth toward or away from the Sun, and every planet is seen displaced by it ÷ its distance
      // (the karṇa) [measured: moonPull, the offset in the śīghra's unit, degrees]; the paramparā places the observer at the pair's centre
      const geo0 = (p.inner ? centre : helio) + sg.degrees;
      const longitude = mod(geo0 + (bija.moonPull && sun && sun.moon !== undefined ? bija.moonPull * cosD(sun.moon - sun.lambda) * sinD(sun.lambda - geo0) * S.R / sg.karna : 0), 360);
      // the latitude: the text's 2.56-2.57 form on the heliocentric argument (helio − node) for every graha, the node with its bīja, the text's
      // greatest latitude scaled, × the planet's distance, ÷ the śīghra karṇa (the geocentric distance), + a second harmonic [measured]
      const latitude = S.jya(argument) * p.lat * (1 + (bija.latScale || 0)) * rfac / sg.karna + (bija.lat2 || 0) * 60 * sinD(2 * argument);
      return { longitude, latitude, mandaTrue: helio, steps: [helio, longitude], equations: { manda: eq, sighra: sg }, sighraKendra: sg.kendra, karna: sg.karna, node, latitudeArgument: argument, measuredMeans: m, form: "nilakantha" };
    }
    const MP = p.manda.map((x) => x * (1 + (bija.mandaScale || 0))), SP = sighraPair(1), h2 = bija.manda2 || 0;
    const s1 = G.sighra(mod(m.sighrocca - m.mean, 360), SP), p1 = mod(m.mean + s1.degrees / 2, 360);
    const m2 = G.manda(mod(m.mandocca - p1, 360), MP), p2 = mod(p1 + m2.degrees / 2, 360);
    const m3 = G.manda(mod(m.mandocca - p2, 360), MP), p3 = mod(m.mean + m3.degrees + h2 * sinD(2 * (m.mandocca - p2)), 360);
    const anom = p.inner ? mod(m.sighrocca - m.mandocca, 360) : mod(p3 - m.mandocca, 360);                   // the planet's own anomaly, for its distance
    const SP4 = sighraPair((1 + (bija.radialOwn || 0) * cosD(anom)) * sunRadial);
    const s4 = G.sighra(mod(m.sighrocca - p3, 360), SP4), longitude = mod(p3 + s4.degrees, 360);
    const nodeCorr = p.inner ? -m3.degrees : s4.degrees, node = mod(m.node + nodeCorr, 360), argument = mod((p.inner ? m.sighrocca : longitude) - node, 360);
    const latitude = S.jya(argument) * p.lat / s4.karna;
    return { longitude, latitude, mandaTrue: p3, steps: [p1, p2, p3, longitude], equations: { sighra1: s1, manda2: m2, manda3: m3, sighra4: s4 }, sighraKendra: s4.kendra, karna: s4.karna, node, latitudeArgument: argument, measuredMeans: m, form: "text" };
  }
  /** The means of a tier shifted by the Sun/Moon/node bīja of the measured forms (the text's arithmetic then runs on them). */
  function shiftedMeans(m, measured, t) {
    if (!measured || (!BIJA_KEYS.some((k) => measured[k]) && !measured.frameRate && !measured.sunSecular && !measured.moonSecular)) return m;
    const T = centuriesOf(t), d = frameShiftOf(measured, t), r = d ? (v) => mod(v + d, 360) : (v) => v;   // no-op without a frame rate: bit-identical to before
    const jd = Number(t) + KALI_JD0 - RECORD_OFFSET, ds = measured.sunSecular ? chebAt(measured.sunSecular, jd) : 0, dm = measured.moonSecular ? chebAt(measured.moonSecular, jd, 2) : 0;   // the own series' slow parts
    return { ...m, sun: r(shiftBy(m.sun + ds, measured.sunMean, T)), sunApogee: r(shiftBy(m.sunApogee, measured.sunApogee, T)), moon: r(shiftBy(m.moon + dm, measured.moonMean, T)), moonApogee: r(shiftBy(m.moonApogee, measured.moonApogee, T)), node: r(shiftBy(m.node, measured.node, T)) };
  }
  // ── ΔT (2026-10-16, what the paramparā missed: the Earth's day lengthens): the measured forms run in uniform (dynamical) time,
  //    t + ΔT, the civil day being the text's. ΔT is the measurement's own: the record carries the yearly values it was fitted with
  //    (measured.deltaT = { fromYear, stepYears, seconds[] }), read here by linear interpolation and held at the table's ends, so the
  //    deep-time calendars stay continuous. The bare tiers keep the civil day. useDynamicalTime(fn) may override it (fn: jdUT → seconds).
  let deltaTFn = null;
  function useDynamicalTime(fn) { if (fn !== null && typeof fn !== "function") throw new TypeError("ss-tier: useDynamicalTime takes (jdUT) → seconds, or null"); deltaTFn = fn; tiers.clear(); byObject = new WeakMap(); }
  function deltaTableOf(q) {
    if (!q || !Array.isArray(q.seconds) || q.seconds.length < 2) throw new TypeError("ss-tier: measured.deltaT is { fromYear, stepYears, seconds[] }");
    if (!(finite(q.stepYears, "deltaT.stepYears") > 0)) throw new RangeError("ss-tier: measured.deltaT.stepYears must be positive");
    return Object.freeze({ fromYear: finite(q.fromYear, "deltaT.fromYear"), stepYears: finite(q.stepYears, "deltaT.stepYears"), seconds: Object.freeze(q.seconds.map((x, i) => finite(x, `deltaT.seconds[${i}]`))) });
  }
  /** ΔT in seconds at jd (UT) from a table { fromYear, stepYears, seconds }: linear between its years, held at its ends. */
  function deltaTFromTable(tab, jd) {
    const y = 2000 + (jd - 2451545) / 365.25, x = (y - tab.fromYear) / tab.stepYears, n = tab.seconds.length - 1;
    if (x <= 0) return tab.seconds[0]; if (x >= n) return tab.seconds[n];
    const i = Math.floor(x), f = x - i; return tab.seconds[i] + (tab.seconds[i + 1] - tab.seconds[i]) * f;
  }
  const deltaTSecondsAt = (measured, jd) => { if (deltaTFn) return deltaTFn(jd); const q = measured.timeScale && measured.timeScale.at(jd); return q ? q.ttMinusUtc : deltaTFromTable(measured.deltaT, jd); };
  /** The measured tier's time: the civil day count t → t + ΔT (dynamical), when the record says so. */
  const dynOf = (measured, t) => (measured && measured.deltaT ? t + deltaTSecondsAt(measured, Number(t) + KALI_JD0 - RECORD_OFFSET) / 86400 : t);
  function placesOf(meanFn, measured = null) {
    return function places(t0) {
      const t = dynOf(measured, t0);
      const m = shiftedMeans(meanFn(t), measured, t);
      const sunEq = S.mandaPhala(m.sun, m.sunApogee, S.PARIDHI.sun);                 // 2.29-2.45, as sphuta.js
      const moonEq = S.mandaPhala(m.moon, m.moonApogee, S.PARIDHI.moon);
      let sun = mod(m.sun + sunEq.degrees, 360), moon = mod(m.moon + moonEq.degrees, 360), forms = null;
      if (measured) {
        const D = m.moon - m.sun, g = m.moon - m.moonApogee; forms = {};
        if (measured.dvitiya !== undefined) forms.dvitiya = measured.dvitiya * sinD(2 * D - g);
        if (measured.variation !== undefined) forms.variation = measured.variation * sinD(2 * D);
        if (measured.annual !== undefined) forms.annual = measured.annual * sinD(m.sun - m.sunApogee);
        if (measured.moonManda !== undefined) forms.moonManda = measured.moonManda * moonEq.degrees;
        if (measured.moonManda2 !== undefined) forms.moonManda2 = measured.moonManda2 * sinD(2 * g);
        if (measured.reduction !== undefined) forms.reduction = measured.reduction * sinD(2 * (m.moon - m.node));
        if (measured.sunManda !== undefined) forms.sunManda = measured.sunManda * sunEq.degrees;
        const gp = m.sun - m.sunApogee;
        if (measured.moonD !== undefined) forms.moonD = measured.moonD * sinD(D);
        if (measured.moon2D2g !== undefined) forms.moon2D2g = measured.moon2D2g * sinD(2 * D - 2 * g);
        if (measured.moon2Dg !== undefined) forms.moon2Dg = measured.moon2Dg * sinD(2 * D + g);
        if (measured.moon2Dgp !== undefined) forms.moon2Dgp = measured.moon2Dgp * sinD(2 * D - gp);
        if (measured.moonGgp !== undefined) forms.moonGgp = measured.moonGgp * sinD(g - gp);
        if (measured.sunManda2 !== undefined) forms.sunManda2 = measured.sunManda2 * sinD(2 * gp);
        moon = mod(moon + (forms.dvitiya || 0) + (forms.variation || 0) + (forms.annual || 0) + (forms.moonManda || 0) + (forms.moonManda2 || 0) + (forms.reduction || 0) + (forms.moonD || 0) + (forms.moon2D2g || 0) + (forms.moon2Dg || 0) + (forms.moon2Dgp || 0) + (forms.moonGgp || 0), 360);
        sun = mod(sun + (forms.sunManda || 0) + (forms.sunManda2 || 0), 360);
      }
      let X = null;                                                                    // the wide basis, built only when a term asks for it
      const xOf = (F) => { if (!X) { const a = G.meanPlaces(t); X = [m.moon - m.sun, m.moon - m.moonApogee, m.sun - m.sunApogee, 0, a.mercury.sighrocca, a.venus.sighrocca, a.sun, a.mars.mean, a.jupiter.mean, a.saturn.mean]; } X[3] = F; return X; };
      const Tb = measured && (measured.sunTerms || measured.moonTermsX || measured.moonLatTerms || measured.nodeTermsX || measured.sunTermsLP || measured.moonTermsLP) ? termTOf(measured.termHold, centuriesOf(t)) : 0;
      let LPx = null;                                                                   // the own series' elements at the dynamical instant
      const lpX = () => { if (!LPx) { if (!measured.elements) throw new Error("ss-tier: the Sun's and the Moon's element terms need the record's elements"); const tE = Number(t) + KALI_JD0 - RECORD_OFFSET - 2451545; LPx = elementsOf(measured.elements).map((q) => q[0] + q[1] * tE); } return LPx; };
      if (measured && measured.sunTerms) { const dS = termSum(measured.sunTerms, xOf(moon - m.node), Tb); sun = mod(sun + dS, 360); forms.sunTerms = dS; }
      if (measured && measured.sunTermsLP) { const dS = termSum(measured.sunTermsLP, lpX(), Tb); sun = mod(sun + dS, 360); forms.sunTermsLP = dS; }
      let moonLatitude = S.jya(moon - m.node) * S.MOON_MAX_LATITUDE_ARCMIN / S.R / 60;   // 2.57, degrees
      let rahuTrue = m.node;
      if (measured) {
        const D = m.moon - m.sun, g = m.moon - m.moonApogee, gp = m.sun - m.sunApogee, SF = sun - m.node;
        const F0 = moon - m.node;
        if (measured.moonTerms) { const dT = termSum(measured.moonTerms, [D, g, gp, F0]); moon = mod(moon + dT, 360); forms.moonTerms = dT; }
        if (measured.moonTermsX) { const dX = termSum(measured.moonTermsX, xOf(F0), Tb); moon = mod(moon + dX, 360); forms.moonTermsX = dX; }
        if (measured.moonTermsLP) { const dL = termSum(measured.moonTermsLP, lpX(), Tb); moon = mod(moon + dL, 360); forms.moonTermsLP = dL; }
        const F = moon - m.node;
        moonLatitude = S.jya(moon - m.node) * S.MOON_MAX_LATITUDE_ARCMIN / S.R / 60 * (1 + (measured.moonLatScale || 0)) + (measured.moonLat2DmF || 0) * sinD(2 * D - F) + (measured.moonLatGpF || 0) * sinD(g + F) + (measured.moonLatGmF || 0) * sinD(g - F)
          + (measured.moonLat2DpF || 0) * sinD(2 * D + F) + (measured.moonLat2DmGmF || 0) * sinD(2 * D - g - F) + (measured.moonLat2DmGpF || 0) * sinD(2 * D - g + F)
          + (measured.moonLatTerms ? (forms.moonLatTerms = termSum(measured.moonLatTerms, xOf(F), Tb)) : 0);
        rahuTrue = mod(m.node + (measured.nodeTrue2SF || 0) * sinD(2 * SF) + (measured.nodeTrueG || 0) * sinD(g) + (measured.nodeTrueGp || 0) * sinD(gp) + (measured.nodeTrue2G || 0) * sinD(2 * g) + (measured.nodeTrue2SFmG || 0) * sinD(2 * SF - g), 360);
        if (measured.nodeTermsX) { const dN = termSum(measured.nodeTermsX, xOf(F), Tb); rahuTrue = mod(rahuTrue + dN, 360); forms.nodeTermsX = dN; }   // the true node's measured series (the dṛk crossings)
      }
      return { sun, moon, rahu: m.node, ketu: mod(m.node + 180, 360), rahuTrue, ketuTrue: mod(rahuTrue + 180, 360), moonLatitude, mean: m, equations: { sun: sunEq, moon: moonEq }, measured: forms };
    };
  }

  // ── one tier: the modules bound to its places ────────────────────────────────────────────────────────
  const tiers = new Map();
  let byObject = new WeakMap();                                                   // an explicit measured object → its tier (identity)
  function tierOf(name, measuredOpt) {
    const s = resolveSamskara(name);
    const corr = correction(s);                                              // first: a missing module is named before the measurement record is asked for
    const isDefault = measuredOpt === undefined && s !== null && recordOffers(s);   // measured:false = the bare paramparā tier
    const given = isDefault ? null : measuredOf(measuredOpt);
    if (given && s === null) throw new RangeError("ss-tier: the measured forms are an option of the paramparā tiers ('parameshvara', 'kerala'), not of the plain text");
    if (given && typeof measuredOpt === "object" && byObject.has(measuredOpt) && byObject.get(measuredOpt).samskara === s) return byObject.get(measuredOpt);   // the same measured object again: no re-stringify
    const key = isDefault ? s : given ? `${s}+measured:${JSON.stringify(given)}` : s === null ? "ss" : `${s}+plain`;
    if (tiers.has(key)) { const T0 = tiers.get(key); if (given && typeof measuredOpt === "object") byObject.set(measuredOpt, T0); return T0; }
    const meas = isDefault ? defaultMeasured(s) : given;
    const places = corr ? placesOf(corr.mean, meas) : S.sphutaAtDays;
    const modelAt = (Mo, t) => { const T = centuriesOf(t), m = corr.mean(t); return polyAt(Mo, T) + termSum(Mo.terms, [m.node, m.sun, m.moon], termTOf(Mo.hold, T)); };
    const nut = (t) => { const m = corr.mean(t); return termSum(meas.ayanamshaTerms, [m.node, m.sun, m.moon], termTOf(meas.termHold, centuriesOf(t))); };   // the measured nutation (sāyana frame only)
    const ayanamsha = !corr ? textAyanamsha : meas && meas.ayanamshaModel ? (t) => modelAt(meas.ayanamshaModel, t)   // the measured ayanāṃśa: the own series' precession and nutation
      : meas && meas.ayanamshaTerms ? (t) => corr.ayanamshaAt(t) - frameShiftOf(meas, t) + nut(t)   // the measured frame off, the measured nutation on
      : meas && meas.frameRate ? (t) => corr.ayanamshaAt(t) - frameShiftOf(meas, t) : corr.ayanamshaAt;
    const epsilon = corr && meas && meas.obliquity ? (t) => modelAt(meas.obliquity, t) : undefined;   // the measured true obliquity (sunrise, lagna, madhya-lagna)
    // the measured rotation: the meridian is the text's (the tier's own mean Sun + its ayanāṃśa + the hour − 180°, SS 3.42 with 2.61-2.63)
    // corrected by the measured difference to the own series' apparent sidereal time (IAU 2006 GAST + the Laṅkā meridian) — the equation of
    // the equinoxes, the mean Sun's right ascension, ΔT's share — held at its window's edge beyond, so in deep time the meridian stays on the
    // tier's own Sun; UT1 − UTC added exactly from the time scale (the Earth's measured rotation, 1973 on)
    const sunRate = corr ? mod(corr.mean(1).sun - corr.mean(0).sun + 180, 360) - 180 : 0;   // the mean Sun's motion, degrees a day: its place at the civil instant (UT)
    const ramc = corr && meas && meas.rotation ? (t, site) => { const jd = Number(t) + KALI_JD0 - RECORD_OFFSET, q = meas.timeScale && meas.timeScale.at(jd), p = places(t);
      const td = dynOf(meas, t), slow = meas.sunSecular ? chebAt(meas.sunSecular, td + KALI_JD0 - RECORD_OFFSET) : 0;   // the mean Sun at UT, without the own series' slow part
      return mod(p.mean.sun - slow - sunRate * (td - Number(t)) + ayanamsha(t) + 360 * mod(Number(t) + site.deshantara / 360, 1) - 180 + modelAt(meas.rotation, t) + (q ? q.ut1MinusUtc * SIDEREAL_DEG_PER_DAY / 86400 : 0), 360); } : undefined;
    const cal = corr ? P.withPlaces(places, meas ? `${corr.calendarName}${isDefault ? " + the joint measurement" : " + measured forms"}` : corr.calendarName, ayanamsha, epsilon, ramc) : P;
    const offset = s === null && !meas ? LANKA_OFFSET : RECORD_OFFSET;   // the plain text counts the D13 day; every paramparā/measured tier is a record on its own day (rule A)
    const T = { samskara: s, correction: corr, measured: meas, measuredDefault: isDefault, places, ayanamsha, epsilon, calendar: cal, months: [], years: [], offset,
      daysOfJd: (jd) => daysOfJdAt(offset, jd), jdOfDays: (t) => jdOfDaysAt(offset, t), jdOrNull: (t) => (t === null || t === undefined ? null : jdOfDaysAt(offset, t)),
      dasha: corr ? DA.withPanchanga(cal) : DA, muhurta: corr ? MU.withPanchanga(cal) : MU, utsava: corr ? UT.withPanchanga(cal) : UT,
      model: null, last: { t: NaN, g: null } };
    tiers.set(key, T); if (given && typeof measuredOpt === "object") byObject.set(measuredOpt, T);
    if (tiers.size > 64) { const first = tiers.keys().next().value; if (first !== key && !SAMSKARAS.includes(first)) tiers.delete(first); }   // explicit measured objects: bounded
    return T;
  }
  const optsOf = (opts) => (opts && typeof opts === "object" ? opts : {});
  const T_ = (opts) => tierOf(optsOf(opts).samskara, optsOf(opts).measured);

  // ── grahas ─────────────────────────────────────────────────────────────────────────────────────────────
  const PLANET_KEYS = Object.freeze({ mars: "mangala", mercury: "budha", jupiter: "guru", venus: "shukra", saturn: "shani" });
  /** Every graha at jd: sidereal degrees from the text's Meṣa 0, the latitudes (degrees, north +), the mean places, the
   *  Sun's and Moon's equations, and SSGraha.truePlaces in full. The last call is memoised per tier. */
  function grahas(jd, opts) {
    const T = T_(opts), t = T.daysOfJd(jd);
    if (T.last.t === t) return T.last.g;
    const p = T.places(t), { planets, means } = planetsAt(jd, t, p, T.measured);
    const out = { t, jd, samskara: T.samskara, surya: p.sun, candra: p.moon };
    const latitudeDeg = { candra: p.moonLatitude };
    const mean = { surya: p.mean.sun, candra: p.mean.moon, candraApogee: p.mean.moonApogee, suryaApogee: p.mean.sunApogee, rahu: p.mean.node };
    for (const [en, key] of Object.entries(PLANET_KEYS)) {
      out[key] = planets[en].longitude;
      latitudeDeg[key] = planets[en].latitude / 60;
      mean[key] = { mean: means[en].mean, sighrocca: means[en].sighrocca, mandocca: means[en].mandocca, node: means[en].node };
    }
    out.rahu = p.rahu; out.ketu = p.ketu; out.rahuTrue = p.rahuTrue === undefined ? p.rahu : p.rahuTrue; out.ketuTrue = p.ketuTrue === undefined ? p.ketu : p.ketuTrue;
    if (T.measured && T.measured.trueNodeByCrossing) { const n = crossingNode(T, t); if (n !== null) { out.rahuTrue = n; out.ketuTrue = mod(n + 180, 360); } }   // the own series' definition, on the tier's own Moon   // the true node: the mean node with the measured forms (the plain tiers: the mean)
    out.latitudeDeg = latitudeDeg; out.mean = mean; out.sun = p.equations.sun; out.moon = p.equations.moon; out.planets = planets; out.measuredForms = p.measured || null;
    T.last = { t, g: Object.freeze(out) };
    return T.last.g;
  }
  /** The five star-planets of a tier at jd (t its day count, p its places at t): with the measured bīja on means rotated by the
   *  measured frame and the tier's true Sun (the convention the measurement fits through: scripts/text-tier-measure.cjs calls this),
   *  else the text's four steps, rotated by the frame when there is one. */
  function planetsAt(jd0, t0, p, measured) {
    const dt = measured && measured.deltaT ? deltaTSecondsAt(measured, jd0) / 86400 : 0, jd = jd0 + dt, t = t0 + dt;   // dynamical time (the record's ΔT)
    const fd = frameShiftOf(measured, t), means = fd ? rotateMeans(G.meanPlaces(t), fd) : G.meanPlaces(t);
    const planets = measured && measured.planets ? Object.fromEntries(Object.entries(PLANET_EN).map(([g, en]) => [en, Object.assign({ name: en, days: t, bija: g }, measured.planets[g] ? planetWithBija(en, means[en], measured.planets[g], jd, { lambda: p.sun, anomaly: p.mean.sun - p.mean.sunApogee, moon: p.moon }, measured.elements, measured.termHold) : G.fourSteps(en, means[en]))])) : G.truePlaces(t);
    if (fd && !(measured && measured.planets)) for (const en of Object.keys(planets)) planets[en] = { ...planets[en], longitude: mod(planets[en].longitude + fd, 360) };   // the text's planets in the rotated frame
    return { planets, means };
  }
  /** The true node as the own series defines it (siddhanta-tier trueNode), on the tier's OWN Moon: the latitude's zero crossings on
   *  either side of t, bisected to 1e-7 d, the node (the Moon's longitude there, +180° at a descending one) linear between them.
   *  The crossings found are kept per tier (a sorted list), so nearby calls reuse them. */
  function crossingNode(T, t) {
    const lat = (x) => T.places(x).moonLatitude, lon = (x) => T.places(x).moon;
    const C = T.crossings || (T.crossings = []);
    for (let i = 0; i + 1 < C.length; i++) if (C[i].t <= t && t <= C[i + 1].t && C[i + 1].t - C[i].t < 20) return nodeBetween(C[i], C[i + 1], t);
    const cross = (dir) => {
      let a = t, fa = lat(a);
      for (let d = 1; d <= 20; d++) { const b = t + dir * d, fb = lat(b);
        if (Math.sign(fa) !== Math.sign(fb) || fb === 0) { let lo = Math.min(a, b), hi = Math.max(a, b), flo = lat(lo);
          for (let k = 0; k < 40 && hi - lo > 1e-7; k++) { const mid = (lo + hi) / 2, fm = lat(mid); if (Math.sign(fm) === Math.sign(flo)) { lo = mid; flo = fm; } else hi = mid; }
          const x = (lo + hi) / 2, ascending = lat(x + 1e-4) > lat(x - 1e-4), L = lon(x); return { t: x, node: mod(ascending ? L : L + 180, 360) }; }
        a = b; fa = fb; }
      return null;
    };
    const b = cross(-1), a = cross(+1); if (!b || !a) return null;
    for (const q of [b, a]) if (!C.some((c) => Math.abs(c.t - q.t) < 1e-6)) C.push(q);
    if (C.length > 64) { C.sort((x, y) => Math.abs(x.t - t) - Math.abs(y.t - t)); C.length = 64; }   // keep the crossings nearest this query
    C.sort((x, y) => x.t - y.t);
    return nodeBetween(b, a, t);
  }
  const nodeBetween = (b, a, t) => { const dn = wrap(a.node - b.node), f = a.t === b.t ? 0 : (t - b.t) / (a.t - b.t); return mod(b.node + dn * f, 360); };
  /** Sun and Moon only (for the limbs). */
  function sunMoon(jd, opts) {
    const T = T_(opts), t = T.daysOfJd(jd), p = T.places(t);
    return { t, sun: p.sun, moon: p.moon, elongation: mod(p.moon - p.sun, 360), rahu: p.rahu, moonLatitude: p.moonLatitude, meanSun: p.mean.sun };
  }

  // ── ayanāṃśa ───────────────────────────────────────────────────────────────────────────────────────────
  /** The tier's ayanāṃśa at jd, degrees: SS 3.9-3.10 for the plain text; for the measured tiers (the paramparā defaults) the sky's
   *  measured precession, not D23; bare ({ measured: false }): the libration with Parameśvara's phase, the Kerala line (correction()). */
  const ayanamshaDeg = (jd, opts) => (T_(opts).ayanamsha(T_(opts).daysOfJd(jd)));
  /** Its rate, arcseconds a (sidereal) year: the measured precession's own for the measured tiers; ±54″ by the libration's direction over a
   *  day for the text [theorem: 600 turns a yuga × 360° ÷ 4,320,000 years × 0.3]; the bare paramparā tiers' fitted rates (correction()). */
  function ayanamshaRateArcsecPerYear(jd, opts) {
    const T = T_(opts), t = T.daysOfJd(jd);
    if (T.measured && T.measured.ayanamshaModel) {
      const M = T.measured.ayanamshaModel, Tc = Math.max(-M.hold, Math.min(M.hold, centuriesOf(t))), p = M.poly;
      let dv = 0; for (let i = p.length - 1; i >= 1; i--) dv = dv * Tc + i * p[i];
      return dv * 36;
    }
    const fr = T.measured && T.measured.frameRate, held = Math.abs(centuriesOf(t)) >= BIJA_SPAN_CENTURIES;
    const frameArcsec = fr && !held ? fr.ratePerCentury * 3600 / 100 : 0;              // the measured frame rate, ″ a Julian year
    return T.correction ? T.correction.ayanamshaRateArcsecPerYear(t) - frameArcsec : librationRate(textAyanamsha)(t);
  }
  /** The rule the tier's ayanāṃśa follows, in words (for the pages' labels). */
  const ayanamshaRule = (opts) => { const T = T_(opts); const AM = T.correction && T.measured && T.measured.ayanamshaModel;
    if (AM) return `measured from the own series — the sky's measured precession, not D23 (its Citrā-pakṣa precession and nutation): ${AM.poly[0].toFixed(4)}° at J2000 + ${(AM.poly[1] * 36).toFixed(3)}″ a year${AM.poly[2] ? `, ${(AM.poly[2] * 3600).toFixed(3)}″ per century²` : ""} within ±${AM.hold} centuries, continued along its rate beyond (unbounded: not D23's ±27° libration from Kali 0), + ${AM.terms.length} nutation terms; the bare tier keeps ${T.correction.ayanamshaRule}`;
    const FR = T.correction && T.measured && T.measured.frameRate; if (FR) return `${T.correction.ayanamshaRule}; less the measured nirayaṇa frame (${FR.epochDeg.toFixed(4)}° at J2000 + ${(FR.ratePerCentury * 36).toFixed(3)}″ a year; a rotation: sāyana places unchanged; held beyond ±5 centuries)`; return T.correction ? T.correction.ayanamshaRule : "SS 3.9-3.10, the text's libration: 600 turns a yuga, three-tenths of the bhuja; ±54″ a year"; };

  // ── the limbs, the day, the lagna ──────────────────────────────────────────────────────────────────────
  /** Panchanga.limbsAt at jd (tithi 1-30, nakṣatra 1-27, pada, yoga 1-27, karaṇa 1-60) with the text's names (IAST). */
  function limbsAt(jd, opts) {
    const T = T_(opts), L = T.calendar.limbsAt(T.daysOfJd(jd));
    const tn = T.calendar.tithiName(L.tithi);
    return { ...L, tithiName: tn, nakshatraName: P.NAKSHATRA[L.nakshatra - 1], yogaName: P.YOGA[L.yoga - 1], karanaName: P.karanaName(L.karana),
      karanaOrder: "SS 2.67 (Śakuni, Nāga, Catuṣpada, Kiṃstughna)" };
  }
  /** The civil day holding jd at the site (SS 14.18: sunrise to sunrise), in JDs: { N, sunriseJd, sunsetJd, nextSunriseJd,
   *  vara: { index, name }, polar, rule } — on the tier's calendar: its Sun and its ayanāṃśa make its sunrise. */
  function dayOf(jd, site, opts) {
    const T = T_(opts), st = siteOn(T, site), d = T.calendar.civilDayOf(T.daysOfJd(jd), st, optsOf(opts).panchanga);
    return { N: d.N, sunriseJd: T.jdOrNull(d.sunrise), sunsetJd: T.jdOrNull(d.sunset), nextSunriseJd: T.jdOrNull(d.nextSunrise), vara: d.vara, polar: d.polar, rule: d.rule,
      sunrise: d.sunrise, sunset: d.sunset, nextSunrise: d.nextSunrise };
  }
  /** Sunrise, sunset and the next sunrise of civil day N at the site (JDs; null where the Sun does not cross). */
  function dayEvents(N, site, opts) {
    const T = T_(opts), st = siteOn(T, site), o = optsOf(opts).panchanga, cal = T.calendar;
    const rise = cal.sunrise(N, st, o), set = cal.sunset(N, st, o), next = cal.sunrise(N + 1, st, o);
    return { N, sunriseJd: T.jdOrNull(rise), sunsetJd: T.jdOrNull(set), nextSunriseJd: T.jdOrNull(next), vara: K.varaOfKaliDay(N), polar: rise === null || set === null || next === null };
  }
  /** Panchanga.lagnaAt at jd (sidereal, the text's frame: SS ε and SS 3.9-3.10). */
  const lagna = (jd, site, opts) => { const T = T_(opts); return T.calendar.lagnaAt(T.daysOfJd(jd), siteOn(T, site), optsOf(opts).panchanga); };
  /** Panchanga.meridianAt at jd: { ramcDeg (sāyana), madhyaLagna: { longitude (sidereal), rashi, index }, method }. */
  const meridian = (jd, site, opts) => { const T = T_(opts); return T.calendar.meridianAt(T.daysOfJd(jd), siteOn(T, site), optsOf(opts).panchanga); };

  // ── months, years, saṃvatsara ──────────────────────────────────────────────────────────────────────────
  const hit = (list, t) => list.find((x) => x.start <= t && t < x.end) || null;
  const keep = (list, x, n) => { list.unshift(x); if (list.length > n) list.length = n; return x; };
  /** The amānta month holding jd (Panchanga.lunarMonth on the tier's places) + startJd, endJd, fullMoonJd. Cached by
   *  interval: two instants of one civil day either side of a new moon get their own months. */
  function lunarMonth(jd, opts) {
    const T = T_(opts), t = T.daysOfJd(jd);
    const c = hit(T.months, t);
    if (c) return c;
    const m = T.calendar.lunarMonth(t);
    return keep(T.months, Object.freeze({ ...m, startJd: T.jdOfDays(m.start), endJd: T.jdOfDays(m.end), fullMoonJd: T.jdOfDays(m.fullMoon), samskara: T.samskara }), 24);
  }
  /** The lunisolar year holding jd (SSAhargana.lunarYear on the tier's calendar) + startJd, endJd, meshaJd. */
  function lunarYear(jd, opts) {
    const T = T_(opts), t = T.daysOfJd(jd);
    const c = hit(T.years, t);
    if (c) return c;
    const y = A.lunarYear(t, T.calendar);
    return keep(T.years, Object.freeze({ ...y, startJd: T.jdOfDays(y.start), endJd: T.jdOfDays(y.end), meshaJd: T.jdOfDays(y.mesha), samskara: T.samskara,
      months: y.months.map((m) => ({ ...m, startJd: T.jdOfDays(m.start), endJd: T.jdOfDays(m.end) })) }), 6);
  }
  /** SS 1.55 (SSGraha.samvatsara) at jd: mean Jupiter, which no saṃskāra moves. opts.zero picks the reading (0 = A). */
  const samvatsara = (jd, opts) => G.samvatsara(T_(opts).daysOfJd(jd), optsOf(opts).zero === undefined ? {} : { zero: optsOf(opts).zero });

  // ── daśā ───────────────────────────────────────────────────────────────────────────────────────────────
  const periodJd = (T, p) => ({ level: p.level, lord: p.lord, name: p.name, startJd: T.jdOfDays(daysOfSpandas(p.start)), endJd: T.jdOfDays(daysOfSpandas(p.end)) });
  /** Vimśottarī from a birth instant: the birth nakṣatra by the tier's Moon, the elapsed part by time (BPHS 46.16, dasha.js),
   *  the text's solar year (dasha.js YEAR "saura-surya"), and the chain running at atJd down to `depth` levels. */
  function vimshottari(birthJd, atJd = birthJd, depth = 2, opts) {
    const T = T_(opts), tb = T.daysOfJd(birthJd), ta = T.daysOfJd(atJd);
    const o = optsOf(opts), yearDays = 1577917828 / 4320000;
    const cycles = Math.max(1, Math.ceil((ta - tb) / (120 * yearDays)) + 1);
    const v = T.dasha.vimshottari(tb, { balance: "time", cycles, year: o.year });
    const chain = T.dasha.chainAt(v, spandasOf(ta), Math.max(1, Math.min(5, depth)));
    return { birth: { nakshatra: v.birth.nakshatra, nakshatraName: v.birth.nakshatraName, elapsed: v.birth.elapsed, method: v.birth.method,
      nakshatraStartJd: T.jdOrNull(v.birth.nakshatraStart), nakshatraEndJd: T.jdOrNull(v.birth.nakshatraEnd) },
      lordAtBirth: v.lordAtBirth, lordAtBirthName: DA.LORDS[v.lordAtBirth], balanceYears: v.balanceYears,
      periods: v.periods.map((p) => periodJd(T, p)), chain: chain.map((p) => periodJd(T, p)), year: v.year, samskara: T.samskara };
  }

  // ── muhūrtas, the Moon's rising, the shadow ────────────────────────────────────────────────────────────
  /** Fifteen muhūrtas of the day and fifteen of the night of civil day N (muhurta.js), in JDs; Abhijit is the 8th of the
   *  day [standard usage, unverified: muhurta.js says so]. null in a polar day. */
  function muhurtas(N, site, opts) {
    const T = T_(opts), r = T.muhurta.muhurtas(N, siteOn(T, site), optsOf(opts).panchanga);
    if (!r) return null;
    const j = (x) => ({ index: x.index, part: x.part, startJd: T.jdOfDays(x.start), endJd: T.jdOfDays(x.end) });
    return { list: r.list.map(j), abhijit: { ...j(r.abhijit), source: r.abhijit.source }, brahma: { ...j(r.brahma), source: r.brahma.source }, division: r.division };
  }
  /** Moonrise and moonset in civil day N (utsava.js: the Moon's centre on the horizon, no parallax, no refraction). */
  function moonEvents(N, site, opts) {
    const T = T_(opts), U_ = T.utsava, st = siteOn(T, site), o = optsOf(opts).panchanga || {};
    return { riseJd: T.jdOrNull(U_.moonrise(N, st, o)), setJd: T.jdOrNull(U_.moonset(N, st, o)), rule: "the Moon's centre on the horizon; no parallax (SS ch.5 not applied), no refraction (utsava.js)" };
  }
  /** The gnomon's shadow at jd (ss-chaya.js): the noon shadow of the sāyana Sun (SS 3.20b-3.22a) and the shadow at the
   *  Sun's hour angle at jd (3.34b-3.36); the sāyana Sun is the text's Sun + SS 3.9-3.10. { error } where the text's chain
   *  does not reach (a southern place, SS 3.14; the Sun below the horizon at noon). */
  function shadow(jd, site, opts) {
    const T = T_(opts), st = siteOn(T, site), t = T.daysOfJd(jd);
    if (st.latitude < 0) return { error: "SS 3.14 states the chain for northern places; not computed for a southern latitude" };
    const p = T.places(t), A_ = T.ayanamsha(t), sayanaSun = mod(p.sun + A_, 360);
    const palabha = typeof st.palabha === "number" ? st.palabha : C.palabhaOfLatitude(st.latitude).palabha;
    const H = T.calendar.sunHourAngle(t, st).H;                                         // degrees, west +; 1′ = one asu
    try {
      return { sayanaSun, ayanamsha: A_, palabha, hourAngleDeg: H, noon: C.noonShadow(sayanaSun, palabha), atInstant: C.shadowAt(sayanaSun, palabha, H * 60),
        method: "SS 3.20b-3.22a (noon), 3.34b-3.36 (at the hour angle); the tier's Sun and ayanāṃśa, the text's ε", samskara: T.samskara };
    } catch (e) { return { error: String(e && e.message || e) }; }
  }

  // ── eclipses ───────────────────────────────────────────────────────────────────────────────────────────
  const CONTACTS = ["sparsha", "madhya", "moksha", "nimilana", "unmilana"];
  /** The eclipsed body against the text's horizon at day count t, read as ss-grahana.js reads an eclipse's contacts:
   *  the Laṅkā risings (SS 3.42-3.43) for the hour angle, the Moon's latitude joined to its declination (2.58), the
   *  half-day by 2.60-2.63. lamSid: the body's sidereal longitude; betaArcmin: the Moon's latitude (lunar only). */
  function horizonAt(kind, t, lamSid, betaArcmin, st, T) {
    const A = T.ayanamsha(t), lam = mod(lamSid + A, 360);
    const ha = mod(GH.meridianAsus(t, st, A) - U.ascension(lam, U.risings(0)) + 10800, 21600) - 10800;
    const kj = kind === "lunar" ? S.jya(U.kranti(lam) + betaArcmin / 60) : U.krantiJya(lam);
    const palabha = typeof st.palabha === "number" ? st.palabha : U.palabhaOf(st.latitude);
    const halfDay = U.QUARTER + U.caraOfKrantiJya(kj, palabha);
    return { hourAngleAsus: ha, halfDayAsus: halfDay, above: Math.abs(ha) < halfDay };
  }
  /** The eclipsed body above the text's horizon at the middle, on the tier's own places. */
  function aboveAtMiddle(T, kind, middle, st) {
    const p = T.places(middle);
    return horizonAt(kind, middle, kind === "lunar" ? p.moon : p.sun, p.moonLatitude * 60, st, T).above;
  }
  function plainEclipse(E, T, st) {
    const contactsJd = {};
    for (const c of CONTACTS) contactsJd[c] = E.contacts && E.contacts[c] !== null && E.contacts[c] !== undefined ? T.jdOfDays(E.contacts[c]) : null;
    return { kind: E.kind, middleJd: T.jdOfDays(E.middle), possible: E.possible, total: !!E.total, magnitude: E.magnitude, channa: E.channa, contactsJd, middle: E.middle,
      latitude: E.latitude, grahyaDisc: E.grahyaDisc, grahakaDisc: E.grahakaDisc, seenAtSite: E.seenAtSite, aboveAtMiddle: aboveAtMiddle(T, E.kind, E.middle, st),
      grazing: !!E.grazing, method: E.kind === "lunar" ? "SS 4 (ss-grahana.js)" : "SS 4 with 5 (ss-grahana.js)",
      seenRule: "SS 6.13 (a twelfth of the Moon / three minutes of the Sun) with the eclipsed body above the text's horizon at some instant of the perceptible part (ss-grahana.js)" };
  }
  /** Lunar and solar eclipses within ±spanDays of jd at the site. Plain text: ss-grahana.js eclipsesBetween. Saṃskāra:
   *  the same parvas on the saṃskāra model of samskara.js (the code the fit itself uses), built from what the record
   *  corrects (its 'corrects', exactly as placesWith moves the places): the lunar eclipse by Samskara.lunarEclipse, the
   *  solar by Samskara.solarEclipseOnModel (the bare tiers: the text's ch.5 parallax held at the text's value; the measured defaults: the
   *  topocentric least distance on the measured places, meridian and obliquity — the row's `latitude` is then the signed least separation, ′).
   *  Every row: { kind, middleJd, middle, possible, total, magnitude (the covered part ÷ the eclipsed disc, ≥ 0), channa
   *  (arcminutes), contactsJd { sparsha, madhya, moksha, nimilana, unmilana } (JD UT, null where none), latitude,
   *  seenAtSite (SS 6.13 and the text's horizon, see seenRule), aboveAtMiddle (the eclipsed body above the text's horizon
   *  at the middle), method }. */
  function eclipsesNear(jd, site, spanDays = 16, opts) {
    const T = T_(opts), st = siteOn(T, site), t = T.daysOfJd(jd);
    if (!T.correction) return GH.eclipsesBetween(t - spanDays, t + spanDays, st).map((E) => plainEclipse(E, T, st));
    const SK = samskaraModule ? samskaraModule() : null;
    if (!SK) throw new Error("ss-tier: the saṃskāra tier's eclipses need samskara.js (and its modules) loaded");
    const M = modelOf(T, SK), out = [];
    // seen at the site as ss-grahana.js says it for the plain text (6.13's threshold, the body above the text's horizon),
    // over the contacts' span: the perceptible span of 6.13 is not re-derived on the saṃskāra model
    const seenOver = (kind, a, b, beyond) => {
      if (!(beyond && a !== null && b !== null)) return false;
      for (let i = 0; i <= 48; i++) { const x = a + (b - a) * i / 48, p = T.places(x); if (horizonAt(kind, x, kind === "lunar" ? p.moon : p.sun, p.moonLatitude * 60, st, T).above) return true; }
      return false;
    };
    const seenRule = "SS 6.13's threshold reached at the middle, with the eclipsed body above the text's horizon at some instant between sparśa and mokṣa (on the saṃskāra model)";
    for (const [target, kind] of [[180, "lunar"], [0, "solar"]]) {
      for (let x = T.calendar.syzygyNear(t - spanDays, target, +1); x !== null && x < t + spanDays; x = T.calendar.syzygyNear(x + 1, target, +1)) {
        if (kind === "lunar") {
          const E = SK.lunarEclipse(M, x);
          const channa = E.halfSum - (Number.isFinite(E.leastDistance) ? E.leastDistance : Math.abs(E.latitude)), threshold = E.discs.moon / GH.TEXT.moonSeenPart;   // 4.11, 6.13
          out.push({ kind, middleJd: T.jdOfDays(E.middle), middle: E.middle, possible: E.possible, total: E.magnitude >= 1, magnitude: E.magnitude, channa, latitude: E.latitude,
            contactsJd: { sparsha: T.jdOrNull(E.sparsha), madhya: T.jdOfDays(E.middle), moksha: T.jdOrNull(E.moksha), nimilana: null, unmilana: null },
            seenAtSite: E.possible ? seenOver(kind, E.sparsha, E.moksha, channa > threshold) : false, aboveAtMiddle: aboveAtMiddle(T, kind, E.middle, st), seenRule,
            method: M.leastDistance ? "SS 4 on the tier's measured places (samskara.js lunarEclipse): the middle at the Moon's least distance from the shadow's centre, the contacts where it meets the text's discs" : "SS 4 on the saṃskāra model (samskara.js lunarEclipse)" });
        } else {
          let E;
          try { E = SK.solarEclipseOnModel(M, x, st); } catch (e) { continue; }          // the text gives no solar parva here
          const at = (c) => { try { const v = E.at(c); return Number.isFinite(v) ? v : null; } catch (e) { return null; } };
          const sp = at("sparsha"), mo = at("moksha"), sparsha = T.jdOrNull(sp), moksha = T.jdOrNull(mo);
          const possible = E.channa > 0 && sparsha !== null && moksha !== null;          // the model's eclipse, with the text's contacts to carry
          out.push({ kind, middleJd: T.jdOfDays(E.middle), middle: E.middle, possible, total: E.channa >= E.grahya, magnitude: E.channa / E.grahya, channa: E.channa, latitude: E.latitude,
            contactsJd: { sparsha, madhya: T.jdOfDays(E.middle), moksha, nimilana: T.jdOrNull(at("nimilana")), unmilana: T.jdOrNull(at("unmilana")) },
            seenAtSite: possible ? seenOver(kind, sp, mo, E.channa > GH.TEXT.sunUnseenArcmin) : false, aboveAtMiddle: aboveAtMiddle(T, kind, E.middle, st), seenRule,
            method: M.leastDistance ? "the tier's measured Sun and Moon seen from the site (samskara.js solarEclipseOnModel): topocentric places on the Earth's ellipsoid (f = 1/298.256) at the measured meridian and obliquity, the middle at the greatest covered part, the discs from the same distances" : "SS 4 with 5 on the saṃskāra model (samskara.js solarEclipseOnModel; the ch.5 parallax held at the text's value)" });
        }
      }
    }
    return out.filter((E) => E.possible).sort((a, b) => a.middle - b.middle);
  }
  /** The samskara.js model that carries a corrected tier's places into the eclipse search (built once per tier): the
   *  correction's modelDeltas about its epoch, with its own ayanāṃśa rule where it has one (the Kerala tier). */
  function modelOf(T, SK) {
    if (!T.model) {
      const c = T.correction;
      T.model = SK.model(c.modelDeltas, c.modelAyanamsha ? { epoch: c.modelEpoch, ayanamsha: c.modelAyanamsha } : { epoch: c.modelEpoch });
      if (T.measured) {                                             // the eclipse search runs on the tier's measured places, not the bare canon
        const base = T.model, wrapArcmin = (x) => ((x + 10800) % 21600 + 21600) % 21600 - 10800;
        const places = (t) => { const q = T.places(t); return { sun: q.sun, moon: q.moon, node: q.rahu, latitude: q.moonLatitude * 60, mean: q.mean }; };
        const motion = (t, body) => { const a = places(t - 0.5), b = places(t + 0.5); return wrapArcmin((b[body] - a[body]) * 60); };
        // the tier's own ayanāṃśa (with the measured frame rate, when the record carries one): the model's sāyana Sun stays the tier's
        // the measured tiers' eclipses as the sky gives them (samskara.js): the lunar middle at the least distance from the shadow, the solar
        // eclipse at the site from the topocentric places on the tier's measured meridian and obliquity (the plain and bare tiers keep SS 4-5)
        T.model = { ...base, leastDistance: true, ayanamsha: T.ayanamsha, epsilon: T.epsilon, places, motion, mean: (t) => T.places(t).mean, sayanaSun: (t) => mod(places(t).sun + T.ayanamsha(t), 360), calendar: T.calendar };
      }
    }
    return T.model;
  }
  /** samskara.js model deltas of a tier's correction (its modelDeltas): for 'parameshvara' each body the record corrects
   *  moved at its epoch by the record's arcminutes ('<body>.epoch') and the libration's phase ('ayanamsha.phase'); for
   *  'kerala' the difference of the canons at the epoch and per yuga. */
  const samskaraDeltas = (corr) => ({ ...corr.modelDeltas });

  /** The labels a page shows for a text tier. */
  function label(opts) {
    const T = T_(opts);
    return T.correction ? { id: T.correction.tierId, label: T.measured ? (T.measuredDefault ? `${T.correction.label} + the joint measurement` : `${T.correction.label} + measured forms (${Object.keys(T.measured).join(", ")})`) : T.correction.label, labelSa: T.correction.labelSa, caption: T.measured ? `${T.correction.caption}; with the measured forms of corpus/research/parampara-apply.json${T.measuredDefault ? ` (the joint candidate ${DEFAULT_CANDIDATES[T.samskara]}, the tier's default: every mean, form, term, the ayanāṃśa, obliquity, rotation and clock measured against the own series, so its places are the other paramparā default's to 10⁻⁶″ — the paramparā's own numbers stand in the bare tier, { measured: false })` : ""} (fitted against the own series, never typed)${T.measured.ayanamshaModel ? "; the ayanāṃśa it serves is the sky's measured precession (the own series' Citrā-pakṣa precession and nutation), not D23: beyond its window it keeps the measured rate, unbounded; the libration named above is the bare tier's" : ""}` : T.correction.caption, measured: T.measured || null, measuredDefault: !!T.measuredDefault }
      : { id: "ss", label: "Sūrya-Siddhānta", labelSa: "सूर्य-सिद्धान्त", caption: "the text exactly as it stands" };
  }

  const API = {
    MERIDIAN_DEG, KALI_JD0, LANKA_OFFSET, SPAN_YEARS, EPSILON_DEG, SAMSKARAS, DEFAULT_SAMSKARA, SUNRISE_DAY, MEASURED_KEYS, AMPLITUDE_KEYS, BIJA_KEYS, TERM_KEYS, MOON_BASIS, PLANET_BASIS, DEFAULT_CANDIDATE, DEFAULT_CANDIDATES, X_TERM_KEYS, LP_TERM_KEYS, X_BASIS, A_BASIS, LP_BASIS, BIJA_SPAN_CENTURIES, useDynamicalTime, deltaTFromTable, timeScaleOf, trueNodeAt: (t, opts) => crossingNode(T_(opts), t), crossingNodeOf: (places, t, store = { crossings: [] }) => crossingNode({ places, crossings: store.crossings }, t), measuredOf, measuredFromRecord, planetWithBija, planetsAt, frameShiftOf, placesOf, centuriesOf, useMeasured, measuredRecord,
    daysOfJd, jdOfDays, spandasOfJd, daysOfSpandas, jdOfSpandas, SAVANA_DAY, meanAtDays, siteOf, siteFor: (site, opts) => siteOn(T_(opts), site), useParampara, correction, label,
    calendar: (opts) => T_(opts).calendar, places: (t, opts) => T_(opts).places(t), ayanamshaAt: (t, opts) => T_(opts).ayanamsha(t), dasha: (opts) => T_(opts).dasha, utsava: (opts) => T_(opts).utsava, muhurta: (opts) => T_(opts).muhurta,
    model: (opts) => { const T = T_(opts); if (!T.correction) return null; const SK = samskaraModule ? samskaraModule() : null; if (!SK) throw new Error("ss-tier: the model needs samskara.js loaded"); return modelOf(T, SK); },
    grahas, sunMoon, ayanamshaDeg, ayanamshaRateArcsecPerYear, ayanamshaRule, limbsAt, dayOf, dayEvents, lagna, meridian, lunarMonth, lunarYear, samvatsara,
    vimshottari, muhurtas, moonEvents, shadow, eclipsesNear,
    samskaraDeltas: (opts) => { const T = T_(opts); return T.correction ? samskaraDeltas(T.correction) : null; },
  };
  // The plain text (samskara: null) runs on the text's own sine, the 24 jyās of 2.17-2.22 (owner, 2026-10-27: the formulary) — the
  // modules' default; the paramparā tiers and the measured default keep Mādhava's sine, on which their records were measured (this
  // instance: see the wrapper). Every call that asks for the plain text by { samskara: null } is answered by one instance of this
  // same factory built on the table's modules ({ samskara: null, sine: "madhava" } keeps Mādhava's); what is loaded into the tier
  // (use*) is loaded into both.
  if (asTable) return Object.freeze({ ...API, PLAIN_SINE: "table", SINE: "table" });
  let TABLE = null;
  const tableTier = () => TABLE || (TABLE = ssTierOf(K, S.withSine("table"), D, U.withSine("table"), G.withSine("table"), C.withSine("table"), GH.withSine("table"), A,
    P.withSine("table"), DA.withSine("table"), MU.withSine("table"), UT.withSine("table"), PA, nodeCorpus, samskaraModule, parahitaModule, measuredModule, true));
  const plain = (args) => args.some((x) => x !== null && typeof x === "object" && !Array.isArray(x) && Object.prototype.hasOwnProperty.call(x, "samskara") && x.samskara === null && x.sine !== "madhava");
  const routed = { PLAIN_SINE: "table", SINE: S.sine };
  for (const [k, v] of Object.entries(API)) {
    if (typeof v !== "function") routed[k] = v;
    else if (/^use[A-Z]/.test(k)) routed[k] = (...args) => { const r = v(...args); tableTier()[k](...args); return r; };
    else routed[k] = (...args) => (plain(args) ? tableTier()[k](...args) : v(...args));
  }
  return Object.freeze(routed);
});
