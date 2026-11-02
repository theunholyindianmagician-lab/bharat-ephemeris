'use strict';
/**
 * प्रमाण: पाठ SS ch. 1–2 (mean motions, the four operations, the epicycles, the latitudes) · गणित (the text's integers on the lattice; asakṛt) · भारतीय-रूप·पुनर्मापित (the patha tier's bound means and re-measured text numbers, patha-bandha.json)
 * purnanka-graha-engine.js — पूर्णाङ्क ग्रह-यन्त्र: the nine grahas by the Sūrya-Siddhānta's own arithmetic
 *
 *   1.29–1.34   mean motions from the mahāyuga bhagaṇas on 1,577,917,828 civil days (1.37)
 *   1.41–1.44   the apsides (mandocca) and nodes (pāta) move by their kalpa revolutions (KALPA_APSIS_REVS, KALPA_NODE_REVS)
 *   1.45–1.47   452¾ yugas gone at the Kali start
 *   1.68–1.70   greatest latitudes (parama-vikṣepa)
 *   2.17–2.33   the 24 R-sines on R = 3438, linear interpolation, the arc from the sine; Mādhava's sine as an exact alternative
 *   2.34–2.38   manda and śīghra epicycles, even/odd, pulsating with the sine of the bhuja
 *   2.39–2.42   manda-phala, śīghra-phala, the karṇa (hypotenuse) — the text's distance
 *   2.43–2.45   the four operations (half śīghra, half manda, whole manda, whole śīghra) with the half-circle sign rule
 *   2.47–2.51   motion by difference; negative motion is vakra
 *   2.56–2.58   the node corrected by the śīghra (or reversed manda) equation; latitude ÷ the last karṇa; the Moon's by R
 *   7.13–7.23   the discs of the star-planets on the Moon's orbit and the kinds of conjunction (bheda, ullekha, yuddha, samāgama)
 *   9.6–9.9     the setting limits (astāṃśa) — here applied to the longitude difference; the time-degree form is in shastra-patha/ss-drishya.js
 *   12.85–12.90 the kakṣyās in yojanas (Rāhu's own, 12.88)
 *
 * Nothing on the default path is a modern constant. The 2L_J − 5L_Sa long-period harmonic (greatInequalityHarmonics) is research,
 * not a verse, and runs only with { applyGreatInequality: true }. The owner's physics-fact functions at the end of this file
 * (venusPentagramResonance, mercuryRelativisticPrecession, saturnSadeSatiMetrics, jupiterPhysicalDynamics) are the owner's
 * separate work (PROVENANCE §3); no served position reads them.
 */

const {
  Q,
  Rational,
  integerSqrt,
  N_SPANDAS,
  SPANDAS_PER_ARCMIN,
  SPANDAS_PER_ARCSEC,
  YUGA_CIVIL_DAYS,
  YUGA_SOLAR_YEARS,
} = require('./spanda-lattice.js');

// ── 1. Fundamental Revolutions per Mahāyuga (SS 1.29–34) ────────────────────
const BHAGANAS = Object.freeze({
  sun: 4320000n,
  moon: 57753336n,
  mars: 2296832n,
  mercury_sighra: 17937060n, // Mercury revolving around the Sun
  jupiter: 364220n,
  venus_sighra: 7022376n,    // Venus revolving around the Sun
  saturn: 146568n,
  moon_apogee: 488203n,      // Candrocca (direct / eastward)
  moon_node: 232238n,        // Rāhu (westward / retrograde)
});

// Epicycle Circumferences in Degrees (Manda Even / Manda Odd, Śīghra Even / Śīghra Odd)
// SS 2.34–37
const EPICYCLES = Object.freeze({
  sun:     { mandaEven: Q(14n, 1n), mandaOdd: Q(41n, 3n), sighraEven: Q(0n, 1n), sighraOdd: Q(0n, 1n) },
  moon:    { mandaEven: Q(32n, 1n), mandaOdd: Q(95n, 3n), sighraEven: Q(0n, 1n), sighraOdd: Q(0n, 1n) },
  mars:    { mandaEven: Q(75n, 1n), mandaOdd: Q(72n, 1n), sighraEven: Q(235n, 1n), sighraOdd: Q(232n, 1n) },
  mercury: { mandaEven: Q(30n, 1n), mandaOdd: Q(28n, 1n), sighraEven: Q(133n, 1n), sighraOdd: Q(132n, 1n) },
  jupiter: { mandaEven: Q(33n, 1n), mandaOdd: Q(32n, 1n), sighraEven: Q(70n, 1n),  sighraOdd: Q(72n, 1n) },
  venus:   { mandaEven: Q(12n, 1n), mandaOdd: Q(11n, 1n), sighraEven: Q(262n, 1n), sighraOdd: Q(260n, 1n) },
  saturn:  { mandaEven: Q(49n, 1n), mandaOdd: Q(48n, 1n), sighraEven: Q(39n, 1n),  sighraOdd: Q(40n, 1n) },
});

// ── 2. Classical Sine Tables and Polynomials ────────────────────────────────
// The 24 Sūrya-Siddhānta Tabular Sines for R = 3438' (SS 2.17–22)
const SS_JYA_TABLE = Object.freeze([
     0n,  225n,  449n,  671n,  890n, 1105n, 1315n, 1520n,
  1719n, 1910n, 2093n, 2267n, 2431n, 2585n, 2728n, 2859n,
  2978n, 3084n, 3177n, 3256n, 3321n, 3372n, 3409n, 3431n, 3438n
]);
const R_SINE = 3438n;

/**
 * Exact rational linear interpolation of the 24-entry SS sine table.
 * arcMinutes in [0, 5400] (0° to 90°).
 */
function ssSineRational(arcMinutesQ) {
  const arc = Rational.from(arcMinutesQ);
  let idx = arc.div(225).floor();
  if (idx < 0n) idx = 0n;
  if (idx > 23n) idx = 23n;

  const base = arc.sub(Q(idx * 225n));
  const j0 = SS_JYA_TABLE[Number(idx)];
  const j1 = SS_JYA_TABLE[Number(idx + 1n)];
  const delta = j1 - j0;

  // j = j0 + (arc - idx*225) * delta / 225
  return Q(j0, 1n).add(base.mul(delta).div(225n));
}

/**
 * Mādhava's 5-term rational sine series (Kerala 14th c., encoded in Kaṭapayādi).
 * Exact radius R = 3437'44"48''' = 12,375,888 thirds of arc.
 */
function madhavaSineRational(arcMinutesQ) {
  const m = Rational.from(arcMinutesQ);
  // Quadrant q = 5400'
  const q = Q(5400n, 1n);
  const xOverQ = m.div(q);
  const xOverQ2 = xOverQ.mul(xOverQ);

  // Constants in thirds of arc: c1..c5
  // c1 = 2220'39"40''' = 2220×3600 + 39×60 + 40 = 7994380   (nirviddhāṅganarendraruṅ)
  // c2 = 273'57"47'''  = 986267
  // c3 = 16'05"41'''   = 57941
  // c4 = 0'33"06'''    = 1986
  // c5 = 0'00"44'''    = 44
  const c5 = Q(44n, 3600n);
  const c4 = Q(1986n, 3600n);
  const c3 = Q(57941n, 3600n);
  const c2 = Q(986267n, 3600n);
  const c1 = Q(7994380n, 3600n);

  const t4 = c4.sub(xOverQ2.mul(c5));
  const t3 = c3.sub(xOverQ2.mul(t4));
  const t2 = c2.sub(xOverQ2.mul(t3));
  const t1 = c1.sub(xOverQ2.mul(t2));

  // Rsin(x) = x - (x/q)^3 * t1
  const xOverQ3 = xOverQ.mul(xOverQ2);
  return m.sub(xOverQ3.mul(t1));
}

// ── 3. Exact Mean Place Computation on Spanda Lattice ───────────────────────
// Sūrya-Siddhānta 1.45–47: 452¾ Mahāyugas (1811/4) elapsed at Kali epoch
const Q_NUM = 1811n, Q_DEN = 4n;

/**
 * Computes the mean position of a graha in arcminutes [0, 21600)
 * at day instant (Ahargaṇa) from Kali epoch.
 */
// SS 1.41–1.42: revolutions of the apsides (mandocca) in a kalpa, eastward; SS 1.43–1.44: of the nodes (pāta), westward.
const KALPA_APSIS_REVS = Object.freeze({ sun_apogee: 387n, mars_apogee: 204n, mercury_apogee: 368n, jupiter_apogee: 900n, venus_apogee: 535n, saturn_apogee: 39n });
const KALPA_NODE_REVS = Object.freeze({ mars_node: 214n, mercury_node: 488n, jupiter_node: 174n, venus_node: 903n, saturn_node: 662n });

