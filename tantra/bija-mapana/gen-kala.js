'use strict';
// gen-kala.js — the civil-day lag (TT − civil time, seconds) that the reference sky used at every fit/holdout instant, so the
// fitter can test whether the Moon's floor is the Earth's irregular rotation rather than missing phala terms.
const fs = require('fs');
const BEO = '/Users/theunholyindianmagician/Projects/bharat-ephemeris-offline/';
require(BEO + 'math-core.js');
const ST = require(BEO + 'siddhanta-tier.js');
const ref = require(__dirname + '/sandarbha-1850-2150.json');
const LANKA = 75.7885 / 360;
const dt = (t) => ST.deltaTSeconds(t + 588465.5 - LANKA);
const out = { fit: ref.fit.t.map(dt), holdout: ref.holdout.t.map(dt) };
fs.writeFileSync(__dirname + '/sandarbha-kala.json', JSON.stringify(out));
for (const i of [0, 3000, 6000, 9000, 12000, 14984]) console.log(ref.fit.t[i].toFixed(1), out.fit[i].toFixed(2));
