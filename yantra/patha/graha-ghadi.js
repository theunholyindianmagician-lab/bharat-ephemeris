/* graha-ghadi.js — ग्रह-घड़ी, the graha clocks, the nine manas and the pitr face (Phase B, STEP 1b).
 * प्रमाण: पाठ (SS 1.13-14, 1.17, 1.29-34, 1.45-47, 1.55, 2.64-66, 12.74, 14.1-2, 14.14, 14.21) · गणित · स्वामी-परम्परा (Pardeep Sehrawat):
 * G2 (owner 2026-11-09T21:23Z "हर ग्रह की घड़ी", 21:18Z "एक ही") and M08 (the pitr day = krishna paksha, मुख्य tier, D-TIER 2026-11-03)
 *
 * t = civil days since midnight at Lanka at the Kali epoch on the D13 line, an exact rational (the door passes it). The text's counts
 * are read from sphuta.js (REV, RISINGS, YUGA_DAYS) and ss-graha.js (PLANETS, YEARS_GONE); none is typed here.
 *   G1 bhagana clock          R = t rev / Y, Y = the civil days of a yuga (SS 1.37); whole = floor(R), r = R - whole, exact. At t = 0
 *                             (SS 1.45-47: 1,953,720,000 years to the end of the Krta; with the Treta and the Dvapara of SS 1.17, 452 3/4 yugas of motion gone) every graha stands at Mesha 0, the Moon's apogee at 90 deg
 *                             and Rahu at 180 deg, Rahu running backward: lambda = 360 frac(e + R), e = frac(rev YEARS_GONE / REV_sun)
 *                             (westward: 360 frac(-(e + R))). पाठ + गणित.
 *   G2 one formula            every clock's r is cut by kala-vibhaga.vibhaga (K2, K4, K5, K7-K9) plus rashi floor(12 r) and nakshatra
 *                             floor(27 r), as the spec writes them. स्वामी-परम्परा + गणित. Beside them, labelled, the place's rashi
 *                             floor(12 p) (SS 1.28) and nakshatra floor(27 p) (SS 2.64), p = lambda/360 (पाठ + गणित). For the seven that
 *                             stood at Mesha 0, p = r and the two agree; for Candrocca (from 90 deg) and Rahu (from 180 deg, backward)
 *                             they differ, and both carry a flag: which the surfaces show is the owner's to rule.
 *   G3 Budha, Shukra          their counts are their shighroccas, their mean place is the Sun's (SS 1.29-30; ss-graha.PLANETS .inner;
 *                             ss-graha.js meanPlaces). पाठ, labelled "shighrocca".
 *   G4 own rising day         U = RISINGS - rev (SS 1.34, kala-dvara.udayaCount; a westward count enters with its sign); own days
 *                             elapsed = t U / Y; one own day = Y / U civil days. पाठ + गणित.
 *   G5 difference clocks      tithi clock = R_Candra - R_Surya (lunations; x 30 tithis), yoga clock = R_Candra + R_Surya (x 27).
 *                             पाठ (SS 2.64-66) + गणित.
 *   G6 the nine manas         savana = t; nakshatra = t RISINGS / Y (kala-dvara.nakshatraFromSavana); saura = 360 R_Surya; candra =
 *                             30 (R_Candra - R_Surya); pitrya = R_Candra - R_Surya (SS 14.14); barhaspatya = 12 R_Guru (SS 1.55);
 *                             divya = R_Surya (SS 1.13-14; / 360 divine years); prajapatya and brahma from ss-kalpa.K (SS 1.18-23,
 *                             14.21) with the Kali years = R_Surya. पाठ + गणित.
 *   G7 the pitr face          D-TIER: पाठ (default) phase = E - 270 deg, E = the true elongation unwrapped; pitr ahoratra = floor(phase
 *                             / 360), f = the fraction; pitr day while f < 1/2; pitr ghati = 60 f (SS 12.74, 14.14) — a port of
 *                             nava-kala nava_mana.py:240-250. मुख्य beside it, M08: krishna paksha = pitr day; ghati = 30 x the
 *                             paksha's elapsed fraction; ahoratra = the pitrya mana's whole units (nava_mana.py pitr_m08, 473b45a).
 *                             The paksha's start and end are whole spandas of the turn, each found by an exact bracket search on
 *                             integer spandas (nava_mana.py _pitr_paksha): the first spanda at which the unwrapped true elongation
 *                             reaches 180 k and 180 (k + 1), k = floor(E / 180) at the instant's nearest whole spanda tau; the ghati
 *                             is cut on those three whole spandas, exactly. No float bisection.
 *                             The served door passes the served elongation; by default (the पाठ sibling) the text's true Sun and Moon
 *                             (sphuta.sphutaAtDays) give it, at the exact spanda (sphuta.sphuta takes the turn-spandas).
 * Every value is {value, sutra, pramana, source}, t and each body's rev included; the sutras use ASCII digits. No trigonometry here.
 * Browser: window.GrahaGhadi (needs window.Sphuta, SSGraha, KalaDvara, KalaVibhaga, SSKalpa); node: module.exports.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./sphuta.js"), require("./ss-graha.js"), require("./kala-dvara.js"), require("./kala-vibhaga.js"), require("./ss-kalpa.js"));
  else root.GrahaGhadi = factory(root.Sphuta, root.SSGraha, root.KalaDvara, root.KalaVibhaga, root.SSKalpa);
})(typeof globalThis !== "undefined" ? globalThis : this, function (S, G, K, KV, SK) {
  "use strict";

  const Y = S.YUGA_DAYS, RISINGS = S.RISINGS, SUN = S.REV.sun, GONE = G.YEARS_GONE;
  const CLOCK = K.mana("surya");
  if (CLOCK.savana !== Y || CLOCK.nakshatra !== RISINGS || CLOCK.sun !== SUN) throw new Error("graha-ghadi: sphuta.js and kala-dvara.js disagree on the yuga's counts");

  // ── exact rationals (normalised by kala-vibhaga) ───────────────────────────────────────────────────────────────────────
  const Q = (num, den) => KV.q({ num, den: den === undefined ? 1n : den });
  const add = (a, b) => Q(a.num * b.den + b.num * a.den, a.den * b.den);
  const sub = (a, b) => Q(a.num * b.den - b.num * a.den, a.den * b.den);
  const mulInt = (a, n) => Q(a.num * BigInt(n), a.den);
  const floorDiv = (a, b) => { const q = a / b; return a % b !== 0n && (a < 0n) !== (b < 0n) ? q - 1n : q; };
  const floorQ = (a) => floorDiv(a.num, a.den);
  const fracQ = (a) => sub(a, Q(floorQ(a)));
  const toNum = (a) => Number(a.num) / Number(a.den);
  const mod360 = (x) => ((x % 360) + 360) % 360;
  const wrap180 = (x) => { const d = mod360(x); return d > 180 ? d - 360 : d; };
  const V = (value, sutra, pramana, source, extra) => Object.freeze({ value, sutra, pramana, source, ...(extra || {}) });
  const placeOf = (p) => { const exact = Q(360n * p.num, p.den); return Object.freeze({ exact, deg: toNum(exact) }); };

  const SVAMI = "स्वामी-परम्परा (Pardeep Sehrawat)";
  const PRAMANA = Object.freeze({ G1: "पाठ + गणित", G3: "पाठ", G4: "पाठ + गणित", G5: "पाठ (SS 2.64-66) + गणित", G6: "पाठ + गणित",
    G7: "पाठ (SS 12.74, 14.14) + गणित", M08: `${SVAMI} M08` });

  // ── G1, G3: the nine counts, each from the module that holds it ──────────────────────────────────────────────────────
  const P = G.PLANETS;
  const BODIES = Object.freeze([
    { key: "surya", name: "सूर्य", rev: SUN, of: "sphuta.REV.sun" },
    { key: "candra", name: "चन्द्र", rev: S.REV.moon, of: "sphuta.REV.moon" },
    { key: "mangala", name: "मङ्गल", planet: "mars" },
    { key: "budha", name: "बुध", planet: "mercury" },
    { key: "guru", name: "गुरु", planet: "jupiter" },
    { key: "shukra", name: "शुक्र", planet: "venus" },
    { key: "shani", name: "शनि", planet: "saturn" },
    { key: "candrocca", name: "चन्द्रोच्च", rev: S.REV.moonApogee, of: "sphuta.REV.moonApogee" },
    { key: "rahu", name: "राहु", rev: S.REV.node, westward: true, of: "sphuta.REV.node (westward, SS 1.33-34)" },
  ].map((b) => {
    if (!b.planet) return Object.freeze(b);
    const p = P[b.planet], inner = p.inner === true;   // G3: ss-graha's own mark of the two whose count is the shighrocca's
    return Object.freeze({ key: b.key, name: inner ? `${b.name}-शीघ्रोच्च` : b.name, label: inner ? "shighrocca" : undefined, rev: p.rev,
      of: `ss-graha.PLANETS.${b.planet}.rev${inner ? " (its count is its shighrocca's; its mean place is the Sun's)" : ""}` });
  }));

  /** G1: the bhagana clock of a count `rev` (BigInt, a yuga) at t; westward for Rahu. */
  function bhagana(T, rev, westward) {
    const R = Q(T.num * rev, T.den * Y), whole = floorQ(R), r = sub(R, Q(whole));
    const e = fracQ(Q(rev * GONE, SUN)), s = add(e, R), p = westward ? fracQ(sub(Q(0n), s)) : fracQ(s);
    return { R, whole, r, e, p };
  }
  /** G4: the own rising day of a count (SS 1.34). */
  function ownDay(T, rev, westward) {
    const U = K.udayaCount("surya", westward ? -rev : rev), elapsed = Q(T.num * U, T.den * Y), civil = Q(Y, U);
    return V(Object.freeze({ U, elapsed: Object.freeze({ whole: floorQ(elapsed), r: fracQ(elapsed) }), civilDays: civil, hours: toNum(mulInt(civil, 24)) }),
      westward ? "U = RISINGS - (-rev) (a westward count enters with its sign); own days elapsed = t U / Y; one own day = Y / U civil days"
        : "U = RISINGS - rev; own days elapsed = t U / Y; one own day = Y / U civil days", PRAMANA.G4, "G4: SS 1.34 (ED:672-674); kala-dvara.udayaCount");
  }
  function row(b, T, sunPlace) {
    const c = bhagana(T, b.rev, b.westward), place = placeOf(c.p);
    const epoch = b.westward ? "lambda = 360 frac(-(e + R))" : "lambda = 360 frac(e + R)";
    return Object.freeze({
      key: b.key, name: b.name, label: b.label,
      rev: V(b.rev, `rev = the count's revolutions in a yuga (its bhagana)${b.westward ? ", running westward" : ""}${b.label ? "; the count is the shighrocca's" : ""}`,
        "पाठ", `G1: SS 1.29-34; ${b.of}`),
      revolutions: V(Object.freeze({ R: c.R, whole: c.whole, r: c.r }),
        `R = t rev / Y (Y = civil days a yuga); whole = floor(R), r = R - whole${b.label ? "; the count is the shighrocca's" : ""}`, PRAMANA.G1, `G1: SS 1.29-34; ${b.of}; Y = sphuta.YUGA_DAYS (SS 1.37)`),
      longitude: V(place, `${epoch}; e = frac(rev YEARS_GONE / REV_sun) = ${c.e.num}/${c.e.den} (the place at t = 0)`, PRAMANA.G1,
        "G1: SS 1.45-47 (1,953,720,000 years to the end of the Krta) and SS 1.17 (the Treta and the Dvapara, 3/10 and 2/10 of a yuga): 452 3/4 yugas at the Kali start (ss-graha.YEARS_GONE / sphuta.REV.sun); SS 1.29-34"),
      meanLongitude: b.label ? V(sunPlace, "mean place = the Sun's mean place (its own count is the shighrocca's)", PRAMANA.G3, "G3: SS 1.29-30; ss-graha.js meanPlaces (mean = the Sun's for the inner two)", { label: "shighrocca" })
        : V(place, "mean place = lambda (the clock's own place)", PRAMANA.G1, "G1: SS 1.29-34, 1.45-47"),
      cut: KV.vibhaga(c.r, { graha: true, place: c.p }),
      ownDay: ownDay(T, b.rev, b.westward),
    });
  }

  // ── G5: the difference clocks ───────────────────────────────────────────────────────────────────────────────────────
  function difference(R, k, unit, sutra, source) {
    const whole = floorQ(R), r = sub(R, Q(whole)), n = mulInt(R, k);
    return V(Object.freeze({ R, whole, r, [unit]: Object.freeze({ whole: floorQ(n), r: fracQ(n) }) }), sutra, PRAMANA.G5, source, { cut: KV.vibhaga(r) });
  }

  // ── G6: the nine manas (SS 14.1-2) ──────────────────────────────────────────────────────────────────────────────────────
  function manas(T, Rs, Rc, Rg) {
    const L = sub(Rc, Rs), C = SK.K;
    const mana = (count, unit, sutra, source, extra) => V(Object.freeze({ count, unit, whole: floorQ(count), r: fracQ(count), ...(extra || {}) }), sutra, PRAMANA.G6, source);
    const nk = K.nakshatraFromSavana(T.num), nakshatra = Q(nk.num, nk.den * T.den);
    const inManu = add(Q(C.ELAPSED_MAHAYUGAS_IN_MANU * C.YEARS_MAHAYUGA + C.YEARS_PAST_YUGAS_IN_28), Rs);
    const inKalpa = add(Q(C.ELAPSED_MANVANTARAS * C.YEARS_MANVANTARA + C.ELAPSED_SANDHYAS * C.YEARS_SANDHYA), inManu);
    return Object.freeze({
      savana: mana(T, "civil day", "savana = t (civil days, sunrise to sunrise, counted from midnight at Lanka at the Kali epoch)", "G6: SS 14.1-2, 14.18, 1.36-37"),
      nakshatra: mana(nakshatra, "nakshatra day (one turn of the star-wheel)", "nakshatra = t RISINGS / Y", "G6: SS 14.1-2, 1.34; kala-dvara.nakshatraFromSavana (back: savanaFromNakshatra)"),
      saura: mana(mulInt(Rs, 360), "saura day (one degree of the mean Sun)", "saura = 360 R_Surya", "G6: SS 14.1-3, 1.29"),
      candra: mana(mulInt(L, 30), "tithi", "candra = 30 (R_Candra - R_Surya)", "G6: SS 14.12-14, 1.35"),
      pitrya: mana(L, "pitr ahoratra (one lunar month)", "pitrya = R_Candra - R_Surya", "G6: SS 14.14 (ED:6344-6346)"),
      barhaspatya: mana(mulInt(Rg, 12), "samvatsara (one mean-Jupiter sign)", "barhaspatya = 12 R_Guru", "G6: SS 1.55 (ED:933-935), 14.2"),
      divya: mana(Rs, "deva ahoratra (one solar year)", "divya = R_Surya; divine years = R_Surya / 360", "G6: SS 1.13-14", { divineYears: Q(Rs.num, Rs.den * 360n) }),
      prajapatya: V(Object.freeze({ unit: "manvantara (71 yugas)", manvantara: C.CURRENT_MANVANTARA_INDEX, whole: C.ELAPSED_MANVANTARAS, yearsElapsed: inManu, r: Q(inManu.num, inManu.den * C.YEARS_MANVANTARA) }),
        "years in this manvantara = ELAPSED_MAHAYUGAS_IN_MANU x YEARS_MAHAYUGA + YEARS_PAST_YUGAS_IN_28 + R_Surya; r = years / YEARS_MANVANTARA", PRAMANA.G6, "G6: SS 14.21, 1.18-23; ss-kalpa.K"),
      brahma: V(Object.freeze({ unit: "kalpa (one day of Brahma)", day: C.CURRENT_BRAHMA_DAY, year: C.ELAPSED_BRAHMA_YEARS + 1n, whole: C.ELAPSED_BRAHMA_DAYS, yearsElapsed: inKalpa, r: Q(inKalpa.num, inKalpa.den * C.YEARS_KALPA) }),
        "years in this kalpa = ELAPSED_MANVANTARAS x YEARS_MANVANTARA + ELAPSED_SANDHYAS x YEARS_SANDHYA + the years in this manvantara; r = years / YEARS_KALPA", PRAMANA.G6, "G6: SS 14.21, 1.20-23; ss-kalpa.K"),
    });
  }

  // ── G7: the pitr face (D-TIER: पाठ default, M08 मुख्य beside it) ────────────────────────────────────────────────────────
  /** The pitr face of an unwrapped true elongation E (degrees: a BigInt, a number, or {num, den}). ctx (from grahaGhadi): the
   *  instant and the paksha's bounds as whole spandas of the turn (tau, startSpanda, endSpanda, BigInt) with k, the paksha's count
   *  floor(E(tau) / 180); or, as before, t and the paksha's start and end in civil days. With them M08's ghati; with pitryaWhole (the
   *  pitrya mana's whole units) M08's ahoratra. */
  function pitrFace(e, ctx) {
    const E = KV.q(e, "elongation"), phase = sub(E, Q(270n)), n = floorDiv(phase.num, phase.den * 360n);
    const f = Q(phase.num - n * 360n * phase.den, phase.den * 360n), day = f.num * 2n < f.den;
    const patha = V(Object.freeze({ ahoratra: n, dinaRatri: day ? "dina" : "ratri", ghati: mulInt(f, 60), f, elongation: E }),
      "phase = E - 270 (E = the true elongation, unwrapped, deg); ahoratra = floor(phase / 360); f = phase / 360 - ahoratra; pitr day while f < 1/2; ghati = 60 f",
      PRAMANA.G7, "G7: SS 12.74 (ED:5663-5665; pitarah sasigah paksham: the pitrs on the Moon; midday at amavasya), 14.14 (ED:6344-6346); nava-kala nava_mana.py:240-250 (pitr_face)", { tier: "पाठ", label: "पाठ" });
    const c = ctx || {}, onSpandas = c.tau !== undefined && c.startSpanda !== undefined && c.endSpanda !== undefined;
    const has = onSpandas || (c.t !== undefined && c.pakshaStart !== undefined && c.pakshaEnd !== undefined);
    const k = c.k !== undefined ? BigInt(c.k) : floorDiv(E.num, E.den * 180n), krishna = k % 2n !== 0n;   // k odd: E mod 360 >= 180, tithi 16-30
    const ghati = !has ? null : mulInt(onSpandas ? KV.fractionOf(c.tau, c.startSpanda, c.endSpanda) : KV.fractionOf(c.t, c.pakshaStart, c.pakshaEnd), 30);
    const bounds = !has ? { pakshaStart: null, pakshaEnd: null }
      : onSpandas ? { pakshaStart: S.daysOfSpandas(c.startSpanda), pakshaEnd: S.daysOfSpandas(c.endSpanda), tauSpanda: BigInt(c.tau), pakshaStartSpanda: BigInt(c.startSpanda), pakshaEndSpanda: BigInt(c.endSpanda) }
        : { pakshaStart: c.pakshaStart, pakshaEnd: c.pakshaEnd };
    const mukhya = V(Object.freeze({ paksha: krishna ? "krishna" : "shukla", dinaRatri: krishna ? "dina" : "ratri", ghati, ahoratra: c.pitryaWhole === undefined ? null : c.pitryaWhole,
      ...bounds, ...(has ? {} : { reason: "the ghati needs the paksha's true start and end instants; grahaGhadi finds them on the elongation it is given, each to the whole spanda" }) }),
    onSpandas
      ? "M08: krishna paksha (tithi 16-30) = pitr day, shukla = pitr night; ghati = 30 (tau - paksha start)/(paksha end - paksha start), all three whole spandas of the turn: tau the instant's nearest; the paksha's start and end the first spanda at which the unwrapped true elongation reaches 180 k and 180 (k + 1), k = floor(E(tau) / 180), each by an exact bracket search on integer spandas; ahoratra = the pitrya mana's whole units"
      : "M08: krishna paksha (tithi 16-30) = pitr day, shukla = pitr night; ghati = 30 (t - paksha start)/(paksha end - paksha start); ahoratra = the pitrya mana's whole units",
    PRAMANA.M08, `G7: owner M08 (D-TIER 2026-11-03); nava-kala nava_mana.py pitr_m08, formulas of 473b45a${onSpandas ? "; the paksha's bounds as nava_mana.py _pitr_paksha finds them (exact bracket search on integer spandas)" : ""}`, { tier: "मुख्य", label: "M08" });
    return Object.freeze({ default: "patha", patha, mukhya });
  }
  /** the text's own true elongation (deg, 0..360) at civil day x: sphuta.js, the Sun's and the Moon's manda equations (SS 2) */
  const textElongation = (x) => { const p = S.sphutaAtDays(x); return mod360(p.moon - p.sun); };
  /** the same at a whole spanda s of the turn since the Kali epoch, at the exact instant: sphuta.sphuta takes the turn-spandas (BigInt) */
  const textElongationAtSpanda = (s) => { const p = S.sphuta(s); return mod360(p.moon - p.sun); };
  // ── M08's paksha on the whole spanda (nava_mana.py _pitr_paksha: each bound an exact bracket search on integer spandas) ──────────
  const SPT_R = S.SPT * RISINGS, LUN = S.REV.moon - SUN;         // the spandas of a yuga (RISINGS turns of SPT each, SS 1.34; D1); its lunations (SS 1.29)
  /** the nearest whole spanda of the turn to an exact t (civil days): t RISINGS SPT / Y, rounded, as K1 puts every instant */
  const spandaOfDays = (T) => { const x = Q(T.num * SPT_R, T.den * Y); return floorDiv(2n * x.num + x.den, 2n * x.den); };
  /** The paksha that holds t on the whole spandas: tau = t's nearest spanda; k = floor(E(tau) / 180), E the unwrapped true elongation;
   *  start = the first spanda with E >= 180 k, end = the first spanda with E >= 180 (k + 1), so start <= tau < end. E(s) - 180 j is
   *  taken as the exact mean part 360 L(s) - 180 j (L(s) = s (REV_moon - REV_sun) / (RISINGS SPT), the lunations since the epoch)
   *  plus the true-minus-mean difference wrap180(e(s) - 360 frac L(s)): its sign is right to about 1e-13 deg, and one spanda
   *  moves the elongation by about 2e-11 deg. The elongation rises with time, so each bound is one crossing in its bracket. */
  function pakshaOnSpandas(T, elongationAt) {
    const at = elongationAt === textElongation ? textElongationAtSpanda : (s) => elongationAt(S.daysOfSpandas(s));
    const L = (s) => Q(s * LUN, SPT_R);
    const over = (s, j) => { const l = L(s); return toNum(sub(mulInt(l, 360), Q(180n * j))) + wrap180(at(s) - 360 * toNum(fracQ(l))); };
    const tau = spandaOfDays(T);
    let k = floorQ(mulInt(L(tau), 2));
    while (over(tau, k) < 0) k -= 1n;
    while (over(tau, k + 1n) >= 0) k += 1n;
    const w = floorQ(Q(16n * SPT_R, Y)) + 1n;                                 // 16 civil days in spandas: a paksha is shorter
    let lo = tau - w, hi = tau + w;
    for (let i = 0; over(lo, k) >= 0; i++) { if (i >= 3) throw new Error("graha-ghadi: no paksha start within 64 civil days"); lo -= w; }
    for (let i = 0; over(hi, k + 1n) < 0; i++) { if (i >= 3) throw new Error("graha-ghadi: no paksha end within 64 civil days"); hi += w; }
    const first = (j, a, b) => { while (b - a > 1n) { const m = a + (b - a) / 2n; if (over(m, j) >= 0) b = m; else a = m; } return b; };
    return { tau, k, start: first(k, lo, tau), end: first(k + 1n, tau, hi) };
  }
  function pitrAt(T, L, elongationAt) {
    const tN = toNum(T), Em = mulInt(L, 360), E = add(Em, KV.q(wrap180(elongationAt(tN) - mod360(toNum(Em)))));
    const p = pakshaOnSpandas(T, elongationAt);
    return pitrFace(E, { tau: p.tau, startSpanda: p.start, endSpanda: p.end, k: p.k, pitryaWhole: floorQ(L) });
  }

  /** The graha clocks at t (civil days since Lanka midnight at the Kali epoch; exact). opts.elongation(x): the true elongation in
   *  degrees at civil day x for the pitr face (the served door passes its own); default the text's (sphuta.js). opts.tier: its label. */
  function grahaGhadi(t, opts) {
    const T = KV.q(t, "t"), o = opts || {};
    const sun = row(BODIES[0], T, null), bodies = { surya: sun };
    for (const b of BODIES.slice(1)) bodies[b.key] = row(b, T, sun.longitude.value);
    const Rs = sun.revolutions.value.R, Rc = bodies.candra.revolutions.value.R, Rg = bodies.guru.revolutions.value.R, L = sub(Rc, Rs);
    const elongationAt = typeof o.elongation === "function" ? o.elongation : textElongation;
    return Object.freeze({
      t: V(T, "t = civil days since midnight at Lanka at the Kali epoch on the D13 line, exact (BigInt num/den); the door: t = jd - KALI_JD0 + MERIDIAN_DEG/360, each as written in decimals",
        `पाठ (SS 1.45-47: the Kali epoch) + गणित + ${SVAMI} (D13: the meridian)`, "graha-ghadi.js: the instant the caller passes; web.js exactDaysOfJd (meridian.js KALI_JD0, MERIDIAN_DEG)"),
      tier: o.tier || "पाठ: the text's true Sun and Moon (sphuta.js) give the pitr face's elongation",
      bodies: Object.freeze(bodies),
      tithi: difference(L, 30, "tithis", "tithi clock = R_Candra - R_Surya (lunations); tithis = 30 x lunations", "G5: SS 2.64-66, 1.35"),
      yoga: difference(add(Rc, Rs), 27, "yogas", "yoga clock = R_Candra + R_Surya; yogas = 27 x (R_Candra + R_Surya)", "G5: SS 2.64-66"),
      manas: manas(T, Rs, Rc, Rg),
      pitr: pitrAt(T, L, elongationAt),
    });
  }

  return Object.freeze({ grahaGhadi, pitrFace, BODIES, PRAMANA, bhagana: (t, rev, westward) => bhagana(KV.q(t, "t"), BigInt(rev), !!westward), textElongation });
});
