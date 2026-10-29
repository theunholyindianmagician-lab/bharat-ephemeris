'use strict';
// sky-25.js — the 2:5 lock pulse in the owner's sky over 3000 years (sky-long.json), read by pulse.js with the other planets'
// synodic locks in the basis (they are in the sky and must not leak into the 2:5). Writes sky-25.json.
const fs = require('fs'), { pulse25 } = require('./pulse.js');
const S = JSON.parse(fs.readFileSync(__dirname + '/sky-long.json', 'utf8')), lon = {};
S.bodies.forEach((b, j) => { if (b !== 'mercury') lon[b] = S.lon[j]; });   // Mercury's locks on Guru/Śani are far below the 2:5
const p = pulse25(S.jd, lon);
p.zeroSumPhaseGap = (((p.saturn.phase - p.jupiter.phase) + 540) % 360) - 180; p.ratio = p.saturn.amp / p.jupiter.amp;
fs.writeFileSync(__dirname + '/sky-25.json', JSON.stringify(p, null, 1));
console.log(`the sky's 2:5 over ${((S.jd[S.jd.length - 1] - S.jd[0]) / 365.25).toFixed(0)} years: Guru ${(p.jupiter.amp / 60).toFixed(3)}′ (phase ${p.jupiter.phase.toFixed(2)}°), Śani ${(p.saturn.amp / 60).toFixed(3)}′ (phase ${p.saturn.phase.toFixed(2)}°), phase gap ${p.zeroSumPhaseGap.toFixed(2)}°, ratio ${p.ratio.toFixed(4)}, period ${p.periodYears.toFixed(1)} yr`);