function meanLongitudeArcmin(grahaKey, aharganaDaysQ, numbers) {
  if (numbers && numbers.mean[grahaKey]) {                       // पाठ-बन्ध: dhruva + count × (days since the epoch) ÷ the para's days (1.53)
    const MO = require('./meridian.js').RECORD_OFFSET_Q;                                                 // the engine's day → the record's (owner rule A)
    const l = numbers.mean[grahaKey], dt = Rational.from(aharganaDaysQ).add(Q(MO.num, MO.den)).sub(Q(numbers.epoch, 1n));
    let pos = Q(l.dhruva * 21600n, numbers.N).add(dt.mul(Q(l.count * 21600n, numbers.days))).mod(21600n);
    if (pos.lt(0)) pos = pos.add(21600n);
    return pos;
  }
  const isKalpaApsis = KALPA_APSIS_REVS[grahaKey] !== undefined;
  const isKalpaNode = KALPA_NODE_REVS[grahaKey] !== undefined;
  const revs = isKalpaApsis ? KALPA_APSIS_REVS[grahaKey] : isKalpaNode ? KALPA_NODE_REVS[grahaKey] : BHAGANAS[grahaKey];
  if (!revs) throw new RangeError(`Unknown graha: ${grahaKey}`);
  const days = Rational.from(aharganaDaysQ);

  const isWestward = (grahaKey === 'moon_node') || isKalpaNode;
  const perYugaDen = (isKalpaApsis || isKalpaNode) ? 1000n : 1n; // apsides and nodes are counted per Kalpa (1000 yugas, SS 1.41–1.44)

  const kalpaBaseDays = new Rational(Q_NUM * YUGA_CIVIL_DAYS, Q_DEN);
  const totalDays = kalpaBaseDays.add(days);
  const yugaTotalDays = Q(YUGA_CIVIL_DAYS * perYugaDen, 1n);

  const totalRevs = totalDays.mul(Q(revs, 1n)).div(yugaTotalDays);
  let pos = totalRevs.mul(Q(21600n, 1n)).mod(21600n);
  if (pos.lt(0)) pos = pos.add(21600n);

  if (isWestward && !pos.eq(0)) {
    pos = Q(21600n, 1n).sub(pos);
  }
  return pos;
}

// ── 4. Mandaphala (Equation of Centre) Calculation ──────────────────────────
/**
 * Computes the manda equation of centre according to SS 2.34–39.
 */
function mandaphalaArcmin(grahaKey, meanArcminQ, mandoccaArcminQ, numbers) {
  const mean = Rational.from(meanArcminQ);
  const ucca = Rational.from(mandoccaArcminQ);
  const ep = (numbers && numbers.epicycles[grahaKey]) || EPICYCLES[grahaKey] || EPICYCLES.sun;

  // Kendra (anomaly) = Mean - Mandocca
  let kendra = mean.sub(ucca).mod(21600n);
  if (kendra.lt(0)) kendra = kendra.add(21600n);

  // Bhuja (quadrant argument): 0 to 90° (0 to 5400')
  let bhuja;
  let sign = 1n; // −1 = subtract, +1 = add (SS 2.45 with kendra = mean − mandocca; the text's kendra is mandocca − graha, the negative of this)
  if (kendra.lte(5400n)) {
    bhuja = kendra;
    sign = -1n;
  } else if (kendra.lte(10800n)) {
    bhuja = Q(10800n, 1n).sub(kendra);
    sign = -1n;
  } else if (kendra.lte(16200n)) {
    bhuja = kendra.sub(10800n);
    sign = 1n;
  } else {
    bhuja = Q(21600n, 1n).sub(kendra);
    sign = 1n;
  }

  // Variable Epicycle Circumference (SS 2.38):
  // Ep = epEven - (epEven - epOdd) * sin(bhuja) / R
  const sinBhuja = ssSineRational(bhuja);
  const epDiff = ep.mandaEven.sub(ep.mandaOdd);
  const currentEp = ep.mandaEven.sub(epDiff.mul(sinBhuja).div(R_SINE));

  // Bhujaphala = sin(bhuja) * currentEp / 360 (arcminutes on R); SS 2.39: the manda equation is its ARC (cāpa), by the table
  const bhujaphala = sinBhuja.mul(currentEp).div(360n);
  const mandaEquation = ssArcSineRational(bhujaphala);

  return {
    equation: mandaEquation,
    bhujaphala,
    sign, // 1n (add) or -1n (subtract)
    appliedArcmin: mandaEquation.mul(sign),
  };
}

// ── 4b. Sūrya-Siddhānta Inverse Sine & Śīghraphala (Equation of Second Anomaly) ──
/**
 * Exact rational inverse sine interpolation using the 24-entry SS Jya table.
 * Given Jya J in [0, 3438'], returns the arc in arcminutes [0, 5400'] (0° to 90°).
 */
function ssArcSineRational(jyaQ) {
  let j = Rational.from(jyaQ);
  if (j.lt(0n)) j = j.neg();
  if (j.gt(3438n)) j = Q(3438n, 1n);

  let jN = j.n;
  let jD = j.d;
  while (jN > 10n ** 200n || jD > 10n ** 200n) {
    jN /= 10n ** 50n;
    jD /= 10n ** 50n;
  }
  const jNum = Number(jN) / Number(jD);

  let idx = 0;
  for (let i = 0; i < 24; i++) {
    if (Number(SS_JYA_TABLE[i]) <= jNum && jNum <= Number(SS_JYA_TABLE[i + 1])) {
      idx = i;
      break;
    }
  }
  const j0 = SS_JYA_TABLE[idx];
  const j1 = SS_JYA_TABLE[idx + 1];
  const delta = j1 - j0;
  if (delta === 0n) return Q(BigInt(idx * 225), 1n);

  const frac = j.sub(Q(j0, 1n)).mul(225n).div(delta);
  return Q(BigInt(idx * 225), 1n).add(frac);
}

/**
 * Computes Śīghraphala according to Sūrya-Siddhānta 2.39–42 on the pure integer Spanda lattice.
 *
 * @param {string} grahaKey - 'mars', 'mercury', 'jupiter', 'venus', 'saturn'
 * @param {Rational|number|BigInt} planetArcminQ - Longitude of planet or Mandaspaṣṭa in arcmin [0, 21600)
 * @param {Rational|number|BigInt} sighroccaArcminQ - Longitude of Śīghrocca in arcmin [0, 21600)
 */
function sighraphalaArcmin(grahaKey, planetArcminQ, sighroccaArcminQ, numbers) {
  const planet = Rational.from(planetArcminQ);
  const ucca = Rational.from(sighroccaArcminQ);
  const ep = (numbers && numbers.epicycles[grahaKey]) || EPICYCLES[grahaKey];
  if (!ep || ep.sighraEven.eq(0n)) {
    return {
      equation: Q(0n, 1n),
      sign: 0n,
      appliedArcmin: Q(0n, 1n),
      karna: Q(3438n, 1n),
      dohphala: Q(0n, 1n),
      kotiphala: Q(0n, 1n),
      sphutaKoti: Q(3438n, 1n),
    };
  }

  // Kendra = Śīghrocca - Planet (mod 21,600')
  let kendra = ucca.sub(planet).mod(21600n);
  if (kendra.lt(0n)) kendra = kendra.add(21600n);

  let bhuja, koti, isFirstOrFourth;
  let sign = 1n; // + if 0 < kendra < 180°, - if 180° < kendra < 360°

  if (kendra.lte(5400n)) {
    bhuja = kendra;
    koti = Q(5400n, 1n).sub(kendra);
    isFirstOrFourth = true;
    sign = 1n;
  } else if (kendra.lte(10800n)) {
    bhuja = Q(10800n, 1n).sub(kendra);
    koti = kendra.sub(5400n);
    isFirstOrFourth = false;
    sign = 1n;
  } else if (kendra.lte(16200n)) {
    bhuja = kendra.sub(10800n);
    koti = Q(16200n, 1n).sub(kendra);
    isFirstOrFourth = false;
    sign = -1n;
  } else {
    bhuja = Q(21600n, 1n).sub(kendra);
    koti = kendra.sub(16200n);
    isFirstOrFourth = true;
    sign = -1n;
  }

  const sinBhuja = ssSineRational(bhuja);
  const sinKoti = ssSineRational(koti);

  // Variable Epicycle Circumference (SS 2.38):
  // Ep = epEven - (epEven - epOdd) * sin(bhuja) / R
  const epDiff = ep.sighraEven.sub(ep.sighraOdd);
  const currentEp = ep.sighraEven.sub(epDiff.mul(sinBhuja).div(R_SINE));

  // Dohphala = sin(bhuja) * currentEp / 360
  // Kotiphala = sin(koti) * currentEp / 360
  const dohphala = sinBhuja.mul(currentEp).div(360n);
  const kotiphala = sinKoti.mul(currentEp).div(360n);

  // Sphuṭa Koṭi (SS 2.39–41):
  // R + kotiphala in 1st & 4th quadrants; R - kotiphala in 2nd & 3rd quadrants
  const sphutaKoti = isFirstOrFourth
    ? Q(R_SINE, 1n).add(kotiphala)
    : Q(R_SINE, 1n).sub(kotiphala);

  // Śīghra Karṇa K = sqrt((Sphuṭa Koṭi)^2 + (Dohphala)^2)
  const kotiSq = sphutaKoti.mul(sphutaKoti);
  const dohSq = dohphala.mul(dohphala);
  const sumSq = kotiSq.add(dohSq);

  // Pure integer square root on BigInt with 10^9 scaling (10^18 on squared)
  const scale = 1000000000n;
  const bigNum = sumSq.n * scale * scale;
  const bigDen = sumSq.d;
  const sqrtVal = integerSqrt(bigNum / bigDen);
  const karna = Q(sqrtVal, scale);

  // Śīghra Jya = (R * Dohphala) / Karna
  const jya = Q(R_SINE, 1n).mul(dohphala).div(karna);
  const sighraEquation = ssArcSineRational(jya);

  return {
    equation: sighraEquation,
    sign,
    appliedArcmin: sighraEquation.mul(sign),
    karna,
    dohphala,
    kotiphala,
    sphutaKoti,
  };
}

