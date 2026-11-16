'use strict';
/**
 * प्रमाण: दृक् + स्वामी-परम्परा (Pardeep Sehrawat). Value by value:
 *   स्वामी-परम्परा (Pardeep Sehrawat) — the Sun and the Moon: his Dṛk-Siddhānta series (its periodic and slow terms fitted to his
 *     EIH-1PN N-body; the series the dṛk tier of bharat-ephemeris-offline served), as this engine holds it on the lattice: the
 *     bandha tier, bandha-patra.json, read through purnanka-bandha-tantra.js — vectorB (the Earth heliocentric, the Moon geocentric,
 *     AU, in the series' sidereal ecliptic of date) and apparentB (his reduction: the Moon retarded by its own light's time, the Sun
 *     with the annual aberration); how closely the lattice holds the series is bandha-patra.json source.certification. The search
 *     is his: owner decision DK-3 (2026-10-08, "build ours now"); owner decision DK-5 gave the Moon's net +7′ horizon.
 *   भारतीय-रूप·पुनर्मापित — the frame the observer stands in, udaya-bija.js: ε (the text's 24°, SS 2.28, + measured bīja), the
 *     ayanāṃśa (the text's libration, SS 3.9–3.12, + measured bīja with the nodding), the star-rotation (SS 1.34's star-days +
 *     measured bīja), each measured against the dṛk tier's own frame 1850–2150 (the rms of each fit is in udaya-bija.json).
 *   दृक् — the clock: the civil day carried onto the series' uniform day by the kāla-bīja (bija-patra.json params.kala: the civil
 *     day's measured lag, an observation record, not a formula — bija-samskara.js step 6). And named references measured on the
 *     sky: the conventions of the shadow and the discs (each where it is written below; the citations are drik-grahana.js's, which
 *     marks them recalled, not checked against the texts): Danjon's shadow, the Moon's limb k, the Sun's semi-diameter at 1 AU, the
 *     Earth's ellipsoid, the refraction at the horizon, Bennett's refraction (display only).
 *   गणित — the geometry: the shadow cones, the discs and their overlap, exact.
 *   पाठ — the names of the phases only: sparśa (SS 4.16 "grāsa", glossed स्पर्श in the edition), madhya, mokṣa (SS 4.16,
 *     yantra/patha/editions/surya-siddhanta-full-edition.html:2837), nimīlana and unmīlana (SS 4.17, :2849 — "sakalagrahe": in a
 *     total eclipse only, so an annular site keeps its C2/C3 under contacts and null under these two names). The instants beside
 *     the names are this module's (दृक्), not the text's arithmetic: the text's own eclipse is patha/ss-grahana.js.
 *   Never दर्शन.
 *
 * drk-grahana.js — दृक्-ग्रहण: the lunar and solar eclipses as the sky shows them, searched on the owner's own Sun and Moon, with
 * what one place on the Earth sees of each. The port of bharat-ephemeris-offline drik-grahana.js (2026-10-08, DK-3) onto this
 * engine: the same search and the same shadow geometry; the Sun and the Moon from the series as this engine holds it (the bandha
 * tier); the frame and the clock from this engine's own measured records. No outside ephemeris and no outside Earth-orientation
 * model is here: where the old module read the dṛk tier's embedded precession–nutation, sidereal time and ΔT table, this one reads
 * udaya-bīja (the measured ε, ayanāṃśa and star-rotation) and the kāla-bīja.
 *
 *   eclipses(t1, t2, site, opts)   every eclipse whose greatest phase falls in [t1, t2] (civil days), oldest first:
 *     lunar { type 'penumbral' | 'partial' | 'total', max, magnitude (umbral; negative for a penumbral eclipse), umbralMagnitude,
 *             penumbralMagnitude, obscuration, gamma (Earth radii, + north), contacts { P1, U1, U2, U3, U4, P4 },
 *             phases { sparsha (U1), nimilana (U2), madhya, unmilana (U3), moksha (U4) }, semiDurationMinutes, radiiDeg,
 *             sunSiderealDeg, moonSiderealDeg, moonLatitudeDeg, kalaBijaSeconds,
 *             local { site, moonAltitudeDeg (each contact, max), visible (DK-5), visibleUpperLimb (drk-udaya's moonrise) } }
 *     solar { type 'partial' | 'annular' | 'total' | 'hybrid', typeAtGreatest, central, max, magnitude, obscuration, gamma,
 *             axisDistanceKm, greatest { latitude, longitude }, contacts { P1, P4, centralStart, centralEnd }, the places,
 *             kalaBijaSeconds, local { site, eclipsed, type, max, magnitude, obscuration, contacts { C1, C2, C3, C4 },
 *             phases { sparsha (C1), nimilana (C2, total only), madhya, unmilana (C3, total only), moksha (C4) }, sunAltitudeDeg,
 *             visible } }
 *     site: { latitude, longitude (east +) or deshantara (east of the served meridian), height (m) }; omitted, or without a
 *     latitude → the default site, the Mahākāleśvara jyotirliṅga as meridian.js writes it (D13); null → the global rows only.
 *     opts: { kinds: ['lunar', 'solar'] (default both); conventions: any of OWN_CONVENTIONS replaced (a labelled comparison);
 *     vectorSource(t) → { sun, sunDistAU, moon, moonDistAU } (apparent unit vectors on the true equator of date: another sky for a
 *     labelled comparison; rows made so carry source 'referee') }.
 *     null when the search window (t1 − 0.6 d … t2 + 0.6 d), or an eclipse's ±0.35-d window, leaves the span.
 *   geometryAt(t, site, opts)     the geometry at one instant straight from the series (no interpolant): lunar { gammaDeg, umbraDeg,
 *     penumbraDeg, moonDeg, axisDistanceKm, umbralMagnitude, penumbralMagnitude }, solar { axisDistanceKm, l1Km, l2Km, outlineKm },
 *     local { separationDeg, sunDeg, moonDeg, moonUmbraDeg, magnitude, obscuration, axisDistanceKm, sunAltitudeDeg,
 *     moonGeocentricAltitudeDeg }; null outside the span.
 *   withJd(rows, jdOfDays)        the rows with a `jd` mirror of every instant, made by the door's own day-number function (web.js
 *     passes meridian.js jdOfDays): the Julian day stays at the door; this module counts civil days only.
 *   span()                        [first, last] civil day served.
 * TIME: civil days t since midnight at Laṅkā at the Kali start (SS 1.45–47), counted on the served meridian (meridian.js, D13). The
 *   series runs on its uniform day τ = the record's own day + the kāla-bīja (purnanka-bandha-tantra.js tauOf). Every instant out is a
 *   civil day; kalaBijaSeconds says how far the civil day lags the uniform day at that instant.
 * SPAN: the window on which the engine measured the owner's sky (bija-patra.json `window`, 1850–2150: the udaya-bīja and the bīja
 *   were measured on it, the kāla-bīja's knots cover it, and the series is certified on the same years). Outside it every entry
 *   returns null (EDGE RULE, as DK-1: never filled from elsewhere).
 * GEOMETRY (as drik-grahana.js):
 *   Positions: the apparent geocentric Sun and Moon of the series, turned onto the true equator and equinox of date by the
 *     udaya-bīja frame: θ about the ecliptic's pole (θ = the measured ayanāṃśa of the IAE zero less the record's frame constant,
 *     bandha-patra.json frame.offsetDeg, so that series λ + θ = the true sāyana λ), then ε about the equinox line. The shadow axis
 *     is the ray from the Sun through the Earth (lunar) or the Moon (solar), through the apparent places (the Besselian convention).
 *   Lunar: Danjon's shadow ρ_u = DANJON·π☾ + π☉ − s☉, ρ_p = DANJON·π☾ + π☉ + s☉; magnitudes (ρ + s☾ − γ)/(2 s☾), γ the Moon's
 *     angular distance from the axis; contacts P1/P4 at γ = ρ_p + s☾, U1/U4 at γ = ρ_u + s☾, U2/U3 at γ = ρ_u − s☾; the greatest
 *     eclipse at the least linear distance of the Moon's centre from the axis.
 *   Solar, global: the cones tangent to the Sun and the Moon (sin f1 = (R☉ + R☾)/|S − M|, sin f2 = (R☉ − R☾′)/|S − M|; l1, l2 on
 *     the plane through the Earth's centre normal to the axis); the greatest eclipse when the axis passes nearest the Earth's
 *     centre; the flattening by scaling the polar coordinate by 1/(1 − f) (exact for the axis, close for the cones); the type
 *     (central, total, annular, hybrid, partial) decided as drik-grahana.js decides it.
 *   Solar, local: topocentric discs (the observer on the ellipsoid under the measured star-rotation): C1/C4 at σ = s☉ + s☾, C2/C3
 *     at σ = |s☉ − s☾′|, the maximum at the observer's least distance from the axis; magnitude (s☉ + s☾ − σ)/(2 s☉), or s☾/s☉ in
 *     the central phase; obscuration the covered part of the Sun's disc.
 *   Between seven series evaluations per eclipse the apparent Sun and Moon and the two frame angles are carried by a Chebyshev
 *     interpolant (±0.35 d); every contact and maximum is fixed to 1e-9 day. Trigonometry: Mādhava's series only (the bandha
 *     tier's jyā/koṭijyā, madhava-ganita's arc); no library trigonometry on this path.
 * HONESTY (carried from the dṛk tier): the N-body behind the series is restarted from the JPL states every 720 days, so its
 *   agreement with JPL is not independence from it; the kāla-bīja's knots were read from the dṛk tier's own clock record
 *   (tantra/bija-mapana/seal-patra.js), which after 2027 is a prediction, so a civil instant after 2027 carries that uncertainty.
 */
