'use strict';
/**
 * sampurna-ss.js — every adhyāya of the Sūrya-Siddhānta at one instant and site, by the text's own modules (shastra-patha/),
 * every angle and time also in whole spandas of the lattice N = 30⁸ to the turn (purnanka-bandha-tantra.js; D1/D1a/D1c), and beside NASA-JPL in the same frame wherever
 * NASA measures the same quantity:
 *   frame   Citrā-pakṣa sidereal of date (Citrā at 180°, SS 8; Lahiri's realisation) for longitudes; the true ecliptic and equator
 *           of date for latitude, declination, the horizon; the same instant (TT for NASA, civil time for the text); the text's
 *           own rules applied to NASA's places where the quantity is a rule (sunrise: the Sun's centre on the horizon, no
 *           refraction, as the text; eclipse magnitude: covered part ÷ disc)
 *   NASA    DE432s read directly (scripts/bandha/spk.js): apparent geocentric places (light-time, the Sun's bending, aberration)
 * Usage: node scripts/bandha/sampurna-ss.js [YYYY-MM-DDTHH:MM IST]
 */
const SSP = require('../_roots.js').YANTRA, SP = SSP + 'shastra-patha/', BEO = require('../_roots.js').BEO;
const r = (m) => require(SP + m);
const S = r('sphuta.js'), Gr = r('ss-graha.js'), E = r('ss-grahana.js'), C = r('ss-chaya.js'), Dr = r('ss-drishya.js'), A = r('ss-ahargana.js'), Ka = r('ss-kalpa.js'), P = r('panchanga.js'), Mu = r('muhurta.js');
const corpus = require(SP + 'corpus/surya-siddhanta/yogatara.json');
const T = require(SSP + 'purnanka-bandha-tantra.js'), GE = require(SSP + 'purnanka-graha-engine.js');
require(BEO + 'math-core.js'); const EO = require(BEO + 'siddhanta-drik.js').EO, ST = require(BEO + 'siddhanta-tier.js');
const SPK = require(SSP + 'scripts/bandha/spk.js').open(require('../_roots.js').DE432S);
const SL = require(SSP + 'spanda-lattice.js');
const MER = require(require('../_roots.js').YANTRA + 'meridian.js');   // the text's civil day (D13) and the site (the Mahākāleśvara jyotirliṅga): meridian.js
const N_DAY = T.N_DAY, J2000 = 2451545, AU = 149597870.7, C_AUD = 173.1446326847695, GMS = 2.9591220828411951e-4, RE_KM = 6378.137;
const D = 180 / Math.PI, m360 = (x) => ((x % 360) + 360) % 360, w = (x) => ((x + 540) % 360 + 360) % 360 - 180;
const sub = (a, b) => a.map((x, i) => x - b[i]), add = (a, b) => a.map((x, i) => x + b[i]), scl = (a, s) => a.map((x) => x * s);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nrm = (a) => Math.sqrt(dot(a, a)), unit = (a) => scl(a, 1 / nrm(a));
const spN = (deg) => BigInt(Math.round(m360(deg) / 360 * Number(N_DAY)));               // an angle → whole spandas of N
const dms = (d) => { const s = d < 0 ? '−' : ''; d = Math.abs(d); const a = Math.floor(d), m = Math.floor((d - a) * 60), x = ((d - a) * 60 - m) * 60; return `${s}${a}°${String(m).padStart(2, '0')}′${x.toFixed(1).padStart(4, '0')}″`; };
const sgn = (x, u = '°', p = 4) => (x < 0 ? '−' : '+') + Math.abs(x).toFixed(p) + u;
// time: civil days t (Laṅkā midnight, Kali start = 0) ↔ JD UT ↔ TT
const jdUTof = (t) => MER.jdOfDays(t), tOf = (jdUT) => MER.daysOfJd(jdUT), ttOf = (jdUT) => jdUT + ST.deltaTSeconds(jdUT) / 86400;
const ist = (t) => { const ms = (jdUTof(t) - 2440587.5) * 86400000 + 330 * 60000; return new Date(ms).toISOString().replace('T', ' ').slice(0, 19); };
const arg = process.argv[2];
const nowUT = arg ? (Date.parse(arg + ':00Z') - 330 * 60000) / 86400000 + 2440587.5 : Date.now() / 86400000 + 2440587.5;
const t = tOf(nowUT), N = Math.floor(t), UJ = { latitude: MER.UJJAYINI_LAT_DEG, deshantara: 0 }, LAT = MER.UJJAYINI_LAT_DEG, LON = MER.MERIDIAN_DEG;

