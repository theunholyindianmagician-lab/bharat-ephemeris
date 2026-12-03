'use strict';
/**
 * प्रमाण: आधुनिक + दृक् (optical light-time, Bradley/relativistic aberration, WGS-84 vector parallax,
 * Bennett/Saemundsson atmospheric refraction, horizon dip, and equation of time)
 *
 * drk-pipeline.js — Optical light-reduction stack ported cleanly from
 * sphuta/engine-src/L2-drk/{light-time,aberration,parallax,refraction,drk-pipeline}.ts
 * and L0-kaal/sidereal-time.ts (equationOfTime).
 * Uses ../yantra/meridian.js and ./earth-orientation.js for frame/epoch conversions.
 */

const EO = require('./earth-orientation.js');
const { YUGA_CIVIL_DAYS } = require('../yantra/spanda-lattice.js');

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const RAD2ARCSEC = RAD2DEG * 3600;
const ARCSEC2DEG = 1 / 3600;

const LIGHT_KM_PER_SEC = 299792.458;
const AU_KM = 149597870.7;
const SECONDS_PER_DAY = 86400;
const MINUTES_PER_DAY = 1440;
const LIGHT_TIME_SEC_PER_AU = AU_KM / LIGHT_KM_PER_SEC;
const LIGHT_TIME_DAYS_PER_AU = LIGHT_TIME_SEC_PER_AU / SECONDS_PER_DAY;
const LIGHT_TIME_MIN_PER_AU = LIGHT_TIME_SEC_PER_AU / 60;
const LIGHT_TIME_TOLERANCE_DAYS = 1e-9;
const LIGHT_TIME_MAX_ITERATIONS = 24;

const C_AU_PER_DAY = (LIGHT_KM_PER_SEC * SECONDS_PER_DAY) / AU_KM;
const GAUSS_K = 0.01720209895;
const KAPPA_ARCSEC_CANONICAL = 20.49552;

const EARTH_EQUATORIAL_RADIUS_KM = 6378.137;
const EARTH_EQ_RADIUS_KM = EARTH_EQUATORIAL_RADIUS_KM;
const EARTH_FLATTENING = 1 / 298.257223563;
const EARTH_POLAR_RADIUS_KM = EARTH_EQUATORIAL_RADIUS_KM * (1 - EARTH_FLATTENING);
const EARTH_AXIS_RATIO = 1 - EARTH_FLATTENING;
const EARTH_ROT_RAD_PER_DAY = 7.292115146706979e-5 * SECONDS_PER_DAY;
const SIDEREAL_EARTH_RADIUS_YOJANA = 800;
const YOJANA_KM = 8.0;

const MAHAYUGA_CIVIL_DAYS = Number(YUGA_CIVIL_DAYS);
const SURYA_YUGA_REVOLUTIONS = 4320000;
const SURYA_MANDOCCA_NIRAYANA_DEG = 77 + 17 / 60;
const SURYA_MANDA_EPICYCLE_DEG = 13 + 40 / 60;

const STANDARD_PRESSURE_MB = 1010;
const STANDARD_TEMPERATURE_C = 10;
const REFRACTION_NEGLIGIBLE_ALTITUDE_DEG = 15;

const COMBUSTION_ARC_DEG = Object.freeze({
  candra: 12,
  mangala: 17,
  budha: 14,
  guru: 11,
  shukra: 10,
  shani: 15,
});
const HELIACAL_MIN_ELONGATION_DEG = 8;
const STATIONARY_RATE_DEG_PER_DAY = 0.003;

const norm360 = (deg) => {
  const r = deg % 360;
  const n = r < 0 ? r + 360 : r;
  return n === 360 ? 0 : n;
};

const angleDiff = (a, b) => {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return d;
};

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const sinDeg = (d) => Math.sin(d * DEG2RAD);
const cosDeg = (d) => Math.cos(d * DEG2RAD);
const fold180 = (d) => angleDiff(d, 0);

// ── LIGHT-TIME ──────────────────────────────────────────────────────────────

const lightTravelDays = (distanceAu) => distanceAu * LIGHT_TIME_DAYS_PER_AU;
const lightTravelMinutes = (distanceAu) => distanceAu * LIGHT_TIME_MIN_PER_AU;
const lightTravelSeconds = (distanceAu) => distanceAu * LIGHT_TIME_SEC_PER_AU;
const lightRangeAuFromMinutes = (minutes) => minutes / LIGHT_TIME_MIN_PER_AU;
const lightTimeDays = (distanceAu) => distanceAu / C_AU_PER_DAY;
const auToYojana = (au) => (au * AU_KM) / YOJANA_KM;
const isChhayaGraha = (graha) => graha === 'rahu' || graha === 'ketu';

function angularSeparationArcsec(lon1Deg, lat1Deg, lon2Deg, lat2Deg) {
  const dLonRad = angleDiff(lon2Deg, lon1Deg) * DEG2RAD;
  const dLatRad = (lat2Deg - lat1Deg) * DEG2RAD;
  const lat1Rad = lat1Deg * DEG2RAD;
  const lat2Rad = lat2Deg * DEG2RAD;
  const sinHalfDLat = Math.sin(dLatRad / 2);
  const sinHalfDLon = Math.sin(dLonRad / 2);
  const h =
    sinHalfDLat * sinHalfDLat +
    Math.cos(lat1Rad) * Math.cos(lat2Rad) * sinHalfDLon * sinHalfDLon;
  const sepRad = 2 * Math.asin(Math.min(1, Math.max(0, h)) ** 0.5);
  return sepRad * RAD2DEG * 3600;
}

