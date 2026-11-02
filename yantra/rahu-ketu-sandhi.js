'use strict';
/**
 * प्रमाण: गणित (the crossings of the Moon's latitude as events; the place and time laws) · दृक् (the tracks fitted on the sky, rahu-ketu-sandhi.json) · स्वामी-परम्परा (owner, 2026-10-28: Rāhu–Ketu served as crossing tracks)
 * rahu-ketu-sandhi.js — राहु-केतु सन्धि: where the Moon really crosses the Sun's path, and the two laws that keep the crossings
 * from being opposite (owner, 2026-10-28: "Rāhu between 1 and 2, Ketu between 0 and 1 — what relation is the world missing?").
 *
 * The pāta as a LINE (the mean pāta, and its Ketu = Rāhu + 180°) is exact by definition: two planes through the Earth
 * meet in a line. The CROSSINGS are events — the Moon on the Sun's path going north (Rāhu) and going south (Ketu) — and they are
 * not opposite, by two relations:
 *   place (Sūrya–Candra, 1–2)   each crossing stands off the mean pāta by A·sin 2(Sūrya − pāta) + …, and the next crossing falls
 *                               short of the last one's opposite by k·sin²(Sūrya − pāta): opposite only when the Sun is on the pāta
 *                               line; the mean shortfall is the pāta's own regression in half a draconic month, 180°·R☊/(R☾ + R☊)
 *   time  (dharti–Candra, 0–1)  the draconic month splits into unequal halves by the Moon's own ellipse: half = T₀ + B·sin ω, ω the
 *                               Moon's apogee from the pāta the half starts at (the half holding the apogee is the longer)
 * The crossings are found from this engine's own Moon (the bīja tier, civil time, latitude zero by bisection); the laws' numbers
 * are measured on those crossings 1850–2150 (rahu-ketu-sandhi.json, scripts/bandha/build-rahu-ketu-sandhi.js) and checked against
 * them (test-bija.js gate 14). The sandhi track joins successive crossings of one kind: Rāhu(t) and Ketu(t) through the real crossings;
 * since 2026-10-29 (owner) these tracks ARE the served Rāhu and Ketu of the bīja tier (purnanka-graha-engine computeAllSpashtaGrahasBija).
 * Measured: the next crossing falls 0° … 1.99° short of the last one's opposite (mean 0.72°); both ends swing together about the mean
 * pāta by up to ±1.9° (the place law), so at one instant the two tracks stand 180° ± 0.34° apart (1950–2050); the two halves of a
 * draconic month run 12.38 … 14.66 days.
 */
const BM = require('./bija-samskara');

const w180 = (x) => ((((x + 180) % 360) + 360) % 360) - 180;
const mod360 = (x) => ((x % 360) + 360) % 360;
const sinD = (x) => Math.sin(x * Math.PI / 180);   // library sine, deliberately: the crossing laws below are a MEASURED record (rahu-ketu-sandhi.json) fitted with this sine; the record keeps its own arithmetic (Mādhava's jyā differs by < 0.01″ and would move the sealed fit). The bīja path itself (bija-samskara) is Mādhava-only.
let REC = null;
const record = () => REC || (REC = require('./_records.js').load('rahu-ketu-sandhi.json'));

