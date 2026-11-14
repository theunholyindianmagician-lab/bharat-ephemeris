'use strict';
/**
 * प्रमाण: पाठ (SS 8 — the yogatārā table: Citrā at 180° of the text's own nirayaṇa) · दृक् (where Citrā's star stands, Hipparcos
 * place and proper motion, measured in tulana/nasa-frame.js) · भारतीय-रूप·पुनर्मापित (ss8-dhruva.json: one measured number and
 * its drift) — never दर्शन.
 *
 * ss8-dhruva.js — the zero of the served nirayaṇa frame is the text's star, not a committee's constant (owner, 2026-10-31, D21:
 * "hatao IAE"). The bīja record (bija-patra.json) and the frame record (udaya-bija.json) were measured in a frame whose zero
 * was the ICRC 1956 value; in that frame Citrā's MEAN place of date (D21a, owner 2026-10-31 "haan, madhyam sthan") sits 56.64″
 * short of 180° at J2000, drifting −4.27″/century with its own motion (ss8-dhruva.json holds the measured numbers; the first
 * measurement, 61.65″ and −4.42″/century, was on the apparent place and is withdrawn). This module is the rotation that puts Citrā at exactly 180° at every instant: every served nirayaṇa longitude
 * + dhruva(t), the served ayanāṃśa − dhruva(t); the sāyana sky is untouched. Applied at the served boundary only
 * (bija-samskara.grahasAt, rahu-ketu-sandhi's crossings, udaya-bija's ayanāṃśa and frame, web.js's means, nasa-frame) — the
 * measured terms keep the frame they were measured in, so no amplitude moves.
 */
let REC = null;
const rec = () => REC || (REC = require('./_records.js').load('ss8-dhruva.json'));
/** the rotation in degrees at civil ahargaṇa t (positive: the served longitudes grow) */
// t: the engine's civil day; the record's epoch is a record day (meridian.recordDays, owner rule A)
function dhruvaDeg(t) { const r = rec(), T = (require('./meridian.js').recordDays(t) - r.epochCivilDay) / 36525; return -(r.citraOffsetArcsecAtEpoch + r.citraDriftArcsecPerCentury * T) / 3600; }
module.exports = Object.freeze({ dhruvaDeg, record: rec });
