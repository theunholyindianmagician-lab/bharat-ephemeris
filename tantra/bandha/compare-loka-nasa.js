'use strict';
// compare-loka-nasa.js — the places through the lokas (the text's locks alone, purnanka-bandha-tantra.js §13) against NASA-JPL,
// true and mean, in one frame: Citrā-pakṣa sidereal of date (Citrā at 180°, SS 8; Lahiri's realisation, = Swiss SIDM_LAHIRI to
// ±0.0024″), the mean equinox of date less the mean ayanāṃśa (= the true equinox less the true one). One instant: TT for NASA,
// the same instant in civil time (ΔT) for the text.
//   true   the text's spaṣṭa  vs  NASA's apparent geocentric place (light-time, the Sun's bending, aberration)
//   mean   the text's madhyama vs  NASA's mean: the least-squares line (Moon and node: + T²) through DE440's own longitudes,
//          1850–2150 — heliocentric for the star-planets and the Earth (Sūrya's mean = the Earth's + 180°; the śīghrocca of Budha
//          and Śukra = their heliocentric mean), geocentric for the Moon, the node from the Moon's orbit pole; the ucca from the
//          eccentricity vector (aphelion; the Sun's = the Earth's perihelion; the Moon's apogee)
// Grid: DE440s (data/de440-reference.json, every 140 days 1850–2150). Now: NASA DE432s read directly (scripts/bandha/spk.js).
const SSP = '/Users/theunholyindianmagician/Projects/surya-siddhanta-purnanka-engine/', BEO = '/Users/theunholyindianmagician/Projects/bharat-ephemeris-offline/';
const T = require(SSP + 'purnanka-bandha-tantra.js'), { Q } = require(SSP + 'spanda-lattice.js');
require(BEO + 'math-core.js'); const EO = require(BEO + 'siddhanta-drik.js').EO, ST = require(BEO + 'siddhanta-tier.js');
const DE = require('/Users/theunholyindianmagician/Desktop/BHARAT-SOVEREIGN-ENGINE/data/de440-reference.json');
const SPK = require(SSP + 'scripts/bandha/spk.js').open('/Users/theunholyindianmagician/de432s.bsp');
const C = 173.1446326847695, GMS = 2.9591220828411951e-4, AU = 149597870.7, LANKA = 75.7885 / 360, J2000 = 2451545;
const sub = (a, b) => a.map((x, i) => x - b[i]), add = (a, b) => a.map((x, i) => x + b[i]), scl = (a, s) => a.map((x) => x * s);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nrm = (a) => Math.sqrt(dot(a, a)), unit = (a) => scl(a, 1 / nrm(a));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const w = (x) => ((x + 540) % 360 + 360) % 360 - 180, m360 = (x) => ((x % 360) + 360) % 360, D = 180 / Math.PI;
const ayMean = (jd) => ST.ayanamsha(jd, { timeScale: 'TT' }).meanDeg;
const ofDate = (v, jd) => EO.apply(EO.eclipticOfDateMatrix((jd - J2000) / 36525), v);         // ICRF → mean ecliptic & equinox of date
const sidLon = (v, jd) => { const e = ofDate(v, jd); return m360(Math.atan2(e[1], e[0]) * D - ayMean(jd)); };
// apparent geocentric (ICRF unit vector) from states: P(t), its velocity (light-time x − vτ), Earth, Sun (SSB)
function apparent(P, Pv, E, Ev, S, Sv, body) {
  let tau = 0, Pr = P; for (let k = 0; k < 4; k++) { Pr = sub(P, scl(Pv, tau)); tau = nrm(sub(Pr, E)) / C; }
  const Sr = sub(S, scl(Sv, tau)); let p = unit(sub(Pr, E));
  if (body !== 'sun' && body !== 'moon') { const eV = sub(E, S), Ed = nrm(eV), e = scl(eV, 1 / Ed), q = unit(sub(Pr, Sr)); const g = 2 * GMS / (C * C * Ed), pq = dot(p, q), ep = dot(e, p), qe = dot(q, e); p = unit(add(p, scl(sub(scl(e, pq), scl(q, ep)), g / (1 + qe)))); }
  const V = scl(Ev, 1 / C), binv = Math.sqrt(1 - dot(V, V)), pV = dot(p, V), f2 = 1 + pV / (1 + binv);
  return unit(scl(add(scl(p, binv), scl(V, f2)), 1 / (1 + pV)));
}
const trueSid = (u, jd) => { const T_ = (jd - J2000) / 36525; return m360(EO.apparentEclipticOfDate(u, T_).lonMeanDeg - ayMean(jd)); };
// ── NASA's mean, from DE440's own longitudes over 1850–2150 (all 5,479 epochs) ──────────────────────────────────────────
const n = DE.jd.length, tc = DE.jd.map((j) => (j - J2000) / 36525);
const ecc = (r, v, mu) => { const rr = nrm(r), v2 = dot(v, v), rv = dot(r, v); return [0, 1, 2].map((c) => ((v2 - mu / rr) * r[c] - rv * v[c]) / mu); };
const GM = { mercury: 2.2031868551e4, venus: 3.24858592e5, earth: 4.035032351e5, mars: 4.28283758e4, jupiter: 1.267127641e8, saturn: 3.79405848418e7 };
const MU = (b) => (1.32712440041279419e11 + GM[b]) * 86400 * 86400 / AU ** 3, MUE = 4.03503235e5 * 86400 * 86400 / AU ** 3;
const SERIES = {};
const put = (k, i, v) => { (SERIES[k] = SERIES[k] || new Float64Array(n))[i] = v; };
for (let i = 0; i < n; i++) {
  const jd = DE.jd[i], S = DE.pos.sun[i], Sv = DE.vel.sun[i];
  for (const b of ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn']) {
    const r = sub(DE.pos[b][i], S), v = sub(DE.vel[b][i], Sv);
    put('L_' + b, i, sidLon(r, jd)); put('A_' + b, i, sidLon(ecc(r, v, MU(b)), jd));       // longitude; perihelion direction
  }
  const rm = sub(DE.pos.moon[i], DE.pos.earth[i]), vm = sub(DE.vel.moon[i], DE.vel.earth[i]);
  put('L_moon', i, sidLon(rm, jd)); put('A_moon', i, sidLon(ecc(rm, vm, MUE), jd));
  const h = ofDate(cross(rm, vm), jd), nd = [-h[1], h[0], 0];                                // ascending node: ẑ × h on the ecliptic of date
  put('N_moon', i, m360(Math.atan2(nd[1], nd[0]) * D - ayMean(jd)));
}
function fit(y, deg, rate = 0) {            // rate (deg/day): the expected step between samples, so a fast wheel unwraps the right way
  const u = Float64Array.from(y); let off = 0;
  for (let i = 1; i < n; i++) { const exp = u[i - 1] + rate * (DE.jd[i] - DE.jd[i - 1]); while (u[i] + off - exp > 180) off -= 360; while (u[i] + off - exp < -180) off += 360; u[i] += off; }
  const p = deg + 1, A = Array.from({ length: p }, () => new Float64Array(p + 1));
  for (let i = 0; i < n; i++) { const c = [1, tc[i], tc[i] * tc[i]].slice(0, p); for (let a = 0; a < p; a++) { A[a][p] += c[a] * u[i]; for (let b = 0; b < p; b++) A[a][b] += c[a] * c[b]; } }
  for (let c = 0; c < p; c++) { let r = c; for (let k = c + 1; k < p; k++) if (Math.abs(A[k][c]) > Math.abs(A[r][c])) r = k; [A[c], A[r]] = [A[r], A[c]]; for (let k = 0; k < p; k++) if (k !== c) { const f = A[k][c] / A[c][c]; for (let j = c; j <= p; j++) A[k][j] -= f * A[c][j]; } }
  const co = A.map((r, i) => r[p] / r[i]); return (jd) => { const x = (jd - J2000) / 36525; return m360(co[0] + co[1] * x + (deg > 1 ? co[2] * x * x : 0)); };
}
const MEAN = {
  'Sūrya': [fit(SERIES.L_earth, 1), 180, 'surya'], 'Candra': [fit(SERIES.L_moon, 2, 360 / 27.321661), 0, 'candra'], 'Maṅgala': [fit(SERIES.L_mars, 1), 0, 'mangala'],
  'Budha-śīghrocca': [fit(SERIES.L_mercury, 1), 0, 'budhaSighra'], 'Guru': [fit(SERIES.L_jupiter, 1), 0, 'guru'], 'Śukra-śīghrocca': [fit(SERIES.L_venus, 1), 0, 'shukraSighra'],
  'Śani': [fit(SERIES.L_saturn, 1), 0, 'shani'], 'Rāhu (mean node)': [fit(SERIES.N_moon, 2), 0, 'rahu'], 'Candrocca (apogee)': [fit(SERIES.A_moon, 2), 180, 'candrocca'],
  'Sūrya-ucca': [fit(SERIES.A_earth, 1), 0, 'suryaUcca'], 'Maṅgala-ucca': [fit(SERIES.A_mars, 1), 180, 'mangalaUcca'], 'Guru-ucca': [fit(SERIES.A_jupiter, 1), 180, 'guruUcca'], 'Śani-ucca': [fit(SERIES.A_saturn, 1), 180, 'shaniUcca'],
};
const nasaMean = (k, jd) => m360(MEAN[k][0](jd) + MEAN[k][1]);
const civilQ = (jdTT) => { const ut = ST.utOfTT(jdTT); return Q(BigInt(Math.round((ut - 588465.5 + LANKA) * 1e9)), 10n ** 9n); };
const TRUE = { 'Sūrya': 'sun', 'Candra': 'moon', 'Maṅgala': 'mars', 'Budha': 'mercury', 'Guru': 'jupiter', 'Śukra': 'venus', 'Śani': 'saturn' };
// ── the grid ────────────────────────────────────────────────────────────────────────────────────────────────────────
const acc = {}, push = (k, v) => (acc[k] = acc[k] || []).push(v);
for (let i = 0; i < n; i += 7) {
  const jd = DE.jd[i], t = civilQ(jd), g = T.lokaGrahas(t, { motion: false });
  const E = DE.pos.earth[i], Ev = DE.vel.earth[i], S = DE.pos.sun[i], Sv = DE.vel.sun[i];
  for (const [nm, b] of Object.entries(TRUE)) push('T:' + nm, w(g[b].deg - trueSid(apparent(DE.pos[b][i], DE.vel[b][i], E, Ev, S, Sv, b), jd)));
  for (const nm of Object.keys(MEAN)) push('M:' + nm, w(T.lokaTurn(MEAN[nm][2], t).turns.toNumber() * 360 - nasaMean(nm, jd)));
}
// ── now: NASA DE432s at the instant itself ───────────────────────────────────────────────────────────────────────────
const nowUT = Date.now() / 86400000 + 2440587.5, jdNow = nowUT + ST.deltaTSeconds(nowUT) / 86400, tNow = Q(BigInt(Math.round((nowUT - 588465.5 + LANKA) * 1e9)), 10n ** 9n);
const spk = (b, jd) => { const ch = { sun: [[10, 0]], mercury: [[1, 0], [199, 1]], venus: [[2, 0], [299, 2]], earth: [[3, 0], [399, 3]], moon: [[3, 0], [301, 3]], mars: [[4, 0]], jupiter: [[5, 0]], saturn: [[6, 0]] }[b];
  return ch.reduce((s, [tg, c]) => add(s, SPK.pos(tg, c, jd)), [0, 0, 0]).map((x) => x / AU); };
