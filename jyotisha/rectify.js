'use strict';
/**
 * प्रमाण: पाठ (BPHS · Kalpalatā · Praśna-Tantra Rectification) · गणित (N = 30^8 Spanda Lattice)
 * rectify.js — Birth-Time Rectification, Unequal/Equal D30/D60 Cusp Sensitivity & ±120s Sweep:
 *   - Event-congruence Viṃśottarī rectifier via `yantra/web.js` + `yantra/parashara-dasha-engine.js`
 *   - Auditable Shodashavarga + Unequal Parāśarī D30 (5/5/8/7/5) cusp margin evaluator
 *   - Native D30/D60 cusp sensitivity directly on `N_SPANDAS` (`SPANDAS_PER_ARCSEC` imported
 *     from `yantra/spanda-lattice.js`, <= 30" cusp warning threshold, +/- 120s sweep)
 *   - Strictly Decision D11 sanitized event categories (zero forbidden terms)
 */

const web = require('../yantra/web');
const { daysOfJd, UJJAYINI_LAT_DEG, MERIDIAN_DEG } = require('../yantra/meridian');
const udayaBija = require('../yantra/udaya-bija');
const {
  computeDashaBalanceAtBirth,
  computeMicroDashaAtInstant,
} = require('../yantra/parashara-dasha-engine');
const {
  evaluateShodashavargas,
} = require('../yantra/parashara-hora-vargas');
const {
  N_SPANDAS,
  SPANDAS_PER_RASHI,
  SPANDAS_PER_ARCSEC,
} = require('../yantra/spanda-lattice');
const {
  PRAMANA,
  withD11,
  RASHI_NAMES,
  RASHI_LORDS,
  norm360,
  signOf,
  degInSignOf,
  degToArcminQ,
  formatDms,
} = require('./ethics');

const CUSP_WARNING_ARCSEC = 30n;
const CUSP_WARNING_SPANDAS = SPANDAS_PER_ARCSEC * CUSP_WARNING_ARCSEC;

// Odd vs Even BPHS Trimshamsha (D30) unequal spans in degrees
const UNEQUAL_D30_ODD = Object.freeze([
  { endDeg: 5, spanDeg: 5, ruler: 'Mars', signIdx: 0 },
  { endDeg: 10, spanDeg: 5, ruler: 'Saturn', signIdx: 10 },
  { endDeg: 18, spanDeg: 8, ruler: 'Jupiter', signIdx: 8 },
  { endDeg: 25, spanDeg: 7, ruler: 'Mercury', signIdx: 2 },
  { endDeg: 30, spanDeg: 5, ruler: 'Venus', signIdx: 6 },
]);

const UNEQUAL_D30_EVEN = Object.freeze([
  { endDeg: 5, spanDeg: 5, ruler: 'Venus', signIdx: 1 },
  { endDeg: 12, spanDeg: 7, ruler: 'Mercury', signIdx: 5 },
  { endDeg: 20, spanDeg: 8, ruler: 'Jupiter', signIdx: 11 },
  { endDeg: 25, spanDeg: 5, ruler: 'Saturn', signIdx: 9 },
  { endDeg: 30, spanDeg: 5, ruler: 'Mars', signIdx: 7 },
]);

// Equal-width varga divisors supported on exact N_SPANDAS lattice
const EQUAL_VARGA_DIVISORS = Object.freeze([1, 2, 3, 4, 7, 9, 10, 12, 16, 20, 24, 27, 30, 40, 45, 60]);

// Event congruence weights (strictly D11 compliant categories)
const EVENT_HOUSE_SIGNIFICATORS = Object.freeze({
  marriage: { houses: [7, 2, 11], karakas: ['Venus', 'Jupiter'] },
  'career-milestone': { houses: [10, 6, 11, 2], karakas: ['Sun', 'Saturn', 'Mercury'] },
  'academic-achievement': { houses: [4, 5, 9], karakas: ['Mercury', 'Jupiter'] },
  'property-acquisition': { houses: [4, 11], karakas: ['Mars', 'Venus'] },
  childbirth: { houses: [5, 9, 2], karakas: ['Jupiter', 'Moon'] },
  relocation: { houses: [3, 9, 12], karakas: ['Moon', 'Rahu'] },
  'parent-bereavement': { houses: [9, 4, 10, 12], karakas: ['Sun', 'Moon', 'Saturn'] },
  'spouse-bereavement': { houses: [7, 2, 8, 12], karakas: ['Venus', 'Saturn'] },
});

