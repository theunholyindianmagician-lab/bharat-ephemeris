'use strict';
/**
 * seal-patra.js — seal the measured bīja record into the SSP engine (surya-siddhanta-purnanka-engine/bija-patra.json).
 *   · params: the slots + phala terms fitted in uniform time (fit-ssp.js, fit-terms.js with KALA=1)
 *   · kala:   the kāla-bīja — the civil-day lag, seconds, on half-year knots over the window, read from the same record the
 *             owner's sky was built with (siddhanta-tier deltaTSeconds), so engine and sky share one clock
 *   · rms:    every graha scored on the holdout grid (never fitted), through the engine's own civil-time path (grahasAt)
 * Usage: node seal-patra.js <terms-file>
 */
const fs = require('fs');
const crypto = require('crypto');
const SSP = require('../_roots.js').YANTRA;
const BEO = require('../_roots.js').BEO;
require(BEO + 'math-core.js');
const ST = require(BEO + 'siddhanta-tier.js');
const BM = require(SSP + 'bija-samskara.js');
const ref = require(__dirname + '/sandarbha-1850-2150.json');
const file = process.argv[2] || 'terms-kala.json';
const P = JSON.parse(fs.readFileSync(__dirname + '/' + file, 'utf8')).params;
const MER = require(SSP + 'meridian.js'), LANKA = MER.RECORD_MERIDIAN_DEG / 360;   // the record's own day: it was measured on this meridian (D13 rule A)

// kāla-bīja knots: half a year apart, a year beyond each end of the window
const STEP = 182.625, t0 = ref.fit.t[0] - 365.25, t1 = ref.fit.t[ref.fit.t.length - 1] + 365.25;
const sec = [];
for (let t = t0; t <= t1 + 1e-9; t += STEP) sec.push(+ST.deltaTSeconds(t + MER.KALI_JD0 - LANKA).toFixed(3));
P.kala = { t0: +t0.toFixed(6), step: STEP, sec };

// holdout score through the civil path
const MAP = { surya: 'sun', candra: 'moon', mangala: 'mars', budha: 'mercury', guru: 'jupiter', shukra: 'venus', shani: 'saturn', rahu: 'rahu' };
const acc = {}; for (const k of ref.keys) acc[k] = { lon: 0, lat: 0, max: 0 };
const H = ref.holdout, n = H.t.length;
for (let i = 0; i < n; i++) {
  const g = BM.grahasAt(H.t[i], P);
  ref.keys.forEach((k, j) => {
    const x = g[MAP[k]], dl = BM.wrap(H.lon[i][j] - x.lam) * 3600, db = (H.lat[i][j] - (x.beta || 0)) * 3600;
    acc[k].lon += dl * dl; acc[k].lat += k === 'rahu' || k === 'surya' ? 0 : db * db; acc[k].max = Math.max(acc[k].max, Math.abs(dl));
  });
}
const rms = {};
for (const k of ref.keys) rms[k] = { lonArcsec: +Math.sqrt(acc[k].lon / n).toFixed(3), latArcsec: +Math.sqrt(acc[k].lat / n).toFixed(3), maxLonArcsec: +acc[k].max.toFixed(2) };
console.table(rms);

const nTerms = (q) => ['terms', 'helioTerms', 'radialTerms', 'geoTerms', 'latTerms'].reduce((s, f) => s + ((q[f] || []).length), 0);
const counts = Object.fromEntries(Object.entries(P).filter(([k]) => k !== 'kala').map(([k, q]) => [k, nTerms(q)]));
const rec = {
  name: 'बीज-पत्र — the measured bīja record of the Sūrya-Siddhānta pūrṇāṅka engine',
  technique: 'vaidika-bija-samskara: SS integers + paramparā bīja slots (dhruva, bīja, vṛddhi; mandocca, pāta; re-measured paridhi as Parameśvara did) + Muñjāla dvitīya + Nīlakaṇṭha geo-heliocentric construction + phala terms; Mādhava jyā/cāpa; kāla-bīja civil→uniform days',
  frame: 'nirayana, Citra-paksha (Citra yogatara at 180 deg, SS 8), mean node; degrees',
  time: `input: civil ahargana (days since Lanka midnight at the Kali start = JD - ${MER.KALI_JD0} + ${MER.RECORD_MERIDIAN_DEG}/360); moved to uniform days by kala`,
  measuredAgainst: "the owner's own sky: BEO siddhanta-tier drik tier (own series fitted to the owner's EIH-1PN N-body), 1850-2150",
  window: { fromJD: 2396758.5, toJD: 2506332.5, fitSamples: ref.fit.t.length, holdoutSamples: n, holdoutOffsetDays: 3.65625 },
  holds: { linearCenturies: 5, slowCenturies: 1.6, kala: 'edge value held outside the knots' },
  termCounts: counts,
  holdoutRms: rms,
  sealedOn: new Date().toISOString().slice(0, 10),
  params: P,
};
const body = JSON.stringify(rec, null, 0);
rec.sha256 = crypto.createHash('sha256').update(JSON.stringify(P)).digest('hex');
fs.writeFileSync(SSP + 'bija-patra.json', JSON.stringify(rec));
console.log('sealed', SSP + 'bija-patra.json', (body.length / 1024).toFixed(0) + ' KiB', 'params sha256', rec.sha256.slice(0, 16));
require(SSP + 'scripts/bandha/build-candra-bandha.js').build();   // the bandha's witness follows every seal
