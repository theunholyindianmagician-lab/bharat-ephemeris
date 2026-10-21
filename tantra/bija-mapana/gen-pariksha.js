'use strict';
// gen-sandarbha-tt.js <shard> <shards> — the owner's sky in UNIFORM time (TT), every 4 days 1850–2150, for the orbit
// determination of the shastra-patha gurutva technique (the integrator's samples land on the same instants; no ΔT inside).
const fs = require('fs');
const M = require('/Users/theunholyindianmagician/Projects/bharat-ephemeris-offline/math-core.js');
const [shard, shards] = process.argv.slice(2).map(Number);
const JD0 = 2396758.5 + 1.37, JD1 = 2506332.5, STEP = 5.1;
const KEYS = ['surya', 'candra', 'mangala', 'budha', 'guru', 'shukra', 'shani', 'rahu'];
const out = { keys: KEYS, jdTT: [], lon: [], lat: [] };
const N = Math.floor((JD1 - JD0) / STEP) + 1;
for (let j = shard; j < N; j += shards) {
  const jd = JD0 + j * STEP, rows = M.tierGrahaRows(jd, 'drik', { timeScale: 'TT' }), by = Object.fromEntries(rows.map((r) => [r.key, r]));
  out.jdTT.push(jd); out.lon.push(KEYS.map((k) => +by[k].longitude.toFixed(10))); out.lat.push(KEYS.map((k) => +(by[k].latitudeDeg || 0).toFixed(10)));
}
fs.writeFileSync(__dirname + `/pariksha-${shard}.json`, JSON.stringify(out));
console.log('shard', shard, out.jdTT.length);