// ── NASA ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const CHAIN = { sun: [[10, 0]], mercury: [[1, 0], [199, 1]], venus: [[2, 0], [299, 2]], earth: [[3, 0], [399, 3]], moon: [[3, 0], [301, 3]], mars: [[4, 0]], jupiter: [[5, 0]], saturn: [[6, 0]] };
const pos = (b, jd) => CHAIN[b].reduce((s, [tg, c]) => add(s, SPK.pos(tg, c, jd)), [0, 0, 0]).map((x) => x / AU);
const vel = (b, jd) => scl(sub(pos(b, jd + 1e-3), pos(b, jd - 1e-3)), 500);
const ayMean = (jd) => ST.ayanamsha(jd, { timeScale: 'TT' }).meanDeg, ayTrue = (jd) => ST.ayanamsha(jd, { timeScale: 'TT' }).deg;
/** apparent geocentric ICRF unit vector and distance (AU) of a body at TT jd */
function apparent(b, jd) {
  const Ep = pos('earth', jd), Ev = vel('earth', jd);
  let tau = 0, P_ = pos(b, jd); for (let k = 0; k < 3; k++) { P_ = pos(b, jd - tau); tau = nrm(sub(P_, Ep)) / C_AUD; }
  const dist = nrm(sub(P_, Ep)); let p = unit(sub(P_, Ep));
  if (b !== 'sun' && b !== 'moon') { const S_ = pos('sun', jd - tau), eV = sub(Ep, pos('sun', jd)), Ed = nrm(eV), e = scl(eV, 1 / Ed), q = unit(sub(P_, S_)); const g = 2 * GMS / (C_AUD * C_AUD * Ed), pq = dot(p, q), ep = dot(e, p), qe = dot(q, e); p = unit(add(p, scl(sub(scl(e, pq), scl(q, ep)), g / (1 + qe)))); }
  const V = scl(Ev, 1 / C_AUD), binv = Math.sqrt(1 - dot(V, V)), pV = dot(p, V), f2 = 1 + pV / (1 + binv);
  return { u: unit(scl(add(scl(p, binv), scl(V, f2)), 1 / (1 + pV))), dist };
}
/** NASA in the frame: sidereal (Citrā) longitude, latitude (true ecliptic of date), tropical true longitude, RA/Dec (true of date) */
function nasa(b, jd) {
  const a = apparent(b, jd), Tc = (jd - J2000) / 36525, e = EO.apparentEclipticOfDate(a.u, Tc), nu = EO.nutation(Tc);
  const eps = EO.meanObliquityRad(Tc) + nu.deps / 3600 / D, l = e.lonDeg / D, be = e.latDeg / D;
  const ra = m360(Math.atan2(Math.sin(l) * Math.cos(eps) - Math.tan(be) * Math.sin(eps), Math.cos(l)) * D), dec = Math.asin(Math.sin(be) * Math.cos(eps) + Math.cos(be) * Math.sin(eps) * Math.sin(l)) * D;
  return { sid: m360(e.lonMeanDeg - ayMean(jd)), lat: e.latDeg, trop: e.lonDeg, ra, dec, dist: a.dist, eps: eps * D };
}
const nasaAtT = (b, tt) => nasa(b, ttOf(jdUTof(tt)));
function bisect(f, a, b, it = 50) { let fa = f(a); for (let k = 0; k < it; k++) { const m = (a + b) / 2, fm = f(m); if ((fm < 0) === (fa < 0)) { a = m; fa = fm; } else b = m; } return (a + b) / 2; }
const out = (s) => console.log(s);
out(`SŪRYA-SIDDHĀNTA, every adhyāya — ${ist(t)} IST, Ujjayinī (φ ${MER.UJJAYINI_LAT_DEG.toFixed(4)}° N, ${MER.MERIDIAN_DEG.toFixed(4)}° E: the Mahākāleśvara jyotirliṅga, the text's prime meridian) — civil day t = ${t.toFixed(6)} (Kali, Laṅkā midnight)`);
out(`Lattice: N = 30⁸ = ${N_DAY} spandas a turn (a civil day is N·R/S of them, D1c). NASA: DE432s, apparent, Citrā-pakṣa sidereal of date; ΔT ${ST.deltaTSeconds(nowUT).toFixed(2)} s.\n`);