function solveLightTime(kernel, jdTT, options = {}) {
  if (typeof kernel !== 'function') {
    throw new TypeError('drk-pipeline.solveLightTime: kernel must be a function');
  }
  if (!Number.isFinite(jdTT)) {
    throw new RangeError(`drk-pipeline.solveLightTime: jdTT must be finite (got ${jdTT})`);
  }
  const tolerance = options.toleranceDays ?? LIGHT_TIME_TOLERANCE_DAYS;
  const maxIterations = options.maxIterations ?? LIGHT_TIME_MAX_ITERATIONS;
  const extraRangeAu = options.extraRangeAu ?? 0;
  const graha = options.graha;

  const geometric = kernel(jdTT);
  const geometricLon = norm360(geometric.lonDeg);
  const geometricLat = geometric.latDeg;
  const geometricDistance = geometric.distanceAu;

  if (options.assumeInstantaneous || isChhayaGraha(graha)) {
    return {
      graha,
      jdTT,
      retardedJdTT: jdTT,
      travelDays: 0,
      travelMinutes: 0,
      travelSeconds: 0,
      apparentLonDeg: geometricLon,
      apparentLatDeg: geometricLat,
      distanceAu: geometricDistance,
      distanceYojana: auToYojana(geometricDistance),
      geometricLonDeg: geometricLon,
      geometricLatDeg: geometricLat,
      geometricDistanceAu: geometricDistance,
      lonDisplacementArcsec: 0,
      latDisplacementArcsec: 0,
      displacementArcsec: 0,
      iterations: 0,
      converged: true,
      finalDeltaDays: 0,
      toleranceDays: tolerance,
      pramana: options.upstreamPramana ?? 'siddha',
    };
  }

  let tau = lightTravelDays(Math.max(geometricDistance + extraRangeAu, 0));
  let previousTau = 0;
  let delta = Math.abs(tau - previousTau);
  let converged = false;
  let iterations = 0;
  let emitted = geometric;

  while (iterations < maxIterations) {
    const sample = kernel(jdTT - tau);
    const newTau = lightTravelDays(Math.max(sample.distanceAu + extraRangeAu, 0));
    previousTau = tau;
    delta = Math.abs(newTau - previousTau);
    tau = newTau;
    emitted = sample;
    iterations += 1;
    if (delta < tolerance) {
      converged = true;
      break;
    }
  }

  if (!converged) {
    throw new RangeError(`drk-pipeline.solveLightTime: failed to converge in ${iterations} passes`);
  }

  const apparentLon = norm360(emitted.lonDeg);
  const apparentLat = emitted.latDeg;
  const emissionDistance = emitted.distanceAu;

  return {
    graha,
    jdTT,
    retardedJdTT: jdTT - tau,
    travelDays: tau,
    travelMinutes: tau * MINUTES_PER_DAY,
    travelSeconds: tau * SECONDS_PER_DAY,
    apparentLonDeg: apparentLon,
    apparentLatDeg: apparentLat,
    distanceAu: emissionDistance,
    distanceYojana: auToYojana(emissionDistance),
    geometricLonDeg: geometricLon,
    geometricLatDeg: geometricLat,
    geometricDistanceAu: geometricDistance,
    lonDisplacementArcsec: angleDiff(apparentLon, geometricLon) * 3600,
    latDisplacementArcsec: (apparentLat - geometricLat) * 3600,
    displacementArcsec: angularSeparationArcsec(geometricLon, geometricLat, apparentLon, apparentLat),
    iterations,
    converged,
    finalDeltaDays: delta,
    toleranceDays: tolerance,
    pramana: options.upstreamPramana ?? 'siddha',
  };
}

/**
 * Light-time fixed-point iteration: solve tau = |r(t - tau)| / c.
 */
function lightTimeIterate(receptionJdTT, kernel, toleranceDays = 1e-10, maxIterations = 12) {
  let state = kernel(receptionJdTT);
  let tau = lightTimeDays(state.distanceAu);
  let iterations = 0;
  let converged = false;

  for (let i = 0; i < maxIterations; i++) {
    iterations = i + 1;
    const probe = kernel(receptionJdTT - tau);
    const tauNext = lightTimeDays(probe.distanceAu);
    state = probe;
    if (Math.abs(tauNext - tau) < toleranceDays) {
      tau = tauNext;
      converged = true;
      break;
    }
    tau = tauNext;
  }

  return {
    emissionJdTT: receptionJdTT - tau,
    travelDays: tau,
    travelMinutes: tau * MINUTES_PER_DAY,
    lonDeg: norm360(state.lonDeg),
    latDeg: state.latDeg,
    distanceAu: state.distanceAu,
    iterations,
    converged,
    pramana: 'siddha',
  };
}

// ── ABERRATION ──────────────────────────────────────────────────────────────

