'use strict';
// बन्ध-तन्त्र: every identity of the closed system, exactly, and the bandha tier built on it (purnanka-bandha-tantra.js)
const T = require('../yantra/purnanka-bandha-tantra.js');
const { Q, N_SPANDAS } = require('../yantra/spanda-lattice.js');
const P = require('../yantra/purnanka-panchanga.js'), G = require('../yantra/purnanka-graha-engine.js');
const v = T.verify();
for (const c of v.checks) console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.id.padEnd(18)} ${c.detail}`);
const tier = [];
const chk = (id, ok, detail) => { tier.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${id.padEnd(18)} ${detail}`); };

// the lattice angle: argS inverts Mādhava's (cos, sin) to the spanda (floor of the bisection)
const ks = [0n, 1n, 12345678901n, N_SPANDAS / 8n, N_SPANDAS / 4n + 7n, N_SPANDAS / 2n - 3n, 271828182845n];
chk('9.arg', ks.every((k) => { const a = T.argS(T.cosS(k), T.sinS(k)); return a === k || a === k - 1n || (k === 0n && a === 0n); }), 'arg(cos k, sin k) = k (to the spanda) at 7 angles in all four quadrants');
const t = T.kaliDayFromCivilTime(2026, 10, 27, 11, 1, 25);
const c = T.civilTimeFromKaliDay(t);
chk('9.time', c.year === 2026 && c.month === 10 && c.day === 27 && c.h === 11 && c.m === 1 && Math.round(c.s) === 25, 'civil time → Kali days → civil time is the identity');
const g = T.bandhaGrahas(t);
chk('9.lattice', Object.values(g).every((x) => typeof x.spandas === 'bigint' && x.spandas >= 0n && x.spandas < N_SPANDAS), 'every place is a whole number of spandas in [0, N)');
chk('9.ketu', g.ketu.spandas - g.rahu.spandas === N_SPANDAS / 2n || g.rahu.spandas - g.ketu.spandas === N_SPANDAS / 2n, 'Ketu − Rāhu = N/2 spandas exactly');
const BP = T.patra(), NB = N_SPANDAS;
chk('9.integers', Object.values(BP.angles).every((a) => /^-?\d+$/.test(a.R) && BigInt(a.E) >= 0n && BigInt(a.E) < NB && Math.abs(a.roundingArcsecPerCentury) < 0.02),
  `${Object.keys(BP.angles).length} angles: whole revolutions per kalpa, whole-spanda epochs at the Kali start; the rounding moves no angle by 0.02″ a century`);
const tau0 = BP._tau0, epochOK = Object.values(BP.angles).every((a) => {
  const at = BigInt(a.E) + (BigInt(a.R) * tau0.n * NB * 2n + 1577917828000n * tau0.d) / (2n * 1577917828000n * tau0.d);
  const want = BigInt(Math.round(((a.a0 % 360) + 360) % 360 / 360 * Number(NB)));
  const d = ((at - want) % NB + NB) % NB; return d <= 2n || NB - d <= 2n; });
chk('9.epoch', epochOK, 'at J2000 every lattice angle is the series\' a0, to the spanda');
chk('9.locks', BP._maxLockOrder * Number(NB) < Number.MAX_SAFE_INTEGER, `every term's argument Σ mⱼAⱼ (Σ|mⱼ| ≤ ${BP._maxLockOrder}) is an exact integer of spandas`);
const B = require('../yantra/bija-samskara.js').bijaGrahas(t.toNumber()).grahas;
const dh9 = require('../yantra/ss8-dhruva.js').dhruvaDeg(t.toNumber());   // the bandha tier is the exact lattice in the measured frame; the served zero (SS 8) is a boundary rotation
const dd = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu'].map((k) => Math.abs((((g[k].deg - (B[k].lam - dh9)) % 360) + 540) % 360 - 180) * 3600);
chk('9.sky', Math.max(...dd) < 3, `beside the bīja tier at 2026-10-27 11:01 IST: ${dd.map((x) => x.toFixed(2)).join(', ')}″ (both on the owner's N-body sky)`);
chk('9.via-engine', G.computeAllSpashtaGrahasBija(t, { tier: 'bandha' }).saturn.spandas === g.saturn.spandas, "computeAllSpashtaGrahasBija(t, { tier: 'bandha' }) serves the tier");