// ── ADHYĀYA 1 ───────────────────────────────────────────────────────────────────────────────────────────────────────
const kc = Ka.kalpaChronology(), sv = Gr.samvatsara(t), lords = A.lordsOfKaliDay(N), lm = P.lunarMonth(t);
out('══ 1  MADHYAMA ══');
out(`  kalpa: ${kc.kalpaYearsElapsed} yr gone of 4,320,000,000 (Manu ${kc.manvantaraIndex} ${kc.manvantaraName}, mahāyuga ${kc.mahayugaInManuNumber}, Kali year ${Number(kc.kaliYearsElapsed) + 1} running); moving years ${kc.planetaryMotionYearsElapsed} (= the ${kc.planetaryMotionAtKaliStart} at the Kali start + ${kc.kaliYearsElapsed})`);
out(`  lords (1.51-1.52): day ${lords.day}, month ${lords.month}, year ${lords.year} | saṃvatsara (1.55): ${sv.name} | lunar month: ${lm.name}${lm.adhika ? ' (adhika)' : ''}`);
{ // 1.48-1.50: the ahargaṇa from years, months and tithis, against the day count
  const li = P.limbsAt(t), tithisGone = li.tithi - 1, months = ['Caitra', 'Vaiśākha', 'Jyeṣṭha', 'Āṣāḍha', 'Śrāvaṇa', 'Bhādrapada', 'Āśvina', 'Kārttika', 'Mārgaśīrṣa', 'Pauṣa', 'Māgha', 'Phālguna'].indexOf(lm.name);
  const ah = A.ahargana({ yearsSinceCreation: BigInt(kc.planetaryMotionYearsElapsed), monthsSinceCaitra: months, tithisGone });
  const ahN = typeof ah === 'object' ? ah : { days: ah };
  out(`  ahargaṇa (1.48-1.50): years ${kc.planetaryMotionYearsElapsed}, months since Caitra ${months}, tithis ${tithisGone} → ${JSON.stringify(ahN, (k, x) => (typeof x === 'bigint' ? x.toString() : x)).slice(0, 300)}`);
  const kd = BigInt(ahN.kaliDay), lordGot = A.lordsOfKaliDay(kd).day, lordToday = A.lordsOfKaliDay(N).day;
  out(`     → Kali day ${kd} (lord ${lordGot}); the day's lord is ${lordToday}: 1.51-1.52's check ${kd === BigInt(N) ? 'agrees' : 'moves it by ' + (Number(BigInt(N) - kd)) + ' to ' + N}; days from creation to the Kali start ${A.DAYS_TO_KALI}`);
}
const mp = Gr.meanPlaces(t), sm = S.sphutaAtDays(t).mean;
out('  mean places (1.29-1.44, 452¾ yugas gone), and in spandas of N:');
const MEANS = [['Sūrya', sm.sun], ['Candra', sm.moon], ['Candrocca', sm.moonApogee], ['Rāhu', sm.node], ['Sūrya-ucca', sm.sunApogee],
  ['Maṅgala', mp.mars.mean], ['Budha-śīghrocca', mp.mercury.sighrocca], ['Guru', mp.jupiter.mean], ['Śukra-śīghrocca', mp.venus.sighrocca], ['Śani', mp.saturn.mean],
  ['Maṅgala-ucca', mp.mars.mandocca], ['Budha-ucca', mp.mercury.mandocca], ['Guru-ucca', mp.jupiter.mandocca], ['Śukra-ucca', mp.venus.mandocca], ['Śani-ucca', mp.saturn.mandocca],
  ['Maṅgala-pāta', mp.mars.node], ['Budha-pāta', mp.mercury.node], ['Guru-pāta', mp.jupiter.node], ['Śukra-pāta', mp.venus.node], ['Śani-pāta', mp.saturn.node]];
for (const [n, v] of MEANS) out(`    ${n.padEnd(16)} ${dms(v).padStart(14)}   ${spN(v).toString().padStart(12)} sp`);
out(`  daily mean motions (1.29-1.34 ÷ 1,577,917,828): ` + [['Sūrya', 4320000], ['Candra', 57753336], ['Candrocca', 488203], ['Rāhu', 232238], ['Maṅgala', 2296832], ['Budha-ś', 17937060], ['Guru', 364220], ['Śukra-ś', 7022376], ['Śani', 146568]]
  .map(([n, R]) => { const a = R * 21600 / 1577917828, m = Math.floor(a), s = (a - m) * 60, ss = Math.floor(s), th = Math.round((s - ss) * 60); return `${n} ${m}′${ss}″${th}‴`; }).join(', '));

