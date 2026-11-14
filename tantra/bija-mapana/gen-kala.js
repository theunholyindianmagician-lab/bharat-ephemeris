'use strict';
// gen-kala.js — the civil-day lag (TT − civil time, seconds) that the reference sky used at every fit/holdout instant, so the
// fitter can test whether the Moon's floor is the Earth's irregular rotation rather than missing phala terms.
const fs = require('fs');
const BEO = require('../_roots.js').BEO;
require(BEO + 'math-core.js');
const ST = require(BEO + 'siddhanta-tier.js');
const ref = require(__dirname + '/sandarbha-1850-2150.json');
const MER = require(require('../_roots.js').YANTRA + 'meridian.js'), LANKA = MER.RECORD_MERIDIAN_DEG / 360;   // the record's own day (meridian.js RECORD_MERIDIAN_DEG, D13 rule A)
const dt = (t) => ST.deltaTSeconds(t + MER.KALI_JD0 - LANKA);
const out = { fit: ref.fit.t.map(dt), holdout: ref.holdout.t.map(dt) };
fs.writeFileSync(__dirname + '/sandarbha-kala.json', JSON.stringify(out));
for (const i of [0, 3000, 6000, 9000, 12000, 14984]) console.log(ref.fit.t[i].toFixed(1), out.fit[i].toFixed(2));
