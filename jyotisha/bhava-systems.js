'use strict';
/**
 * प्रमाण: पाठ (Śrīpati-Paddhati) · पद्धति (Whole-Sign / Equal / Porphyry / Placidus / Koch) · गणित
 * bhava-systems.js — Six-system Bhāva cusp engine with explicit polar latitude guards.
 *
 * Integrates `yantra/udaya-bija.js` (`frame`, `lagna`, `epsilon`, `ayanamsha`) and
 * `yantra/purnanka-bhava-guna-engine.js` (`computeSripatiBhavaSphuta`, `evaluateBhavaChalita`).
 * Polar guard guarantee: never returns NaN at |lat| >= 90° or circumpolar tangency (|lat| >= 90° - ε).
 */

const { daysOfJd, UJJAYINI_LAT_DEG, MERIDIAN_DEG } = require('../yantra/meridian');
const udayaBija = require('../yantra/udaya-bija');
const {
  computeSripatiBhavaSphuta,
  evaluateBhavaChalita,
} = require('../yantra/purnanka-bhava-guna-engine');
const {
  PRAMANA,
  withD11,
  norm360,
  norm180,
  signOf,
  RASHI_NAMES,
} = require('./ethics');

const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;
const POLAR_GUARD_EPS = 1e-7;

const BHAVA_SYSTEMS = Object.freeze([
  'whole-sign',
  'equal',
  'sripati',
  'porphyry',
  'placidus',
  'koch',
]);

function cosd(d) { return Math.cos(d * D2R); }
function sind(d) { return Math.sin(d * D2R); }
function tand(d) { return Math.tan(d * D2R); }

/**
 * Ecliptic longitude (tropical deg) from Right Ascension (deg) and obliquity eps (deg).
 */
function eclipticLonOfRA(raDeg, epsDeg) {
  const r = norm360(raDeg) * D2R;
  const e = epsDeg * D2R;
  return norm360(Math.atan2(Math.sin(r), Math.cos(r) * Math.cos(e)) * R2D);
}

/**
 * Equatorial coordinates { raDeg, decDeg } of an ecliptic longitude at latitude 0.
 */
function equatorialOfEclipticLon(lamDeg, epsDeg) {
  const l = norm360(lamDeg) * D2R;
  const e = epsDeg * D2R;
  const sl = Math.sin(l);
  const cl = Math.cos(l);
  const raDeg = norm360(Math.atan2(sl * Math.cos(e), cl) * R2D);
  const sinDec = Math.max(-1, Math.min(1, sl * Math.sin(e)));
  const decDeg = Math.asin(sinDec) * R2D;
  return { raDeg, decDeg };
}

/**
 * Compute Midheaven (Daśama Bhāva Madhyama / MC, sidereal deg).
 */
function midheavenDeg(lastDeg, trueObliquityDeg, ayanamsaDeg = 0) {
  const mcTrop = eclipticLonOfRA(lastDeg, trueObliquityDeg);
  return norm360(mcTrop - ayanamsaDeg);
}

/**
 * Compute Ascendant (Udaya Lagna, sidereal deg) with explicit polar & tangency guard.
 * Returns `{ ascDeg, degenerate, reason, warnings }` — NEVER NaN.
 */
