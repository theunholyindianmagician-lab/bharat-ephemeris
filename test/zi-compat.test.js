'use strict';
/**
 * test/zi-compat.test.js — Spanda Observatory's door (spanda/zi-compat.js): the surface its 19 page assets call, the lattice
 * identities, the clock round-trip, the served places against the engine's own web door at two instants, and the frame rulings
 * (owner D23a(2), D23b, 2026-11-14): the frame chooses the ayanāṃśa only — a graha's place is the served one in every frame.
 * pramāṇa: गणित (identities) · पाठ (SS 1.11-1.12: a prāṇa is one kalā of the turn) · दृक् (the two instants are the same
 * numbers the web door serves; nothing here is a prediction, D11) · स्वामी-परम्परा (the frame rulings D23a, D23b).
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { isDeepStrictEqual } = require('node:util');
const { ZI, AM, ENGINE } = require('../spanda/zi-compat.js');
const W = require('../yantra/web.js');

// every ZI.* name grep found in src-v9 (19 assets + template), 2026-10-30
const ZI_NAMES = ['mod', 'N', 'NM', 'fromMs', 'bhoga', 'AMSA', 'RASI', 'toMs', 'ganana', 'sdiff', 'fromDeg', 'idiv', 'arcText', 'ayanamsa', 'Y', 'kalaRupa', 'grahaAt', 'toDeg', 'desa',
  'PRANA', 'NAK', 'GHATI', 'jya', 'grahaGati', 'KALA', 'YV', 'VIKALA', 'S', 'sunMean', 'paridhi', 'TITHI', 'JT', 'GR', 'varga', 'sighraPhala', 'mandaPhala', 'lagnaSpec', 'koti', 'gochara',
  'ashtakavarga', 'VARGA_N', 'R', 'PADA', 'KARANA', 'DASHA'];
const AM_NAMES = ['at', 'drikShape', 'lunarEclipse', 'solarEclipse', 'sunPair'];
const ROHTAK = { ms: Date.UTC(1993, 0, 13, 15, 30), lat: 28.8955, lon: 76.6066 };     // the D11 check's chart: 1993-01-13 21:00 IST
const UJJAIN = { ms: Date.UTC(2026, 9, 30, 6, 30), lat: require('../yantra/meridian.js').UJJAYINI_LAT_DEG, lon: require('../yantra/meridian.js').MERIDIAN_DEG };   // the site (meridian.js)
const jdOf = (ms) => ms / 86400000 + 2440587.5;
const deg = (sp) => ZI.toDeg(sp);
const BODY = { surya: 'sun', chandra: 'moon', mangala: 'mars', budha: 'mercury', guru: 'jupiter', shukra: 'venus', shani: 'saturn', rahu: 'rahu', ketu: 'ketu' };
const wrap = (x) => ((x % 360) + 540) % 360 - 180, m360 = (x) => ((x % 360) + 360) % 360;
/** run fn in frame f, then put the frame back as it was (the module is shared by every test of this file) */
const withFrame = (f, fn) => { const was = ZI.frame; ZI.frame = f; try { return fn(); } finally { ZI.frame = was; } };
const FRAME_IDS = ['udaya-bija', 'patha'];

test('surface: every ZI.* and AM.* name the page assets call is there', () => {
  for (const n of ZI_NAMES) assert.ok(n in ZI, `ZI.${n}`);
  for (const n of AM_NAMES) assert.equal(typeof AM[n], 'function', `AM.${n}`);
  assert.equal(typeof ZI.sunMean, 'function'); ZI.sunMean = null; assert.equal(typeof ZI.sunMean, 'function', 'the hook falls back to the engine');
  assert.ok(ENGINE.disclaimer && ENGINE.disclaimer.hi && ENGINE.disclaimer.en, 'D11 rides on the door');
});

test('lattice (D1): N = 30⁸ per turn; 1 prāṇa = 1 kalā = N/21600; a degree, a ghaṭī and a vikalā are whole spandas', () => {
  assert.equal(ZI.N, 30n ** 8n);
  assert.equal(ZI.PRANA, ZI.KALA); assert.equal(ZI.KALA, ZI.N / 21600n); assert.equal(ZI.VIKALA, 506250n);
  assert.equal(ZI.AMSA, 1822500000n); assert.equal(ZI.GHATI * 60n, ZI.N); assert.equal(ZI.RASI * 12n, ZI.N); assert.equal(ZI.NAK * 27n, ZI.N); assert.equal(ZI.PADA * 108n, ZI.N);
  assert.equal(ZI.Y, 1582237828n, 'Y is the turns in a mahāyuga (SS 1.34)'); assert.equal(ZI.SAVANA, 1577917828n); assert.equal(ZI.YV, 4320000n);
  assert.equal(ZI.fromDeg(360), ZI.N); assert.equal(ZI.mod(ZI.N + 5n), 5n); assert.equal(ZI.sdiff(5n, ZI.N - 5n), 10n);
});