const { Q, N_SPANDAS } = require('./spanda-lattice.js');
const BT = require('./purnanka-bandha-tantra.js');   // the bandha tier: the owner's Dṛk-Siddhānta series on the lattice
const UB = require('./udaya-bija.js');               // the measured frame: ε, ayanāṃśa, star-rotation; the Sun's refracted horizon
const MG = require('./madhava-ganita.js');           // Mādhava's π and arc
const BM = require('./bija-samskara.js');            // the kāla-bīja and the measured window (bija-patra.json)
const MER = require('./meridian.js');                // the served meridian, the default site, a record's own day (D13)
const DH = require('./ss8-dhruva.js');               // the served zero: Citrā at 180° (D21)
const DU = require('./drk-udaya.js');                // the refraction at the horizon (the engine's moonrise convention)

// ── Mādhava's sine and arc ──────────────────────────────────────────────────────────────────────────────────────────────
const PI = MG.PI, DEG = PI / 180, ARCSEC = DEG / 3600;
const TWO_PI_OVER_N = 2 * PI / Number(N_SPANDAS);
/** [jyā, koṭijyā] of an angle in radians: Mādhava's series, the quadrant taken on the lattice (purnanka-bandha-tantra.js jyaK). */
const sc = (rad) => BT.jyaK(rad / TWO_PI_OVER_N);
const sin = (rad) => sc(rad)[0];
/** the arc of (y, x), radians in (−π, π]: Mādhava's arc series with the tri-karaṇī step (madhava-ganita.js capa). */
const atan2 = (y, x) => { const d = MG.capa(y, x); return (d > 180 ? d - 360 : d) * DEG; };
const clamp1 = (x) => Math.max(-1, Math.min(1, x));
const asin = (x) => { const s = clamp1(x); return atan2(s, Math.sqrt(1 - s * s)); };
const acos = (x) => { const c = clamp1(x); return atan2(Math.sqrt(1 - c * c), c); };

// ── the conventions: numbers no door of the engine gives, each labelled (the citations are drik-grahana.js's) ─────────────
/** स्वामी-परम्परा (Pardeep Sehrawat) · दृक्: the unit of the series' distances, the AU of his N-body (gurutva/dop853-nbody.js AU_KM, the
 *  IAU 2012 value). Written here because yantra/ reaches nothing outside yantra/ (tools/gates.js gate 2); the same number. */
const AU_KM = 149597870.7;
/** दृक्: the Earth's ellipsoid, IERS Conventions 2010 table 1.1 — a (km) and 1/f; the measured tiers' solar eclipse
 *  (patha/samskara.js) takes the same f. */
const EARTH_A_KM = 6378.1366, EARTH_INV_F = 298.25642;
/** दृक्: the Moon's radius in Earth equatorial radii — 0.2725076 the mean limb (lunar eclipses, the solar penumbral contacts and
 *  magnitudes; IAU 1982), 0.272281 the smaller value for the solar umbral/antumbral contacts and the total/annular decision.
 *  patha/samskara.js takes the same two. */
const K_MEAN = 0.2725076, K_UMBRA = 0.272281;
/** दृक्: the Sun's semi-diameter at 1 AU, arcseconds (Auwers) — "the own series' convention", as patha/samskara.js names it. */
const SUN_SD_1AU_ARCSEC = 959.63;
/** दृक्: Danjon's rule (1951) — the Earth's radius enlarged by 1/85 for its air and reduced by 1/594 for its oblateness. */
const DANJON = 1 + 1 / 85 - 1 / 594;
/** स्वामी-परम्परा (Pardeep Sehrawat), owner decision DK-5: the Moon's centre on a net +7′ geocentric horizon (its parallax less the
 *  refraction and its semi-diameter) — the dṛk tier's moonrise. */