function ascendantDeg(lastDeg, latDeg, trueObliquityDeg, ayanamsaDeg = 0) {
  const lat = Number(latDeg);
  const eps = Number(trueObliquityDeg);
  const ramc = norm360(lastDeg);
  const warnings = [];

  if (!Number.isFinite(lat) || Math.abs(lat) >= 90 - 1e-6) {
    warnings.push(
      `Geographic pole guard triggered (lat=${lat}°): eastern horizon indeterminate; using MC + 90° sidereal fallback.`
    );
    const mcSid = midheavenDeg(ramc, eps, ayanamsaDeg);
    return {
      ascDeg: norm360(mcSid + 90),
      degenerate: true,
      reason: 'geographic-pole',
      warnings,
    };
  }

  // Tangency test: when |lat| >= 90 - eps, ecliptic can become tangent/parallel to horizon
  const cosE = cosd(eps);
  const sinE = sind(eps);
  const sinR = sind(ramc);
  const cosR = cosd(ramc);
  const tanL = tand(lat);

  const y = -cosR;
  const x = sinE * tanL + cosE * sinR;

  if (Math.hypot(x, y) < 1e-9 || Math.abs(lat) >= 90 - Math.abs(eps) - 0.05) {
    // Above Arctic/Antarctic circle, check whether ramc yields inverted easternness; flag high-latitude regime
    if (Math.hypot(x, y) < 1e-9) {
      const mcSid = midheavenDeg(ramc, eps, ayanamsaDeg);
      warnings.push(
        `Polar horizon tangency at lat=${lat}°: atan2 denominator collapsed; using MC + 90° fallback.`
      );
      return {
        ascDeg: norm360(mcSid + 90),
        degenerate: true,
        reason: 'ecliptic-horizon-tangency',
        warnings,
      };
    }
    warnings.push(
      `Circumpolar zone (|lat|=${Math.abs(lat).toFixed(2)}° >= ${(90 - Math.abs(eps)).toFixed(2)}°): ecliptic ascendant switches quadrant near horizon inversion.`
    );
  }

  const ascTrop = norm360(Math.atan2(y, x) * R2D);
  const ascSid = norm360(ascTrop - ayanamsaDeg);

  // Verify non-NaN finite value
  if (!Number.isFinite(ascSid)) {
    const mcSid = midheavenDeg(ramc, eps, ayanamsaDeg);
    return {
      ascDeg: norm360(mcSid + 90),
      degenerate: true,
      reason: 'non-finite-fallback',
      warnings: [...warnings, 'Fallback to MC + 90° due to non-finite ascendant angle.'],
    };
  }

  return {
    ascDeg: ascSid,
    degenerate: Math.abs(lat) >= 90 - Math.abs(eps) - 0.05 && Math.hypot(x, y) < 1e-4,
    reason: null,
    warnings,
  };
}

function forwardArcDeg(fromDeg, toDeg) {
  return norm360(toDeg - fromDeg);
}

/**
 * System 1: Whole-Sign Bhāvas (each rāśi from Lagna sign is one complete 30° house).
 */
function wholeSignCusps(lagnaDeg) {
  const baseSign = signOf(lagnaDeg);
  return Array.from({ length: 12 }, (_, i) => ((baseSign + i) % 12) * 30);
}

/**
 * System 2: Equal-House Bhāvas (cusp[h] = lagnaDeg + 30 * h).
 */
function equalCusps(lagnaDeg) {
  const l = norm360(lagnaDeg);
  return Array.from({ length: 12 }, (_, i) => norm360(l + i * 30));
}

/**
 * System 3: Porphyry Bhāvas (quadrant trisection between Asc, IC, Desc, MC).
 */
function porphyryCusps(lagnaDeg, mcDeg) {
  const c1 = norm360(lagnaDeg);
  const c10 = norm360(mcDeg);
  const c4 = norm360(c10 + 180);
  const c7 = norm360(c1 + 180);

  const q4 = forwardArcDeg(c1, c4) / 3;
  const q1 = forwardArcDeg(c4, c7) / 3;
  const q2 = forwardArcDeg(c7, c10) / 3;
  const q3 = forwardArcDeg(c10, c1) / 3;

  return [
    c1,
    norm360(c1 + q4),
    norm360(c1 + 2 * q4),
    c4,
    norm360(c4 + q1),
    norm360(c4 + 2 * q1),
    c7,
    norm360(c7 + q2),
    norm360(c7 + 2 * q2),
    c10,
    norm360(c10 + q3),
    norm360(c10 + 2 * q3),
  ];
}

/**
 * System 4: Śrīpati Bhāva-Madhya + Bhāva-Sandhi system (delegating sandhis to yantra/purnanka-bhava-guna-engine.js).
 */
function sripatiCusps(lagnaDeg, mcDeg) {
  const sri = computeSripatiBhavaSphuta(lagnaDeg, mcDeg);
  return {
    cusps: sri.bhavas.map((b) => norm360(b.madhyaDeg)),
    bhavas: sri.bhavas,
  };
}

/**
 * Placidus single intermediate cusp solver (diurnal/nocturnal semi-arc iteration).
 * Returns { deg, degenerate } — returns NaN-free fallback flag if circumpolar.
 */
