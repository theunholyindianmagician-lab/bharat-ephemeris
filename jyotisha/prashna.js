'use strict';
/**
 * प्रमाण: पद्धति (Praśna Mārga · Aṣṭamaṅgala 1–108 · Mūk-Praśna · KP Horary) · गणित (web.js)
 * prashna.js — Complete Praśna (Horary Structure) Suite:
 *   - `ashtamangala(seed1to108, shells)`: 1–108 Aṣṭamaṅgala Ārūḍha Rāśi + Suvarna/Rajata/Tamra + 249-KP overlay
 *   - `mookPrashna({ queryJd, latDeg, lonEastDeg })`: Mūka-Praśna latent-intent structural pointers
 *   - `analyzePrashna({ queryJd, latDeg, lonEastDeg, category, seed1to108 })`:
 *     9 Praśna categories, Horā, Ārūḍha, Tithi quality, Aroha/Avaroha, Caraṇa, factor balance
 *     (never collapses to a deterministic Yes/No verdict; D11 compliant).
 */

const web = require('../yantra/web');
const { UJJAYINI_LAT_DEG, MERIDIAN_DEG } = require('../yantra/meridian');
const { tara } = require('../yantra/patha/muhurta');
const { get249SubTable, kpSubLordChain, kpSignificators } = require('./kp');
const { computeBhavaCusps } = require('./bhava-systems');
const {
  PRAMANA,
  withD11,
  RASHI_NAMES,
  RASHI_LORDS,
  NAKSHATRA_NAMES,
  SEVEN_GRAHAS,
  NINE_GRAHAS,
  EXALT_SIGN,
  NATURAL_BENEFICS,
  norm360,
  signOf,
  nakIndexOf,
  padaOf,
  houseDist,
} = require('./ethics');

const HORA_CYCLE = Object.freeze(['Sun', 'Venus', 'Mercury', 'Moon', 'Saturn', 'Jupiter', 'Mars']);
const DAY_LORDS = Object.freeze(['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn']);

const PRASHNA_CATEGORIES = Object.freeze({
  general: { key: 'general', houses: [1, 10, 11], karaka: 'Jupiter', idealTithi: 'Jaya' },
  career: { key: 'career', houses: [10, 6, 11, 2], karaka: 'Saturn', idealTithi: 'Jaya' },
  relationship: { key: 'relationship', houses: [7, 2, 11, 5], karaka: 'Venus', idealTithi: 'Purna' },
  wellness: { key: 'wellness', houses: [1, 6, 8], karaka: 'Sun', idealTithi: 'Nanda' },
  finance: { key: 'finance', houses: [2, 11, 5, 9], karaka: 'Jupiter', idealTithi: 'Bhadra' },
  travel: { key: 'travel', houses: [3, 9, 12], karaka: 'Moon', idealTithi: 'Jaya' },
  education: { key: 'education', houses: [4, 5, 9], karaka: 'Mercury', idealTithi: 'Bhadra' },
  legal: { key: 'legal', houses: [6, 10, 11], karaka: 'Mars', idealTithi: 'Jaya' },
  spiritual: { key: 'spiritual', houses: [9, 12, 5], karaka: 'Jupiter', idealTithi: 'Purna' },
});

function tithiQuality(tithiIdx1to30) {
  const m = ((tithiIdx1to30 - 1) % 5) + 1;
  if (m === 1) return { name: 'Nanda', nature: 'joyful / initiation' };
  if (m === 2) return { name: 'Bhadra', nature: 'constructive / auspicious' };
  if (m === 3) return { name: 'Jaya', nature: 'triumphant / decisive' };
  if (m === 4) return { name: 'Rikta', nature: 'empty / postponement caution' };
  return { name: 'Purna', nature: 'complete / fulfilling' };
}

/**
 * 1–108 Aṣṭamaṅgala Praśna Rāśi & 249-KP Horary Sub-Lord resolver.
 */
