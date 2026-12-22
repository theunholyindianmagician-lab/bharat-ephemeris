'use strict';
/**
 * yantra/web.js — the engine's door for a site or a page: the bīja tier (the text carried to the sky by the measured bīja) and the
 * text tier's calendar, muhūrta and utsava rules run ON the bīja tier's Sun and Moon (panchanga.withPlaces), the udaya-bīja frame
 * (ayanāṃśa, sunrise, lagna). Time in and out is the civil day number (JD, UT); inside, the engine's own count: civil days since
 * midnight at Laṅkā at the Kali epoch (SS 1.45-47) — jd − 588465.5 + MERIDIAN_DEG/360 (meridian.js, D13; the records keep their own day). Degrees out, nirayaṇa in
 * the owner's Citrā-pakṣa frame (udaya-bīja); sāyana = + ayanamsha(jd). No file, no foreign kernel.
 * प्रमाण: गणित (composition) · the classes are on the modules named · D11: every object carries the disclaimer
 */
const { Q } = require('./spanda-lattice');
const UB = require('./udaya-bija');
const P = require('./patha/panchanga.js'), UT = require('./patha/utsava.js'), MU = require('./patha/muhurta.js'), DA = require('./patha/dasha.js'), K = require('./patha/kala-dvara.js');
const SU = require('./patha/ss-udaya.js');   // the palabhā of a latitude and its inverse, on the 24 jyās (aside doors palabhaOf, latitudeOfPalabha)
const { DISCLAIMER } = require('./disclaimer');

const { KALI_JD0, MERIDIAN_DEG } = require('./meridian.js'), LANKA_OFFSET = MERIDIAN_DEG / 360;   // D13: the Mahākāleśvara meridian, aside only (meridian.js)
const mod = (a, m = 360) => ((a % m) + m) % m;
/** civil days since midnight at Laṅkā at the Kali epoch ↔ the day number (JD, UT) */
const daysOfJd = (jd) => jd - KALI_JD0 + LANKA_OFFSET, jdOfDays = (t) => t + KALI_JD0 - LANKA_OFFSET;
const dayQ = (t) => { const s = String(t); if (/^-?\d+$/.test(s)) return Q(BigInt(s)); const [i, f = ''] = s.replace('-', '').split('.'), neg = t < 0; const q = Q(BigInt(i + f), 10n ** BigInt(f.length)); return neg ? Q(0n).sub(q) : q; };

const BODIES = Object.freeze(['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu']);
const BM = require('./bija-samskara'), RKS = require('./rahu-ketu-sandhi'), DL = require('./drk-lambana.js'), DU = require('./drk-udaya.js');
const wrap = (x) => { let d = x % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };
/** every graha at a civil day count — the bīja tier as the engine serves it (computeAllSpashtaGrahasBija's places: bija-samskara's
 *  evaluator, Rāhu and Ketu on the crossing tracks of rahu-ketu-sandhi.js), without the lattice bookkeeping, so a calendar can call
 *  it thousands of times: nirayaṇa longitude (deg), latitude (deg), daily motion (deg/day), retrograde, the mean place */
function placesAt(t) {   // Rāhu and Ketu (the crossing search, ~4 ms) only when asked: a calendar reads the node once in thousands of Sun–Moon calls
  const g = BM.bijaGrahas(t).grahas; let s = null; const S = () => s || (s = RKS.sandhi(t));
  return { ...g, meanRahu: g.rahu.lam, get rahu() { return { lam: S().rahu.lon, beta: 0 }; }, get ketu() { return { lam: S().ketu.lon, beta: 0 }; }, get separationMinus180() { return S().separationMinus180; } };
}
function grahasAtDays(t) {
  // one place (0.12 ms) is what a page usually asks for; the motion (two more places), the node (the crossing search) and the
  // corrected means are computed only when read — a chart reads hundreds of places and a few motions
  const P = BM.patra().params, g0 = placesAt(t); let gm = null, gp = null, c = null;
  const motion = () => { if (!gm) { gm = placesAt(t - 0.5); gp = placesAt(t + 0.5); } };
  const means = () => c || (c = ((m) => { const dh = require('./ss8-dhruva.js').dhruvaDeg(t); const o = {}; for (const k in m) o[k] = typeof m[k] === 'number' ? mod(m[k] + dh) : m[k]; return o; })(BM.correctedMeans(t + BM.kalaBija(t, P.kala) / 86400, P).c));   // served zero: SS 8 Citrā (D21)
  const out = {};
  for (const k of BODIES) {
    out[k] = {
      get lon() { return mod(g0[k].lam); }, get lat() { return g0[k].beta || 0; },
      get speed() { motion(); return wrap(gp[k].lam - gm[k].lam); }, get retrograde() { return this.speed < 0; },
      get meanLon() { return k === 'rahu' ? mod(g0.meanRahu) : k === 'ketu' ? mod(g0.meanRahu + 180) : means()[k] === undefined ? undefined : mod(means()[k]); },
      toJSON() { return { lon: this.lon, lat: this.lat, speed: this.speed, retrograde: this.retrograde, meanLon: this.meanLon }; },
    };
  }
  Object.defineProperty(out, 'rahuKetuSeparationMinus180Deg', { enumerable: true, get: () => g0.separationMinus180 });
  return out;
}
/** the calendar modules' places(t): the shape of sphuta.sphutaAtDays, on the bīja tier */
function bijaPlaces(t) {
  const dh = require('./ss8-dhruva.js').dhruvaDeg(t), c0 = BM.correctedMeans(t + BM.kalaBija(t, BM.patra().params.kala) / 86400, BM.patra().params).c, c = {}; for (const k in c0) c[k] = typeof c0[k] === 'number' ? mod(c0[k] + dh) : c0[k];   // the bīja's corrected means (deg) in the served frame (SS 8 zero, D21)
  const g = placesAt(t);
  return { sun: g.sun.lam, moon: g.moon.lam, get rahu() { return g.rahu.lam; }, get ketu() { return g.ketu.lam; }, moonLatitude: g.moon.beta || 0, mean: { sun: c.sun, moon: c.moon, node: g.meanRahu, moonApogee: c.moonApogee, sunApogee: c.sunApogee }, tier: 'bija' };
}
const BV = require('./bija-vyakhya.js');
const KULA_UNITS = Object.freeze({ terms: 'deg', latTerms: 'deg', geoTerms: 'deg', helioTerms: 'deg', nodeTerms: 'deg', incTerms: 'deg', radialTerms: 'ratio', sunRadTerms: 'ratio' });
/** कुल · every phala term of every body at the instant, laid out one by one: the argument (a whole-number combination of the
 *  record's basis means D g gp F Me V E Ma J Sa kp Ar Va — bija-samskara.js), its jyā/koṭijyā, the measured amplitudes with their
 *  slope in Ts, the term's value, and the family it belongs to (bija-vyakhya.js; 'avyakhyata' = measured, not yet read).
 *  Σ value over an array = the termSum bija-samskara adds on that array (deg, or a ratio for the two distance arrays); kp is the
 *  graha's own manda-kendra; the Moon's latitude terms take F on the true Moon as moonAt does. Display only: no served place is
 *  changed by reading this. प्रमाण: गणित · the families' classes are bija-vyakhya.js's (स्वामी-परम्परा where it says so) */
