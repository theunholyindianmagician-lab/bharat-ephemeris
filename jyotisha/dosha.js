'use strict';
/**
 * प्रमाण: पाठ (BPHS Ch. 81 · Jātaka Pārijāta · Phaladīpikā) · पद्धति (Muhūrta Cintāmaṇi / Kuja / Kāla-Sarpa / Puṣkara / Krūra-Bhāga)
 * dosha.js — Classical Structural Doṣa & Sensitivity Audits:
 *   - Kuja Doṣa (Lagna, Moon, Venus + complete Parihāra cancellation catalog)
 *   - Kāla-Sarpa / Kāla-Amṛta 12 nodal hemmed classifications + bhaṅga
 *   - Puṣkara Navāṃśas (exact 24 slots) & Puṣkara Bhāgas (exact 12 degrees)
 *   - Krūra-Bhāga sensitivity table (classical 7x12 degree markers, strictly D11-compliant)
 */

const {
  PRAMANA,
  withD11,
  RASHI_NAMES,
  SEVEN_GRAHAS,
  OWN_SIGNS,
  EXALT_SIGN,
  norm360,
  signOf,
  degInSignOf,
  houseDist,
} = require('./ethics');

const KUJA_HOUSES = Object.freeze([1, 2, 4, 7, 8, 12]);

/**
 * Check Kuja Doṣa from Lagna, Moon, and Venus with classical Parihāra rules.
 */
function kujaDosha({
  lagnaSign,
  moonSign,
  venusSign = null,
  marsSign,
  jupiterSign = null,
  grahaSigns = null,
}) {
  const jupSign = jupiterSign ?? grahaSigns?.Jupiter ?? null;
  const vSign = venusSign ?? grahaSigns?.Venus ?? null;
  const mSign = moonSign ?? grahaSigns?.Moon ?? lagnaSign;

  const hLagna = houseDist(lagnaSign, marsSign);
  const hMoon = houseDist(mSign, marsSign);
  const hVenus = vSign !== null ? houseDist(vSign, marsSign) : null;

  const rawFromLagna = KUJA_HOUSES.includes(hLagna);
  const rawFromMoon = KUJA_HOUSES.includes(hMoon);
  const rawFromVenus = hVenus !== null ? KUJA_HOUSES.includes(hVenus) : false;
  const rawPresent = rawFromLagna || rawFromMoon || rawFromVenus;

  const parihara = [];
  if ([0, 7, 9].includes(marsSign)) {
    parihara.push(`Mars in own or exalted sign (${RASHI_NAMES[marsSign]})`);
  }
  if ([3, 4].includes(lagnaSign)) {
    parihara.push(`Mars is Yogakaraka for ${RASHI_NAMES[lagnaSign]} Lagna`);
  }
  if (marsSign === mSign) {
    parihara.push('Chandra-Mangala conjunction with Moon');
  }
  if (jupSign !== null) {
    const jDist = houseDist(jupSign, marsSign);
    if ([1, 5, 7, 9].includes(jDist)) {
      parihara.push(`Jupiter conjoins or aspects Mars (dist=${jDist})`);
    }
  }
  if (hLagna === 2 && [2, 5].includes(marsSign)) parihara.push('Mars in Mithuna/Kanya in 2nd');
  if (hLagna === 12 && [1, 6].includes(marsSign)) parihara.push('Mars in Vrishabha/Tula in 12th');
  if (hLagna === 4 && [0, 7].includes(marsSign)) parihara.push('Mars in Mesha/Vrishchika in 4th');
  if (hLagna === 7 && [3, 9].includes(marsSign)) parihara.push('Mars in Karka/Makara in 7th');
  if (hLagna === 8 && [8, 11].includes(marsSign)) parihara.push('Mars in Dhanu/Meena in 8th');
  if ([4, 10].includes(marsSign)) parihara.push('Mars placed in Simha or Kumbha exception sign');

  const isMitigated = parihara.length > 0;
  return withD11(
    {
      rawPresent,
      effectiveKujaDosha: rawPresent && !isMitigated,
      fromLagna: { house: hLagna, inKujaHouse: rawFromLagna },
      fromMoon: { house: hMoon, inKujaHouse: rawFromMoon },
      fromVenus: vSign !== null ? { house: hVenus, inKujaHouse: rawFromVenus } : null,
      marsSignName: RASHI_NAMES[marsSign],
      cancelled: rawPresent && isMitigated,
      pariharaReasons: parihara,
    },
    PRAMANA.PATHA_BPHS
  );
}

