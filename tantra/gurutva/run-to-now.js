// our own N-body from the bīja at the Kali start to 2026-10-27 12:00 IST on the lattice, in one of two mass sets:
//   locks — the masses measured from the locks in the owner's sky (masses-from-locks.json); Mercury and Mars, which the locks
//           did not fix, massless; the Earth–Moon as one body
//   text  — the text's own: Kepler on the Sun's and the Moon's orbits about the Earth (12.85, 12.86, the bhagaṇas):
//           (m☉ + m⊕)/(m⊕ + m☾) = (a☉/a☾)³(T☾/T☉)²; m☾/m⊕ = (480/1600)³ (4.1, the Earth's diameter verse); the Moon a body;
//           the five planets massless (the text gives them no mass)
// The bīja-saṃskāra first (every seed rate tuned until the N-body's own mean motion is the text's bhagaṇa), then the run.
const fs = require('fs'), J = require('../../gurutva/purnanka-gurutva-jala.js');
const { Q } = require(require('../_roots.js').YANTRA + 'spanda-lattice.js'), GE = require(require('../_roots.js').YANTRA + 'purnanka-graha-engine.js');
const mode = process.argv[2] || 'locks';
let mu, moon = false;
if (mode === 'locks') mu = { ...require('./masses-from-locks.json').masses, mercury: 0, mars: 0 };
else {
  const ratio = (4331500 / 324000) ** 3 * (4320000 / 57753336) ** 2, mMoonE = (480 / 1600) ** 3, sunE = ratio * (1 + mMoonE) - 1;
  mu = { earth: 1 / sunE, moon: mMoonE / sunE, mercury: 0, venus: 0, mars: 0, jupiter: 0, saturn: 0 }; moon = true;
  console.log(`the text's masses: (m☉+m⊕)/(m⊕+m☾) = ${ratio.toFixed(6)}, m☾/m⊕ = ${mMoonE}, m☉/m⊕ = ${sunE.toFixed(4)}`);
}
const tune = J.tuneRates(mu, { years: 1000, rounds: 6, tol: 1e-9, moon, log: (r, x) => console.log(mode, 'tuning round', r + 1, Object.entries(x).map(([k, v]) => `${k} ${((v - 1) * 1e9).toFixed(1)}e-9`).join(', ')) });
const S = J.system(mu, { nScale: tune.nScale, moon }), seed = S.state();
fs.writeFileSync(`${__dirname}/bija-seed-${mode}.json`, JSON.stringify({ epoch: 'Kali start, Laṅkā midnight (ahargaṇa 0)', step: '1 civil ghaṭī = 1/60 civil day = N·R/(60·S) spandas of the turn (N = 30⁸, D1/D1c)', unitsPerAU: '30^14', GMsun_AU3_day2: S.GM,
  masses: mu, nScale: tune.nScale, tuning: tune.history, bodies: S.BODIES, x: seed.x.map(String), d: seed.d.map(String) }, null, 1));
const MER = require(require('../_roots.js').YANTRA + 'meridian.js');   // the gurutva-sāraṇī's own day: Laṅkā midnight on the record meridian (RECORD_MERIDIAN_DEG, D13 rule A)
const tNow = 2461340.5 + 6.5 / 24 - MER.KALI_JD0 + MER.RECORD_MERIDIAN_DEG / 360, steps = Math.round(tNow * 60), t0 = Date.now();
for (let k = 0; k < steps; k++) S.step();
const p = S.places(), m360 = (x) => ((x % 360) + 360) % 360, w = (x) => ((x + 540) % 360 + 360) % 360 - 180, E = p.earth.vec;
const geo = (b) => { const v = p[b].vec.map((x, i) => x - E[i]); return m360(Math.atan2(v[1], v[0]) * 180 / Math.PI); };
const q = Q(BigInt(Math.round(S.days() * 1e9)), 10n ** 9n), NASA = require('./nasa-2026-10-27.json').nasa, out = {};   // आधुनिक: NASA's places at this moment, kept inside the engine, only to measure
out.sun = m360(p.earth.lon + 180); for (const b of ['mercury', 'venus', 'mars', 'jupiter', 'saturn']) out[b] = geo(b); if (moon) out.moon = p.moonGeo.lon;
const rows = Object.fromEntries(Object.entries(out).map(([b, v]) => { const text = GE.computeSpashtaGrahaSS(b, q).spashtaDeg; return [b, { nbody: v, text, nasa: NASA[b], minusText: w(v - text) * 60, minusNasa: w(v - NASA[b]) * 60 }]; }));
fs.writeFileSync(`${__dirname}/run-to-now-${mode}.json`, JSON.stringify({ mode, masses: mu, civilDays: S.days(), steps, seconds: (Date.now() - t0) / 1000, places: rows }, null, 1));
console.log(`${mode}: ${steps} steps in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
for (const [b, r] of Object.entries(rows)) console.log(mode, b.padEnd(8), 'N-body', r.nbody.toFixed(4), ' − text', r.minusText.toFixed(1) + '′', ' − NASA', r.minusNasa.toFixed(1) + '′');