const MOON_HORIZON_DEG = 7 / 60;
/** दृक्: the Sun's centre 50′ below the true horizon when its upper limb is seen on it (34′ refraction + 16′): udaya-bija.js. */
const SUN_HORIZON_DEG = UB.HORIZON.refracted;
/** दृक्: the refraction at the horizon (drk-udaya.js REFRACTION_ARCMIN, the engine's moonrise convention). */
const REFRACTION_ARCMIN = DU.REFRACTION_ARCMIN;
/** the search's own steps (drik-grahana.js, DK-3): seven Chebyshev nodes over ±0.35 d at each syzygy; the greatest phase sought
 *  within ±0.3 d; the asked window widened by 0.6 d each side; no eclipse is possible when the Moon is more than 1.8° from the
 *  ecliptic at the geometric syzygy (a search aid only). */
const NODES = 7, HALF_WINDOW = 0.35, SEARCH_HALF = 0.3, EDGE_MARGIN = 0.6, PRUNE_LAT_DEG = 1.8;

const EARTH_F = 1 / EARTH_INV_F, EARTH_E2 = EARTH_F * (2 - EARTH_F), ONE_MINUS_F = 1 - EARTH_F;
const EARTH_B_KM = EARTH_A_KM * ONE_MINUS_F;
const SUN_R_KM = AU_KM * sin(SUN_SD_1AU_ARCSEC * ARCSEC);
const MOON_R_KM = K_MEAN * EARTH_A_KM, MOON_R_UMBRA_KM = K_UMBRA * EARTH_A_KM;
/** The shadow conventions (km). These are the defaults; opts.conventions may replace any of them (a labelled comparison). Lunar
 *  shadow radii: ρ = lunarParallaxFactor·π☾ + lunarSunParallaxFactor·π☉ ∓ s☉, π from the equatorial radius a. */
const OWN_CONVENTIONS = Object.freeze({ name: 'own: Danjon; k = 0.2725076 / 0.272281; Sun 959.63″ at 1 AU',
  sunRadiusKm: SUN_R_KM, moonRadiusKm: MOON_R_KM, moonUmbraRadiusKm: MOON_R_UMBRA_KM,
  lunarParallaxFactor: DANJON, lunarSunParallaxFactor: 1,
  penumbraEarthSphereKm: null });   // null: the ellipsoid; a number: a sphere of that radius for the global penumbra test
const conventionsOf = (o) => Object.freeze(Object.assign({}, OWN_CONVENTIONS, (o && o.conventions) || {}));

const PRAMANA = 'दृक् (the conventions of the shadow and the discs; the horizons) + स्वामी-परम्परा (Pardeep Sehrawat) (the Sun and the Moon: '
  + 'his Dṛk-Siddhānta series fitted to his EIH-1PN N-body, on the lattice as the bandha tier; owner decisions DK-3 and DK-5) · the frame '
  + 'भारतीय-रूप·पुनर्मापित (udaya-bīja) · the clock दृक् (the kāla-bīja, an observation record) · the geometry गणित · the phase names पाठ (SS 4.16-4.17)';
const LABEL = "Eclipses searched on the owner's Dṛk-Siddhānta series (the bandha tier): lunar with Danjon's shadow, solar by the shadow "
  + "cones on the IERS 2010 ellipsoid, with what the site sees (default: the Mahākāleśvara site of meridian.js).";