test('clock (D1c): ms → T → ms within 0.1 ms; the civil Kali day and the Kali years gone at 2026-10-30 12:00 IST', () => {
  for (const { ms } of [ROHTAK, UJJAIN]) { const T = ZI.fromMs(ms); assert.equal(typeof T, 'bigint'); assert.ok(Math.abs(ZI.toMs(T) - ms) < 0.1, `round trip ${ZI.toMs(T) - ms} ms`); }
  const T = ZI.fromMs(UJJAIN.ms);
  assert.equal(ZI.ahargana(T), 1872878n, 'the civil Kali day (ZI v9 gives the same day)');
  assert.equal(ZI.kaliYears(T), 5127n, 'Kali 5127 gata in 2026');
  const turns = ZI.idiv(T, ZI.N), days = ZI.ahargana(T);
  assert.ok(turns > days && turns - days > 5000n && turns - days < 5200n, `turns − civil days since the epoch ≈ 1/366 of the days (${turns - days})`);
  assert.ok(Math.abs(ZI.daysOfT(ZI.tOfDays(123456.789)) - 123456.789) < 1e-9);
});

test('frames (owner D23b(2), D23a(1)): udaya-bīja, the served A, is the default; pāṭha (SS 3.9-3.12 as written) is selectable; no third frame on the surface', () => {
  assert.equal(ZI.frame, 'udaya-bija', 'the default frame is the served one (D23b(2))'); assert.deepEqual(Object.keys(ZI.FRAMES), ['patha', 'udaya-bija']);
  const T = ZI.fromMs(UJJAIN.ms), jd = jdOf(UJJAIN.ms);
  assert.ok(Math.abs(deg(ZI.ayanamsa(T)) - W.ayanamsha(jd)) < 1e-7, 'the default A is the web door\'s served A'); assert.equal(ZI.ganana(UJJAIN).frame.id, 'udaya-bija');
  withFrame('patha', () => {
    assert.ok(Math.abs(deg(ZI.ayanamsa(T)) - W.ayanamshaText(jd)) < 1e-7, 'patha: the libration, the web door\'s pāṭha sibling');
    assert.ok(Math.abs(deg(ZI.ayanamsa(T)) - 22.9131) < 1e-3, 'the libration in 2026 (ZI v9: 22.91308°)');
  });
  assert.equal(ZI.ayanamsaServed, undefined); assert.equal(ZI.ayanamsaText, undefined);
  assert.throws(() => { ZI.frame = 'lahiri'; }, RangeError); assert.equal(ZI.frame, 'udaya-bija', 'a refused frame leaves the frame as it was');
});

test('places (owner D23a(2)): ZI.grahaAt and AM.at are the served places (the web door) in every frame to 1e-7°; the nodes on the crossing tracks; rates and the text steps are present', () => {
  for (const f of FRAME_IDS) withFrame(f, () => {
    for (const { ms } of [ROHTAK, UJJAIN]) {
      const T = ZI.fromMs(ms), g = ZI.grahaGati(T), e = W.grahas(jdOf(ms)), a = AM.at(ms);
      for (const [z, k] of Object.entries(BODY)) {
        assert.ok(Math.abs(wrap(deg(g[z].sp) - e[k].lon)) < 1e-7, `${f}: ${z} ${deg(g[z].sp)} vs the web door's ${e[k].lon}`);
        assert.equal(g[z].sp, a.sp[z], `AM.at ${z}`);
        assert.ok(Math.abs(deg(g[z].gati) - e[k].speed) < 1e-7, `${z} gati`);
        assert.equal(g[z].vakri, e[k].retrograde);
      }
      const sep = deg(ZI.sdiff(g.ketu.sp, g.rahu.sp)); assert.ok(Math.abs(Math.abs(sep) - 180) < 1 && Math.abs(Math.abs(Math.abs(sep) - 180) - Math.abs(e.rahuKetuSeparationMinus180Deg)) < 1e-6, `Ketu − Rāhu on the crossing tracks: ${sep}° (the door says 180 ${e.rahuKetuSeparationMinus180Deg >= 0 ? "+" : "−"} ${Math.abs(e.rahuKetuSeparationMinus180Deg)})`);
      for (const z of ['mangala', 'budha', 'guru', 'shukra', 'shani']) { assert.equal(typeof g[z].ucca, 'bigint'); assert.equal(typeof g[z].sighrocca, 'bigint'); assert.equal(typeof g[z].mp, 'bigint'); assert.equal(typeof g[z].sph, 'bigint'); assert.equal(ZI.mod(g[z].textSp + g[z].bija), g[z].sp, `${z}: text + bīja = served`); }
      assert.equal(typeof g.surya.ucca, 'bigint'); assert.equal(g.surya.mp, ZI.sdiff(g.surya.sp, g.surya.madhya));
      const sp = AM.sunPair(ms); assert.equal(BigInt(sp[0]), g.surya.sp); assert.equal(BigInt(sp[1]), g.surya.madhya);
    }
  });
});