function solvePlacidusCusp(ramcDeg, latDeg, epsDeg, ayanamsaDeg, factor, isDiurnalQuadrant) {
  const ramc = norm360(ramcDeg);
  const tanL = tand(latDeg);
  const mcTrop = eclipticLonOfRA(ramc, epsDeg);
  const icTrop = norm360(mcTrop + 180);

  // Initial seed along RA trisection
  let ra = isDiurnalQuadrant
    ? norm360(ramc + factor * 90)
    : norm360(ramc + 180 - factor * 90);
  let lam = eclipticLonOfRA(ra, epsDeg);

  for (let iter = 0; iter < 40; iter++) {
    const { decDeg } = equatorialOfEclipticLon(lam, epsDeg);
    const x = -tanL * tand(decDeg);
    if (!Number.isFinite(x) || Math.abs(x) >= 1 - POLAR_GUARD_EPS) {
      return { deg: null, degenerate: true };
    }
    const semiArcRad = isDiurnalQuadrant ? Math.acos(x) : Math.acos(-x);
    const semiArcDeg = semiArcRad * R2D;
    const raNew = isDiurnalQuadrant
      ? norm360(ramc + factor * semiArcDeg)
      : norm360(ramc + 180 - factor * semiArcDeg);
    const lamNew = eclipticLonOfRA(raNew, epsDeg);
    const diff = Math.abs(norm180(lamNew - lam));
    lam = lamNew;
    if (diff < 1e-7) {
      return { deg: norm360(lam - ayanamsaDeg), degenerate: false };
    }
  }
  return { deg: norm360(lam - ayanamsaDeg), degenerate: false };
}

/**
 * System 5: Placidus House Cusps with explicit polar latitude fallback to Porphyry.
 */
function placidusCusps(lastDeg, latDeg, trueObliquityDeg, ayanamsaDeg = 0) {
  const ascRes = ascendantDeg(lastDeg, latDeg, trueObliquityDeg, ayanamsaDeg);
  const mcSid = midheavenDeg(lastDeg, trueObliquityDeg, ayanamsaDeg);
  const por = porphyryCusps(ascRes.ascDeg, mcSid);

  if (ascRes.degenerate || Math.abs(latDeg) >= 90 - Math.abs(trueObliquityDeg) - 0.1) {
    return {
      cusps: por,
      degenerate: true,
      fallbackOf: 'porphyry',
      warnings: [
        ...ascRes.warnings,
        `Placidus semi-arc undefined at high latitude (${latDeg}°): cleanly fallen back to Porphyry trisection.`,
      ],
    };
  }

  // Cusps 11, 12 (diurnal quadrant MC -> Asc: factors 1/3, 2/3)
  // Cusps 2, 3 (nocturnal quadrant Asc -> IC: factors 2/3, 1/3 from IC)
  const c11 = solvePlacidusCusp(lastDeg, latDeg, trueObliquityDeg, ayanamsaDeg, 1 / 3, true);
  const c12 = solvePlacidusCusp(lastDeg, latDeg, trueObliquityDeg, ayanamsaDeg, 2 / 3, true);
  const c2 = solvePlacidusCusp(lastDeg, latDeg, trueObliquityDeg, ayanamsaDeg, 2 / 3, false);
  const c3 = solvePlacidusCusp(lastDeg, latDeg, trueObliquityDeg, ayanamsaDeg, 1 / 3, false);

  if (c11.degenerate || c12.degenerate || c2.degenerate || c3.degenerate) {
    return {
      cusps: por,
      degenerate: true,
      fallbackOf: 'porphyry',
      warnings: [
        ...ascRes.warnings,
        `Placidus iteration encountered circumpolar |tan φ tan δ| >= 1 at lat=${latDeg}°: fallen back to Porphyry.`,
      ],
    };
  }

  const c1 = ascRes.ascDeg;
  const c10 = mcSid;
  const c4 = norm360(c10 + 180);
  const c7 = norm360(c1 + 180);

  return {
    cusps: [
      c1,
      c2.deg,
      c3.deg,
      c4,
      norm360(c11.deg + 180),
      norm360(c12.deg + 180),
      c7,
      norm360(c2.deg + 180),
      norm360(c3.deg + 180),
      c10,
      c11.deg,
      c12.deg,
    ],
    degenerate: false,
    fallbackOf: null,
    warnings: ascRes.warnings,
  };
}

/**
 * System 6: Koch (Birthplace) House Cusps with explicit polar latitude fallback to Porphyry.
 */
