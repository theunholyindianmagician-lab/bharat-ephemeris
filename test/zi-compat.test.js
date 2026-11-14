'use strict';
/**
 * test/zi-compat.test.js — Spanda Observatory's door (spanda/zi-compat.js): the surface its 19 page assets call, the lattice
 * identities, the clock round-trip, and the served places against the engine's own web door at two instants.
 * pramāṇa: गणित (identities) · पाठ (SS 1.11-1.12: a prāṇa is one kalā of the turn) · दृक् (the two instants are the same
 * numbers the web door serves; nothing here is a prediction, D11).
 */
const test = require('node:test');
const assert = require('node:assert/strict');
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

test('places: ZI.grahaAt and AM.at are the engine\'s sky in the text\'s frame (web door + (A_engine − A_SS)) to 1e-7°; the nodes on the crossing tracks; rates and the text steps are present', () => {
  for (const { ms } of [ROHTAK, UJJAIN]) {
    const T = ZI.fromMs(ms), g = ZI.grahaGati(T), e = W.grahas(jdOf(ms)), a = AM.at(ms), shift = W.ayanamsha(jdOf(ms)) - W.ayanamshaText(jdOf(ms));
    for (const [z, k] of Object.entries(BODY)) {
      assert.ok(Math.abs(((deg(g[z].sp) - e[k].lon - shift) % 360 + 540) % 360 - 180) < 1e-7, `${z} ${deg(g[z].sp)} vs ${e[k].lon} + ${shift}`);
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

test('ayanāṃśa: ZI.ayanamsa is the Sūrya-Siddhānta\'s (SS 3.9-3.12, the owner\'s frame); no other frame is on the surface', () => {
  const T = ZI.fromMs(UJJAIN.ms), jd = jdOf(UJJAIN.ms);
  assert.ok(Math.abs(deg(ZI.ayanamsa(T)) - W.ayanamshaText(jd)) < 1e-7);
  assert.ok(Math.abs(deg(ZI.ayanamsa(T)) - 22.9131) < 1e-3, 'the libration in 2026 (ZI v9: 22.91308°)');
  assert.equal(ZI.ayanamsaServed, undefined); assert.equal(ZI.ayanamsaText, undefined);
  assert.equal(ZI.frame, 'patha'); assert.deepEqual(Object.keys(ZI.FRAMES), ['patha', 'udaya-bija']);
  ZI.frame = 'udaya-bija';   // the other frame, the owner's too (2026-10-31: keep both): places shift by A_bija − A_patha, the sky does not
  const g1 = ZI.ganana(UJJAIN); assert.ok(Math.abs(deg(ZI.ayanamsa(T)) - W.ayanamsha(jd)) < 1e-7); assert.ok(Math.abs(deg(g1.graha.surya.sp) - W.grahas(jd).sun.lon) < 1e-7); assert.equal(g1.frame.id, 'udaya-bija');
  const L1 = W.lagna(jd, UJJAIN.lat, UJJAIN.lon); assert.ok(Math.abs(deg(g1.lagna) - L1.lagna) < 1e-7 && Math.abs(deg(g1.mc) - L1.madhyaLagna) < 1e-7, 'in the udaya-bija frame the lagna and MC are the web door\'s');
  ZI.frame = 'patha'; assert.throws(() => { ZI.frame = 'lahiri'; }, RangeError);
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
  // lagna: the udaya-bīja lagna, one path with the web door
  const L = W.lagna(jdOf(ROHTAK.ms), ROHTAK.lat, ROHTAK.lon), A = W.ayanamshaText(jdOf(ROHTAK.ms)), m360 = (x) => ((x % 360) + 360) % 360;
  assert.ok(Math.abs(deg(g.lagna) - m360(L.sayanaLagna - A)) < 1e-7 && Math.abs(deg(g.mc) - m360(L.madhyaLagna + L.ayanamsha - A)) < 1e-7 && Math.abs(deg(g.ramc) - L.ramc) < 1e-7);
  assert.equal(g.bhava.madhya[0], g.lagna); assert.equal(g.bhava.madhya[9], g.mc); assert.equal(g.bhava.madhya.length, 12);
  assert.equal(Object.keys(g.vargas.surya).length, 16); assert.equal(g.ashtakavarga.sav.reduce((a, b) => a + b, 0), 337, 'BPHS 66: 337 bindus');
  assert.equal(typeof g.grahana.candra.sambhava, 'boolean');
  assert.ok(g.disclaimer && g.disclaimer.decision, 'D11');
  const n = ZI.ganana({ ...UJJAIN, natal: ROHTAK });
  assert.equal(n.dasha.levels.length, 5); assert.ok(n.dasha.levels[0].lord && n.gochara.surya !== undefined);
  assert.equal(n.natal.lagna, g.lagna);
});

test('ganana memo: the same second at the same place is one gaṇanā', () => {
  const a = ZI.ganana(UJJAIN), b = ZI.ganana({ ...UJJAIN, ms: UJJAIN.ms + 1 });
  assert.equal(a, b);
  assert.notEqual(a, ZI.ganana({ ...UJJAIN, ms: UJJAIN.ms + 2000 }));
});
