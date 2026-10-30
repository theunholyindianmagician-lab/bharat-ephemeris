'use strict';
/**
 * tulana/amavasya-tulana.js — अमावास्या-तुलना: the instants of conjunction (D = 0) and opposition (D = 180°) by the one engine
 * against NASA-JPL DE432s (nasa-frame.js), 1950–2050. A frame-free check: at a syzygy the ayanāṃśa cancels, only the Sun–Moon
 * geometry and the clock remain — the owner's "amāvāsyā anchor" (2026-10-31). Prints Δt in seconds (engine − NASA).
 * pramāṇa: दृक् (DE432s) · गणित. Usage: node tulana/amavasya-tulana.js [months=120]
 */
const F = require('./nasa-frame.js'), W = require('../yantra/web.js');
const N = Number(process.argv[2] || 120), wrap = (x) => ((x + 540) % 360 + 360) % 360 - 180;
const elongNasa = (jdTT) => wrap(F.nasa('moon', jdTT).lon - F.nasa('sun', jdTT).lon);
function nasaSyzygy(jdTT0, target) {   // the first crossing of D = target after jdTT0, by bracketing then bisection (DE432s)
  let a = jdTT0, fa = wrap(elongNasa(a) - target); for (let i = 0; i < 40; i++) { const b = a + 1, fb = wrap(elongNasa(b) - target); if (fa <= 0 && fb > 0) { let lo = a, hi = b; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (wrap(elongNasa(m) - target) <= 0) lo = m; else hi = m; } return (lo + hi) / 2; } a = b; fa = fb; }
  return null;
}
const rows = { ama: [], purna: [] };
for (let i = 0; i < N; i++) {
  const jdTT0 = F.SPAN_TT[0] + 5 + (F.SPAN_TT[1] - F.SPAN_TT[0] - 40) * (i + 0.5) / N;
  for (const [key, target] of [['ama', 0], ['purna', 180]]) {
    const nasa = nasaSyzygy(jdTT0, target); if (nasa === null) continue;
    const ut = F.ST.utOfTT(nasa), t = W.daysOfJd(ut);                          // the engine's civil days at NASA's instant
    const eng = W.calendar.syzygyNear(t - 0.5, target, +1);                      // the engine's instant near it
    rows[key].push((eng - t) * 86400);
  }
}
const st = (a) => ({ n: a.length, rms: Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length), mean: a.reduce((s, x) => s + x, 0) / a.length, max: Math.max(...a.map(Math.abs)) });
for (const [key, name] of [['ama', 'amāvāsyā (D = 0)'], ['purna', 'pūrṇimā (D = 180°)']]) { const s = st(rows[key]); console.log(`${name.padEnd(20)} n ${s.n}  Δt engine − NASA: rms ${s.rms.toFixed(1)} s, mean ${s.mean.toFixed(1)} s, max ${s.max.toFixed(1)} s   (the Moon moves 0.55″ in 1 s)`); }