function kulaAtDays(t) {
  const P = BM.patra().params, cm0 = BM.correctedMeans(t + BM.kalaBija(t, P.kala) / 86400, P);
  const basis = {}; BM.BASIS.forEach((n, i) => { if (n !== 'kp') basis[n] = mod(cm0.B[i]); });
  const read = (body, key, terms, B, Ts) => BM.termParts(terms, B, Ts).map((q) => { const f = BV.familyOf(q.k, body); return { ...q, family: f ? f.id : 'avyakhyata', unit: KULA_UNITS[key] }; });
  const bodies = {};
  { const cm = BM.phalaCm('sun', cm0); bodies.sun = { kp: null, Ts: cm.Ts, arrays: { terms: read('sun', 'terms', P.sun.terms, cm.B, cm.Ts) } }; }
  { const cm = BM.phalaCm('moon', cm0), Mo = P.moon, F = BM.moonAt(cm0, P).lam - cm.c.rahu;
    bodies.moon = { kp: null, Ts: cm.Ts, F: mod(F), arrays: { terms: read('moon', 'terms', Mo.terms, cm.B, cm.Ts), latTerms: read('moon', 'latTerms', Mo.latTerms, [cm.B[0], cm.B[1], cm.B[2], F, ...cm.B.slice(4)], cm.Ts) } }; }
  for (const p of BM.PLANETS) { const Q = P[p]; if (!Q) continue; const cm = BM.phalaCm(p, cm0), k = cm.c[p] - cm.c[p + 'Apogee'], Bp = cm.B.slice(); Bp[10] = k; const arrays = {};
    for (const key of ['helioTerms', 'radialTerms', 'geoTerms', 'sunRadTerms', 'nodeTerms', 'incTerms', 'latTerms']) if (Array.isArray(Q[key]) && Q[key].length) arrays[key] = read(p, key, Q[key], Bp, cm.Ts);
    bodies[p] = { kp: mod(k), Ts: cm.Ts, arrays }; }
  return { days: t, T: cm0.T, Ts: cm0.Ts, basis, units: KULA_UNITS, bodies };
}
const PV = require('./parashara-hora-vargas.js');
const VARGA_KEYS = Object.freeze(['d1', 'd2', 'd3', 'd4', 'd7', 'd9', 'd10', 'd12', 'd16', 'd20', 'd24', 'd27', 'd30', 'd40', 'd45', 'd60']);
/** वर्ग · the sixteen ṣoḍaśavargas of the nine grahas and the lagna at the instant, cut on the served places by
 *  parashara-hora-vargas.js: per body the rāśi index (0 = Meṣa) in each varga and the navāṃśa pāda; the lagna from udaya-bija on
 *  the place. प्रमाण: पाठ BPHS ch. 6–7 as the local Parāśara edition carries it (4.24: the 30° rāśi and its equal parts) · गणित on
 *  the bīja tier's places */
function vargasAtDays(t, lat, lonEast) {
  const g = grahasAtDays(t), L = UB.lagna(t, lat, lonEast);
  const one = (lon) => { const all = PV.evaluateShodashavargas(Q(BigInt(Math.round(mod(lon) * 60 * 1e6)), 1000000n)), o = {}; for (const k of VARGA_KEYS) o[k] = all[k].rashiIndex; o.navamsaPada = all.d9.padaInRashi; return o; };
  const bodies = {}; for (const k of BODIES) bodies[k] = one(g[k].lon); bodies.lagna = one(L.lagna);
  return { vargas: VARGA_KEYS, lagna: L.lagna, bodies };
}
const ayanamshaAtDays = (t) => UB.ayanamsha(t);
const calendar = P.withPlaces(bijaPlaces, 'bīja (the text carried to the sky by the measured bīja)', ayanamshaAtDays);
const utsava = UT.withPanchanga(calendar), muhurta = MU.withPanchanga(calendar), dasha = DA.withPanchanga(calendar);
const siteOf = (lat, lonEast) => ({ latitude: lat, deshantara: lonEast - MERIDIAN_DEG });

