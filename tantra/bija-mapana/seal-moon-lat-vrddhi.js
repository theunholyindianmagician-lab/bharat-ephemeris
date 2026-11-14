'use strict';
/**
 * seal-moon-lat-vrddhi.js — the Moon's latitude takes the pāta's vṛddhi: cos F × (c₀ + c₂T² + c₄T⁴), T centuries from the window's
 * middle (held as the record's slow parts are). The even powers: the odd ones add nothing (fit: < 0.015″), and T⁴ beats T² alone
 * on the independent grid (0.163″ against 0.185″). Found 2026-10-29: SSP's crossings of the Sun's path came 4.4 s after NASA's, because
 * the latitude's own pāta runs off the mean pāta as ≈ 4″ − 5.4″T² — a term that cancels over the whole window and so hid.
 * Fitted on the record's own fit grid (the owner's sky, every 7.3125 d from the window's start), judged on its half-offset holdout
 * grid and on the independent grid (21,485 instants, never fitted); then sealed (params sha256) and the bandha's witness rebuilt.
 * Run: node scripts/bija-mapana/seal-moon-lat-vrddhi.js
 */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const SSP = require('../_roots.js').YANTRA, BEO = require('../_roots.js').BEO;
require(BEO + 'math-core.js'); const ST = require(BEO + 'siddhanta-tier.js');
const BM = require(SSP + 'bija-samskara.js'), MG = require(SSP + 'madhava-ganita.js');
const REC = JSON.parse(fs.readFileSync(SSP + 'bija-patra.json', 'utf8')), P = REC.params;
if (P.moon.latVrddhi) throw new Error('the record already has moon.latVrddhi');
const MER = require(SSP + 'meridian.js'), LANKA = MER.RECORD_MERIDIAN_DEG / 360, W = REC.window, step = 2 * W.holdoutOffsetDays;
const tOf = (jd) => jd - MER.KALI_JD0 + LANKA;   // the record's own day (meridian.js RECORD_MERIDIAN_DEG, D13 rule A)
const skyRow = (jd) => { const g = ST.grahas(jd, { timeScale: 'TT', speed: false }).find((x) => x.key === 'candra'); return { jd, lon: g.longitude, lat: g.latitude }; };
const grid = (off, n) => Array.from({ length: n }, (_, k) => skyRow(W.fromJD + off + k * step));
const FIT = grid(0, W.fitSamples), HOLD = grid(W.holdoutOffsetDays, W.holdoutSamples);
const IND = []; for (let i = 0; i < 6; i++) { const p = JSON.parse(fs.readFileSync(`${require('../_roots.js').MAHAKAAL}bija-siddhi/gurutva/pariksha-${i}.json`, 'utf8')), j = p.keys.indexOf('candra'); p.jdTT.forEach((jd, k) => IND.push({ jd, lon: p.lon[j === -1 ? 0 : k][j], lat: p.lat[k][j] })); }
const moon = (Px, jd) => { const cm = BM.correctedMeans(tOf(jd), Px); return { ...BM.moonAt(cm, Px), cm }; };
// fit: (sky − engine) latitude on cos F × (1, Ts², Ts⁴)
const POW = [0, 2, 4], rows = [], ys = [];
for (const r of FIT) { const m = moon(P, r.jd), F = m.lam - m.cm.c.rahu, Ts = m.cm.Ts, c = MG.kojya(F); rows.push(POW.map((k) => c * Ts ** k)); ys.push(r.lat - m.beta); }
const n = POW.length, A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => rows.reduce((s, x) => s + x[i] * x[j], 0))), b = Array.from({ length: n }, (_, i) => rows.reduce((s, x, t) => s + x[i] * ys[t], 0));
for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) { const f = A[k][i] / A[i][i]; for (let j = i; j < n; j++) A[k][j] -= f * A[i][j]; b[k] -= f * b[i]; }
const c = Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= A[i][j] * c[j]; c[i] = s / A[i][i]; }
const P2 = JSON.parse(JSON.stringify(P)); P2.moon.latVrddhi = [0, 0, 0, 0, 0]; POW.forEach((k, i) => { P2.moon.latVrddhi[k] = Number(c[i].toPrecision(12)); });
const w = (x) => ((x % 360) + 540) % 360 - 180;
const score = (Px, g) => { let l2 = 0, b2 = 0, lm = 0; for (const r of g) { const m = moon(Px, r.jd), dl = w(m.lam - r.lon) * 3600, db = (m.beta - r.lat) * 3600; l2 += dl * dl; b2 += db * db; lm = Math.max(lm, Math.abs(dl)); } return { lon: +Math.sqrt(l2 / g.length).toFixed(3), lat: +Math.sqrt(b2 / g.length).toFixed(3), max: +lm.toFixed(2) }; };
const before = { fit: score(P, FIT), holdout: score(P, HOLD), independent: score(P, IND) }, after = { fit: score(P2, FIT), holdout: score(P2, HOLD), independent: score(P2, IND) };
console.log('latVrddhi (deg):', P2.moon.latVrddhi, '= (″)', P2.moon.latVrddhi.map((x) => (x * 3600).toFixed(4)));
console.log('Moon β rms — fit', before.fit.lat, '→', after.fit.lat, '| holdout', before.holdout.lat, '→', after.holdout.lat, '| independent', before.independent.lat, '→', after.independent.lat, '(λ unchanged:', after.independent.lon + '″)');
REC.params = P2;
REC.holdoutRms.candra = { lonArcsec: after.holdout.lon, latArcsec: after.holdout.lat, maxLonArcsec: after.holdout.max };
REC.independentRms.arcsec.candra = { ...REC.independentRms.arcsec.candra, lat: after.independent.lat };
REC.moonLatVrddhi = { sealedOn: '2026-10-29', term: 'moon.latVrddhi: β += (Σ latVrddhi[k]·Ts^k)·koṭijyā(F), degrees, k the power, Ts the record\'s slow time', fittedOn: 'the record\'s fit grid (every 7.3125 d)', before, after,
  why: 'SSP\'s Moon crossed the Sun\'s path 4.4 s after NASA\'s (2.4″ on): the latitude\'s own pāta runs off the mean pāta as ≈ 4″ − 5.4″T², cancelling over the whole window' };
REC.sha256 = crypto.createHash('sha256').update(JSON.stringify(REC.params)).digest('hex');
fs.writeFileSync(SSP + 'bija-patra.json', JSON.stringify(REC));
console.log('sealed', SSP + 'bija-patra.json', 'params sha256', REC.sha256.slice(0, 16));
require(SSP + 'scripts/bandha/build-candra-bandha.js').build();   // the bandha's witness follows every seal