/**
 * Convert degree longitude [0, 360) to integer spandas on `N_SPANDAS`.
 */
function lonDegToSpandas(lonDeg) {
  const l = norm360(lonDeg);
  const microArcsec = BigInt(Math.round(l * 3600 * 1000000));
  const raw = (microArcsec * SPANDAS_PER_ARCSEC) / 1000000n;
  return ((raw % N_SPANDAS) + N_SPANDAS) % N_SPANDAS;
}

/**
 * Evaluate exact cusp sensitivity in Spandas for Equal D30, Unequal D30 (5/5/8/7/5), and D60.
 * Flags `cuspWarning: true` whenever distance to nearest boundary is `<= 30"` (`CUSP_WARNING_SPANDAS`).
 */
function evaluateD30D60SpandaMargins(lonDeg) {
  const s = signOf(lonDeg);
  const totalSpandas = lonDegToSpandas(lonDeg);
  const spandasInSign = totalSpandas % SPANDAS_PER_RASHI;

  // 1. Equal D60 (each part = SPANDAS_PER_RASHI / 60n = 30' = 1800")
  const d60Step = SPANDAS_PER_RASHI / 60n;
  const d60Part = Number(spandasInSign / d60Step);
  const d60Offset = spandasInSign % d60Step;
  const d60Margin = d60Offset < d60Step - d60Offset ? d60Offset : d60Step - d60Offset;
  const d60MarginArcsec = Number(d60Margin) / Number(SPANDAS_PER_ARCSEC);

  // 2. Equal D30 (each part = SPANDAS_PER_RASHI / 30n = 1° = 3600")
  const d30EqStep = SPANDAS_PER_RASHI / 30n;
  const d30EqPart = Number(spandasInSign / d30EqStep);
  const d30EqOffset = spandasInSign % d30EqStep;
  const d30EqMargin = d30EqOffset < d30EqStep - d30EqOffset ? d30EqOffset : d30EqStep - d30EqOffset;
  const d30EqMarginArcsec = Number(d30EqMargin) / Number(SPANDAS_PER_ARCSEC);

  // 3. Unequal Parāśarī D30 (odd 5/5/8/7/5 vs even 5/7/8/5/5)
  const isOddSign = s % 2 === 0;
  const segs = isOddSign ? UNEQUAL_D30_ODD : UNEQUAL_D30_EVEN;
  const spandasPerDeg = SPANDAS_PER_ARCSEC * 3600n;
  let activeSeg = segs[segs.length - 1];
  let prevBoundarySp = 0n;
  let nextBoundarySp = SPANDAS_PER_RASHI;
  for (let i = 0; i < segs.length; i++) {
    const endSp = BigInt(segs[i].endDeg) * spandasPerDeg;
    if (spandasInSign < endSp || i === segs.length - 1) {
      activeSeg = segs[i];
      prevBoundarySp = i === 0 ? 0n : BigInt(segs[i - 1].endDeg) * spandasPerDeg;
      nextBoundarySp = endSp;
      break;
    }
  }
  const distLo = spandasInSign - prevBoundarySp;
  const distHi = nextBoundarySp - spandasInSign;
  const d30UneqMargin = distLo < distHi ? distLo : distHi;
  const d30UneqMarginArcsec = Number(d30UneqMargin) / Number(SPANDAS_PER_ARCSEC);

  return withD11(
    {
      longitudeDeg: Number(norm360(lonDeg).toFixed(6)),
      rashiName: RASHI_NAMES[s],
      spandasInSign: spandasInSign.toString(),
      thresholdArcsec: Number(CUSP_WARNING_ARCSEC),
      thresholdSpandas: CUSP_WARNING_SPANDAS.toString(),
      d30Unequal: {
        model: isOddSign ? 'odd-5-5-8-7-5' : 'even-5-7-8-5-5',
        ruler: activeSeg.ruler,
        signName: RASHI_NAMES[activeSeg.signIdx],
        marginSpandas: d30UneqMargin.toString(),
        marginArcsec: Number(d30UneqMarginArcsec.toFixed(3)),
        marginArcmin: Number((d30UneqMarginArcsec / 60).toFixed(4)),
        cuspWarning: d30UneqMargin <= CUSP_WARNING_SPANDAS,
      },
      d30Equal: {
        part1Based: Math.min(30, d30EqPart + 1),
        marginSpandas: d30EqMargin.toString(),
        marginArcsec: Number(d30EqMarginArcsec.toFixed(3)),
        cuspWarning: d30EqMargin <= CUSP_WARNING_SPANDAS,
      },
      d60: {
        part1Based: Math.min(60, d60Part + 1),
        marginSpandas: d60Margin.toString(),
        marginArcsec: Number(d60MarginArcsec.toFixed(3)),
        cuspWarning: d60Margin <= CUSP_WARNING_SPANDAS,
      },
      anyCuspWarning:
        d30UneqMargin <= CUSP_WARNING_SPANDAS ||
        d30EqMargin <= CUSP_WARNING_SPANDAS ||
        d60Margin <= CUSP_WARNING_SPANDAS,
    },
    PRAMANA.GANITA
  );
}