/** Sunrise rules as NAMED OPTIONS on panchanga/civilDay (APEX §3.9; owner 2026-10-28: "purana tareeka option mein"). The engine has
 *  two machines today: the text's own rule (patha/panchanga.sunEventText — SS 2.60–2.63 with 3.42 on the 24 jyās: the Sun's asus since
 *  rising through the mean-Sun meridian, i.e. bhujāntara + udayāntara + cara, ¼ civil day as the seed) and the sphere
 *  (udaya-bija.sunRiseSet on the measured rotation; convention 'text' = the centre on the true horizon, 'refracted' = 34′ dip).
 *  Table (owner 2026-11-02 'you pick'): key → { machine, convention?, note }; the FIRST key is the default a page gets when it asks for
 *  nothing — 'patha', what the door has always served, so no served number moves. opts.sunrise = key on panchanga and civilDay. */
const SUNRISE_RULES = Object.freeze({   // the first key is the default (the door has always served it: no served number moves)
  patha:     { machine: 'text',   note: "the text's own rule — SS 2.60–2.63 with 3.42 on the 24 jyās: bhujāntara + udayāntara + cara through the mean-Sun meridian, the Sun's centre on the horizon, no refraction (पाठ)" },
  sphere:    { machine: 'sphere', convention: 'text',      note: "the exact sphere on the text's meridian (mean Sun + the hour) and ε = 24°: the Sun's centre on the true horizon, no refraction (गणित)" },
  refracted: { machine: 'sphere', convention: 'refracted', dipArcmin: 34, note: "the sphere with the 34′ horizon dip (दृक्, named: standard refraction; स्वामी-परम्परा: the owner's 'refracted' convention)" },
  drk:       { machine: 'drk',    note: "what is SEEN from the place: drk-udaya.riseSet on the udaya-bīja rotation, refraction and the Sun's semidiameter (दृक्) — the pratyakṣa door, also served as W.riseSet(jd, lat, lon, 'sun', 'rise'|'set')" },
});
const DEFAULT_SUNRISE = Object.keys(SUNRISE_RULES)[0];
/** opts.sunrise = a key of SUNRISE_RULES → the calendar's own options and site (its sphere path reads opts.sunrise 'sphere' and site.dip). */
function sunriseOf(opts, site) {
  const key = opts && opts.sunrise !== undefined ? opts.sunrise : DEFAULT_SUNRISE, R = SUNRISE_RULES[key];
  if (!R) throw new RangeError(`web: opts.sunrise must be one of ${Object.keys(SUNRISE_RULES).join(', ')} (got ${JSON.stringify(key)})`);
  const o = { ...(opts || {}) }; delete o.sunrise;
  if (R.machine === 'text') return { key, opts: o, site };
  if (R.machine === 'sphere') return { key, opts: { ...o, sunrise: 'sphere' }, site: R.dipArcmin ? { ...site, dip: R.dipArcmin } : site };
  return { key, opts: o, site, drk: true };
}
/** the civil day by a named sunrise rule: for 'drk' the rise/set instants come from drk-udaya on the text's day number N. Where
 *  drk-udaya gives no rise or set there, the day keeps the text's instants (the 'patha' rule's) and says so on the value:
 *  drkFallback names the reason, so the ghadi door labels K1 by the text's rule, not दृक् */
const DRK_FALLBACK = "drk-udaya gives no rise or set at this place on this day: the instants are the text's (the 'patha' rule: panchanga civilDayOf), not what is seen";
const DRK_POLAR = "the text's calendar finds no sunrise or sunset at this place on this day (polar), and drk-udaya is not asked: the polar verdict is the text's (the 'patha' rule: panchanga civilDayOf)";
function civilDayBy(t, site, opts) {
  const S = sunriseOf(opts, site), d = calendar.civilDayOf(t, S.site, S.opts);
  if (!S.drk) return { ...d, sunriseRule: S.key };
  if (d.polar) return { ...d, sunriseRule: S.key, drkFallback: DRK_POLAR };
  const lat = site.latitude, lon = site.deshantara + MERIDIAN_DEG, at = (N, kind) => { const r = DU.riseSet(N, lat, lon, 'sun', kind); return r ? r.t : null; };
  let N = d.N, rise = at(N, 'rise'); if (rise !== null && t < rise) { N -= 1; rise = at(N, 'rise'); } else if (rise !== null) { const nr = at(N + 1, 'rise'); if (nr !== null && t >= nr) { N += 1; rise = nr; } }
  const set = at(N, 'set'), next = at(N + 1, 'rise');
  if (rise === null || set === null || next === null) return { ...d, sunriseRule: S.key, drkFallback: DRK_FALLBACK, rule: d.rule + '; ' + DRK_FALLBACK };
  return { ...d, N, sunrise: rise, sunset: set, nextSunrise: next, vara: require('./patha/kala-dvara.js').varaOfKaliDay(N), sunriseRule: S.key, rule: d.rule + "; the instants by drk-udaya (what is seen)" };
}

/** D1a parallel faces (owner 2026-11-02: "add nakshtra also parallel"): ONE instant on BOTH decompositions, side by side.
 *  nakshatra — the turn clock (D1): τ turn-spandas since the Kali epoch; turns = whole nākṣatra ahorātras, spandas = the rest of the
 *              turn (N = 30⁸ a turn), kapāla = the bowl that sinks 60 times a turn (SS 1.12 with 13.23).
 *  savana    — the civil day (SS 1.36, 14.18): ahargaṇa = whole civil days, dina = the day's fraction as spanda with N ≡ one civil day
 *              (ZI's convention), kapāla = the bowl calibrated to sixty a civil day.
 *  The two are the same instant: one civil day = N·R/S turn-spandas, exact (kala-dvara.SAVANA_DAY; R/S = 395,559,457/394,479,457).
 *  lonEast: the place — both faces count from that place's own midnight (deśāntara, SS 1.60–61); default the served meridian. */
