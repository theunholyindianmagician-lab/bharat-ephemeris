// residual of one SSP body (lon or lat) on the independent grid, by 20-year bins: mean/rms ″
const BM = require(require('../_roots.js').YANTRA + 'bija-samskara.js'), MER = require(require('../_roots.js').YANTRA + 'meridian.js');   // t below is the record's own day (meridian.js RECORD_MERIDIAN_DEG, D13 rule A)
const [file, body, which] = process.argv.slice(2);
const P = JSON.parse(require('fs').readFileSync(__dirname + '/' + file, 'utf8')).params;
const parts = [0, 1, 2, 3, 4, 5].map((i) => require(__dirname + '/gurutva/pariksha-' + i + '.json')); const j = parts[0].keys.indexOf(body);
const bins = {};
for (const p of parts) p.jdTT.forEach((jd, q) => { const t = jd - MER.KALI_JD0 + MER.RECORD_MERIDIAN_DEG / 360, cm = BM.correctedMeans(t, P), x = body === 'candra' ? BM.moonAt(cm, P) : null;
  const r = which === 'lat' ? (p.lat[q][j] - x.beta) * 3600 : BM.wrap(p.lon[q][j] - x.lam) * 3600; const y = Math.floor((2000 + (jd - 2451545) / 365.25) / 20) * 20; (bins[y] = bins[y] || []).push(r); });
console.log(Object.entries(bins).sort().map(([y, a]) => `${y}:${(a.reduce((s, x) => s + x, 0) / a.length).toFixed(2)}/${Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length).toFixed(2)}`).join(' '));
