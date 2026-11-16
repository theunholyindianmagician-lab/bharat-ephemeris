'use strict';
// baseline.js — every candidate against the owner's N-body sky on the holdout grid (every `step`-th instant)
const P = require('os').homedir() + '/Projects/';
const ref = require(__dirname + '/sandarbha-1850-2150.json');
const MER = require(require('../_roots.js').YANTRA + 'meridian.js');   // the fixture's t is the record's own day: Laṅkā midnight on the meridian it was measured on (meridian.js RECORD_MERIDIAN_DEG, D13 rule A)
const step = Number(process.argv[2] || 25);
const KEYS = ref.keys;                       // surya candra mangala budha guru shukra shani rahu
const wrap = (x) => ((x % 360) + 540) % 360 - 180;
const KH = P + '01_KHAGOLA_CORE_ENGINES/';
const E = require(KH + 'surya-siddhanta-purnanka-engine/purnanka-graha-engine.js');
const SP = require(KH + 'surya-siddhanta-purnanka-engine/shastra-patha');
const BM = require(KH + 'surya-siddhanta-purnanka-engine/bija-samskara.js');
const SG = require(KH + 'anda-purnanka-engine/src/graha/spashta-graha.js');
const DE = require(KH + 'anda-purnanka-engine/src/graha/purnanka-drik-engine.js');
const ST = require(KH + 'bharat-ephemeris-offline/ss-tier.js');
const N = 328050000000;                         // anda's own lattice (2⁷·3⁸·5⁸): its spashtaSpanda counts on it, not on SSP's final N
const ssp = { surya: 'sun', candra: 'moon', mangala: 'mars', budha: 'mercury', guru: 'jupiter', shukra: 'venus', shani: 'saturn', rahu: 'rahu' };
const tp = { mangala: 'mars', budha: 'mercury', guru: 'jupiter', shukra: 'venus', shani: 'saturn' };
const cands = {
  'SSP पाठ': (t) => Object.fromEntries(KEYS.map((k) => [k, E.computeSpashtaGrahaSS(ssp[k], t).spashtaDeg])),
  'शास्त्र-पाठ पाठ': (t) => { const s = SP.Sphuta.sphutaAtDays(t), g = SP.SSGraha.truePlaces(t); return Object.fromEntries(KEYS.map((k) => [k, k === 'surya' ? s.sun : k === 'candra' ? s.moon : k === 'rahu' ? s.rahu : g[tp[k]].longitude])); },
  'अण्ड पाठ': (t) => { const a = SG.sadhayahSarvaSpashtaGraha(t); const mk = { surya: 'surya', candra: 'chandra', mangala: 'mangala', budha: 'budha', guru: 'guru', shukra: 'shukra', shani: 'shani', rahu: 'rahu' }; return Object.fromEntries(KEYS.map((k) => [k, Number(BigInt(a[mk[k]].spashtaSpanda) % BigInt(N)) / N * 360])); },
  'अण्ड दृक्-पूर्ण': (t) => { const d = DE.calculateDrikPlaces(MER.jdOfRecordDays(t), { deepTimeBounded: true }); const mk = { surya: 'surya', candra: 'candra', mangala: 'mangala', budha: 'budha', guru: 'guru', shukra: 'shukra', shani: 'shani', rahu: 'rahu' }; return Object.fromEntries(KEYS.map((k) => [k, d[mk[k]].degrees])); },
  'केरल मापित (BEO)': (t) => { const g = ST.grahas(MER.jdOfRecordDays(t), { samskara: 'kerala' }); return Object.fromEntries(KEYS.map((k) => [k, g[k]])); },
};
const out = {};
for (const [name, f] of Object.entries(cands)) {
  const acc = Object.fromEntries(KEYS.map((k) => [k, []])); const t0 = Date.now(); let n = 0;
  for (let i = 0; i < ref.holdout.t.length; i += step) {
    const t = ref.holdout.t[i]; let r;
    try { r = f(t); } catch (e) { if (n === 0) console.log(name, 'err', e.message); continue; }
    KEYS.forEach((k, j) => { if (Number.isFinite(r[k])) acc[k].push(wrap(r[k] - ref.holdout.lon[i][j]) * 60); });
    n++;
  }
  out[name] = Object.fromEntries(KEYS.map((k) => { const a = acc[k]; if (!a.length) return [k, null]; const mean = a.reduce((x, y) => x + y, 0) / a.length;
    const rms = Math.sqrt(a.reduce((x, y) => x + y * y, 0) / a.length), max = Math.max(...a.map(Math.abs)); return [k, { mean: +mean.toFixed(2), rms: +rms.toFixed(2), max: +max.toFixed(2) }]; }));
  console.log(name, n, 'samples', ((Date.now() - t0) / n).toFixed(1), 'ms each');
  console.log('  rms′ ', KEYS.map((k) => `${k}:${out[name][k] ? out[name][k].rms : '-'}`).join('  '));
  console.log('  max′ ', KEYS.map((k) => `${k}:${out[name][k] ? out[name][k].max : '-'}`).join('  '));
}
require('fs').writeFileSync(__dirname + '/baseline-' + (process.argv[3] || 'before') + '.json', JSON.stringify(out, null, 1));