const floorDivB = (a, b) => { const q = a / b; return a % b !== 0n && (a < 0n) !== (b < 0n) ? q - 1n : q; };
function facesOfTurnSpandas(tau, lonEast = MERIDIAN_DEG) {
  if (typeof tau !== 'bigint') throw new TypeError('web: faces take turn-spandas as a BigInt (use facesOfDays for a day count)');
  const N = K.SPANDAS_PER_DAY, SD = K.SAVANA_DAY, SDf = Number(SD.num) / Number(SD.den);
  const desh = (lonEast - MERIDIAN_DEG) / 360, tl = tau + BigInt(Math.round(desh * SDf));             // the instant on the place's own clock (≤ 66 ns)
  const turns = floorDivB(tl, N), spandas = tl - turns * N;
  const dn = tl * SD.den; let ah = floorDivB(dn, SD.num), rem = dn - ah * SD.num;                     // civil days = τ·S/(N·R), exact
  let dina = BigInt(Math.round(Number(rem) / Number(SD.num) * Number(N)));                            // the day's fraction, N ≡ the civil day
  if (dina >= N) { ah += 1n; dina = 0n; }                                                             // a midnight put on the lattice half a spanda early
  const kap = (x) => { const k = K.spandasToKapala(x < N ? x : N - 1n); return { ghati: Number(k.ghati), vinadi: Number(k.vinadi), prana: Number(k.prana), spanda: Number(k.spanda) }; };
  return Object.freeze({
    lonEast, tau: tl, unit: 'spanda; N = 30⁸ a turn (D1)',
    nakshatra: Object.freeze({ turns, spandas, ghati: Number(spandas) / Number(K.SPANDAS_PER_GHATI), kapala: kap(spandas), rule: 'the turn clock: N spandas a nākṣatra ahorātra (SS 1.12, 13.23)' }),
    savana: Object.freeze({ ahargana: ah, spandas: dina, ghati: Number(dina) / Number(K.SPANDAS_PER_GHATI), kapala: kap(dina), rule: 'the civil (sāvana) day as the clock counts it, from the place\'s midnight (SS 1.45–47; the day of SS 1.36): N ≡ one civil day' }),
    civilDayInTurnSpandas: Object.freeze(K.savanaDay()), nakshatraPerSavana: Object.freeze({ num: 395559457n, den: 394479457n }),
    note: 'D1a: both faces of one instant; neither is derived from the other by a float — the civil day is exactly N·R/S turn-spandas',
  });
}
/** the faces of a civil day count (the engine's clock, Laṅkā): a float is put on the turn lattice (nearest spanda, ≤ 66 ns) */
function facesOfDays(t, lonEast = MERIDIAN_DEG) { const q = K.turnSpandasOfDays(t); return facesOfTurnSpandas(q.den === 1n ? q.num : floorDivB(2n * q.num + q.den, 2n * q.den), lonEast); }

/** The Vedic clock (Phase B STEP 1c). ghadi(jd, lat, lonEast, opts): the civil day by a named sunrise rule (opts.sunrise, default
 *  'patha': K1), r = (τ − τ_sunrise)/(τ_next − τ_sunrise) with every instant at the nearest whole spanda of the turn, cut ONCE by
 *  kala-vibhaga.js (K2 prahara मुख्य, K4 ours from sunrise, K5, K7, K8, K9), the horā's lord (SS 12.79), the yāma (K3, पाठ), the 30
 *  equal muhūrtas (K5, no name) beside muhurta.js's named ones (K6, इतर), the two faces (K10), apparent and mean solar time (K11).
 *  K12 (IST Error) is computed at the surfaces: the engine has no civil clock. grahaGhadi(jd): graha-ghadi.js at the exact t =
 *  jd − KALI_JD0 + MERIDIAN_DEG/360, its pitr face on the served elongation (the bīja tier's Sun and Moon). Instants out as JD (UT);
 *  every value {value, sutra, pramana, source}; D11 on every object. The पाठ siblings are web-patha.js's (ghadi.ofDay, grahaGhadi.onText). */
const KV = require('./patha/kala-vibhaga.js'), GG = require('./patha/graha-ghadi.js'), SA = require('./patha/ss-ahargana.js');
const VV = (value, sutra, pramana, source, extra) => Object.freeze({ value, sutra, pramana, source, ...(extra || {}) });
const spandaOf = (x) => { const q = K.turnSpandasOfDays(x); return q.den === 1n ? q.num : floorDivB(2n * q.num + q.den, 2n * q.den); };   // the nearest whole spanda (≤ 66 ns)
const jdOfSpanda = (s) => { const d = K.daysOfTurnSpandas(KV.q(s)), w = floorDivB(d.num, d.den); return jdOfDays(Number(w) + Number(d.num - w * d.den) / Number(d.den)); };
const decQ = (x) => { const s = String(x); if (/e/i.test(s)) return KV.q(x); const neg = s.startsWith('-'), [i, f = ''] = s.replace('-', '').split('.'), n = BigInt(i + f); return { num: neg ? -n : n, den: 10n ** BigInt(f.length) }; };
/** civil days since Laṅkā midnight on the D13 line at the Kali epoch, exact: jd − KALI_JD0 + MERIDIAN_DEG/360 (each as written in decimals) */
const exactDaysOfJd = (jd) => { const j = decQ(jd), k = decQ(KALI_JD0), m = decQ(MERIDIAN_DEG); return KV.q({ num: (j.num * k.den - k.num * j.den) * m.den * 360n + m.num * j.den * k.den, den: j.den * k.den * m.den * 360n }); };
const K1_PRAMANA = Object.freeze({ patha: 'पाठ (SS 14.18, 2.46, 2.60-63, 3.42) + स्वामी-परम्परा (Pardeep Sehrawat) (K3, K3-n)', sphere: 'गणित (the exact sphere on the text\'s meridian)',
  refracted: 'दृक् (the 34′ dip) + स्वामी-परम्परा (Pardeep Sehrawat) (the refracted convention)', drk: 'दृक् (drk-udaya: what is seen from the place)' });
