// the Moon's latitude residual on the independent grid, projected on many arguments (F replaced by λ☾ − Rāhu as the model does)
const BM = require('/Users/theunholyindianmagician/Projects/surya-siddhanta-purnanka-engine/bija-samskara.js');
const P = JSON.parse(require('fs').readFileSync(__dirname + '/' + process.argv[2], 'utf8')).params;
const parts = [0, 1, 2, 3, 4, 5].map((i) => require(__dirname + '/gurutva/pariksha-' + i + '.json'));
const T = [], LAT = []; for (const p of parts) p.jdTT.forEach((jd, j) => { T.push(jd - 588465.5 + 75.7885 / 360); LAT.push(p.lat[j][1]); });
const n = T.length, res = new Float64Array(n), B = [];
for (let i = 0; i < n; i++) { const cm = BM.correctedMeans(T[i], P), m = BM.moonAt(cm, P); res[i] = (LAT[i] - m.beta) * 3600; const b = cm.B.slice(); b[3] = m.lam - cm.c.rahu; B.push(b.map((x) => x * Math.PI / 180)); }
const cands = [];
for (let D = 0; D <= 6; D++) for (let g = -6; g <= 6; g++) for (let gp = -3; gp <= 3; gp++) for (let F = -5; F <= 5; F++) for (let E = -2; E <= 2; E++) {
  const k = [D, g, gp, F, 0, 0, E]; const f = k.find((x) => x !== 0); if (f === undefined || f < 0) continue; cands.push(k); }
const out = [];
for (const k of cands) { let s = 0, c = 0, ss = 0, cc = 0, sc = 0;
  for (let i = 0; i < n; i++) { let a = 0; for (let j = 0; j < k.length; j++) if (k[j]) a += k[j] * B[i][j]; const si = Math.sin(a), co = Math.cos(a); s += res[i] * si; c += res[i] * co; ss += si * si; cc += co * co; sc += si * co; }
  const d = ss * cc - sc * sc; out.push([k, Math.hypot((s * cc - c * sc) / d, (c * ss - s * sc) / d)]); }
out.sort((a, b) => b[1] - a[1]);
const NM = ['D', 'g', 'gp', 'F', 'Me', 'V', 'E'];
console.log('lat rms', Math.sqrt(res.reduce((s, x) => s + x * x, 0) / n).toFixed(2), '″');
console.log(out.slice(0, 16).map(([k, a]) => k.map((v, j) => (v ? `${v > 0 && j ? '+' : ''}${v}${NM[j]}` : '')).join('') + ' ' + a.toFixed(2)).join('\n'));