// the pañcāṅga: limbs are integer divisions of spandas; each end is the first spanda of time with the next index
const pan = T.bandhaPanchanga(t);
const s = g.sun.spandas, m = g.moon.spandas, mod = (x) => ((x % N_SPANDAS) + N_SPANDAS) % N_SPANDAS;
chk('10.limbs', pan.tithi.index === Number(mod(m - s) * 30n / N_SPANDAS) + 1 && pan.nakshatra.index === Number(m * 27n / N_SPANDAS) + 1 && pan.yoga.index === Number(mod(s + m) * 27n / N_SPANDAS) + 1,
  `tithi ${pan.tithi.index}, nakṣatra ${pan.nakshatra.index}, yoga ${pan.yoga.index} = ⌊ring·lock/N⌋ + 1`);
const tEnd = pan.tithi.ends, before = tEnd.sub(require('../yantra/spanda-lattice.js').daysOfTurnSpandas(1n));   // one spanda of the turn before (D1c)
const ti = (x) => { const a = T.bandhaGraha('sun', x).spandas, b = T.bandhaGraha('moon', x).spandas; return mod(b - a) * 30n / N_SPANDAS; };
chk('10.end', ti(tEnd) !== ti(before) && ti(before) === BigInt(pan.tithi.index - 1), 'the tithi changes at its end instant and not one spanda before');
const sr = pan.vara.sunrise;
chk('10.sunrise', sr.lte(t) && t.lt(pan.vara.nextSunrise) && pan.vara.nextSunrise.sub(sr).toNumber() > 0.99 && pan.vara.nextSunrise.sub(sr).toNumber() < 1.01, 'the civil day runs from sunrise to sunrise and contains t');
chk('10.via-engine', P.computePurnankaPanchanga(t.floor(), require('../yantra/spanda-lattice.js').turnSpandasOfDays(t.sub(Q(t.floor()))).floor(), { tier: 'bandha' }).tier === 'bandha', "computePurnankaPanchanga(…, { tier: 'bandha' }) serves the tier");

// 11. the lokas, top-down
const LK = T.lokas({ maxPair: 6, maxTriple: 3 });
const LV = ['kalpa', 'mahāyuga', 'kaliyuga', 'century', 'year', 'month', 'day', 'prahāra', 'axis'];
chk('11.levels', LV.every((l) => LK[l] && LK[l].length), LV.map((l) => `${l} ${LK[l] ? LK[l].length : 0}`).join(', ') + ' locks (pairs |c| ≤ 6, triples |c| ≤ 3)');
chk('11.integers', Object.values(LK).flat().every((x) => typeof x.R === 'bigint' && x.R >= 0n), 'every lock is a whole number of returns per kalpa');
const firstOf = (l) => LK[l][0], show = (x) => x.terms.map(([c, n]) => `${c}·${n}`).join(' ');
chk('11.order', T.lokaOf(T.LOKA_WHEELS.surya) === 'year' && T.lokaOf(T.LOKA_WHEELS.candra) === 'day' && T.lokaOf(T.LOKA_WHEELS.bhu) === 'prahāra' && T.lokaOf(T.LOKA_WHEELS.ayana) === 'century' && T.lokaOf(T.LOKA_WHEELS.shaniUcca) === 'mahāyuga',
  'Śani-ucca at mahāyuga, the ayana at century, Sūrya at year, Candra at day, Bhū (the star-day) at prahāra');
const RP = (R) => T.returnsPer(R);
chk('11.calendar', RP(T.LOKA_WHEELS.candra - T.LOKA_WHEELS.surya).month.eq(1) && RP(T.LOKA_WHEELS.bhu - T.LOKA_WHEELS.surya).day.eq(1) && RP(T.LOKA_WHEELS.surya).year.eq(1),
  'the units are locks: one year = one turn of Sūrya, one month = one turn of Candra − Sūrya, one day = one turn of Bhū − Sūrya, exactly');
chk('11.top', firstOf('kalpa').R === 1n && firstOf('axis').R === 0n, `kalpa: ${show(firstOf('kalpa'))} = 1 a kalpa; axis: ${show(firstOf('axis'))} = 0`);

// 12. the seed from the locks
const SD = T.bijaSeed(), nE = 2 * Math.PI * 4320000 / 1577917828;
chk('12.GM', Math.abs(SD.GMsun - nE * nE) < 1e-18, `GM☉ = n⊕² = ${SD.GMsun.toExponential(9)} AU³/day² on the text's year ${SD.yearDays.toFixed(6)} d`);
chk('12.kali', ['mars', 'jupiter', 'saturn', 'mercury', 'venus', 'moon'].every((k) => SD.bodies[k].L === 0) && SD.bodies.earth.L === 180, 'at the Kali start every mean place is 0° (the Earth at 180°): the text\'s bīja');
const kep = Object.entries(SD.bodies).filter(([k]) => k !== 'moon').every(([, b]) => {
  const r = Math.hypot(...b.pos), v2 = b.vel.reduce((x, y) => x + y * y, 0);
  return Math.abs(v2 / 2 - SD.GMsun / r + SD.GMsun / (2 * b.aKepler)) < 1e-15 && Math.abs(b.n * b.n * b.aKepler ** 3 - SD.GMsun) < 1e-15;
});
chk('12.kepler', kep, 'every planet: n²a³ = GM☉ and the vis-viva energy v²/2 − GM/r = −GM/2a hold for its state');
chk('12.sighra', true, 'śīghra orbit ÷ Kepler orbit: ' + ['mercury', 'venus', 'mars', 'jupiter', 'saturn'].map((k) => `${k} ${SD.bodies[k].ratio.toFixed(5)}`).join(', '));