// ── small vector helpers ────────────────────────────────────────────────────────────────────────────────────────────────
const n360 = (x) => ((x % 360) + 360) % 360;
const wrap180 = (x) => { const y = n360(x); return y > 180 ? y - 360 : y; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scl = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => Math.hypot(a[0], a[1], a[2]), unit = (a) => scl(a, 1 / nrm(a));
const angle = (a, b) => atan2(nrm(cross(a, b)), dot(a, b));
const dilate = (v) => [v[0], v[1], v[2] / ONE_MINUS_F], undilate = (v) => [v[0], v[1], v[2] * ONE_MINUS_F];

/** Fraction of disc 1 (radius r1) covered by disc 2 (radius r2) at centre distance d (planar; small angles). गणित */
function overlapFraction(r1, r2, d) {
  if (d >= r1 + r2) return 0;
  if (d <= Math.abs(r1 - r2)) return r2 >= r1 ? 1 : (r2 * r2) / (r1 * r1);
  const c1 = clamp1((d * d + r1 * r1 - r2 * r2) / (2 * d * r1));
  const c2 = clamp1((d * d + r2 * r2 - r1 * r1) / (2 * d * r2));
  const k = Math.max(0, (-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2));
  return (r1 * r1 * acos(c1) + r2 * r2 * acos(c2) - 0.5 * Math.sqrt(k)) / (PI * r1 * r1);
}

/** दृक्: Bennett's (1982) refraction in degrees from the true geometric altitude altDeg — display only (the contacts are geometric). */
function refractionDeg(altDeg) {
  if (altDeg < -90 || altDeg > 90) return 0;
  const c = Math.max(-1, altDeg), [s, co] = sc((c + 10.3 / (c + 5.11)) * DEG);
  const r = 1.02 * co / s / 60;
  return altDeg < -1 ? r * (altDeg + 90) / 89 : r;
}

// ── the span, the clock and the frame ───────────────────────────────────────────────────────────────────────────────────
const OUT = Object.freeze({ outOfSpan: true });
let SPAN = null;
/** [first, last] civil day served: bija-patra.json `window` (the owner's sky as the engine measured it) on the served day count. */
function span() {
  if (!SPAN) { const W = BM.patra().window; SPAN = Object.freeze([MER.daysOfJd(W.fromJD), MER.daysOfJd(W.toJD)]); }
  return SPAN.slice();
}
const inSpan = (t) => { const s = SPAN || (span(), SPAN); return t >= s[0] && t <= s[1]; };
/** a civil instant on the 1e-9-day grid (86 µs), as the exact rational the bandha tier takes */
const tQ = (t) => Q(BigInt(Math.round(t * 1e9)), 1000000000n);
/** civil t → the series' uniform day τ: the record's own day + the kāla-bīja (purnanka-bandha-tantra.js tauOf) */
const tauAt = (t) => BT.tauOf(tQ(t));
/** the kāla-bīja at civil t: seconds by which the civil day lags the series' uniform day (bija-patra.json params.kala) */
const kalaBijaSeconds = (t) => BM.kalaBija(MER.recordDays(t), BM.patra().params.kala);
/** the frame at civil t, degrees: θ turns the series' frame onto the true equinox of date (series λ + θ = the true sāyana λ), ε the
 *  measured obliquity of date (udaya-bija.js ayanamshaIAE and epsilon; bandha-patra.json frame.offsetDeg) */
const frameAt = (t) => ({ theta: UB.ayanamshaIAE(t) - BT.patra().frame.offsetDeg, eps: UB.epsilon(t) });
/** the Greenwich meridian's sāyana place (its right ascension), degrees, at civil t: udaya-bija.js rotation (the measured star-rotation) */
const gastAt = (t) => UB.rotation(t);
/** the series' frame → the true equator and equinox of date: θ about the ecliptic's pole, then ε about the equinox line */
function toTrueEquator(u, thetaDeg, epsDeg) {
  const [s, c] = sc(thetaDeg * DEG), x = u[0] * c - u[1] * s, y = u[0] * s + u[1] * c, z = u[2];
  const [se, ce] = sc(epsDeg * DEG);
  return [x, y * ce - z * se, y * se + z * ce];
}
/** the apparent geocentric Sun and Moon at civil t in the series' frame: position vectors (AU) and unit vectors (apparentB) */
function apparentSeries(t) {
  if (!inSpan(t)) throw OUT;
  const tau = tauAt(t), s = BT.apparentB('sun', tau), m = BT.apparentB('moon', tau);
  return { sun: scl(s.u, s.dist), moon: scl(m.u, m.dist), su: s.u, mu: m.u };
}
/** a state from the two apparent position vectors (AU) on the true equator of date */
function stateOf(t, S, M) {
  const dSau = nrm(S), dMau = nrm(M);
  const s = { t, us: scl(S, 1 / dSau), um: scl(M, 1 / dMau), dS: dSau * AU_KM, dM: dMau * AU_KM };
  s.S = scl(s.us, s.dS); s.M = scl(s.um, s.dM);
  return s;
}
/** the state straight from the series (or the comparison source) at civil t; null outside the span */
function stateAt(t, src) {
  if (!inSpan(t)) return null;
  if (src) { const v = src(t); return stateOf(t, scl(v.sun, v.sunDistAU), scl(v.moon, v.moonDistAU)); }
  const p = apparentSeries(t), f = frameAt(t);
  return stateOf(t, toTrueEquator(p.sun, f.theta, f.eps), toTrueEquator(p.moon, f.theta, f.eps));
}

// ── the Chebyshev interpolant of the apparent Sun and Moon (series frame, AU) and the frame angles over [cT − 0.35, cT + 0.35] ──
function buildWindow(cT, src) {
  const a = cT - HALF_WINDOW, b = cT + HALF_WINDOW, N = NODES, fs = [];
  for (let k = 0; k < N; k++) {
    const x = sc(PI * (k + 0.5) / N)[1], t = a + (b - a) * (x + 1) / 2;
    if (src) { if (!inSpan(t)) throw OUT; const v = src(t); fs.push([...scl(v.sun, v.sunDistAU), ...scl(v.moon, v.moonDistAU)]); continue; }
    const p = apparentSeries(t), f = frameAt(t);
    fs.push([...p.sun, ...p.moon, f.theta, f.eps]);
  }
  const dim = fs[0].length, c = [];
  for (let j = 0; j < N; j++) {
    const cj = new Array(dim).fill(0);
    for (let k = 0; k < N; k++) { const w = sc(PI * j * (k + 0.5) / N)[1]; for (let d = 0; d < dim; d++) cj[d] += fs[k][d] * w; }
    for (let d = 0; d < dim; d++) cj[d] *= 2 / N;
    c.push(cj);
  }
  const at = (t) => {
    if (!(t >= a - 1e-9 && t <= b + 1e-9)) throw new Error('drk-grahana: interpolant queried outside its window');
    const x = (2 * t - a - b) / (b - a), out = new Array(dim);
    for (let d = 0; d < dim; d++) { let b1 = 0, b2 = 0; for (let j = N - 1; j >= 1; j--) { const tmp = 2 * x * b1 - b2 + c[j][d]; b2 = b1; b1 = tmp; } out[d] = x * b1 - b2 + c[0][d] / 2; }
    return out;
  };
  const cache = new Map();
  /** the geocentric apparent Sun and Moon on the true equator of date, km, at civil t */
  const state = (t) => {
    let s = cache.get(t); if (s) return s;
    const v = at(t);
    s = src ? stateOf(t, [v[0], v[1], v[2]], [v[3], v[4], v[5]])
      : stateOf(t, toTrueEquator([v[0], v[1], v[2]], v[6], v[7]), toTrueEquator([v[3], v[4], v[5]], v[6], v[7]));
    if (cache.size > 4096) cache.clear();
    cache.set(t, s); return s;
  };
  return { a, b, state, source: src ? 'referee' : 'own' };
}

// ── one-dimensional searches on the interpolant ─────────────────────────────────────────────────────────────────────────
/** Global minimum of f on [a, b]: a 48-point scan, then golden section on the best bracket, to 1e-9 d. */
function minimise(f, a, b) {
  const n = 48; let best = 0, fb = Infinity; const xs = [], ys = [];
  for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, y = f(x); xs.push(x); ys.push(y); if (y < fb) { fb = y; best = i; } }
  let lo = xs[Math.max(0, best - 1)], hi = xs[Math.min(n, best + 1)];
  const g = (Math.sqrt(5) - 1) / 2;
  let x1 = hi - g * (hi - lo), x2 = lo + g * (hi - lo), f1 = f(x1), f2 = f(x2);
  for (let k = 0; k < 200 && hi - lo > 1e-9; k++) {
    if (f1 < f2) { hi = x2; x2 = x1; f2 = f1; x1 = hi - g * (hi - lo); f1 = f(x1); }
    else { lo = x1; x1 = x2; f1 = f2; x2 = lo + g * (hi - lo); f2 = f(x2); }
  }
  const x = (lo + hi) / 2;
  return { x, f: f(x) };
}
/** The root of f between x0 (f < 0) and x1 (f > 0) by bisection with a secant step, to 1e-9 d; null if f does not change sign. */
function findRoot(f, x0, x1) {
  let a = x0, b = x1, fa = f(a), fb = f(b);
  if (!(fa < 0 && fb > 0)) return null;
  for (let k = 0; k < 200 && Math.abs(b - a) > 1e-9; k++) {
    let m = a - fa * (b - a) / (fb - fa);
    if (!(m > Math.min(a, b) && m < Math.max(a, b)) || k % 3 === 2) m = (a + b) / 2;
    const fm = f(m);
    if (fm < 0) { a = m; fa = fm; } else { b = m; fb = fm; }
  }
  return (a + b) / 2;
}

