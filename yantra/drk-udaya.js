'use strict';
/**
 * प्रमाण: पाठ (SS 3.1–3.8 śaṅku and chāyā — the 12-aṅgula gnomon, palabhā, the noon shadow; 2.46, 2.61 udayāntara and cara —
 * why the Sun's hour is not the mean hour; 7.8–7.10 dṛkkarma for a body with latitude; SS 5 lambana for the Moon at the horizon)
 * · गणित (altitude on the exact sphere by madhava-ganita) · भारतीय-रूप·पुनर्मापित (udaya-bija's measured rotation, ε and ayanāṃśa)
 * · दृक्, named: standard refraction at the horizon 34′ (the text has none) · स्वामी-परम्परा: the owner's 'refracted' convention in udaya-bija — never दर्शन.
 *
 * drk-udaya.js — दृक्-उदय: what a person at a place sees against the sky, as numbers anyone can check with a stick or a dial:
 *   shadow(t, lat, lonEast, shankuAngula = 12)   the gnomon's shadow now: length (aṅgula), direction, the Sun's altitude/azimuth,
 *                                                 the noon shadow (ss-chaya 3.x) and the palabhā — SS 3.1–3.8, the cheapest dṛk-pramāṇa
 *   solarTime(t, lonEast)                         apparent solar time at the place (what a Samrāṭ-yantra's shadow reads), with the
 *                                                 mean time and their difference (udayāntara + bhujāntara, SS 2.46 — "equation of time")
 *   riseSet(N, lat, lonEast, body, kind, opts)    the body's rising/setting in civil day N at the place: convention 'text' (the centre
 *                                                 on the true horizon, geocentric — utsava.js's moonrise) or 'drk' (the upper limb,
 *                                                 refraction 34′, the Moon's lambana at the horizon — what the eye sees: Karvā-cauth)
 * Owner, 2026-10-31: the one engine takes these from the standalone's pratyakṣa steps (śaṅku-chāyā, Samrāṭ-yantra, candrodaya).
 */
const UB = require('./udaya-bija.js');
const MG = require('./madhava-ganita.js');
const BM = require('./bija-samskara.js');
const DL = require('./drk-lambana.js');
const CH = require('./patha/ss-chaya.js');
const RKS = require('./rahu-ketu-sandhi.js');

const MERIDIAN = require('./meridian.js').MERIDIAN_DEG;    // the served meridian (D13: the Mahākāleśvara jyotirliṅga, aside only)
const mod360 = (x) => ((x % 360) + 360) % 360, wrap = (x) => mod360(x + 180) - 180;
const REFRACTION_ARCMIN = 34, MOON_SEMIDIAMETER_MEAN_ARCMIN = 15.54, SUN_SEMIDIAMETER_ARCMIN = 16.0;

function placeOf(t, body) {
  if (body === 'rahu' || body === 'ketu') { const s = RKS.sandhi(t); return { lam: s[body].lon, beta: 0 }; }
  const g = BM.bijaGrahas(t).grahas[body]; if (!g) throw new RangeError(`drk-udaya: no graha "${body}"`);
  return { lam: mod360(g.lam), beta: g.beta || 0 };
}
/** altitude and azimuth (degrees; azimuth from north through east) of a nirayaṇa place (λ, β) at t from the site */
function altAz(t, lat, lonEast, lam, beta, f = UB.frame(t)) {
  const eq = UB.equatorial(t, lam, beta, f), theta = UB.lagna(t, lat, lonEast).ramc, H = wrap(theta - eq.ra);
  const sa = MG.jya(lat) * MG.jya(eq.dec) + MG.kojya(lat) * MG.kojya(eq.dec) * MG.kojya(H);
  const alt = MG.capaOfJya(Math.max(-1, Math.min(1, sa)));
  const az = mod360(MG.capa(-MG.kojya(eq.dec) * MG.jya(H), MG.jya(eq.dec) * MG.kojya(lat) - MG.kojya(eq.dec) * MG.jya(lat) * MG.kojya(H)));
  return { altitude: alt, azimuth: az, hourAngle: H, ra: eq.ra, dec: eq.dec };
}

/** SS 3.1–3.8: the 12-aṅgula gnomon now. The shadow points away from the Sun; its length is 12 × koṭi ÷ śaṅku. */
function shadow(t, lat, lonEast, shankuAngula = 12) {
  const sun = placeOf(t, 'sun'), aa = altAz(t, lat, lonEast, sun.lam, 0);
  const up = aa.altitude > 0;
  const chaya = up ? shankuAngula * MG.kojya(aa.altitude) / MG.jya(aa.altitude) : null;
  const palabha = shankuAngula * MG.jya(lat) / MG.kojya(lat), f = UB.frame(t), sayana = mod360(sun.lam + f.ayan);   // SS 3.17: palabhā = 12·tan φ (aṅgula), on madhava-ganita
  let noon = null; try { const n = CH.noonShadow(sayana, palabha); noon = { chayaAngula: n.chaya * shankuAngula / CH.SHANKU, dir: n.dir, nataArcmin: n.nataArcmin, krantiArcmin: n.krantiArcmin, rule: 'SS 3.14–3.19 as written: the text\'s ε (24°) and table, this instant\'s Sun' }; } catch (e) { noon = { error: e.message }; }
  const noonSphere = (() => { const tn = apparentNoon(t, lonEast), aa2 = altAz(tn, lat, lonEast, placeOf(tn, 'sun').lam, 0); const ch = aa2.altitude > 0 ? shankuAngula * MG.kojya(aa2.altitude) / MG.jya(aa2.altitude) : null; return { t: tn, chayaAngula: ch, dir: aa2.azimuth > 90 && aa2.azimuth < 270 ? 'N' : 'S', sunAltitudeDeg: aa2.altitude, rule: 'the sphere at apparent noon (udaya-bija ε and ayanāṃśa)' }; })();
  return { shankuAngula, sunUp: up, chayaAngula: chaya, chayaKarnaAngula: up ? Math.sqrt(shankuAngula ** 2 + chaya ** 2) : null,
    shadowAzimuthDeg: mod360(aa.azimuth + 180), sunAltitudeDeg: aa.altitude, sunAzimuthDeg: aa.azimuth,
    noonSphere, palabhaAngula: palabha, palabhaText: `${Math.floor(palabha)} aṅgula ${Math.round((palabha - Math.floor(palabha)) * 60)} vyaṅgula`, noon,
    note: 'SS 3.1–3.8 on the exact sphere (udaya-bija frame); shadow = 12·koṭi/śaṅku of the Sun\'s altitude; the noon shadow by ss-chaya' };
}

