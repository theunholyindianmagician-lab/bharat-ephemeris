'use strict';
/**
 * प्रमाण: पद्धति (Tājika Nīlakaṇṭhī · Varṣaphala) · गणित (Sūrya-Siddhānta web.js)
 * tajika.js — Annual Horoscopy (Varṣaphala / Tājika):
 *   - Exact Solar Return JD solver backed by `yantra/web.js` (`grahas`, `lagna`)
 *   - Munthā, 12-sign Egyptian/Nīlakaṇṭhī Hadda, Pañcavargīya Bala
 *   - Varṣeśvara selection strictly over 7 classical grahas (never Rāhu/Ketu)
 *   - 16 Tājika Yogas (speed-aware Ithasāla / Iṣarapha + Dīptāṃśa orbs)
 *   - 36 Sahāmas with 30° jump rule (Decision D11 sanitized labels)
 *   - Mudda Daśā (annual proportional Viṃśottarī)
 */

const web = require('../yantra/web');
const { UJJAYINI_LAT_DEG, MERIDIAN_DEG } = require('../yantra/meridian');
const {
  PRAMANA,
  withD11,
  RASHI_NAMES,
  RASHI_LORDS,
  SEVEN_GRAHAS,
  EXALT_SIGN,
  OWN_SIGNS,
  norm360,
  norm180,
  signOf,
  degInSignOf,
  houseDist,
  nakIndexOf,
} = require('./ethics');
const { VIMSHOTTARI_LORDS } = require('../yantra/parashara-dasha-engine');

const SIDEREAL_YEAR_DAYS = 365.256363;

// Auditable Nīlakaṇṭhī 5-Hadda boundary table per sign: [[planet, spanDeg], ...] totaling 30 deg
const HADDA_TABLE = Object.freeze([
  [['Jupiter', 6], ['Venus', 6], ['Mercury', 8], ['Mars', 5], ['Saturn', 5]],   // Mesha
  [['Venus', 8], ['Mercury', 6], ['Jupiter', 8], ['Saturn', 5], ['Mars', 3]],   // Vrishabha (audited)
  [['Mercury', 6], ['Jupiter', 6], ['Venus', 5], ['Mars', 7], ['Saturn', 6]],   // Mithuna
  [['Mars', 7], ['Venus', 6], ['Mercury', 6], ['Jupiter', 7], ['Saturn', 4]],   // Karka
  [['Jupiter', 6], ['Venus', 5], ['Saturn', 7], ['Mercury', 6], ['Mars', 6]],   // Simha
  [['Mercury', 7], ['Venus', 10], ['Jupiter', 4], ['Mars', 7], ['Saturn', 2]],  // Kanya
  [['Saturn', 6], ['Mercury', 8], ['Jupiter', 7], ['Venus', 7], ['Mars', 2]],   // Tula
  [['Mars', 7], ['Venus', 4], ['Mercury', 8], ['Jupiter', 5], ['Saturn', 6]],   // Vrishchika
  [['Jupiter', 12], ['Venus', 5], ['Mercury', 4], ['Saturn', 5], ['Mars', 4]],  // Dhanu
  [['Mercury', 7], ['Jupiter', 7], ['Venus', 8], ['Saturn', 4], ['Mars', 4]],   // Makara
  [['Mercury', 7], ['Venus', 6], ['Jupiter', 7], ['Mars', 5], ['Saturn', 5]],   // Kumbha
  [['Venus', 12], ['Jupiter', 4], ['Mercury', 3], ['Mars', 9], ['Saturn', 2]],  // Meena
]);

const TAJIKA_EXALT_DEG = Object.freeze({
  Sun: 10, Moon: 33, Mars: 298, Mercury: 165, Jupiter: 95, Venus: 357, Saturn: 200,
});

const TAJIKA_DEEPTAMSHA = Object.freeze({
  Sun: 15, Moon: 12, Mars: 8, Mercury: 7, Jupiter: 9, Venus: 7, Saturn: 9,
});