function ghadiOfDay(jd, lat, lonEast, day, named, label, withSolar) {
  const t = daysOfJd(jd), key = day.sunriseRule, fell = typeof day.drkFallback === 'string';   // 'drk' asked, the text's instants served
  const pr = fell ? K1_PRAMANA.patha : (K1_PRAMANA[key] || K1_PRAMANA.patha);
  const src = `K1: the civil day by the sunrise rule '${key}' (web.SUNRISE_RULES)${fell ? `; ${day.drkFallback}` : ''}; 2-rajata:44, :50, :95-101`;
  const daySutra = 'the civil day runs from sunrise to sunrise (SS 14.18, 1.36); vara of Kali day N (SS 1.51)';
  const rSutra = 'r = (tau - tau_sunrise)/(tau_next_sunrise - tau_sunrise); each instant at the nearest whole spanda of the turn';
  const faces = VV(facesOfDays(t, lonEast), 'nakshatra face = tau mod N (one count from Kali 0, the same at every place); savana face = the fraction since the place\'s mean midnight',
    'पाठ (SS 1.12, 1.36, 14.18) + गणित + स्वामी-परम्परा (Pardeep Sehrawat) (D1, D1a, D1c, D1d)', 'K10: web.faces (facesOfTurnSpandas)');
  const solar = withSolar ? { solarTime: VV(DU.solarTime(t, lonEast), 'apparent hour = 12 h + the true Sun\'s hour angle; mean hour = 12 h + the mean Sun\'s; apparent - mean = udayantara + bhujantara (SS 2.46)', 'दृक् + पाठ (SS 2.46)', 'K11: drk-udaya.js solarTime') } : {};
  const base = { ...(label || {}), jd, latitude: lat, lonEast, sunriseRule: key };
  if (day.polar) {
    const why = 'polar: the Sun does not rise or does not set at this place on this day, so there is no sunrise to cut the day from';
    return Object.freeze({ ...base, civilDay: VV(Object.freeze({ N: day.N, vara: day.vara, polar: true }), daySutra, pr, src, fell ? { drkFallback: day.drkFallback } : undefined), r: VV(null, rSutra, pr, src, { reason: why }),
      yama: KV.yama(null, null, null, null), faces, ...solar, disclaimer: DISCLAIMER });
  }
  const tau = spandaOf(t), tr = spandaOf(day.sunrise), ts = spandaOf(day.sunset), tn = spandaOf(day.nextSunrise);
  const r = KV.fractionOf(tau, tr, tn), cut = KV.vibhaga(r), y = KV.yama(tau, tr, ts, tn), dayLord = SA.lordsOfKaliDay(day.N).day;
  const at = (k) => { const q = KV.q({ num: (tn - tr) * BigInt(k), den: 30n }); return jdOfSpanda({ num: tr * q.den + q.num, den: q.den }); };
  const equal = []; for (let k = 0; k < 30; k++) equal.push(Object.freeze({ index: k + 1, startJd: at(k), endJd: at(k + 1) }));
  const mu = named(day.N), J = (x) => Object.freeze({ index: x.index, part: x.part, startJd: jdOfDays(x.start), endJd: jdOfDays(x.end) });
  const gap = mu === null || mu.list[0].start === day.sunrise ? null : (mu.list[0].start - day.sunrise) * 1440;   // minutes: muhurta.js's sunrise less the day's
  const apart = gap === null ? {} : { note: `the named muhurtas stand on muhurta.js's own sunrise and sunset (the text's rule; K6 keeps muhurta.js unchanged), not on this day's by the sunrise rule '${key}': muhurta.js's sunrise is ${Math.abs(gap).toFixed(1)} min ${gap > 0 ? 'later' : 'earlier'}` };
  const minutes = (q) => { const d = K.daysOfTurnSpandas(q); return Number(d.num) / Number(d.den) * 1440; };
  return Object.freeze({ ...base,
    civilDay: VV(Object.freeze({ N: day.N, vara: day.vara, sunriseJd: jdOfDays(day.sunrise), sunsetJd: jdOfDays(day.sunset), nextSunriseJd: jdOfDays(day.nextSunrise), polar: false }), daySutra, pr, src,
      fell ? { drkFallback: day.drkFallback } : undefined),
    r: VV(r, rSutra, pr, src), cut,
    hora: VV(Object.freeze({ index: cut.ghanta.value + 1, lord: SA.horaLord(dayLord, cut.ghanta.value), dayLord }),
      'hora = ghanta + 1; its lord: the day lord at the first hora, then one down the orbits each hora (Shani, Guru, Mangala, Surya, Shukra, Budha, Candra)', 'पाठ (SS 12.79, 1.51) + गणित',
      'K4: SS 12.79 (होरेशाः सूर्यतनयादधोअधः क्रमशस्तथा; ED:5721-5723); ss-ahargana.horaLord, lordsOfKaliDay'),
    yama: VV(y.value, y.sutra, y.pramana, y.source, { tier: y.tier, part: y.part, words: y.words, dayYamaMinutes: minutes(y.dayYama), nightYamaMinutes: minutes(y.nightYama),
      list: Object.freeze(y.list.map((x) => Object.freeze({ index: x.index, part: x.part, startJd: jdOfSpanda(x.start), endJd: jdOfSpanda(x.end) }))) }),
    muhurtas: Object.freeze({
      equal: VV(Object.freeze(equal), 'equal muhurta k (K5): from sunrise + (k - 1)/30 (next sunrise - sunrise) to sunrise + k/30 (next sunrise - sunrise); an equal muhurta carries no name', KV.PRAMANA.K5, KV.SOURCE.K5),
      named: mu === null ? VV(null, 'muhurta.js: 15 by day, 15 by night', 'इतर (standard usage; no local text states it)', 'K6: muhurta.js muhurtas', { tier: 'इतर', reason: 'no sunrise or sunset' })
        : VV(Object.freeze({ list: Object.freeze(mu.list.map(J)), abhijit: Object.freeze({ ...J(mu.abhijit), name: 'Abhijit' }), brahma: Object.freeze({ ...J(mu.brahma), name: 'Brahma' }) }),
          'muhurta.js unchanged (K6): 15 equal by day (sunrise to sunset), 15 by night (sunset to the next sunrise); Abhijit the 8th of the day, Brahma the 14th of the night',
          `इतर (${mu.division})`, 'K6: muhurta.js muhurtas', { tier: 'इतर', ...apart }),
    }),
    faces, ...solar, disclaimer: DISCLAIMER });
}
function ghadi(jd, lat, lonEast, opts) {
  const site = siteOf(lat, lonEast), d = civilDayBy(daysOfJd(jd), site, opts), S = sunriseOf(opts, site);
  return ghadiOfDay(jd, lat, lonEast, d, (N) => muhurta.muhurtas(N, S.site, S.opts), null, true);
}
Object.defineProperty(ghadi, 'ofDay', { value: ghadiOfDay });   // web-patha.js: the same clock on the text tier's civil day
function grahaGhadiAt(jd, elongation, tier, label) {
  const g = GG.grahaGhadi(exactDaysOfJd(jd), { elongation: elongation || undefined, tier }), m = g.pitr.mukhya, v = m.value;
  // M08's paksha bounds are whole spandas of the turn (graha-ghadi pakshaStartSpanda, pakshaEndSpanda): each JD from its spanda
  const jdOf = (spanda, days) => (spanda !== undefined ? jdOfSpanda(spanda) : days === null ? null : jdOfDays(days));
  const mukhya = Object.freeze({ ...m, value: Object.freeze({ ...v, pakshaStartJd: jdOf(v.pakshaStartSpanda, v.pakshaStart), pakshaEndJd: jdOf(v.pakshaEndSpanda, v.pakshaEnd) }) });
  return Object.freeze({ jd, ...g, ...(label || {}), pitr: Object.freeze({ ...g.pitr, mukhya }), disclaimer: DISCLAIMER });
}
const grahaGhadi = (jd) => grahaGhadiAt(jd, (x) => calendar.limbsAt(x).elongation, 'served: the bīja tier\'s true Sun and Moon give the pitr face\'s elongation (web.calendar.limbsAt)');
Object.defineProperty(grahaGhadi, 'onText', { value: (jd, label) => grahaGhadiAt(jd, null, 'पाठ: the text\'s true Sun and Moon (sphuta.js) give the pitr face\'s elongation', label) });

