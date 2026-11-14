// 60 instants of the independent test grid (परीक्षा: every 5.1 d, uniform time, never fitted), as civil ahargaṇa for the engines' gates
const fs = require('fs');
const BEO = require('../_roots.js').BEO; require(BEO + 'math-core.js'); const ST = require(BEO + 'siddhanta-tier.js');
const parts = [0, 1, 2, 3, 4, 5].map((i) => require(__dirname + '/gurutva/pariksha-' + i + '.json'));
const rows = []; for (const p of parts) p.jdTT.forEach((jd, j) => rows.push([jd, p.lon[j], p.lat[j]])); rows.sort((a, b) => a[0] - b[0]);
const out = { source: "the owner's sky (BEO siddhanta-tier dṛk tier), independent test grid: uniform time, every 5.1 d from 1850.0 + 1.37 d; never fitted",
  frame: 'nirayana, Citra-paksha, mean node, degrees; t = civil days since Lanka midnight at the Kali start', keys: parts[0].keys, t: [], jdTT: [], lon: [], lat: [] };
const MER = require(require('../_roots.js').YANTRA + 'meridian.js'), LANKA = MER.RECORD_MERIDIAN_DEG / 360;   // the record's own day (meridian.js RECORD_MERIDIAN_DEG, D13 rule A)
for (let q = 0; q < 60; q++) { const r = rows[Math.floor((q + 0.5) * rows.length / 60)]; out.jdTT.push(r[0]); out.t.push(+(ST.utOfTT(r[0]) - MER.KALI_JD0 + LANKA).toFixed(9)); out.lon.push(r[1]); out.lat.push(r[2]); }
for (const f of [require('../_roots.js').REPO + 'test/test-bija-holdout.json', require('../_roots.js').ANDA + 'test/fixtures/drik-holdout-1850-2150.json']) fs.writeFileSync(f, JSON.stringify(out));
console.log('fixtures', out.t.length, out.keys.join(' '));
