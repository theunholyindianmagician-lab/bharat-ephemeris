/* bhugola.js — भूगोल, the place in Vedic units (palabha, deshantara) and how it is measured (Phase B, STEP 2a).
 * प्रमाण: पाठ (SS 1.59-65, 2.28, 2.60-63, 3.8, 3.12b-17a, 3.20b-22a) · गणित · दृक् (measured shadow, eclipse contact, madhyahna) ·
 * स्वामी-परम्परा (Pardeep Sehrawat): BHUGOLA (2-rajata-decisions.md:71, K2) and B10 (the place's shesha digits by K9)
 *
 * A place in the core is (palabha p, deshantara d):
 *   p  the equinoctial noon shadow of the 12-angula shanku, displayed in angula·vyangula·prativyangula (60ths)
 *   d  the east-west distance along the place's own parallel from the Lanka-Ujjayini line (SS 1.62), east positive, in yojana
 *      and as time in nadi·vinadi·prana (ghati·pala, with vipala beside)
 * Earth: diameter 1600 yojana; PARIDHI_SQ = 10 x 1600^2 = 25,600,000 (SS 1.59, ED:983).
 * Sine table: R = 3438 and the 24 jyas (sphuta.js, ss-udaya.js). No foreign trigonometric function, no circle ratio, and no
 * degree parameter anywhere in this module; cited coordinates enter only through the aside (yantra/bhugola-aside.js).
 * Every served value is {value, sutra, pramana, source} with ASCII digits.
 * Browser: window.Bhugola (needs Sphuta, SSUdaya, SSChaya, KalaVibhaga); node: module.exports.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./sphuta.js"), require("./ss-udaya.js"), require("./ss-chaya.js"), require("./kala-vibhaga.js"));
  } else {
    root.Bhugola = factory(root.Sphuta, root.SSUdaya, root.SSChaya, root.KalaVibhaga);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function bhugolaOf(S, U, C, KV) {
  "use strict";

  const R = S.R;                      // 3438 (SS 2.22)
  const SHANKU = 12;                  // 12-angula gnomon (SS 3.1-2)
  const BHU_VYASA = 1600n;            // Earth diameter in yojana (SS 1.59)
  const PARIDHI_SQ = 10n * BHU_VYASA * BHU_VYASA; // 25,600,000n (SS 1.59, dasha-karani)
  const PARIDHI = Math.sqrt(Number(PARIDHI_SQ));  // 5059.644256269407 yojana

  const isqrt = (n) => {
    if (n < 2n) return n;
    let x = n, y = (x + 1n) / 2n;
    while (y < x) { x = y; y = (x + n / x) / 2n; }
    return x;
  };
  const SQRT_SCALE = 10n ** 12n;
  const PARIDHI_Q = KV.q({ num: isqrt(PARIDHI_SQ * SQRT_SCALE * SQRT_SCALE), den: SQRT_SCALE });

  const SVAMI = "स्वामी-परम्परा (Pardeep Sehrawat)";
  const PRAMANA = Object.freeze({
    B1: "पाठ + गणित",
    B2: "पाठ",
    B3: "पाठ",
    B4: "पाठ + गणित",
    B5: "पाठ + दृक्",
    B6: "पाठ + दृक्",
    B7: "गणित + दृक्",
    B8: "पाठ",
    B9: "पाठ + गणित",
    B10: `पाठ + ${SVAMI}`,
  });
  const SOURCE = Object.freeze({
    B1: "B1: SS 1.59 (ED:983): diameter = 1600 yojana, paridhi^2 = 10 x 1600^2 = 25,600,000",
    B2: "B2: SS 3.13b-14a (ED:2137-2150); ss-chaya.js akshaOfPalabha",
    B3: "B3: SS 1.60 (ED:994): spashta-paridhi = paridhi x lambajya / R",
    B4: "B4: SS 1.60-61 (ED:994-1006): deshantara nadi = d x 60 / localCircumference; graha correction = -bhukti x d / localCircumference",
    B5: "B5: SS 3.12b-13a (equinoctial noon shadow) and SS 3.14b-17a (any noon shadow + kranti in kala)",
    B6: "B6: SS 1.63-65 (ED:1029-1051): lunar eclipse contact seen later than Ujjayini is east (+), earlier is west (-)",
    B7: "B7: madhyahna midpoint method: observed noon = (sunrise + sunset) / 2 so cara cancels; Delta = computed Ujjayini noon - observed noon",
    B8: "B8: SS 2.60-63: kujya = krantijya x p / 12; carajya = kujya x R / dyujya; cara in asu = arc(carajya)",
    B9: "B9: sunrise difference from Ujjayini = (cara_Uj - cara_place) - d (east rises earlier)",
    B10: "B10: palabha in angula·vyangula·prativyangula (60ths); deshantara in yojana and ghati·pala·vipala; shesha digits of |d|/60 by K9 (owner 2026-11-09T20:55Z)",
  });

  const V = (value, sutra, pramana, source, extra) => Object.freeze({ value, sutra, pramana, source, ...(extra || {}) });
  const fin = (x, what) => {
    if (typeof x !== "number" || !Number.isFinite(x)) throw new TypeError(`bhugola: ${what} must be a finite number`);
    return x;
  };
  const nonNeg = (x, what) => {
    const v = fin(x, what);
    if (v < 0) throw new RangeError(`bhugola: ${what} must be >= 0`);
    return v;
  };
  const pad2 = (n) => String(n).padStart(2, "0");

  // ── B10 formatters ─────────────────────────────────────────────────────────────────────────────────────────────────────
  /** Palabha in angula·vyangula·prativyangula (60ths of the 12-angula shanku). */
  function formatPalabha(palabhaAngula) {
    const sign = palabhaAngula < 0 ? "-" : "";
    const absP = Math.abs(fin(palabhaAngula, "palabha"));
    let angula = Math.floor(absP);
    const remV = (absP - angula) * 60;
    let vyangula = Math.floor(remV);
    const pratiExact = (remV - vyangula) * 60;
    let prativyangula = Math.round(pratiExact);
    if (prativyangula >= 60) { prativyangula -= 60; vyangula += 1; }
    if (vyangula >= 60) { vyangula -= 60; angula += 1; }
    return Object.freeze({
      angula: sign ? -angula : angula,
      vyangula,
      prativyangula,
      prativyangulaExact: pratiExact,
      formatted: `${sign}${angula}·${pad2(vyangula)}·${pad2(prativyangula)}`,
    });
  }

  /** Deshantara time (in nadi / ghati, east +) formatted in ghati·pala·vipala and nadi·vinadi·prana. */
  function formatDeshantaraTime(nadi) {
    const v = fin(nadi, "deshantara nadi");
    const sign = v > 0 ? "+" : v < 0 ? "-" : "";
    const absN = Math.abs(v);
    let ghati = Math.floor(absN);
    const remP = (absN - ghati) * 60;
    let pala = Math.floor(remP);
    const vipalaExact = (remP - pala) * 60;
    let vipala = Math.round(vipalaExact);
    if (vipala >= 60) { vipala -= 60; pala += 1; }
    if (pala >= 60) { pala -= 60; ghati += 1; }
    const pranaExact = (remP - Math.floor(remP)) * 6;
    const prana = Math.min(5, Math.floor(pranaExact + 1e-12));
    return Object.freeze({
      sign: v === 0 ? 0 : v > 0 ? 1 : -1,
      nadi: v,
      ghati,
      vinadi: pala,
      pala,
      prana,
      vipala,
      vipalaExact,
      formatted: `${sign}${ghati}·${pad2(pala)}·${pad2(vipala)}`,
      nadiFormatted: `${sign}${ghati} nadi ${pad2(pala)} vinadi ${prana} prana`,
    });
  }

  /** B10: Shesha digits of |d|/60 day by K9 (kala-vibhaga.js). */
  function sheshaDigitsOfNadi(nadi) {
    const absN = Math.abs(fin(nadi, "deshantara nadi"));
    const dayPart = (absN / 60) % 1;
    const r = dayPart === 0 ? KV.q(0n) : KV.fraction(dayPart, "|d|/60");
    const cut = KV.vibhaga(r);
    return Object.freeze({
      r,
      digits: cut.nava.value,
      check: cut.nava.check,
      cut,
    });
  }

  // ── B1, B2, B3, B4: the Vedic place from palabha and deshantara ────────────────────────────────────────────────────────
  /** B2 + B3: akshakarna, akshajya, lambajya, aksha/lamba in arcminutes (kala), and local circumference in yojana. */
  function parallelOfPalabha(palabhaAngula) {
    const p = nonNeg(palabhaAngula, "palabha");
    const akshakarna = Math.sqrt(SHANKU * SHANKU + p * p);
    const akshajya = (R * p) / akshakarna;
    const lambajya = (SHANKU * R) / akshakarna;
    const akshaArcmin = S.arcminOfJya(Math.min(R, Math.abs(akshajya)));
    const lambaArcmin = S.arcminOfJya(Math.min(R, lambajya));
    const localCircumference = (PARIDHI * lambajya) / R;
    const yojanaPerGhati = localCircumference / 60;
    return Object.freeze({
      palabha: p,
      akshakarna,
      akshajya,
      lambajya,
      akshaArcmin,
      lambaArcmin,
      localCircumference,
      yojanaPerGhati,
    });
  }

  /** B4: Deshantara in nadi from east-west yojana along the place's parallel (east +). */
  function deshantaraNadi(deshantaraYojana, palabhaAngula) {
    const d = fin(deshantaraYojana, "deshantara yojana");
    const par = parallelOfPalabha(palabhaAngula);
    return (d * 60) / par.localCircumference;
  }

  /** B4 inverse: East-west yojana along the place's parallel from deshantara in nadi (east +). */
  function deshantaraYojana(nadi, palabhaAngula) {
    const n = fin(nadi, "deshantara nadi");
    const par = parallelOfPalabha(palabhaAngula);
    return (n * par.localCircumference) / 60;
  }

  /** B4: Graha deshantara correction in kala (arcminutes), subtracted in the east and added in the west (SS 1.61). */
  function grahaDeshantaraKala(bhuktiKala, deshantaraYojanaVal, palabhaAngula) {
    const b = fin(bhuktiKala, "bhukti kala"), d = fin(deshantaraYojanaVal, "deshantara yojana");
    const par = parallelOfPalabha(palabhaAngula);
    return (-b * d) / par.localCircumference;
  }

  // ── B5: Palabha measured from a noon shadow ────────────────────────────────────────────────────────────────────────────
  /** Forward noon shadow (angula) and direction ("N" or "S") of the 12-angula shanku from palabha and krantiArcmin (SS 3.20b-22a). */
  function noonShadowOfPalabha(palabhaAngula, krantiArcmin = 0) {
    const par = parallelOfPalabha(palabhaAngula);
    const kr = fin(krantiArcmin, "krantiArcmin");
    const nataArcmin = kr - par.akshaArcmin; // north of zenith +, so shadow points S when nataArcmin > 0, N when < 0
    const dir = nataArcmin > 0 ? "S" : "N";
    const natajya = S.jyaOfArcmin(Math.min(5400, Math.abs(nataArcmin)));
    const kotijya = Math.sqrt(Math.max(0, R * R - natajya * natajya));
    const chaya = (SHANKU * natajya) / kotijya;
    const karna = (SHANKU * R) / kotijya;
    return Object.freeze({ chaya, dir, karna, natajya, nataArcmin, krantiArcmin: kr });
  }

  /** B5: Palabha measured from the equinoctial noon shadow (SS 3.12b-13a), or from any noon shadow + krantiArcmin (SS 3.14b-17a).
   *  Accepts either palabhaFromShadow(chayaAngula, opts) or a vedha record { shadowAngula | shadow_angula, dir, krantiArcmin }. */
  function palabhaFromShadow(input, opts) {
    const rec = input && typeof input === "object" ? input : { shadowAngula: input, ...(opts || {}) };
    const raw = rec.shadowAngula !== undefined ? rec.shadowAngula : rec.shadow_angula !== undefined ? rec.shadow_angula : rec.chaya;
    const chaya = nonNeg(Number(raw), "noon shadow (angula)");
    const hasKranti = rec.krantiArcmin !== undefined || rec.krantijya !== undefined;
    let p, krantiArcmin = 0, dir = rec.dir || "N", method;
    if (!hasKranti || (rec.krantiArcmin === 0 && (rec.dir === undefined || rec.dir === "N"))) {
      if (rec.dir === "S") throw new RangeError("bhugola: an equinoctial shadow at a northern place points N, not S");
      p = chaya;
      method = "equinoctial noon shadow: palabha = chaya directly (SS 3.12b-13a)";
    } else {
      krantiArcmin = rec.krantiArcmin !== undefined
        ? fin(rec.krantiArcmin, "krantiArcmin")
        : Math.sign(rec.krantijya) * S.arcminOfJya(Math.min(R, Math.abs(fin(rec.krantijya, "krantijya"))));
      const n = C.nataOfNoonShadow(chaya, dir);
      const akshaArcmin = krantiArcmin - n.nataArcmin;
      if (akshaArcmin < 0) throw new RangeError("bhugola: shadow and kranti place the observer south of the equator");
      const akshajya = S.jyaOfArcmin(Math.min(5400, akshaArcmin));
      const lambajya = Math.sqrt(Math.max(0, R * R - akshajya * akshajya));
      p = (SHANKU * akshajya) / lambajya;
      method = "any-day noon shadow + kranti in kala: nata = arc(R chaya / karna); aksha = kranti - nata; palabha = 12 jya(aksha) / sqrt(R^2 - jya(aksha)^2) (SS 3.14b-17a)";
    }
    const par = parallelOfPalabha(p);
    const fmt = formatPalabha(p);
    return Object.freeze({
      palabha: V(p, method, PRAMANA.B5, SOURCE.B5, { display: fmt }),
      parallel: par,
      input: Object.freeze({ chayaAngula: chaya, dir, krantiArcmin }),
    });
  }

  // ── B6: Deshantara measured from a lunar eclipse ───────────────────────────────────────────────────────────────────────
  /** B6: Deshantara from a lunar eclipse contact seen against Ujjayini's computed instant (SS 1.63-65).
   *  Supports (seenNadi, ujjayiniNadi, palabhaAngula) or record objects ({ contactNadi, palabha }, { contactNadi }). */
  function deshantaraFromGrahana(seenOrRec, ujjayiniOrRec, palabhaOpt) {
    let seenNadi, ujjNadi, localCirc, p = null;
    if (seenOrRec && typeof seenOrRec === "object") {
      seenNadi = fin(Number(seenOrRec.contactNadi ?? seenOrRec.contact_nadi ?? seenOrRec.timeNadi), "seen contact nadi");
      ujjNadi = fin(Number(ujjayiniOrRec.contactNadi ?? ujjayiniOrRec.contact_nadi ?? ujjayiniOrRec.timeNadi), "Ujjayini contact nadi");
      if (seenOrRec.localCircumferenceYojana !== undefined || seenOrRec.local_circumference_yojana !== undefined) {
        localCirc = nonNeg(Number(seenOrRec.localCircumferenceYojana ?? seenOrRec.local_circumference_yojana), "local circumference");
      } else {
        p = nonNeg(Number(seenOrRec.palabha ?? seenOrRec.palabhaAngula ?? seenOrRec.palabha_angula), "palabha");
        localCirc = parallelOfPalabha(p).localCircumference;
      }
    } else {
      seenNadi = fin(seenOrRec, "seen contact nadi");
      ujjNadi = fin(ujjayiniOrRec, "Ujjayini contact nadi");
      p = nonNeg(palabhaOpt, "palabha");
      localCirc = parallelOfPalabha(p).localCircumference;
    }
    const deltaNadi = seenNadi - ujjNadi; // seen later => east (+)
    const yojana = (deltaNadi * localCirc) / 60;
    const direction = deltaNadi > 0 ? "east" : deltaNadi < 0 ? "west" : "meridian";
    return Object.freeze({
      yojana: V(yojana, "delta_nadi = seen_nadi - ujjayini_nadi (seen later = east +); d_yojana = delta_nadi x localCircumference / 60", PRAMANA.B6, SOURCE.B6, { direction }),
      nadi: V(deltaNadi, "delta_nadi = seen_nadi - ujjayini_nadi", PRAMANA.B6, SOURCE.B6, { display: formatDeshantaraTime(deltaNadi) }),
      localCircumference: localCirc,
      palabha: p,
      direction,
    });
  }

  // ── B7: Deshantara measured by madhyahna midpoint ──────────────────────────────────────────────────────────────────────
  /** B7: Deshantara from observed sunrise and sunset against Ujjayini's computed noon (midpoint cancels cara).
   *  Inputs { sunrise, sunset, ujjayiniNoon, palabha, unit }: default unit is 'days' (e.g. JD or civil day fraction: x 60 -> nadi);
   *  pass unit: 'nadi' if sunrise, sunset and ujjayiniNoon are already in nadi on the same clock. */
  function deshantaraFromMadhyahna(opts) {
    if (!opts || typeof opts !== "object") throw new TypeError("bhugola: deshantaraFromMadhyahna expects { sunrise, sunset, ujjayiniNoon, palabha }");
    const rise = fin(opts.sunrise, "observed sunrise");
    const set = fin(opts.sunset, "observed sunset");
    if (!(set > rise)) throw new RangeError("bhugola: sunset must follow sunrise");
    const ujjNoon = fin(opts.ujjayiniNoon, "computed Ujjayini noon");
    const p = nonNeg(opts.palabha, "palabha");
    const observedNoon = (rise + set) / 2;
    const scale = opts.unit === "nadi" ? 1 : 60; // 1 day = 60 nadi
    const deltaNadi = (ujjNoon - observedNoon) * scale; // east culminates earlier => ujjNoon > observedNoon => east (+)
    const par = parallelOfPalabha(p);
    const yojana = (deltaNadi * par.localCircumference) / 60;
    const direction = deltaNadi > 0 ? "east" : deltaNadi < 0 ? "west" : "meridian";
    return Object.freeze({
      observedNoon,
      yojana: V(yojana, "observed_noon = (sunrise + sunset) / 2; delta_nadi = (ujjayini_noon - observed_noon) x 60; d_yojana = delta_nadi x localCircumference / 60", PRAMANA.B7, SOURCE.B7, { direction }),
      nadi: V(deltaNadi, "delta_nadi = (ujjayini_noon - (sunrise + sunset) / 2) x 60 (cara cancels at the midpoint)", PRAMANA.B7, SOURCE.B7, { display: formatDeshantaraTime(deltaNadi) }),
      localCircumference: par.localCircumference,
      direction,
    });
  }

  // ── B8, B9: Cara and sunrise difference from Ujjayini ──────────────────────────────────────────────────────────────────
  /** B8: Cara (ascensional difference) from palabha and krantijya (signed R-sine of declination, |krantijya| <= 1397). */
  function cara(palabhaAngula, krantijya = 0) {
    const p = nonNeg(palabhaAngula, "palabha"), kj = fin(krantijya, "krantijya");
    const kujya = (kj * p) / SHANKU;
    const dyujya = U.dyujya(kj);
    const carajya = (kujya * R) / dyujya;
    const caraAsus = Math.sign(carajya) * S.arcminOfJya(Math.min(R, Math.abs(carajya)));
    const caraNadi = caraAsus / 360;
    return Object.freeze({ kujya, dyujya, carajya, asus: caraAsus, pala: caraAsus / 6, nadi: caraNadi });
  }

  /** B9: Sunrise difference from Ujjayini in nadi: (cara_Uj - cara_place) - d_nadi, so an eastern place rises earlier (< 0). */
  function sunriseDifference(palabhaPlace, deshantaraNadiVal, palabhaUjjayini, krantijya = 0) {
    const cPlace = cara(palabhaPlace, krantijya);
    const cUj = cara(palabhaUjjayini, krantijya);
    const d = fin(deshantaraNadiVal, "deshantara nadi");
    const diffNadi = (cUj.nadi - cPlace.nadi) - d;
    return Object.freeze({
      nadi: diffNadi,
      pala: diffNadi * 60,
      asus: diffNadi * 360,
      caraPlaceNadi: cPlace.nadi,
      caraUjjayiniNadi: cUj.nadi,
      deshantaraNadi: d,
    });
  }

  // ── Complete Vedic place record (B1..B10, every field wrapped with sutra, pramana, source) ────────────────────────────
  function sthanaFromVedic(palabhaAngula, deshantaraYojanaVal = 0, opts) {
    const o = opts || {};
    const par = parallelOfPalabha(palabhaAngula);
    const dYoj = fin(deshantaraYojanaVal, "deshantara yojana");
    const dNadi = (dYoj * 60) / par.localCircumference;
    const pDisp = formatPalabha(par.palabha);
    const dDisp = formatDeshantaraTime(dNadi);
    const shesha = sheshaDigitsOfNadi(dNadi);
    const kj = o.krantijya !== undefined ? fin(o.krantijya, "krantijya") : 0;
    const cNow = cara(par.palabha, kj);
    const cUttara = cara(par.palabha, U.PARAMA);
    const khandas = (() => {
      const k = [30, 60, 90].map((l) => U.caraAsus(l, par.palabha));
      return Object.freeze([k[0], k[1] - k[0], k[2] - k[1]]);
    })();
    const hasUj = o.ujjayiniPalabha !== undefined;
    const riseEq = hasUj ? sunriseDifference(par.palabha, dNadi, o.ujjayiniPalabha, 0) : null;
    const riseNow = hasUj ? sunriseDifference(par.palabha, dNadi, o.ujjayiniPalabha, kj) : null;
    const riseSolstice = hasUj ? sunriseDifference(par.palabha, dNadi, o.ujjayiniPalabha, U.PARAMA) : null;

    return Object.freeze({
      bhuParidhi: V(Object.freeze({ vyasaYojana: BHU_VYASA, paridhiSq: PARIDHI_SQ, paridhiYojana: PARIDHI, paridhiExact: PARIDHI_Q }),
        "paridhi^2 = 10 x 1600^2 = 25,600,000; paridhi = sqrt(25,600,000) = 5059.6443 yojana", PRAMANA.B1, SOURCE.B1),
      palabha: V(Object.freeze({ angula: par.palabha, ...pDisp }),
        "equinoctial noon shadow of the 12-angula shanku, in angula·vyangula·prativyangula (60ths)", PRAMANA.B2, SOURCE.B2),
      aksha: V(Object.freeze({ akshakarna: par.akshakarna, akshajya: par.akshajya, lambajya: par.lambajya, akshaArcmin: par.akshaArcmin, lambaArcmin: par.lambaArcmin }),
        "akshakarna k = sqrt(144 + p^2); akshajya = R p / k; lambajya = 12 R / k (R = 3438)", PRAMANA.B2, SOURCE.B2),
      localCircumference: V(Object.freeze({ yojana: par.localCircumference, yojanaPerGhati: par.yojanaPerGhati }),
        "localCircumference = PARIDHI x lambajya / R; 1 ghati along the parallel = localCircumference / 60 yojana", PRAMANA.B3, SOURCE.B3),
      deshantara: V(Object.freeze({ yojana: dYoj, ...dDisp, direction: dNadi > 0 ? "east" : dNadi < 0 ? "west" : "meridian" }),
        "deshantara nadi = d_yojana x 60 / localCircumference (east +, west - from the Lanka-Ujjayini line)", PRAMANA.B4, SOURCE.B4),
      cara: V(Object.freeze({ krantijya: kj, current: cNow, paramaUttara: cUttara, caraKhandasAsus: khandas, rashiRisingsAsus: Object.freeze(U.risings(par.palabha)) }),
        "kujya = krantijya x p / 12; carajya = kujya x R / dyujya; cara in asus = arc(carajya)", PRAMANA.B8, SOURCE.B8),
      sunriseDifference: riseNow === null
        ? null
        : V(Object.freeze({ equinoxNadi: riseEq.nadi, currentNadi: riseNow.nadi, uttarayanaMaxNadi: riseSolstice.nadi, currentPala: riseNow.pala, equinoxPala: riseEq.pala, uttarayanaMaxPala: riseSolstice.pala }),
            "Delta_sunrise = (cara_Ujjayini - cara_place) - d_nadi (negative = rises earlier than Ujjayini)", PRAMANA.B9, SOURCE.B9),
      shesha: V(Object.freeze({ r: shesha.r, digits: shesha.digits, check: shesha.check }),
        "r = (|d_nadi| / 60) mod 1; d_k = floor(k r_(k-1)), r_k = k r_(k-1) - d_k for k = 2..9 (K9)", PRAMANA.B10, SOURCE.B10),
    });
  }

  return Object.freeze({
    R,
    SHANKU,
    BHU_VYASA,
    PARIDHI_SQ,
    PARIDHI,
    PARIDHI_Q,
    PRAMANA,
    SOURCE,
    formatPalabha,
    formatDeshantaraTime,
    sheshaDigitsOfNadi,
    parallelOfPalabha,
    deshantaraNadi,
    deshantaraYojana,
    grahaDeshantaraKala,
    noonShadowOfPalabha,
    palabhaFromShadow,
    deshantaraFromGrahana,
    deshantaraFromMadhyahna,
    cara,
    sunriseDifference,
    sthanaFromVedic,
  });
});