const BA = require('./bhugola-aside.js'), AS = require('./anka-sarani.js');
const sthana = BA.sthana, tirthas = BA.tirthas, anka = AS.anka;

/** Phase B STEP 3b: sankrantis, rtus, saurNakshatras and ayanas on a given utsava instance, JD in and JD out, {value, sutra, pramana, source}. */
function sankrantisOn(U, dOf, jOf, label) {
  return (jd1, jd2) => {
    const list = U.sankrantis(dOf(jd1), dOf(jd2)).map((s) => Object.freeze({
      ...s,
      atJd: jOf(s.at),
      punya: Object.freeze({ ...s.punya, fromJd: jOf(s.punya.from), toJd: jOf(s.punya.to) }),
      sutra: `true sidereal Sun = ${s.index * 30} deg (${s.rashi}); punya = disc x 60 / bhukti nadi (SS 14.11)`,
      pramana: 'पाठ + गणित',
    }));
    return Object.freeze({
      ...(label || {}),
      jd1,
      jd2,
      ...VV(Object.freeze(list), 'true sidereal Sun reaching k x 30 deg; punya = disc x 60 / bhukti nadi, half before and half after', 'पाठ (SS 14.3-11, 4.1-3) + गणित', 'U1, U2: utsava.js sankrantis'),
      disclaimer: DISCLAIMER,
    });
  };
}
function rtusOn(U, dOf, jOf, label) {
  return (jd1, jd2) => {
    const list = U.rtus(dOf(jd1), dOf(jd2)).map((r) => Object.freeze({
      ...r,
      atJd: jOf(r.at),
      sankranti: Object.freeze({ ...r.sankranti, atJd: jOf(r.sankranti.at), punya: Object.freeze({ ...r.sankranti.punya, fromJd: jOf(r.sankranti.punya.from), toJd: jOf(r.sankranti.punya.to) }) }),
    }));
    return Object.freeze({
      ...(label || {}),
      jd1,
      jd2,
      ...VV(Object.freeze(list), 'rtu = floor(((rashi - 9) mod 12) / 2), 0 = Shishira (Makara + Kumbha); begins at the true sankranti of its first rashi', 'पाठ', 'U3: SS 14.10 with 14.9 (ED:6283, 6295); utsava.js rtus'),
      disclaimer: DISCLAIMER,
    });
  };
}
function saurNakshatrasOn(U, dOf, jOf, label) {
  return (jd1, jd2) => {
    const list = U.saurNakshatras(dOf(jd1), dOf(jd2)).map((n) => Object.freeze({ ...n, atJd: jOf(n.at) }));
    return Object.freeze({
      ...(label || {}),
      jd1,
      jd2,
      ...VV(Object.freeze(list), "true sidereal Sun = k x 13 deg 20' (k x 800', 0 = Ashvini)", 'पाठ (SS 2.64) + गणित', 'U4: SS 2.64; utsava.js saurNakshatras'),
      disclaimer: DISCLAIMER,
    });
  };
}
function ayanasOn(U, dOf, jOf, label) {
  return (jd1, jd2) => {
    const a = U.ayanas(dOf(jd1), dOf(jd2));
    const sankranti = Object.freeze(a.sankranti.map((s) => Object.freeze({
      ...s,
      atJd: jOf(s.at),
      punya: Object.freeze({ ...s.punya, fromJd: jOf(s.punya.from), toJd: jOf(s.punya.to) }),
    })));
    const sky = Object.freeze(a.sky.map((c) => Object.freeze({ ...c, atJd: jOf(c.at) })));
    const val = Object.freeze({ sankranti, sky });
    return Object.freeze({
      ...(label || {}),
      jd1,
      jd2,
      sankranti,
      sky,
      ...VV(val, a.sutra, a.pramana, a.source),
      disclaimer: DISCLAIMER,
    });
  };
}
const sankrantis = sankrantisOn(utsava, daysOfJd, jdOfDays, null);
const rtus = rtusOn(utsava, daysOfJd, jdOfDays, null);
const saurNakshatras = saurNakshatrasOn(utsava, daysOfJd, jdOfDays, null);
const ayanas = ayanasOn(utsava, daysOfJd, jdOfDays, null);
Object.defineProperty(sankrantis, 'on', { value: sankrantisOn });
Object.defineProperty(rtus, 'on', { value: rtusOn });
Object.defineProperty(saurNakshatras, 'on', { value: saurNakshatrasOn });
Object.defineProperty(ayanas, 'on', { value: ayanasOn });