// ── ADHYĀYA 2 ───────────────────────────────────────────────────────────────────────────────────────────────────────
out('\n══ 2  SPAṢṬA: the four steps (2.43-2.45), latitudes (2.56-2.57), motions (2.47-2.51) — beside NASA ══');
const tp = Gr.truePlaces(t), sph = S.sphutaAtDays(t);
const TXT = { sun: { lon: sph.sun, lat: 0 }, moon: { lon: sph.moon, lat: sph.moonLatitude }, ...Object.fromEntries(['mars', 'mercury', 'jupiter', 'venus', 'saturn'].map((k) => [k, { lon: tp[k].longitude, lat: tp[k].latitude / 60 }])) };
const NM = { sun: 'Sūrya', moon: 'Candra', mars: 'Maṅgala', mercury: 'Budha', jupiter: 'Guru', venus: 'Śukra', saturn: 'Śani' };
const motionTxt = (k, x) => (k === 'sun' ? w(S.sphutaAtDays(x + 0.5).sun - S.sphutaAtDays(x - 0.5).sun) * 60 : Gr.bodyState(x, k).motion);
for (const k of Object.keys(NM)) {
  const n = nasaAtT(k, t), mt = motionTxt(k, t), mn = w(nasaAtT(k, t + 0.5).sid - nasaAtT(k, t - 0.5).sid) * 60;
  out(`  ${NM[k].padEnd(8)} λ text ${dms(TXT[k].lon).padStart(13)} (${spN(TXT[k].lon)} sp)  NASA ${dms(n.sid).padStart(13)}  Δ ${sgn(w(TXT[k].lon - n.sid))} | β text ${sgn(TXT[k].lat, '°', 3)} NASA ${sgn(n.lat, '°', 3)} | motion ${mt.toFixed(2)}′ / ${mn.toFixed(2)}′${mt < 0 ? ' vakra' : ''}${mn < 0 ? ' (NASA vakra)' : ''}`);
}
out(`  Rāhu (mean node) ${dms(sph.rahu)}  Ketu ${dms(sph.ketu)}  (${spN(sph.rahu)} sp)`);
{ const mars = tp.mars.equations; out(`  Maṅgala's four steps: mean ${dms(mp.mars.mean)} → ½ śīghra ${dms(tp.mars.steps[0])} → ½ manda ${dms(tp.mars.steps[1])} → manda ${dms(tp.mars.steps[2])} → śīghra ${dms(tp.mars.steps[3])}; śīghra karṇa ${mars.sighra4.karna.toFixed(2)}′ (R 3438)`); }
// the five limbs (2.64-2.69), the text against NASA's Sun and Moon in the same frame, with their ends
const li = P.limbsAt(t), nS = nasaAtT('sun', t), nMo = nasaAtT('moon', t);
const limbN = (x) => { const s = nasaAtT('sun', x).sid, m = nasaAtT('moon', x).sid, e = m360(m - s); return { tithi: Math.floor(e / 12) + 1, nakshatra: Math.floor(m / (360 / 27)) + 1, yoga: Math.floor(m360(s + m) / (360 / 27)) + 1, karana: Math.floor(e / 6) + 1 }; };
const endN = (key, x0) => { const v = limbN(x0)[key]; let a = x0, b = x0 + 0.05; while (limbN(b)[key] === v) { a = b; b += 0.05; } return bisect((x) => (limbN(x)[key] === v ? -1 : 1), a, b, 30); };
const ln = limbN(t), pan = P.panchanga(N, UJ);
const endT = (arr, i) => (arr.find((x) => x.index === i) || {}).end;
out(`  limbs: tithi ${li.tithi} (NASA ${ln.tithi}) ends text ${ist(endT(pan.tithi, li.tithi))} / NASA ${ist(endN('tithi', t))} | nakṣatra ${li.nakshatra} (NASA ${ln.nakshatra}) ends ${ist(endT(pan.nakshatra, li.nakshatra))} / ${ist(endN('nakshatra', t))} | yoga ${li.yoga} (NASA ${ln.yoga}) | karaṇa ${li.karana} (NASA ${ln.karana})`);