/** The engine's Moon (bīja tier) at civil ahargaṇa t, with the means it stands on. */
function moonCivil(t) {
  const P = BM.patra().params, tr = require('./meridian.js').recordDays(t), tu = tr + BM.kalaBija(tr, P.kala) / 86400, cm = BM.correctedMeans(tu, P), m = BM.moonAt(cm, P), s = BM.sunAt(cm, P);   // t: the engine's civil day; tr: the record's
  const dh = require('./ss8-dhruva.js').dhruvaDeg(t);   // served zero (SS 8 Citrā, D21); c stays in the measured frame for the laws' arguments
  return { lam: mod360(m.lam + dh), beta: m.beta, sun: mod360(s.lam + dh), c: cm.c, dh };
}
/** The crossing between civil days a and b (latitudes of opposite signs): { kind, t, lon, sun, meanPata, ω, … }. */
function crossingIn(a, b) {
  let fa = moonCivil(a).beta;
  const up = fa < 0;
  for (let i = 0; i < 60 && b - a > 1e-9; i++) { const m = (a + b) / 2, fm = moonCivil(m).beta; if ((fm < 0) === (fa < 0)) { a = m; fa = fm; } else b = m; }
  const t = (a + b) / 2, x = moonCivil(t), c = x.c, kind = up ? 'rahu' : 'ketu', pata = mod360(c.rahu + x.dh + (up ? 0 : 180));
  return { kind, t, lon: x.lam, sun: x.sun, meanPata: pata, meanRahu: mod360(c.rahu + x.dh), offset: w180(x.lam - pata), args: argsOf(c, x.lam - x.dh, pata - x.dh) };
}
/** The arguments the laws read, at a crossing (degrees). */
function argsOf(c, lon, pata) {
  return { E2: 2 * (c.sun - c.rahu), Ms: c.sun - c.sunApogee, Mm: c.moon - c.moonApogee, D: c.moon - c.sun, omega: c.moonApogee - pata };
}
/** Every crossing between civil days t1 and t2. */
function crossingsBetween(t1, t2, step = 1) {
  const out = []; let a = t1, fa = moonCivil(a).beta;
  while (a < t2) { const b = Math.min(a + step, t2), fb = moonCivil(b).beta; if ((fa < 0) !== (fb < 0)) out.push(crossingIn(a, b)); a = b; fa = fb; }
  return out;
}
/** The last and next crossing of each kind around civil day t. */
function around(t) {
  const xs = crossingsBetween(t - 30, t + 30), last = (k) => xs.filter((x) => x.kind === k && x.t <= t).pop(), next = (k) => xs.find((x) => x.kind === k && x.t > t);
  return { rahu: { last: last('rahu'), next: next('rahu') }, ketu: { last: last('ketu'), next: next('ketu') } };
}
// ── the two laws (numbers measured on the engine's own crossings, rahu-ketu-sandhi.json) ──
const ARG = { 'E2': (a) => a.E2, 'Ms': (a) => a.Ms, 'Mm': (a) => a.Mm, '2Mm': (a) => 2 * a.Mm, '2D-Mm': (a) => 2 * a.D - a.Mm, '2D': (a) => 2 * a.D };
/** Place: a crossing's offset from its mean pāta by the law (degrees). */
function placeLaw(args) { const L = record().place; return L.terms.reduce((s, q) => s + q.s * sinD(ARG[q.arg](args)) + q.c * Math.cos(ARG[q.arg](args) * Math.PI / 180), L.constant); }
/** Time: the half draconic month that starts at a crossing (days), by the law. */
function timeLaw(args) { const L = record().time; return L.T0 + L.sin * sinD(args.omega) + L.cos * Math.cos(args.omega * Math.PI / 180) + L.sin2 * sinD(2 * args.omega) + L.cos2 * Math.cos(2 * args.omega * Math.PI / 180) + L.e2s * sinD(args.E2) + L.e2c * Math.cos(args.E2 * Math.PI / 180); }
/** Place, pair form: the next crossing − this − 180° (degrees), from the Sun's place to the pāta midway and ω at this crossing. */
function pairLaw(sunMinusPataMid, omega) { const L = record().pair; return L.sin2 * sinD(sunMinusPataMid) ** 2 + L.constant + L.ws * sinD(omega) + L.wc * Math.cos(omega * Math.PI / 180); }

/** Rāhu and Ketu at civil day t as the crossings make them: each the line through its own last and next crossing. */
function sandhi(t) {
  const A = around(t), track = (k) => {
    const p = A[k].last, q = A[k].next; if (!p || !q) return null;
    const f = (t - p.t) / (q.t - p.t), lon = mod360(p.lon + f * w180(q.lon - p.lon));
    return { lon, last: { t: p.t, lon: p.lon, offsetFromMeanPata: p.offset, byLaw: placeLaw(p.args) }, next: { t: q.t, lon: q.lon, offsetFromMeanPata: q.offset, byLaw: placeLaw(q.args) } };
  };
  const rahu = track('rahu'), ketu = track('ketu');
  const halves = [A.rahu.last, A.ketu.last, A.rahu.next, A.ketu.next].filter(Boolean).sort((x, y) => x.t - y.t);
  const half = [];
  for (let i = 0; i + 1 < halves.length; i++) { const a = halves[i], b = halves[i + 1]; if (a.kind === b.kind) continue;
    half.push({ from: a.kind, to: b.kind, days: b.t - a.t, byLaw: timeLaw(a.args), omegaDeg: mod360(a.args.omega), placeShortOf180: w180(b.lon - a.lon - 180) }); }
  const R = record();
  return { rahu, ketu, separationMinus180: rahu && ketu ? w180(ketu.lon - rahu.lon - 180) : null, halves: half,
    meanRegressionHalfDraconicDeg: R.meanRegressionHalfDraconicDeg, laws: { place: R.place.note, time: R.time.note, pair: R.pair.note } };
}

module.exports = { moonCivil, crossingsBetween, around, sandhi, placeLaw, timeLaw, pairLaw, argsOf, record };