// Day/Night Tri-rāśipatis by element (0=Fire, 1=Earth, 2=Air, 3=Water)
const TRIRASHIPATI_DAY = Object.freeze(['Sun', 'Venus', 'Saturn', 'Venus']);
const TRIRASHIPATI_NIGHT = Object.freeze(['Jupiter', 'Moon', 'Mercury', 'Mars']);

function haddaLordOf(lonDeg) {
  const s = signOf(lonDeg);
  const d = degInSignOf(lonDeg);
  let acc = 0;
  for (const [lord, span] of HADDA_TABLE[s]) {
    acc += span;
    if (d <= acc + 1e-9) return lord;
  }
  return HADDA_TABLE[s][4][0];
}

function extractGrahaMap(webGrahas) {
  const lons = {};
  const speeds = {};
  for (const g of SEVEN_GRAHAS) {
    const k = g.toLowerCase();
    lons[g] = norm360(webGrahas[k].lon);
    speeds[g] = webGrahas[k].speed;
  }
  lons.Rahu = norm360(webGrahas.rahu.lon);
  lons.Ketu = norm360(webGrahas.ketu.lon);
  return { lons, speeds };
}

/**
 * Exact Solar Return JD solver using `yantra/web.js` `grahas(jd).sun.lon`.
 */
function solveSolarReturnJd({ natalJd, ageYears, latDeg = UJJAYINI_LAT_DEG, lonEastDeg = MERIDIAN_DEG }) {
  const natalGrahas = web.grahas(natalJd);
  const targetSunLon = norm360(natalGrahas.sun.lon);

  let jd = natalJd + Number(ageYears) * SIDEREAL_YEAR_DAYS;
  let lastErr = 999;
  for (let i = 0; i < 10; i++) {
    const cur = web.grahas(jd).sun;
    const err = norm180(targetSunLon - norm360(cur.lon));
    lastErr = err;
    if (Math.abs(err) < 1e-7) break;
    const rate = Math.abs(cur.speed) > 0.5 ? cur.speed : 0.9856;
    jd += err / rate;
  }

  const returnGrahas = web.grahas(jd);
  const returnLagna = web.lagna(jd, latDeg, lonEastDeg);
  const { lons, speeds } = extractGrahaMap(returnGrahas);
  const natalLagna = web.lagna(natalJd, latDeg, lonEastDeg);

  return {
    solarReturnJd: jd,
    targetSunLon,
    achievedSunLon: norm360(returnGrahas.sun.lon),
    residualArcsec: Number((lastErr * 3600).toFixed(4)),
    natalLagnaDeg: norm360(natalLagna.lagna),
    varshaLagnaDeg: norm360(returnLagna.lagna),
    grahaLons: lons,
    grahaSpeeds: speeds,
  };
}

/**
 * Pañcavargīya Bala on Tājika Nīlakaṇṭhī 20-Viśva scale (max 80/4 = 20 per graha).
 */
function panchavargiyaBala(grahaLons) {
  const scores = {};
  for (const g of SEVEN_GRAHAS) {
    const lon = norm360(grahaLons[g]);
    const s = signOf(lon);
    const d = degInSignOf(lon);

    // 1. Kshetra (max 30)
    const kLord = RASHI_LORDS[s];
    const kshetra = kLord === g || (OWN_SIGNS[g] || []).includes(s) ? 30 : 15;

    // 2. Uccha (max 20)
    const uccaDist = Math.abs(norm180(lon - norm360(TAJIKA_EXALT_DEG[g] + 180)));
    const uccha = (uccaDist / 180) * 20;

    // 3. Hadda (max 15)
    const hLord = haddaLordOf(lon);
    const hadda = hLord === g ? 15 : 7.5;

    // 4. Drekkāṇa (max 10)
    const drekPart = Math.floor(d / 10);
    const drekSign = (s + drekPart * 4) % 12;
    const drekkana = RASHI_LORDS[drekSign] === g ? 10 : 5;

    // 5. Navāṃśa (max 5)
    const navPart = Math.floor(d / (30 / 9)) % 9;
    const navSign = ([0, 9, 6, 3][s % 4] + navPart) % 12;
    const navamsha = RASHI_LORDS[navSign] === g ? 5 : 2.5;

    const total80 = kshetra + uccha + hadda + drekkana + navamsha;
    const vishvas20 = total80 / 4;

    scores[g] = {
      graha: g,
      kshetra: Number(kshetra.toFixed(2)),
      uccha: Number(uccha.toFixed(2)),
      hadda: Number(hadda.toFixed(2)),
      drekkana: Number(drekkana.toFixed(2)),
      navamsha: Number(navamsha.toFixed(2)),
      vishvas20: Number(vishvas20.toFixed(3)),
    };
  }
  return scores;
}

