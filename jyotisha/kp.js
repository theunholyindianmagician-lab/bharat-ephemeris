'use strict';
/**
 * प्रमाण: पद्धति (Krishnamurti Paddhati — KP 249 Sub-Lord & 4-Fold Significators) · गणित (web.js)
 * kp.js — Complete KP Engine:
 *   - `get249SubTable()`: exact 249 Vimshottari Sub-divisions splitting at sign boundaries
 *   - `kpSubLordChain(lonDeg)`: 4-level Sign / Star / Sub / Prāṇa-Sub chain
 *   - `kpRulingPlanets({ jd, latDeg, lonEastDeg })` backed by `yantra/web.js` + `bhava-systems.js`
 *   - `kpSignificators({ houseCusps, grahaLons })`: classical 4-fold KP significator matrix
 */

const web = require('../yantra/web');
const { UJJAYINI_LAT_DEG, MERIDIAN_DEG } = require('../yantra/meridian');
const { VIMSHOTTARI_LORDS } = require('../yantra/parashara-dasha-engine');
const { convertLongitudesForComparison } = require('./ayanamsa-schools');
const { computeBhavaCusps, bhavaOf } = require('./bhava-systems');
const {
  PRAMANA,
  withD11,
  RASHI_NAMES,
  RASHI_LORDS,
  NAKSHATRA_NAMES,
  NAKSHATRA_SPAN_DEG,
  SEVEN_GRAHAS,
  NINE_GRAHAS,
  norm360,
  signOf,
  nakIndexOf,
} = require('./ethics');

const DAY_LORDS = Object.freeze(['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn']);
const VIM_ORDER = Object.freeze(VIMSHOTTARI_LORDS.map((x) => x.lord));
const VIM_YEARS = Object.freeze(Object.fromEntries(VIMSHOTTARI_LORDS.map((x) => [x.lord, x.years])));

let cached249Table = null;

/**
 * Build canonical 249-slot KP Sub-Lord table spanning [0°, 360°), splitting across every 30° sign boundary.
 */
function get249SubTable() {
  if (cached249Table) return cached249Table;

  const rawSubs = [];
  for (let nakIdx = 0; nakIdx < 27; nakIdx++) {
    const nakStart = nakIdx * NAKSHATRA_SPAN_DEG;
    const starLordIdx = nakIdx % 9;
    const starLord = VIM_ORDER[starLordIdx];
    let cur = nakStart;
    for (let s = 0; s < 9; s++) {
      const subLord = VIM_ORDER[(starLordIdx + s) % 9];
      const span = (NAKSHATRA_SPAN_DEG * VIM_YEARS[subLord]) / 120;
      const end = cur + span;
      rawSubs.push({
        nakIdx,
        nakshatra: NAKSHATRA_NAMES[nakIdx],
        starLord,
        subLord,
        startDeg: cur,
        endDeg: end,
      });
      cur = end;
    }
  }

  // Split whenever a sub crosses a 30° sign boundary -> 243 + 6 splits = 249 entries
  const table249 = [];
  let num = 1;
  for (const sub of rawSubs) {
    const sStart = Math.floor((sub.startDeg + 1e-12) / 30);
    const sEnd = Math.floor((sub.endDeg - 1e-12) / 30);
    if (sStart === sEnd) {
      table249.push({
        kpNumber: num++,
        rashiIdx: sStart % 12,
        rashiName: RASHI_NAMES[sStart % 12],
        signLord: RASHI_LORDS[sStart % 12],
        nakIdx: sub.nakIdx,
        nakshatra: sub.nakshatra,
        starLord: sub.starLord,
        subLord: sub.subLord,
        startDeg: Number(sub.startDeg.toFixed(8)),
        endDeg: Number(sub.endDeg.toFixed(8)),
      });
    } else {
      const boundary = sEnd * 30;
      table249.push({
        kpNumber: num++,
        rashiIdx: sStart % 12,
        rashiName: RASHI_NAMES[sStart % 12],
        signLord: RASHI_LORDS[sStart % 12],
        nakIdx: sub.nakIdx,
        nakshatra: sub.nakshatra,
        starLord: sub.starLord,
        subLord: sub.subLord,
        startDeg: Number(sub.startDeg.toFixed(8)),
        endDeg: boundary,
      });
      table249.push({
        kpNumber: num++,
        rashiIdx: sEnd % 12,
        rashiName: RASHI_NAMES[sEnd % 12],
        signLord: RASHI_LORDS[sEnd % 12],
        nakIdx: sub.nakIdx,
        nakshatra: sub.nakshatra,
        starLord: sub.starLord,
        subLord: sub.subLord,
        startDeg: boundary,
        endDeg: Number(sub.endDeg.toFixed(8)),
      });
    }
  }

  cached249Table = Object.freeze(table249);
  return cached249Table;
}