test('frame invariance (owner D23a(2)): every graha place, mean place, ucca, bīja and AM name is the same spanda in both frames; only A moves', () => {
  for (const { ms, lat, lon } of [ROHTAK, UJJAIN]) {
    const T = ZI.fromMs(ms), jd = jdOf(ms);
    const read = () => { const g = ZI.grahaAt(T), d = AM.drikShape(ms), l = ZI.lambana(T, { lat, lon });
      return { graha: Object.fromEntries(Object.entries(g).map(([z, o]) => [z, { sp: o.sp, madhya: o.madhya, ucca: o.ucca, bija: o.bija, textSp: o.textSp }])), lite: ZI.grahaAt.lite(T), sunMean: ZI.sunMean(T),
        at: AM.at(ms).sp, sunPair: AM.sunPair(ms), drik: Object.fromEntries(Object.entries(d).filter(([, v]) => v && v.degrees !== undefined).map(([k, v]) => [k, v.degrees])),
        lambana: { sp: l.sp, geo: l.geo.sp, lambana: l.lambana, nati: l.nati }, A: ZI.ayanamsa(T) }; };
    const u = withFrame('udaya-bija', read), p = withFrame('patha', read), dA = deg(ZI.sdiff(u.A, p.A));
    delete u.A; delete p.A;
    assert.deepEqual(p, u, 'every place is the same spanda in both frames (the frame chooses A, never a graha\'s place)');
    assert.ok(isDeepStrictEqual(p, u) && Math.abs(dA - (W.ayanamsha(jd) - W.ayanamshaText(jd))) < 1e-7, `only A moves: the places stay and A_udaya-bija − A_patha = ${dA}°`);
  }
});

test('the lagna moves by the A gap, the grahas do not (owner D23b(1)): nirayaṇa lagna = the measured sky\'s sāyana lagna − A_frame', () => {
  for (const P of [ROHTAK, UJJAIN]) {
    const jd = jdOf(P.ms), L = W.lagna(jd, P.lat, P.lon), dA = W.ayanamsha(jd) - W.ayanamshaText(jd), Ap = W.ayanamshaText(jd);
    const u = withFrame('udaya-bija', () => ZI.ganana(P)), p = withFrame('patha', () => ZI.ganana(P));
    assert.ok(Math.abs(wrap(deg(u.lagna) - L.lagna)) < 1e-7 && Math.abs(wrap(deg(u.mc) - L.madhyaLagna)) < 1e-7, 'udaya-bija: the web door\'s lagna and MC');
    assert.ok(Math.abs(wrap(deg(p.lagna) - (L.sayanaLagna - Ap))) < 1e-7 && Math.abs(wrap(deg(p.mc) - (L.madhyaLagna + L.ayanamsha - Ap))) < 1e-7, 'patha: the same sāyana lagna and MC less A_patha');
    for (const z of Object.keys(BODY)) {
      const moved = wrap(wrap(deg(p.lagna) - deg(p.graha[z].sp)) - wrap(deg(u.lagna) - deg(u.graha[z].sp)));
      assert.ok(Math.abs(moved - dA) < 1e-7, `${z}: the lagna's distance from the graha moves by A_served − A_patha = ${dA}° (it moved ${moved}°)`);
    }
  }
});

