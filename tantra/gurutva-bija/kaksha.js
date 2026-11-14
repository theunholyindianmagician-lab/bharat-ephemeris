'use strict';
/**
 * kaksha.js — गुरुत्व-बीज: the owner's gravity carried to the owner's sky (the shastra-patha technique)
 * =====================================================================================================
 * Law: the owner's complete force (dop853-nbody.js evalRhs — Newton n-body, EIH first post-Newtonian, 2PN, the Earth's J2 on the
 *      Moon, the lunar figure, the tidal acceleration), integrated by his Gauss–Radau method (radau.js), forward and backward from
 *      one epoch (the force file's own time-sign switch).
 * Seeds: every starting state from the Sūrya-Siddhānta (gurutva-purna.system: the revolutions, apsides, nodes, epicycles and
 *      latitudes of SS 1–2; the Moon as the owner fitted it to the text, corpus/gurutva/purna.json) — and aruṇa and varuṇa, which the
 *      text does not have, seeded as circles on the owner's own series' measured means.
 * Bīja: the starting place and motion of every body corrected (asakṛt, Levenberg–Marquardt) until the integrated sky meets the
 *      owner's sky; with a slowly turning frame (three small angles, each a + b·T + c·T²) between the text's fixed ecliptic and the
 *      sky's sidereal ecliptic of date.
 * Sky: geocentric, light-time (the body where it was when the light left) and aberration (the Earth's motion, τ·v⊕), in the text's
 *      sidereal frame. Constants borrowed by the force file (GMs, J2, the lunar figure, c, the AU) are read from it, never restated.
 */
const BEO = require('../_roots.js').BEO;
const GP = require(BEO + 'gurutva-purna.js');
const NB = require(BEO + 'dop853-nbody.js');
const Rd = require(BEO + 'radau.js');
const G = require(BEO + 'gurutva.js');
const PURNA = require(BEO + 'corpus/gurutva/purna.json');
const EL = require(BEO + 'corpus/research/parampara-apply.json').measured.candidates['kerala+all+bija'].elements;