/**
 * Resolve Sign Lord -> Star Lord -> Sub Lord -> Sub-Sub (Prāṇa) Lord for any longitude.
 */
function kpSubLordChain(lonDeg) {
  const lon = norm360(lonDeg);
  const sIdx = signOf(lon);
  const signLord = RASHI_LORDS[sIdx];
  const nakIdx = nakIndexOf(lon);
  const starLordIdx = nakIdx % 9;
  const starLord = VIM_ORDER[starLordIdx];

  const inNak = lon - nakIdx * NAKSHATRA_SPAN_DEG;
  let acc = 0;
  let subLord = starLord;
  let subStart = 0;
  let subSpan = 0;
  let subIdxOffset = 0;
  for (let i = 0; i < 9; i++) {
    const candidate = VIM_ORDER[(starLordIdx + i) % 9];
    const span = (NAKSHATRA_SPAN_DEG * VIM_YEARS[candidate]) / 120;
    if (inNak < acc + span + 1e-11 || i === 8) {
      subLord = candidate;
      subStart = acc;
      subSpan = span;
      subIdxOffset = (starLordIdx + i) % 9;
      break;
    }
    acc += span;
  }

  // Level 4: Sub-Sub Lord inside subSpan
  const inSub = Math.max(0, inNak - subStart);
  let subSubAcc = 0;
  let subSubLord = subLord;
  for (let j = 0; j < 9; j++) {
    const c2 = VIM_ORDER[(subIdxOffset + j) % 9];
    const span2 = (subSpan * VIM_YEARS[c2]) / 120;
    if (inSub < subSubAcc + span2 + 1e-11 || j === 8) {
      subSubLord = c2;
      break;
    }
    subSubAcc += span2;
  }

  const slot249 = get249SubTable().find((row) => lon >= row.startDeg - 1e-9 && lon < row.endDeg + 1e-9);

  return {
    longitudeDeg: Number(lon.toFixed(6)),
    rashiIdx: sIdx,
    rashiName: RASHI_NAMES[sIdx],
    nakIdx,
    nakshatra: NAKSHATRA_NAMES[nakIdx],
    kpNumber249: slot249 ? slot249.kpNumber : null,
    signLord,
    starLord,
    subLord,
    subSubLord,
  };
}

function cuspalSubLords(cusps) {
  return cusps.map((deg, idx) => ({
    house: idx + 1,
    ...kpSubLordChain(deg),
  }));
}

/**
 * Classical 4-fold KP Significators (A/B/C/D):
 *   A = Planets in the star of occupants of house H
 *   B = Occupants of house H
 *   C = Planets in the star of house H's lord
 *   D = Lord of house H
 */