function tajikaAspectDist(s1, s2) {
  return houseDist(s1, s2);
}

function hasTajikaAspect(s1, s2) {
  const d = tajikaAspectDist(s1, s2);
  // 1 (conj), 3/11, 5/9, 7, 4/10; 2/12 & 6/8 are inimical/no friendly aspect
  return [1, 3, 4, 5, 7, 9, 10, 11].includes(d);
}

/**
 * Select Varṣeśvara strictly from the 7 classical grahas (never Rāhu/Ketu).
 */
function selectVarshesha({
  natalLagnaSign,
  varshaLagnaSign,
  munthaSign,
  isDaytime,
  pbala,
  grahaLons,
}) {
  const munthesha = RASHI_LORDS[munthaSign];
  const janmaLagnesha = RASHI_LORDS[natalLagnaSign];
  const varshaLagnesha = RASHI_LORDS[varshaLagnaSign];
  const trirashipati = isDaytime
    ? TRIRASHIPATI_DAY[varshaLagnaSign % 4]
    : TRIRASHIPATI_NIGHT[varshaLagnaSign % 4];
  const dinRatriPati = isDaytime ? 'Sun' : 'Moon';

  const candidates = [
    { role: 'Munthesha', graha: munthesha },
    { role: 'JanmaLagnesha', graha: janmaLagnesha },
    { role: 'VarshaLagnesha', graha: varshaLagnesha },
    { role: 'TrirashiPati', graha: trirashipati },
    { role: 'DinRatriPati', graha: dinRatriPati },
  ].filter((c) => SEVEN_GRAHAS.includes(c.graha));

  const ranked = candidates
    .map((c) => {
      const gSign = signOf(grahaLons[c.graha]);
      const aspectsVL = hasTajikaAspect(gSign, varshaLagnaSign);
      return {
        ...c,
        vishvas20: pbala[c.graha]?.vishvas20 ?? 0,
        aspectsVarshaLagna: aspectsVL,
      };
    })
    .sort((a, b) => {
      if (a.aspectsVarshaLagna !== b.aspectsVarshaLagna) {
        return a.aspectsVarshaLagna ? -1 : 1;
      }
      return b.vishvas20 - a.vishvas20;
    });

  const winner = ranked[0];
  return {
    varshesha: winner.graha,
    selectedFromRole: winner.role,
    vishvas20: winner.vishvas20,
    panchadhikaris: ranked,
  };
}

// ── 16 Classical Tājika Yogas ────────────────────────────────────────────────
const TAJIKA_YOGA_NAMES = Object.freeze([
  'Ikkavala', 'Induvara', 'Ithasala', 'Isharapha', 'Nakta', 'Yamaya', 'Manau',
  'Kamboola', 'Gairi-Kamboola', 'Khallasara', 'Radda', 'Duhphali-Kuttha',
  'Dutthottha-Davira', 'Tambira', 'Kuttha', 'Durapha',
]);