function ashtamangala({
  seed1to108 = 1,
  shells8 = null,
  kpNumber1to249 = null,
}) {
  const num = Math.max(1, Math.min(108, Math.trunc(Number(seed1to108) || 1)));
  // 108 Navamsha Padas = 12 signs x 9 padas -> Ashtamangala Arudha Rashi + Pada
  const zeroIdx = num - 1;
  const rashiIndex = Math.floor(zeroIdx / 9) % 12;
  const padaWithinRashi = (zeroIdx % 9) + 1;
  const ashRashi = RASHI_NAMES[rashiIndex];
  const ashLord = RASHI_LORDS[rashiIndex];

  // Optional 3-pile cowrie-shell counts (Suvarna / Rajata / Tamra piles)
  let trishulaPiles = null;
  if (Array.isArray(shells8) && shells8.length === 3) {
    const [a, b, c] = shells8.map((x) => Math.max(0, Math.trunc(Number(x))));
    const triRashi = (a + b + c - 1) % 12;
    trishulaPiles = {
      suvarnaRight: a,
      rajataMiddle: b,
      tamraLeft: c,
      combinedSignIdx: triRashi,
      combinedSignName: RASHI_NAMES[triRashi],
    };
  }

  let kpSeed = null;
  if (kpNumber1to249 !== null && kpNumber1to249 !== undefined) {
    const kNum = Math.max(1, Math.min(249, Math.trunc(Number(kpNumber1to249))));
    kpSeed = get249SubTable()[kNum - 1] || null;
  }

  return withD11(
    {
      seed1to108: num,
      arudhaRashiIndex: rashiIndex,
      arudhaRashiName: ashRashi,
      arudhaLord: ashLord,
      navamshaSlice1to9: padaWithinRashi,
      trishulaPiles,
      kpHorarySlot: kpSeed,
    },
    PRAMANA.PADDHATI_PRASHNA
  );
}

/**
 * Mūka-Praśna (Silent Query Indication) based on Lagna, Moon, and Hora at query moment.
 */
function mookPrashna({ queryJd, latDeg = UJJAYINI_LAT_DEG, lonEastDeg = MERIDIAN_DEG }) {
  const wg = web.grahas(queryJd);
  const lagnaDeg = norm360(web.lagna(queryJd, latDeg, lonEastDeg).lagna);
  const lagnaSign = signOf(lagnaDeg);
  const lagnaLord = RASHI_LORDS[lagnaSign];
  const moonLon = norm360(wg.moon.lon);
  const moonSign = signOf(moonLon);

  const gSigns = {};
  for (const g of SEVEN_GRAHAS) {
    gSigns[g] = signOf(wg[g.toLowerCase()].lon);
  }
  const lagnaLordHouse = houseDist(lagnaSign, gSigns[lagnaLord]);

  // Classic Prashna Marga domain pointer from strongest Kendra occupant or Lagnesha's house
  const kendraOccupants = SEVEN_GRAHAS.filter((g) =>
    [1, 4, 7, 10].includes(houseDist(lagnaSign, gSigns[g]))
  );
  const dominantKaraka = kendraOccupants[0] || lagnaLord;

  const domainMap = {
    Sun: 'authority / father / public role',
    Moon: 'home / mother / travel / mind',
    Mars: 'property / siblings / action / dispute',
    Mercury: 'learning / communication / commerce',
    Jupiter: 'wisdom / dharma / progeny / finance',
    Venus: 'partnership / arts / comfort',
    Saturn: 'work / vocation / endurance / land',
  };

  return withD11(
    {
      queryJd,
      prashnaLagna: { longitudeDeg: Number(lagnaDeg.toFixed(4)), sign: RASHI_NAMES[lagnaSign], lord: lagnaLord },
      lagnaLordHouse,
      moonSign: RASHI_NAMES[moonSign],
      moonNakshatra: NAKSHATRA_NAMES[nakIndexOf(moonLon)],
      kendraOccupants,
      dominantSignificator: dominantKaraka,
      latentDomainTheme: domainMap[dominantKaraka] || 'general inquiry',
    },
    PRAMANA.PADDHATI_PRASHNA
  );
}

/**
 * Full Praśna Structural Chart Analysis (never emits deterministic Yes/No verdicts).
 */