/** The channel of every served name (APEX §3.14; the nava-kala channel idea): which lattice/record each number comes from. A test keeps
 *  this map complete. aside = the JD/clock/site doors (the only place a Julian day or a wall clock is read; gate 11). */
const CHANNELS = Object.freeze({
  star:     { modules: 'udaya-bija.js + ss8-dhruva.js', names: ['ayanamsha', 'ayanamshaText', 'lagna'] },
  graha:    { modules: 'bija-samskara.js (+ rahu-ketu-sandhi.js for the nodes: the lock channel inside grahas; parashara-hora-vargas.js cuts the vargas on the served places)', names: ['grahas', 'grahasAtDays', 'bijaPlaces', 'kula', 'kulaAtDays', 'vargas', 'vargasAtDays'] },
  calendar: { modules: 'patha/panchanga.js, utsava.js, muhurta.js, dasha.js on the bīja places', names: ['civilDay', 'panchanga', 'limbsAt', 'lunarMonth', 'festivals', 'utsavaRules', 'sankrantis', 'rtus', 'saurNakshatras', 'ayanas', 'calendar', 'utsava', 'muhurta', 'dasha', 'SUNRISE_RULES'] },
  kalpa:    { modules: 'patha/kala-dvara.js (the turn clock, N = 30⁸); patha/kala-vibhaga.js (the one cut of a cycle, the yāma) and patha/graha-ghadi.js (the graha clocks, the nine mānas, the pitṛ face)', names: ['faces', 'facesOfDays', 'facesOfTurnSpandas', 'K', 'ghadi', 'grahaGhadi'] },
  drk:      { modules: 'drk-lambana.js, drk-udaya.js, drk-grahana.js (what is seen from the place)', names: ['topocentric', 'shadow', 'solarTime', 'riseSet', 'eclipses'] },
  aside:    { modules: 'meridian.js (JD ↔ civil day, the meridian, deśāntara); bhugola-aside.js + bhugola-tirtha.json (places on the 24 jyās); patha/ss-udaya.js (a latitude\'s palabhā and a palabhā\'s latitude, on the 24 jyās); omni-cosmic-orchestrator.js (the disclaimer)', names: ['daysOfJd', 'jdOfDays', 'KALI_JD0', 'MERIDIAN_DEG', 'siteOf', 'palabhaOf', 'latitudeOfPalabha', 'sthana', 'tirthas', 'DISCLAIMER', 'CHANNELS'] },
  anka:     { modules: 'anka-sarani.js (verified गणित on the text counts; never feeds a śāstra number)', names: ['anka'] },
});