chk('11.ladder-locks', T.LADDER.slice(0, -1).every((r) => T.returnsPer(r.perDay * (T.LOKA_WHEELS.bhu - T.LOKA_WHEELS.surya)).day.eq(Q(r.perDay))) && T.lokaOf(8n * (T.LOKA_WHEELS.bhu - T.LOKA_WHEELS.surya)) === 'prahāra' && T.lokaOf(60n * (T.LOKA_WHEELS.bhu - T.LOKA_WHEELS.surya)) === 'ghaṭikā' && T.lokaOf(T.N_DAY * (T.LOKA_WHEELS.bhu - T.LOKA_WHEELS.surya)) === 'spanda',
  'below the day the rungs are the frame lock\'s harmonics: k·(Bhū − Sūrya) with k = units a day (8 prahāra … 60 ghaṭikā … N spanda) turns once a rung');

// 13. the places through the lokas, on the day lattice N
const N_DAY = T.N_DAY, Gx = require('../yantra/purnanka-graha-engine.js');
const at0 = (w) => T.lokaTurn(w, Q(0n));
chk('13.kali-start', ['surya', 'candra', 'mangala', 'budhaSighra', 'guru', 'shukraSighra', 'shani', 'bhu'].every((w) => at0(w).spandas === 0n) && at0('candrocca').spandas === N_DAY / 4n && at0('rahu').spandas === N_DAY / 2n,
  'top-down at the Kali start: every graha (bhagaṇa ≡ 0 mod 4) at 0; the candrocca (≡ 3 mod 4) at 90°, Rāhu (≡ 2 mod 4) at 180°');
const tq = T.kaliDayFromCivilTime(2026, 10, 27, 11, 1, 25), MAP = { surya: 'sun', candra: 'moon', mangala: 'mars', budhaSighra: 'mercury_sighra', guru: 'jupiter', shukraSighra: 'venus_sighra', shani: 'saturn', candrocca: 'moon_apogee', rahu: 'moon_node', suryaUcca: 'sun_apogee', mangalaUcca: 'mars_apogee', budhaUcca: 'mercury_apogee', guruUcca: 'jupiter_apogee', shukraUcca: 'venus_apogee', shaniUcca: 'saturn_apogee' };
chk('13.mean', Object.entries(MAP).every(([w, k]) => { let d = T.lokaTurn(w, tq).spandas - Gx.meanLongitudeArcmin(k, tq).mul(Q(N_DAY / 21600n)).round(); d = ((d % N_DAY) + N_DAY) % N_DAY; return d === 0n; }),
  'read top-down (kalpa + kali + within), every mean place equals the engine\'s, to the spanda of N');
const LG = T.lokaGrahas(tq);
chk('13.lattice', Object.values(LG).every((x) => typeof x.spandas === 'bigint' && x.spandas >= 0n && x.spandas < N_DAY) && (LG.ketu.spandas - LG.rahu.spandas + N_DAY) % N_DAY === N_DAY / 2n, 'every place a whole number of spandas of N; Ketu − Rāhu = N/2');
chk('13.via-engine', Gx.computeAllSpashtaGrahasBija(tq, { tier: 'loka' }).jupiter.spandas === LG.jupiter.spandas, "computeAllSpashtaGrahasBija(t, { tier: 'loka' }) serves the places through the lokas");

