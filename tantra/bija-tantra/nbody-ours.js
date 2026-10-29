'use strict';
// nbody-ours.js — our own N-body: the owner's IAS15 and force model (Newton + EIH 1PN; the figures and tides off — they need an
// orientation the text does not give), from our bīja at the Kali start (the text's locks: every mean place, ucca, pāta, e, i),
// with the masses from the locks: Guru, Śani (masses-fb.json, the 2:5 zero-sum, forward–backward), Śukra and the Earth–Moon
// (masses-from-locks.json, the synodic locks), the Moon's share and distance (moon-fb.json, the D-pulse). Budha and Maṅgala,
// whose masses the locks did not fix, massless. Every seed rate tuned (the bīja-saṃskāra of the seed) until the N-body's own
// mean motion is the text's bhagaṇa; then the run from the Kali start to 2300 CE, recording every 2 days the geocentric
// longitude of the Sun, Moon, Budha, Śukra, Maṅgala, Guru, Śani and the Moon's true (osculating) node, in the text's frame.
// Usage: node nbody-ours.js tune | run
const fs = require('fs');
const T = require('../../purnanka-bandha-tantra.js');
const IAS = require('/Users/theunholyindianmagician/Desktop/BHARAT-SOVEREIGN-ENGINE/src/physics/ias15-gauss-radau.js');
const { unwrap, lsq, lineFit } = require('./pulse.js');
const { state } = require('./masses-fb.js');
const { fromJacobi } = require('./jacobi.js');
const S = T.bijaSeed(), GM = S.GMsun, C = 1577917828, D2R = Math.PI / 180;
const NAMES = ['sun', 'mercury', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
const REV = { mercury: 17937060, venus: 7022376, earth: 4320000, mars: 2296832, jupiter: 364220, saturn: 146568, moon: 57753336 };
const nText = Object.fromEntries(Object.entries(REV).map(([k, R]) => [k, 2 * Math.PI * R / C]));
const L = require('../gurutva/masses-from-locks.json').masses, FB = require('./masses-fb.json'), MO = require('./moon-fb.json');
const MU = { mercury: 0, venus: L.venus, earth: MO.muEarth, moon: MO.muMoon, mars: 0, jupiter: FB.muJ, saturn: FB.muS };
const OPT = { relativistic: true, lunarFigure: false, lunarTide: false, lunarLibration: false, earthZonals: false, earthTides: false, sunJ2: false, figureSun: false, maxStep: 2 };
const gm = NAMES.map((k) => (k === 'sun' ? GM : (MU[k] || 0) * GM));
const TUNE = __dirname + '/nbody-tune.json';
function seed(aScale = {}) {
  // Jacobi coordinates (jacobi.js): outward from the Sun, each orbit about the barycentre of everything inside it, on a Kepler
  // orbit under the inner masses plus its own; the Earth–Moon pair as one orbit, the Moon about the Earth inside it. Guru's and
  // Śani's radii from masses-fb.json, carried to their full inner mass so that their Kepler rates stay the text's.
  const g = (k) => (MU[k] || 0) * GM, gEM = g('earth') + g('moon'), order = [['mercury', g('mercury')], ['venus', g('venus')], ['earth', gEM], ['mars', g('mars')], ['jupiter', g('jupiter')], ['saturn', g('saturn')]];
  let Min = GM; const items = [];
  for (const [k, gk] of order) {
    let a;
    if (k === 'jupiter') a = FB.aJ * Math.cbrt((Min + gk) / (GM + gk));
    else if (k === 'saturn') a = FB.aS * Math.cbrt((Min + gk) / (GM + g('jupiter') + gk));
    else a = Math.cbrt((Min + gk) / nText[k] ** 2) * (aScale[k] || 1);
    items.push({ key: k, gm: gk, rel: state(S.bodies[k], a, Min + gk) }); Min += gk;
  }
  const J = fromJacobi(GM, items.map((x) => ({ gm: x.gm, rel: x.rel }))), at = Object.fromEntries(items.map((x, i) => [x.key, { pos: J.P[i + 1], vel: J.V[i + 1] }]));
  const mb = S.bodies.moon, mo = state({ e: mb.e, L: mb.L, varpi: mb.varpi, Om: mb.Om, i: mb.i }, MO.aMoonAU * (aScale.moon || 1), gEM), q = g('moon') / gEM, emb = at.earth;
  const body = { ...at, earth: { pos: emb.pos.map((x, c) => x - q * mo.pos[c]), vel: emb.vel.map((x, c) => x - q * mo.vel[c]) }, moon: { pos: emb.pos.map((x, c) => x + (1 - q) * mo.pos[c]), vel: emb.vel.map((x, c) => x + (1 - q) * mo.vel[c]) } };
  const P = [], V = [];
  for (const k of NAMES) { if (k === 'sun') { P.push(J.P[0]); V.push(J.V[0]); } else if (body[k]) { P.push(body[k].pos); V.push(body[k].vel); } else { P.push([1e6 + NAMES.indexOf(k) * 1e3, 0, 0]); V.push([0, 0, 0]); } }
  return { P, V };
}
// osculating perihelion (from the eccentricity vector) and node (from the angular momentum) of r, v about a centre of GM mu
function apseNode(r, v, mu) {
  const rr = Math.hypot(...r), v2 = v[0] ** 2 + v[1] ** 2 + v[2] ** 2, rv = r[0] * v[0] + r[1] * v[1] + r[2] * v[2];
  const ev = [0, 1, 2].map((c) => ((v2 - mu / rr) * r[c] - rv * v[c]) / mu), h = [r[1] * v[2] - r[2] * v[1], r[2] * v[0] - r[0] * v[2], r[0] * v[1] - r[1] * v[0]];
  return [Math.atan2(ev[1], ev[0]), Math.atan2(h[0], -h[1])];
}
// geocentric places from a snapshot (the text's frame: the seed's ecliptic, sidereal, fixed), the Moon's perigee and node, and each
// planet's heliocentric perihelion and node (the Earth's for the Earth–Moon barycentre)
function places(B) {
  const s = B[0].pos, sv = B[0].vel, e = B[3].pos, ev = B[3].vel, lon = (p) => Math.atan2(p[1] - e[1], p[0] - e[0]);
  const m = B[4].pos.map((x, c) => x - e[c]), mv = B[4].vel.map((x, c) => x - ev[c]), [mPer, mNode] = apseNode(m, mv, GM * (MU.earth + MU.moon));
  const q = MU.moon / (MU.earth + MU.moon), emb = e.map((x, c) => x + q * (B[4].pos[c] - x)), embv = ev.map((x, c) => x + q * (B[4].vel[c] - x));
  const hel = (p, v, mu) => apseNode(p.map((x, c) => x - s[c]), v.map((x, c) => x - sv[c]), GM * (1 + mu));
  const out = [lon(s), Math.atan2(m[1], m[0]), lon(B[1].pos), lon(B[2].pos), lon(B[5].pos), lon(B[6].pos), lon(B[7].pos), mNode, mPer];
  for (const [k, P, V] of [['mercury', B[1].pos, B[1].vel], ['venus', B[2].pos, B[2].vel], ['earth', emb, embv], ['mars', B[5].pos, B[5].vel], ['jupiter', B[6].pos, B[6].vel], ['saturn', B[7].pos, B[7].vel]])
    out.push(...hel(P, V, k === 'earth' ? MU.earth + MU.moon : MU[k] || 0));
  return out;
}
const COLS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'moonNode', 'moonPerigee',
  'mercuryPeri', 'mercuryNode', 'venusPeri', 'venusNode', 'earthPeri', 'earthNode', 'marsPeri', 'marsNode', 'jupiterPeri', 'jupiterNode', 'saturnPeri', 'saturnNode'];