/**
 * Rounded Kali-start reference values of the mandoccas — derived from the kalpa revolutions of SS 1.41–1.42 with 1.45–1.47;
 * NOT verse numbers. The engine computes the moving mandocca with meanLongitudeArcmin('<graha>_apogee', days).
 */
const CANONICAL_MANDOCCAS_ARCMIN = Object.freeze({
  mars: Q(7800n, 1n),     // 130°
  mercury: Q(13200n, 1n), // 220°
  jupiter: Q(10260n, 1n), // 171°
  venus: Q(4800n, 1n),    // 80°
  saturn: Q(14160n, 1n),  // 236°
});

/**
 * Classical Planetary Maximum Inclinations / Latitudes (Parama Vikṣepa, SS 1.68–70)
 */
const PARAMA_VIKSHEPA_ARCMIN = Object.freeze({
  sun: 0n,
  moon: 270n,    // 4° 30'
  mars: 90n,     // 1° 30'
  mercury: 120n, // 2° 00'
  jupiter: 60n,  // 1° 00'
  venus: 120n,   // 2° 00'
  saturn: 120n,  // 2° 00'
  rahu: 0n,
  ketu: 0n,
});

/**
 * Rounded Kali-start reference values of the nodes (pāta) — derived from SS 1.43–1.44; NOT verse numbers.
 * The engine computes the moving node with meanLongitudeArcmin('<graha>_node', days).
 */
const CANONICAL_GRAHA_NODES_ARCMIN = Object.freeze({
  mars: Q(2400n, 1n),    // 40°
  mercury: Q(1200n, 1n), // 20°
  jupiter: Q(4800n, 1n), // 80°
  venus: Q(3600n, 1n),   // 60°
  saturn: Q(6000n, 1n),  // 100°
});

/**
 * Combustion Limits (Asta / अस्त) in degrees from the Sun (SS 9.6–9.9)
 */
const COMBUSTION_LIMITS_DEG = Object.freeze({
  moon: 12,
  mars: 17,
  mercury: 14,
  jupiter: 11,
  venus: 10,
  saturn: 15,
});

/**
 * Computes the raw true geocentric longitude in arcminutes [0, 21600)
 * without computing higher-order kinematic derivatives.
 */
function computeRawSpashtaLongitude(grahaKey, aharganaQ, options = {}) {
  const q = Rational.from(aharganaQ), nb = options.numbers;
  const meanSun = meanLongitudeArcmin('sun', q, nb);

  if (grahaKey === 'sun') {
    const apogee = meanLongitudeArcmin('sun_apogee', q, nb);
    const manda = mandaphalaArcmin('sun', meanSun, apogee, nb);
    let truePos = meanSun.add(manda.appliedArcmin).mod(21600n);
    if (truePos.lt(0n)) truePos = truePos.add(21600n);
    return truePos;
  }

  if (grahaKey === 'moon') {
    const meanMoon = meanLongitudeArcmin('moon', q, nb);
    const apogee = meanLongitudeArcmin('moon_apogee', q, nb);
    const manda = mandaphalaArcmin('moon', meanMoon, apogee, nb);
    let truePos = meanMoon.add(manda.appliedArcmin).mod(21600n);
    if (truePos.lt(0n)) truePos = truePos.add(21600n);
    return truePos;
  }

  if (grahaKey === 'moon_node' || grahaKey === 'rahu') {
    return meanLongitudeArcmin('moon_node', q, nb);
  }

  if (grahaKey === 'ketu') {
    const meanRahu = meanLongitudeArcmin('moon_node', q, nb);
    let ketu = meanRahu.add(10800n).mod(21600n);
    if (ketu.lt(0n)) ketu = ketu.add(21600n);
    return ketu;
  }

  const mandocca = meanLongitudeArcmin(`${grahaKey}_apogee`, q, nb);   // SS 1.41–1.42: the mandocca moves (Kali-start values are CANONICAL_MANDOCCAS_ARCMIN)

  let meanGraha, sighrocca;
  if (grahaKey === 'mercury') {
    meanGraha = meanSun;
    sighrocca = meanLongitudeArcmin('mercury_sighra', q, nb);
  } else if (grahaKey === 'venus') {
    meanGraha = meanSun;
    sighrocca = meanLongitudeArcmin('venus_sighra', q, nb);
  } else {
    meanGraha = meanLongitudeArcmin(grahaKey, q, nb);
    sighrocca = meanSun;
  }

  // SS 2.43–2.44, the four operations (catvāri karmāṇi):
  //   1. half the śīghra equation (from the mean) on the mean planet               → p1
  //   2. half the manda equation (from p1) — on p1 itself ("tathā": likewise, on that place; the owner's formulary,
  //      2026-10-27: λ2 = λ1 ∓ ½Δλm(λ1)) → p2   [reading 'mean': on the MEAN planet, Raṅganātha; options.halfMandaOn = 'mean']
  //   3. the whole manda equation (from p2) on the mean planet (madhyagrahe)        → mandaspaṣṭa
  //   4. the whole śīghra equation (from the mandaspaṣṭa) on it                     → spaṣṭa
  // options.asakrt (the text's asakṛt, 3.20, 5.9, 11.11): steps 1–3 again and again, the first śīghra taken from the last
  // mandaspaṣṭa, until it stands — each pass's place on the lattice (whole arc-spandas), so the repetition settles exactly.
  let sf1, p1, mf1, p2, mf2, mandaspashta = meanGraha;
  for (let it = 0; it < (options.asakrt ? 40 : 1); it++) {
    sf1 = sighraphalaArcmin(grahaKey, it === 0 ? meanGraha : mandaspashta, sighrocca, nb);
    p1 = meanGraha.add(sf1.appliedArcmin.div(2n)).mod(21600n);
    mf1 = mandaphalaArcmin(grahaKey, p1, mandocca, nb);
    const halfMandaBase = (options.halfMandaOn === 'mean') ? meanGraha : p1;
    p2 = halfMandaBase.add(mf1.appliedArcmin.div(2n)).mod(21600n);
    mf2 = mandaphalaArcmin(grahaKey, p2, mandocca, nb);
    let next = meanGraha.add(mf2.appliedArcmin).mod(21600n);
    if (next.lt(0n)) next = next.add(21600n);
    if (options.asakrt) next = Q(next.mul(Q(SPANDAS_PER_ARCMIN, 1n)).round(), SPANDAS_PER_ARCMIN);
    const settled = it > 0 && next.eq(mandaspashta);
    mandaspashta = next;
    if (settled) break;
  }

  const sf2 = sighraphalaArcmin(grahaKey, mandaspashta, sighrocca, nb);
  let spashta = mandaspashta.add(sf2.appliedArcmin).mod(21600n);
  if (spashta.lt(0n)) spashta = spashta.add(21600n);

  const parts = { meanGraha, sighrocca, mandocca, p1, p2, mandaspashta, spashta, sf1, mf1, mf2, sf2 };
  if (options.returnParts) return parts;

  if (options.applyGreatInequality === true && (grahaKey === 'jupiter' || grahaKey === 'saturn')) {
    const lJMean = meanLongitudeArcmin('jupiter', q, nb).toNumber() / 60;
    const lSaMean = meanLongitudeArcmin('saturn', q, nb).toNumber() / 60;
    const gi = greatInequalityHarmonics(lJMean, lSaMean);
    const giArcsec = (grahaKey === 'jupiter') ? gi.jupiterArcsec : gi.saturnArcsec;
    const giArcminQ = Q(BigInt(Math.round(giArcsec * 1000)), 60000n);
    spashta = spashta.add(giArcminQ).mod(21600n);
    if (spashta.lt(0n)) spashta = spashta.add(21600n);
  }

  return spashta;
}

/**
 * Computes celestial latitude / Vikṣepa (विक्षेप) according to SS 2.56–58.
 */
