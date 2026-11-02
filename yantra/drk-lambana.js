'use strict';
/**
 * प्रमाण: पाठ (SS 1.59 the Earth's diameter 1,600 yojana; 12.85 / 7.14 the Moon's orbit 324,000 yojana — 15 yojana a kalā; SS 5
 * lambana/nati: the observer is on the surface, not at the centre — ss-grahana.js carries the text's own eclipse form) ·
 * गणित (the exact sphere: the Moon's place from the surface is its place from the centre less the observer's own vector, in the
 * text's manda-karṇa for the distance) · भारतीय-रूप·पुनर्मापित (one number re-measured: the Moon's mean distance in Earth-radii —
 * the text's 324,000 ÷ (2π·800) = 64.46 gives a greatest lambana of 53.3′; the sky gives 57–61′, so the mean is MOON_MEAN_DISTANCE
 * below, named, replaceable by the owner's own N-body distance) · never दर्शन.
 *
 * drk-lambana.js — दृक्-लम्बन: the Moon (or any graha) as seen from a place on the Earth's surface. The jātaka stands on the
 * surface; the text's lambana (SS 5) moves the Moon up to a degree toward the horizon. Owner, 2026-10-31: the one engine takes
 * this from the standalone's step 3 ("भू-पृष्ठीय चन्द्र-लम्बन"), on the engine's own frame and distance.
 *
 *   topocentric(t, lat, lonEast, body = 'moon') → { lon, lat (nirayaṇa, the frame in force), lambanaArcmin (λ_topo − λ_geo),
 *     natiArcmin (β_topo − β_geo), horizontalParallaxArcmin, distanceEarthRadii, altitudeDeg, hourAngleDeg, karnaRatio }
 *
 * The Moon's distance (opts.distanceLaw): 'area' (default) — r = mean ÷ √(gati ÷ madhya-gati), the swept-area law on the
 * served true motion (स्वामी-परम्परा — Pardeep Sehrawat's own rule, 2026-10-31: no verse states it; recorded in his name, SVAMI-GANITA §10.1); 'text-linear' — SS 5.7-5.9's own proxy, the greatest lambana
 * a fifteenth of the motion (HP = gati ÷ 15 × the re-measured factor), linear in the motion; 'karna' — the text's manda-karṇa
 * (SS 2.39-2.42), which over-swings the distance (the Moon's epicycle of 32° is a longitude device, not a distance).
 * Geometry: equatorial vectors in Earth-radii; the observer at geographic latitude φ on a sphere (the text's Earth is a sphere;
 * the flattening's 0.2° of latitude moves the Moon < 0.2′ — not modelled, said here); θ = the meridian's right ascension
 * (udaya-bija: the frame's rotation at the place). Trigonometry by madhava-ganita only.
 */
const UB = require('./udaya-bija.js');
const MG = require('./madhava-ganita.js');
const BM = require('./bija-samskara.js');
const S = require('./patha/sphuta.js');

const EARTH_DIAMETER_YOJANA = 1600;                       // SS 1.59
const MOON_ORBIT_YOJANA = 324000;                          // SS 12.85 (7.14: 15 yojana a kalā)
const TEXT_MEAN_DISTANCE = MOON_ORBIT_YOJANA / (2 * MG.PI * (EARTH_DIAMETER_YOJANA / 2));   // 64.46 Earth-radii, the text's own
/** the Moon's mean distance in Earth-radii, re-measured (384,399 km ÷ 6,378.137 km); the text's TEXT_MEAN_DISTANCE beside it */
const MOON_MEAN_DISTANCE = 60.2666;
const R = 3438;
const MOON_MEAN_MOTION = 360 * 57753336 / 1577917828;        // °/day, SS 1.29, 1.37 (13.17635)
const TEXT_HP_FACTOR = 57.04 / (MOON_MEAN_MOTION * 60 / 15);  // SS 5.7-5.9: HP = motion ÷ 15 — 52.7′ at the mean; the sky's 57.04′ (re-measured): × 1.0823
const mod360 = (x) => ((x % 360) + 360) % 360, wrap = (x) => mod360(x + 180) - 180;

