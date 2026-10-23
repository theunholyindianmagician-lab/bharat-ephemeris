'use strict';
/**
 * bija-samskara.js — बीज-संस्कार तन्त्र: the Sūrya-Siddhānta's grahas carried to the sky
 * =====================================================================================
 * Technique of this engine (one of three; shastra-patha and anda-purnanka carry the other two):
 *
 *   1. मध्यम (the means) — the text's own integers, exactly: SS 1.29–1.34 bhagaṇas on 1,577,917,828 civil days, 452¾ yugas
 *      gone at the Kali start (1.45–1.47), the apsides and nodes by their kalpa revolutions (1.41–1.44). Days are counted from
 *      midnight at Laṅkā (the engine's ahargaṇa).
 *   2. बीज (bīja) on every mean, in the paramparā's own slots — dhruva (an epoch shift), bīja (a rate, as Brahmagupta, Lalla and
 *      Gaṇeśa wrote it: revolutions added to the yuga), a slow vṛddhi — and the same on each mandocca and pāta; the epicycles
 *      re-measured (even and odd, SS 2.34–2.38), exactly as Parameśvara re-measured them for his Dṛggaṇita (1431 CE):
 *      "dṛk-siddhi": the text's numbers moved until computation meets observation.
 *   3. Sun and Moon on the text's manda (SS 2.39, with the arc), the Moon with Muñjāla's dvitīya-saṃskāra (Laghumānasa,
 *      c. 932 CE: the second correction on 2(☾−☉) − kendra) and its pāta and 270′ latitude (SS 1.68, 2.57); the five
 *      star-planets on Nīlakaṇṭha's construction (Tantrasaṅgraha 2.68b–74): the manda-corrected heliocentric place on its
 *      kakṣyā, set on the true Sun — the śīghra triangle drawn exactly, its karṇa the distance.
 *   4. फल-संस्कार (phala terms): the remaining corrections, each an amplitude × jyā/koṭijyā of a whole-number combination of
 *      the text's own (bīja-corrected) means — D, the anomalies, F, and the planets' heliocentric means — the owner's own
 *      gravity (his EIH-1PN N-body, Gauss–Radau / DOP853, his three-body Moon) supplying the amplitudes.
 *   5. माधव-गणित: every jyā by Mādhava's series (R = 3437′44″48‴), every arc by his arc series with the tri-karaṇī (√3) step,
 *      π by his √12 series (madhava-ganita.js). No library trigonometry on this path.
 *
 * Every number of steps 2–4 is in bija-patra.json, measured by scripts/bija-mapana.js against the owner's N-body sky
 * (1850–2150; fit and holdout grids interleaved), with its rms recorded beside it. Frame: nirayaṇa, Citrā-pakṣa — Citrā's
 * yogatārā at 180° as SS 8.2–8.9 places it; the mean node.
 *
 *   6. काल-बीज (kāla-bīja): the civil day (sāvana, counted from Laṅkā midnight) lags uniform time as the Earth's spin slows and
 *      wanders. The grahas run on uniform days; the civil ahargaṇa is moved onto them by the measured lag (seconds, half-year
 *      knots, read from the same record that built the owner's sky: an observation record, not a formula). Without it the Moon
 *      alone carries ±5″ decade-scale drifts.
 *
 * Outside the measured window the bīja rates continue to ±5 centuries and are then held; slow (T²) and Poisson parts are held at
 * the window's edge, and the kāla-bīja holds its edge value, so the text's own motion carries deep time.
 */
const MG = require('./madhava-ganita');
const fs = require('fs');
const path = require('path');

const D = 1577917828;                              // civil days in a mahāyuga (SS 1.37)
const REV = Object.freeze({ sun: 4320000, moon: 57753336, moonApogee: 488203, node: 232238,
  mars: 2296832, mercury: 17937060, jupiter: 364220, venus: 7022376, saturn: 146568 });       // SS 1.29–1.34 (mercury/venus: śīghrocca)
