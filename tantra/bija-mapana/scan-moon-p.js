// scan-moon.js <params> — project the Moon's residual (uniform time) onto many lunar-solar-planetary arguments; list the largest
const BM = require(require('../_roots.js').YANTRA + 'bija-samskara.js'), MER = require(require('../_roots.js').YANTRA + 'meridian.js');   // ref.fit.t is the record's own day (meridian.js RECORD_MERIDIAN_DEG, D13 rule A)
const parts = [0,1,2,3,4,5].map((i) => require(__dirname + '/gurutva/pariksha-' + i + '.json')); const ref = { keys: parts[0].keys, fit: { t: [], lon: [] } }; for (const p of parts) p.jdTT.forEach((jd, j) => { ref.fit.t.push(jd - MER.KALI_JD0 + MER.RECORD_MERIDIAN_DEG / 360); ref.fit.lon.push(p.lon[j]); }); const K = { fit: ref.fit.t.map(() => 0) };
const P = JSON.parse(require('fs').readFileSync(__dirname + '/' + process.argv[2], 'utf8')).params;
const ki = ref.keys.indexOf('candra'), n = ref.fit.t.length, res = new Float64Array(n), B = [];
for (let i = 0; i < n; i++) { const t = ref.fit.t[i] + K.fit[i] / 86400, cm = BM.correctedMeans(t, P); res[i] = BM.wrap(ref.fit.lon[i][ki] - BM.moonAt(cm, P).lam) * 3600; B.push(cm.B.map((x) => x * Math.PI / 180)); }
const cands = [];
for (let D = 0; D <= 6; D++) for (let g = -6; g <= 6; g++) for (let gp = -3; gp <= 3; gp++) for (let F = -4; F <= 4; F += 2) for (let E = -2; E <= 2; E++) {
  const k = [D, g, gp, F, 0, 0, E]; const f = k.find((x) => x !== 0); if (f === undefined || f < 0) continue; cands.push(k); }
for (const X of [5, 7, 8]) for (let D = 0; D <= 2; D++) for (let g = -1; g <= 1; g++) for (let E = -4; E <= 4; E++) for (let x = -4; x <= 4; x++) { if (!x) continue; const k = [D, g, 0, 0, 0, 0, E, 0, 0, 0]; k[X] = x; const f = k.find((v) => v !== 0); if (f < 0) continue; cands.push(k); }
const out = [];
for (const k of cands) { let s = 0, c = 0, ss = 0, cc = 0, sc = 0;
  for (let i = 0; i < n; i++) { let a = 0; for (let j = 0; j < k.length; j++) if (k[j]) a += k[j] * B[i][j]; const si = Math.sin(a), co = Math.cos(a); s += res[i] * si; c += res[i] * co; ss += si * si; cc += co * co; sc += si * co; }
  const d = ss * cc - sc * sc; out.push([k, Math.hypot((s * cc - c * sc) / d, (c * ss - s * sc) / d)]); }
out.sort((a, b) => b[1] - a[1]);
console.log('rms', Math.sqrt(res.reduce((s, x) => s + x * x, 0) / n).toFixed(2), '″; candidates', cands.length);
const NM = ['D', 'g', 'gp', 'F', 'Me', 'V', 'E', 'Ma', 'J', 'Sa'];
console.log(out.slice(0, 25).map(([k, a]) => k.map((v, j) => (v ? `${v > 0 && j ? '+' : ''}${v}${NM[j]}` : '')).join('') + ' ' + a.toFixed(2)).join('\n'));
