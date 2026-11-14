// Rāhu for the sāraṇī: the owner's mean node, measured as a polynomial in centuries (uniform time) from the epoch, on the fit grid
const fs = require('fs'), path = require('path');
const ref = require('../sandarbha-1850-2150.json'), K = require('../sandarbha-kala.json');
const DIR = process.argv[2] || path.join(__dirname, 'sarani'), H = JSON.parse(fs.readFileSync(path.join(DIR, 'sarani.json'), 'utf8'));
const j = ref.keys.indexOf('rahu'), MER = require('../../yantra/meridian.js'), LK = MER.RECORD_MERIDIAN_DEG / 360, m = +(process.argv[3] || 4);   // ref.fit.t is the record's own day (meridian.js RECORD_MERIDIAN_DEG, D13 rule A)
const xs = [], ys = []; let prev = null;
ref.fit.t.forEach((t, i) => { const jd = t + K.fit[i] / 86400 + MER.KALI_JD0 - LK; let v = ref.fit.lon[i][j]; if (prev !== null) v = prev + (((v - prev) % 360) + 540) % 360 - 180; prev = v; xs.push((jd - H.epochJDTT) / 36525); ys.push(v); });
const A = Array.from({ length: m }, () => new Array(m).fill(0)), g = new Array(m).fill(0);
xs.forEach((T, i) => { const p = Array.from({ length: m }, (_, k) => T ** k); for (let a = 0; a < m; a++) { g[a] += p[a] * ys[i]; for (let b = 0; b < m; b++) A[a][b] += p[a] * p[b]; } });
for (let c = 0; c < m; c++) for (let r = c + 1; r < m; r++) { const f = A[r][c] / A[c][c]; for (let k = c; k < m; k++) A[r][k] -= f * A[c][k]; g[r] -= f * g[c]; }
const x = new Array(m).fill(0); for (let r = m - 1; r >= 0; r--) { let s = g[r]; for (let k = r + 1; k < m; k++) s -= A[r][k] * x[k]; x[r] = s / A[r][r]; }
let ss = 0, mx = 0; xs.forEach((T, i) => { let v = 0; for (let k = m - 1; k >= 0; k--) v = v * T + x[k]; const d = (ys[i] - v) * 3600; ss += d * d; mx = Math.max(mx, Math.abs(d)); });
const old = H.rahu.meanNodeDeg;
H.rahu = { meanNodeDeg: x, about: "the mean node of the owner's sky, measured as a polynomial in centuries (uniform time) from the epoch — a mean node is a definition, not a dynamical place; the integrated Moon's own node, averaged by a cubic, differs from it by ≈51″ rms", integratedNodeCubic: old, fitRmsArcsec: +Math.sqrt(ss / xs.length).toFixed(4) };
fs.writeFileSync(path.join(DIR, 'sarani.json'), JSON.stringify(H, null, 1));
console.log('rahu polynomial', x.map((v) => v.toPrecision(12)).join(' '), 'rms″', Math.sqrt(ss / xs.length).toFixed(4), 'max″', mx.toFixed(4));