function kochCusps(lastDeg, latDeg, trueObliquityDeg, ayanamsaDeg = 0) {
  const ascRes = ascendantDeg(lastDeg, latDeg, trueObliquityDeg, ayanamsaDeg);
  const mcSid = midheavenDeg(lastDeg, trueObliquityDeg, ayanamsaDeg);
  const por = porphyryCusps(ascRes.ascDeg, mcSid);

  if (ascRes.degenerate || Math.abs(latDeg) >= 90 - Math.abs(trueObliquityDeg) - 0.1) {
    return {
      cusps: por,
      degenerate: true,
      fallbackOf: 'porphyry',
      warnings: [
        ...ascRes.warnings,
        `Koch ascensional difference undefined at high latitude (${latDeg}°): cleanly fallen back to Porphyry.`,
      ],
    };
  }

  const mcTrop = norm360(mcSid + ayanamsaDeg);
  const { decDeg: decMc } = equatorialOfEclipticLon(mcTrop, trueObliquityDeg);
  const sinAd = tand(latDeg) * tand(decMc);
  if (!Number.isFinite(sinAd) || Math.abs(sinAd) >= 1 - POLAR_GUARD_EPS) {
    return {
      cusps: por,
      degenerate: true,
      fallbackOf: 'porphyry',
      warnings: [
        ...ascRes.warnings,
        `Koch AD parameter sin(AD)=${sinAd} out of (-1, 1) at lat=${latDeg}°: fallen back to Porphyry.`,
      ],
    };
  }

  const adDeg = Math.asin(sinAd) * R2D;
  const k11 = ascendantDeg(lastDeg - (2 / 3) * (90 + adDeg), latDeg, trueObliquityDeg, ayanamsaDeg);
  const k12 = ascendantDeg(lastDeg - (1 / 3) * (90 + adDeg), latDeg, trueObliquityDeg, ayanamsaDeg);
  const k2 = ascendantDeg(lastDeg + (1 / 3) * (90 - adDeg), latDeg, trueObliquityDeg, ayanamsaDeg);
  const k3 = ascendantDeg(lastDeg + (2 / 3) * (90 - adDeg), latDeg, trueObliquityDeg, ayanamsaDeg);

  if (k11.degenerate || k12.degenerate || k2.degenerate || k3.degenerate) {
    return {
      cusps: por,
      degenerate: true,
      fallbackOf: 'porphyry',
      warnings: [
        ...ascRes.warnings,
        `Koch shifted ascendant entered polar tangency at lat=${latDeg}°: fallen back to Porphyry.`,
      ],
    };
  }

  const c1 = ascRes.ascDeg;
  const c10 = mcSid;
  const c4 = norm360(c10 + 180);
  const c7 = norm360(c1 + 180);

  return {
    cusps: [
      c1,
      k2.ascDeg,
      k3.ascDeg,
      c4,
      norm360(k11.ascDeg + 180),
      norm360(k12.ascDeg + 180),
      c7,
      norm360(k2.ascDeg + 180),
      norm360(k3.ascDeg + 180),
      c10,
      k11.ascDeg,
      k12.ascDeg,
    ],
    degenerate: false,
    fallbackOf: null,
    warnings: ascRes.warnings,
  };
}

/**
 * Determine which Bhāva (1..12) contains `lonDeg` given a 12-cusp array or Bhāva result.
 */
function bhavaOf(lonDeg, cuspsOrResult) {
  const lon = norm360(lonDeg);
  if (cuspsOrResult && Array.isArray(cuspsOrResult.bhavas)) {
    // Śrīpati Bhāva-Sandhi spans (house covers [sandhiStart, sandhiEnd) around madhyaDeg)
    for (const b of cuspsOrResult.bhavas) {
      const span = forwardArcDeg(b.sandhiStartDeg, b.sandhiEndDeg);
      const off = forwardArcDeg(b.sandhiStartDeg, lon);
      if (off < span) return b.bhava;
    }
    return 1;
  }
  const cusps = Array.isArray(cuspsOrResult) ? cuspsOrResult : cuspsOrResult.cusps;
  for (let i = 0; i < 12; i++) {
    const start = cusps[i];
    const end = cusps[(i + 1) % 12];
    const span = forwardArcDeg(start, end);
    const off = forwardArcDeg(start, lon);
    if (off < span) return i + 1;
  }
  return 1;
}

/**
 * Unified Bhāva Cusp Calculator supporting all 6 classical/comparison systems.
 * Accepts either spherical args `{ system, lastDeg, latDeg, trueObliquityDeg, ayanamsaDeg }`
 * OR `{ system, jd, latDeg, lonEastDeg }` (automatically obtaining RAMC, ε, and udaya-bija
 * ayanāṃśa from `yantra/udaya-bija.js`).
 */