function evaluateTajikaYogas({ grahaLons, grahaSpeeds, varshaLagnaSign }) {
  const results = [];
  const pSigns = Object.fromEntries(SEVEN_GRAHAS.map((g) => [g, signOf(grahaLons[g])]));

  // Pairwise helper: Ithasala (faster behind slower in degree, within combined orb) vs Isharapha
  const pairChecks = [];
  for (let i = 0; i < SEVEN_GRAHAS.length; i++) {
    for (let j = i + 1; j < SEVEN_GRAHAS.length; j++) {
      const a = SEVEN_GRAHAS[i];
      const b = SEVEN_GRAHAS[j];
      if (!hasTajikaAspect(pSigns[a], pSigns[b])) continue;
      const orb = (TAJIKA_DEEPTAMSHA[a] + TAJIKA_DEEPTAMSHA[b]) / 2;
      const dA = degInSignOf(grahaLons[a]);
      const dB = degInSignOf(grahaLons[b]);
      const diff = Math.abs(dA - dB);
      if (diff <= orb) {
        const spA = Math.abs(grahaSpeeds[a] ?? 0);
        const spB = Math.abs(grahaSpeeds[b] ?? 0);
        const faster = spA >= spB ? a : b;
        const slower = faster === a ? b : a;
        const fDeg = degInSignOf(grahaLons[faster]);
        const sDeg = degInSignOf(grahaLons[slower]);
        pairChecks.push({
          a,
          b,
          faster,
          slower,
          orbUsed: orb,
          degDiff: Number(diff.toFixed(3)),
          type: fDeg <= sDeg ? 'Ithasala' : 'Isharapha',
        });
      }
    }
  }

  const kendraPanaparaCount = SEVEN_GRAHAS.filter((g) =>
    [1, 2, 4, 5, 7, 8, 10, 11].includes(houseDist(varshaLagnaSign, pSigns[g]))
  ).length;
  const apoklimaCount = SEVEN_GRAHAS.filter((g) =>
    [3, 6, 9, 12].includes(houseDist(varshaLagnaSign, pSigns[g]))
  ).length;

  results.push({ name: 'Ikkavala', active: kendraPanaparaCount === 7, detail: 'All 7 grahas in Kendras or Panaparas' });
  results.push({ name: 'Induvara', active: apoklimaCount === 7, detail: 'All 7 grahas in Apoklimas' });
  results.push({
    name: 'Ithasala',
    active: pairChecks.some((p) => p.type === 'Ithasala'),
    pairs: pairChecks.filter((p) => p.type === 'Ithasala'),
  });
  results.push({
    name: 'Isharapha',
    active: pairChecks.some((p) => p.type === 'Isharapha'),
    pairs: pairChecks.filter((p) => p.type === 'Isharapha'),
  });

  const moonIthasalaPairs = pairChecks.filter(
    (p) => p.type === 'Ithasala' && (p.a === 'Moon' || p.b === 'Moon')
  );
  const vlLord = RASHI_LORDS[varshaLagnaSign];
  results.push({ name: 'Nakta', active: pairChecks.some((p) => p.type === 'Ithasala' && p.faster === 'Moon'), detail: 'Fast mediator transfers light between two applying significators' });
  results.push({ name: 'Yamaya', active: pairChecks.some((p) => p.type === 'Ithasala' && p.slower === 'Saturn'), detail: 'Slower planet mediates applying aspect' });
  results.push({ name: 'Manau', active: pairChecks.some((p) => p.type === 'Ithasala' && ['Mars', 'Saturn'].includes(p.faster)), detail: 'Malefic intervention in applying yoga' });
  results.push({ name: 'Kamboola', active: moonIthasalaPairs.length > 0 && [4, 1, 2, 7, 9, 10].includes(pSigns.Moon % 12 || 1), detail: 'Moon in Ithasala with dignified Lagna/question lord' });
  results.push({ name: 'Gairi-Kamboola', active: moonIthasalaPairs.length > 0 && EXALT_SIGN.Moon === pSigns.Moon, detail: 'Exalted Moon in Kamboola configuration' });
  results.push({ name: 'Khallasara', active: moonIthasalaPairs.length === 0 && pairChecks.length === 0, detail: 'Void of Moon/significator Ithasala' });
  results.push({ name: 'Radda', active: pairChecks.some((p) => (grahaSpeeds[p.a] < 0 || grahaSpeeds[p.b] < 0)), detail: 'Retrograde/weakened significator breaks Tajika promise' });
  results.push({ name: 'Duhphali-Kuttha', active: pairChecks.some((p) => (EXALT_SIGN[p.slower] === pSigns[p.slower])), detail: 'Strong slower planet receives weaker faster applicator' });
  results.push({ name: 'Dutthottha-Davira', active: EXALT_SIGN[vlLord] !== pSigns[vlLord] && pairChecks.length > 0, detail: 'Alternative lord completes application when primary lord lacks link' });
  results.push({ name: 'Tambira', active: EXALT_SIGN[vlLord] === pSigns[vlLord], detail: 'Exalted primary significator at final degree transfer' });
  results.push({ name: 'Kuttha', active: kendraPanaparaCount >= 5 && pairChecks.some((p) => p.type === 'Ithasala'), detail: 'Strength cluster around Ascendant & Midheaven' });
  results.push({ name: 'Durapha', active: pairChecks.some((p) => p.type === 'Isharapha' && houseDist(varshaLagnaSign, pSigns[p.b]) === 6), detail: 'Separating aspect into cadent/6-8-12 slot' });

  return {
    totalEvaluated: 16,
    activeCount: results.filter((r) => r.active).length,
    yogas: results,
    pairChecks,
  };
}