/** the text's manda-karṇa of the Moon at t, as a ratio to R (SS 2.39-2.42: √((R + koṭiphala)² + bhujaphala²)) — > 1 toward the ucca */
function moonKarnaRatio(t) {
  const e = S.sphutaAtDays(t).equations.moon, k = mod360(e.kendra), p = e.paridhi;
  const bhujaphala = Math.abs(S.jya(k)) * p / 360, kotiphala = S.jya(mod360(k) + 90) * p / 360;
  return Math.sqrt((R + kotiphala) ** 2 + bhujaphala ** 2) / R;
}
const eqVec = (ra, dec, r) => [r * MG.kojya(dec) * MG.kojya(ra), r * MG.kojya(dec) * MG.jya(ra), r * MG.jya(dec)];
/** equatorial (sāyana, of date) → ecliptic of date, degrees: λ, β */
function eclipticOf(ra, dec, eps) {
  const sa = MG.jya(ra), ca = MG.kojya(ra), sd = MG.jya(dec), cd = MG.kojya(dec), se = MG.jya(eps), ce = MG.kojya(eps);
  const lam = MG.capa(sa * cd * ce + sd * se, ca * cd), beta = MG.capaOfJya(Math.max(-1, Math.min(1, sd * ce - cd * se * sa)));
  return { lam: mod360(lam), beta };
}

/** The graha as seen from the place (default the Moon — for the others the shift is under 1″ except the Sun's 9″). */
function topocentric(t, lat, lonEast, body = 'moon', opts = {}) {
  const g = BM.bijaGrahas(t).grahas[body]; if (!g) throw new RangeError(`drk-lambana: no graha "${body}"`);
  const f = UB.frame(t), L = UB.lagna(t, lat, lonEast), theta = L.ramc;                 // the meridian's right ascension (sāyana)
  const eq = UB.equatorial(t, g.lam, g.beta || 0, f);
  const law = opts.distanceLaw || 'area';
  const motion = () => { const a = BM.bijaGrahas(t - 0.5).grahas.moon.lam, b = BM.bijaGrahas(t + 0.5).grahas.moon.lam; return wrap(b - a); };   // the served true motion, °/day
  const rMoon = () => law === 'karna' ? (opts.meanDistance || MOON_MEAN_DISTANCE) * moonKarnaRatio(t)
    : law === 'text-linear' ? 1 / MG.jya(Math.min(89, TEXT_HP_FACTOR * motion() * 60 / 15 / 60))
    : (opts.meanDistance || MOON_MEAN_DISTANCE) / Math.sqrt(motion() / MOON_MEAN_MOTION);
  const r = body === 'moon' ? rMoon() : (opts.distanceEarthRadii || 23455 * (body === 'sun' ? 1 : 10));   // AU = 23,455 Earth-radii; the planets are far
  const M = eqVec(eq.ra, eq.dec, r), O = eqVec(theta, lat, 1);
  const T = [M[0] - O[0], M[1] - O[1], M[2] - O[2]], rT = Math.sqrt(T[0] ** 2 + T[1] ** 2 + T[2] ** 2);
  const raT = mod360(MG.capa(T[1], T[0])), decT = MG.capaOfJya(T[2] / rT);
  const ecl = eclipticOf(raT, decT, f.eps);
  const lonT = mod360(ecl.lam - f.ayan), latT = ecl.beta;
  const H = wrap(theta - eq.ra), altitude = MG.capaOfJya(MG.jya(lat) * MG.jya(eq.dec) + MG.kojya(lat) * MG.kojya(eq.dec) * MG.kojya(H));
  return { body, lon: lonT, lat: latT, geocentric: { lon: mod360(g.lam), lat: g.beta || 0 },
    lambanaArcmin: wrap(lonT - g.lam) * 60, natiArcmin: (latT - (g.beta || 0)) * 60,
    horizontalParallaxArcmin: MG.capaOfJya(1 / r) * 60, distanceEarthRadii: r, distanceLaw: body === 'moon' ? law : null, karnaRatio: body === 'moon' ? moonKarnaRatio(t) : null,
    altitudeDeg: altitude, hourAngleDeg: H, frame: 'the frame in force (udaya-bija ayanāṃśa on the way back)',
    note: 'SS 5 lambana/nati on the exact sphere; the observer on a spherical Earth at geographic latitude; the Moon\'s distance = the re-measured mean × the text\'s manda-karṇa' };
}
/** the same in another ayanāṃśa frame: pass the frame's ayanāṃśa (deg) — the shift itself is frame-free */
const inFrame = (res, ayanamshaDeg, engineAyanDeg) => ({ ...res, lon: mod360(res.lon + engineAyanDeg - ayanamshaDeg), geocentric: { ...res.geocentric, lon: mod360(res.geocentric.lon + engineAyanDeg - ayanamshaDeg) } });

module.exports = Object.freeze({ topocentric, moonKarnaRatio, inFrame, MOON_MEAN_DISTANCE, TEXT_MEAN_DISTANCE, MOON_MEAN_MOTION, TEXT_HP_FACTOR, EARTH_DIAMETER_YOJANA, MOON_ORBIT_YOJANA });