function computeVikshepaSS(grahaKey, spashtaArcminQ, aharganaQ, options = {}) {
  const nb = options.numbers;
  const pMax = (nb && nb.latArcmin[grahaKey]) || PARAMA_VIKSHEPA_ARCMIN[grahaKey] || 0n;
  if (pMax === 0n) {
    return { vikshepaArcmin: 0, vikshepaDeg: 0 };
  }
  const q = Rational.from(aharganaQ);
  const R = Q(R_SINE, 1n);
  const isInner = (grahaKey === 'mercury' || grahaKey === 'venus');

  let nodeArcmin, body, karnaOverR;
  if (grahaKey === 'moon') {
    nodeArcmin = meanLongitudeArcmin('moon_node', q, nb);                   // SS 1.33
    body = Rational.from(spashtaArcminQ);
    karnaOverR = Q(1n, 1n);                                                  // 2.57: "trijyayā vidhoḥ" — the Moon's by R
  } else {
    // SS 2.56: the node (1.43–1.44, westward) takes the planet's final śīghra equation (Mars, Jupiter, Saturn); for Mercury
    // and Venus the third — the manda — equation, reversed (vāmam).
    const parts = computeRawSpashtaLongitude(grahaKey, q, { ...options, returnParts: true });
    const nodeCorr = isInner ? parts.mf2.appliedArcmin.mul(-1n) : parts.sf2.appliedArcmin;
    nodeArcmin = meanLongitudeArcmin(`${grahaKey}_node`, q, nb).add(nodeCorr).mod(21600n);
    if (nodeArcmin.lt(0n)) nodeArcmin = nodeArcmin.add(21600n);
    // 2.57: the argument is the planet less its node; for Mercury and Venus the śīghrocca less the node
    body = isInner ? parts.sighrocca : parts.spashta;
    karnaOverR = parts.sf2.karna.div(R);                                     // 2.57: "antya-karṇāptā" — the last (śīghra) hypotenuse
  }

  let arg = body.sub(nodeArcmin).mod(21600n);
  if (arg.lt(0n)) arg = arg.add(21600n);
  // the text's sine of the bhuja (2.30–2.33), north for the first half-circle, south for the second
  let bhuja = arg.lte(10800n) ? arg : Q(21600n, 1n).sub(arg);
  if (bhuja.gt(5400n)) bhuja = Q(10800n, 1n).sub(bhuja);
  const sinB = ssSineRational(bhuja);
  const sign = arg.lte(10800n) ? 1n : -1n;
  const vikshepaQ = sinB.mul(Rational.from(pMax)).div(R).div(karnaOverR).mul(sign);  // jyā × parama-vikṣepa ÷ R ÷ (karṇa/R)
  const vikshepaArcmin = Number(vikshepaQ.toNumber().toFixed(4));
  const vikshepaDeg = Number((vikshepaArcmin / 60).toFixed(6));

  return { vikshepaArcmin, vikshepaDeg, nodeArcmin: Number(nodeArcmin.toNumber().toFixed(3)) };
}

/**
 * Graha-yuddha (SS 7.18–7.23): the kinds of conjunction of two star-planets, from their separation (7.12) and discs (7.13–7.14)
 * among the 5 Star Planets (Mars, Mercury, Jupiter, Venus, Saturn).
 */
function detectGrahaYuddha(allSpashtaGrahas) {
  const taras = ['mars', 'mercury', 'jupiter', 'venus', 'saturn'];
  const encounters = [];

  for (let i = 0; i < taras.length; i++) {
    for (let j = i + 1; j < taras.length; j++) {
      const g1Key = taras[i];
      const g2Key = taras[j];
      const p1 = allSpashtaGrahas[g1Key];
      const p2 = allSpashtaGrahas[g2Key];
      if (!p1 || !p2) continue;

      let sepDeg = Math.abs((p1.spashtaDeg - p2.spashtaDeg) % 360);
      if (sepDeg > 180) sepDeg = 360 - sepDeg;
      const sepArcmin = sepDeg * 60;

      if (sepArcmin <= 60) {
        // SS 7.18–7.20 by the discs (7.13–7.14): overlapping — bheda; touching — ullekha; under a degree — yuddha (apasavya when
        // one is faint, 7.19 — brightness is not computed); the separation here is in longitude (7.12).
        const dA = p1.bimbaArcmin, dB = p2.bimbaArcmin;
        let warType = 'Yuddha';
        if (dA !== undefined && dB !== undefined) {
          const rSum = (dA + dB) / 2, rDiff = Math.abs(dA - dB) / 2;
          if (sepArcmin <= rDiff) warType = 'Bheda';
          else if (sepArcmin < rSum) warType = 'Ullekha';
        }

        let victor = g1Key;
        let defeated = g2Key;
        if (g1Key === 'venus') {
          victor = g1Key; defeated = g2Key;
        } else if (g2Key === 'venus') {
          victor = g2Key; defeated = g1Key;
        } else if ((p2.vikshepaArcmin || 0) > (p1.vikshepaArcmin || 0)) {
          victor = g2Key; defeated = g1Key;
        }

        encounters.push({
          graha1: g1Key,
          graha2: g2Key,
          bimbaArcmin: { [g1Key]: p1.bimbaArcmin, [g2Key]: p2.bimbaArcmin },
          separationArcmin: Number(sepArcmin.toFixed(2)),
          separationDeg: Number(sepDeg.toFixed(4)),
          warType,
          victor,
          defeated,
        });
      }
    }
  }

  return encounters;
}

// Sūrya-Siddhānta 12.80–90: Mean Planetary Orbital Circumference (कक्षा / Kakṣyā in Yojanas)
const SS_KAKSHYA_YOJANAS = Object.freeze({
  moon: 324000,
  mercury: 1043209,
  venus: 2664637,
  sun: 4331500,
  mars: 8146909,
  jupiter: 51375764,
  saturn: 127668255,
  rahu: 80572864,         // SS 12.88: Rāhu's own orbit (veda-tarka-aṣṭa-dvi-śaila-artha-kha-kuñjara)
  ketu: 80572864,
  moon_node: 80572864,
  nakshatras: 259890012,
});

const RASHI_NAMES_TABLE = Object.freeze([
  'Meṣa (मेष)', 'Vṛṣabha (वृषभ)', 'Mithuna (मिथुन)', 'Karka (कर्क)',
  'Siṃha (सिंह)', 'Kanyā (कन्या)', 'Tulā (तुला)', 'Vṛścika (वृश्चिक)',
  'Dhanu (धनु)', 'Makara (मकर)', 'Kumbha (कुम्भ)', 'Mīna (मीन)'
]);

const NAKSHATRA_NAMES_TABLE = Object.freeze([
  'Aśvinī', 'Bharaṇī', 'Kṛttikā', 'Rohiṇī', 'Mṛgaśīrṣā', 'Ārdrā', 'Punarvasu',
  'Puṣya', 'Āśleṣā', 'Maghā', 'Pūrvaphālgunī', 'Uttaraphālgunī', 'Hasta', 'Citrā',
  'Svātī', 'Viśākhā', 'Anurādhā', 'Jyeṣṭhā', 'Mūla', 'Pūrvāṣāḍhā', 'Uttarāṣāḍhā',
  'Śravaṇa', 'Dhaniṣṭhā', 'Śatabhiṣā', 'Pūrvabhādrapadā', 'Uttarabhādrapadā', 'Revatī'
]);

/**
 * Karṇa (the hypotenuse) of the body's epicycle triangle, SS 2.39–2.42, as a ratio to R = 3438.
 *   Sun, Moon : manda-karṇa  = √((R ± koṭiphala)² + bhujaphala²), the phalas from the manda epicycle (2.39).
 *   Tārāgraha : śīghra-karṇa = √((R ± koṭiphala)² + dohphala²) on the manda-corrected place (2.40–2.42).
 *   Rāhu/Ketu : no epicycle; the node sits on its own kakṣyā (SS 12.88) — ratio 1.
 * Text arithmetic only: the sine table, the epicycle circumferences, the text's root (mūla).
 */