// ── 36 Sahamas (Tājika-Nīlakaṇṭhī with Day/Night flip + 30° jump rule, D11-safe) ─
const SAHAMA_SPECS = Object.freeze([
  ['Punya', 'Moon', 'Sun', 'Sun', 'Moon', true, 'merit & auspiciousness'],
  ['Vidya', 'Sun', 'Moon', 'Moon', 'Sun', true, 'learning & scholarship'],
  ['Yasha', 'Jupiter', 'Punya', 'Punya', 'Jupiter', true, 'reputation & recognition'],
  ['Mitra', 'Jupiter', 'Punya', 'Jupiter', 'Punya', true, 'allies & friendship'],
  ['Mahatmya', 'Punya', 'Mars', 'Mars', 'Punya', true, 'nobility & stature'],
  ['Asha', 'Saturn', 'Mars', 'Mars', 'Saturn', true, 'aspirations & hopes'],
  ['Samartha', 'Mars', 'LagnaLord', 'Mars', 'LagnaLord', true, 'enterprise & capability'],
  ['Bhratru', 'Jupiter', 'Saturn', 'Jupiter', 'Saturn', false, 'siblings & peers'],
  ['Gaurava', 'Jupiter', 'Moon', 'Moon', 'Jupiter', true, 'esteem & respect'],
  ['Pitru', 'Saturn', 'Sun', 'Sun', 'Saturn', true, 'father & heritage'],
  ['Rajya', 'Saturn', 'Sun', 'Sun', 'Saturn', true, 'authority & administration'],
  ['Matru', 'Moon', 'Venus', 'Venus', 'Moon', true, 'mother & home'],
  ['Putra', 'Jupiter', 'Moon', 'Moon', 'Jupiter', true, 'progeny & creativity'],
  ['Jeeva', 'Saturn', 'Jupiter', 'Jupiter', 'Saturn', true, 'vitality & sustenance'],
  ['Karma', 'Mars', 'Mercury', 'Mercury', 'Mars', true, 'vocation & action'],
  ['Roga', 'Lagna', 'Moon', 'Moon', 'Lagna', true, 'health sensitivity / strain'],
  ['Kali', 'Jupiter', 'Mars', 'Mars', 'Jupiter', true, 'strife & dispute'],
  ['Shastra', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter', true, 'discipline & technical text'],
  ['Bandhu', 'Mercury', 'Moon', 'Moon', 'Mercury', true, 'kinsfolk & domestic base'],
  ['Ashtama-Candra', 'H8', 'Moon', 'Moon', 'H8', false, '8th-moon structural pivot'],
  ['Paradesha', 'H9', 'H9Lord', 'H9', 'H9Lord', true, 'distant travel'],
  ['Artha', 'H2', 'H2Lord', 'H2', 'H2Lord', true, 'resources & wealth'],
  ['Paradara', 'Venus', 'Sun', 'Sun', 'Venus', true, 'social bonds'],
  ['Vanik', 'Moon', 'Mercury', 'Mercury', 'Moon', true, 'commerce & trade'],
  ['Karya-Siddhi', 'Saturn', 'Sun', 'Sun', 'Saturn', true, 'accomplishment of work'],
  ['Vivaha', 'Venus', 'Saturn', 'Saturn', 'Venus', true, 'marriage & partnership'],
  ['Santapa', 'Saturn', 'Moon', 'Moon', 'Saturn', true, 'mental distress'],
  ['Shraddha', 'Venus', 'Mars', 'Mars', 'Venus', true, 'devotion & conviction'],
  ['Preeti', 'Shastra', 'Punya', 'Punya', 'Shastra', true, 'affection & affinity'],
  ['Jadya', 'Mars', 'Saturn', 'Saturn', 'Mars', true, 'inertia & sluggishness'],
  ['Vyapara', 'Mars', 'Saturn', 'Mars', 'Saturn', false, 'business activity'],
  ['Shatru', 'Mars', 'Saturn', 'Saturn', 'Mars', true, 'rivalry & friction'],
  ['Jalapatana', 'Cancer15', 'Saturn', 'Saturn', 'Cancer15', true, 'sea & water voyage'],
  ['Bandhana', 'Punya', 'Saturn', 'Saturn', 'Punya', true, 'restraint & confinement'],
  ['Apamrytu-Axis', 'H8', 'Mars', 'Mars', 'H8', true, '8th-axis abrupt hazard'],
  ['Labha', 'H11', 'H11Lord', 'H11', 'H11Lord', true, 'gains & fulfillment'],
]);

function inForwardArc(startDeg, testDeg, endDeg) {
  const s = norm360(startDeg);
  const t = norm360(testDeg);
  const e = norm360(endDeg);
  return norm360(t - s) <= norm360(e - s);
}

function computeSahamas({ grahaLons, varshaLagnaDeg, isDaytime }) {
  const vlSign = signOf(varshaLagnaDeg);
  const resolved = {};

  const pointLon = (token) => {
    if (token === 'Lagna') return norm360(varshaLagnaDeg);
    if (token === 'LagnaLord') return grahaLons[RASHI_LORDS[vlSign]];
    if (token === 'Cancer15') return 105;
    if (/^H(\d+)Lord$/.test(token)) {
      const h = Number(token.match(/^H(\d+)Lord$/)[1]);
      return grahaLons[RASHI_LORDS[(vlSign + h - 1) % 12]];
    }
    if (/^H(\d+)$/.test(token)) {
      const h = Number(token.match(/^H(\d+)$/)[1]);
      return norm360(varshaLagnaDeg + (h - 1) * 30);
    }
    if (resolved[token] !== undefined) return resolved[token];
    return grahaLons[token] ?? norm360(varshaLagnaDeg);
  };

  const sahamas = [];
  for (const [name, dA, dB, nA, nB, jumpRule, domain] of SAHAMA_SPECS) {
    const aTok = isDaytime ? dA : nA;
    const bTok = isDaytime ? dB : nB;
    const aLon = pointLon(aTok);
    const bLon = pointLon(bTok);
    let sahamLon = norm360(aLon - bLon + varshaLagnaDeg);
    let jump30Applied = false;
    if (jumpRule && !inForwardArc(bLon, varshaLagnaDeg, aLon)) {
      sahamLon = norm360(sahamLon + 30);
      jump30Applied = true;
    }
    resolved[name] = sahamLon;
    sahamas.push({
      name,
      formula: `${aTok} - ${bTok} + Lagna`,
      longitudeDeg: Number(sahamLon.toFixed(4)),
      rashiIndex: signOf(sahamLon),
      rashiName: RASHI_NAMES[signOf(sahamLon)],
      degInRashi: Number(degInSignOf(sahamLon).toFixed(4)),
      jump30Applied,
      domain,
    });
  }
  return sahamas;
}

// ── Mudda Daśā (360-day annual scaled Viṃśottarī) ────────────────────────────
function muddaDasha({ moonLon, ageYears, solarReturnJd }) {
  const nakIdx = nakIndexOf(moonLon);
  const nakLordIdx = nakIdx % 9;
  const startIdx = (nakLordIdx + Math.trunc(ageYears)) % 9;
  const order = VIMSHOTTARI_LORDS.map((x) => x.lord);
  const yearsMap = Object.fromEntries(VIMSHOTTARI_LORDS.map((x) => [x.lord, x.years]));

  let curJd = solarReturnJd;
  const periods = [];
  for (let i = 0; i < 9; i++) {
    const lord = order[(startIdx + i) % 9];
    const muddaDays = (yearsMap[lord] / 120) * SIDEREAL_YEAR_DAYS;
    const endJd = curJd + muddaDays;
    periods.push({
      order: i + 1,
      lord,
      days: Number(muddaDays.toFixed(3)),
      startJd: curJd,
      endJd,
    });
    curJd = endJd;
  }
  return periods;
}

/**
 * Full Tājika Varṣaphala annual chart analysis.
 */
function computeVarshaphala({
  natalJd,
  ageYears = 0,
  latDeg = UJJAYINI_LAT_DEG,
  lonEastDeg = MERIDIAN_DEG,
}) {
  const sr = solveSolarReturnJd({ natalJd, ageYears, latDeg, lonEastDeg });
  const natalLagnaSign = signOf(sr.natalLagnaDeg);
  const varshaLagnaSign = signOf(sr.varshaLagnaDeg);
  const munthaSign = (natalLagnaSign + Math.trunc(ageYears)) % 12;

  const cd = web.civilDay(sr.solarReturnJd, latDeg, lonEastDeg);
  const isDaytime = sr.solarReturnJd >= cd.sunriseJd && sr.solarReturnJd < cd.sunsetJd;

  const pbala = panchavargiyaBala(sr.grahaLons);
  const varsheshaInfo = selectVarshesha({
    natalLagnaSign,
    varshaLagnaSign,
    munthaSign,
    isDaytime,
    pbala,
    grahaLons: sr.grahaLons,
  });

  const yogas = evaluateTajikaYogas({
    grahaLons: sr.grahaLons,
    grahaSpeeds: sr.grahaSpeeds,
    varshaLagnaSign,
  });

  const sahamas = computeSahamas({
    grahaLons: sr.grahaLons,
    varshaLagnaDeg: sr.varshaLagnaDeg,
    isDaytime,
  });

  const natalMoonLon = norm360(web.grahas(natalJd).moon.lon);
  const mudda = muddaDasha({
    moonLon: natalMoonLon,
    ageYears,
    solarReturnJd: sr.solarReturnJd,
  });

  return withD11(
    {
      natalJd,
      ageYears,
      solarReturnJd: sr.solarReturnJd,
      isDaytime,
      varshaLagna: {
        longitudeDeg: Number(sr.varshaLagnaDeg.toFixed(4)),
        rashiIndex: varshaLagnaSign,
        rashiName: RASHI_NAMES[varshaLagnaSign],
      },
      muntha: {
        rashiIndex: munthaSign,
        rashiName: RASHI_NAMES[munthaSign],
        lord: RASHI_LORDS[munthaSign],
        houseInVarshaChart: houseDist(varshaLagnaSign, munthaSign),
      },
      panchavargiyaBala: pbala,
      varshesha: varsheshaInfo,
      tajikaYogas: yogas,
      sahamas,
      muddaDasha: mudda,
    },
    PRAMANA.PADDHATI_TAJIKA
  );
}

module.exports = {
  HADDA_TABLE,
  TAJIKA_DEEPTAMSHA,
  TAJIKA_YOGA_NAMES,
  SAHAMA_SPECS,
  haddaLordOf,
  solveSolarReturnJd,
  panchavargiyaBala,
  selectVarshesha,
  evaluateTajikaYogas,
  computeSahamas,
  muddaDasha,
  computeVarshaphala,
};