const D2R = Math.PI / 180, R2D = 180 / Math.PI, AS = 180 / Math.PI * 3600, LANKA = require(require('../_roots.js').YANTRA + 'meridian.js').RECORD_MERIDIAN_DEG / 360;   // the record's own day (meridian.js RECORD_MERIDIAN_DEG, D13 rule A)
const C = 299792458 * 86400 / (NB.AU_KM * 1000);              // light, AU/day (from the force file's AU)
const JD0 = 2396758.5, JD1 = 2506332.5, STEP = 4;             // the window and the sky's grid (TT)
const EPOCH_JD = JD0 + STEP * 16141;                           // 2461322.5 TT: the grid instant next after the owner's Moon epoch
const NBOD = 10;                                               // Sun Me V Earth Moon Ma J Sa, aruṇa, varuṇa
const GM = Float64Array.from(NB.STANDARD_GM.slice(0, NBOD));
const SKY = ['surya', 'candra', 'mangala', 'budha', 'guru', 'shukra', 'shani'];
const BODY_OF = { surya: 0, budha: 1, shukra: 2, candra: 4, mangala: 5, guru: 6, shani: 7 };
const FORCE = { relativistic: true, lunarFigure: true, lunarTide: true };   // the force file's defaults (blocks 1–8)

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Integrate { pos, vel } (barycentric, the force file's frame) for `days` (negative: backward), sampling every STEP days. */
function integrate(pos, vel, days, opts = {}) {
  const n = NBOD, dim = 3 * n, sign = days < 0 ? -1 : 1;
  const x0 = new Float64Array(dim), v0 = new Float64Array(dim);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { x0[3 * i + k] = pos[i][k]; v0[3 * i + k] = sign * vel[i][k]; }
  const y = new Float64Array(2 * dim), dy = new Float64Array(2 * dim), force = { ...FORCE, t: 0, timeSign: sign };
  let ev = 0; const evMax = opts.evMax || 50000 + Math.abs(days) * 400;   // a runaway orbit (a trial step too far) is cut off
  const accel = (xx, vv, t, out) => { if (++ev > evMax) throw new Error('kaksha: integration ran away'); y.set(xx, 0); y.set(vv, dim); force.t = t; NB.evalRhs(y, GM, dy, force); for (let i = 0; i < dim; i++) out[i] = dy[dim + i]; };
  const res = Rd.integrate(x0, v0, accel, Math.abs(days), { epsilon: opts.epsilon || 1e-10, maxStep: opts.maxStep || 2, sample: opts.sample || STEP });
  return res.samples.map((s) => ({ t: sign * s.t, x: s.x, v: sign === 1 ? s.v : s.v.map((c) => -c) }));
}

/** The text-seeded ten-body state at EPOCH_JD (barycentric, force frame), and the text frame's rotations. */
function seed() {
  const el = PURNA.fitted.initialOsculating;
  const moonEl = { a: el.aAU, e: el.e, i: el.iDeg * D2R, node: el.nodeDeg * D2R, peri: el.perigeeDeg * D2R, L: el.meanLongitudeDeg * D2R };
  const sys = GP.system(PURNA.epoch.kaliDay, moonEl, {});
  const pos = sys.pos.map((p) => p.slice()), vel = sys.vel.map((v) => v.slice());
  // aruṇa and varuṇa: circles in the text's ecliptic at the owner's measured means, moved into the text frame through the Earth
  const jdK = PURNA.epoch.kaliDay + require(require('../_roots.js').YANTRA + 'meridian.js').KALI_JD0 - LANKA, at = (e) => e.a0 + e.n * (jdK - 2451545);
  const eh = sys.frame.toEcl([0, 1, 2].map((k) => sys.pos[3][k] - sys.pos[0][k])), lamE = Math.atan2(eh[1], eh[0]) * R2D;
  for (const [X, key] of [['Ur', 8], ['Ne', 9]]) {
    const L = (at(EL['L_' + X]) - at(EL.L_E) + lamE) * D2R, n = EL['L_' + X].n * D2R, a = Math.cbrt((GM[0] + GM[key]) / (n * n));
    const p = sys.frame.toEq([a * Math.cos(L), a * Math.sin(L), 0]), v = sys.frame.toEq([-a * n * Math.sin(L), a * n * Math.cos(L), 0]);
    pos[key] = p.map((c, k) => c + pos[0][k]); vel[key] = v.map((c, k) => c + vel[0][k]);
  }
  barycentre(pos, vel);
  // carry the system from the Moon's epoch to the grid instant
  const dt = EPOCH_JD - jdK, s = integrate(pos, vel, dt, { sample: dt }).pop();
  const P = [], V = []; for (let i = 0; i < NBOD; i++) { P.push(Array.from(s.x.subarray(3 * i, 3 * i + 3))); V.push(Array.from(s.v.subarray(3 * i, 3 * i + 3))); }
  return { pos: P, vel: V, frame: sys.frame, ayanamsha: sys.ayanamsha };
}
function barycentre(pos, vel) {
  let M = 0; const Pm = [0, 0, 0], Cm = [0, 0, 0];
  for (let i = 0; i < NBOD; i++) { M += GM[i]; for (let k = 0; k < 3; k++) { Pm[k] += GM[i] * vel[i][k]; Cm[k] += GM[i] * pos[i][k]; } }
  for (let i = 0; i < NBOD; i++) for (let k = 0; k < 3; k++) { pos[i][k] -= Cm[k] / M; vel[i][k] -= Pm[k] / M; }
}

/** Equal-element (equinoctial) form of a two-body state — a, mean longitude L, k = e·cos ϖ, h = e·sin ϖ, q = tan(i/2)·cos ☊,
 *  p = tan(i/2)·sin ☊ — smooth through e → 0 and i → 0 (aruṇa and varuṇa are seeded as circles in the ecliptic). */
function toElements(r, v, mu) {
  const rm = Math.hypot(...r), v2 = v[0] * v[0] + v[1] * v[1] + v[2] * v[2], a = 1 / (2 / rm - v2 / mu);
  const hv = cross(r, v), hm = Math.hypot(...hv), w = hv.map((c) => c / hm);
  const p = w[0] / (1 + w[2]), q = -w[1] / (1 + w[2]);                    // tan(i/2)·(sin ☊, cos ☊)
  const d = 1 + p * p + q * q, f = [(1 - p * p + q * q) / d, 2 * p * q / d, -2 * p / d], g = [2 * p * q / d, (1 + p * p - q * q) / d, 2 * q / d];
  const vh = cross(v, hv), ev = [0, 1, 2].map((k) => vh[k] / mu - r[k] / rm);
  const k = ev[0] * f[0] + ev[1] * f[1] + ev[2] * f[2], h = ev[0] * g[0] + ev[1] * g[1] + ev[2] * g[2];
  const X1 = r[0] * f[0] + r[1] * f[1] + r[2] * f[2], Y1 = r[0] * g[0] + r[1] * g[1] + r[2] * g[2];
  const s = Math.sqrt(1 - h * h - k * k), b = 1 / (1 + s);
  const cF = k + ((1 - k * k * b) * X1 - h * k * b * Y1) / (a * s), sF = h + ((1 - h * h * b) * Y1 - h * k * b * X1) / (a * s);
  const F = Math.atan2(sF, cF), L = F + h * Math.cos(F) - k * Math.sin(F);
  return { a, L, k, h, q, p };
}
function fromElements(el, mu) {
  const { a, L, k, h, q, p } = el;
  let F = L; for (let it = 0; it < 50; it++) { const dF = (F + h * Math.cos(F) - k * Math.sin(F) - L) / (1 - h * Math.sin(F) - k * Math.cos(F)); F -= dF; if (Math.abs(dF) < 1e-15) break; }
  const s = Math.sqrt(1 - h * h - k * k), b = 1 / (1 + s), cF = Math.cos(F), sF = Math.sin(F), n = Math.sqrt(mu / (a * a * a));
  const rr = a * (1 - k * cF - h * sF);
  const X1 = a * ((1 - h * h * b) * cF + h * k * b * sF - k), Y1 = a * (h * k * b * cF + (1 - k * k * b) * sF - h);
  const dX = a * a * n / rr * (h * k * b * cF - (1 - h * h * b) * sF), dY = a * a * n / rr * ((1 - k * k * b) * cF - h * k * b * sF);
  const d = 1 + p * p + q * q, f = [(1 - p * p + q * q) / d, 2 * p * q / d, -2 * p / d], g = [2 * p * q / d, (1 + p * p - q * q) / d, 2 * q / d];
  return { x: [0, 1, 2].map((c) => X1 * f[c] + Y1 * g[c]), v: [0, 1, 2].map((c) => dX * f[c] + dY * g[c]) };
}

/**
 * The bīja on the starting states, in the paramparā's own slots: for the Earth–Moon centre (about the Sun), the Moon (about the
 * Earth) and Me V Ma J Sa aruṇa varuṇa (about the Sun), six numbers each — the mean longitude (dhruva, 1e-7 rad), the mean
 * distance (and so the motion; ln a, 1e-7), the apsis-and-eccentricity pair (k, h; 1e-7) and the node-and-inclination pair
 * (q, p; 1e-7) — corrections to the osculating elements of the text-seeded state, in the text's ecliptic. 54 numbers.
 */
const PARAM_BODIES = ['emb', 'moon', 1, 2, 5, 6, 7, 8, 9];
function applyBija(base, p, frame) {
  const F = frame || base.frame;
  const pos = base.pos.map((q) => q.slice()), vel = base.vel.map((q) => q.slice());
  const muE = GM[3], muM = GM[4], f = muM / (muE + muM);
  const ecl = (vec) => F.toEcl(vec), eq = (vec) => F.toEq(vec);
  const rel = (i, o) => ({ x: ecl([0, 1, 2].map((k) => pos[i][k] - pos[o][k])), v: ecl([0, 1, 2].map((k) => vel[i][k] - vel[o][k])) });
  const E = rel(3, 0), Mo = rel(4, 0), geoM = rel(4, 3);
  const emb = { x: [0, 1, 2].map((k) => E.x[k] * (1 - f) + Mo.x[k] * f), v: [0, 1, 2].map((k) => E.v[k] * (1 - f) + Mo.v[k] * f) };
  const bump = (st, mu, j) => {
    const el = toElements(st.x, st.v, mu);
    el.L += 1e-7 * p[j]; el.a *= Math.exp(1e-7 * p[j + 1]); el.k += 1e-7 * p[j + 2]; el.h += 1e-7 * p[j + 3]; el.q += 1e-7 * p[j + 4]; el.p += 1e-7 * p[j + 5];
    return fromElements(el, mu); };
  const embN = bump(emb, GM[0] + muE + muM, 0), moonN = bump(geoM, muE + muM, 6);
  const H = Array.from({ length: NBOD }, () => ({ x: [0, 0, 0], v: [0, 0, 0] }));
  H[3] = { x: embN.x.map((c, k) => c - f * moonN.x[k]), v: embN.v.map((c, k) => c - f * moonN.v[k]) };
  H[4] = { x: H[3].x.map((c, k) => c + moonN.x[k]), v: H[3].v.map((c, k) => c + moonN.v[k]) };
  [1, 2, 5, 6, 7, 8, 9].forEach((i, q) => { H[i] = bump(rel(i, 0), GM[0] + GM[i], 12 + 6 * q); });
  const P = H.map((h) => eq(h.x)), V = H.map((h) => eq(h.v));
  barycentre(P, V);
  return { pos: P, vel: V };
}

/** Two-way run over the window: samples every STEP days from JD0 to JD1 (TT), each { jd, x, v }. */
function runWindow(state, opts = {}) {
  const back = integrate(state.pos, state.vel, JD0 - EPOCH_JD, opts), fwd = integrate(state.pos, state.vel, JD1 - EPOCH_JD, opts);
  const all = [...back.slice(1).reverse(), ...fwd];
  return all.map((s) => ({ jd: EPOCH_JD + s.t, x: s.x, v: s.v }));
}

/** Apparent geocentric direction of body i at a sample: light-time by a Taylor step (the Kepler pull for the second order) and
 *  aberration by τ·v⊕; returned in the text's fixed ecliptic as [λ°, β°]. */
function skyOf(s, i, frame) {
  const xe = [s.x[9], s.x[10], s.x[11]], ve = [s.v[9], s.v[10], s.v[11]];
  const xb = [s.x[3 * i], s.x[3 * i + 1], s.x[3 * i + 2]], vb = [s.v[3 * i], s.v[3 * i + 1], s.v[3 * i + 2]];
  const xs = [s.x[0], s.x[1], s.x[2]];
  const hb = [0, 1, 2].map((k) => xb[k] - xs[k]), rh = Math.hypot(...hb), kep = i === 0 ? 0 : (GM[0] / (rh * rh * rh));
  let u = [0, 1, 2].map((k) => xb[k] - xe[k]), tau = Math.hypot(...u) / C;
  for (let it = 0; it < 3; it++) {
    const ret = [0, 1, 2].map((k) => xb[k] - tau * vb[k] - 0.5 * tau * tau * kep * hb[k]);
    u = [0, 1, 2].map((k) => ret[k] - xe[k]); tau = Math.hypot(...u) / C;
  }
  // the Sun bends the light (the owner's relativistic physics, as his sky has it): p′ = p + w·p×(e×q), w = (2GM☉/c²)/(E·q·(q+e))
  if (i !== 0 && i !== 4) {
    const ru = Math.hypot(...u), pu = u.map((c) => c / ru);
    const ret = [0, 1, 2].map((k) => xb[k] - tau * vb[k] - xs[k]), rq = Math.hypot(...ret), q = ret.map((c) => c / rq);
    const eh = [0, 1, 2].map((k) => xe[k] - xs[k]), E = Math.hypot(...eh), e = eh.map((c) => c / E);
    const w = 2 * GM[0] / (C * C) / E / Math.max(q[0] * (q[0] + e[0]) + q[1] * (q[1] + e[1]) + q[2] * (q[2] + e[2]), 1e-9);
    const pe = cross(pu, cross(e, q));
    u = [0, 1, 2].map((k) => ru * (pu[k] + w * pe[k]));
  }
  const app = [0, 1, 2].map((k) => u[k] + tau * ve[k]);
  const e = frame.toEcl(app), r = Math.hypot(...e);
  return [((Math.atan2(e[1], e[0]) * R2D) % 360 + 360) % 360, Math.asin(e[2] / r) * R2D];
}

module.exports = { toElements, fromElements, D2R, R2D, AS, LANKA, C, JD0, JD1, STEP, EPOCH_JD, NBOD, GM, SKY, BODY_OF, FORCE, integrate, seed, applyBija, runWindow, skyOf, barycentre, PARAM_BODIES };