const KALPA_APSIS = Object.freeze({ sun: 387, mars: 204, mercury: 368, jupiter: 900, venus: 535, saturn: 39 });   // SS 1.41–1.42
const KALPA_NODE = Object.freeze({ mars: 214, mercury: 488, jupiter: 174, venus: 903, saturn: 662 });            // SS 1.43–1.44 (westward)
const PLANETS = Object.freeze(['mars', 'mercury', 'jupiter', 'venus', 'saturn']);
const BIJA_MADHYA = 1863079.710524;               // the window's middle (Kali day of Śaka 1921 Pauṣa — the measured centre)
const HOLD_LINEAR = 5, HOLD_SLOW = 1.6;           // centuries: bīja rates run to ±5 then hold; T², Poisson parts hold at ±1.6

const frac = (x) => x - Math.floor(x);
/** Turns of a body with `rev` revolutions a mahāyuga at civil day t (452¾ yugas gone at the Kali start). */
const turnsYuga = (rev, t) => ((rev * 1811) % 4) / 4 + (rev / D) * t;
/** Turns of an apsis/node with `rev` revolutions a kalpa (1000 yugas). */
const turnsKalpa = (rev, t) => ((rev * 1811) % 4000) / 4000 + (rev / (1000 * D)) * t;
const deg = (turns) => 360 * frac(turns);
const mod360 = (x) => ((x % 360) + 360) % 360;
const wrap = (x) => mod360(x + 180) - 180;

/** The text's means at civil day t (degrees): SS 1.29–1.47, exact integers. Rāhu is the node's westward place. */
function textMeans(t) {
  const m = {
    sun: deg(turnsYuga(REV.sun, t)), moon: deg(turnsYuga(REV.moon, t)), moonApogee: deg(turnsYuga(REV.moonApogee, t)),
    rahu: mod360(360 - deg(turnsYuga(REV.node, t))), sunApogee: deg(turnsKalpa(KALPA_APSIS.sun, t)),
  };
  for (const p of PLANETS) {
    m[p] = deg(turnsYuga(REV[p], t));                                  // outer: mean planet; inner: śīghrocca (heliocentric mean)
    m[p + 'Apogee'] = deg(turnsKalpa(KALPA_APSIS[p], t));
    m[p + 'Node'] = mod360(360 - deg(turnsKalpa(KALPA_NODE[p], t)));
  }
  return m;
}

/** The measured window's half-width, centuries from its middle (1850–2150). */
const WINDOW_T = 1.5;

/** Bīja time: centuries from the window's middle, the linear part held at ±5, the slow part at ±1.6. */
function bijaTime(t) {
  const T = (t - BIJA_MADHYA) / 36525;
  return { T, Tl: Math.max(-HOLD_LINEAR, Math.min(HOLD_LINEAR, T)), Ts: Math.max(-HOLD_SLOW, Math.min(HOLD_SLOW, T)) };
}

/** The pulsating epicycle (SS 2.38): even − (even − odd)·|jyā κ|, as a fraction of the circle. */
const paridhi = (Pe, Po, k) => (Pe - (Pe - Po) * Math.abs(MG.jya(k))) / 360;
/** SS 2.39 with the arc: the manda-phala of kendra κ (= mean − mandocca), degrees, subtractive while κ < 180°. */
const mandaPhala = (Pe, Po, k) => -MG.capaOfJya(paridhi(Pe, Po, k) * MG.jya(k));

