// compare-nbody-nasa.js — the owner's N-body sky (BEO dṛk tier: his series + its N-body residual table) against NASA DE440,
// in the one frame of compare-nasa-swiss.js (geocentric apparent, true ecliptic & equinox of date, TT, one Citrā-pakṣa ayanāṃśa).
const BEO = '/Users/theunholyindianmagician/Projects/bharat-ephemeris-offline/';
const M = require(BEO + 'math-core.js'); const EO = require(BEO + 'siddhanta-drik.js').EO, ST = require(BEO + 'siddhanta-tier.js');
const DE = require('/Users/theunholyindianmagician/Desktop/BHARAT-SOVEREIGN-ENGINE/data/de440-reference.json');
const C = 173.1446326847695, GMS = 2.9591220828411951e-4;
const sub = (a, b) => a.map((x, i) => x - b[i]), add = (a, b) => a.map((x, i) => x + b[i]), scl = (a, s) => a.map((x) => x * s);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nrm = (a) => Math.sqrt(dot(a, a)), unit = (a) => scl(a, 1 / nrm(a));
const w = (x) => ((x + 540) % 360 + 360) % 360 - 180;
function nasa(body, i) {
  const st = (b) => [DE.pos[b][i], DE.vel[b][i]]; const [E, Ev] = st('earth'), [S, Sv] = st('sun'), [P, Pv] = st(body);
  let tau = 0, Pr = P; for (let k = 0; k < 4; k++) { Pr = sub(P, scl(Pv, tau)); tau = nrm(sub(Pr, E)) / C; }
  const Sr = sub(S, scl(Sv, tau)); let p = unit(sub(Pr, E));
  if (body !== 'sun' && body !== 'moon') { const eV = sub(E, S), Ed = nrm(eV), e = scl(eV, 1 / Ed), q = unit(sub(Pr, Sr)); const g = 2 * GMS / (C * C * Ed), pq = dot(p, q), ep = dot(e, p), qe = dot(q, e); p = unit(add(p, scl(sub(scl(e, pq), scl(q, ep)), g / (1 + qe)))); }
  const V = scl(Ev, 1 / C), binv = Math.sqrt(1 - dot(V, V)), pV = dot(p, V), f2 = 1 + pV / (1 + binv);
  return unit(scl(add(scl(p, binv), scl(V, f2)), 1 / (1 + pV)));
}
const KEY = { sun: 'surya', moon: 'candra', mercury: 'budha', venus: 'shukra', mars: 'mangala', jupiter: 'guru', saturn: 'shani' }, acc = {};
for (let i = 0; i < DE.jd.length; i += 7) {
  const jd = DE.jd[i], Tc = (jd - 2451545) / 36525, ay = ST.ayanamsha(jd, { timeScale: 'TT' }).deg;
  const rows = M.tierGrahaRows(ST.utOfTT(jd), 'drik'), by = Object.fromEntries(rows.map((r) => [r.key, r]));
  for (const b in KEY) { const nv = EO.apparentEclipticOfDate(nasa(b, i), Tc); (acc[b] = acc[b] || []).push(w(by[KEY[b]].longitude + ay - nv.lonDeg) * 3600); }
}
console.log('owner\'s N-body sky − NASA DE440, same frame, ″ rms / max / mean');
for (const b in acc) { const a = acc[b]; console.log('  ' + b.padEnd(8), Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length).toFixed(4), Math.max(...a.map(Math.abs)).toFixed(4), (a.reduce((s, x) => s + x, 0) / a.length).toFixed(4)); }