function vAdd(a, b) { return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }; }
function vScale(a, s) { return { x: a.x * s, y: a.y * s, z: a.z * s }; }
function vDot(a, b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
function vLen(a) { return Math.sqrt(vDot(a, a)); }
function vUnit(a) { const L = vLen(a); return L === 0 ? { x: 0, y: 0, z: 0 } : vScale(a, 1 / L); }

function dirFromSpherical(lonDeg, latDeg) {
  const l = lonDeg * DEG2RAD, b = latDeg * DEG2RAD;
  const cb = Math.cos(b);
  return { x: cb * Math.cos(l), y: cb * Math.sin(l), z: Math.sin(b) };
}

function sphericalFromDir(v) {
  const u = vUnit(v);
  return {
    lonDeg: norm360(Math.atan2(u.y, u.x) * RAD2DEG),
    latDeg: Math.asin(clamp(u.z, -1, 1)) * RAD2DEG,
  };
}

function separationArcsec(a, b) {
  const ua = vUnit(a), ub = vUnit(b);
  const cx = ua.y * ub.z - ua.z * ub.y;
  const cy = ua.z * ub.x - ua.x * ub.z;
  const cz = ua.x * ub.y - ua.y * ub.x;
  return Math.atan2(Math.hypot(cx, cy, cz), vDot(ua, ub)) * RAD2ARCSEC;
}

function equatorialVecToEcliptic(v, obliquityDeg) {
  const e = obliquityDeg * DEG2RAD, ce = Math.cos(e), se = Math.sin(e);
  return { x: v.x, y: v.y * ce + v.z * se, z: -v.y * se + v.z * ce };
}

function suryaStateFromSiddhanta(time) {
  const meanNirayana = norm360(
    (360 * ((SURYA_YUGA_REVOLUTIONS * time.ahargana) / MAHAYUGA_CIVIL_DAYS)) % 360
  );
  const mandoccaNirayana = SURYA_MANDOCCA_NIRAYANA_DEG;
  const kendraDeg = norm360(meanNirayana - mandoccaNirayana);
  const ratio = SURYA_MANDA_EPICYCLE_DEG / 360;
  const mandaPhalaDeg = Math.asin(ratio * Math.sin(kendraDeg * DEG2RAD)) * RAD2DEG;
  const trueNirayana = norm360(meanNirayana - mandaPhalaDeg);
  const eccentricity = ratio / 2;
  const nuDeg = norm360(kendraDeg - 180);
  const p = 1 - eccentricity * eccentricity;
  const radiusAu = p / (1 + eccentricity * Math.cos(nuDeg * DEG2RAD));

  return {
    sayanaTrueLonDeg: norm360(trueNirayana + (time.ayanamsaDeg ?? 0)),
    sayanaMandoccaDeg: norm360(mandoccaNirayana + (time.ayanamsaDeg ?? 0)),
    eccentricity,
    radiusAu,
    pramana: 'sambhavya',
  };
}

function earthOrbitalVelocityAuPerDay(surya) {
  const e = surya.eccentricity;
  const perihelionRad = surya.sayanaMandoccaDeg * DEG2RAD;
  const nuRad = norm360(surya.sayanaTrueLonDeg + 180 - surya.sayanaMandoccaDeg) * DEG2RAD;
  const scale = GAUSS_K / Math.sqrt(1 - e * e);
  const cw = Math.cos(perihelionRad), sw = Math.sin(perihelionRad);
  const sn = Math.sin(nuRad), cn = Math.cos(nuRad);
  const a1 = -sn, a2 = e + cn;
  return {
    x: scale * (a1 * cw - a2 * sw),
    y: scale * (a1 * sw + a2 * cw),
    z: 0,
  };
}

/**
 * Velocity of the observer's eye due to Earth's rotation, AU/day, in ecliptic-of-date rectangular coordinates.
 */
function observerRotationVelocityAuPerDay(sthana, gastDeg, obliquityDeg) {
  const phi = sthana.latDeg * DEG2RAD;
  const f1 = 1 - EARTH_FLATTENING;
  const C = 1 / Math.sqrt(Math.cos(phi) ** 2 + f1 * f1 * Math.sin(phi) ** 2);
  const hRe = (sthana.altM ?? 0) / 1000 / EARTH_EQ_RADIUS_KM;
  const rhoCos = (C + hRe) * Math.cos(phi);
  const thetaRad = norm360(gastDeg + sthana.lonDeg) * DEG2RAD;
  const px = rhoCos * Math.cos(thetaRad);
  const py = rhoCos * Math.sin(thetaRad);
  const toAu = EARTH_EQ_RADIUS_KM / AU_KM;
  const vEq = {
    x: -EARTH_ROT_RAD_PER_DAY * py * toAu,
    y: EARTH_ROT_RAD_PER_DAY * px * toAu,
    z: 0,
  };
  return equatorialVecToEcliptic(vEq, obliquityDeg);
}

function applyVelocityAberration(direction, betaVec) {
  const u = vUnit(direction);
  const b2 = vDot(betaVec, betaVec);
  const bm1 = Math.sqrt(Math.max(0, 1 - b2));
  const udb = vDot(u, betaVec);
  const w = 1 + udb / (1 + bm1);
  return vUnit(vAdd(vScale(u, bm1), vScale(betaVec, w)));
}

/**
 * Classical elliptic annual aberration (Bradley + eccentric term), in arcsec.
 */
function annualAberrationClassical(sayanaLonDeg, latitudeDeg, surya, kappaArcsec = KAPPA_ARCSEC_CANONICAL) {
  const beta = latitudeDeg * DEG2RAD;
  const cosB = Math.cos(beta);
  const e = surya.eccentricity;
  const sunMinusLam = (surya.sayanaTrueLonDeg - sayanaLonDeg) * DEG2RAD;
  const perMinusLam = (surya.sayanaMandoccaDeg - sayanaLonDeg) * DEG2RAD;

  const deltaLonArcsec =
    (-kappaArcsec * Math.cos(sunMinusLam) + e * kappaArcsec * Math.cos(perMinusLam)) /
    (Math.abs(cosB) < 1e-12 ? 1e-12 : cosB);
  const deltaLatArcsec =
    -kappaArcsec * Math.sin(beta) * (Math.sin(sunMinusLam) - e * Math.sin(perMinusLam));

  return { deltaLonArcsec, deltaLatArcsec };
}

function componentFromDirections(name, before, after, pramana) {
  const a = sphericalFromDir(before);
  const b = sphericalFromDir(after);
  return {
    name,
    deltaLonArcsec: angleDiff(b.lonDeg, a.lonDeg) * 3600,
    deltaLatArcsec: (b.latDeg - a.latDeg) * 3600,
    totalArcsec: separationArcsec(before, after),
    pramana,
  };
}

function computeAberration(input) {
  const {
    graha,
    sayanaLonDeg,
    latitudeDeg,
    distanceAu,
    time,
    sthana,
    geocentricLonPerDayDeg,
    geocentricLatPerDayDeg,
  } = input;

  const surya = input.surya ?? suryaStateFromSiddhanta(time);
  const obliquityDeg = input.obliquityDeg ?? EO.meanObliquityDeg(EO.centuriesOfJd(time.jdTT));

  const vEarth = earthOrbitalVelocityAuPerDay(surya);
  const vEye = sthana
    ? observerRotationVelocityAuPerDay(sthana, time.gastDeg, obliquityDeg)
    : { x: 0, y: 0, z: 0 };

  const kappaDerivedArcsec = (vLen(vEarth) / C_AU_PER_DAY) * RAD2ARCSEC;
  const kappaResidualArcsec = kappaDerivedArcsec - KAPPA_ARCSEC_CANONICAL;
  const travelMinutes = lightTravelMinutes(distanceAu);
  const geometric = dirFromSpherical(sayanaLonDeg, latitudeDeg);

  if (isChhayaGraha(graha)) {
    const zero = { name: 'none', deltaLonArcsec: 0, deltaLatArcsec: 0, totalArcsec: 0, pramana: 'siddha' };
    return {
      graha,
      annual: { ...zero, name: 'annual' },
      diurnal: { ...zero, name: 'diurnal' },
      lightTime: { ...zero, name: 'light-time' },
      total: { ...zero, name: 'total' },
      travelMinutes: 0,
      kappaDerivedArcsec,
      kappaResidualArcsec,
      earthVelocityAuPerDay: vEarth,
      observerVelocityAuPerDay: vEye,
      classicalAnnual: { deltaLonArcsec: 0, deltaLatArcsec: 0 },
      crossCheckArcsec: 0,
      pramana: 'siddha',
    };
  }

  const betaEarth = vScale(vEarth, 1 / C_AU_PER_DAY);
  const afterAnnual = applyVelocityAberration(geometric, betaEarth);
  const annual = componentFromDirections('annual', geometric, afterAnnual, 'siddha');

  let diurnal;
  if (sthana) {
    const betaBoth = vScale(vAdd(vEarth, vEye), 1 / C_AU_PER_DAY);
    const afterBoth = applyVelocityAberration(geometric, betaBoth);
    diurnal = componentFromDirections('diurnal', afterAnnual, afterBoth, 'siddha');
  } else {
    diurnal = { name: 'diurnal', deltaLonArcsec: 0, deltaLatArcsec: 0, totalArcsec: 0, pramana: 'siddha' };
  }

  let lightTime;
  if (geocentricLonPerDayDeg !== undefined || geocentricLatPerDayDeg !== undefined) {
    const tauDays = lightTimeDays(distanceAu);
    const dLon = -tauDays * (geocentricLonPerDayDeg ?? 0) * 3600;
    const dLat = -tauDays * (geocentricLatPerDayDeg ?? 0) * 3600;
    lightTime = {
      name: 'light-time',
      deltaLonArcsec: dLon,
      deltaLatArcsec: dLat,
      totalArcsec: Math.hypot(dLon * Math.cos(latitudeDeg * DEG2RAD), dLat),
      pramana: 'siddha',
    };
  } else {
    lightTime = { name: 'light-time', deltaLonArcsec: 0, deltaLatArcsec: 0, totalArcsec: 0, pramana: 'siddha' };
  }

  const totalLon = annual.deltaLonArcsec + diurnal.deltaLonArcsec + lightTime.deltaLonArcsec;
  const totalLat = annual.deltaLatArcsec + diurnal.deltaLatArcsec + lightTime.deltaLatArcsec;
  const apparent = dirFromSpherical(sayanaLonDeg + totalLon / 3600, latitudeDeg + totalLat / 3600);
  const total = {
    name: 'total',
    deltaLonArcsec: totalLon,
    deltaLatArcsec: totalLat,
    totalArcsec: separationArcsec(geometric, apparent),
    pramana: 'siddha',
  };

  const classicalAnnual = annualAberrationClassical(sayanaLonDeg, latitudeDeg, surya, kappaDerivedArcsec);
  const crossCheckArcsec = Math.hypot(
    (classicalAnnual.deltaLonArcsec - annual.deltaLonArcsec) * Math.cos(latitudeDeg * DEG2RAD),
    classicalAnnual.deltaLatArcsec - annual.deltaLatArcsec
  );

  return {
    graha,
    annual,
    diurnal,
    lightTime,
    total,
    travelMinutes,
    kappaDerivedArcsec,
    kappaResidualArcsec,
    earthVelocityAuPerDay: vEarth,
    observerVelocityAuPerDay: vEye,
    classicalAnnual,
    crossCheckArcsec,
    pramana: surya.pramana === 'siddha' ? 'siddha' : 'sambhavya',
  };
}

function aberrationLightFields(input) {
  const record = computeAberration(input);
  const lonArcsec = record.annual.deltaLonArcsec + record.diurnal.deltaLonArcsec;
  const latArcsec = record.annual.deltaLatArcsec + record.diurnal.deltaLatArcsec;
  const observerMotionOnly = dirFromSpherical(
    input.sayanaLonDeg + lonArcsec / 3600,
    input.latitudeDeg + latArcsec / 3600
  );
  return {
    aberrationArcsec: separationArcsec(
      dirFromSpherical(input.sayanaLonDeg, input.latitudeDeg),
      observerMotionOnly
    ),
    travelMinutes: record.travelMinutes,
    record,
    signedLonArcsec: lonArcsec,
    signedLatArcsec: latArcsec,
  };
}

function applyAberrationToPosition(input) {
  const record = computeAberration(input);
  return {
    sayanaLonDeg: norm360(input.sayanaLonDeg + record.total.deltaLonArcsec / 3600),
    latitudeDeg: input.latitudeDeg + record.total.deltaLatArcsec / 3600,
    record,
  };
}

// ── PARALLAX ────────────────────────────────────────────────────────────────

function observerGeocentric(sthana) {
  const phiRad = sthana.latDeg * DEG2RAD;
  const hOverA = (sthana.altM ?? 0) / 1000 / EARTH_EQUATORIAL_RADIUS_KM;
  const uRad = Math.atan2(EARTH_AXIS_RATIO * Math.sin(phiRad), Math.cos(phiRad));
  const rhoSinPhiPrime = EARTH_AXIS_RATIO * Math.sin(uRad) + hOverA * Math.sin(phiRad);
  const rhoCosPhiPrime = Math.cos(uRad) + hOverA * Math.cos(phiRad);
  const rho = Math.hypot(rhoCosPhiPrime, rhoSinPhiPrime);
  const phiPrimeDeg = Math.atan2(rhoSinPhiPrime, rhoCosPhiPrime) * RAD2DEG;

  return {
    rhoSinPhiPrime,
    rhoCosPhiPrime,
    rhoEarthRadii: rho,
    distanceFromCentreKm: rho * EARTH_EQUATORIAL_RADIUS_KM,
    geocentricLatDeg: phiPrimeDeg,
    geodeticLatDeg: sthana.latDeg,
    latitudeReductionArcsec: (sthana.latDeg - phiPrimeDeg) * 3600,
    pramana: 'siddha',
  };
}

function localSiderealTimeDeg(gastDeg, sthana) {
  return norm360(gastDeg + sthana.lonDeg);
}

function observerEquatorialVector(obs, lstDeg) {
  const lstRad = norm360(lstDeg) * DEG2RAD;
  return [
    obs.rhoCosPhiPrime * Math.cos(lstRad),
    obs.rhoCosPhiPrime * Math.sin(lstRad),
    obs.rhoSinPhiPrime,
  ];
}

function horizontalParallaxDegFromKm(distanceKm) {
  if (!(distanceKm > EARTH_EQUATORIAL_RADIUS_KM)) return 90;
  return Math.asin(EARTH_EQUATORIAL_RADIUS_KM / distanceKm) * RAD2DEG;
}

function horizontalParallaxDeg(distanceAU) {
  return horizontalParallaxDegFromKm(distanceAU * AU_KM);
}

function solarParallaxArcsec() {
  return horizontalParallaxDeg(1) * 3600;
}

function separationArcsecArr(a, b) {
  const la = Math.hypot(a[0], a[1], a[2]);
  const lb = Math.hypot(b[0], b[1], b[2]);
  if (la === 0 || lb === 0) return 0;
  const ua = [a[0] / la, a[1] / la, a[2] / la];
  const ub = [b[0] / lb, b[1] / lb, b[2] / lb];
  const cx = ua[1] * ub[2] - ua[2] * ub[1];
  const cy = ua[2] * ub[0] - ua[0] * ub[2];
  const cz = ua[0] * ub[1] - ua[1] * ub[0];
  const dot = ua[0] * ub[0] + ua[1] * ub[1] + ua[2] * ub[2];
  return Math.atan2(Math.hypot(cx, cy, cz), dot) * RAD2DEG * 3600;
}

function eclipticToEquatorial(p, obliquityDeg) {
  const e = obliquityDeg * DEG2RAD;
  const lam = p.lonDeg * DEG2RAD;
  const bet = p.latDeg * DEG2RAD;
  const sinDec = Math.sin(bet) * Math.cos(e) + Math.cos(bet) * Math.sin(e) * Math.sin(lam);
  const y = Math.sin(lam) * Math.cos(e) - Math.tan(bet) * Math.sin(e);
  const x = Math.cos(lam);
  return {
    raDeg: norm360(Math.atan2(y, x) * RAD2DEG),
    decDeg: Math.asin(clamp(sinDec, -1, 1)) * RAD2DEG,
    distanceAU: p.distanceAU,
  };
}

function equatorialToEcliptic(p, obliquityDeg) {
  const e = obliquityDeg * DEG2RAD;
  const ra = p.raDeg * DEG2RAD;
  const dec = p.decDeg * DEG2RAD;
  const sinLat = Math.sin(dec) * Math.cos(e) - Math.cos(dec) * Math.sin(e) * Math.sin(ra);
  const y = Math.sin(ra) * Math.cos(e) + Math.tan(dec) * Math.sin(e);
  const x = Math.cos(ra);
  return {
    lonDeg: norm360(Math.atan2(y, x) * RAD2DEG),
    latDeg: Math.asin(clamp(sinLat, -1, 1)) * RAD2DEG,
    distanceAU: p.distanceAU,
  };
}

function equatorialParallax(geo, sthana, gastDeg) {
  const obs = observerGeocentric(sthana);
  const lstDeg = localSiderealTimeDeg(gastDeg, sthana);
  const eye = observerEquatorialVector(obs, lstDeg);
  const rRe = (geo.distanceAU * AU_KM) / EARTH_EQUATORIAL_RADIUS_KM;
  const raRad = geo.raDeg * DEG2RAD;
  const decRad = geo.decDeg * DEG2RAD;
  const g = [
    rRe * Math.cos(decRad) * Math.cos(raRad),
    rRe * Math.cos(decRad) * Math.sin(raRad),
    rRe * Math.sin(decRad),
  ];
  const t = [g[0] - eye[0], g[1] - eye[1], g[2] - eye[2]];
  const tLen = Math.hypot(t[0], t[1], t[2]);
  const topoRaDeg = norm360(Math.atan2(t[1], t[0]) * RAD2DEG);
  const topoDecDeg = Math.asin(clamp(t[2] / tLen, -1, 1)) * RAD2DEG;
  const topoDistanceAU = (tLen * EARTH_EQUATORIAL_RADIUS_KM) / AU_KM;

  return {
    topocentric: { raDeg: topoRaDeg, decDeg: topoDecDeg, distanceAU: topoDistanceAU },
    record: {
      horizontalParallaxDeg: horizontalParallaxDeg(geo.distanceAU),
      parallaxArcsec: separationArcsecArr(g, t),
      deltaLonArcsec: 0,
      deltaLatArcsec: 0,
      deltaRaArcsec: fold180(topoRaDeg - geo.raDeg) * 3600 * Math.cos(decRad),
      deltaDecArcsec: (topoDecDeg - geo.decDeg) * 3600,
      topocentricDistanceAU: topoDistanceAU,
      geocentricDistanceAU: geo.distanceAU,
      semiDiameterRatio: geo.distanceAU / topoDistanceAU,
      pramana: 'siddha',
    },
  };
}

function eclipticParallax(geo, sthana, gastDeg, obliquityDeg) {
  const epsRad = obliquityDeg * DEG2RAD;
  const cosE = Math.cos(epsRad), sinE = Math.sin(epsRad);
  const rRe = (geo.distanceAU * AU_KM) / EARTH_EQUATORIAL_RADIUS_KM;
  const lamRad = geo.lonDeg * DEG2RAD;
  const betRad = geo.latDeg * DEG2RAD;
  const gEcl = [
    rRe * Math.cos(betRad) * Math.cos(lamRad),
    rRe * Math.cos(betRad) * Math.sin(lamRad),
    rRe * Math.sin(betRad),
  ];
  const obs = observerGeocentric(sthana);
  const eyeEq = observerEquatorialVector(obs, localSiderealTimeDeg(gastDeg, sthana));
  const eyeEcl = [
    eyeEq[0],
    eyeEq[1] * cosE + eyeEq[2] * sinE,
    -eyeEq[1] * sinE + eyeEq[2] * cosE,
  ];
  const t = [gEcl[0] - eyeEcl[0], gEcl[1] - eyeEcl[1], gEcl[2] - eyeEcl[2]];
  const tLen = Math.hypot(t[0], t[1], t[2]);
  const topoLonDeg = norm360(Math.atan2(t[1], t[0]) * RAD2DEG);
  const topoLatDeg = Math.asin(clamp(t[2] / tLen, -1, 1)) * RAD2DEG;
  const topoDistanceAU = (tLen * EARTH_EQUATORIAL_RADIUS_KM) / AU_KM;

  const eq = eclipticToEquatorial(geo, obliquityDeg);
  const eqTopo = eclipticToEquatorial(
    { lonDeg: topoLonDeg, latDeg: topoLatDeg, distanceAU: topoDistanceAU },
    obliquityDeg
  );

  return {
    topocentric: { lonDeg: topoLonDeg, latDeg: topoLatDeg, distanceAU: topoDistanceAU },
    record: {
      horizontalParallaxDeg: horizontalParallaxDeg(geo.distanceAU),
      parallaxArcsec: separationArcsecArr(gEcl, t),
      deltaLonArcsec: fold180(topoLonDeg - geo.lonDeg) * 3600 * Math.cos(betRad),
      deltaLatArcsec: (topoLatDeg - geo.latDeg) * 3600,
      deltaRaArcsec: fold180(eqTopo.raDeg - eq.raDeg) * 3600 * Math.cos(eq.decDeg * DEG2RAD),
      deltaDecArcsec: (eqTopo.decDeg - eq.decDeg) * 3600,
      topocentricDistanceAU: topoDistanceAU,
      geocentricDistanceAU: geo.distanceAU,
      semiDiameterRatio: geo.distanceAU / topoDistanceAU,
      pramana: 'siddha',
    },
  };
}

function equatorialToHorizon(p, sthana, gastDeg) {
  const lst = localSiderealTimeDeg(gastDeg, sthana);
  const haDeg = norm360(lst - p.raDeg);
  const ha = haDeg * DEG2RAD;
  const phi = observerGeocentric(sthana).geocentricLatDeg * DEG2RAD;
  const dec = p.decDeg * DEG2RAD;
  const sinAlt = Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(ha);
  const altitudeDeg = Math.asin(clamp(sinAlt, -1, 1)) * RAD2DEG;
  const y = -Math.cos(dec) * Math.sin(ha);
  const x = Math.sin(dec) * Math.cos(phi) - Math.cos(dec) * Math.sin(phi) * Math.cos(ha);
  const azimuthDeg = norm360(Math.atan2(y, x) * RAD2DEG);
  return { altitudeDeg, azimuthDeg, hourAngleDeg: haDeg };
}

// ── ATMOSPHERIC REFRACTION & HORIZON DIP ────────────────────────────────────

function airDensityFactor(sthana = {}) {
  const P = sthana.pressureMb ?? STANDARD_PRESSURE_MB;
  const T = sthana.tempC ?? STANDARD_TEMPERATURE_C;
  return (P / STANDARD_PRESSURE_MB) * (283 / (273 + T));
}

/**
 * Bennett 1982 atmospheric refraction (apparent -> true altitude), scaled by observer P/T.
 */
function refractionFromApparent(apparentAltitudeDeg, sthana = {}) {
  const h = apparentAltitudeDeg;
  const f = airDensityFactor(sthana);
  const innerDeg = h + 7.31 / (h + 4.4);
  let rArcmin = 1 / Math.tan(innerDeg * DEG2RAD);
  rArcmin -= 0.06 * Math.sin((14.7 * rArcmin + 13) * DEG2RAD);
  if (rArcmin < 0) rArcmin = 0;
  rArcmin *= f;
  const rDeg = rArcmin / 60;
  return {
    refractionArcmin: rArcmin,
    refractionDeg: rDeg,
    apparentAltitudeDeg: h,
    trueAltitudeDeg: h - rDeg,
    densityFactor: f,
    aboveThreshold: h > REFRACTION_NEGLIGIBLE_ALTITUDE_DEG,
    pramana: 'sambhavya',
  };
}

/**
 * Saemundsson 1986 inverse atmospheric refraction (true -> apparent altitude), scaled by observer P/T.
 */
function refractionFromTrue(trueAltitudeDeg, sthana = {}) {
  const h = trueAltitudeDeg;
  const f = airDensityFactor(sthana);
  const innerDeg = h + 10.3 / (h + 5.11);
  let rArcmin = 1.02 / Math.tan(innerDeg * DEG2RAD);
  if (rArcmin < 0) rArcmin = 0;
  rArcmin *= f;
  const rDeg = rArcmin / 60;
  return {
    refractionArcmin: rArcmin,
    refractionDeg: rDeg,
    apparentAltitudeDeg: h + rDeg,
    trueAltitudeDeg: h,
    densityFactor: f,
    aboveThreshold: h > REFRACTION_NEGLIGIBLE_ALTITUDE_DEG,
    pramana: 'sambhavya',
  };
}

function horizonDipArcmin(eyeHeightM, terrestrialRefractionK = 0.13) {
  if (!(eyeHeightM > 0)) return 0;
  const ReKm = EARTH_EQUATORIAL_RADIUS_KM;
  const hKm = eyeHeightM / 1000;
  const geomDipDeg = Math.acos(ReKm / (ReKm + hKm)) * RAD2DEG;
  const refractedDipDeg = geomDipDeg * Math.sqrt(1 - terrestrialRefractionK);
  return refractedDipDeg * 60;
}

function horizonDipDeg(eyeHeightM, terrestrialRefractionK = 0.13) {
  return horizonDipArcmin(eyeHeightM, terrestrialRefractionK) / 60;
}

/**
 * Depression of the visible horizon for an eye raised eyeHeightM metres above the surface.
 */
function horizonDip(eyeHeightM, terrestrialRefractionK = 0.13) {
  const dipArcmin = horizonDipArcmin(eyeHeightM, terrestrialRefractionK);
  const dipDeg = dipArcmin / 60;
  return {
    dipArcmin,
    dipDeg,
    visibleHorizonAltitudeDeg: -dipDeg,
    eyeHeightM,
    pramana: 'sambhavya',
  };
}

function risingDepressionDeg(sthana = {}, semiDiameterArcmin = 0) {
  const horizRefr = refractionFromApparent(0, sthana).refractionArcmin;
  const dipArcmin = horizonDipArcmin(sthana.altM ?? 0);
  const totalArcmin = horizRefr + dipArcmin + semiDiameterArcmin;
  return {
    totalDeg: totalArcmin / 60,
    horizontalRefractionArcmin: horizRefr,
    dipArcmin,
    semiDiameterArcmin,
    pramana: 'sambhavya',
  };
}

function refractionArcminForLightRecord(trueAltitudeDeg, sthana = {}) {
  return refractionFromTrue(trueAltitudeDeg, sthana).refractionArcmin;
}

// ── EQUATION OF TIME (bhujantara + udayantara) ──────────────────────────────

function solarKernelLite(jdTT) {
  const T = EO.centuriesOfJd(jdTT);
  const T2 = T * T;
  const L0 = norm360(280.46646 + 36000.76983 * T + 0.0003032 * T2);
  const M = norm360(357.52911 + 35999.05029 * T - 0.0001537 * T2);
  const C =
    (1.914602 - 0.004817 * T - 0.000014 * T2) * sinDeg(M) +
    (0.019993 - 0.000101 * T) * sinDeg(2 * M) +
    0.000289 * sinDeg(3 * M);
  const trueLon = norm360(L0 + C);
  const e = 0.016708634 - 0.000042037 * T - 0.0000001267 * T2;
  const v = M + C;
  const R = (1.000001018 * (1 - e * e)) / (1 + e * cosDeg(v));
  const aberrationDeg = -(20.4898 / R) * ARCSEC2DEG;
  const dPsiDeg = EO.nutation(T).dpsi * ARCSEC2DEG;
  const apparentLon = norm360(trueLon + dPsiDeg + aberrationDeg);

  return {
    meanLonDeg: L0,
    meanAnomalyDeg: M,
    equationOfCentreDeg: C,
    trueLonDeg: trueLon,
    apparentLonDeg: apparentLon,
    radiusAu: R,
    pramana: 'sambhavya',
  };
}

/**
 * Equation of Time (apparent solar time - mean solar time), decomposed into
 * bhujantara (equation of centre) and udayantara (obliquity projection).
 */
function equationOfTime(jdTT, opts = {}) {
  const T = EO.centuriesOfJd(jdTT);
  const lite = solarKernelLite(jdTT);
  const nut = EO.nutation(T);
  const dPsiArcsec = nut.dpsi;
  const dPsiDeg = dPsiArcsec * ARCSEC2DEG;
  const dEpsDeg = nut.deps * ARCSEC2DEG;

  const eps = opts.trueObliquityDeg ?? (EO.meanObliquityDeg(T) + dEpsDeg);
  const L0 = opts.sunMeanLonDeg ?? lite.meanLonDeg;
  const lambdaApparent = opts.sunApparentLonDeg ?? lite.apparentLonDeg;
  const injected = opts.sunApparentLonDeg !== undefined;

  const alpha = norm360(
    Math.atan2(cosDeg(eps) * sinDeg(lambdaApparent), cosDeg(lambdaApparent)) * RAD2DEG
  );

  const ANNUAL_ABERRATION_DEG = 0.0057183;
  const eDeg = fold180(L0 - ANNUAL_ABERRATION_DEG - alpha + dPsiArcsec * cosDeg(eps) * ARCSEC2DEG);

  const lambdaTrue = injected ? lambdaApparent - dPsiDeg : lite.trueLonDeg;
  const alphaTrue = norm360(
    Math.atan2(cosDeg(eps) * sinDeg(lambdaTrue), cosDeg(lambdaTrue)) * RAD2DEG
  );
  const udayantaraDeg = fold180(lambdaTrue - alphaTrue);
  const bhujantaraDeg = fold180(L0 - lambdaTrue);

  return {
    minutes: eDeg * 4,
    degrees: eDeg,
    bhujantaraMinutes: bhujantaraDeg * 4,
    udayantaraMinutes: udayantaraDeg * 4,
    sunApparentLonDeg: lambdaApparent,
    sunRightAscensionDeg: alpha,
    trueObliquityDeg: eps,
    pramana: 'sambhavya',
  };
}

function illuminatedFraction(bodyLonDeg, bodyDistAU, sunLonDeg, sunDistAU) {
  const psiRad = Math.abs(angleDiff(bodyLonDeg, sunLonDeg)) * DEG2RAD;
  const rsb = Math.sqrt(
    Math.max(1e-12, sunDistAU * sunDistAU + bodyDistAU * bodyDistAU - 2 * sunDistAU * bodyDistAU * Math.cos(psiRad))
  );
  const cosI = clamp((bodyDistAU * bodyDistAU + rsb * rsb - sunDistAU * sunDistAU) / (2 * bodyDistAU * rsb), -1, 1);
  return (1 + cosI) / 2;
}

module.exports = {
  // Light-time
  LIGHT_KM_PER_SEC,
  AU_KM,
  SECONDS_PER_DAY,
  MINUTES_PER_DAY,
  LIGHT_TIME_SEC_PER_AU,
  LIGHT_TIME_DAYS_PER_AU,
  LIGHT_TIME_MIN_PER_AU,
  LIGHT_TIME_TOLERANCE_DAYS,
  LIGHT_TIME_MAX_ITERATIONS,
  lightTravelDays,
  lightTravelMinutes,
  lightTravelSeconds,
  lightRangeAuFromMinutes,
  lightTimeDays,
  auToYojana,
  solveLightTime,
  lightTimeIterate,

  // Aberration
  C_AU_PER_DAY,
  GAUSS_K,
  KAPPA_ARCSEC_CANONICAL,
  EARTH_EQ_RADIUS_KM,
  EARTH_FLATTENING,
  EARTH_ROT_RAD_PER_DAY,
  RAD2ARCSEC,
  dirFromSpherical,
  sphericalFromDir,
  separationArcsec,
  suryaStateFromSiddhanta,
  earthOrbitalVelocityAuPerDay,
  observerRotationVelocityAuPerDay,
  applyVelocityAberration,
  annualAberrationClassical,
  computeAberration,
  aberrationLightFields,
  applyAberrationToPosition,

  // Parallax & horizon
  EARTH_EQUATORIAL_RADIUS_KM,
  EARTH_POLAR_RADIUS_KM,
  EARTH_AXIS_RATIO,
  SIDEREAL_EARTH_RADIUS_YOJANA,
  observerGeocentric,
  observerEquatorialVector,
  localSiderealTimeDeg,
  horizontalParallaxDegFromKm,
  horizontalParallaxDeg,
  solarParallaxArcsec,
  equatorialParallax,
  eclipticParallax,
  eclipticToEquatorial,
  equatorialToEcliptic,
  equatorialToHorizon,

  // Refraction & horizon dip
  STANDARD_PRESSURE_MB,
  STANDARD_TEMPERATURE_C,
  REFRACTION_NEGLIGIBLE_ALTITUDE_DEG,
  airDensityFactor,
  refractionFromApparent,
  refractionFromTrue,
  horizonDipArcmin,
  horizonDipDeg,
  horizonDip,
  risingDepressionDeg,
  refractionArcminForLightRecord,

  // Equation of time & visibility
  solarKernelLite,
  equationOfTime,
  illuminatedFraction,
  COMBUSTION_ARC_DEG,
  HELIACAL_MIN_ELONGATION_DEG,
  STATIONARY_RATE_DEG_PER_DAY,
};