module.exports = Object.freeze({ SUNRISE_RULES, CHANNELS, facesOfTurnSpandas, facesOfDays, faces: (jd, lonEast) => facesOfDays(daysOfJd(jd), lonEast), ghadi, grahaGhadi,
  DISCLAIMER, MERIDIAN_DEG, KALI_JD0, daysOfJd, jdOfDays, siteOf, sthana, tirthas, anka,
  /** the palabhā (equinoctial noon shadow of the 12-aṅgula śaṅku, aṅgula) of a latitude in degrees, and back: both by the text's
   *  24 jyās (SS 2.31-2.32, 3.13-3.14 reversed; patha/ss-udaya.js palabhaOf, latitudeOfPalabha: its exact inverse, never an arctan) */
  palabhaOf: SU.palabhaOf, latitudeOfPalabha: SU.latitudeOfPalabha,
  grahas: (jd) => Object.assign(grahasAtDays(daysOfJd(jd)), { jd, disclaimer: DISCLAIMER }),   // no spread: the places stay lazy
  grahasAtDays, bijaPlaces, kulaAtDays, kula: (jd) => Object.assign(kulaAtDays(daysOfJd(jd)), { jd }),
  vargasAtDays, vargas: (jd, lat, lonEast) => Object.assign(vargasAtDays(daysOfJd(jd), lat, lonEast), { jd }),
  ayanamsha: (jd) => ayanamshaAtDays(daysOfJd(jd)),   // the pāṭha sibling of this number is ayanamshaText(jd); every door's pāṭha sibling: web-patha.js
  /** the text's own ayanāṃśa (SS 3.9–12: the libration, ±27°, 600 a yuga) at a day number — the pāṭha frame, never mixed with the served one (D12) */
  ayanamshaText: (jd) => UB.textAyanamsha(daysOfJd(jd)),
  /** sunrise, sunset of the civil day holding jd at a site, as day numbers (JD, UT) — the calendar's rule on the bīja Sun */
  civilDay: (jd, lat, lonEast, opts) => { const d = civilDayBy(daysOfJd(jd), siteOf(lat, lonEast), opts); return { ...d, sunriseJd: d.sunrise === null ? null : jdOfDays(d.sunrise), sunsetJd: d.sunset === undefined || d.sunset === null ? d.sunset : jdOfDays(d.sunset) }; },
  /** the five limbs of the civil day N (Kali day) at a site */
  /** the pañcāṅga of the day holding jd — the day runs sunrise to sunrise (SS 14.18 udayād udayaṃ bhānoḥ; K3): before the day's
   *  sunrise the instant belongs to the previous civil day's vāra and tithi-at-sunrise (calendar.civilDayOf) */
  panchanga: (jd, lat, lonEast, opts) => { const site = siteOf(lat, lonEast), d = civilDayBy(daysOfJd(jd), site, opts), S = sunriseOf(opts, site), p = calendar.panchanga(d.N, S.site, S.drk && !d.polar ? { ...S.opts, instants: { rise: d.sunrise, set: d.sunset, nextRise: d.nextSunrise } } : S.opts);   // 'drk': the limbs are counted from the rise that is shown
    const fb = d.drkFallback ? { drkFallback: d.drkFallback } : {};   // 'drk' asked, the text's instants or polar verdict served
    return { ...p, sunriseRule: S.key, ...fb }; },
  limbsAt: (jd) => calendar.limbsAt(daysOfJd(jd)),
  lunarMonth: (jd) => calendar.lunarMonth(daysOfJd(jd)),
  /** festivals between two day numbers at a site (D16: Smārta and Vaiṣṇava side by side); honours opts.sunrise (default 'patha') */
  festivals: (jd1, jd2, lat, lonEast, opts) => {
    const site = siteOf(lat, lonEast), S = sunriseOf(opts, site), t1 = daysOfJd(jd1), t2 = daysOfJd(jd2);
    if (!S.drk) return utsava.festivals(t1, t2, S.site, S.opts);
    const cache = new Map(), ev = (N, k) => { const id = `${N}:${k}`; if (cache.has(id)) return cache.get(id); const r = DU.riseSet(N, lat, lonEast, 'sun', k), v = r ? r.t : null; cache.set(id, v); return v; };
    return UT.withPanchanga({ ...calendar, sunrise: (N) => ev(N, 'rise'), sunset: (N) => ev(N, 'set') }).festivals(t1, t2, S.site, S.opts);
  },
  utsavaRules: utsava.RULES,
  sankrantis, rtus, saurNakshatras, ayanas,
  /** the Moon (or a graha) as seen from the place: SS 5 lambana/nati on the exact sphere (drk-lambana.js) — the jātaka stands on the surface */
  topocentric: (jd, lat, lonEast, body = 'moon', opts) => DL.topocentric(daysOfJd(jd), lat, lonEast, body, opts),
  /** pratyakṣa doors (drk-udaya.js): the gnomon's shadow (SS 3.1–3.8), apparent solar time (a Samrāṭ-yantra's dial), rising/setting seen from the place */
  shadow: (jd, lat, lonEast, shanku) => DU.shadow(daysOfJd(jd), lat, lonEast, shanku),
  solarTime: (jd, lonEast) => DU.solarTime(daysOfJd(jd), lonEast),
  riseSet: (jd, lat, lonEast, body, kind, opts) => { const r = DU.riseSet(Math.floor(daysOfJd(jd) + (lonEast - MERIDIAN_DEG) / 360), lat, lonEast, body, kind, opts); return r && { ...r, jd: jdOfDays(r.t) }; },
  // the eclipses as the sky shows them, on the owner's Drk-Siddhanta series (DK-3), with what the place sees
  eclipses: (jd1, jd2, lat, lonEast, opts) => { const DG = require('./drk-grahana.js'); return DG.withJd(DG.eclipses(daysOfJd(jd1), daysOfJd(jd2), lat === undefined || lat === null ? lat : { latitude: lat, longitude: lonEast }, opts), jdOfDays); },
  /** lagna and madhya-lagna on the udaya-bīja frame */
  lagna: (jd, lat, lonEast) => UB.lagna(daysOfJd(jd), lat, lonEast),
  calendar, utsava, muhurta, dasha, K,
});
