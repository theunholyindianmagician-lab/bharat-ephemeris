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
 *      gravity (his EIH-1PN N-body, Gauss–Radau / DOP853, his three-body Moon) supplying the amplitudes. Each family of
 *      terms is READ in bija-vyakhya.js (owner, 2026-10-31): the text's rule that one motion in yojanas is many motions in
 *      degrees by the size of the circle (SS 12.73, 12.75–12.77, 12.80) applied to the centre of each circle — the Earth about
 *      its common point with the Moon (D on the Sun), the Sun about its common point with Jupiter (E − J), Venus and Mars on the
 *      Earth's circle, the Sun on the Moon's (Muñjāla, Candraśekhara). patra().vyakhya carries it beside the numbers.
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
 * Outside the measured window (without a dīrgha record) the bīja rates continue to ±5 centuries and are then held; slow (T²) and
 * Poisson parts are held at the window's edge, and the kāla-bīja holds its edge value, so the text's own motion carries deep time.
 *
 *   7. दीर्घ-बीज (dīrgha, outside 1850–2150): the record's `dirgha` part, measured against the owner's own N-body (Gauss–Radau, his
 *      force law, ten bodies, from the bīja-corrected state) over 500–3000. The bīja rates run on (holdLinear: null); each body's
 *      phala keeps, fades or holds its slow parts as measured (ts); the slots — mean, mandocca, pāta, the manda ratio, the kakṣyā's
 *      eccentricity, the inclination, the Sun's and Moon's manda — are carried by polynomials in the centuries beyond the edge
 *      (zero at the edge); and each body has its dīrgha-phala, terms amplitude × jyā of a whole-number combination of the means in
 *      the record's own form (on the geocentric place, or on a star-planet's heliocentric place and distance), with aruṇa and
 *      varuṇa at their own means (dirgha.bahya). Guru and Śani outside take their construction with only its geocentric phala
 *      (mode 'core'), their orbits' phala being the dīrgha record's. The step at each edge is removed by an offset that tapers
 *      to zero, so the tier is continuous there; inside the window nothing changes. Beyond the measured span (span: centuries
 *      past the edge) the polynomials hold their end values.
 *
 *   8. बन्ध (candra-bandha.json): inside 1850–2150 the means of the Sun, the Moon, their uccas and Rāhu are the record's slot
 *      means re-written on whole numbers — each body's revolutions in a para (72,000,000 mahāyugas, SS 1.21) on the text's civil
 *      days, its place at the epoch (Laṅkā midnight, 1 January 2024) and the window's running (vṛddhi) in whole arc-spandas
 *      (N = 30⁸ to a turn, owner D1/D1a; re-derived on it, never rounded, D1b). They equal the slot means to < 1 µas; the synodic month is then the exact rational
 *      days / (R☾ − R☉) = 18935013936000000/641200008057937. The binding is a rule: the engine derives it, exactly, from
 *      whatever record it loads (deriveBandha), so every seal is bound; candra-bandha.json is its witness, rewritten by every
 *      seal script (scripts/bandha/build-candra-bandha.js) and checked digit for digit when it is the record's.
 */
const MG = require('./madhava-ganita');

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

/** Bīja time: centuries from the window's middle, the linear part held at ±5, the slow part at ±1.6 — or as the record's
 *  dīrgha part says (holdLinear / holdSlow: null runs on). */
function bijaTime(t, P) {
  const T = (t - BIJA_MADHYA) / 36525, d = P && P.dirgha;
  const hl = d && d.holdLinear !== undefined ? d.holdLinear : HOLD_LINEAR, hs = d && d.holdSlow !== undefined ? d.holdSlow : HOLD_SLOW;
  return { T, Tl: hl === null ? T : Math.max(-hl, Math.min(hl, T)), Ts: hs === null ? T : Math.max(-hs, Math.min(hs, T)) };
}

