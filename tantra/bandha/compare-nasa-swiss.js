// bandha vs NASA-JPL DE440 vs Swiss Ephemeris, one frame: geocentric apparent, true ecliptic & equinox of date, TT;
// sidereal = that − one Citrā-pakṣa ayanāṃśa (the same number for all three, so sidereal differences = tropical differences).
const SSP = require('../_roots.js').YANTRA, BEO = require('../_roots.js').BEO;
const T = require(SSP + 'purnanka-bandha-tantra.js'), { Q } = require(SSP + 'spanda-lattice.js');
require(BEO + 'math-core.js'); const EO = require(BEO + 'siddhanta-drik.js').EO, ST = require(BEO + 'siddhanta-tier.js');
const DE = require(require('../_roots.js').BSE + 'data/de440-reference.json'), SW = require('/tmp/res/swiss-grid.json');
const C = 173.1446326847695, GMS = 2.9591220828411951e-4, J2000 = 2451545, LANKA = require(require('../_roots.js').YANTRA + 'meridian.js').RECORD_MERIDIAN_DEG / 360, NB = require(SSP + 'spanda-lattice.js').N_SPANDAS, N = Number(NB);
const sub = (a, b) => a.map((x, i) => x - b[i]), add = (a, b) => a.map((x, i) => x + b[i]), scl = (a, s) => a.map((x) => x * s);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nrm = (a) => Math.sqrt(dot(a, a)), unit = (a) => scl(a, 1 / nrm(a));
const w = (x) => ((x + 540) % 360 + 360) % 360 - 180;
const idx = new Map(DE.jd.map((j, i) => [j, i]));
// NASA: DE440s SSB states → apparent geocentric (ICRF): light-time (x − vτ), the Sun's bending, relativistic aberration (Earth's SSB velocity)
function nasa(body, i) {
  const st = (b) => [DE.pos[b][i], DE.vel[b][i]];
  const [E, Ev] = st('earth'), [S, Sv] = st('sun'), [P, Pv] = st(body);
  let tau = 0, Pr = P, Sr = S;
  for (let k = 0; k < 4; k++) { Pr = sub(P, scl(Pv, tau)); tau = nrm(sub(Pr, E)) / C; }
  Sr = sub(S, scl(Sv, tau));
  const geo = sub(Pr, E); let p = unit(geo);
  if (body !== 'sun' && body !== 'moon') {
    const eV = sub(E, S), Ed = nrm(eV), e = scl(eV, 1 / Ed), q = unit(sub(Pr, Sr));
    const g = 2 * GMS / (C * C * Ed), pq = dot(p, q), ep = dot(e, p), qe = dot(q, e);
    p = unit(add(p, scl(sub(scl(e, pq), scl(q, ep)), g / (1 + qe))));
  }
  const V = scl(Ev, 1 / C), binv = Math.sqrt(1 - dot(V, V)), pV = dot(p, V), f2 = 1 + pV / (1 + binv);
  return unit(scl(add(scl(p, binv), scl(V, f2)), 1 / (1 + pV)));
}
const BODIES = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'], acc = {};
const push = (k, v) => (acc[k] = acc[k] || []).push(v);
const t0 = Date.now();
SW.jd.forEach((jd, n) => {
  const i = idx.get(jd), Tc = (jd - J2000) / 36525, ay = ST.ayanamsha(jd, { timeScale: 'TT' }).deg;   // jd TT (= DE440 TDB within 2 ms)
  const tau = Q(BigInt(Math.round((jd - require(require('../_roots.js').YANTRA + 'meridian.js').KALI_JD0 + LANKA) * 1e9)), 10n ** 9n);                  // the tier's τ is TT: no ΔT enters
  for (const b of BODIES) {
    const nv = EO.apparentEclipticOfDate(nasa(b, i), Tc);
    const g = T.apparentB(b, tau), u = g.u, P = T.patra();
    const sid = Number(((T.argS(Q(BigInt(Math.round(u[0] * 1e15)), 10n ** 15n), Q(BigInt(Math.round(u[1] * 1e15)), 10n ** 15n)) - BigInt(P._frame)) % NB + NB) % NB) / N * 360;
    const bLon = (sid + ay) % 360, bLat = Math.atan2(u[2], Math.hypot(u[0], u[1])) * 180 / Math.PI;
    const sLon = SW.lon[b][n], sLat = SW.lat[b][n];
    push(b + ':B−N', w(bLon - nv.lonDeg) * 3600); push(b + ':S−N', w(sLon - nv.lonDeg) * 3600); push(b + ':B−S', w(bLon - sLon) * 3600);
    push(b + ':lat B−N', (bLat - nv.latDeg) * 3600); push(b + ':lat S−N', (sLat - nv.latDeg) * 3600);
  }
  const rk = ((T.anglesAt(tau).lin.N_M - T.patra()._frame) % N + N) % N / N * 360;
  push('rahu:B−S', w((rk + ay) - SW.lon.rahu[n]) * 3600);
  push('ayan:Swiss−own', (SW.ayanLahiri[n] - (ay - EO.nutation(Tc).dpsi / 3600)) * 3600);
});
const st = (a) => { const r = Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length), m = Math.max(...a.map(Math.abs)), mean = a.reduce((s, x) => s + x, 0) / a.length; return [r, m, mean]; };
const f = (k) => { const [r, m] = st(acc[k]); return `${r.toFixed(3).padStart(7)} ${m.toFixed(3).padStart(7)}`; };
console.log(`${SW.jd.length} epochs, 1850-02 → 2149-12 (every 140 d), TT. Frame for all three: geocentric apparent, true ecliptic & equinox of date. ″ rms / max\n`);
console.log('graha     │ bandha − NASA   │ Swiss − NASA    │ bandha − Swiss  ║ lat: bandha − NASA │ Swiss − NASA');
for (const b of BODIES) console.log(`${b.padEnd(9)} │ ${f(b + ':B−N')} │ ${f(b + ':S−N')} │ ${f(b + ':B−S')} ║ ${f(b + ':lat B−N')}    │ ${f(b + ':lat S−N')}`);
console.log(`rahu      │      (no node in DE) │                 │ ${f('rahu:B−S')} ║`);
const [ar, am, amean] = st(acc['ayan:Swiss−own']);
console.log(`\nayanāṃśa (mean equinox): Swiss SIDM_LAHIRI − the tier's Citrā-pakṣa: mean ${amean.toFixed(3)}″, max |${am.toFixed(3)}″| (not applied above: one value is subtracted from all three)`);
console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s');