// ── ADHYĀYA 3 ───────────────────────────────────────────────────────────────────────────────────────────────────────
out('\n══ 3  TRIPRAŚNA ══');
const ayT = S.ayanamshaSS(S.spandasOfDays(t)), jdNowTT = ttOf(nowUT);
out(`  ayanāṃśa (3.9-3.12, the 600-a-yuga wheel × 3/10): ${dms(ayT)} (${spN(ayT)} sp) | Lahiri (true, Citrā-pakṣa) ${dms(ayTrue(jdNowTT))}`);
const sayana = m360(sph.sun + ayT), krJ = (P.ayanamshaAt ? null : null);
const tNoon = (pan.sunrise + pan.sunset) / 2, ns = C.noonShadow(m360(S.sphutaAtDays(tNoon).sun + S.ayanamshaSS(S.spandasOfDays(tNoon))), C.palabhaOfLatitude(LAT).palabha);
{ // NASA's Sun on the meridian at Ujjayinī: the noon of the day
  const noonUT = bisect((jd) => w(EO.gastDeg(jd, (jd - J2000) / 36525) + LON - nasa('sun', ttOf(jd)).ra), jdUTof(N + 0.25), jdUTof(N + 0.75));
  const dS = nasa('sun', ttOf(noonUT)).dec, z = LAT - dS, sh = 12 * Math.tan(z / D);
  out(`  the Sun's declination at noon (2.28): text ${sgn(ns.krantiArcmin / 60, '°', 3)} | NASA ${sgn(dS, '°', 3)}`);
  out(`  noon shadow of the 12-aṅgula gnomon (3.20-3.22): text ${ns.chaya.toFixed(3)} aṅgula ${ns.dir} at ${ist(tNoon)}, karṇa ${ns.karna.toFixed(3)} | NASA ${Math.abs(sh).toFixed(3)} aṅgula ${sh > 0 ? 'N' : 'S'} at ${ist(tOf(noonUT))}`);
}
{ // sunrise and sunset: the text's (centre on the horizon, no refraction) and NASA's by the same rule
  const alt = (jd) => { const s = nasa('sun', ttOf(jd)), H = (EO.gastDeg(jd, (jd - J2000) / 36525) + LON - s.ra) / D; return Math.sin(LAT / D) * Math.sin(s.dec / D) + Math.cos(LAT / D) * Math.cos(s.dec / D) * Math.cos(H); };
  const riseN = bisect(alt, jdUTof(pan.sunrise) - 0.03, jdUTof(pan.sunrise) + 0.03), setN = bisect((jd) => -alt(jd), jdUTof(pan.sunset) - 0.03, jdUTof(pan.sunset) + 0.03);
  out(`  sunrise: text ${ist(pan.sunrise)} | NASA ${ist(tOf(riseN))} (Δ ${((pan.sunrise - tOf(riseN)) * 86400).toFixed(1)} s) ;  sunset: text ${ist(pan.sunset)} | NASA ${ist(tOf(setN))} (Δ ${((pan.sunset - tOf(setN)) * 86400).toFixed(1)} s)`);
  out(`  day length (3.6-3.11, cara): text ${(pan.sunset - pan.sunrise) * 60 > 0 ? ((pan.sunset - pan.sunrise) * 60).toFixed(4) : ''} ghaṭikā = ${SL.turnSpandasOfDays(pan.sunset - pan.sunrise).round()} sp | NASA ${((setN - riseN) * 60).toFixed(4)} ghaṭikā`);
}
{ // lagna (3.46-3.48) and NASA's ascendant (true sidereal time, true obliquity), sidereal
  const lg = P.lagnaAt(t, UJ), Tc = (jdNowTT - J2000) / 36525, ramc = (EO.gastDeg(nowUT, Tc) + LON) / D, eps = (EO.meanObliquityRad(Tc) + EO.nutation(Tc).deps / 3600 / D);
  const asc = m360(Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(LAT / D) * Math.sin(eps))) * D), ascSid = m360(asc - ayTrue(jdNowTT));
  out(`  lagna, sidereal: text ${dms(lg.longitude)} ${lg.rashi} (${spN(lg.longitude)} sp) | NASA ${dms(ascSid)} — Δ ${sgn(w(lg.longitude - ascSid))}`);
  out(`  lagna, tropical (the horizon's own point): text ${dms(m360(lg.longitude + ayT))} (its sidereal + its ayanāṃśa) | NASA ${dms(asc)} — Δ ${sgn(w(lg.longitude + ayT - asc))}; the two ayanāṃśas differ by ${sgn(ayT - ayTrue(jdNowTT))}`);
}