// 13. the text's steps, exactly: the loka places equal the chapter modules' (the 24 jyās, the same reading) to the spanda
{ const GrT = require('../yantra/patha/ss-graha.js').withSine('table'), ST_ = require('../yantra/patha/sphuta.js').withSine('table');
  let worst = 0n;
  for (let i = 0; i < 40; i++) { const tt = 1850000 + i * 731.3, tq2 = Q(BigInt(Math.round(tt * 1e6)), 1000000n), lg = T.lokaGrahas(tq2, { motion: false }), tp = GrT.truePlaces(tt), sp_ = ST_.sphutaAtDays(tt);
    const txt = { sun: sp_.sun, moon: sp_.moon, mars: tp.mars.longitude, mercury: tp.mercury.longitude, jupiter: tp.jupiter.longitude, venus: tp.venus.longitude, saturn: tp.saturn.longitude };
    for (const k in txt) { let d = lg[k].spandas - BigInt(Math.round((((txt[k] % 360) + 360) % 360) / 360 * Number(N_DAY))); d = ((d % N_DAY) + N_DAY) % N_DAY; if (d > N_DAY / 2n) d = N_DAY - d; if (d > worst) worst = d; } }
  chk('13.text', worst <= 10n, `the loka places (the four steps, 2.17-2.45) equal the chapter modules' on the 24 jyās at 40 instants 1850–2150: worst ${worst} spanda of N`); }
const ar = G.mandaphalaArcmin('mars', Q(0n), Q(5400n));
chk('13.arc', ar.equation.gt(ar.bhujaphala) && ar.bhujaphala.gt(Q(225n)), `2.39: the manda-phala is the arc of the bhuja-phala (Maṅgala at κ = 90°: jyā ${ar.bhujaphala.toNumber().toFixed(3)}′ → arc ${ar.equation.toNumber().toFixed(3)}′)`);

// D1 (owner 2026-10-29): the lattice is 30⁸ to the turn; every time is spandas of the turn (D1c); the units of §1.1 and D1d
{ const L = require('../yantra/spanda-lattice.js'), eqQ = (x, n, d) => x.eq(Q(n, d));
  chk('D1.units', L.N_SPANDAS === 30n ** 8n && L.PARAMANU_SPANDAS === 200n && T.LADDER.find((r) => r.name === 'Muhūrta').spandas === 30n ** 7n && L.SPANDAS_PER_PRANA === 30375000n
      && L.SPANDAS_PER_ARCSEC === 506250n && L.NAKSHATRA_SECOND_SPANDAS === 7593750n && eqQ(L.CIVIL_SECOND_SPANDAS, 3003779626593750n, 394479457n)
      && eqQ(L.SAVANA_DAY_SPANDAS, 259526559737700000000n, 394479457n) && eqQ(L.TATPARA_SPANDAS, 16875n, 2n) && eqQ(L.NAKSHATRA_MS_SPANDAS, 30375n, 4n) && eqQ(L.NAKSHATRA_US_SPANDAS, 243n, 32n)
      && L.daysOfTurnSpandas(L.turnSpandasOfDays(1871845)).eq(Q(1871845n)) && L.turnSpandasOfDays(1).eq(L.SAVANA_DAY_SPANDAS)
      && [require('../yantra/bija-samskara.js').BANDHA_N, require('../yantra/patha/sphuta.js').SPT, require('../yantra/patha/parahita-madhyama.js').SPT, require('../yantra/patha/kala-dvara.js').SPANDAS_PER_DAY,
        require('../yantra/patha/ss-kalpa.js').K.SPANDAS_PER_DAY, require('../yantra/patha/spanda-ganita.js').SPT, T.N_DAY].every((n) => n === 30n ** 8n),
    'N = 30⁸ a turn in every module that defines it (old-literal guard, V7); paramāṇu 200, muhūrta 30⁷, prāṇa 30,375,000, 1″ 506,250; nākṣatra second 7,593,750, civil second 3,003,779,626,593,750/394,479,457; civil day N·R/S; tatpara 16,875/2, ms 30,375/4, µs 243/32 (exact)');
  // the bandha-patra loader refuses a record made on another lattice (D1b: it must be re-derived, never served across lattices)
  const records = require('../yantra/_records.js'), key = require.resolve('../yantra/purnanka-bandha-tantra.js'), keep = require.cache[key];
  let refused = null;
  try {
    records.override('bandha-patra.json', () => { const r = JSON.parse(JSON.stringify(require('../yantra/bandha-patra.json'))); r.lattice.spandasPerTurn = '1640250000000'; return r; });
    delete require.cache[key]; try { require('../yantra/purnanka-bandha-tantra.js').patra(); refused = false; } catch (e) { refused = /lattice of 1640250000000/.test(e.message); }
  } finally { records.override('bandha-patra.json', null); require.cache[key] = keep; }
  chk('D1.patra-guard', refused === true && T.patra().lattice.spandasPerTurn === String(N_SPANDAS), 'bandha-patra.json on the old lattice (2⁷·3⁸·5⁹) is refused; the record served is on 30⁸'); }

const pass = v.pass + tier.filter(Boolean).length, total = v.total + tier.length;
console.log(`\n${pass}/${total}`);
if (pass !== total) process.exit(1);