// ── the term sums: amplitude × jyā/koṭijyā of a whole-number combination of a basis of the text's means ────────────
// D g gp F: the Moon's elongation, its and the Sun's anomalies, its argument of latitude; Me V E Ma J Sa: the heliocentric means
// (Budha's and Śukra's śīghroccas, the Earth = Sun + 180°, the outer grahas' means); kp: the graha's own manda-kendra;
// Ar Va: aruṇa and varuṇa, the two bodies beyond Śani in the owner's N-body — the text has neither, so they enter only as the
// phases of phala terms, their means measured by the owner's own series (P.bahya: degrees at the window's middle, degrees/day).
const BASIS = Object.freeze(['D', 'g', 'gp', 'F', 'Me', 'V', 'E', 'Ma', 'J', 'Sa', 'kp', 'Ar', 'Va']);
function termSum(terms, B, Ts) {
  if (!terms || !terms.length) return 0;
  let s = 0;
  for (const tm of terms) {
    let a = 0; for (let i = 0; i < tm.k.length; i++) if (tm.k[i]) a += tm.k[i] * B[i];
    const sn = MG.jya(a), cs = MG.kojya(a);
    s += (tm.s + (tm.sT || 0) * Ts) * sn + (tm.c + (tm.cT || 0) * Ts) * cs;
  }
  return s;
}

/** The corrected means and the basis vector at t, from the record's slots. */
function correctedMeans(t, P) {
  const m = textMeans(t), { T, Tl, Ts } = bijaTime(t);
  const lin = (v, b) => mod360(v + (b ? (b[0] || 0) + (b[1] || 0) * Tl + (b[2] || 0) * Ts * Ts : 0));
  const c = {
    sun: lin(m.sun, P.sun.mean), sunApogee: lin(m.sunApogee, P.sun.apogee),
    moon: lin(m.moon, P.moon.mean), moonApogee: lin(m.moonApogee, P.moon.apogee), rahu: lin(m.rahu, P.rahu.mean),
  };
  for (const p of PLANETS) {
    const q = P[p] || {};
    c[p] = lin(m[p], q.mean); c[p + 'Apogee'] = lin(m[p + 'Apogee'], q.apogee); c[p + 'Node'] = lin(m[p + 'Node'], q.node);
  }
  const bh = P.bahya, dt = t - BIJA_MADHYA;
  const B = [c.moon - c.sun, c.moon - c.moonApogee, c.sun - c.sunApogee, c.moon - c.rahu,
    c.mercury, c.venus, mod360(c.sun + 180), c.mars, c.jupiter, c.saturn, 0,
    bh ? mod360(bh.Ar[0] + bh.Ar[1] * dt) : 0, bh ? mod360(bh.Va[0] + bh.Va[1] * dt) : 0];
  return { m, c, B, T, Tl, Ts };
}

/** The true Sun: λ, its distance (mean = 1), and the parts. */
function sunAt(cm, P) {
  const S = P.sun, k = cm.c.sun - cm.c.sunApogee;
  const lam = mod360(cm.c.sun + mandaPhala(S.Pe, S.Po, k) + (S.m2 || 0) * MG.jya(2 * k) + termSum(S.terms, cm.B, cm.Ts));
  return { lam, kendra: k };
}

/** The true Moon: λ, latitude β (degrees). */
function moonAt(cm, P) {
  const Mo = P.moon, k = cm.c.moon - cm.c.moonApogee;
  const dvitiya = (Mo.dvitiya || 0) * MG.jya(2 * (cm.c.moon - cm.c.sun) - k);       // Muñjāla (Laghumānasa)
  const lam = mod360(cm.c.moon + mandaPhala(Mo.Pe, Mo.Po, k) + (Mo.m2 || 0) * MG.jya(2 * k) + dvitiya + termSum(Mo.terms, cm.B, cm.Ts));
  const F = lam - cm.c.rahu;
  const beta = (Mo.incl || 4.5) * MG.jya(F) + termSum(Mo.latTerms, [cm.B[0], cm.B[1], cm.B[2], F, ...cm.B.slice(4)], cm.Ts);
  return { lam, beta, kendra: k };
}