/**
 * Audit all Shodashavarga & Unequal D30 margins for a given longitude.
 */
function auditVargaCuspMargins(lonDeg) {
  const spandas = lonDegToSpandas(lonDeg);
  const spandasInSign = spandas % SPANDAS_PER_RASHI;
  const vargas = evaluateShodashavargas(degToArcminQ(lonDeg));
  const equalMargins = {};

  for (const div of EQUAL_VARGA_DIVISORS) {
    const step = Number(SPANDAS_PER_RASHI) / div;
    const rem = Number(spandasInSign) % step;
    const minMarginSp = Math.min(rem, step - rem);
    const arcsec = minMarginSp / Number(SPANDAS_PER_ARCSEC);
    equalMargins[`D${div}`] = {
      marginArcsec: Number(arcsec.toFixed(3)),
      marginArcmin: Number((arcsec / 60).toFixed(4)),
      cuspWarning: arcsec <= Number(CUSP_WARNING_ARCSEC),
    };
  }

  return withD11(
    {
      longitudeDeg: norm360(lonDeg),
      dms: formatDms(lonDeg),
      d30d60SpandaMargins: evaluateD30D60SpandaMargins(lonDeg),
      equalVargaMargins: equalMargins,
      shodashavargas: vargas,
    },
    PRAMANA.GANITA
  );
}

/**
 * ±120s time sweep around nominal birth JD tracking Lagna movement across D1, D9, D12,
 * Unequal D30, and D60 cusps on the Spanda lattice.
 */
function sweepLagnaCuspSensitivity({
  birthJd,
  latDeg = UJJAYINI_LAT_DEG,
  lonEastDeg = MERIDIAN_DEG,
  windowSec = 120,
  stepSec = 15,
}) {
  const nominalLagna = udayaBija.lagna(daysOfJd(birthJd), latDeg, lonEastDeg).lagna;
  const nomMargins = evaluateD30D60SpandaMargins(nominalLagna);
  const nomVargas = evaluateShodashavargas(degToArcminQ(nominalLagna));

  const samples = [];
  const d60Signs = new Set();
  const d30UnequalSigns = new Set();
  const d9Signs = new Set();

  for (let dt = -windowSec; dt <= windowSec; dt += stepSec) {
    const jd = birthJd + dt / 86400;
    const lag = norm360(udayaBija.lagna(daysOfJd(jd), latDeg, lonEastDeg).lagna);
    const m = evaluateD30D60SpandaMargins(lag);
    const v = evaluateShodashavargas(degToArcminQ(lag));
    d60Signs.add(v.d60.rashiIndex);
    d30UnequalSigns.add(m.d30Unequal.ruler);
    d9Signs.add(v.d9.rashiIndex);
    samples.push({
      offsetSec: dt,
      lagnaDeg: Number(lag.toFixed(5)),
      d9Sign: v.d9.rashi.name,
      d30UnequalRuler: m.d30Unequal.ruler,
      d60Part: m.d60.part1Based,
      d60MarginArcsec: m.d60.marginArcsec,
      anyCuspWarning: m.anyCuspWarning,
    });
  }

  return withD11(
    {
      birthJd,
      windowSec,
      stepSec,
      nominalLagnaDeg: Number(norm360(nominalLagna).toFixed(6)),
      nominalD9Sign: nomVargas.d9.rashi.name,
      nominalMargins: nomMargins,
      cuspCrossingsWithinWindow: {
        d9Changed: d9Signs.size > 1,
        d30UnequalChanged: d30UnequalSigns.size > 1,
        d60Changed: d60Signs.size > 1,
        d60SignCountInWindow: d60Signs.size,
      },
      samples,
    },
    PRAMANA.GANITA
  );
}