function kpSignificators({ houseCusps, grahaLons }) {
  const grahaMeta = {};
  for (const g of NINE_GRAHAS) {
    if (grahaLons[g] === undefined) continue;
    const lon = norm360(grahaLons[g]);
    grahaMeta[g] = {
      graha: g,
      house: bhavaOf(lon, houseCusps),
      ...kpSubLordChain(lon),
    };
  }

  const cuspal = cuspalSubLords(houseCusps);
  const byHouse = {};
  for (let h = 1; h <= 12; h++) {
    const cuspSignLord = cuspal[h - 1].signLord;
    const occupants = Object.values(grahaMeta).filter((m) => m.house === h).map((m) => m.graha);
    const inOccupantStars = Object.values(grahaMeta)
      .filter((m) => occupants.includes(m.starLord))
      .map((m) => m.graha);
    const inLordStars = Object.values(grahaMeta)
      .filter((m) => m.starLord === cuspSignLord)
      .map((m) => m.graha);
    const lord = [cuspSignLord];

    const merged = Array.from(new Set([...inOccupantStars, ...occupants, ...inLordStars, ...lord]));
    byHouse[h] = {
      house: h,
      cuspSignLord,
      cuspStarLord: cuspal[h - 1].starLord,
      cuspSubLord: cuspal[h - 1].subLord,
      level1InOccupantStars: inOccupantStars,
      level2Occupants: occupants,
      level3InLordStars: inLordStars,
      level4HouseLord: lord,
      allSignificators: merged,
    };
  }

  const byGraha = {};
  for (const g of Object.keys(grahaMeta)) {
    const houses = [];
    for (let h = 1; h <= 12; h++) {
      if (byHouse[h].allSignificators.includes(g)) houses.push(h);
    }
    byGraha[g] = {
      ...grahaMeta[g],
      signifiesHouses: houses,
    };
  }

  return withD11(
    {
      cuspalSubLords: cuspal,
      byHouse,
      byGraha,
    },
    PRAMANA.PADDHATI_KP
  );
}

/**
 * KP Ruling Planets at instant `jd` and location `(latDeg, lonEastDeg)` using `yantra/web.js`.
 * Comparison ayanāṃśa defaults to `'kp'` per classical KP; explicitly flags canonical `udaya-bija` comparison policy.
 */
function kpRulingPlanets({
  jd,
  latDeg = UJJAYINI_LAT_DEG,
  lonEastDeg = MERIDIAN_DEG,
  school = 'kp',
  bhavaSystem = 'placidus',
}) {
  const wg = web.grahas(jd);
  const rawLons = {};
  for (const g of NINE_GRAHAS) {
    rawLons[g] = norm360(wg[g.toLowerCase()].lon);
  }
  const canonicalAsc = norm360(web.lagna(jd, latDeg, lonEastDeg).lagna);
  rawLons.Asc = canonicalAsc;

  const comp = convertLongitudesForComparison({
    canonicalLons: rawLons,
    jd,
    school,
  });

  const ascChain = kpSubLordChain(comp.longitudes.Asc);
  const moonChain = kpSubLordChain(comp.longitudes.Moon);
  const cd = web.civilDay(jd, latDeg, lonEastDeg);
  const weekday = Math.floor(cd.sunriseJd + 1.5) % 7;
  const dayLord = DAY_LORDS[weekday];

  const cuspsRes = computeBhavaCusps({
    system: bhavaSystem,
    jd,
    latDeg,
    lonEastDeg,
  });
  const shiftedCusps = cuspsRes.cusps.map((c) => norm360(c + comp.shiftAppliedDeg));
  const sig = kpSignificators({
    houseCusps: shiftedCusps,
    grahaLons: comp.longitudes,
  });

  const rulingChain = Array.from(
    new Set([
      dayLord,
      moonChain.signLord,
      moonChain.starLord,
      moonChain.subLord,
      ascChain.signLord,
      ascChain.starLord,
      ascChain.subLord,
    ])
  );

  return withD11(
    {
      jd,
      school,
      comparisonOnly: comp.comparisonOnly,
      ayanamsaWarning: comp.warning,
      dayLord,
      lagnaRuling: {
        signLord: ascChain.signLord,
        starLord: ascChain.starLord,
        subLord: ascChain.subLord,
      },
      moonRuling: {
        signLord: moonChain.signLord,
        starLord: moonChain.starLord,
        subLord: moonChain.subLord,
      },
      rulingPlanetsOrdered: rulingChain,
      houseCusps: shiftedCusps,
      significators: sig,
    },
    PRAMANA.PADDHATI_KP
  );
}

module.exports = {
  get249SubTable,
  kpSubLordChain,
  cuspalSubLords,
  kpSignificators,
  kpRulingPlanets,
  houseForLongitude: (lon, cusps) => bhavaOf(lon, cusps),
};