/** A star-planet on Nīlakaṇṭha's construction: the heliocentric manda-sphuṭa on its kakṣyā, set on the true Sun. */
function planetCore(p, cm, Q, sun) {
  const H = cm.c[p], k = H - cm.c[p + 'Apogee'];
  const Bp = cm.B.slice(); Bp[10] = k;
  const h = mod360(H - MG.capaOfJya(Q.q * MG.jya(k)) + (Q.m2 || 0) * MG.jya(2 * k) + termSum(Q.helioTerms, Bp, cm.Ts));
  const r = Q.a * (1 + Q.e * MG.kojya(k) + (Q.e2 || 0) * MG.kojya(2 * k)) * (1 + termSum(Q.radialTerms, Bp, cm.Ts));
  const ks = sun.kendra, Rs = (1 + (Q.sunE || 0) * MG.kojya(ks) + (Q.sunE2 || 0) * MG.kojya(2 * ks)) * (1 + termSum(Q.sunRadTerms, Bp, cm.Ts));
  // (sunRadTerms: the Earth's distance from the Sun as this graha's construction needs it — chiefly its monthly swing about the
  //  Earth–Moon centre, whose sideways half already rides in the Sun's own D term)
  const X = r * MG.kojya(h) + Rs * MG.kojya(sun.lam), Y = r * MG.jya(h) + Rs * MG.jya(sun.lam);
  const lam0 = MG.capa(Y, X);
  const lam = mod360(lam0 + termSum(Q.geoTerms, Bp, cm.Ts));
  const rho = Math.sqrt(X * X + Y * Y);
  // the orbit's plane: its inclination and node, each with its own phala (incTerms, nodeTerms: the plane's perturbations)
  const u = h - cm.c[p + 'Node'] - termSum(Q.nodeTerms, Bp, cm.Ts), ii = (Q.incl || 0) + termSum(Q.incTerms, Bp, cm.Ts);
  const bh = ii * MG.jya(u);
  const bz = r * MG.jya(bh);
  let beta = MG.capa(bz, rho); if (beta > 180) beta -= 360;
  beta += termSum(Q.latTerms, Bp, cm.Ts);
  const bent = prakashaVakrata(lam, beta, h, MG.capaOfJya(Math.max(-1, Math.min(1, MG.jya(bh)))), mod360(sun.lam + 180), Rs);
  return { lam: bent[0], beta: bent[1], helio: h, r, rho, karna: rho, u, ii };
}
const PHALA_FAMILIES = ['helioTerms', 'radialTerms', 'geoTerms', 'sunRadTerms', 'nodeTerms', 'incTerms', 'latTerms'];
const BARE = new WeakMap();
/** The bare construction of a record entry: its slots without any phala term (cached per entry). */
function bareOf(Q) { let b = BARE.get(Q); if (!b) { b = { ...Q }; for (const f of PHALA_FAMILIES) b[f] = []; BARE.set(Q, b); } return b; }
/** A star-planet. Inside the measured window, the full record. Outside it, where the record says so (outside.mode 'bare': Guru
 *  and Śani, whose phala terms were measured only inside), the bare construction carried by the offset measured at the window's
 *  edge — exactly continuous there, bounded beyond (judged against the owner's own N-body, 500–3000: record.outsideJudged). */
function planetAt(p, cm, P, sun) {
  const Q = P[p], o = Q.outside;
  if (o && o.mode === 'bare' && Math.abs(cm.T) > WINDOW_T) {
    const side = cm.T < 0 ? 0 : 1, x = planetCore(p, cm, bareOf(Q), sun);
    return { ...x, lam: mod360(x.lam + o.lamOffsetDeg[side]), beta: x.beta + o.betaOffsetDeg[side], outside: 'bare' };
  }
  return planetCore(p, cm, Q, sun);
}

/** All nine at civil day t with a record P: nirayaṇa (Citrā-pakṣa) longitudes and latitudes, degrees. */
/** काल-बीज: seconds by which the civil instant t lags uniform time. K = { t0, step, sec: [...] } (knots step days apart from t0),
 *  linear between knots, the edge value held outside. Absent K → 0 (the record measured without it). */