// ── दीर्घ: outside the window ─────────────────────────────────────────────────────────────────────────────────────────
/** Which side of the window and how far beyond its edge (centuries, signed; held at the measured span), or null inside. */
function dirghaOf(T, P) {
  const d = P && P.dirgha; if (!d || Math.abs(T) <= WINDOW_T) return null;
  const side = T < 0 ? 'past' : 'future', lim = d.span ? d.span[side] : Infinity, u = Math.sign(T) * Math.min(Math.abs(T) - WINDOW_T, lim);
  return { side, u, d };
}
/** Σ a_k u^k, k = 1…: zero at the window's edge. */
function polyU(a, u) { if (!a) return 0; let s = 0, p = u; for (const x of a) { s += x * p; p *= u; } return s; }
const sidePoly = (o, du) => (o && du ? polyU(o[du.side], du.u) : 0);
/** The slow time a body's phala sees outside: 'hold' the record's hold, { fade: c } from the edge's value to the middle's over c
 *  centuries, 'zero' the amplitudes as at the window's middle, 'run' carried on. */
function phalaCm(body, cm) {
  const m = cm.du && cm.du.d.ts && cm.du.d.ts[body]; if (!m || m === 'hold') return cm;
  if (typeof m === 'object' && m.fade) return { ...cm, Ts: cm.Ts * Math.max(0, 1 - Math.abs(cm.du.u) / m.fade) };
  return { ...cm, Ts: m === 'zero' ? 0 : cm.T };
}
/** The basis the dīrgha-phala read: the record's, with aruṇa and varuṇa at the dīrgha record's own means. */
function dirghaB(cm) {
  if (cm.dB) return cm.dB;
  const bh = cm.du && cm.du.d.bahya; if (!bh) return (cm.dB = cm.B);
  const B = cm.B.slice(), dt = cm.T * 36525; B[11] = mod360(bh.Ar[0] + bh.Ar[1] * dt); B[12] = mod360(bh.Va[0] + bh.Va[1] * dt);
  return (cm.dB = B);
}
/** One dīrgha-phala term in degrees (or a fraction, for 'radial'): amplitude a0 + Σ a_j |u|^j per side, on jyā/koṭijyā. */
function dirghaTerm(tm, B, kp, u, side) {
  let a = 0; for (let j = 0; j < tm.k.length; j++) if (tm.k[j]) a += tm.k[j] * (j === 10 ? kp || 0 : B[j]);
  let sA = tm.a0[0], cA = tm.a0[1], p = u; for (const [ds, dc] of tm[side]) { sA += ds * p; cA += dc * p; p *= u; }
  return sA * MG.jya(a) + cA * MG.kojya(a);
}
/** A body's dīrgha-phala on its geocentric place, and the edge step removed by the tapering offset. Returns [λ, β]. */
function dirghaPhala(body, cm, lam, beta, kp) {
  const du = cm.du, g = du && du.d.geo && du.d.geo[body]; if (!g) return [lam, beta];
  const B = dirghaB(cm), u = Math.abs(du.u);
  for (const tm of g.terms) { if (tm.fam === 'lam') lam += dirghaTerm(tm, B, kp, u, du.side); else if (tm.fam === 'beta') beta += dirghaTerm(tm, B, kp, u, du.side); }
  const i = du.side === 'past' ? 0 : 1, w = g.taper ? Math.max(0, 1 - u / g.taper) : 1;
  return [mod360(lam + g.edge.lam[i] * w), beta + g.edge.beta[i] * w];
}
/** A star-planet's dīrgha-phala on its own orbit: [degrees on the heliocentric place, fraction on the distance]. */
function dirghaHR(body, cm, kp) {
  const du = cm.du, g = du && du.d.geo && du.d.geo[body]; if (!g) return [0, 0];
  const B = dirghaB(cm), u = Math.abs(du.u); let dH = 0, dR = 0;
  for (const tm of g.terms) { if (tm.fam === 'helio') dH += dirghaTerm(tm, B, kp, u, du.side); else if (tm.fam === 'radial') dR += dirghaTerm(tm, B, kp, u, du.side); }
  return [dH, dR];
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

/** The same sum, term by term, for a page that shows the derivation: the argument a (deg, the whole-number combination of the
 *  basis), its jyā and koṭijyā, the measured amplitudes (s, c; their slopes sT, cT in Ts) and the term's value — exactly what termSum
 *  adds, so Σ value ≡ termSum(terms, B, Ts). Display only: kula-pariksha.js tests the families, this only lays them out. */
function termParts(terms, B, Ts) {
  const out = [];
  for (const tm of terms || []) {
    let a = 0; for (let i = 0; i < tm.k.length; i++) if (tm.k[i]) a += tm.k[i] * B[i];
    const sn = MG.jya(a), cs = MG.kojya(a), s = tm.s + (tm.sT || 0) * Ts, c = tm.c + (tm.cT || 0) * Ts;
    out.push({ k: tm.k, a: mod360(a), jya: sn, kojya: cs, s: tm.s, c: tm.c, sT: tm.sT || 0, cT: tm.cT || 0, sNow: s, cNow: c, value: s * sn + c * cs });
  }
  return out;
}

// ── बन्ध: the Sun–Moon means on whole counts of a para ──────────────────────────────────────────────────────────────────
// The binding is a rule, not a stored table: from whatever record is loaded, the Sun's, the Moon's, their uccas' and Rāhu's
// rates at the epoch (the text's integers + the bīja slots) × the para's civil days (the text's, 1,577,917,828 × 72,000,000),
// rounded to whole revolutions; the place at the epoch and the slots' T² part in whole arc-spandas. Exact: every number of the
// record is taken as its written decimal (the shortest one, as JSON.stringify writes it) and carried as a BigInt ratio.
// candra-bandha.json is the witness — the same integers written out for the sealed record (scripts/bandha/build-candra-bandha.js,
// run by every seal script); when its sha256 is the record's, they must agree to the last digit.
const BANDHA = Symbol.for('ssp.candra-bandha');
const BANDHA_BODIES = Object.freeze(['sun', 'moon', 'moonApogee', 'rahu', 'sunApogee']);
const BANDHA_EPOCH = 1871845;                      // civil ahargaṇa: Laṅkā (Ujjain) midnight beginning 1 January 2024
const BANDHA_PARA = 72000000n;                     // mahāyugas in a para: 100 Brahmā years × 360 × 2 kalpas × 1000 (SS 1.21)
const BANDHA_N = require('./spanda-lattice').N_SPANDAS;   // arc-spandas a turn (and spandas of time a turn): 30⁸ = 2⁸·3⁸·5⁸ (D1), the one definition
const bandhaSlots = (P) => [P.sun.mean, P.sun.apogee, P.moon.mean, P.moon.apogee, P.rahu.mean];
// exact ratios [n, d] of BigInts, d > 0, in lowest terms
const qgcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
const qn = (n, d = 1n) => { if (d < 0n) { n = -n; d = -d; } const g = qgcd(n, d) || 1n; return [n / g, d / g]; };
const qadd = (x, y) => qn(x[0] * y[1] + y[0] * x[1], x[1] * y[1]);
const qsub = (x, y) => qadd(x, [-y[0], y[1]]);
const qmul = (x, y) => qn(x[0] * y[0], x[1] * y[1]);
const qdiv = (x, y) => qn(x[0] * y[1], x[1] * y[0]);
const qfloor = (x) => { const q = x[0] / x[1]; return x[0] < 0n && q * x[1] !== x[0] ? q - 1n : q; };
const qround = (x) => qfloor(qadd(x, [1n, 2n]));
/** a written decimal ("-0.005037463454212717", "1.2544256065135158e-12", or a number by its shortest decimal) as an exact ratio */
function qdec(v) {
  const m = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(String(v));
  if (!m) throw new Error(`bandha: not a decimal: ${v}`);
  const frac = m[3] || '', e = BigInt(m[4] || 0) - BigInt(frac.length), dg = BigInt((m[2] || '0') + frac), n = m[1] === '-' ? -dg : dg;
  return e >= 0n ? qn(n * 10n ** e) : qn(n, 10n ** -e);
}
/** The bandha of a record's params: whole counts, dhruva and vṛddhi (BigInt), with the epoch's kāla — exact. */
function deriveBandha(P) {
  const C = BigInt(D), E = BigInt(BANDHA_EPOCH), K = P.kala, last = K.sec.length - 1;
  const x = qdiv(qsub([E, 1n], qdec(K.t0)), qdec(K.step)), i = Number(qfloor(x));
  const kala = !(x[0] > 0n) ? qdec(K.sec[0]) : i >= last ? qdec(K.sec[last])
    : qadd(qdec(K.sec[i]), qmul(qsub(x, [BigInt(i), 1n]), qsub(qdec(K.sec[i + 1]), qdec(K.sec[i]))));
  const kalaSlope = i >= 0 && i < last ? qdiv(qsub(qdec(K.sec[i + 1]), qdec(K.sec[i])), qdec(K.step)) : [0n, 1n];
  const Eu = qadd([E, 1n], qdiv(kala, [86400n, 1n])), T = qdiv(qsub(Eu, qdec(BIJA_MADHYA)), [36525n, 1n]);
  if (!(qfloor(qmul(T, [2n, 3n])) === 0n || qfloor(qmul(T, [-2n, 3n])) === 0n)) throw new Error('bandha: the epoch is outside the window');
  const slot = { sun: P.sun.mean, moon: P.moon.mean, moonApogee: P.moon.apogee, rahu: P.rahu.mean, sunApogee: P.sun.apogee };
  const text = { sun: [0n, 4n, BigInt(REV.sun), C], moon: [0n, 4n, BigInt(REV.moon), C], moonApogee: [BigInt((REV.moonApogee * 1811) % 4), 4n, BigInt(REV.moonApogee), C],
    rahu: [-BigInt((REV.node * 1811) % 4), 4n, -BigInt(REV.node), C], sunApogee: [BigInt((KALPA_APSIS.sun * 1811) % 4000), 4000n, BigInt(KALPA_APSIS.sun), 1000n * C] };
  const days = C * BANDHA_PARA, deg = [360n, 1n], cy = [36525n, 1n], counts = {}, dhruva = {}, vrddhi = {}, rates = {};
  for (const k of BANDHA_BODIES) {
    const b = slot[k].map(qdec), [z0, z1, r, rd] = text[k];
    let lam = [0n, 1n], dl = [0n, 1n], Tp = [1n, 1n];
    b.forEach((c, j) => { lam = qadd(lam, qmul(c, Tp)); if (j + 1 < b.length) dl = qadd(dl, qmul(qmul([BigInt(j + 1), 1n], b[j + 1]), Tp)); Tp = qmul(Tp, T); });
    const rate = qadd([r, rd], qdiv(qdiv(dl, deg), cy));                        // turns a uniform day at the epoch
    rates[k] = rate;
    const turns = qadd(qadd([z0, z1], qmul([r, rd], Eu)), qdiv(lam, deg));       // turns at the epoch
    counts[k] = k === 'rahu' ? -qround(qmul([days, 1n], [-rate[0], rate[1]])) : qround(qmul([days, 1n], rate));
    dhruva[k] = ((qround(qmul(qsub(turns, [qfloor(turns), 1n]), [BANDHA_N, 1n])) % BANDHA_N) + BANDHA_N) % BANDHA_N;
    vrddhi[k] = b.length > 2 ? qround(qmul(qdiv(b[2], deg), [BANDHA_N, 1n])) : 0n;
  }
  return { epoch: BANDHA_EPOCH, para: BANDHA_PARA, N: BANDHA_N, days, kala, kalaSlope, T, counts, dhruva, vrddhi, rates };
}
/** The working bandha of a record: derived from its own slots, checked against the witness file when that is the record's. */
function loadBandha(rec) {
  const z = deriveBandha(rec.params);
  let w = null; try { w = require('./_records.js').load('candra-bandha.json'); } catch (e) { w = null; }   // the witness, when the record has one
  if (w) {
    if (w.boundTo && w.boundTo.paramsSha256 === rec.sha256) {
      const same = String(z.days) === w.days && BANDHA_BODIES.every((k) => String(z.counts[k]) === w.counts[k] && String(z.dhruva[k]) === String(w.dhruva[k]) && String(z.vrddhi[k]) === String(w.vrddhi[k]));
      if (!same) throw new Error('bandha: candra-bandha.json is this record\'s witness but does not match the derivation');
    }
  }
  const N = Number(z.N), body = {};
  for (const k of BANDHA_BODIES) body[k] = { R: z.counts[k], rate: Number(z.counts[k]) / Number(z.days), dhruva: Number(z.dhruva[k]) / N, vrddhi: Number(z.vrddhi[k]) / N };
  return { derived: z, days: z.days, daysF: Number(z.days), epoch: z.epoch, kala: Number(z.kala[0]) / Number(z.kala[1]) / 86400, body,
    slots: bandhaSlots(rec.params).flat(), kalaRef: rec.params.kala };
}
/** Bind a record (as read from bija-patra.json): its params carry their bandha under a symbol key — not in the sealed JSON, kept
 *  by {...params}. Every record is bound; a new seal gets its own bandha from its own slots. */
function attachBandha(rec) { rec.params[BANDHA] = loadBandha(rec); return rec; }
/** The bandha that holds for P: present, with the Sun–Moon slots and the kāla it was made from — else null. */
function bandhaFor(P) {
  const bd = P && P[BANDHA]; if (!bd || P.kala !== bd.kalaRef) return null;
  let i = 0;
  for (const v of bandhaSlots(P)) for (const x of v) if (x !== bd.slots[i++]) return null;
  return i === bd.slots.length ? bd : null;
}
/** The bound means (degrees) at uniform day t: dhruva + R·Δ/days + vṛddhi·(Δ/36525)², the whole days of Δ taken exactly. */
function boundMeans(t, bd) {
  const dt = (t - bd.epoch) - bd.kala, n = Math.round(dt), f = dt - n, tau = dt / 36525, nB = BigInt(n), out = {};
  for (const k of BANDHA_BODIES) {
    const x = bd.body[k], whole = Number(((x.R * nB) % bd.days + bd.days) % bd.days) / bd.daysF;
    out[k] = 360 * frac(x.dhruva + whole + x.rate * f + x.vrddhi * tau * tau);
  }
  return out;
}

/** The corrected means and the basis vector at t, from the record's slots (inside the window the Sun–Moon means from the bandha). */
function correctedMeans(t, P) {
  const m = textMeans(t), { T, Tl, Ts } = bijaTime(t, P);
  const lin = (v, b) => mod360(v + (b ? (b[0] || 0) + (b[1] || 0) * Tl + (b[2] || 0) * Ts * Ts : 0));
  const c = {
    sun: lin(m.sun, P.sun.mean), sunApogee: lin(m.sunApogee, P.sun.apogee),
    moon: lin(m.moon, P.moon.mean), moonApogee: lin(m.moonApogee, P.moon.apogee), rahu: lin(m.rahu, P.rahu.mean),
  };
  for (const p of PLANETS) {
    const q = P[p] || {};
    c[p] = lin(m[p], q.mean); c[p + 'Apogee'] = lin(m[p + 'Apogee'], q.apogee); c[p + 'Node'] = lin(m[p + 'Node'], q.node);
  }
  if (Math.abs(T) <= WINDOW_T) { const bd = bandhaFor(P); if (bd) Object.assign(c, boundMeans(t, bd)); }
  const du = dirghaOf(T, P);
  if (du && du.d.means) for (const [key, o] of Object.entries(du.d.means)) if (c[key] !== undefined) c[key] = mod360(c[key] + sidePoly(o, du));
  if (du && du.d.offsets) for (const [key, o] of Object.entries(du.d.offsets)) if (c[key] !== undefined && o[du.side]) c[key] = mod360(c[key] + o[du.side]);
  const bh = P.bahya, dt = t - BIJA_MADHYA;
  const B = [c.moon - c.sun, c.moon - c.moonApogee, c.sun - c.sunApogee, c.moon - c.rahu,
    c.mercury, c.venus, mod360(c.sun + 180), c.mars, c.jupiter, c.saturn, 0,
    bh ? mod360(bh.Ar[0] + bh.Ar[1] * dt) : 0, bh ? mod360(bh.Va[0] + bh.Va[1] * dt) : 0];
  return { m, c, B, T, Tl, Ts, du };
}

/** The true Sun: λ, its distance (mean = 1), and the parts. */
function sunAt(cm0, P) {
  const cm = phalaCm('sun', cm0), S = P.sun, k = cm.c.sun - cm.c.sunApogee;
  let lam = mod360(cm.c.sun + mandaPhala(S.Pe, S.Po, k) + (S.m2 || 0) * MG.jya(2 * k) + termSum(S.terms, cm.B, cm.Ts));
  if (cm.du) {
    const ds = cm.du.d.sun; if (ds) lam = mod360(lam + sidePoly(ds.eq, cm.du) * MG.jya(k) + sidePoly(ds.eq2, cm.du) * MG.jya(2 * k));
    lam = dirghaPhala('sun', cm, lam, 0)[0];
  }
  return { lam, kendra: k };
}

/** The true Moon: λ, latitude β (degrees). */
function moonAt(cm0, P) {
  const cm = phalaCm('moon', cm0), Mo = P.moon, k = cm.c.moon - cm.c.moonApogee;
  const dvitiya = (Mo.dvitiya || 0) * MG.jya(2 * (cm.c.moon - cm.c.sun) - k);       // Muñjāla (Laghumānasa)
  let lam = mod360(cm.c.moon + mandaPhala(Mo.Pe, Mo.Po, k) + (Mo.m2 || 0) * MG.jya(2 * k) + dvitiya + termSum(Mo.terms, cm.B, cm.Ts));
  const dm = cm.du && cm.du.d.moon;
  if (dm) lam = mod360(lam + sidePoly(dm.eq, cm.du) * MG.jya(k) + sidePoly(dm.evec, cm.du) * MG.jya(2 * (cm.c.moon - cm.c.sun) - k) + sidePoly(dm.vari, cm.du) * MG.jya(2 * (cm.c.moon - cm.c.sun)));
  const F = lam - cm.c.rahu;
  let beta = (Mo.incl || 4.5) * MG.jya(F) + termSum(Mo.latTerms, [cm.B[0], cm.B[1], cm.B[2], F, ...cm.B.slice(4)], cm.Ts);
  // the pāta's vṛddhi inside the latitude (2026-10-29): the Moon crosses the Sun's path where its own pāta is, which runs off the
  // mean one as Σ cₖ·Tˢᵏ (record: latVrddhi[k] for the power k) — seen as koṭijyā(F) × that; found from the crossings against NASA's
  if (Mo.latVrddhi) { let p = 0, x = 1; for (const ck of Mo.latVrddhi) { p += ck * x; x *= cm.Ts; } beta += p * MG.kojya(F); }
  if (dm) beta += sidePoly(dm.incl, cm.du) * MG.jya(F);
  if (cm.du) [lam, beta] = dirghaPhala('moon', cm, lam, beta);
  return { lam, beta, kendra: k };
}

/** A star-planet on Nīlakaṇṭha's construction: the heliocentric manda-sphuṭa on its kakṣyā, set on the true Sun. */
function planetCore(p, cm, Q, sun) {
  const H = cm.c[p], k = H - cm.c[p + 'Apogee'];
  const Bp = cm.B.slice(); Bp[10] = k;
  const h = mod360(H - MG.capaOfJya(Q.q * MG.jya(k)) + (Q.m2 || 0) * MG.jya(2 * k) + termSum(Q.helioTerms, Bp, cm.Ts) + (Q.dH || 0));
  const r = Q.a * (1 + Q.e * MG.kojya(k) + (Q.e2 || 0) * MG.kojya(2 * k)) * (1 + termSum(Q.radialTerms, Bp, cm.Ts) + (Q.dR || 0));
  // outside the window the Earth's eccentricity follows the Sun's own measured drift: δλ = −2δe·jyā κ, so δr = δe·koṭijyā κ
  const ks = sun.kendra, dE = cm.du && cm.du.d.sun ? -sidePoly(cm.du.d.sun.eq, cm.du) * Math.PI / 360 : 0;
  const Rs = (1 + ((Q.sunE || 0) + dE) * MG.kojya(ks) + (Q.sunE2 || 0) * MG.kojya(2 * ks)) * (1 + termSum(Q.sunRadTerms, Bp, cm.Ts));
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
const CORE = new WeakMap();
/** The core of a record entry: the construction with only its geocentric phala (geoTerms, sunRadTerms — the Earth's side of the
 *  figure); the planet's own orbit's phala (helio, radial, plane, latitude) left to the dīrgha record. */
function coreOf(Q) { let b = CORE.get(Q); if (!b) { b = { ...Q }; for (const f of ['helioTerms', 'radialTerms', 'nodeTerms', 'incTerms', 'latTerms']) b[f] = []; CORE.set(Q, b); } return b; }
/** A star-planet. Inside the measured window, the full record. Outside it, the dīrgha record (mode 'full' or 'core' or 'bare'
 *  for the construction; its slots on the manda ratio, the kakṣyā's eccentricity and the inclination; its dīrgha-phala). */
function planetAt(p, cm, P, sun) {
  const Q = P[p], du = cm.du, dp = du && du.d.planets && du.d.planets[p];
  if (!dp) return planetCore(p, cm, Q, sun);
  const base = dp.mode === 'bare' ? bareOf(Q) : dp.mode === 'core' ? coreOf(Q) : Q, X = { ...base };
  X.q = base.q + sidePoly(dp.q, du); X.e = base.e + sidePoly(dp.e, du); X.incl = (base.incl || 0) + sidePoly(dp.incl, du);
  const kp = cm.c[p] - cm.c[p + 'Apogee'];
  [X.dH, X.dR] = dirghaHR(p, cm, kp);
  const x = planetCore(p, phalaCm(p, cm), X, sun), [lam, beta] = dirghaPhala(p, cm, x.lam, x.beta, kp);
  return { ...x, lam, beta, outside: 'dirgha' };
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
/** The grahas at civil ahargaṇa t (the engine's day, D13 meridian): carried to the record's own day (meridian.recordDays, owner rule A
 *  2026-11-02), moved onto uniform days by the kāla-bīja, then means → bīja → manda/śīghra → phala. */
function grahasAt(t, P) {
  t = require('./meridian.js').recordDays(t);
  t += kalaBija(t, P.kala) / 86400;
  const cm = correctedMeans(t, P), sun = sunAt(cm, P), moon = moonAt(cm, P);
  const rahu = mod360(cm.c.rahu + termSum(P.rahu.terms, cm.B, cm.Ts));
  const out = { sun: { lam: sun.lam, beta: 0 }, moon: { lam: moon.lam, beta: moon.beta }, rahu: { lam: rahu, beta: 0 }, ketu: { lam: mod360(rahu + 180), beta: 0 } };
  for (const p of PLANETS) if (P[p]) { const x = planetAt(p, cm, P, sun); out[p] = { lam: x.lam, beta: x.beta, karna: x.rho, helio: x.helio }; }
  const dh = require('./ss8-dhruva.js').dhruvaDeg(t);   // the served zero is SS 8's Citrā (D21, 2026-10-31): a rotation at the boundary, the measured frame inside
  for (const k of Object.keys(out)) out[k].lam = mod360(out[k].lam + dh);
  return out;
}

let PATRA = null;
/** The measured record (bija-patra.json). */
function patra() {
  if (!PATRA) {
    PATRA = attachBandha(require('./_records.js').load('bija-patra.json'));
    const V = require('./bija-vyakhya.js');   // the reading of every term family (SS 12.73–80), beside the measured numbers — not a number itself
    Object.defineProperty(PATRA, 'vyakhya', { value: Object.freeze({ patha: V.PATHA, families: V.FAMILIES, support: V.SUPPORT, moon: V.MOON_NAMED, explain: (body) => V.explain((PATRA.params[body] || {}).terms, body) }), enumerable: false });
  }
  return PATRA;
}
/** The nine grahas at an ahargaṇa (civil days since Laṅkā midnight at the Kali start; BigInt, Rational or number). */
function bijaGrahas(ahargana) {
  const t = typeof ahargana === 'bigint' ? Number(ahargana) : (ahargana && ahargana.toNumber ? ahargana.toNumber() : Number(ahargana));
  const rec = patra();
  const g = grahasAt(t, rec.params);
  return { t, frame: rec.frame, technique: rec.technique, vyakhya: rec.vyakhya && rec.vyakhya.patha.principle, grahas: g };
}

module.exports = { REV, KALPA_APSIS, KALPA_NODE, PLANETS, BASIS, BIJA_MADHYA, WINDOW_T, PHALA_FAMILIES, textMeans, bijaTime, correctedMeans, sunAt, moonAt, planetAt, planetCore, bareOf, coreOf, grahasAt,
  dirghaOf, dirghaPhala, dirghaHR, dirghaB,
  kalaBija, mandaPhala, paridhi, termSum, termParts, phalaCm, prakashaVakrata, bijaGrahas, patra, wrap, mod360, BANDHA, BANDHA_BODIES, BANDHA_N, BANDHA_EPOCH, attachBandha, bandhaFor, boundMeans, deriveBandha };