test('the day in the frame (owner D23, D23b(1)): krānti, sunrise, noon, sunset, dinamāna and cara come from the Sun\'s sāyana place = served + A_frame; the served frame\'s day is the web door\'s', () => {
  const SSU = require('../yantra/patha/ss-udaya.js'), N = Number(ZI.N);
  for (const P of [ROHTAK, UJJAIN]) {
    const jd = jdOf(P.ms), site = { latitude: P.lat, deshantara: P.lon - W.MERIDIAN_DEG };
    const u = withFrame('udaya-bija', () => ZI.ganana(P)), p = withFrame('patha', () => ZI.ganana(P)), ah = Number(u.local.ahargana);   // one civil day: the frame never moves it
    const dayOf = (sp) => ah + Number(sp) / N - site.deshantara / 360;                 // spanda of the local civil day → the engine's civil day
    const krantiAt = (riseSp, aOf) => { const jr = W.jdOfDays(dayOf(riseSp)); return SSU.kranti(m360(W.grahas(jr).sun.lon + aOf(jr))); };   // the text's krānti of the Sun's sāyana place at the rise
    // each frame's day is the calendar's on that frame's A: udaya-bija the web door's own (to 1 ms); patha the web door's calendar
    // asked with A_patha (its opts.ayanamsha takes one A for the day, at local noon; ZI takes A_patha at each instant of the
    // iteration — they agree to 5 ms, measured ≤ 1.75 ms over a year at the site)
    const door = W.civilDay(jd, P.lat, P.lon), o = { ayanamsha: W.ayanamshaText(W.jdOfDays(ah + 0.5 - site.deshantara / 360)) };
    const off = (g, rise, set) => [(dayOf(g.local.sunrise) - rise) * 86400, (dayOf(g.local.sunset) - set) * 86400], offU = off(u, W.daysOfJd(door.sunriseJd), W.daysOfJd(door.sunsetJd)), offP = off(p, W.calendar.sunrise(ah, site, o), W.calendar.sunset(ah, site, o));
    assert.ok(offU.every((x) => Math.abs(x) < 1e-3) && offP.every((x) => Math.abs(x) < 5e-3), `sunrise and sunset on the frame's own A (udaya-bija ${offU.map((x) => x.toFixed(6))} s, patha ${offP.map((x) => x.toFixed(6))} s off)`);
    const krU = krantiAt(u.local.sunrise, W.ayanamsha), krP = krantiAt(p.local.sunrise, W.ayanamshaText);
    assert.ok(Math.abs(deg(u.local.kranti) - krU) < 1e-7 && Math.abs(deg(p.local.kranti) - krP) < 1e-7, `krānti of the served Sun + A_frame at the frame's sunrise (udaya-bija ${deg(u.local.kranti)} vs ${krU}, patha ${deg(p.local.kranti)} vs ${krP})`);
    const sec = (a, b) => Number(a - b) / N * 86400, moved = { rise: sec(p.local.sunrise, u.local.sunrise), noon: sec(p.local.noon, u.local.noon), set: sec(p.local.sunset, u.local.sunset), dina: sec(p.local.dinamana, u.local.dinamana), cara: sec(p.local.cara, u.local.cara), rahuKala: sec(p.panchanga.kala.rahu[0], u.panchanga.kala.rahu[0]) };
    assert.ok(Object.values(moved).every((x) => Math.abs(x) > 1) && Math.abs(deg(p.local.kranti) - deg(u.local.kranti)) > 0.1, `the frame moves the day: ${JSON.stringify(moved)} s, krānti ${deg(p.local.kranti) - deg(u.local.kranti)}°`);
  }
});

test('ganana at Rohtak, 1993-01-13 21:00 IST: the day, the limbs, the lagna, the bhāvas, the vargas, D11', () => {
  const g = ZI.ganana(ROHTAK), N = ZI.N;
  assert.equal(g.local.ahargana, 1860535n); assert.equal(g.ahargana, 1860535n);
  assert.ok(g.local.sunrise > 0n && g.local.sunrise < g.local.noon && g.local.noon < g.local.sunset && g.local.sunset < N, 'sunrise < noon < sunset within the civil day');
  assert.equal(g.local.dinamana + g.local.ratrimana, N);
  // the sunrise instant, back on the clock: within 60 s of the web door's sunrise for that civil day
  const riseMs = ZI.toMs(ZI.tOfDays(Number(g.local.ahargana) + Number(g.local.sunrise) / Number(N) - (ROHTAK.lon - W.MERIDIAN_DEG) / 360));
  const door = W.civilDay(jdOf(ROHTAK.ms), ROHTAK.lat, ROHTAK.lon);
  assert.ok(Math.abs(riseMs - (door.sunriseJd - 2440587.5) * 86400000) < 60000, `sunrise ${new Date(riseMs).toISOString()} vs door ${new Date((door.sunriseJd - 2440587.5) * 86400000).toISOString()}`);
  assert.ok(g.ishta.spanda >= 0n && g.ishta.spanda < N && g.ishta.hora >= 1 && g.ishta.hora <= 24 && g.ishta.nadi >= 1 && g.ishta.nadi <= 60);
  const p = g.panchanga;
  assert.equal(p.vara.nama, 'बुधवासरः', '1993-01-13 was a Wednesday');
  assert.equal(p.varsha.kali, 5093n); assert.equal(p.varsha.vikrama, 2049n); assert.equal(p.varsha.shaka, 1914n);
  assert.ok(p.tithi.kr >= 1 && p.tithi.kr <= 30 && typeof p.tithi.nama === 'string' && p.tithi.anta > g.T, 'tithi ends after now');
  assert.ok(p.nakshatra.anta > g.T && p.yoga.anta > g.T && p.karana.anta > g.T);
  assert.equal(p.masa.amanta, 'पौषः'); assert.equal(p.masa.adhika, false);
  assert.ok(p.masa.amaPrev < g.T && g.T < p.masa.amaNext);
  assert.ok(['उत्तरायणम्', 'दक्षिणायनम्'].includes(p.ayana) && typeof p.rtu === 'string' && p.muhurta.kr >= 1 && p.muhurta.kr <= 30);
  assert.ok(p.kala.rahu[0] < p.kala.rahu[1] && p.kala.abhijit[0] < g.local.noon && g.local.noon < p.kala.abhijit[1]);
  // lagna: the udaya-bīja lagna, one path with the web door (the default frame is the served one, D23b(2))
  const L = W.lagna(jdOf(ROHTAK.ms), ROHTAK.lat, ROHTAK.lon);
  assert.ok(Math.abs(deg(g.lagna) - L.lagna) < 1e-7 && Math.abs(deg(g.mc) - L.madhyaLagna) < 1e-7 && Math.abs(deg(g.ramc) - L.ramc) < 1e-7);
  assert.equal(g.bhava.madhya[0], g.lagna); assert.equal(g.bhava.madhya[9], g.mc); assert.equal(g.bhava.madhya.length, 12);
  assert.equal(Object.keys(g.vargas.surya).length, 16); assert.equal(g.ashtakavarga.sav.reduce((a, b) => a + b, 0), 337, 'BPHS 66: 337 bindus');
  assert.equal(typeof g.grahana.candra.sambhava, 'boolean');
  assert.ok(g.disclaimer && g.disclaimer.decision, 'D11');
  const n = ZI.ganana({ ...UJJAIN, natal: ROHTAK });
  assert.equal(n.dasha.levels.length, 5); assert.ok(n.dasha.levels[0].lord && n.gochara.surya !== undefined);
  assert.equal(n.natal.lagna, g.lagna);
});