const W = COLS.length + 1;
/** run from the seed for `years`, every `step` days, in segments; calls onSample(t, snapshot bodies). */
function run(sd, years, step, onSample, seg = 3652.5) {
  let P = sd.P, V = sd.V, t0 = 0; const end = years * 365.25;
  while (t0 < end - 1e-9) {
    const len = Math.min(seg, end - t0), days = []; for (let d = step; d <= len + 1e-9; d += step) days.push(d);
    if (!days.length) break;                                   // less than one step left
    const res = IAS.propagate(P, V, days, { ...OPT, gm }).results;
    for (let k = 0; k < res.length; k++) onSample(t0 + days[k], res[k].bodies);
    const last = res[res.length - 1].bodies; P = last.map((b) => b.pos); V = last.map((b) => b.vel); t0 += days[days.length - 1];
  }
}
function tune(rounds = 4, years = 200) {
  let aScale = fs.existsSync(TUNE) ? JSON.parse(fs.readFileSync(TUNE, 'utf8')).aScale : {};
  for (let r = 0; r < rounds; r++) {
    const t0 = Date.now(), tt = [], lam = { mercury: [], venus: [], earth: [], mars: [], moon: [] };
    run(seed(aScale), years, 5, (t, B) => { tt.push(t); const s = B[0].pos, e = B[3].pos, m = B[4].pos, q = MU.moon / (MU.earth + MU.moon), emb = e.map((x, c) => x + q * (m[c] - x));
      for (const k of ['mercury', 'venus', 'mars']) { const p = B[NAMES.indexOf(k)].pos; lam[k].push(Math.atan2(p[1] - s[1], p[0] - s[0])); }
      lam.earth.push(Math.atan2(emb[1] - s[1], emb[0] - s[0])); lam.moon.push(Math.atan2(m[1] - e[1], m[0] - e[0])); });
    const tc = Float64Array.from(tt, (x) => x / 36525), ratio = {};
    for (const k in lam) { const y = unwrap(lam[k]), f = lineFit(tc, y), mk = (i) => f.a + f.b * tc[i], cols = [(i) => 1, (i) => tc[i]];
      for (let q = 1; q <= 4; q++) cols.push((i) => Math.cos(q * mk(i)), (i) => Math.sin(q * mk(i)));
      ratio[k] = lsq(tt.length, y, cols)[1] / 36525 / nText[k]; }
    console.log(`tune round ${r + 1} (${((Date.now() - t0) / 1000).toFixed(0)} s): ` + Object.entries(ratio).map(([k, v]) => `${k} ${((v - 1) * 1e9).toFixed(2)}e-9`).join(', '));
    aScale = Object.fromEntries(Object.keys(lam).map((k) => [k, (aScale[k] || 1) * Math.pow(ratio[k], 2 / 3)]));
    fs.writeFileSync(TUNE, JSON.stringify({ aScale, ratio, round: r + 1 }, null, 1));
    if (Math.max(...Object.values(ratio).map((v) => Math.abs(v - 1))) < 2e-10) break;
  }
}
if (require.main === module) {
  if (process.argv[2] === 'tune') tune(+(process.argv[3] || 4), +(process.argv[4] || 200));
  else {
    const aScale = JSON.parse(fs.readFileSync(TUNE, 'utf8')).aScale, YEARS = (2300 - -3101) + 0.2, STEP = 2;
    const n = Math.floor(YEARS * 365.25 / STEP), buf = new Float64Array((n + 1) * W); let k = 0; const t0 = Date.now();
    run(seed(aScale), YEARS, STEP, (t, B) => { if (k > n) return; buf[W * k] = t; const p = places(B); for (let j = 0; j < W - 1; j++) buf[W * k + 1 + j] = p[j]; k++;
      if (k % 91311 === 0) console.log(`  ${(t / 365.25 - 3101).toFixed(0)} CE (${((Date.now() - t0) / 60000).toFixed(1)} min)`); });
    fs.writeFileSync(__dirname + '/nbody-ours.bin', Buffer.from(buf.buffer, 0, k * W * 8));
    fs.writeFileSync(__dirname + '/nbody-ours.meta.json', JSON.stringify({ samples: k, width: W, columns: ['t (civil days from the Kali start)', ...COLS], units: 'rad; the text\'s frame (the seed\'s ecliptic, sidereal, fixed); the seven grahas geocentric longitudes; the Moon\'s node and perigee geocentric osculating; the planets\' perihelion and node heliocentric osculating', masses: MU, aScale, minutes: (Date.now() - t0) / 60000 }, null, 1));
    console.log(`done: ${k} samples in ${((Date.now() - t0) / 60000).toFixed(1)} min`);
  }
}
module.exports = { seed, run, places, MU, NAMES, COLS, W };