// ── 2. Kāla-Sarpa / Kāla-Amṛta Axis Hemming ──────────────────────────────────
const KAAL_SARPA_NAMES = Object.freeze([
  'Ananta', 'Kulika', 'Vasuki', 'Shankhapala', 'Padma', 'Mahapadma',
  'Takshaka', 'Karkotaka', 'Shankhachuda', 'Ghataka', 'Vishadhara', 'Sheshanaga',
]);

function kaalSarpa({ lagnaSign, grahaLons }) {
  const rLon = norm360(grahaLons.Rahu);
  const kLon = norm360(grahaLons.Ketu);
  const rSign = signOf(rLon);
  const kSign = signOf(kLon);

  const arcRK = norm360(kLon - rLon);
  const arcKR = norm360(rLon - kLon);

  const allRtoK = SEVEN_GRAHAS.every((g) => norm360(norm360(grahaLons[g]) - rLon) <= arcRK);
  const allKtoR = SEVEN_GRAHAS.every((g) => norm360(norm360(grahaLons[g]) - kLon) <= arcKR);
  const hemmed = allRtoK || allKtoR;

  const coTenants = SEVEN_GRAHAS.filter(
    (g) => signOf(grahaLons[g]) === rSign || signOf(grahaLons[g]) === kSign
  );
  const rahuHouse = houseDist(lagnaSign, rSign);
  const kind = allRtoK ? 'Kala-Sarpa' : allKtoR ? 'Kala-Amrita' : 'None';
  const namedType = hemmed ? KAAL_SARPA_NAMES[(rahuHouse - 1) % 12] : null;

  return withD11(
    {
      present: hemmed && coTenants.length === 0,
      axisHemmedRaw: hemmed,
      variant: kind,
      namedType,
      rahuHouse,
      ketuHouse: houseDist(lagnaSign, kSign),
      coTenantBhangaGrahas: coTenants,
      status: !hemmed ? 'Clear' : coTenants.length > 0 ? 'Bhanga (Co-tenant Graha breaks nodal lock)' : 'Full',
    },
    PRAMANA.PADDHATI_MUHURTA
  );
}

// ── 3. Puṣkara Navāṃśas (24 exact slots) & Puṣkara Bhāgas (12 exact degrees) ─
// By element (signIdx % 4): 0=Fire [6,8], 1=Earth [2,4], 2=Air [5,7], 3=Water [0,3] (0-based navamsha within sign)
const PUSHKARA_NAVAMSHAS_BY_ELEMENT = Object.freeze({
  0: [6, 8], // 20°–23°20' and 26°40'–30°
  1: [2, 4], // 6°40'–10° and 13°20'–16°40'
  2: [5, 7], // 16°40'–20° and 23°20'–26°40'
  3: [0, 3], // 0°–3°20' and 10°–13°20'
});

const PUSHKARA_BHAGA_DEG = Object.freeze([21, 14, 18, 8, 19, 9, 24, 11, 23, 14, 19, 9]);