function computeKarnaSS(grahaKey, aharganaQ, options = {}) {
  const q = Rational.from(aharganaQ), nb = options.numbers;
  const R = Q(R_SINE, 1n);
  const mandaKarnaOf = (key, mean, ucca) => {
    let kendra = mean.sub(ucca).mod(21600n);
    if (kendra.lt(0n)) kendra = kendra.add(21600n);
    const ep = (nb && nb.epicycles[key]) || EPICYCLES[key];
    let bhuja, firstOrFourth;                                   // bhuja and its quadrant (SS 2.30)
    if (kendra.lte(5400n)) { bhuja = kendra; firstOrFourth = true; }
    else if (kendra.lte(10800n)) { bhuja = Q(10800n, 1n).sub(kendra); firstOrFourth = false; }
    else if (kendra.lte(16200n)) { bhuja = kendra.sub(10800n); firstOrFourth = false; }
    else { bhuja = Q(21600n, 1n).sub(kendra); firstOrFourth = true; }
    const sinB = ssSineRational(bhuja);
    const cosB = ssSineRational(Q(5400n, 1n).sub(bhuja));
    const paridhi = ep.mandaEven.sub(ep.mandaEven.sub(ep.mandaOdd).mul(sinB).div(R_SINE));   // SS 2.38
    const bhujaphala = sinB.mul(paridhi).div(360n);
    const kotiphala = cosB.mul(paridhi).div(360n);
    const sphutaKoti = firstOrFourth ? R.add(kotiphala) : R.sub(kotiphala);
    const sumSq = sphutaKoti.mul(sphutaKoti).add(bhujaphala.mul(bhujaphala));
    const scale = 1000000000n;
    const karna = Q(integerSqrt((sumSq.n * scale * scale) / sumSq.d), scale);
    return { karna, karnaRatio: Number(karna.div(R).toFixed(8)), kind: 'manda-karṇa (SS 2.39)' };
  };
  const mandaKarna = (key) => mandaKarnaOf(key, meanLongitudeArcmin(key, q, nb), key === 'sun' ? meanLongitudeArcmin('sun_apogee', q, nb) : meanLongitudeArcmin('moon_apogee', q, nb));
  if (grahaKey === 'sun' || grahaKey === 'moon') return mandaKarna(grahaKey);
  if (grahaKey === 'rahu' || grahaKey === 'ketu' || grahaKey === 'moon_node') return { karna: R, karnaRatio: 1, kind: 'kakṣyā, no epicycle (SS 12.88)' };
  // tārāgraha: the śīghra-karṇa on the manda-corrected place (steps 3→4 of SS 2.43–2.45)
  const meanSun = meanLongitudeArcmin('sun', q, nb);
  const mandocca = meanLongitudeArcmin(`${grahaKey}_apogee`, q, nb);   // SS 1.41–1.42: the mandocca moves (Kali-start values are CANONICAL_MANDOCCAS_ARCMIN)
  let meanGraha, sighrocca;
  if (grahaKey === 'mercury') { meanGraha = meanSun; sighrocca = meanLongitudeArcmin('mercury_sighra', q, nb); }
  else if (grahaKey === 'venus') { meanGraha = meanSun; sighrocca = meanLongitudeArcmin('venus_sighra', q, nb); }
  else { meanGraha = meanLongitudeArcmin(grahaKey, q, nb); sighrocca = meanSun; }
  const mf = mandaphalaArcmin(grahaKey, meanGraha, mandocca, nb);
  let mandaspashta = meanGraha.add(mf.appliedArcmin).mod(21600n);
  if (mandaspashta.lt(0n)) mandaspashta = mandaspashta.add(21600n);
  const sf = sighraphalaArcmin(grahaKey, mandaspashta, sighrocca, nb);
  // SS 7.13–7.14: the disc on the Moon's orbit — viṣkambha × 2R ÷ (manda-karṇa + śīghra-karṇa), ÷ 15 yojana per minute (12.83)
  const VISKAMBHA = { mars: 30, mercury: 45, jupiter: 52.5, venus: 60, saturn: 37.5 };   // 7.13 "thirty increased by half of half"
  const mk = mandaKarnaOf(grahaKey, meanGraha, mandocca);
  const K3 = mk.karna.toNumber(), K4 = sf.karna.toNumber();
  const bimbaYojana = VISKAMBHA[grahaKey] * 2 * Number(R_SINE) / (K3 + K4);
  return { karna: sf.karna, karnaRatio: Number(sf.karna.div(R).toFixed(8)), kind: 'śīghra-karṇa (SS 2.40–2.42)',
    mandaKarnaRatio: Number(mk.karna.div(R).toFixed(8)), bimbaYojana: Number(bimbaYojana.toFixed(3)), bimbaArcmin: Number((bimbaYojana / 15).toFixed(4)) };
}

/**
 * Computes the true geocentric position (Spaṣṭa Graha) of any graha according to
 * the full Sūrya-Siddhānta 4-step correction (चतुर्वार संस्कार / Catvāraḥ Saṃskārāḥ, SS 2.43–45):
 *
 * For Sun & Moon: Mandaphala (Equation of Centre).
 * For Rāhu & Ketu: Westward nodal regression.
 * For Mars, Mercury, Jupiter, Venus, Saturn (Tārāgrahas):
 *   Step 1: 1/2 Śīghraphala applied to Mean Graha
 *   Step 2: 1/2 Mandaphala (from step 1) applied to the step-1 place — 2.44 "tathā", the owner's formulary (2026-10-27)
 *           (options.halfMandaOn = 'mean' applies it to the Mean Graha instead: Raṅganātha's reading)
 *   Step 3: Full Mandaphala applied to Mean Graha -> Mandaspaṣṭa
 *   Step 4: Full Śīghraphala applied to Mandaspaṣṭa -> Spaṣṭa Graha
 *
 * Included Kinematic Properties:
 * - Daily Velocity (Gati in °/day and '/day) via symmetric difference
 * - Second Derivative Acceleration (त्वरण in °/day² and '/day² & Vardhamāna/Hrāsamāna)
 * - Geocentric Distance by the text: karṇa ÷ R (SS 2.39–2.42) × kakṣyā in yojanas (SS 12.85–12.90)
 * - Zodiac Placement: Rāśi, Degree in Rāśi, Nakṣatra, Pāda
 * - Retrograde status (isRetrograde & motionType: Mārgī / Vakrī / Stambhana)
 * - Celestial Latitude / Vikṣepa (SS 2.56–58)
 * - Solar Combustion / Asta (SS 9.6–9.9)
 */