test('the default observer (owner D23b(3)): ganana and its natal chart without a place stand at the site (meridian.js); Rohtak only when given', () => {
  const g = ZI.ganana({ ms: UJJAIN.ms });
  assert.equal(g.desa.latSp, ZI.fromDeg(UJJAIN.lat)); assert.equal(g.desa.lonSp, ZI.fromDeg(UJJAIN.lon));
  assert.equal(g, ZI.ganana(UJJAIN), 'the same gaṇanā as with the site given');
  const n = ZI.ganana.natal({ ms: ROHTAK.ms });
  assert.equal(n.lagna, ZI.ganana.natal({ ms: ROHTAK.ms, lat: UJJAIN.lat, lon: UJJAIN.lon }).lagna, 'a natal chart without a place: the site');
  assert.notEqual(n.lagna, ZI.ganana.natal(ROHTAK).lagna, 'Rohtak only when the caller gives it');
});

test('ganana memo: the same second at the same place is one gaṇanā', () => {
  const a = ZI.ganana(UJJAIN), b = ZI.ganana({ ...UJJAIN, ms: UJJAIN.ms + 1 });
  assert.equal(a, b);
  assert.notEqual(a, ZI.ganana({ ...UJJAIN, ms: UJJAIN.ms + 2000 }));
});

test('BUG-07 & BUG-15: cara in prāṇas (ud[0] === 1362n), BHU_PARIDHI_S = sqrt(25600000)*S, and palabhaOf/latitudeOfPalabha', () => {
  const M = require('../yantra/meridian.js');
  const d = ZI.desa(ZI.fromDeg(M.UJJAYINI_LAT_DEG), ZI.fromDeg(M.MERIDIAN_DEG));
  assert.deepEqual(d.caraPala, [51n, 41n, 17n]);
  assert.deepEqual(d.cara, [308n, 246n, 103n]);
  assert.deepEqual(d.caraPrana, [308n, 246n, 103n]);
  assert.equal(d.ud[0], 1362n);
  assert.ok(Math.abs(ZI.BHU_PARIDHI - Math.sqrt(25600000)) < 1e-9);
  assert.equal(ZI.BHU_PARIDHI_S, ZI.isqrt(25600000n * ZI.S * ZI.S));
  assert.ok(d.desantara.paridhi > 4651.5 && d.desantara.paridhi < 4651.7);
  const latSp = ZI.fromDeg(M.UJJAYINI_LAT_DEG);
  const p24 = 12 * Number(ZI.jya(latSp)) / Number(ZI.koti(latSp));
  const pUjj = ZI.palabhaOf(M.UJJAYINI_LAT_DEG);
  assert.ok(Math.abs(pUjj - p24) < 1e-9);
  assert.ok(Math.abs(ZI.latitudeOfPalabha(pUjj) - M.UJJAYINI_LAT_DEG) < 1e-9);
});