/** the instant of apparent noon of the civil day holding t at the place (the true Sun on the meridian), by bisection on its hour angle */
function apparentNoon(t, lonEast) {
  const day = Math.floor(t + (lonEast - MERIDIAN) / 360), t0 = day - (lonEast - MERIDIAN) / 360;     // local midnight
  let lo = t0 + 0.3, hi = t0 + 0.7; const H = (x) => altAz(x, 0, lonEast, placeOf(x, 'sun').lam, 0).hourAngle;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (H(m) < 0) lo = m; else hi = m; } return (lo + hi) / 2;
}
/** apparent solar time at the place (what a sundial reads) and the mean time: 12h + the true Sun's hour angle; and the
 *  difference udayāntara + bhujāntara (SS 2.46) — "the equation of time" in the text's own names. */
function solarTime(t, lonEast) {
  const f = UB.frame(t), sun = placeOf(t, 'sun'), aa = altAz(t, 0, lonEast, sun.lam, 0, f);
  const apparentHours = mod360(aa.hourAngle + 180) / 15;                      // 0 at local apparent midnight
  const c = BM.correctedMeans(t + BM.kalaBija(t, BM.patra().params.kala) / 86400, BM.patra().params).c;
  const meanRa = mod360(c.sun + f.ayan), meanH = wrap(UB.lagna(t, 0, lonEast).ramc - meanRa), meanHours = mod360(meanH + 180) / 15;
  const fmt = (h) => { const hh = Math.floor(h), m = (h - hh) * 60, mm = Math.floor(m), s = Math.round((m - mm) * 60); return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(s).padStart(2, '0')}`; };
  return { apparentHours, apparent: fmt(apparentHours), meanHours, mean: fmt(meanHours), equationMinutes: wrap((apparentHours - meanHours) * 15) * 4,
    note: 'apparent − mean = udayāntara + bhujāntara (SS 2.46); the dial of a Samrāṭ-yantra reads the apparent hour' };
}

/** rising/setting of a body in civil day N at the place. opts.convention: 'text' | 'drk' (default 'drk'); opts.limb 'upper' | 'centre' */
function riseSet(N, lat, lonEast, body = 'moon', kind = 'rise', opts = {}) {
  if (kind !== 'rise' && kind !== 'set') throw new RangeError('drk-udaya: kind is "rise" or "set"');
  const conv = opts.convention || 'drk', limb = opts.limb || (conv === 'drk' ? 'upper' : 'centre');
  const t0 = N - (lonEast - MERIDIAN) / 360, t1 = t0 + 1;                  // the civil day at the place: local midnight to midnight
  const h0 = (t) => {                                                       // the altitude of the centre at which the event is seen
    if (conv === 'text') return 0;
    let h = -REFRACTION_ARCMIN / 60;
    if (body === 'moon') { const hp = DL.topocentric(t, lat, lonEast, 'moon', opts).horizontalParallaxArcmin; h += hp / 60; if (limb === 'upper') h -= MOON_SEMIDIAMETER_MEAN_ARCMIN * (hp / 57.04) / 60; }
    else if (body === 'sun' && limb === 'upper') h -= SUN_SEMIDIAMETER_ARCMIN / 60;
    return h;
  };
  const f = (t) => { const p = placeOf(t, body); return altAz(t, lat, lonEast, p.lam, p.beta).altitude - h0(t); };
  const step = 1 / 96; let a = t0, fa = f(a);
  for (let b = a + step; b <= t1 + 1e-9; b += step) {
    const fb = f(b);
    if ((kind === 'rise' && fa <= 0 && fb > 0) || (kind === 'set' && fa >= 0 && fb < 0)) {
      let lo = a, hi = b, flo = fa; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2, fm = f(m); if ((fm > 0) === (flo > 0)) { lo = m; flo = fm; } else hi = m; }
      const tr = (lo + hi) / 2, p = placeOf(tr, body), aa = altAz(tr, lat, lonEast, p.lam, p.beta);
      return { t: tr, kind, body, convention: conv, limb, azimuthDeg: aa.azimuth, altitudeOfCentreDeg: aa.altitude, h0Deg: h0(tr), note: conv === 'drk' ? 'the upper limb on the refracted horizon (34′), the Moon by its lambana at the horizon' : 'the centre on the true horizon, geocentric (SS 3.42, as utsava.js)' };
    }
    a = b; fa = fb;
  }
  return null;
}

module.exports = Object.freeze({ shadow, solarTime, riseSet, altAz, apparentNoon, REFRACTION_ARCMIN, MOON_SEMIDIAMETER_MEAN_ARCMIN });