const vspk = (b, jd) => scl(sub(spk(b, jd + 1e-3), spk(b, jd - 1e-3)), 500);
const gNow = T.lokaGrahas(tNow, { motion: false }), nowRows = [];
for (const [nm, b] of Object.entries(TRUE)) {
  const E = spk('earth', jdNow), Ev = vspk('earth', jdNow), S = spk('sun', jdNow), Sv = vspk('sun', jdNow);
  let tau = 0, P = spk(b, jdNow); for (let k = 0; k < 3; k++) { P = spk(b, jdNow - tau); tau = nrm(sub(P, E)) / C; }
  const u = apparent(P, [0, 0, 0], E, Ev, spk('sun', jdNow - tau), [0, 0, 0], b);              // P already retarded
  nowRows.push(['T', nm, gNow[b].deg, trueSid(u, jdNow)]);
}
for (const nm of Object.keys(MEAN)) nowRows.push(['M', nm, T.lokaTurn(MEAN[nm][2], tNow).turns.toNumber() * 360, nasaMean(nm, jdNow)]);
// ── report ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const dms = (d) => { d = m360(d); const a = Math.floor(d), m = Math.floor((d - a) * 60), s = ((d - a) * 60 - m) * 60; return `${String(a).padStart(3)}°${String(m).padStart(2, '0')}′${s.toFixed(1).padStart(4, '0')}″`; };
const sg = (x) => (x < 0 ? '−' : '+') + Math.abs(x).toFixed(4) + '°';
const st = (a) => { const r = Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length), mx = Math.max(...a.map(Math.abs)); return `rms ${r.toFixed(4)}°  max ${mx.toFixed(4)}°  1850 ${sg(a[0])}  2000 ${sg(a[Math.floor(a.length / 2)])}  2150 ${sg(a[a.length - 1])}`; };
const c = new Date(Date.now() + 330 * 60000).toISOString().replace('T', ' ').slice(0, 19);
console.log(`Frame: Citrā-pakṣa sidereal of date (mean equinox − mean ayanāṃśa) for both. Now = ${c} IST (TT = UT + ${ST.deltaTSeconds(nowUT).toFixed(2)} s).\n`);
for (const [kind, title] of [['T', 'TRUE: the text\'s spaṣṭa vs NASA apparent geocentric'], ['M', 'MEAN: the text\'s madhyama vs NASA mean (DE440 least-squares line)']]) {
  console.log('── ' + title);
  for (const [k, nm, a, b] of nowRows.filter((r) => r[0] === kind)) console.log(`  ${nm.padEnd(19)} now: text ${dms(a)}  NASA ${dms(b)}  text − NASA ${sg(w(a - b))}   | 1850–2150: ${st(acc[kind + ':' + nm])}`);
  console.log('');
}