test('BUG-12: AM.solarEclipse preserves 3-arg SS 4 and handles 7/8-arg topocentric + horizon guard', () => {
  const M = require('../yantra/meridian.js');
  // 3-arg SS 4 geocentric compatibility
  const g3 = AM.solarEclipse(59.136, 790.58, 0);
  assert.equal(g3.isEclipse, true);
  assert.equal(g3.type, 'खण्डग्रास');

  // 7-arg below horizon: lagnaSayana = sunSayana + 270 -> Sun below horizon
  const below = AM.solarEclipse(
    { sidereal: 100, ayanamsha: 24 },
    { sidereal: 100, latitude: 0, ayanamsha: 24 },
    10,
    M.UJJAYINI_LAT_DEG,
    { ayanamsha: 24 },
    59.136,
    790.58
  );
  assert.equal(below.isGlobalEclipse, true);
  assert.equal(below.sunAboveHorizon, false);
  assert.equal(below.visibleLocally, false);
  assert.equal(below.isEclipse, false);
  assert.equal(below.type, 'न दृश्यते');

  // 7-arg above horizon + North vs South drkSigned / natiArcmin sign symmetry
  const north = AM.solarEclipse(
    { sidereal: 100, ayanamsha: 24 },
    { sidereal: 100, latitude: 0, ayanamsha: 24 },
    190,
    M.UJJAYINI_LAT_DEG,
    { ayanamsha: 24 },
    59.136,
    790.58
  );
  const south = AM.solarEclipse(
    { sidereal: 100, ayanamsha: 24 },
    { sidereal: 100, latitude: 0, ayanamsha: 24 },
    190,
    -M.UJJAYINI_LAT_DEG,
    { ayanamsha: 24 },
    59.136,
    790.58
  );
  assert.equal(north.sunAboveHorizon, true);
  assert.equal(north.isGlobalEclipse, true);
  assert.ok(Number.isFinite(north.lambanaGhati) && Number.isFinite(north.natiArcmin));
  assert.ok(north.natiArcmin !== 0 && south.natiArcmin !== 0);
  assert.ok(north.drkSigned > 0 && south.drkSigned < 0);
  assert.equal(Math.sign(north.natiArcmin), -Math.sign(south.natiArcmin));

  // KL.ecl signature (numeric moonLat + numeric palabha) and DU.altAz ms+lonDeg path
  const pUjj = ZI.palabhaOf(M.UJJAYINI_LAT_DEG);
  const klAbove = AM.solarEclipse(100, 100, 190, 0, pUjj, 59.136, 790.58, { ayanamsha: 24 });
  assert.equal(klAbove.sunAboveHorizon, true);
  assert.ok(Number.isFinite(klAbove.natiArcmin) && Math.abs(klAbove.natiArcmin - north.natiArcmin) < 1e-9);
  const klNoOpts = AM.solarEclipse(100, 100, 190, 0, pUjj, 59.136, 790.58);
  assert.equal(klNoOpts.sunAboveHorizon, true);
  assert.ok(Number.isFinite(klNoOpts.natiArcmin));

  const noonUjj = Date.UTC(2026, 9, 30, 6, 30);
  const gNoon = ZI.ganana({ ms: noonUjj, lat: M.UJJAYINI_LAT_DEG, lon: M.MERIDIAN_DEG });
  const altCheck = AM.solarEclipse(
    ZI.toDeg(gNoon.graha.surya.sp),
    ZI.toDeg(gNoon.graha.surya.sp),
    ZI.toDeg(gNoon.lagna),
    0,
    pUjj,
    59.136,
    790.58,
    { ms: noonUjj, lonDeg: M.MERIDIAN_DEG, latDeg: M.UJJAYINI_LAT_DEG }
  );
  assert.equal(altCheck.sunAboveHorizon, true);
  assert.ok(typeof altCheck.sunAltDeg === 'number' && altCheck.sunAltDeg > 10);

  // Regression guards (M1 Iter 2): 1x lambana sign/convergence, tMid-only horizon guard, apparent sepLonK, determinism
  const DG = require('../yantra/drk-grahana.js');
  const W = require('../yantra/web.js');
  const UB = require('../yantra/udaya-bija.js');
  const mdDeg = (x) => ((x % 360) + 360) % 360;
  const runRealEclipse = (msStart, msEnd, latDeg, lonDeg) => {
    const t1 = W.daysOfJd(msStart / 86400000 + 2440587.5);
    const t2 = W.daysOfJd(msEnd / 86400000 + 2440587.5);
    const sol = DG.eclipses(t1, t2, { latitude: latDeg, longitude: lonDeg }, { kinds: ['solar'] })[0];
    const t0 = sol.max;
    const ms0 = (W.jdOfDays(t0) - 2440587.5) * 86400000;
    const g0 = W.grahasAtDays(t0);
    const lag0 = UB.lagna(t0, latDeg, lonDeg);
    const ay0 = lag0.ayanamsha;
    return AM.solarEclipse(
      { tropical: mdDeg(g0.sun.lon + ay0), ayanamsha: ay0, speedDeg: g0.sun.speed },
      { tropical: mdDeg(g0.moon.lon + ay0), lat: g0.moon.lat || 0, speedDeg: g0.moon.speed },
      lag0.lagna,
      latDeg,
      { ms: ms0, lonDeg, ayanamsha: ay0 }
    );
  };

  // 2027-08-02 Ujjayini, Imphal, and sunset-miss coordinates (25, 115) & (25, 120)
  const ujj27 = runRealEclipse(Date.UTC(2027, 6, 1), Date.UTC(2027, 8, 1), M.UJJAYINI_LAT_DEG, M.MERIDIAN_DEG);
  assert.equal(ujj27.visibleLocally, true);
  assert.equal(ujj27.sunAboveHorizon, true);
  assert.ok(ujj27.sunAltDeg > 28 && ujj27.sunAltDeg < 36, `Ujjayini 2027 alt=${ujj27.sunAltDeg}`);

  const imp27 = runRealEclipse(Date.UTC(2027, 6, 1), Date.UTC(2027, 8, 1), 24.8170, 93.9368);
  assert.equal(imp27.visibleLocally, true);
  assert.equal(imp27.sunAboveHorizon, true);
  assert.ok(imp27.sunAltDeg > 10 && imp27.sunAltDeg < 18, `Imphal 2027 alt=${imp27.sunAltDeg}`);

  for (const [lat, lon] of [[25, 115], [25, 120]]) {
    const miss = runRealEclipse(Date.UTC(2027, 6, 1), Date.UTC(2027, 8, 1), lat, lon);
    assert.ok(miss.sunAltDeg < 0, `(${lat},${lon}) expected sunAltDeg < 0, got ${miss.sunAltDeg}`);
    assert.equal(miss.sunAboveHorizon, false);
    assert.equal(miss.visibleLocally, false);
    assert.equal(miss.isEclipse, false);
  }

  // 2034-03-20 Ujjayini (catches 2x divergence pushing sunAltDeg near 0 deg)
  const ujj34 = runRealEclipse(Date.UTC(2034, 2, 1), Date.UTC(2034, 3, 1), M.UJJAYINI_LAT_DEG, M.MERIDIAN_DEG);
  assert.equal(ujj34.visibleLocally, true);
  assert.ok(ujj34.sunAltDeg > 14 && ujj34.sunAltDeg < 21, `Ujjayini 2034 alt=${ujj34.sunAltDeg}`);

  // High-lambana off-conjunction test: apparent sepLonK < 60' succeeds even when geocentric sepLonK > 60'
  const highLam = AM.solarEclipse(
    { sidereal: 100, ayanamsha: 24 },
    { sidereal: 100 + 20 / 60, latitude: 0, ayanamsha: 24 },
    245,
    M.UJJAYINI_LAT_DEG,
    { ayanamsha: 24 },
    57,
    890
  );
  assert.equal(highLam.visibleLocally, true);
  assert.equal(highLam.isEclipse, true);

  // Far-from-conjunction rejects cleanly
  const nonConj = AM.solarEclipse(
    { sidereal: 100, ayanamsha: 24 },
    { sidereal: 160, latitude: 0, ayanamsha: 24 },
    190,
    M.UJJAYINI_LAT_DEG,
    { ayanamsha: 24 },
    59.136,
    790.58
  );
  assert.equal(nonConj.visibleLocally, false);
  assert.equal(nonConj.isEclipse, false);

  // Determinism without ms0/opts (no Date.now drift)
  const klDet = AM.solarEclipse(100, 100, 190, 0, pUjj, 59.136, 790.58);
  assert.equal(klNoOpts.lambanaGhati, klDet.lambanaGhati);
  assert.equal(klNoOpts.vit, klDet.vit);
});

