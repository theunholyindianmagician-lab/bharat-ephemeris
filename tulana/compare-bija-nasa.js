'use strict';
/**
 * compare-bija-nasa.js — SSP's default tier (bīja, with the bandha) against NASA-JPL DE432s in our frame (nasa-frame.js), with the
 * owner's sky (BEO dṛk tier) at the same instants, so  engine − NASA = (engine − his sky) + (his sky − NASA).
 *   direct  the tier on TT as its uniform days, every 3.7 d over 1950–2050 (DE432s' span)
 *   served  what a user gets: civil time (UT = TT − the owner's ΔT) into the orchestrator's default, every 61.3 d
 * Usage: node scripts/bandha/compare-bija-nasa.js [direct|served|both]   (writes compare-bija-nasa.json beside it)
 */
const path = require('path');
const F = require('./nasa-frame.js'), { ST, wrap, m360 } = F;
const SSP = path.join(__dirname, '..', 'yantra') + '/', BM = require(SSP + 'bija-samskara.js'), P = BM.patra().params;
const ENGINE = { surya: 'sun', candra: 'moon', mangala: 'mars', budha: 'mercury', guru: 'jupiter', shukra: 'venus', shani: 'saturn' };
const NAME = { surya: 'Sun', candra: 'Moon', mangala: 'Mars', budha: 'Mercury', guru: 'Jupiter', shukra: 'Venus', shani: 'Saturn' };
const K = Object.keys(ENGINE), mode = process.argv[2] || 'both';
const st = (a) => ({ rms: Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length), mean: a.reduce((s, x) => s + x, 0) / a.length, max: Math.max(...a.map(Math.abs)) });
const fmt = (x) => (x ? `${x.rms.toFixed(3)} / ${x.mean.toFixed(3)} / ${x.max.toFixed(2)}` : '—');
const out = {};
function ours(jd) {
  // correctedMeans takes the record's own day (meridian.recordDays, owner rule A); the raw tier sits in the measured frame, so the served
  // zero (ss8-dhruva, D21a) is added here as the served door adds it — both columns are then in the one frame
  const te = F.engineDayOfTT(jd), t = require('../yantra/meridian.js').recordDays(te), dh = require('../yantra/ss8-dhruva.js').dhruvaDeg(te);
  const cm = BM.correctedMeans(t, P), sun = BM.sunAt(cm, P), moon = BM.moonAt(cm, P), o = { surya: { lon: F.m360(sun.lam + dh), lat: 0 }, candra: { lon: F.m360(moon.lam + dh), lat: moon.beta } };
  for (const k of ['mangala', 'budha', 'guru', 'shukra', 'shani']) { const x = BM.planetAt(ENGINE[k], cm, P, sun); o[k] = { lon: F.m360(x.lam + dh), lat: x.beta }; }
  return o;
}
if (mode !== 'served') {
  const rows = [];
  for (let jd = F.SPAN_TT[0] + 1.13; jd < F.SPAN_TT[1] - 2; jd += 3.7) {
    const me = ours(jd), sky = {}, na = {};
    const dhS = require('../yantra/ss8-dhruva.js').dhruvaDeg(F.engineDayOfTT(jd));   // the served zero (D21a), as inOurFrame adds it to NASA
    for (const x of ST.grahas(jd, { timeScale: 'TT', speed: false })) sky[x.key] = { lon: F.m360(x.longitude + dhS), lat: x.latitude };
    for (const k of K) na[k] = F.nasa(ENGINE[k], jd);
    rows.push({ jd, me, sky, na, citra: F.citra(jd).lon });
  }
  const S = Object.fromEntries(K.map((k) => [k, {
    'engine − NASA λ': st(rows.map((r) => wrap(r.me[k].lon - r.na[k].lon) * 3600)), 'engine − NASA β': k === 'surya' ? null : st(rows.map((r) => (r.me[k].lat - r.na[k].lat) * 3600)),
    'engine − his sky λ': st(rows.map((r) => wrap(r.me[k].lon - r.sky[k].lon) * 3600)), 'his sky − NASA λ': st(rows.map((r) => wrap(r.sky[k].lon - r.na[k].lon) * 3600)),
    'his sky − NASA β': k === 'surya' ? null : st(rows.map((r) => (r.sky[k].lat - r.na[k].lat) * 3600)) }]));
  const ci = rows.map((r) => (r.citra - 180) * 3600);
  out.direct = { instants: rows.length, stats: S, citraMinus180Arcsec: { mean: st(ci).mean, min: Math.min(...ci), max: Math.max(...ci) } };
  console.log(`direct: ${rows.length} instants 1950–2050, our frame, TT both sides — ″ rms / mean / max`);
  console.table(Object.fromEntries(K.map((k) => [k, Object.fromEntries(Object.entries(S[k]).map(([a, v]) => [a, fmt(v)]))])));
  console.log(`Citrā's star in the frame: 180° ${out.direct.citraMinus180Arcsec.mean.toFixed(2)}″ (${out.direct.citraMinus180Arcsec.min.toFixed(2)} … ${out.direct.citraMinus180Arcsec.max.toFixed(2)}″)\n`);
}
if (mode !== 'direct') {
  const O = require(SSP + 'omni-cosmic-orchestrator.js'), SL = require(SSP + 'spanda-lattice.js'), rows = [];
  for (let jd = F.SPAN_TT[0] + 0.79; jd < F.SPAN_TT[1] - 2; jd += 61.3) {
    const ut = ST.utOfTT(jd), t = ut - 588465.5 + F.LANKA, day = Math.floor(t), sp = SL.turnSpandasOfDays(t - day).round();   // spandas of the turn since the civil day's start (D1c)
    const r = O.evaluateOmniCosmicSystem({ ahargana: day, subDaySpanda: sp }), d = {};
    for (const k of K) { const p = r.planets[NAME[k]], na = F.nasa(ENGINE[k], jd); d[k] = { lon: wrap(Number(p.spashta.n) / Number(p.spashta.d) / 60 - na.lon) * 3600, lat: k === 'surya' ? null : (p.vikshepaArcmin / 60 - na.lat) * 3600 }; }
    rows.push({ jd, clock: BM.kalaBija(t, P.kala) - (jd - ut) * 86400, d });
  }
  const S = Object.fromEntries(K.map((k) => [k, { λ: st(rows.map((r) => r.d[k].lon)), β: k === 'surya' ? null : st(rows.map((r) => r.d[k].lat)) }]));
  out.served = { instants: rows.length, stats: S, clockSeconds: st(rows.map((r) => r.clock)) };
  console.log(`served (civil time → the orchestrator's default) − NASA: ${rows.length} instants 1950–2050, our frame — ″ rms / mean / max`);
  console.table(Object.fromEntries(K.map((k) => [k, { λ: fmt(S[k].λ), β: fmt(S[k].β) }])));
  console.log(`the clock: SSP kāla − the owner's ΔT: rms ${out.served.clockSeconds.rms.toFixed(3)} s, max ${out.served.clockSeconds.max.toFixed(3)} s`);
}
require('fs').writeFileSync(path.join(__dirname, 'compare-bija-nasa.json'), JSON.stringify(out, null, 1));