function computeSpashtaGrahaSS(grahaKey, aharganaQ, options = {}) {
  const q = Rational.from(aharganaQ), nb = options.numbers;
  const meanSun = meanLongitudeArcmin('sun', q, nb);

  // 1. Symmetric Finite Difference for Daily Motion (+/- 0.5 day)
  const qM05 = q.sub(Q(1n, 2n));
  const qP05 = q.add(Q(1n, 2n));
  const posM05 = computeRawSpashtaLongitude(grahaKey, qM05, options);
  const posP05 = computeRawSpashtaLongitude(grahaKey, qP05, options);
  let dArcmin = posP05.sub(posM05).toNumber();
  while (dArcmin > 10800) dArcmin -= 21600;
  while (dArcmin < -10800) dArcmin += 21600;
  const dailyMotionArcmin = Number(dArcmin.toFixed(4));
  const dailyMotionDeg = Number((dArcmin / 60).toFixed(6));

  // 1b. Second Derivative Finite Difference for Acceleration (+/- 1.0 day)
  const qM1 = q.sub(Q(1n, 1n));
  const qP1 = q.add(Q(1n, 1n));
  const posM1 = computeRawSpashtaLongitude(grahaKey, qM1, options);
  const pos0 = computeRawSpashtaLongitude(grahaKey, q, options);
  const posP1 = computeRawSpashtaLongitude(grahaKey, qP1, options);
  let v1 = posP1.sub(pos0).toNumber();
  while (v1 > 10800) v1 -= 21600;
  while (v1 < -10800) v1 += 21600;
  let v0 = pos0.sub(posM1).toNumber();
  while (v0 > 10800) v0 -= 21600;
  while (v0 < -10800) v0 += 21600;
  const accelerationArcmin = Number((v1 - v0).toFixed(4));
  const accelerationDeg = Number((accelerationArcmin / 60).toFixed(6));
  let accelerationType = 'Samagati (समगति / Uniform)';
  if (accelerationArcmin > 0.05) accelerationType = 'Vardhamāna (गति-वर्धन / Accelerating)';
  else if (accelerationArcmin < -0.05) accelerationType = 'Hrāsamāna (गति-ह्रास / Decelerating)';

  // 1c. Distance by the text: the karṇa (hypotenuse) of the manda / śīghra triangle on R = 3438 (SS 2.39–2.42), as a
  //     ratio to R, times the body's kakṣyā in yojanas (SS 12.85–12.90). No orbital eccentricity, no modern semi-axis:
  //     the Sūrya-Siddhānta has neither — its distance is the karṇa.
  const kakshaYojanas = SS_KAKSHYA_YOJANAS[grahaKey];
  if (kakshaYojanas === undefined) throw new RangeError(`Unknown graha for kakṣyā: ${grahaKey}`);
  const karnaInfo = computeKarnaSS(grahaKey, q, options);
  const karnaRatio = karnaInfo.karnaRatio;                       // karṇa ÷ R (1 at mean distance)
  const distanceYojanas = Number((kakshaYojanas * karnaRatio).toFixed(1));

  function attachKinematicsAndPlacement(res, deg) {
    let d = deg % 360;
    if (d < 0) d += 360;
    const rashiIdx = Math.floor(d / 30);
    const degInRashi = Number((d % 30).toFixed(4));
    const totalArcmin = d * 60;
    const nakshatraIdx = Math.floor(totalArcmin / 800) + 1;
    const pada = Math.floor((totalArcmin % 800) / 200) + 1;
    res.rashiIndex = rashiIdx;
    res.rashiName = RASHI_NAMES_TABLE[rashiIdx];
    res.degInRashi = degInRashi;
    res.nakshatraIndex = nakshatraIdx;
    res.nakshatraName = NAKSHATRA_NAMES_TABLE[nakshatraIdx - 1] || NAKSHATRA_NAMES_TABLE[0];
    res.pada = pada;
    res.accelerationArcmin = accelerationArcmin;
    res.accelerationDeg = accelerationDeg;
    res.accelerationType = accelerationType;
    res.karnaRatio = karnaRatio;                 // karṇa ÷ R, SS 2.39–2.42
    res.karnaKind = karnaInfo.kind;
    if (karnaInfo.bimbaArcmin !== undefined) { res.bimbaArcmin = karnaInfo.bimbaArcmin; res.bimbaYojana = karnaInfo.bimbaYojana; }   // SS 7.13–7.14
    res.distanceYojanas = distanceYojanas;       // kakṣyā × karṇa ÷ R, SS 12.85–12.90
    res.kakshaYojanas = kakshaYojanas;
    return res;
  }

  // 2. Retrograde and Motion Type
  let isRetrograde = false;
  let motionType = 'Mārgī';
  if (grahaKey === 'moon_node' || grahaKey === 'rahu' || grahaKey === 'ketu') {
    isRetrograde = true;
    motionType = 'Vakrī';
  } else if (grahaKey === 'sun' || grahaKey === 'moon') {
    isRetrograde = false;
    motionType = 'Mārgī';
  } else {
    if (dailyMotionDeg < 0) {                    // SS 2.51: negative motion is vakra
      isRetrograde = true;
      motionType = 'Vakrī';
    } else if (Math.abs(dailyMotionDeg) <= 0.03) {   // engine label for the station neighbourhood (SS 2.53–2.55 give the station kendras)
      isRetrograde = false;
      motionType = 'Stambhana';
    } else {
      isRetrograde = false;
      motionType = 'Mārgī';
    }
  }

  // 3. True Coordinate Computation
  if (grahaKey === 'sun') {
    const apogee = meanLongitudeArcmin('sun_apogee', q, nb);
    const manda = mandaphalaArcmin('sun', meanSun, apogee, nb);
    let truePos = meanSun.add(manda.appliedArcmin).mod(21600n);
    if (truePos.lt(0n)) truePos = truePos.add(21600n);
    return attachKinematicsAndPlacement({
      grahaKey: 'sun',
      mean: meanSun,
      sighrocca: meanSun,
      mandocca: apogee,
      mandaspashta: truePos,
      spashta: truePos,
      spashtaDeg: truePos.toNumber() / 60,
      mandaphala: manda.appliedArcmin,
      sighraphala: Q(0n, 1n),
      dailyMotionArcmin,
      dailyMotionDeg,
      isRetrograde: false,
      motionType: 'Mārgī',
      vikshepaArcmin: 0,
      vikshepaDeg: 0,
      isCombust: false,
      combustionLimitDeg: 0,
      elongationFromSunDeg: 0,
    }, truePos.toNumber() / 60);
  }

  if (grahaKey === 'moon') {
    const meanMoon = meanLongitudeArcmin('moon', q, nb);
    const apogee = meanLongitudeArcmin('moon_apogee', q, nb);
    const manda = mandaphalaArcmin('moon', meanMoon, apogee, nb);
    let truePos = meanMoon.add(manda.appliedArcmin).mod(21600n);
    if (truePos.lt(0n)) truePos = truePos.add(21600n);
    const { vikshepaArcmin, vikshepaDeg } = computeVikshepaSS('moon', truePos, q, options);

    const spashtaDeg = truePos.toNumber() / 60;
    const sunDeg = options.sunSpashtaDeg !== undefined
      ? options.sunSpashtaDeg
      : computeRawSpashtaLongitude('sun', q, options).toNumber() / 60;
    let elong = Math.abs((spashtaDeg - sunDeg) % 360);
    if (elong > 180) elong = 360 - elong;
    const elongationFromSunDeg = Number(elong.toFixed(4));
    const isCombust = elongationFromSunDeg <= COMBUSTION_LIMITS_DEG.moon;

    return attachKinematicsAndPlacement({
      grahaKey: 'moon',
      mean: meanMoon,
      sighrocca: meanMoon,
      mandocca: apogee,
      mandaspashta: truePos,
      spashta: truePos,
      spashtaDeg,
      mandaphala: manda.appliedArcmin,
      sighraphala: Q(0n, 1n),
      dailyMotionArcmin,
      dailyMotionDeg,
      isRetrograde: false,
      motionType: 'Mārgī',
      vikshepaArcmin,
      vikshepaDeg,
      isCombust,
      combustionLimitDeg: COMBUSTION_LIMITS_DEG.moon,
      elongationFromSunDeg,
    }, spashtaDeg);
  }

  if (grahaKey === 'moon_node' || grahaKey === 'rahu') {
    const meanRahu = meanLongitudeArcmin('moon_node', q, nb);
    const spashtaDeg = meanRahu.toNumber() / 60;
    const sunDeg = options.sunSpashtaDeg !== undefined
      ? options.sunSpashtaDeg
      : computeRawSpashtaLongitude('sun', q, options).toNumber() / 60;
    let elong = Math.abs((spashtaDeg - sunDeg) % 360);
    if (elong > 180) elong = 360 - elong;

    return attachKinematicsAndPlacement({
      grahaKey: 'rahu',
      mean: meanRahu,
      sighrocca: meanRahu,
      mandocca: meanRahu,
      mandaspashta: meanRahu,
      spashta: meanRahu,
      spashtaDeg,
      mandaphala: Q(0n, 1n),
      sighraphala: Q(0n, 1n),
      dailyMotionArcmin,
      dailyMotionDeg,
      isRetrograde: true,
      motionType: 'Vakrī',
      vikshepaArcmin: 0,
      vikshepaDeg: 0,
      isCombust: false,
      combustionLimitDeg: 0,
      elongationFromSunDeg: Number(elong.toFixed(4)),
    }, spashtaDeg);
  }

  if (grahaKey === 'ketu') {
    const meanRahu = meanLongitudeArcmin('moon_node', q, nb);
    let ketu = meanRahu.add(10800n).mod(21600n);
    if (ketu.lt(0n)) ketu = ketu.add(21600n);
    const spashtaDeg = ketu.toNumber() / 60;
    const sunDeg = options.sunSpashtaDeg !== undefined
      ? options.sunSpashtaDeg
      : computeRawSpashtaLongitude('sun', q, options).toNumber() / 60;
    let elong = Math.abs((spashtaDeg - sunDeg) % 360);
    if (elong > 180) elong = 360 - elong;

    return attachKinematicsAndPlacement({
      grahaKey: 'ketu',
      mean: ketu,
      sighrocca: ketu,
      mandocca: ketu,
      mandaspashta: ketu,
      spashta: ketu,
      spashtaDeg,
      mandaphala: Q(0n, 1n),
      sighraphala: Q(0n, 1n),
      dailyMotionArcmin,
      dailyMotionDeg,
      isRetrograde: true,
      motionType: 'Vakrī',
      vikshepaArcmin: 0,
      vikshepaDeg: 0,
      isCombust: false,
      combustionLimitDeg: 0,
      elongationFromSunDeg: Number(elong.toFixed(4)),
    }, spashtaDeg);
  }

  // ── Sūrya-Siddhānta 2.43–2.45 Catvāraḥ Saṃskārāḥ — one implementation (computeRawSpashtaLongitude) ──
  const { meanGraha, sighrocca, mandocca, mandaspashta, sf1, mf1, mf2, sf2 } = computeRawSpashtaLongitude(grahaKey, q, { ...options, returnParts: true });
  let spashta = Rational.from(computeRawSpashtaLongitude(grahaKey, q, { ...options, returnParts: true }).spashta);

  // Research harmonic (2L_J − 5L_Sa) for Jupiter/Saturn — NOT in the Sūrya-Siddhānta, amplitudes not verse-sourced.
  // Off by default (śuddha-pāṭha); opt in with { applyGreatInequality: true }.
  let giArcsec = 0;
  if (options.applyGreatInequality === true && (grahaKey === 'jupiter' || grahaKey === 'saturn')) {
    const lJMean = meanLongitudeArcmin('jupiter', q, nb).toNumber() / 60;
    const lSaMean = meanLongitudeArcmin('saturn', q, nb).toNumber() / 60;
    const gi = greatInequalityHarmonics(lJMean, lSaMean);
    giArcsec = (grahaKey === 'jupiter') ? gi.jupiterArcsec : gi.saturnArcsec;
    const giArcminQ = Q(BigInt(Math.round(giArcsec * 1000)), 60000n);
    spashta = spashta.add(giArcminQ).mod(21600n);
    if (spashta.lt(0n)) spashta = spashta.add(21600n);
  }

  // Vikṣepa (Latitude)
  const { vikshepaArcmin, vikshepaDeg } = computeVikshepaSS(grahaKey, spashta, q, options);

  // Combustion (Asta)
  const spashtaDeg = spashta.toNumber() / 60;
  const sunDeg = options.sunSpashtaDeg !== undefined
    ? options.sunSpashtaDeg
    : computeRawSpashtaLongitude('sun', q, options).toNumber() / 60;
  let elong = Math.abs((spashtaDeg - sunDeg) % 360);
  if (elong > 180) elong = 360 - elong;
  const elongationFromSunDeg = Number(elong.toFixed(4));

  let combustionLimit = COMBUSTION_LIMITS_DEG[grahaKey] || 0;
  if (isRetrograde) {
    if (grahaKey === 'mercury') combustionLimit = 12;
    if (grahaKey === 'venus') combustionLimit = 8;
  }
  const isCombust = elongationFromSunDeg <= combustionLimit;

  return attachKinematicsAndPlacement({
    grahaKey,
    mean: meanGraha,
    sighrocca,
    mandocca,
    mandaspashta,
    spashta,
    spashtaDeg,
    sighraphala1: sf1.appliedArcmin,
    mandaphala1: mf1.appliedArcmin,
    mandaphala2: mf2.appliedArcmin,
    sighraphala2: sf2.appliedArcmin,
    giHarmonicArcsec: giArcsec,
    dailyMotionArcmin,
    dailyMotionDeg,
    isRetrograde,
    motionType,
    vikshepaArcmin,
    vikshepaDeg,
    isCombust,
    combustionLimitDeg: combustionLimit,
    elongationFromSunDeg,
  }, spashtaDeg);
}

/**
 * Computes all 9 true planets for an Ahargaṇa, along with Graha Yuddha analysis.
 */