function analyzePrashna({
  queryJd,
  latDeg = UJJAYINI_LAT_DEG,
  lonEastDeg = MERIDIAN_DEG,
  category = 'general',
  seed1to108 = 1,
}) {
  const catMeta = PRASHNA_CATEGORIES[category] || PRASHNA_CATEGORIES.general;
  const wg = web.grahas(queryJd);
  const lRes = web.lagna(queryJd, latDeg, lonEastDeg);
  const lagnaDeg = norm360(lRes.lagna);
  const lagnaSign = signOf(lagnaDeg);

  const grahaLons = {};
  for (const g of NINE_GRAHAS) {
    grahaLons[g] = norm360(wg[g.toLowerCase()].lon);
  }

  const cd = web.civilDay(queryJd, latDeg, lonEastDeg);
  const weekday = Math.floor(cd.sunriseJd + 1.5) % 7;
  const dayLord = DAY_LORDS[weekday];
  const dayStartIdx = HORA_CYCLE.indexOf(dayLord);
  const elapsedHours = (queryJd - cd.sunriseJd) * 24;
  const horaIdx = Math.floor(Math.max(0, elapsedHours));
  const prashnaHoraLord = HORA_CYCLE[(dayStartIdx + horaIdx) % 7];

  const panch = web.panchanga(queryJd, latDeg, lonEastDeg);
  const tithiIdx = (panch.tithi?.index ?? 0) + 1;
  const tithiQ = tithiQuality(tithiIdx);

  const ash = ashtamangala({ seed1to108 });
  const cuspRes = computeBhavaCusps({ system: 'placidus', jd: queryJd, latDeg, lonEastDeg });
  const kpSig = kpSignificators({ houseCusps: cuspRes.cusps, grahaLons });

  // Factor tally strictly as structural balance of chart features (no verdict)
  const lagnaLord = RASHI_LORDS[lagnaSign];
  const lagnaLordHouse = houseDist(lagnaSign, signOf(grahaLons[lagnaLord]));
  const moonHouse = houseDist(lagnaSign, signOf(grahaLons.Moon));
  const beneficInKendra = NATURAL_BENEFICS.some((g) =>
    [1, 4, 7, 10].includes(houseDist(lagnaSign, signOf(grahaLons[g])))
  );
  const aroha = SEVEN_GRAHAS.filter((g) => (wg[g.toLowerCase()].speed ?? 0) > 0 && houseDist(lagnaSign, signOf(grahaLons[g])) <= 6);
  const avaroha = SEVEN_GRAHAS.filter((g) => !aroha.includes(g));

  const factors = [
    {
      factor: 'Lagna Lord in Kendra/Trikona',
      polarity: [1, 4, 5, 7, 9, 10].includes(lagnaLordHouse) ? 'positive' : 'negative',
      detail: `${lagnaLord} in H${lagnaLordHouse}`,
    },
    {
      factor: 'Natural Benefic in Kendra',
      polarity: beneficInKendra ? 'positive' : 'neutral',
      detail: beneficInKendra ? 'Benefic strengthens angular frame' : 'No natural benefic in 1/4/7/10',
    },
    {
      factor: 'Moon not in Dusthana (6/8/12)',
      polarity: [6, 8, 12].includes(moonHouse) ? 'negative' : 'positive',
      detail: `Moon in H${moonHouse}`,
    },
    {
      factor: 'Hora Alignment',
      polarity: prashnaHoraLord === catMeta.karaka || NATURAL_BENEFICS.includes(prashnaHoraLord) ? 'positive' : 'neutral',
      detail: `Active hora: ${prashnaHoraLord}`,
    },
    {
      factor: 'Tithi Alignment',
      polarity: tithiQ.name === catMeta.idealTithi ? 'positive' : tithiQ.name === 'Rikta' ? 'negative' : 'neutral',
      detail: `Tithi quality: ${tithiQ.name}`,
    },
  ];

  const posCount = factors.filter((f) => f.polarity === 'positive').length;
  const negCount = factors.filter((f) => f.polarity === 'negative').length;
  const structuralBalance =
    posCount - negCount >= 2 ? 'tilts-positive' : negCount - posCount >= 2 ? 'tilts-negative' : 'balanced';

  const moonNak = nakIndexOf(grahaLons.Moon);
  const moonPada = padaOf(grahaLons.Moon);
  const mook = mookPrashna({ queryJd, latDeg, lonEastDeg });

  return withD11(
    {
      queryJd,
      category: catMeta,
      prashnaLagna: {
        longitudeDeg: Number(lagnaDeg.toFixed(4)),
        rashiName: RASHI_NAMES[lagnaSign],
        lord: lagnaLord,
        subLordChain: kpSubLordChain(lagnaDeg),
      },
      prashnaHora: { lord: prashnaHoraLord, horaNumber: horaIdx + 1 },
      prashnaArudha: ash,
      mookPrashna: mook,
      tithiAlignment: { tithiIndex: tithiIdx, ...tithiQ },
      caranaPrashna: { moonNakshatra: NAKSHATRA_NAMES[moonNak], moonPada, nakshatraTara: tara(moonNak + 1, moonNak + 1) },
      arohaAvaroha: { arohaGrahas: aroha, avarohaGrahas: avaroha },
      kpSignificators: kpSig,
      structuralFactors: {
        positiveCount: posCount,
        negativeCount: negCount,
        structuralBalance,
        note: 'Balance of structural factors only — never a deterministic prediction.',
        factors,
      },
    },
    PRAMANA.PADDHATI_PRASHNA
  );
}

module.exports = {
  PRASHNA_CATEGORIES,
  tithiQuality,
  ashtamangala,
  mookPrashna,
  analyzePrashna,
};