/**
 * Birth-time rectifier combining ±sweep Lagna congruence with known life-event Viṃśottarī matching.
 */
function rectifyBirthTime({
  nominalJd,
  latDeg = UJJAYINI_LAT_DEG,
  lonEastDeg = MERIDIAN_DEG,
  windowSec = 120,
  stepSec = 15,
  events = [],
}) {
  const baseSweep = sweepLagnaCuspSensitivity({
    birthJd: nominalJd,
    latDeg,
    lonEastDeg,
    windowSec,
    stepSec,
  });

  const wg = web.grahas(nominalJd);
  const moonLon = norm360(wg.moon.lon);
  const dBirth = computeDashaBalanceAtBirth(moonLon, nominalJd);

  const candidates = [];
  for (let dt = -windowSec; dt <= windowSec; dt += stepSec) {
    const candJd = nominalJd + dt / 86400;
    const candLagna = norm360(udayaBija.lagna(daysOfJd(candJd), latDeg, lonEastDeg).lagna);
    const lSign = signOf(candLagna);
    const candVargas = evaluateShodashavargas(degToArcminQ(candLagna));
    const candMargin = evaluateD30D60SpandaMargins(candLagna);

    let eventScore = 0;
    const eventMatches = [];
    for (const ev of events) {
      const spec = EVENT_HOUSE_SIGNIFICATORS[ev.category] || { houses: [1, 10], karakas: ['Jupiter'] };
      const evJd = ev.eventJd;
      const micro = evJd ? computeMicroDashaAtInstant(moonLon, candJd, evJd) : null;
      const mdLord = micro?.compositeVimshottariString?.split(' > ')?.[0] || dBirth.birthLord;
      const adLord = micro?.compositeVimshottariString?.split(' > ')?.[1] || mdLord;

      const houseLords = spec.houses.map((h) => RASHI_LORDS[(lSign + h - 1) % 12]);
      const lordMatch = houseLords.includes(mdLord) || houseLords.includes(adLord);
      const karakaMatch = spec.karakas.includes(mdLord) || spec.karakas.includes(adLord);
      const pts = (lordMatch ? 2 : 0) + (karakaMatch ? 1 : 0);
      eventScore += pts;
      eventMatches.push({
        category: ev.category,
        mahadasha: mdLord,
        antardasha: adLord,
        points: pts,
      });
    }

    // Bonus stability preference away from D60/D30 cusp knife-edges
    const stabilityBonus = candMargin.anyCuspWarning ? 0 : 0.5;
    candidates.push({
      offsetSec: dt,
      candidateJd: candJd,
      lagnaDeg: Number(candLagna.toFixed(5)),
      lagnaSign: RASHI_NAMES[lSign],
      d9Sign: candVargas.d9.rashi.name,
      eventScore,
      totalScore: Number((eventScore + stabilityBonus).toFixed(3)),
      cuspWarning: candMargin.anyCuspWarning,
      eventMatches,
    });
  }

  candidates.sort((a, b) => b.totalScore - a.totalScore || Math.abs(a.offsetSec) - Math.abs(b.offsetSec));

  return withD11(
    {
      nominalJd,
      bestCandidate: candidates[0],
      nominalSweepSummary: baseSweep.cuspCrossingsWithinWindow,
      candidates,
    },
    PRAMANA.PATHA_BPHS
  );
}

module.exports = {
  CUSP_WARNING_ARCSEC,
  CUSP_WARNING_SPANDAS,
  UNEQUAL_D30_ODD,
  UNEQUAL_D30_EVEN,
  EVENT_HOUSE_SIGNIFICATORS,
  lonDegToSpandas,
  evaluateD30D60SpandaMargins,
  auditVargaCuspMargins,
  sweepLagnaCuspSensitivity,
  rectifyBirthTime,
};