function kalaBija(t, K) {
  if (!K) return 0;
  const x = (t - K.t0) / K.step, last = K.sec.length - 1;
  if (!(x > 0)) return K.sec[0];
  if (x >= last) return K.sec[last];
  const i = Math.floor(x), f = x - i;
  return K.sec[i] + f * (K.sec[i + 1] - K.sec[i]);
}
/** प्रकाश-वक्रता: the Sun's mass bends the light of a graha passing near it (the owner's relativistic physics, as his sky has it):
 *  p′ = p + w·p×(e×q), w = (2GM☉/c²)/(E·q·(q+e)) — p the graha's direction from the Earth, q from the Sun, e the Earth's from the
 *  Sun, E the Earth–Sun distance (AU). Tenths of a mas at quadrature, 1.75″ at the Sun's limb. Angles in degrees. */
const SUN_SCHWARZSCHILD_AU = 1.97412574336e-8;                 // 2GM☉/c² in AU — the force file's GM and c, as a length
function prakashaVakrata(lam, beta, hLon, hLat, eLon, E) {
  const unit = (l, b) => { const cb = MG.kojya(b); return [cb * MG.kojya(l), cb * MG.jya(l), MG.jya(b)]; };
  const p = unit(lam, beta), q = unit(hLon, hLat), e = unit(eLon, 0);
  const qpe = q[0] * (q[0] + e[0]) + q[1] * (q[1] + e[1]) + q[2] * (q[2] + e[2]);
  const w = SUN_SCHWARZSCHILD_AU / E / Math.max(qpe, 1e-9);
  const eq = [e[1] * q[2] - e[2] * q[1], e[2] * q[0] - e[0] * q[2], e[0] * q[1] - e[1] * q[0]];
  const pe = [p[1] * eq[2] - p[2] * eq[1], p[2] * eq[0] - p[0] * eq[2], p[0] * eq[1] - p[1] * eq[0]];
  const v = [p[0] + w * pe[0], p[1] + w * pe[1], p[2] + w * pe[2]], n = Math.hypot(v[0], v[1], v[2]);
  let b = MG.capaOfJya(v[2] / n);
  return [MG.capa(v[1], v[0]), b > 180 ? b - 360 : b];
}
/** The grahas at civil ahargaṇa t: moved onto uniform days by the kāla-bīja, then means → bīja → manda/śīghra → phala. */
function grahasAt(t, P) {
  t += kalaBija(t, P.kala) / 86400;
  const cm = correctedMeans(t, P), sun = sunAt(cm, P), moon = moonAt(cm, P);
  const rahu = mod360(cm.c.rahu + termSum(P.rahu.terms, cm.B, cm.Ts));
  const out = { sun: { lam: sun.lam, beta: 0 }, moon: { lam: moon.lam, beta: moon.beta }, rahu: { lam: rahu, beta: 0 }, ketu: { lam: mod360(rahu + 180), beta: 0 } };
  for (const p of PLANETS) if (P[p]) { const x = planetAt(p, cm, P, sun); out[p] = { lam: x.lam, beta: x.beta, karna: x.rho, helio: x.helio }; }
  return out;
}

let PATRA = null;
/** The measured record (bija-patra.json). */
function patra() {
  if (!PATRA) PATRA = JSON.parse(fs.readFileSync(path.join(__dirname, 'bija-patra.json'), 'utf8'));
  return PATRA;
}
/** The nine grahas at an ahargaṇa (civil days since Laṅkā midnight at the Kali start; BigInt, Rational or number). */
function bijaGrahas(ahargana) {
  const t = typeof ahargana === 'bigint' ? Number(ahargana) : (ahargana && ahargana.toNumber ? ahargana.toNumber() : Number(ahargana));
  const rec = patra();
  const g = grahasAt(t, rec.params);
  return { t, frame: rec.frame, technique: rec.technique, grahas: g };
}

module.exports = { REV, KALPA_APSIS, KALPA_NODE, PLANETS, BASIS, BIJA_MADHYA, WINDOW_T, PHALA_FAMILIES, textMeans, bijaTime, correctedMeans, sunAt, moonAt, planetAt, planetCore, bareOf, grahasAt,
  kalaBija, mandaPhala, paridhi, termSum, prakashaVakrata, bijaGrahas, patra, wrap, mod360 };