function computeAllSpashtaGrahasSS(aharganaQ, options = {}) {
  const grahas = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu'];
  const results = {};

  // First compute Sun so its true longitude is available for combustion calculations
  const sunResult = computeSpashtaGrahaSS('sun', aharganaQ, options);
  results.sun = sunResult;
  const sunSpashtaDeg = sunResult.spashtaDeg;

  const planetOptions = { ...options, sunSpashtaDeg };
  for (const g of grahas) {
    if (g === 'sun') continue;
    results[g] = computeSpashtaGrahaSS(g, aharganaQ, planetOptions);
  }

  // Detect Graha Yuddha (Planetary Wars) among the 5 Star Planets
  results.grahaYuddha = detectGrahaYuddha(results);

  return results;
}

// ── पाठ-बन्ध: the text tier's numbers, re-measured and bound (patha-bandha.json) ──────────────────────────────────────
// The text's formulas are kept whole (1.53, 2.38, 2.39, 2.43–2.45 done asakṛt, 2.56–2.57, the 24-jyā table); its numbers — every
// mean, ucca and pāta (place at the epoch and whole revolutions in a para on the text's civil days), both ends of every epicycle,
// the greatest latitudes — are re-measured against the owner's sky (dṛk-siddhi, as Parameśvara did; scripts/bandha/
// build-patha-bandha.js). The text tier serves them by default; options.patha === 'shuddha' gives the text's own numbers.
let PATHA_BANDHA = null;
const decimalQ = (s) => { const [i, f = ''] = String(s).split('.'); const neg = i.startsWith('-'); const n = BigInt((neg ? i.slice(1) : i) + f) * (neg ? -1n : 1n); return Q(n, 10n ** BigInt(f.length)); };
function pathaBandha() {
  if (PATHA_BANDHA) return PATHA_BANDHA;
  const b = require('./_records.js').load('patha-bandha.json'), g = b.grahas;
  const line = (l) => ({ count: BigInt(l.count), dhruva: BigInt(l.dhruva) });
  const nb = { epoch: BigInt(b.epoch.civilAhargana), N: BigInt(b.N), days: BigInt(b.days), mean: {}, epicycles: {}, latArcmin: {}, record: b };
  nb.mean.sun = line(g.surya.mean); nb.mean.sun_apogee = line(g.surya.ucca);
  nb.mean.moon = line(g.candra.mean); nb.mean.moon_apogee = line(g.candra.ucca); nb.mean.moon_node = line(g.candra.node);
  nb.epicycles.sun = { mandaEven: decimalQ(g.surya.manda[0]), mandaOdd: decimalQ(g.surya.manda[1]), sighraEven: Q(0n, 1n), sighraOdd: Q(0n, 1n) };
  nb.epicycles.moon = { mandaEven: decimalQ(g.candra.manda[0]), mandaOdd: decimalQ(g.candra.manda[1]), sighraEven: Q(0n, 1n), sighraOdd: Q(0n, 1n) };
  nb.latArcmin.moon = decimalQ(g.candra.latArcmin);
  for (const [k, p] of [['mangala', 'mars'], ['budha', 'mercury'], ['guru', 'jupiter'], ['shukra', 'venus'], ['shani', 'saturn']]) {
    const own = (p === 'mercury' || p === 'venus') ? `${p}_sighra` : p;                 // 1.29: the inner planets' own count is their śīghra
    nb.mean[own] = line(g[k].mean); nb.mean[`${p}_apogee`] = line(g[k].ucca); nb.mean[`${p}_node`] = line(g[k].node);
    nb.epicycles[p] = { mandaEven: decimalQ(g[k].manda[0]), mandaOdd: decimalQ(g[k].manda[1]), sighraEven: decimalQ(g[k].sighra[0]), sighraOdd: decimalQ(g[k].sighra[1]) };
    nb.latArcmin[p] = decimalQ(g[k].latArcmin);
  }
  return (PATHA_BANDHA = nb);
}
/** The text tier's options: the bound numbers and the asakṛt steps, unless options.patha === 'shuddha' (the text's own numbers). */
function pathaOptions(options = {}) {
  if (options.patha === 'shuddha') return { ...options, numbers: undefined, asakrt: false };
  return { ...options, numbers: pathaBandha(), asakrt: true };
}
/** The nine grahas on the text tier: the text's formulas; by default on its re-measured, bound numbers (patha-bandha.json). */
function computeAllSpashtaGrahasPatha(aharganaQ, options = {}) {
  const o = pathaOptions(options), out = computeAllSpashtaGrahasSS(aharganaQ, o);
  out.tier = 'patha'; out.patha = o.numbers ? 'bandha' : 'shuddha';
  return out;
}

/**
 * The nine grahas on the bīja-saṃskāra tier (bija-samskara.js + bija-patra.json): the text's own computation is kept whole —
 * mean, mandocca, śīghrocca, the karṇa and the yojana distance stay the text's — and the observed place is carried to the sky by
 * the measured bīja: spashta (longitude), vikṣepa, daily motion and its change, vakra, rāśi/nakṣatra/pāda, asta. Each graha
 * also carries `pathaSpashtaDeg`, the text tier's place (its formulas on its re-measured, bound numbers; options.patha 'shuddha':
 * its own numbers), so the two are always seen side by side. options.tier === 'patha' → the text tier alone; options.tier === 'bandha' → the closed system (purnanka-bandha-tantra.js).
 */
let BIJA = null;
function computeAllSpashtaGrahasBija(aharganaQ, options = {}) {
  if (options.tier === 'patha') return computeAllSpashtaGrahasPatha(aharganaQ, options);
  if (options.tier === 'bandha' || options.tier === 'loka') {   // the exact lattice tiers are measured in the IAE-zero frame; served in the SS 8 zero (D21) by a rotation at this boundary
    const BT = require('./purnanka-bandha-tantra'), out = options.tier === 'bandha' ? BT.bandhaGrahas(aharganaQ) : BT.lokaGrahas(aharganaQ), dh = require('./ss8-dhruva.js').dhruvaDeg(Rational.from(aharganaQ).toNumber());
    for (const k of Object.keys(out)) if (out[k] && typeof out[k].deg === 'number') { out[k].deg = ((out[k].deg + dh) % 360 + 360) % 360; out[k].servedZero = 'SS 8 Citrā (D21)'; }
    return out;
  }
  if (!BIJA) BIJA = require('./bija-samskara');
  const text = computeAllSpashtaGrahasPatha(aharganaQ, options);
  const t = Rational.from(aharganaQ).toNumber();
  // Rāhu and Ketu served as the Moon's real crossings make them (rahu-ketu-sandhi.js): each the line through its own last and next
  // crossing of the Sun's path — not forced 180° apart; the mean pāta stays beside them (meanPataDeg)
  const RKS = require('./rahu-ketu-sandhi');
  const at = (dt) => { const g = BIJA.bijaGrahas(t + dt).grahas, s = RKS.sandhi(t + dt);
    return { ...g, meanRahu: g.rahu, meanKetu: g.ketu, sandhi: s, rahu: { lam: s.rahu.lon, beta: 0 }, ketu: { lam: s.ketu.lon, beta: 0 } }; };
  const g0 = at(0), gm = at(-0.5), gp = at(0.5), gm1 = at(-1), gp1 = at(1);
  const wrap = (x) => { let d = x % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };
  const key = { sun: 'sun', moon: 'moon', mars: 'mars', mercury: 'mercury', jupiter: 'jupiter', venus: 'venus', saturn: 'saturn', rahu: 'rahu', ketu: 'ketu' };
  const sunDeg = g0.sun.lam;
  const out = {};
  for (const [name, res] of Object.entries(text)) {
    if (!key[name]) { out[name] = res; continue; }
    const k = key[name], lam = g0[k].lam, beta = g0[k].beta || 0;
    const daily = wrap(gp[k].lam - gm[k].lam), acc = wrap(gp1[k].lam - g0[k].lam) - wrap(g0[k].lam - gm1[k].lam);
    const arcmin = lam * 60, spashta = Q(BigInt(Math.round(arcmin * 1e9)), 1000000000n);
    const d = ((lam % 360) + 360) % 360, totalArcmin = d * 60;
    const r = { ...res, tier: 'bija', pathaSpashtaDeg: res.spashtaDeg, spashta, spashtaDeg: lam,
      vikshepaDeg: Number(beta.toFixed(6)), vikshepaArcmin: Number((beta * 60).toFixed(4)),
      dailyMotionDeg: Number(daily.toFixed(6)), dailyMotionArcmin: Number((daily * 60).toFixed(4)),
      accelerationDeg: Number(acc.toFixed(6)), accelerationArcmin: Number((acc * 60).toFixed(4)),
      rashiIndex: Math.floor(d / 30), degInRashi: Number((d % 30).toFixed(4)),
      nakshatraIndex: Math.floor(totalArcmin / 800) + 1, pada: Math.floor((totalArcmin % 800) / 200) + 1 };
    r.rashiName = RASHI_NAMES_TABLE[r.rashiIndex]; r.nakshatraName = NAKSHATRA_NAMES_TABLE[r.nakshatraIndex - 1] || NAKSHATRA_NAMES_TABLE[0];
    r.accelerationType = acc * 60 > 0.05 ? 'Vardhamāna (गति-वर्धन / Accelerating)' : acc * 60 < -0.05 ? 'Hrāsamāna (गति-ह्रास / Decelerating)' : 'Samagati (समगति / Uniform)';
    if (['mars', 'mercury', 'jupiter', 'venus', 'saturn'].includes(name)) {
      r.isRetrograde = daily < 0; r.motionType = daily < 0 ? 'Vakrī' : Math.abs(daily) <= 0.03 ? 'Stambhana' : 'Mārgī';
      r.bijaKarnaAU = g0[k].karna;                                   // the construction's own distance (Earth–Sun = 1)
    }
    if (name === 'rahu' || name === 'ketu') {                       // the crossing track's own motion: vakrī as a rule, mārgī for a while near the eclipse seasons
      r.isRetrograde = daily < 0; r.motionType = daily < 0 ? 'Vakrī' : 'Mārgī';
      const m = name === 'rahu' ? g0.meanRahu.lam : g0.meanKetu.lam, tr = g0.sandhi[name];
      r.meanPataDeg = m; r.fromMeanPataDeg = Number(wrap(lam - m).toFixed(6));
      r.sandhi = { last: { ahargana: tr.last.t, lonDeg: tr.last.lon }, next: { ahargana: tr.next.t, lonDeg: tr.next.lon } };
    }
    if (name !== 'sun') {
      let el = Math.abs(wrap(lam - sunDeg)); r.elongationFromSunDeg = Number(el.toFixed(4));
      let lim = COMBUSTION_LIMITS_DEG[name] || 0; if (r.isRetrograde && name === 'mercury') lim = 12; if (r.isRetrograde && name === 'venus') lim = 8;
      if (name !== 'rahu' && name !== 'ketu') { r.combustionLimitDeg = lim; r.isCombust = el <= lim; }
    }
    out[name] = r;
  }
  // Rāhu and Ketu are each their own crossing track; how far from opposite they stand at this instant
  if (out.rahu && out.ketu) out.rahuKetuSeparationMinus180Deg = Number(wrap(out.ketu.spashtaDeg - out.rahu.spashtaDeg - 180).toFixed(6));
  out.grahaYuddha = detectGrahaYuddha(out);
  out.tier = 'bija';
  return out;
}

