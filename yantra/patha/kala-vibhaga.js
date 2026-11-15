/* kala-vibhaga.js — काल-विभाग, the one cut of any cycle, and the day's yāma (Phase B, STEP 1a).
 * प्रमाण: पाठ (SS 1.11-12; Bhāgavata 3.11.8, 3.11.10) · गणित · स्वामी-परम्परा (Pardeep Sehrawat): K2, K4, K9 and the one-cut rule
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
 *   K7  ghaṭī·vināḍī·prāṇa     floor(60 r), floor(3600 r) mod 60, floor(21600 r) mod 6 — SS 1.11-12 (पाठ; kala-dvara.js)
 *   K8  vipala                floor(216000 r) mod 60, beside the prāṇa — decision P1: vipala = 1/60 pala [standard; no local
 *                             text] (गणित; time-units.json, kala-dvara.js)
 *   K9  nava digits           d_k = floor(k r_(k-1)), r_k = k r_(k-1) - d_k, k = 2..9 (r_1 = r); check floor(24 r) = 12 d2 + 4 d3 + d4
 *                             — owner 2026-11-09T20:36Z (स्वामी-परम्परा + गणित)
 *   G2  for a graha's cycle also rāśi floor(12 p) and nakṣatra floor(27 p) (opts.graha), p = the place's fraction of the circle
 *                             from Meṣa 0 (= r for a body that stood at Meṣa 0 at the epoch) — owner 21:23Z "हर ग्रह की घड़ी", 21:18Z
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
  const PRAMANA = Object.freeze({ K2: `${SVAMI} + गणित`, K3: "पाठ", K4: `${SVAMI} + गणित`, K5: `पाठ + ${SVAMI}`, K7: "पाठ", K8: "गणित", K9: `${SVAMI} + गणित`, G2: `${SVAMI} + गणित` });
  const SOURCE = Object.freeze({
    K2: "K2: owner 2026-11-09T21:10Z and 21:18Z (8 prahara, 7.5 ghati each); template HEAD:267",
    K3: "K3: Bhāgavata 3.11.10 (यामाश्चत्वारश्चत्वारो मर्त्यानामहनी उभे) and 3.11.8, corpus/sources/bhagavata-3-11.json; time-units.json 'prahara'",
    K4: "K4: owner 2026-11-09T21:18Z (our ghanta:minute:second, from sunrise)",
    K5: "K5: Bhāgavata 3.11.8 (ते द्वे मुहूर्तः: two nadika, corpus/sources/bhagavata-3-11.json) + owner 2026-11-09T21:18Z",
    K7: "K7: SS 1.11-12 (6 prana a vinadi, 60 vinadi a nadika, 60 nadika the ahoratra); kala-dvara.js",
    K8: "K8: decision P1 (vipala = 1/60 pala, standard, no local text; time-units.json); kala-dvara.js",
    K9: "K9: owner 2026-11-09T20:36Z (the nava digits)",
    G2: "G2: owner 2026-11-09T21:23Z (हर ग्रह की घड़ी) and 21:18Z (एक ही)",
  });
  const YAMA_WORDS = "प्रहरः षड्यामः सप्त वा नृणाम् (Bhāgavata 3.11.8: a yāma of men is six or seven nāḍikā): printed as the text's words; no number is taken from them";

  /** The one cut of a cycle's fraction r: K2, K4, K5, K7, K8, K9; with opts.graha also G2's rāśi and nakṣatra (of opts.place, else r). */
  function vibhaga(x, opts) {
    const r = fraction(x), c = (n) => Number(cut(r, n));
    const nava = navaDigits(r), g24 = c(24), from = 12 * nava[0] + 4 * nava[1] + nava[2];
    const out = {
      r,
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
      const p = opts.place === undefined ? r : fraction(opts.place, "place"), same = p.num === r.num && p.den === r.den;
      const pc = (n) => Number(cut(p, n)), of = same ? "p = r (the body stood at Mesha 0 at the epoch)" : "p = the place's fraction of the circle from Mesha 0";
      out.rashi = V(pc(12), `rashi = floor(12 p), 0 = Mesha; ${of}`, PRAMANA.G2, SOURCE.G2);
      out.nakshatra = V(pc(27), `nakshatra = floor(27 p), 0 = Ashvini; ${of}`, PRAMANA.G2, SOURCE.G2);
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