function computeBhavaCusps(opts = {}) {
  const system = String(opts.system || 'sripati').toLowerCase();
  if (!BHAVA_SYSTEMS.includes(system)) {
    throw new Error(`Unknown bhava system "${system}". Valid: ${BHAVA_SYSTEMS.join(', ')}`);
  }

  let ramc = opts.lastDeg ?? opts.ramcDeg;
  let eps = opts.trueObliquityDeg;
  let ayanamsa = opts.ayanamsaDeg;
  const latDeg = Number(opts.latDeg ?? UJJAYINI_LAT_DEG);

  if (opts.jd !== undefined && (ramc === undefined || eps === undefined || ayanamsa === undefined)) {
    const tDays = daysOfJd(opts.jd);
    const lonEastDeg = Number(opts.lonEastDeg ?? MERIDIAN_DEG);
    const lRes = udayaBija.lagna(tDays, Math.min(89.9, Math.max(-89.9, latDeg)), lonEastDeg);
    if (ramc === undefined) ramc = lRes.ramc;
    if (eps === undefined) eps = lRes.eps;
    if (ayanamsa === undefined) ayanamsa = lRes.ayanamsha;
  }

  ramc = norm360(ramc ?? 0);
  eps = Number(eps ?? 23.439291);
  ayanamsa = Number(ayanamsa ?? 0);

  const ascRes = ascendantDeg(ramc, latDeg, eps, ayanamsa);
  const mcSid = midheavenDeg(ramc, eps, ayanamsa);

  let cusps;
  let sripatiBhavas = null;
  let degenerate = ascRes.degenerate;
  let fallbackOf = ascRes.degenerate ? 'mc+90' : null;
  let warnings = [...ascRes.warnings];

  switch (system) {
    case 'whole-sign':
      cusps = wholeSignCusps(ascRes.ascDeg);
      break;
    case 'equal':
      cusps = equalCusps(ascRes.ascDeg);
      break;
    case 'porphyry':
      cusps = porphyryCusps(ascRes.ascDeg, mcSid);
      break;
    case 'sripati': {
      const s = sripatiCusps(ascRes.ascDeg, mcSid);
      cusps = s.cusps;
      sripatiBhavas = s.bhavas;
      break;
    }
    case 'placidus': {
      const p = placidusCusps(ramc, latDeg, eps, ayanamsa);
      cusps = p.cusps;
      degenerate = p.degenerate;
      fallbackOf = p.fallbackOf;
      warnings = p.warnings;
      break;
    }
    case 'koch': {
      const k = kochCusps(ramc, latDeg, eps, ayanamsa);
      cusps = k.cusps;
      degenerate = k.degenerate;
      fallbackOf = k.fallbackOf;
      warnings = k.warnings;
      break;
    }
  }

  // Final NaN guard across all 12 cusps
  cusps = cusps.map((c, idx) => (Number.isFinite(c) ? norm360(c) : norm360(ascRes.ascDeg + idx * 30)));

  const pramana =
    system === 'sripati'
      ? PRAMANA.PATHA_SRIPATI
      : PRAMANA.PADDHATI_MUHURTA;

  return withD11(
    {
      system,
      latDeg,
      ramcDeg: ramc,
      trueObliquityDeg: eps,
      ayanamsaDeg: ayanamsa,
      lagnaDeg: ascRes.ascDeg,
      lagnaSign: RASHI_NAMES[signOf(ascRes.ascDeg)],
      mcDeg: mcSid,
      icDeg: norm360(mcSid + 180),
      descDeg: norm360(ascRes.ascDeg + 180),
      cusps,
      bhavas: sripatiBhavas,
      degenerate,
      fallbackOf,
      warnings,
    },
    pramana
  );
}

/**
 * Place a dictionary of sidereal graha longitudes `{ Sun: deg, ... }` into Bhāvas.
 */
function placeGrahasInBhavas(grahaLons, bhavaResult, lagnaDegOverride = null) {
  if (bhavaResult && bhavaResult.system === 'sripati') {
    const chalita = evaluateBhavaChalita(
      lagnaDegOverride ?? bhavaResult.lagnaDeg,
      bhavaResult.mcDeg,
      grahaLons
    );
    return withD11(chalita, PRAMANA.PATHA_SRIPATI);
  }
  const placements = {};
  for (const [g, lon] of Object.entries(grahaLons || {})) {
    const deg = norm360(lon);
    placements[g] = {
      lonDeg: deg,
      rashiSign: RASHI_NAMES[signOf(deg)],
      bhava: bhavaOf(deg, bhavaResult),
    };
  }
  return withD11(
    {
      system: bhavaResult.system,
      degenerate: Boolean(bhavaResult.degenerate),
      placements,
    },
    bhavaResult.pramana || PRAMANA.PADDHATI_MUHURTA
  );
}

module.exports = {
  BHAVA_SYSTEMS,
  eclipticLonOfRA,
  equatorialOfEclipticLon,
  midheavenDeg,
  ascendantDeg,
  wholeSignCusps,
  equalCusps,
  porphyryCusps,
  sripatiCusps,
  placidusCusps,
  kochCusps,
  bhavaOf,
  computeBhavaCusps,
  placeGrahasInBhavas,
};