// ── 5. Multi-Century Physical Closed-Form Harmonics ─────────────────────────
/**
 * 883-Year Great Inequality Harmonic for Jupiter and Saturn.
 * Instead of unphysical polynomial T, T^2 regressions that explode at window edges,
 * this models the 2·L_J − 5·L_Sa long-period inequality as a bounded sine wave (research harmonic; not in the text; opt-in).
 * Library sine here and in venusPentagramResonance: research diagnostics, never on the served bīja path (which is Mādhava-only).
 */
function greatInequalityHarmonics(jupiterMeanDeg, saturnMeanDeg) {
  const DEG2RAD = Math.PI / 180;
  // Resonance argument phi = 2*L_J - 5*L_Sa
  const phi = (2 * jupiterMeanDeg - 5 * saturnMeanDeg) * DEG2RAD;

  // Jupiter harmonic perturbation (amplitude ≈ 0.33° = 1190", period ≈ 883 years)
  // Saturn harmonic perturbation (amplitude ≈ 0.81° = 2900", phase opposite)
  const dLambdaJupiterArcsec = -1190 * Math.sin(phi - 0.28) + 120 * Math.sin(2 * phi);
  const dLambdaSaturnArcsec  =  2900 * Math.sin(phi - 0.28) - 280 * Math.sin(2 * phi);

  return {
    jupiterArcsec: dLambdaJupiterArcsec,
    saturnArcsec: dLambdaSaturnArcsec,
    argumentDegrees: (phi / DEG2RAD) % 360,
    periodYears: 883.0,
  };
}

/**
 * Venus 8-Year 13:8 Orbital Resonance & Pentagram Geometry.
 */
function venusPentagramResonance(dayNumber) {
  const d = Number(dayNumber);
  const earthRev = (d / 365.256363) * 2 * Math.PI;
  const venusRev = (d / 224.70069) * 2 * Math.PI;

  // Relative vector from Earth to Venus
  const rE = [Math.cos(earthRev), Math.sin(earthRev)];
  const rV = [0.723 * Math.cos(venusRev), 0.723 * Math.sin(venusRev)];
  const relVector = [rV[0] - rE[0], rV[1] - rE[1]];

  // 5 Inferior Conjunctions every 8 years (step ≈ 215.5°)
  const synodicPeriod = 583.92; // days
  const conjunctionIndex = Math.floor(d / synodicPeriod);
  const conjunctionPhaseAngle = ((conjunctionIndex * 215.5) % 360 + 360) % 360;

  return {
    relVector,
    conjunctionIndex,
    conjunctionPhaseAngle,
    rosePetals: 5,
    synodicPeriodDays: 583.92,
    resonanceRatio: '13 Śukra : 8 Earth',
  };
}

/**
 * Mercury Relativistic Perihelion Precession (Einstein 1915).
 */
function mercuryRelativisticPrecession() {
  const G = 6.6743e-11;
  const M_sun = 1.989e30;
  const c = 2.99792458e8;
  const a = 0.387098 * 1.495978707e11; // meters
  const e = 0.205630;

  // Advance per orbit in radians
  const dPhiPerOrbitRad = (6 * Math.PI * G * M_sun) / (c * c * a * (1 - e * e));
  const dPhiPerOrbitArcsec = dPhiPerOrbitRad * (180 / Math.PI) * 3600;
  const orbitsPerCentury = 415.201;
  const dPhiCenturyArcsec = dPhiPerOrbitArcsec * orbitsPerCentury; // 42.98"

  return {
    advancePerOrbitArcsec: dPhiPerOrbitArcsec,  // 0.1035"
    orbitsPerCentury,
    centuryAdvanceArcsec: dPhiCenturyArcsec,    // 42.98"
  };
}

/**
 * Saturn Sāḍe Sātī Exact Chronometric Derivation.
 */
function saturnSadeSatiMetrics() {
  const orbitalPeriodYears = 29.4571;
  const yearsPerRashi = orbitalPeriodYears / 12.0; // 2.4548 years per sign
  const sadeSatiSpanYears = yearsPerRashi * 3.0;   // 7.3643 years ≈ 7.5 years

  // Density vs Liquid Water
  const massKg = 5.6834e26;
  const meanRadiusM = 58232e3;
  const volumeM3 = (4 / 3) * Math.PI * Math.pow(meanRadiusM, 3);
  const densityKgM3 = massKg / volumeM3; // 687 kg/m^3
  const densityGcm3 = densityKgM3 / 1000; // 0.687 g/cm^3

  return {
    orbitalPeriodYears,
    yearsPerRashi: Number(yearsPerRashi.toFixed(4)),
    sadeSatiYears: Number(sadeSatiSpanYears.toFixed(3)), // 7.364 yr
    densityGcm3: Number(densityGcm3.toFixed(3)),         // 0.687 g/cm^3
    floatsOnWater: densityGcm3 < 1.0,
  };
}

/**
 * Jupiter physical dynamics (owner physics, PROVENANCE §3): oblateness and the 1:2:4 resonance of its three inner moons.
 */
function jupiterPhysicalDynamics() {
  const reqKm = 71492;
  const rpolKm = 66854;
  const oblateness = (reqKm - rpolKm) / reqKm; // 0.0649

  // Laplace 1:2:4 Resonance of Io, Europa, Ganymede
  const moons = [
    { name: 'Io', periodDays: 1.769137786, ratio: 1.0 },
    { name: 'Europa', periodDays: 3.551181041, ratio: 2.007 },
    { name: 'Ganymede', periodDays: 7.15455296, ratio: 4.044 },
  ];

  return {
    oblateness: Number(oblateness.toFixed(4)), // 0.0649
    rotationPeriodHours: '9h 56m',
    greatRedSpotLatitudeDeg: -22,
    laplaceResonance: 'n1 - 3*n2 + 2*n3 = 0',
    lapRatio: '4 : 2 : 1',
    moons,
  };
}

module.exports = {
  BHAGANAS,
  EPICYCLES,
  CANONICAL_MANDOCCAS_ARCMIN,
  KALPA_APSIS_REVS,
  KALPA_NODE_REVS,
  computeKarnaSS,
  PARAMA_VIKSHEPA_ARCMIN,
  CANONICAL_GRAHA_NODES_ARCMIN,
  COMBUSTION_LIMITS_DEG,
  SS_JYA_TABLE,
  R_SINE,
  ssSineRational,
  ssArcSineRational,
  madhavaSineRational,
  meanLongitudeArcmin,
  mandaphalaArcmin,
  sighraphalaArcmin,
  computeRawSpashtaLongitude,
  computeAllSpashtaGrahasPatha,
  pathaBandha,
  pathaOptions,
  computeVikshepaSS,
  detectGrahaYuddha,
  computeSpashtaGrahaSS,
  computeAllSpashtaGrahasBija,
  computeAllSpashtaGrahasSS,
  greatInequalityHarmonics,
  venusPentagramResonance,
  mercuryRelativisticPrecession,
  saturnSadeSatiMetrics,
  jupiterPhysicalDynamics,
};