test('hora alignment (equal 1/24) and sukshma midnight wrap across 24 hours', () => {
  const M = require('../yantra/meridian.js');
  const IAST_TO_KEY = { 'Sūrya': 'surya', 'Candra': 'chandra', 'Maṅgala': 'mangala', 'Budha': 'budha', 'Guru': 'guru', 'Śukra': 'shukra', 'Śani': 'shani' };
  const baseMs = Date.UTC(2026, 9, 30, 0, 30); // midnight IST at Ujjayini (before sunrise)
  for (let h = 0; h < 24; h++) {
    const ms = baseMs + h * 3600000;
    const g = ZI.ganana({ ms, lat: M.UJJAYINI_LAT_DEG, lon: M.MERIDIAN_DEG });
    assert.equal(g.panchanga.hora.kr, g.ishta.hora, `hour ${h}: panchanga.hora.kr matches ishta.hora`);
    assert.ok(g.ishta.hora >= 1 && g.ishta.hora <= 24);
    assert.ok(g.ishta.sukshmaHora >= 1 && g.ishta.sukshmaHora <= 7, `hour ${h}: sukshmaHora=${g.ishta.sukshmaHora} in 1..7`);
    assert.ok(g.panchanga.hora.seasonalKr >= 1 && g.panchanga.hora.seasonalKr <= 24);
    assert.ok(g.ishta.seasonalHora >= 1 && g.ishta.seasonalHora <= 24);
    // Compare equal 1/24 hora against web.js ghadi (using sphere sunrise convention which matches zi-compat)
    const gh = W.ghadi(jdOf(ms), M.UJJAYINI_LAT_DEG, M.MERIDIAN_DEG, { sunrise: 'sphere' });
    assert.equal(g.panchanga.hora.kr, gh.hora.value.index, `hour ${h}: equal 1/24 hora index matches web.ghadi`);
    assert.equal(g.panchanga.hora.svami, IAST_TO_KEY[gh.hora.value.lord], `hour ${h}: equal 1/24 hora lord matches web.ghadi`);
  }
});