// ── ADHYĀYA 4–6 ─────────────────────────────────────────────────────────────────────────────────────────────────────
out('\n══ 4-6  GRAHAṆA (the next eclipses at Ujjayinī) ══');
const ecl = E.eclipsesBetween(N, N + 400, UJ);
for (const e of ecl.slice(0, 3)) {
  const mid = e.middle;
  if (e.kind === 'lunar') {
    // NASA: the instant the Moon's centre is nearest the shadow's axis; umbral magnitude by the same measure (covered ÷ disc)
    const sepAt = (x) => { const jd = ttOf(jdUTof(x)), m = apparent('moon', jd), s = apparent('sun', jd); return Math.acos(Math.min(1, -dot(m.u, s.u))) * D; };
    let a = mid - 0.3, b = mid + 0.3; for (let k = 0; k < 60; k++) { const m1 = a + (b - a) / 3, m2 = b - (b - a) / 3; if (sepAt(m1) < sepAt(m2)) b = m2; else a = m1; }
    const tm = (a + b) / 2, jd = ttOf(jdUTof(tm)), mo = apparent('moon', jd), su = apparent('sun', jd), dMk = mo.dist * AU, dSk = su.dist * AU;
    const pM = Math.asin(RE_KM / dMk) * D, pS = Math.asin(RE_KM / dSk) * D, sS = Math.asin(696000 / dSk) * D, sM = Math.asin(1737.4 / dMk) * D, ru = 1.02 * (pM + pS - sS), d = sepAt(tm);
    out(`  lunar: text middle ${ist(mid)}, magnitude ${e.magnitude.toFixed(4)} (covered ${e.channa.toFixed(2)}′ of the ${e.grahyaDisc.toFixed(2)}′ disc; shadow ${e.grahakaDisc.toFixed(2)}′) | NASA greatest ${ist(tm)}, umbral magnitude ${((ru + sM - d) / (2 * sM)).toFixed(4)} (shadow ${(2 * ru * 60).toFixed(2)}′, disc ${(2 * sM * 60).toFixed(2)}′, Moon ${(d * 60).toFixed(2)}′ from the axis)`);
  } else {
    // NASA at the site: topocentric Sun and Moon (true equator of date), nearest approach, magnitude = covered part of the Sun's diameter
    const topo = (b, x) => { const jdU = jdUTof(x), jd = ttOf(jdU), n = nasa(b, jd), H = (EO.gastDeg(jdU, (jd - J2000) / 36525) + LON - n.ra) / D, dk = n.dist * AU, rho = RE_KM / dk;
      const v = [Math.cos(n.dec / D) * Math.cos(H), Math.cos(n.dec / D) * Math.sin(H), Math.sin(n.dec / D)], o = [rho * Math.cos(LAT / D), 0, rho * Math.sin(LAT / D)], q = sub(v, o); return { u: unit(q), dk: nrm(q) * dk }; };
    const sep = (x) => { const m = topo('moon', x), s = topo('sun', x); return Math.acos(Math.min(1, dot(m.u, s.u))) * D; };
    let a = mid - 0.3, b = mid + 0.3; for (let k = 0; k < 60; k++) { const m1 = a + (b - a) / 3, m2 = b - (b - a) / 3; if (sep(m1) < sep(m2)) b = m2; else a = m1; }
    const tm = (a + b) / 2, m = topo('moon', tm), s = topo('sun', tm), sM = Math.asin(1737.4 / m.dk) * D, sS = Math.asin(696000 / s.dk) * D, d = sep(tm), mag = (sS + sM - d) / (2 * sS);
    out(`  solar: text middle ${ist(mid)}, magnitude ${(e.magnitude ?? 0).toFixed(4)}${e.possible === false ? ' (not seen here)' : ''} | NASA at Ujjayinī nearest ${ist(tm)}, magnitude ${mag > 0 ? mag.toFixed(4) : 'none (' + (d * 60).toFixed(1) + '′ apart)'}`);
  }
}

// ── ADHYĀYA 7 ───────────────────────────────────────────────────────────────────────────────────────────────────────
out('\n══ 7  GRAHAYUTI (the next conjunctions in longitude, 7.4) ══');
const cj = Gr.conjunctions(t, t + 90, { bodies: ['moon', ...Gr.NAMES] }).slice(0, 8);
for (const c of cj) {
  const f = (x) => w(nasaAtT(c.a, x).sid - nasaAtT(c.b, x).sid), span = c.a === 'moon' ? 3 : 60, stp = c.a === 'moon' ? 0.25 : 1;
  let tn = null; for (let x = c.t - span; x < c.t + span; x += stp) if (Math.sign(f(x)) !== Math.sign(f(x + stp)) && Math.abs(f(x)) < 30) { const r_ = bisect(f, x, x + stp, 40); if (tn === null || Math.abs(r_ - c.t) < Math.abs(tn - c.t)) tn = r_; }
  out(`  ${(NM[c.a] || c.a).padEnd(8)} – ${(NM[c.b] || c.b).padEnd(8)} text ${ist(c.t)} at ${dms(c.longitude)} (${c.name}, ${(c.separation).toFixed(1)}′ apart in latitude) | NASA ${tn ? ist(tn) + ' (Δ ' + ((c.t - tn) * 24).toFixed(2) + ' h)' : 'none within ' + span + ' days'}`);
}