// ── lunar eclipses ──────────────────────────────────────────────────────────────────────────────────────────────────────
function lunarGeometry(s, C) {
  const axis = scl(s.us, -1), gam = angle(s.um, axis);
  const piM = asin(EARTH_A_KM / s.dM), piS = asin(EARTH_A_KM / s.dS), sS = asin(C.sunRadiusKm / s.dS), sM = asin(C.moonRadiusKm / s.dM);
  const e = C.lunarParallaxFactor * piM + C.lunarSunParallaxFactor * piS;
  return { gam, piM, piS, sS, sM, ru: e - sS, rp: e + sS, axis, rKm: s.dM * sin(gam) };
}
function lunarAt(W, cT, C) {
  const lo = cT - SEARCH_HALF, hi = cT + SEARCH_HALF;
  const g = (t) => lunarGeometry(W.state(t), C);
  // the greatest eclipse: the Moon's centre nearest the shadow axis (the linear distance, as the canon's gamma)
  const mx = minimise((t) => g(t).rKm, lo, hi), t0 = mx.x, G = g(t0);
  const penMag = (G.rp + G.sM - G.gam) / (2 * G.sM), umbMag = (G.ru + G.sM - G.gam) / (2 * G.sM);
  if (!(penMag > 0)) return null;
  const type = umbMag >= 1 ? 'total' : (umbMag > 0 ? 'partial' : 'penumbral');
  // f = R − γ is > 0 inside a phase and < 0 outside it; findRoot() wants f(x0) < 0 < f(x1)
  const pair = (fR) => {
    const f = (t) => { const q = g(t); return fR(q) - q.gam; };
    if (!(f(t0) > 0)) return [null, null];
    return [findRoot(f, lo, t0), findRoot((t) => -f(t), t0, hi)];
  };
  const [P1, P4] = pair((q) => q.rp + q.sM);
  const [U1, U4] = umbMag > 0 ? pair((q) => q.ru + q.sM) : [null, null];
  const [U2, U3] = umbMag >= 1 ? pair((q) => q.ru - q.sM) : [null, null];
  if (P1 === null || P4 === null) throw new Error('drk-grahana: lunar contacts not bracketed inside the window');
  const s0 = W.state(t0);
  // signed gamma: + when the Moon passes north of the axis (the true equator of date), in Earth equatorial radii
  const north = unit(sub([0, 0, 1], scl(G.axis, G.axis[2])));
  const off = sub(s0.um, scl(G.axis, dot(s0.um, G.axis)));
  const gammaER = Math.sign(dot(off, north) || 1) * G.rKm / EARTH_A_KM;
  return { t0, type, penMag, umbMag, obscuration: umbMag >= 1 ? 1 : (umbMag > 0 ? overlapFraction(G.sM, G.ru, G.gam) : 0), gammaER,
    contacts: { P1, U1, U2, U3, U4, P4 }, radii: { penumbraDeg: G.rp / DEG, umbraDeg: G.ru / DEG, moonDeg: G.sM / DEG } };
}

// ── solar eclipses ──────────────────────────────────────────────────────────────────────────────────────────────────────
function solarGeometry(s, C) {
  const SM = sub(s.S, s.M), dSM = nrm(SM), g = scl(SM, 1 / dSM);
  const z = dot(s.M, g), foot = sub(s.M, scl(g, z));                  // the axis' nearest point to the Earth's centre
  const sf1 = (C.sunRadiusKm + C.moonRadiusKm) / dSM, sf2 = (C.sunRadiusKm - C.moonUmbraRadiusKm) / dSM;
  const cf1 = Math.sqrt(1 - sf1 * sf1), cf2 = Math.sqrt(1 - sf2 * sf2);
  const l1 = z * sf1 / cf1 + C.moonRadiusKm / cf1, l2 = z * sf2 / cf2 - C.moonUmbraRadiusKm / cf2;
  // the same axis with the polar coordinate scaled by 1/(1 − f): the Earth becomes a sphere of radius a (exact for whether and
  // where the axis meets the ellipsoid)
  const Md = dilate(s.M), gd = dilate(g), gdu = unit(gd), footD = sub(Md, scl(gdu, dot(Md, gdu)));
  // the Earth's outline seen along the axis: its extent toward the axis is the ellipsoid's support function h(n), n the unit
  // vector from the centre toward the axis (in the plane normal to it)
  const gammaKm = nrm(foot), n = scl(foot, 1 / gammaKm);
  const h = Math.sqrt(EARTH_A_KM * EARTH_A_KM * (1 - n[2] * n[2]) + EARTH_B_KM * EARTH_B_KM * n[2] * n[2]);
  return { g, z, foot, gammaKm, n, h, l1, l2, Md, gdu, footD, dD: nrm(footD) };
}
/** The ellipsoid's support point in direction n (the limb point nearest the axis when the axis misses the Earth). */
function supportPoint(n, h) { return [EARTH_A_KM * EARTH_A_KM * n[0] / h, EARTH_A_KM * EARTH_A_KM * n[1] / h, EARTH_B_KM * EARTH_B_KM * n[2] / h]; }
/** The near-side meeting of the axis with the ellipsoid (geocentric km), or null. */
function axisSurfacePoint(G) {
  const b = dot(G.Md, G.gdu), c = dot(G.Md, G.Md) - EARTH_A_KM * EARTH_A_KM, disc = b * b - c;
  if (disc < 0) return null;
  const lam = b - Math.sqrt(disc);                                     // from the Moon toward the Earth along −g
  return undilate(sub(G.Md, scl(G.gdu, lam)));
}
/** geodetic latitude and east longitude (degrees) of a geocentric point P (km) under the star-rotation gastDeg */
function geodeticOf(P, gastDeg) {
  const rho = Math.hypot(P[0], P[1]);
  return { latitude: atan2(P[2], ONE_MINUS_F * ONE_MINUS_F * rho) / DEG, longitude: wrap180(atan2(P[1], P[0]) / DEG - gastDeg) };
}
/** the observer on the ellipsoid (km, the true equator of date) and the local vertical, under the star-rotation gastDeg */
function observerKm(latDeg, lonEastDeg, heightKm, gastDeg) {
  const [sp, cp] = sc(latDeg * DEG), [st, ct] = sc((gastDeg + lonEastDeg) * DEG);
  const N = EARTH_A_KM / Math.sqrt(1 - EARTH_E2 * sp * sp);
  const O = [(N + heightKm) * cp * ct, (N + heightKm) * cp * st, (N * (1 - EARTH_E2) + heightKm) * sp];
  return { O, up: [cp * ct, cp * st, sp] };
}
/** Topocentric disc geometry at an observer position O (km); mKm = the observer's distance from the shadow axis. */
function topo(s, O, C) {
  const S = sub(s.S, O), M = sub(s.M, O), dS = nrm(S), dM = nrm(M);
  const g = unit(sub(s.S, s.M)), OM = scl(M, -1), mKm = nrm(sub(OM, scl(g, dot(OM, g))));
  return { sigma: angle(S, M), sS: asin(C.sunRadiusKm / dS), sM: asin(C.moonRadiusKm / dM), sMu: asin(C.moonUmbraRadiusKm / dM), mKm };
}
const magnitudeOf = (q) => (q.sigma <= Math.abs(q.sS - q.sM) ? q.sM / q.sS : (q.sS + q.sM - q.sigma) / (2 * q.sS));
const obscurationOf = (q) => overlapFraction(q.sS, q.sM, q.sigma);

