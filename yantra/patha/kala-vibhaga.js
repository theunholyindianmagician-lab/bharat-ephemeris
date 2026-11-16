/* kala-vibhaga.js — काल-विभाग, the one cut of any cycle, and the day's yāma (Phase B, STEP 1a).
 * प्रमाण: पाठ (SS 1.11-12, 1.28, 2.64; Bhāgavata 3.11.8, 3.11.10) · गणित · स्वामी-परम्परा (Pardeep Sehrawat): K2, K4, K9 and the one-cut rule
 *
 * r is the fraction of a cycle, an exact rational 0 <= r < 1 (BigInt num/den): the civil day from sunrise (K1: r = (t - sunrise)/
 * (next sunrise - sunrise), the door puts each instant at the whole spanda of the turn), a graha's revolution (graha-ghadi.js G1,
 * G2), a place's śeṣa digits. ONE cut serves them all (B.3; owner 2026-11-09T21:18Z "एक ही"):
 *   K2  prahara (मुख्य)       floor(8 r) + 1, 7.5 ghaṭī each on the civil day — owner 2026-11-09T21:10Z and 21:18Z; template
 *                             HEAD:267 (स्वामी-परम्परा + गणित)
 *   K4  ours, from sunrise    ghaṇṭā floor(24 r), minute floor(1440 r) mod 60, second floor(86400 r) mod 60 — owner 21:18Z
 *                             (स्वामी-परम्परा + गणित). The ghaṇṭā is the horā; its lords follow SS 12.79 (the door names them).
 *   K5  muhūrta, equal        floor(30 r) + 1, 2 nāḍikā each; an equal muhūrta carries no name — Bhāgavata 3.11.8 "ते द्वे
 *                             मुहूर्तः" + owner 21:18Z (पाठ + स्वामी-परम्परा). The named muhūrtas stay muhurta.js's (K6, इतर).
 *   K7  ghaṭī·vināḍī·prāṇa     floor(60 r), floor(3600 r) mod 60, floor(21600 r) mod 6 — SS 1.11-12 (पाठ: 60 nāḍī = the NĀKṢATRA ahorātra, 1.12); the civil day takes the same sixty-fold cut (kala-dvara.js 'savana' calibration)
 *   K8  vipala                floor(216000 r) mod 60, beside the prāṇa — decision P1: vipala = 1/60 pala [standard; no local
 *                             text] (गणित; time-units.json, kala-dvara.js)
 *   K9  nava digits           d_k = floor(k r_(k-1)), r_k = k r_(k-1) - d_k, k = 2..9 (r_1 = r); check floor(24 r) = 12 d2 + 4 d3 + d4
 *                             — owner 2026-11-09T20:36Z (स्वामी-परम्परा + गणित)
 *   G2  for a graha's cycle also rāśi floor(12 r) and nakṣatra floor(27 r) (opts.graha), as the spec writes them: the twelfth and
 *                             the twenty-seventh of the cycle from where it started — owner 21:23Z "हर ग्रह की घड़ी", 21:18Z. With
 *                             opts.place p (the place's fraction of the circle from Meṣa 0) the place's rāśi floor(12 p) (SS 1.28) and
 *                             nakṣatra floor(27 p) (SS 2.64) stand beside them, labelled (पाठ + गणित). p = r for a body that stood at
 *                             Meṣa 0 at the epoch; where p != r (graha-ghadi: the Moon's apogee from 90 deg, Rahu from 180 deg
 *                             backward) the two differ and both carry a flag: which the surfaces show is the owner's to rule.
 *   K3  yāma (पाठ)            by day floor(4 (t - sunrise)/(sunset - sunrise)) + 1; by night 5 + floor(4 (t - sunset)/(next sunrise
 *                             - sunset)) — Bhāgavata 3.11.10 "यामाश्चत्वारश्चत्वारो मर्त्यानामहनी उभे" (four by day, four by night);
 *                             3.11.8's "six or seven nāḍikā" is printed as the text's words and no number is taken from it; a polar
 *                             day or night returns null with the reason.
 * The verses are corpus/sources/bhagavata-3-11.json (the website's file, byte-identical). Every value is {value, sutra, pramana,
 * source}; the sutras use ASCII digits. No dependencies, no floating point inside a cut (a number given is taken at its exact
 * binary value), no trigonometry. Browser: window.KalaVibhaga; node: module.exports.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.KalaVibhaga = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  // ── exact rationals ──────────────────────────────────────────────────────────────────────────────────────────────
  const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
  const floorDiv = (a, b) => { const q = a / b; return a % b !== 0n && (a < 0n) !== (b < 0n) ? q - 1n : q; };
  function norm(num, den) {
    if (den === 0n) throw new RangeError("kala-vibhaga: a zero denominator");
    if (den < 0n) { num = -num; den = -den; }
    const g = gcd(num, den) || 1n;
    return Object.freeze({ num: num / g, den: den / g });
  }
  /** An exact rational from a BigInt, an integer, {num, den}, or a finite double (its exact binary value: ×2 is exact). */
  function q(x, what) {
    if (typeof x === "bigint") return norm(x, 1n);
    if (typeof x === "number") {
      if (!Number.isFinite(x)) throw new TypeError(`kala-vibhaga: ${what || "a value"} must be finite`);
      let d = 1n, y = x; while (!Number.isInteger(y)) { y *= 2; d *= 2n; }
      return norm(BigInt(y), d);
    }
    if (x && typeof x === "object" && x.num !== undefined && x.den !== undefined) return norm(BigInt(x.num), BigInt(x.den));
    throw new TypeError(`kala-vibhaga: ${what || "a value"} must be a BigInt, a number or {num, den}`);
  }
  const add = (a, b) => norm(a.num * b.den + b.num * a.den, a.den * b.den);
  const sub = (a, b) => norm(a.num * b.den - b.num * a.den, a.den * b.den);
  const mulInt = (a, n) => norm(a.num * BigInt(n), a.den);
  const divInt = (a, n) => norm(a.num, a.den * BigInt(n));
  const cmp = (a, b) => { const d = a.num * b.den - b.num * a.den; return d < 0n ? -1 : d > 0n ? 1 : 0; };
  /** floor(n·a/b) for rationals a, b (b > 0) */
  const floorRatio = (n, a, b) => floorDiv(BigInt(n) * a.num * b.den, a.den * b.num);
  /** The fraction of a cycle: 0 <= r < 1, exact. */
  function fraction(x, what) {
    const r = q(x, what || "r");
    if (r.num < 0n || r.num >= r.den) throw new RangeError(`kala-vibhaga: ${what || "r"} must satisfy 0 <= r < 1 (got ${r.num}/${r.den})`);
    return r;
  }
  /** r = (t - start)/(end - start), exact: K1's civil-day fraction when start, end are the sunrise and the next sunrise. */
  function fractionOf(t, start, end) {
    const T = q(t, "t"), A = q(start, "start"), B = q(end, "end");
    if (cmp(A, B) >= 0) throw new RangeError("kala-vibhaga: a cycle needs start < end");
    const x = sub(T, A), y = sub(B, A);
    return fraction(norm(x.num * y.den, x.den * y.num), "the instant's fraction of its cycle (start <= t < end)");
  }
  const cut = (r, n) => floorDiv(BigInt(n) * r.num, r.den);           // floor(n r)
  function navaDigits(r) {
    const out = []; let num = r.num;
    for (let k = 2n; k <= 9n; k++) { const x = k * num, d = x / r.den; out.push(Number(d)); num = x - d * r.den; }
    return out;
  }
  const V = (value, sutra, pramana, source, extra) => Object.freeze({ value, sutra, pramana, source, ...(extra || {}) });

  // ── the labels ─────────────────────────────────────────────────────────────────────────────────────────────────────
  const SVAMI = "स्वामी-परम्परा (Pardeep Sehrawat)";
  const PRAMANA = Object.freeze({ K2: `${SVAMI} + गणित`, K3: "पाठ", K4: `${SVAMI} + गणित`, K5: `पाठ + ${SVAMI}`, K7: "पाठ", K8: "गणित", K9: `${SVAMI} + गणित`, G2: `${SVAMI} + गणित`,
    place: "पाठ + गणित" });
  const SOURCE = Object.freeze({
    K2: "K2: owner 2026-11-09T21:10Z and 21:18Z (8 prahara, 7.5 ghati each); template HEAD:267",
    K3: "K3: Bhāgavata 3.11.10 (यामाश्चत्वारश्चत्वारो मर्त्यानामहनी उभे) and 3.11.8, corpus/sources/bhagavata-3-11.json; time-units.json 'prahara'",
    K4: "K4: owner 2026-11-09T21:18Z (our ghanta:minute:second, from sunrise)",
    K5: "K5: Bhāgavata 3.11.8 (ते द्वे मुहूर्तः: two nadika, corpus/sources/bhagavata-3-11.json) + owner 2026-11-09T21:18Z",
    K7: "K7: SS 1.11 (6 prana a vinadi, 60 vinadi a nadika; ED:365-367) and SS 1.12 (60 nadika the nakshatra ahoratra, one turn of the star-wheel; ED:377-379); on the civil day the same sixty-fold cut, kala-dvara.js's 'savana' calibration (sixty a civil day)",
    K8: "K8: decision P1 (vipala = 1/60 pala, standard, no local text; time-units.json); kala-dvara.js",
    K9: "K9: owner 2026-11-09T20:36Z (the nava digits)",
    G2: "G2: owner 2026-11-09T21:23Z (हर ग्रह की घड़ी) and 21:18Z (एक ही)",
    placeRashi: "SS 1.28 (तत्त्रिंशता भवेद्राशिर्भगणो द्वादशैव ते; ED:583-585: 30 bhaga a rashi, 12 rashi a bhagana) on the place p given (graha-ghadi.js: p = lambda/360 of G1, SS 1.45-47, 1.29-34)",
    placeNakshatra: "SS 2.64 (भभोगो अष्टशतीलिप्ताः; ED:1907-1909: 800 kala a nakshatra; the graha's kala / 800 = the nakshatras gone) on the place p given (graha-ghadi.js: p = lambda/360 of G1, SS 1.45-47, 1.29-34)",
  });
  const PLACE_FLAG = "G2 writes rashi floor(12 r) and nakshatra floor(27 r). Here p != r (the cycle did not start at Mesha 0, or it runs backward: in graha-ghadi the Moon's apogee from 90 deg and Rahu from 180 deg backward), so floor(12 r) and floor(27 r) are the clock's own twelfth and twenty-seventh from its start, not the rashi and nakshatra the body stands in. Both are served, labelled; which the surfaces show is the owner's to rule (independent check of Phase B 1b, 2026-11-16).";
  const YAMA_WORDS = "प्रहरः षड्यामः सप्त वा नृणाम् (Bhāgavata 3.11.8: a yāma of men is six or seven nāḍikā): printed as the text's words; no number is taken from them";

  /** The one cut of a cycle's fraction r: K2, K4, K5, K7, K8, K9; with opts.graha also G2's rāśi floor(12 r) and nakṣatra floor(27 r),
   *  and with opts.place p the place's rāśi floor(12 p) and nakṣatra floor(27 p) beside them, labelled (flagged where p != r). */
  function vibhaga(x, opts) {
    const r = fraction(x), c = (n) => Number(cut(r, n));
    const nava = navaDigits(r), g24 = c(24), from = 12 * nava[0] + 4 * nava[1] + nava[2];
    const out = {
      r: V(r, "r = the fraction of the cycle this cut is of: 0 <= r < 1, exact (BigInt num/den); every value below is cut from it", "गणित",
        "kala-vibhaga.fraction: the r the caller passes (K1: the civil day from sunrise; G1: a graha's revolution, graha-ghadi.js; G5: a difference clock)"),
      prahara: V(c(8) + 1, "prahara = floor(8 r) + 1  (8 a cycle; 7.5 ghati each on the civil day)", PRAMANA.K2, SOURCE.K2, { tier: "मुख्य" }),
      ghanta: V(g24, "ghanta = floor(24 r)  (the hora; 24 a cycle, from sunrise on the civil day)", PRAMANA.K4, SOURCE.K4),
      minute: V(c(1440) % 60, "minute = floor(1440 r) mod 60", PRAMANA.K4, SOURCE.K4),
      second: V(c(86400) % 60, "second = floor(86400 r) mod 60", PRAMANA.K4, SOURCE.K4),
      muhurta: V(c(30) + 1, "muhurta = floor(30 r) + 1  (30 equal, 2 nadika each; an equal muhurta carries no name)", PRAMANA.K5, SOURCE.K5),
      ghati: V(c(60), "ghati = floor(60 r)", PRAMANA.K7, SOURCE.K7),
      vinadi: V(c(3600) % 60, "vinadi = floor(3600 r) mod 60", PRAMANA.K7, SOURCE.K7),
      prana: V(c(21600) % 6, "prana = floor(21600 r) mod 6", PRAMANA.K7, SOURCE.K7),
      vipala: V(c(216000) % 60, "vipala = floor(216000 r) mod 60  (beside the prana)", PRAMANA.K8, SOURCE.K8),
      nava: V(Object.freeze(nava), "d_k = floor(k r_(k-1)), r_k = k r_(k-1) - d_k, k = 2..9, r_1 = r; check floor(24 r) = 12 d2 + 4 d3 + d4", PRAMANA.K9, SOURCE.K9,
        { check: Object.freeze({ ghanta: g24, from, holds: g24 === from }) }),
    };
    if (opts && opts.graha) {
      // G2 as the spec writes it: the cut is of r. A place given stands beside it, cut by the text's rashi (SS 1.28) and nakshatra (SS 2.64).
      const placed = opts.place !== undefined, p = placed ? fraction(opts.place, "place") : null, same = placed && p.num === r.num && p.den === r.den;
      const here = !placed ? "" : same ? "; here p = r, so it is also the place's (placeRashi, placeNakshatra)" : "; here p != r: the place's stands beside it (placeRashi, placeNakshatra)";
      const from = "counted from where the cycle started, in the direction it runs";
      out.rashi = V(c(12), `rashi = floor(12 r)  (G2 as written: the twelfth of the cycle r is in, ${from}; it is the rashi the body stands in, 0 = Mesha, only for a cycle that started at Mesha 0 and runs forward)${here}`, PRAMANA.G2, SOURCE.G2);
      out.nakshatra = V(c(27), `nakshatra = floor(27 r)  (G2 as written: the twenty-seventh of the cycle r is in, ${from}; it is the nakshatra the body stands in, 0 = Ashvini, only for a cycle that started at Mesha 0 and runs forward)${here}`, PRAMANA.G2, SOURCE.G2);
      if (placed) {
        const pc = (n) => Number(cut(p, n)), of = (k) => same ? `here p = r, so it equals ${k}` : `here p != r, so it differs from ${k} = floor(${k === "rashi" ? 12 : 27} r)`;
        const flag = same ? {} : { flag: PLACE_FLAG };
        out.placeRashi = V(pc(12), `placeRashi = floor(12 p), 0 = Mesha  (the rashi the body stands in: p = its place's fraction of the circle from Mesha 0, 30 bhaga a rashi; ${of("rashi")})`,
          PRAMANA.place, SOURCE.placeRashi, { beside: "rashi", ...flag });
        out.placeNakshatra = V(pc(27), `placeNakshatra = floor(27 p), 0 = Ashvini  (the nakshatra the body stands in: 800 kala a nakshatra, so the place's kala / 800 = floor(27 p); ${of("nakshatra")})`,
          PRAMANA.place, SOURCE.placeNakshatra, { beside: "nakshatra", ...flag });
      }
    }
    return Object.freeze(out);
  }

  /** K3: the yāma holding t, with all eight (four of the day, four of the night) as exact instants in the units given. */
  function yama(t, sunrise, sunset, nextSunrise) {
    const sutra = "by day yama = floor(4 (t - sunrise)/(sunset - sunrise)) + 1; by night yama = 5 + floor(4 (t - sunset)/(next sunrise - sunset))";
    if ([sunrise, sunset, nextSunrise].some((x) => x === null || x === undefined)) {
      return V(null, sutra, PRAMANA.K3, SOURCE.K3, { tier: "पाठ", words: YAMA_WORDS,
        reason: "polar day or night: the Sun does not rise or does not set at this place on this day, so the day and the night have no four yāmas each" });
    }
    const T = q(t, "t"), R = q(sunrise, "sunrise"), S = q(sunset, "sunset"), N = q(nextSunrise, "next sunrise");
    if (!(cmp(R, S) < 0 && cmp(S, N) < 0)) throw new RangeError("kala-vibhaga: yama needs sunrise < sunset < next sunrise");
    if (cmp(T, R) < 0 || cmp(T, N) >= 0) throw new RangeError("kala-vibhaga: t lies outside its civil day (sunrise <= t < next sunrise)");
    const at = (A, B, i) => add(A, divInt(mulInt(sub(B, A), i), 4));
    const list = [];
    for (let i = 0; i < 4; i++) list.push(Object.freeze({ index: i + 1, part: "day", start: at(R, S, i), end: at(R, S, i + 1) }));
    for (let i = 0; i < 4; i++) list.push(Object.freeze({ index: i + 5, part: "night", start: at(S, N, i), end: at(S, N, i + 1) }));
    const day = cmp(T, S) < 0;
    const index = day ? Number(floorRatio(4, sub(T, R), sub(S, R))) + 1 : 5 + Number(floorRatio(4, sub(T, S), sub(N, S)));
    return V(index, sutra, PRAMANA.K3, SOURCE.K3, { tier: "पाठ", part: day ? "day" : "night", words: YAMA_WORDS, list: Object.freeze(list),
      dayYama: divInt(sub(S, R), 4), nightYama: divInt(sub(N, S), 4) });
  }

  return Object.freeze({ vibhaga, yama, fraction, fractionOf, q, cut: (x, n) => cut(fraction(x), n), nava: (x) => Object.freeze(navaDigits(fraction(x))),
    PRAMANA, SOURCE, YAMA_WORDS });
});