// ── ADHYĀYA 8 ───────────────────────────────────────────────────────────────────────────────────────────────────────
out('\n══ 8  BHAGRAHAYUTI: the yogatārās (8.2-8.9) and which a graha now stands nearest ══');
const stars = Dr.starsOf(corpus);
for (const k of Object.keys(NM)) {
  const l = TXT[k].lon; let best = null; for (const s of stars) { const d = Math.abs(w(l - s.dhruvaka)); if (!best || d < best.d) best = { s, d }; }
  out(`  ${NM[k].padEnd(8)} ${dms(l)} — nearest yogatārā ${best.s.name} (dhruvaka ${dms(best.s.dhruvaka)}, vikṣepa ${best.s.vikshepa}°): ${best.d.toFixed(2)}° away`);
}

// ── ADHYĀYA 9 ───────────────────────────────────────────────────────────────────────────────────────────────────────
out('\n══ 9  UDAYĀSTA (heliacal rising/setting by the kālāṃśa, 9.2-9.11) — the text\'s places and NASA\'s, the same rule ══');
for (const pl of ['mercury', 'venus', 'mars', 'jupiter', 'saturn']) {
  const txt = (x) => { const s = Gr.bodyState(x, pl); return { lambda: s.longitude, latArcmin: s.latitude, bhukti: s.motion }; };
  const nas = (x) => { const a = nasaAtT(pl, x); return { lambda: a.sid, latArcmin: a.lat * 60, bhukti: w(nasaAtT(pl, x + 0.5).sid - nasaAtT(pl, x - 0.5).sid) * 60 }; };
  try {
    const ev = (f) => { const r_ = Dr.planetPhenomena(f, t - 30, t + 330, UJ, { planet: pl }); const L_ = (r_.events || r_).slice(0, 3); return L_.length ? L_.map((x) => `${x.side || ''} ${x.kind} ${ist(x.t ?? x.first?.t ?? x.N).slice(0, 10)}`) : ['none in the window (−30 … +330 days)']; };
    out(`  ${NM[pl].padEnd(8)} text: ${ev(txt).join('; ')}\n           NASA: ${ev(nas).join('; ')}`);
  } catch (e) { out(`  ${NM[pl]}: ${e.message.slice(0, 160)}`); }
}

// ── ADHYĀYA 10 ──────────────────────────────────────────────────────────────────────────────────────────────────────
out('\n══ 10  CANDRA: the bright part (10.9, 10.15) ══');
{ const il = Dr.illumination(sph.sun, sph.moon, { method: 'text' }), ex = Dr.illumination(sph.sun, sph.moon, { moonLatArcmin: sph.moonLatArcmin }), jd = jdNowTT, rM = sub(pos('moon', jd), pos('earth', jd)), rS = sub(pos('sun', jd), pos('earth', jd)), ci = dot(unit(sub(rS, rM)), unit(scl(rM, -1)));
  out(`  text: ${il.suklaTwelfths.toFixed(3)} twelfths bright (${(il.fraction * 100).toFixed(2)}%, ${il.half} pakṣa; linear in the elongation, by the words) | exact (1 − cos ψ)/2 ${(ex.fraction * 100).toFixed(2)}% | NASA illuminated fraction ${((1 + ci) / 2 * 100).toFixed(2)}% (phase angle ${(Math.acos(ci) * D).toFixed(2)}°)`); }

// ── ADHYĀYA 11 ──────────────────────────────────────────────────────────────────────────────────────────────────────
out('\n══ 11  PĀTA: Vyatīpāta and Vaidhṛta (equal declinations, 11.1-11.19) ══');
for (const p of Mu.patas(t, t + 45).sort((a, b) => a.middle - b.middle).slice(0, 4)) {
  const f = (x) => Math.abs(nasaAtT('moon', x).dec) - Math.abs(nasaAtT('sun', x).dec);
  let tn = null, best = 9; for (let x = p.middle - 1; x < p.middle + 1; x += 0.05) if (Math.sign(f(x)) !== Math.sign(f(x + 0.05))) { const r_ = bisect(f, x, x + 0.05, 40); if (Math.abs(r_ - p.middle) < best) { best = Math.abs(r_ - p.middle); tn = r_; } }
  out(`  ${p.kind.padEnd(18)} text ${ist(p.middle)} | NASA equal declinations ${tn ? ist(tn) + ' (Δ ' + ((p.middle - tn) * 24).toFixed(2) + ' h)' : 'none within a day'}`);
}

