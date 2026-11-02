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
const { DISCLAIMER } = require('./omni-cosmic-orchestrator');

const { KALI_JD0, MERIDIAN_DEG } = require('./meridian.js'), LANKA_OFFSET = MERIDIAN_DEG / 360;   // D13: 75.7682, aside only (meridian.js)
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
const ayanamshaAtDays = (t) => UB.ayanamsha(t);
const calendar = P.withPlaces(bijaPlaces, 'bīja (the text carried to the sky by the measured bīja)', ayanamshaAtDays);
const utsava = UT.withPanchanga(calendar), muhurta = MU.withPanchanga(calendar), dasha = DA.withPanchanga(calendar);
const siteOf = (lat, lonEast) => ({ latitude: lat, deshantara: lonEast - MERIDIAN_DEG });

module.exports = Object.freeze({
  DISCLAIMER, MERIDIAN_DEG, KALI_JD0, daysOfJd, jdOfDays, siteOf,
  grahas: (jd) => Object.assign(grahasAtDays(daysOfJd(jd)), { jd, disclaimer: DISCLAIMER }),   // no spread: the places stay lazy
  grahasAtDays, bijaPlaces,
  ayanamsha: (jd) => ayanamshaAtDays(daysOfJd(jd)),
  /** the text's own ayanāṃśa (SS 3.9–12: the libration, ±27°, 600 a yuga) at a day number — the pāṭha frame, never mixed with the served one (D12) */
  ayanamshaText: (jd) => UB.textAyanamsha(daysOfJd(jd)),
  /** sunrise, sunset of the civil day holding jd at a site, as day numbers (JD, UT) — the calendar's rule on the bīja Sun */
  civilDay: (jd, lat, lonEast, opts) => { const d = calendar.civilDayOf(daysOfJd(jd), siteOf(lat, lonEast), opts); return { ...d, sunriseJd: jdOfDays(d.sunrise), sunsetJd: d.sunset === undefined ? undefined : jdOfDays(d.sunset) }; },
  /** the five limbs of the civil day N (Kali day) at a site */
  /** the pañcāṅga of the day holding jd — the day runs sunrise to sunrise (SS 14.18 udayād udayaṃ bhānoḥ; K3): before the day's
   *  sunrise the instant belongs to the previous civil day's vāra and tithi-at-sunrise (calendar.civilDayOf) */
  panchanga: (jd, lat, lonEast, opts) => calendar.panchanga(calendar.civilDayOf(daysOfJd(jd), siteOf(lat, lonEast), opts).N, siteOf(lat, lonEast), opts),
  limbsAt: (jd) => calendar.limbsAt(daysOfJd(jd)),
  lunarMonth: (jd) => calendar.lunarMonth(daysOfJd(jd)),
  /** festivals between two day numbers at a site (D16: Smārta and Vaiṣṇava side by side) */
  festivals: (jd1, jd2, lat, lonEast, opts) => utsava.festivals(daysOfJd(jd1), daysOfJd(jd2), siteOf(lat, lonEast), opts),
  utsavaRules: utsava.RULES,
  /** the Moon (or a graha) as seen from the place: SS 5 lambana/nati on the exact sphere (drk-lambana.js) — the jātaka stands on the surface */
  topocentric: (jd, lat, lonEast, body = 'moon', opts) => DL.topocentric(daysOfJd(jd), lat, lonEast, body, opts),
  /** pratyakṣa doors (drk-udaya.js): the gnomon's shadow (SS 3.1–3.8), apparent solar time (a Samrāṭ-yantra's dial), rising/setting seen from the place */
  shadow: (jd, lat, lonEast, shanku) => DU.shadow(daysOfJd(jd), lat, lonEast, shanku),
  solarTime: (jd, lonEast) => DU.solarTime(daysOfJd(jd), lonEast),
  riseSet: (jd, lat, lonEast, body, kind, opts) => { const r = DU.riseSet(Math.floor(daysOfJd(jd) + (lonEast - MERIDIAN_DEG) / 360), lat, lonEast, body, kind, opts); return r && { ...r, jd: jdOfDays(r.t) }; },
  /** lagna and madhya-lagna on the udaya-bīja frame */
  lagna: (jd, lat, lonEast) => UB.lagna(daysOfJd(jd), lat, lonEast),
  calendar, utsava, muhurta, dasha, K,
});
