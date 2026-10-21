'use strict';
// diag2.js <body> <params-file> [lat] — residual by 20-year bins and periodogram (env KALA=1: uniform time)
const fs = require('fs');
const BM = require('/Users/theunholyindianmagician/Projects/surya-siddhanta-purnanka-engine/bija-samskara.js');
const ref = require(__dirname + '/sandarbha-1850-2150.json');
if (process.env.KALA) { const K = require(__dirname + '/sandarbha-kala.json'); ref.fit.t = ref.fit.t.map((t, i) => t + K.fit[i] / 86400); }
const [body, file, lat] = process.argv.slice(2);
const P = JSON.parse(fs.readFileSync(__dirname + '/' + file, 'utf8')).params;
const key = { sun: 'surya', moon: 'candra', saturn: 'shani', jupiter: 'guru', mars: 'mangala', venus: 'shukra', mercury: 'budha', rahu: 'rahu' }[body];
const ki = ref.keys.indexOf(key), t = ref.fit.t, n = t.length, res = new Float64Array(n);
for (let i = 0; i < n; i++) {
  const cm = BM.correctedMeans(t[i], P), sun = BM.sunAt(cm, P);
  const x = body === 'sun' ? sun : body === 'moon' ? BM.moonAt(cm, P) : BM.planetAt(body, cm, P, sun);
  res[i] = (lat ? ref.fit.lat[i][ki] - x.beta : BM.wrap(ref.fit.lon[i][ki] - x.lam)) * 3600;
}
const bins = {};
for (let i = 0; i < n; i++) { const yr = Math.floor((1850 + (t[i] - t[0]) / 365.25) / 20) * 20; (bins[yr] = bins[yr] || []).push(res[i]); }
console.log('mean/rms by 20 yr (″):', Object.entries(bins).map(([y, a]) => `${y}: ${(a.reduce((s, x) => s + x, 0) / a.length).toFixed(1)}/${Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length).toFixed(1)}`).join('  '));
console.log('rms″', Math.sqrt(res.reduce((s, x) => s + x * x, 0) / n).toFixed(2));
// periodogram over true periods 2 d … 60000 d (frequencies above the grid's Nyquist fold, so read short periods with care)
const out = [];
for (let f = 1 / 60000; f < 0.5; f *= 1.0004) {
  const w = 2 * Math.PI * f; let s = 0, c = 0, ss = 0, cc = 0, sc = 0;
  for (let i = 0; i < n; i += 1) { const a = w * t[i], si = Math.sin(a), co = Math.cos(a); s += res[i] * si; c += res[i] * co; ss += si * si; cc += co * co; sc += si * co; }
  const det = ss * cc - sc * sc, A = (s * cc - c * sc) / det, B = (c * ss - s * sc) / det; out.push([1 / f, Math.hypot(A, B)]);
}
out.sort((a, b) => b[1] - a[1]);
const top = []; for (const [p, a] of out) { if (top.every(([q]) => Math.abs(1 / p - 1 / q) > 1 / 50000)) top.push([p, a]); if (top.length >= 16) break; }
console.log('top (period d: amp″):', top.map(([p, a]) => `${p.toFixed(2)}: ${a.toFixed(2)}`).join('  '));