// ── ADHYĀYA 12 ──────────────────────────────────────────────────────────────────────────────────────────────────────
out('\n══ 12  BHŪGOLA: the kakṣyās (12.80-12.90) and the distances ══');
{ const K = { Candra: 324000, Budha: 1043209, Śukra: 2664637, Sūrya: 4331500, Maṅgala: 8146909, Guru: 51375764, Śani: 127668255 }, sky = 324000n * 57753336000n;
  out(`  orbits (yojanas): ${Object.entries(K).map(([k, v]) => `${k} ${v.toLocaleString('en')}`).join(', ')}; the sky's ${sky.toLocaleString('en')} = 324,000 × 57,753,336,000 (the Moon's orbit × its kalpa revolutions)`);
  out(`  linear motion of every graha: ${(324000 * 57753336 / 1577917828).toFixed(4)} yojanas a civil day | Earth: diameter 1,600, circumference √10 × 1,600 = ${(Math.sqrt(10) * 1600).toFixed(2)} yojanas`);
  const gm = GE.computeSpashtaGrahaSS('moon', t), gs = GE.computeSpashtaGrahaSS('sun', t);
  const er = (y) => y / (2 * Math.PI) / 800;                          // the kakṣyā (a circumference) × karṇa/R → a radius, in Earth radii
  out(`  distance now in Earth radii (kakṣyā ÷ 2π × karṇa ÷ R; Earth's radius 800 yojanas): Candra text ${er(gm.distanceYojanas).toFixed(3)} | NASA ${(nasaAtT('moon', t).dist * AU / RE_KM).toFixed(3)} ;  Sūrya text ${er(gs.distanceYojanas).toFixed(1)} | NASA ${(nasaAtT('sun', t).dist * AU / RE_KM).toFixed(1)}`); }

// ── ADHYĀYA 13 ──────────────────────────────────────────────────────────────────────────────────────────────────────
out('\n══ 13  YANTRA: the ghaṭī-yantra (13.23) ══');
out(`  the copper bowl sinks 60 times a turn (a nākṣatra day): 1 ghaṭikā = N/60 = ${N_DAY / 60n} sp ≈ 23.93 civil min; 1 pala = ${N_DAY / 3600n} sp; 1 vipala = ${N_DAY / 216000n} sp`);

// ── ADHYĀYA 14 ──────────────────────────────────────────────────────────────────────────────────────────────────────
out('\n══ 14  MĀNA: the nine measures (14.1-14.2) in spandas of the turn (exact; a civil day = N·R/S) ══');
{ const C_ = 1577917828n, Y = 4320000n, Mn = 53433336n, Sd = 1582237828n, J = 364220n;
  const q = (num, den) => { const g = ((a, b) => { while (b) [a, b] = [b, a % b]; return a; })(num, den); const n = num / g, d = den / g; return d === 1n ? `${n} (whole)` : `${n}/${d} = ${(Number(n) / Number(d)).toFixed(3)}`; };
  const rows = [['Brāhma (kalpa)', C_ * 1000n * N_DAY, 1n], ['Prājāpatya (manvantara, 71 yugas)', C_ * 71n * N_DAY, 1n], ['Daiva (divine day = 1 solar year)', C_ * N_DAY, Y], ['Divya year (360 solar years)', C_ * 360n * N_DAY, Y],
    ['Saura (solar year)', C_ * N_DAY, Y], ['Bārhaspatya (Guru through a sign)', C_ * N_DAY, 12n * J], ['Paitrya (lunar month)', C_ * N_DAY, Mn], ['Cāndra (tithi)', C_ * N_DAY, 30n * Mn], ['Sāvana (civil day)', N_DAY, 1n], ['Nākṣatra (star day)', C_ * N_DAY, Sd]];
  for (const [n, a, b] of rows) out(`  ${n.padEnd(36)} ${q(a * Sd, b * C_)} sp`); }   // civil days × R/S: spandas of the turn (D1c)
out('\n  (the solar year is a whole number of spandas of the turn: N·R/Y = 151,875 × 1,582,237,828 = ' + (151875n * 1582237828n).toString() + ')');