function solarAt(W, cT, C) {
  const lo = cT - SEARCH_HALF, hi = cT + SEARCH_HALF;
  const g = (t) => solarGeometry(W.state(t), C);
  const mx = minimise((t) => g(t).gammaKm, lo, hi), t0 = mx.x, G = g(t0);
  // the penumbra reaches the Earth when the axis is nearer than the Earth's outline plus the penumbral radius
  const pen = C.penumbraEarthSphereKm ? (t) => { const q = g(t); return q.gammaKm - C.penumbraEarthSphereKm - q.l1; }
    : (t) => { const q = g(t); return q.gammaKm - q.h - q.l1; };
  const pm = minimise(pen, lo, hi);
  if (!(pm.f < 0)) return null;
  const s0 = W.state(t0), gast0 = gastAt(t0);
  const P = axisSurfacePoint(G), central = P !== null;
  let type, typeAtGreatest, point, q0;
  if (central) {
    q0 = topo(s0, P, C); point = geodeticOf(P, gast0);
    typeAtGreatest = q0.sMu > q0.sS ? 'total' : 'annular'; type = typeAtGreatest;
  } else {
    const Pl = supportPoint(G.n, G.h);                                  // the limb point nearest the axis
    q0 = topo(s0, Pl, C); point = geodeticOf(Pl, gast0);
    typeAtGreatest = 'partial';
    type = G.gammaKm - G.h < Math.abs(G.l2) ? (G.l2 < 0 ? 'total' : 'annular') : 'partial';
  }
  // the central line: the axis enters and leaves the Earth (dilated distance = a)
  let centralStart = null, centralEnd = null;
  if (central) {
    const f = (t) => g(t).dD - EARTH_A_KM;
    centralStart = findRoot((t) => -f(t), lo, t0); centralEnd = findRoot((t) => f(t), t0, hi);
    if (typeAtGreatest === 'total') {
      for (const te of [centralStart, centralEnd]) {
        if (te === null) continue;
        const Ge = g(te), Pe = undilate(scl(unit(Ge.footD), EARTH_A_KM)), qe = topo(W.state(te), Pe, C);
        if (qe.sMu < qe.sS) type = 'hybrid';
      }
    }
  }
  const P1 = findRoot((t) => -pen(t), lo, pm.x), P4 = findRoot((t) => pen(t), pm.x, hi);
  if (P1 === null || P4 === null) throw new Error('drk-grahana: solar penumbral contacts not bracketed inside the window');
  const north = unit(sub([0, 0, 1], scl(G.g, G.g[2])));
  const gammaER = Math.sign(dot(G.foot, north) || 1) * G.gammaKm / EARTH_A_KM;
  return { t0, type, typeAtGreatest, central, gammaER, axisDistanceKm: G.gammaKm, greatest: point,
    magnitude: magnitudeOf(q0), obscuration: obscurationOf(q0), contacts: { P1, P4, centralStart, centralEnd } };
}
function localSolar(W, cT, site, C) {
  const lo = cT - SEARCH_HALF, hi = cT + SEARCH_HALF, h = (site.height || 0) / 1000;
  const q = (t) => topo(W.state(t), observerKm(site.latitude, site.longitude, h, gastAt(t)).O, C);
  const outer = (t) => { const x = q(t); return x.sigma - (x.sS + x.sM); };
  // the eclipse reaches the site when the discs overlap at some instant (least σ − (s☉ + s☾) < 0)
  const ov = minimise(outer, lo, hi);
  if (!(ov.f < 0)) return { eclipsed: false };
  // the maximum: the observer nearest the shadow axis (the local circumstances' least m)
  const mx = minimise((t) => q(t).mKm, lo, hi), tm = outer(mx.x) < 0 ? mx.x : ov.x, qm = q(tm);
  // outer = σ − (s☉ + s☾) is > 0 outside the eclipse and < 0 inside; findRoot() wants f(x0) < 0 < f(x1)
  const C1 = findRoot((t) => -outer(t), lo, tm), C4 = findRoot((t) => outer(t), tm, hi);
  let C2 = null, C3 = null, type = 'partial';
  if (qm.sigma < Math.abs(qm.sS - qm.sMu)) {
    const inner = (t) => { const x = q(t); return x.sigma - Math.abs(x.sS - x.sMu); };
    C2 = findRoot((t) => -inner(t), lo, tm); C3 = findRoot((t) => inner(t), tm, hi);
    type = qm.sMu > qm.sS ? 'total' : 'annular';
  }
  const altAt = (t) => { const o = observerKm(site.latitude, site.longitude, h, gastAt(t)), s = W.state(t);
    return asin(dot(unit(sub(s.S, o.O)), o.up)) / DEG; };
  const apparentAltAt = (t) => { const a = altAt(t); return a + refractionDeg(a); };
  return { eclipsed: true, type, t0: tm, magnitude: magnitudeOf(qm), obscuration: obscurationOf(qm), C1, C2, C3, C4, altAt, apparentAltAt };
}

// ── the search ──────────────────────────────────────────────────────────────────────────────────────────────────────────
/** Geometric syzygies (elongation 0 or 180 on the series' raw vectors; light's time and aberration left out: a search aid only) in
 *  [t0, t1] (civil days inside the span, whose last day is endT). The rate is the series' own mean synodic motion: the Moon's mean
 *  longitude rate less the Earth's (bandha-patra.json angles L_M, L_E). */
