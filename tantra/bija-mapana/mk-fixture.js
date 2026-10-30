// 60 instants of the independent test grid (परीक्षा: every 5.1 d, uniform time, never fitted), as civil ahargaṇa for the engines' gates
const fs = require('fs');
const BEO = '/Users/theunholyindianmagician/Projects/bharat-ephemeris-offline/'; require(BEO + 'math-core.js'); const ST = require(BEO + 'siddhanta-tier.js');
const parts = [0, 1, 2, 3, 4, 5].map((i) => require(__dirname + '/gurutva/pariksha-' + i + '.json'));
const rows = []; for (const p of parts) p.jdTT.forEach((jd, j) => rows.push([jd, p.lon[j], p.lat[j]])); rows.sort((a, b) => a[0] - b[0]);
const out = { source: "the owner's sky (BEO siddhanta-tier dṛk tier), independent test grid: uniform time, every 5.1 d from 1850.0 + 1.37 d; never fitted",
  frame: 'nirayana, Citra-paksha, mean node, degrees; t = civil days since Lanka midnight at the Kali start', keys: parts[0].keys, t: [], jdTT: [], lon: [], lat: [] };
const LANKA = 75.7885 / 360;
for (let q = 0; q < 60; q++) { const r = rows[Math.floor((q + 0.5) * rows.length / 60)]; out.jdTT.push(r[0]); out.t.push(+(ST.utOfTT(r[0]) - 588465.5 + LANKA).toFixed(9)); out.lon.push(r[1]); out.lat.push(r[2]); }
for (const f of ['/Users/theunholyindianmagician/Projects/surya-siddhanta-purnanka-engine/test-bija-holdout.json', '/Users/theunholyindianmagician/Projects/anda-purnanka-engine/test/fixtures/drik-holdout-1850-2150.json']) fs.writeFileSync(f, JSON.stringify(out));
console.log('fixtures', out.t.length, out.keys.join(' '));