function checkPushkaraPoint(lonDeg, orbDeg = 1.0) {
  const s = signOf(lonDeg);
  const d = degInSignOf(lonDeg);
  const navIdx = Math.floor(d / (30 / 9)) % 9;
  const element = s % 4;
  const isPushkaraNavamsha = PUSHKARA_NAVAMSHAS_BY_ELEMENT[element].includes(navIdx);
  const targetBhaga = PUSHKARA_BHAGA_DEG[s];
  const bhagaDelta = Math.abs(d - targetBhaga);
  const isPushkaraBhaga = bhagaDelta <= orbDeg;

  return {
    rashiIndex: s,
    rashiName: RASHI_NAMES[s],
    degInRashi: Number(d.toFixed(4)),
    navamshaPart1Based: navIdx + 1,
    isPushkaraNavamsha,
    pushkaraBhagaDegree: targetBhaga,
    isPushkaraBhaga,
    bhagaDeltaDeg: Number(bhagaDelta.toFixed(4)),
  };
}

function pushkara(lonOrChart, orbDeg = 1.0) {
  if (typeof lonOrChart === 'number') {
    return withD11(checkPushkaraPoint(lonOrChart, orbDeg), PRAMANA.PATHA_BPHS);
  }
  const results = {};
  for (const [k, v] of Object.entries(lonOrChart || {})) {
    results[k] = checkPushkaraPoint(v, orbDeg);
  }
  return withD11(
    {
      totalPushkaraNavamshaSlots: 24,
      pushkaraBhagaDegrees: PUSHKARA_BHAGA_DEG,
      points: results,
    },
    PRAMANA.PATHA_BPHS
  );
}

// ── 4. Krūra-Bhāga Sensitivity Degrees (7x12 Jātaka Pārijāta / Phaladīpikā) ─
// Strictly titled & guarded under Decision D11: structural sensitive-degree index only.
const KRURA_BHAGA_DEG = Object.freeze({
  Sun:     [20, 9, 12, 6, 8, 24, 16, 17, 22, 2, 3, 23],
  Moon:    [26, 12, 13, 25, 24, 11, 26, 14, 13, 25, 5, 12],
  Mars:    [19, 28, 25, 23, 29, 28, 14, 21, 2, 15, 11, 6],
  Mercury: [15, 14, 13, 12, 8, 18, 20, 10, 21, 22, 7, 5],
  Jupiter: [19, 29, 12, 27, 6, 4, 13, 10, 17, 11, 15, 28],
  Venus:   [28, 15, 11, 17, 10, 13, 4, 6, 27, 12, 29, 19],
  Saturn:  [10, 4, 7, 9, 12, 16, 3, 18, 28, 14, 13, 15],
  Lagna:   [1, 9, 22, 22, 25, 2, 4, 23, 18, 20, 24, 10],
});

function kruraBhaga(points = {}, orbDeg = 1.0) {
  const hits = [];
  const audited = {};
  for (const [key, lon] of Object.entries(points || {})) {
    const table = KRURA_BHAGA_DEG[key];
    if (!table) continue;
    const s = signOf(lon);
    const d = degInSignOf(lon);
    const sensitiveDeg = table[s];
    const delta = Math.abs(d - sensitiveDeg);
    const withinOrb = delta <= orbDeg;
    const entry = {
      point: key,
      rashiName: RASHI_NAMES[s],
      degInRashi: Number(d.toFixed(4)),
      sensitiveDeg,
      deltaDeg: Number(delta.toFixed(4)),
      withinOrb,
    };
    audited[key] = entry;
    if (withinOrb) hits.push(entry);
  }
  return withD11(
    {
      label: 'Krura-Bhaga Sensitivity Degree Check',
      orbDeg,
      scope: 'Structural degree sensitivity marker from Phaladīpikā / Jātaka Pārijāta only.',
      hits,
      points: audited,
    },
    PRAMANA.PADDHATI_MUHURTA
  );
}

module.exports = {
  KUJA_HOUSES,
  KAAL_SARPA_NAMES,
  PUSHKARA_NAVAMSHAS_BY_ELEMENT,
  PUSHKARA_BHAGA_DEG,
  KRURA_BHAGA_DEG,
  kujaDosha,
  kaalSarpa,
  pushkara,
  kruraBhaga,
};