function syzygies(t0, t1, endT) {
  const A = BT.patra().angles, RATE = A.L_M.n - A.L_E.n;
  const probe = (t) => {
    if (!inSpan(t)) throw OUT;
    const tau = tauAt(t), E = BT.vectorB('E', tau), M = BT.vectorB('M', tau);
    return { elong: n360(atan2(M[1], M[0]) / DEG - atan2(-E[1], -E[0]) / DEG), lat: asin(M[2] / nrm(M)) / DEG };
  };
  const out = [];
  const p0 = probe(t0);
  let target = p0.elong < 180 ? 180 : 360, x = t0 + (target - p0.elong) / RATE;
  // an estimate or iterate past the span's end is decided at the end itself: the elongation has not reached the target there →
  // this syzygy falls after the span, so after t1, and is not needed (the search ends; nothing outside is asked for); reached →
  // the syzygy lies inside and the secant resumes from the end
  const insideOrDone = () => {
    if (!(x > endT)) return true;
    const fe = wrap180(probe(endT).elong - target);
    if (!(fe >= 0 && fe < 90)) return false;
    x = endT; return true;
  };
  search: for (let guard = 0; guard < 100000; guard++) {
    if (!insideOrDone()) break;
    // the secant on the geometric elongation, to 1e-4° (≈ 0.7 s): a window's centre, not a reported value
    let q = probe(x), f = wrap180(q.elong - target), xp = null, fp = null;
    for (let k = 0; k < 10 && Math.abs(f) > 1e-4; k++) {
      let rate = RATE;
      if (xp !== null && Math.abs(x - xp) > 1e-9) { const r = (f - fp) / (x - xp); if (r > 5 && r < 20) rate = r; }
      xp = x; fp = f; x -= f / rate;
      if (!insideOrDone()) break search;
      q = probe(x); f = wrap180(q.elong - target);
    }
    if (x > t1) break;
    if (x >= t0) out.push({ t: x, kind: target === 180 ? 'lunar' : 'solar', moonLat: q.lat });
    target = target === 180 ? 360 : 180; x += 180 / RATE;                // the next syzygy is about half a lunation on
  }
  return out;
}
/** A finite number, or TypeError (null is kept for "outside the span"). */
function requireFinite(x, entry, what) {
  if (typeof x !== 'number' || !Number.isFinite(x)) throw new TypeError(`drk-grahana.${entry}: ${what} must be a finite number (got ${typeof x === 'number' ? x : typeof x})`);
  return x;
}
/** the site: null → none (the global rows only); omitted or without a latitude → the default site read from meridian.js (D13) */
function checkSite(site) {
  if (site === null) return null;
  if (site === undefined || site.latitude === undefined || site.latitude === null) {
    return { latitude: MER.UJJAYINI_LAT_DEG, longitude: MER.MERIDIAN_DEG, height: 0, name: 'Mahākāleśvara jyotirliṅga (meridian.js, D13)' };
  }
  const lat = site.latitude;
  const lon = site.longitude !== undefined && site.longitude !== null ? site.longitude
    : (site.deshantara !== undefined && site.deshantara !== null ? site.deshantara + MER.MERIDIAN_DEG : NaN);
  if (typeof lat !== 'number' || !Number.isFinite(lat) || Math.abs(lat) > 90) throw new RangeError('drk-grahana: site.latitude must be a finite number of degrees in [-90, 90]');
  if (typeof lon !== 'number' || !Number.isFinite(lon) || Math.abs(lon) > 360) throw new RangeError('drk-grahana: site.longitude (east +) or site.deshantara must be a finite number of degrees');
  return { latitude: lat, longitude: lon, height: Number.isFinite(site.height) ? site.height : 0 };
}
const siteOut = (S) => Object.assign({ latitude: S.latitude, longitude: S.longitude, deshantara: S.longitude - MER.MERIDIAN_DEG, height: S.height }, S.name ? { name: S.name } : {});

/** The Sun's and the Moon's places at civil t from the series (the bandha tier's apparent places), in the served nirayaṇa frame:
 *  series λ − the record's frame constant (the IAE zero) + dhruva (D21: Citrā at 180°); the Moon's latitude on the ecliptic of date. */
function placesAt(t) {
  const p = apparentSeries(t), off = BT.patra().frame.offsetDeg, dh = DH.dhruvaDeg(t);
  const lon = (u) => n360(atan2(u[1], u[0]) / DEG - off + dh);
  return { sunSiderealDeg: lon(p.su), moonSiderealDeg: lon(p.mu), moonLatitudeDeg: asin(p.mu[2]) / DEG };
}

/** Eclipses whose greatest phase falls in [t1, t2] (civil days since Laṅkā midnight at the Kali start, the served meridian), oldest
 *  first; with the local rows at the site (see the header). null when the search window (t1 − 0.6 d … t2 + 0.6 d), or an eclipse's
 *  ±0.35-d window, leaves the span. A day that is not a finite number throws TypeError; t2 before t1, RangeError. */