test('yantra/index.js exports, indiaHistoricalTz, katapayadi, utsava, parasharaShadbalaBphs27, and yantra-spanda', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const BE = require('../yantra/index.js');
  const YS = require('../spanda/yantra-spanda.js');

  assert.equal(BE.daysOfJd(BE.jdOfDays(1800000)), 1800000);
  assert.equal(BE.indiaHistoricalTz(1943, 6, 15), 6.5);
  assert.equal(BE.indiaHistoricalTz(1945, 10, 14), 6.5);
  assert.equal(BE.indiaHistoricalTz(1945, 10, 15, 1), 6.5);
  assert.equal(BE.indiaHistoricalTz(1945, 10, 15, 2), 5.5);
  assert.equal(BE.indiaHistoricalTz(1950, 1, 1), 5.5);
  assert.equal(BE.indiaHistoricalTz(1900, 1, 1, 12, 75), 5);
  const M = require('../yantra/meridian.js');
  assert.ok(Math.abs(BE.indiaHistoricalTz(1900, 1, 1, 12, null) - M.MERIDIAN_DEG / 15) < 1e-12);
  assert.ok(Math.abs(BE.indiaHistoricalTzInfo(1900, 1, 1, 12, null).offsetHours - M.MERIDIAN_DEG / 15) < 1e-12);
  assert.equal(BE.indiaHistoricalTzInfo(1943, 6, 15).label, 'IWT');

  assert.ok(BE.katapayadi && BE.shastraPatha.katapayadi && BE.shastraPatha.utsava);
  assert.equal(BE.katapayadi.decodeWord('क्ष').value, 6n);
  assert.equal(BE.katapayadi.decodeWord('ज्ञ').value, 0n);
  assert.equal(BE.katapayadi.decodeWord('अ').value, 0n);

  // BPHS 27.11 Moon Paksha Bala across New Moon, First Quarter, Full Moon, Last Quarter
  const mkGrahas = (moonLon) => ({
    surya: { lon: 0 }, chandra: { lon: moonLon }, mangala: { lon: 30 },
    budha: { lon: 60 }, guru: { lon: 90 }, shukra: { lon: 120 }, shani: { lon: 150 },
  });
  for (const [elong, expectedPaksha] of [[0, 0], [90, 60], [180, 120], [270, 60]]) {
    const sb = BE.parasharaShadbalaBphs27.computeShadbalaBPHS27({ grahas: mkGrahas(elong), lagnaDeg: 0, ahargana: 1872865 });
    assert.ok(Math.abs(sb.chandra.kala.paksha - expectedPaksha) < 1e-6, `elong=${elong}: got ${sb.chandra.kala.paksha}`);
  }

  // Unified spanda/yantra-spanda.js wrapper and built dist/yantra-spanda.browser.js (if built)
  assert.ok(YS.ZI && YS.AM && YS.spanda && YS.daysOfJd && YS.indiaHistoricalTz && YS.parasharaShadbalaBphs27);
  assert.equal(YS.ZI.N, ZI.N);
  const bundlePath = path.resolve(__dirname, '..', 'dist', 'yantra-spanda.browser.js');
  if (fs.existsSync(bundlePath)) {
    const code = fs.readFileSync(bundlePath, 'utf8');
    assert.ok(code.includes('var BharatEphemeris'), 'IIFE global name BharatEphemeris');
    assert.ok(code.includes('indiaHistoricalTz') && code.includes('solarEclipse'));
  }
});

