/* ss-chakra.js — चक्र: the cycles of the Sūrya-Siddhānta's own events — every yuti and every pāta-gate of its true places —
 * प्रमाण: पाठ SS (the wheel's divisions as the text states them) · गणित
 * read from its integers (1.29-1.44) and its own equations (2.38-2.42). [discovery: स्वामी-परम्परा (Pardeep Sehrawat), 2026-10-28; not in the text]
 *
 * A pair's yutis come back after n of them, shifted by the mean drift: the polygon (n from the convergents of the mean step).
 * The true places scatter that return. What the scatter hangs on is the element that decides the yuti:
 *   with the Sūrya     manda alone. At the yuti the planet is with the Sun or opposite it, so its śīghra kendra is 0° or 180°
 *                      and its śīghra phala is 0. For Budha and Śukra the śīghra slope at the yuti enters the weights.
 *   with the Candra    the planet's śīghra and the two mandas, on independent phases (the Moon has no śīghra).
 *   two outer grahas   manda and śīghra, each riding one phase: one longitude and one Sun at the yuti.
 *   Budha or Śukra with an outer graha
 *                      the elongation. Near retrogression the difference crosses a level three times; the yuti of a cycle is
 *                      the first crossing. Its offset from the mean Sūrya–outer yuti is one curve δ(φ) of the inner graha's
 *                      śīghra kendra φ.
 *   Budha with Śukra   no cycle of its own: both geocentric means are the Sun's. Only the Sūrya–Budha–Śukra locks close it.
 *   pāta               the gate: an eclipse needs the Sun at Rāhu or Ketu, a transit needs Budha or Śukra at its pāta.
 *
 * One rule for all: the scatter of the return is the spread, over the deciding phase, of the change in the yuti's place when
 * that phase slips by one polygon. It is read on the text's own curves (manda 2.39, śīghra 2.40-2.42), with no series and no
 * trigonometry beyond the text's sine. Phases tied by the yuti add as one curve; free phases add in quadrature.
 * Weights: a yuti of a (faster) and b lands at L₀ + (nₐ·F_b − n_b·Fₐ)/(nₐ − n_b), with F = true − mean and n the geocentric
 * mean motions.
 * Browser: window.SSChakra (needs Sphuta, SSGraha, SSGrahana); node: module.exports.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./sphuta.js"), require("./ss-graha.js"), require("./ss-grahana.js"));
  else root.SSChakra = factory(root.Sphuta, root.SSGraha, root.SSGrahana);
})(typeof globalThis !== "undefined" ? globalThis : this, function (S, G, H) {
  "use strict";
  const C = Number(S.YUGA_DAYS), KALPA = 1000 * C;
  const mod = (a, m) => ((a % m) + m) % m, w180 = (x) => mod(x + 180, 360) - 180;
  const REV = Object.freeze({ sun: 4320000, moon: 57753336, moonApogee: 488203, node: -232238,
    mars: 2296832, mercury: 17937060, jupiter: 364220, venus: 7022376, saturn: 146568 });                       // 1.29-1.33
  const APSIS_KALPA = Object.freeze({ sun: 387, mars: 204, mercury: 368, jupiter: 900, venus: 535, saturn: 39 });   // 1.41-1.42
  const PAIR = Object.freeze({ sun: [14, 13 + 40 / 60], moon: [32, 31 + 40 / 60] });                                // 2.34-2.35
  const INNER = (k) => k === "mercury" || k === "venus", OUTER = (k) => k === "mars" || k === "jupiter" || k === "saturn";
  /** the text's mean motions, degrees a civil day */
  const rate = (k) => 360 * REV[k] / C;
  const apsisRate = (k) => (k === "moon" ? rate("moonApogee") : 360 * APSIS_KALPA[k] / KALPA);
  /** geocentric mean motion: Budha's and Śukra's mean is the Sun's (1.29-1.32: their bhagaṇas are the śīghroccas) */
  const geo = (k) => (INNER(k) ? rate("sun") : rate(k));
  const mandaPair = (k) => PAIR[k] || G.PLANETS[k].manda, sighraPair = (k) => G.PLANETS[k].sighra;
  const E = (k, kendra) => G.manda(kendra, mandaPair(k)).degrees;                 // kendra = ucca − planet (2.29, 2.39)
  const Sg = (k, kendra) => G.sighra(kendra, sighraPair(k)).degrees;              // kendra = śīghrocca − planet (2.40-2.42)
  const meanPlaces = (t) => G.meanPlaces(t);
  const apsisAt = (k, t) => (k === "sun" || k === "moon" ? null : meanPlaces(t)[k].mandocca);

  // ── the mean cycle of a pair, from the integers ──────────────────────────────────────────────────────────────────
  /** kind: "yuti" (default) | "pratiyuti" (with the Sun, outer) | "antar" | "bahir" (Budha/Śukra with the Sun). Returns the days
   *  between yutis, the mean step of the yuti's place and the class (the element that decides). Budha–Śukra: null. */
  function meanCycle(a, b, kind) {
    if (b === "sun" && a === "moon") return { days: 360 / (rate("moon") - rate("sun")), step: mod(360 * rate("sun") / (rate("moon") - rate("sun")), 360), cls: "candra-surya" };
    if (b === "sun" && INNER(a)) { const d = 360 / (rate(a) - rate("sun")); return { days: d, step: mod(rate("sun") * d, 360), cls: "surya" }; }
    if (b === "sun" && OUTER(a)) { const d = 360 / (rate("sun") - rate(a)); return { days: d, step: mod(rate(a) * d, 360), cls: "surya" }; }
    if (a === "moon") { const d = 360 / (rate("moon") - geo(b)); return { days: d, step: mod(geo(b) * d, 360), cls: "candra" }; }
    if (INNER(a) && INNER(b)) return null;
    if (INNER(a) || INNER(b)) { const O = INNER(a) ? b : a, d = 360 / (rate("sun") - rate(O)); return { days: d, step: mod(rate(O) * d, 360), cls: "elongation" }; }
    const [f, s] = rate(a) > rate(b) ? [a, b] : [b, a], d = 360 / (rate(f) - rate(s));
    return { days: d, step: mod(rate(s) * d, 360), cls: "outer" };
  }
  /** the polygons: convergents n of step/360 (n ≤ max), each with its years and its mean drift (exact, from the integers) */
  function polygons(a, b, kind, max = 250) {
    const m = meanCycle(a, b, kind); if (!m) return null;
    const x = m.step / 360, out = []; let [h0, h1, k0, k1, y] = [0, 1, 1, 0, x];
    for (let i = 0; i < 14; i++) { const q = Math.floor(y); [h0, h1] = [h1, q * h1 + h0]; [k0, k1] = [k1, q * k1 + k0]; if (k1 >= 2 && k1 <= max) out.push(k1); if (y - q < 1e-12) break; y = 1 / (y - q); }
    return [...new Set(out)].map((n) => ({ n, days: n * m.days, years: n * m.days * REV.sun / C, drift: w180(n * m.step) }));
  }

  // ── the rule ───────────────────────────────────────────────────────────────────────────────────────────────────
  const N = 720;
  /** rms over x ∈ [0, 360) of Σ c·[f(x + φ + slip) − f(x + φ)]: terms tied to one phase */
  function spread(terms) {
    let s = 0, s2 = 0;
    for (let i = 0; i < N; i++) { const x = 360 * i / N; let v = 0; for (const t of terms) v += t.c * (t.f(x + t.phase + t.slip) - t.f(x + t.phase)); s += v; s2 += v * v; }
    return Math.sqrt(Math.max(0, s2 / N - (s / N) ** 2));
  }
  const quad = (...xs) => Math.sqrt(xs.reduce((s, x) => s + x * x, 0));
  /** the elongation curve: the offset δ(φ) of the cycle's first yuti of inner graha I with outer graha O from the mean Sūrya–O
   *  yuti, φ = I's śīghra kendra at that mean yuti: τ the first root of ν·τ − S_O(ν·τ) + ε_I(φ + ω·τ) = 0, δ = n_O·τ + S_O(ν·τ). */
  function elongationOffset(I, O, phi) {
    const nu = rate("sun") - rate(O), om = rate(I) - rate("sun"), F = (tau) => nu * tau - Sg(O, nu * tau) + Sg(I, phi + om * tau);
    const W = 80 / nu; let t = -W;
    if (F(t) >= 0) return null;
    for (; t < W; t += 0.25) if (F(t + 0.25) >= 0) { let lo = t, hi = t + 0.25; for (let i = 0; i < 44; i++) { const m = (lo + hi) / 2; if (F(m) >= 0) hi = m; else lo = m; } const tau = (lo + hi) / 2; return rate(O) * tau + Sg(O, nu * tau); }
    return null;
  }
  /** The scatter (degrees, rms) of the polygon's return, by the rule, with the part each element contributes.
   *  a, b as in meanCycle (with the Sun: b = "sun"). `n` events; `t` an epoch for the apsides (civil days; default 1872000). */
  function closure(a, b, n, kind, t = 1872000) {
    const m = meanCycle(a, b, kind); if (!m) return null;
    const T = n * m.days, ap = (k) => (k === "sun" ? G.kalpaDeg(BigInt(APSIS_KALPA.sun), S.spandasOfDays(t), false) : apsisAt(k, t));
    const slipK = (k, nk) => mod((apsisRate(k) - nk) * T, 360);               // the manda kendra (ucca − mean) slips
    const fE = (k) => (x) => E(k, x), fS = (k) => (x) => Sg(k, x);
    const off = kind === "pratiyuti" ? 180 : 0;
    if (m.cls === "candra-surya") {                                             // two free phases
      const nm = rate("moon"), ns = rate("sun"), cM = -ns / (nm - ns), cS = nm / (nm - ns);
      const moon = spread([{ c: cM, f: fE("moon"), phase: 0, slip: slipK("moon", nm) }]), sun = spread([{ c: cS, f: fE("sun"), phase: 0, slip: slipK("sun", ns) }]);
      return { cls: m.cls, element: "manda", rule: quad(moon, sun), parts: { mandaMoon: moon, mandaSun: sun } };
    }
    if (m.cls === "surya") {                                                    // manda, tied to one phase
      const ns = rate("sun");
      let cP, cS, phase;
      if (INNER(a)) {
        const q = ns / (rate(a) - ns), r = (sighraPair(a)[0] + sighraPair(a)[1]) / 2 / 360, g = kind === "antar" ? -r / (1 - r) : r / (1 + r);
        cS = 1 + q / g; cP = q * (1 - 1 / g); phase = ap(a) - ap("sun");          // both kendras ride the Sun's mean
        const v = spread([{ c: cS, f: fE("sun"), phase: 0, slip: slipK("sun", ns) }, { c: cP, f: fE(a), phase, slip: slipK(a, ns) }]);
        return { cls: m.cls, element: "manda (śīghra slope at the yuti)", rule: v, parts: { manda: v } };
      }
      const np = rate(a); cS = -np / (ns - np); cP = ns / (ns - np); phase = ap(a) - ap("sun") + off;
      const v = spread([{ c: cS, f: fE("sun"), phase: 0, slip: slipK("sun", ns) }, { c: cP, f: fE(a), phase, slip: slipK(a, np) }]);
      return { cls: m.cls, element: "manda", rule: v, parts: { manda: v } };
    }
    if (m.cls === "candra") {                                                   // three free phases
      const nm = rate("moon"), nb = geo(b), cM = -nb / (nm - nb), cP = nm / (nm - nb);
      const sigSlip = INNER(b) ? mod((rate(b) - rate("sun")) * T, 360) : mod((rate("sun") - rate(b)) * T, 360);
      const moon = spread([{ c: cM, f: fE("moon"), phase: 0, slip: slipK("moon", nm) }]);
      const manda = spread([{ c: cP, f: fE(b), phase: 0, slip: slipK(b, nb) }]), sighra = spread([{ c: cP, f: fS(b), phase: 0, slip: sigSlip }]);
      return { cls: m.cls, element: "śīghra", rule: quad(moon, manda, sighra), parts: { mandaMoon: moon, manda, sighra } };
    }
    if (m.cls === "outer") {                                                    // both, each on one phase
      const [f, s] = rate(a) > rate(b) ? [a, b] : [b, a], nf = rate(f), nsl = rate(s), cF = -nsl / (nf - nsl), cS = nf / (nf - nsl);
      const manda = spread([{ c: cF, f: fE(f), phase: 0, slip: slipK(f, nf) }, { c: cS, f: fE(s), phase: ap(s) - ap(f), slip: slipK(s, nsl) }]);
      const sighra = spread([{ c: cF, f: fS(f), phase: 0, slip: mod((rate("sun") - nf) * T, 360) }, { c: cS, f: fS(s), phase: 0, slip: mod((rate("sun") - nsl) * T, 360) }]);
      return { cls: m.cls, element: "manda + śīghra", rule: quad(manda, sighra), parts: { manda, sighra } };
    }
    // the elongation: Budha or Śukra with an outer graha
    const I = INNER(a) ? a : b, O = INNER(a) ? b : a, nO = rate(O), ns = rate("sun"), nu = ns - nO, dphi = mod((rate(I) - ns) * T, 360);
    const base = [], shifted = [];
    for (let i = 0; i < N; i++) { const p = 360 * i / N, x = elongationOffset(I, O, p), y = elongationOffset(I, O, p + dphi); if (x !== null && y !== null) { base.push(x); shifted.push(y); } }
    const d = base.map((x, i) => w180(shifted[i] - x)), mu = d.reduce((u, v) => u + v, 0) / d.length;
    const elong = Math.sqrt(d.reduce((u, v) => u + (v - mu) ** 2, 0) / d.length);
    const cI = -nO / nu, cO = ns / nu;
    const manda = spread([{ c: cI, f: fE(I), phase: 0, slip: slipK(I, ns) }, { c: cO, f: fE(O), phase: ap(O) - ap(I), slip: slipK(O, nO) }]);
    return { cls: m.cls, element: "elongation", rule: quad(elong, manda), parts: { elongation: elong, manda } };
  }

  // ── Budha with Śukra: the Sūrya–Budha–Śukra locks ───────────────────────────────────────────────────────────────
  /** years Y in which Budha's and Śukra's śīghra phases (against the Sun) both come back nearest yet (record-setting) */
  function locks(maxYears = 3000) {
    const fr = (x) => x - Math.round(x), out = [];
    let best = Infinity;
    for (let Y = 1; Y <= maxYears; Y++) {
      const b = 360 * Math.abs(fr(Y * (REV.mercury - REV.sun) / REV.sun)), s = 360 * Math.abs(fr(Y * (REV.venus - REV.sun) / REV.sun)), w = Math.max(b, s);
      if (w < best) { best = w; out.push({ years: Y, budha: b, shukra: s }); }
    }
    return out;
  }
  /** at a lock: how far each Budha–Śukra yuti moves when the two phases return short by δ_B, δ_Ś (the elongation law):
   *  Δt = (Δε_Ś − Δε_B)/(ε̇_B − ε̇_Ś), ΔL = (n☉ + ε̇_B)·Δt + Δε_B, Δε = ε̇·δ/ω. ε̇ are the elongation rates at the yuti (degrees/day). */
  function lockShift(years, eB, eS) {
    const fr = (x) => x - Math.round(x), dB = 360 * fr(years * (REV.mercury - REV.sun) / REV.sun), dS = 360 * fr(years * (REV.venus - REV.sun) / REV.sun);
    const oB = rate("mercury") - rate("sun"), oS = rate("venus") - rate("sun"), DB = eB / oB * dB, DS = eS / oS * dS;
    const dt = (DS - DB) / (eB - eS);
    return (rate("sun") + eB) * dt + DB;
  }

  // ── the pāta's gate: eclipses ───────────────────────────────────────────────────────────────────────────────────
  /** the months and years of the eclipse cycles, in civil days, from the integers, and the classic coincidences */
  function eclipseCycles() {
    const syn = C / (REV.moon - REV.sun), drac = C / (REV.moon - REV.node), anom = C / (REV.moon - REV.moonApogee), ey = C / (REV.sun - REV.node);
    const row = (a, b, c, label) => ({ label, synodic: a, value: a * syn, draconic: b, dDraconic: a * syn - b * drac, eclipseYears: c, dEclipseYears: a * syn - c * ey });
    return { synodic: syn, draconic: drac, anomalistic: anom, eclipseYear: ey,
      saros: Object.assign(row(223, 242, 19, "saros"), { anomalistic: 239, dAnomalistic: 223 * syn - 239 * anom }),
      inex: row(358, 388.5, 30.5, "inex (the other pāta)"), metonic: row(235, 255, 20, "metonic (not an eclipse cycle)"), tritos: row(135, 146.5, 11.5, "tritos (the other pāta)") };
  }

  // ── yutis with the Sun, and the transits ────────────────────────────────────────────────────────────────────────
  const sunAt = (t) => S.sphutaAtDays(t).sun;
  /** yutis of a planet with the Sun in [t1, t2): kind "antar" | "bahir" (Budha, Śukra) or "yuti" | "pratiyuti" (outer). */
  function sunYutis(p, t1, t2, kind, step = 1) {
    const off = kind === "pratiyuti" ? 180 : 0, f = (t) => w180(G.truePlace(t, p).longitude - sunAt(t) - off), out = [];
    let t = t1, fa = f(t);
    for (; t < t2; t += step) {
      const fb = f(t + step);
      if (Math.abs(fa) < 90 && Math.abs(fb) < 90 && (fa > 0) !== (fb > 0)) {
        let lo = t, hi = t + step; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if ((f(m) > 0) === (fa > 0)) lo = m; else hi = m; }
        const te = (lo + hi) / 2, retro = w180(G.truePlace(te + 0.5, p).longitude - G.truePlace(te - 0.5, p).longitude) < 0;
        if (INNER(p) && (kind === "antar") !== retro) { fa = fb; continue; }
        const place = G.truePlace(te, p);
        out.push({ t: te, longitude: mod(sunAt(te) + off, 360), latitude: place.latitude, place });
      }
      fa = fb;
    }
    return out;
  }
  /** Budha's or Śukra's transits in [t1, t2): antar-yutis whose latitude (2.56-2.57) is under the half-sum of the Sun's disc
   *  (4.2-4.3) and the planet's (7.13-7.14), in arcminutes. */
  function transits(p, t1, t2) {
    return sunYutis(p, t1, t2, "antar").map((y) => {
      const sun = H.discsFrom(H.bhukti(y.t)).sun, planet = G.diameter(p, y.place).arcmin, half = (sun + planet) / 2;
      return { t: y.t, longitude: y.longitude, latitude: y.latitude, sunDisc: sun, planetDisc: planet, transit: Math.abs(y.latitude) < half, central: Math.abs(y.latitude) < (sun - planet) / 2 };
    }).filter((x) => x.transit);
  }
  /** the beat that brings an antar-yuti vertex back to the pāta: Śukra 8·Ś − 13·S, and the antar polygons with the drift */
  function transitBeat(p) {
    const pol = polygons(p, "sun", "antar");
    return { polygons: pol, beat13_8: p === "venus" ? { revolutionsPerYuga: 8 * REV.venus - 13 * REV.sun, years: REV.sun / (8 * REV.venus - 13 * REV.sun) } : null };
  }

  return Object.freeze({ REV, APSIS_KALPA, rate, apsisRate, geo, meanCycle, polygons, closure, elongationOffset, locks, lockShift,
    eclipseCycles, sunYutis, transits, transitBeat });
});