function eclipses(t1, t2, site, opts) {
  requireFinite(t1, 'eclipses', 'the first civil day'); requireFinite(t2, 'eclipses', 'the last civil day');
  if (t2 < t1) throw new RangeError('drk-grahana.eclipses: the last day must not precede the first');
  const S = checkSite(site), o = opts || {}, C = conventionsOf(o);
  const kinds = new Set(o.kinds || ['lunar', 'solar']);
  if (!inSpan(t1 - EDGE_MARGIN) || !inSpan(t2 + EDGE_MARGIN)) return null;
  try {
    const rows = [];
    for (const z of syzygies(t1 - EDGE_MARGIN, t2 + EDGE_MARGIN, span()[1])) {
      if (!kinds.has(z.kind) || Math.abs(z.moonLat) > PRUNE_LAT_DEG) continue;
      const W = buildWindow(z.t, o.vectorSource);
      const row = z.kind === 'lunar' ? lunarRow(W, z.t, S, C) : solarRow(W, z.t, S, C);
      if (row && row.max >= t1 && row.max <= t2) rows.push(row);
    }
    return rows;
  } catch (e) { if (e === OUT) return null; throw e; }
}
/** The eclipse geometry at one instant (civil t), straight from the series (no interpolant); see the header. null outside the span. */
function geometryAt(t, site, opts) {
  requireFinite(t, 'geometryAt', 'the civil day');
  const o = opts || {}, C = conventionsOf(o), S = checkSite(site);
  let st;
  try { st = stateAt(t, o.vectorSource); } catch (e) { if (e === OUT) return null; throw e; }
  if (!st) return null;
  const L = lunarGeometry(st, C), G = solarGeometry(st, C);
  const out = { t, kalaBijaSeconds: kalaBijaSeconds(t),
    lunar: { gammaDeg: L.gam / DEG, umbraDeg: L.ru / DEG, penumbraDeg: L.rp / DEG, moonDeg: L.sM / DEG, axisDistanceKm: L.rKm,
      umbralMagnitude: (L.ru + L.sM - L.gam) / (2 * L.sM), penumbralMagnitude: (L.rp + L.sM - L.gam) / (2 * L.sM) },
    solar: { axisDistanceKm: G.gammaKm, l1Km: G.l1, l2Km: G.l2, outlineKm: G.h },
    convention: C.name, source: o.vectorSource ? 'referee' : 'own', pramana: PRAMANA };
  if (S) {
    const ob = observerKm(S.latitude, S.longitude, S.height / 1000, gastAt(t)), q = topo(st, ob.O, C);
    out.local = { site: siteOut(S), separationDeg: q.sigma / DEG, sunDeg: q.sS / DEG, moonDeg: q.sM / DEG, moonUmbraDeg: q.sMu / DEG,
      magnitude: magnitudeOf(q), obscuration: obscurationOf(q), axisDistanceKm: q.mKm,
      sunAltitudeDeg: asin(dot(unit(sub(st.S, ob.O)), ob.up)) / DEG,
      moonGeocentricAltitudeDeg: asin(dot(st.um, ob.up)) / DEG };
  }
  return out;
}
function lunarRow(W, cT, site, C) {
  const L = lunarAt(W, cT, C); if (!L) return null;
  const c = L.contacts, t0 = L.t0;
  // magnitude = the umbral magnitude (negative for a penumbral eclipse; penumbralMagnitude is then the one that counts)
  const row = { kind: 'lunar', type: L.type, max: t0, kalaBijaSeconds: kalaBijaSeconds(t0),
    magnitude: L.umbMag, umbralMagnitude: L.umbMag, penumbralMagnitude: L.penMag, obscuration: L.obscuration, gamma: L.gammaER,
    contacts: { P1: c.P1, U1: c.U1, U2: c.U2, U3: c.U3, U4: c.U4, P4: c.P4 },
    phases: { sparsha: c.U1, nimilana: c.U2, madhya: t0, unmilana: c.U3, moksha: c.U4 },
    semiDurationMinutes: { penumbral: (c.P4 - c.P1) / 2 * 1440, partial: c.U1 !== null ? (c.U4 - c.U1) / 2 * 1440 : 0, total: c.U2 !== null ? (c.U3 - c.U2) / 2 * 1440 : 0 },
    radiiDeg: L.radii, convention: C.name, ...placesAt(t0), source: W.source, pramana: PRAMANA };
  if (site) {
    const alt = (t) => { const s = W.state(t), o = observerKm(site.latitude, site.longitude, 0, gastAt(t)); return asin(dot(s.um, o.up)) / DEG; };
    // the engine's moonrise (drk-udaya.js): the upper limb on the refracted horizon, the Moon's own parallax and semi-diameter
    const limbHorizon = (t) => { const s = W.state(t); return (asin(EARTH_A_KM / s.dM) - asin(C.moonRadiusKm / s.dM)) / DEG - REFRACTION_ARCMIN / 60; };
    const at = {}; for (const k of ['P1', 'U1', 'U2', 'U3', 'U4', 'P4']) at[k] = c[k] === null ? null : alt(c[k]);
    at.max = alt(t0);
    let visible = false, visibleUpperLimb = false;
    for (let i = 0; i <= 48 && !(visible && visibleUpperLimb); i++) {
      const ti = c.P1 + (c.P4 - c.P1) * i / 48, a = alt(ti);
      if (a > MOON_HORIZON_DEG) visible = true;
      if (a > limbHorizon(ti)) visibleUpperLimb = true;
    }
    row.local = { site: siteOut(site), moonAltitudeDeg: at, visible, visibleUpperLimb,
      rule: "the geocentric altitude of the Moon's centre; visible when above the net +7′ horizon (owner decision DK-5) at some instant between P1 and P4",
      ruleUpperLimb: "the Moon's upper limb above the 34′-refracted horizon, with its own parallax and semi-diameter at the instant (drk-udaya.js moonrise), at some instant between P1 and P4" };
  }
  return row;
}
function solarRow(W, cT, site, C) {
  const G = solarAt(W, cT, C); if (!G) return null;
  const t0 = G.t0;
  const row = { kind: 'solar', type: G.type, typeAtGreatest: G.typeAtGreatest, central: G.central, max: t0, kalaBijaSeconds: kalaBijaSeconds(t0),
    magnitude: G.magnitude, obscuration: G.obscuration, gamma: G.gammaER, axisDistanceKm: G.axisDistanceKm, greatest: G.greatest,
    contacts: { P1: G.contacts.P1, P4: G.contacts.P4, centralStart: G.contacts.centralStart, centralEnd: G.contacts.centralEnd },
    convention: C.name, ...placesAt(t0), source: W.source, pramana: PRAMANA };
  if (site) {
    const L = localSolar(W, cT, site, C);
    if (!L.eclipsed) row.local = { site: siteOut(site), eclipsed: false, visible: false };
    else {
      const alt = {}; for (const k of ['C1', 'C2', 'C3', 'C4']) alt[k] = L[k] === null ? null : L.altAt(L[k]); alt.max = L.altAt(L.t0);
      alt.apparentMax = L.apparentAltAt(L.t0);
      alt.apparent = { max: alt.apparentMax }; for (const k of ['C1', 'C2', 'C3', 'C4']) alt.apparent[k] = L[k] === null ? null : L.apparentAltAt(L[k]);
      let visible = false;
      if (L.C1 !== null && L.C4 !== null) for (let i = 0; i <= 48 && !visible; i++) visible = L.altAt(L.C1 + (L.C4 - L.C1) * i / 48) > SUN_HORIZON_DEG;
      row.local = { site: siteOut(site), eclipsed: true, type: L.type, max: L.t0, kalaBijaSeconds: kalaBijaSeconds(L.t0),
        magnitude: L.magnitude, obscuration: L.obscuration,
        contacts: { C1: L.C1, C2: L.C2, C3: L.C3, C4: L.C4 },
        // SS 4.17: nimīlana and unmīlana belong to a total (sakala) eclipse; an annular site's inner contacts stay under contacts
        phases: { sparsha: L.C1, nimilana: L.type === 'total' ? L.C2 : null, madhya: L.t0, unmilana: L.type === 'total' ? L.C3 : null, moksha: L.C4 },
        sunAltitudeDeg: alt, visible,
        rule: "topocentric discs on the IERS 2010 ellipsoid under the measured star-rotation; visible when the Sun's upper limb is above the 34′-refraction horizon (the centre above −50′) at some instant between C1 and C4; alt.apparent adds Bennett (1982) refraction to the geometric altitudes (the contacts are geometric)" };
    }
  }
  return row;
}

/** The rows with a `jd` mirror of every instant (max, contacts, phases; the local ones too), made by the door's own day-number
 *  function — web.js passes meridian.js jdOfDays, so the Julian day is read at the door and this module counts civil days only. */
function withJd(rows, jdOf) {
  if (rows === null || rows === undefined) return rows;
  if (typeof jdOf !== 'function') throw new TypeError("drk-grahana.withJd: pass the door's day-number function (meridian.js jdOfDays)");
  const m = (v) => (typeof v === 'number' ? jdOf(v) : v);
  const each = (o) => (o ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, m(v)])) : o);
  const tree = (r) => {
    const j = { max: m(r.max), contacts: each(r.contacts), phases: each(r.phases) };
    if (r.local && typeof r.local.max === 'number') j.local = { max: m(r.local.max), contacts: each(r.local.contacts), phases: each(r.local.phases) };
    return j;
  };
  return rows.map((r) => Object.assign({}, r, { jd: tree(r) }));
}

module.exports = Object.freeze({ eclipses, geometryAt, withJd, span, overlapFraction, refractionDeg, OWN_CONVENTIONS,
  CONSTANTS: Object.freeze({ AU_KM, EARTH_A_KM, EARTH_INV_F, K_MEAN, K_UMBRA, SUN_SD_1AU_ARCSEC, SUN_R_KM, DANJON, MOON_HORIZON_DEG,
    SUN_HORIZON_DEG, REFRACTION_ARCMIN, NODES, HALF_WINDOW, SEARCH_HALF, EDGE_MARGIN, PRUNE_LAT_DEG }),
  PRAMANA, label: LABEL, source: 'own' });
