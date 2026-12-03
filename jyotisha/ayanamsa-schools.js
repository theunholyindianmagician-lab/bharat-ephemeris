'use strict';
/**
 * प्रमाण: गणित (udaya-bija canonical) · पाठ (Sūrya-Siddhānta 3.9–12) · आधुनिक (IAU-2006, comparison only)
 * ayanamsa-schools.js — Ayanāṃśa comparison schools anchored to the canonical udaya-bija frame.
 *
 * Decisions D21, D23a, D23b:
 *   - Served canonical sidereal longitudes remain `udaya-bija` (Udayāstha Bīja).
 *   - All alternative schools (`lahiri`, `raman`, `kp`, `true-chitra`, `pushya-paksha`,
 *     `fagan-bradley`, `yukteswar` / `yukteshwar`, `surya-siddhanta`) are flagged
 *     `comparisonOnly: true`. Shifting schools alters only equinox-referenced
 *     readouts (`deltaFromCanonicalDeg`) without mutating canonical graha positions.
 */

const { daysOfJd } = require('../yantra/meridian');
const udayaBija = require('../yantra/udaya-bija');
const {
  PRAMANA,
  withD11,
  norm360,
  formatDms,
} = require('./ethics');

const JD_J2000 = 2451545.0;
const DAYS_PER_JULIAN_CENTURY = 36525.0;
const DAYS_PER_JULIAN_YEAR = 365.25;

// IAU-2006 (Capitaine, Wallace & Chapront 2003, P03) general precession in longitude (arcsec from J2000).
function generalPrecessionLongitudeArcsec(jd) {
  const T = (jd - JD_J2000) / DAYS_PER_JULIAN_CENTURY;
  return (
    5028.796195 * T +
    1.1054348 * T * T +
    0.00007964 * T * T * T -
    0.000023857 * T * T * T * T -
    0.0000000383 * T * T * T * T * T
  );
}

function iau2006PrecessionRateArcsecPerJulYr(jd) {
  const T = (jd - JD_J2000) / DAYS_PER_JULIAN_CENTURY;
  return (
    (5028.796195 +
      2.2108696 * T +
      0.00023892 * T * T -
      0.000095428 * T * T * T -
      0.0000001915 * T * T * T * T) /
    100
  );
}

// Star-anchored IAU-2006 precession anchors (J2000.0 equinox reference)
const SPICA_J2000_LON_DEG = 203.841458; // Spica (Citra, alpha Vir HIP 65474)
const SPICA_ANCHOR_DEG = 180.0;         // 0 deg Tula
const PUSHYA_J2000_LON_DEG = 128.721996; // Asellus Australis (delta Cnc HIP 42911)
const PUSHYA_ANCHOR_DEG = 106.0;         // 16 deg Karka (middle of Pushya)

// Epoch constants for classical & modern schools
const LAHIRI_ZERO_JD = 2435554.0;          // 1956-03-21.5 UT: 23°15'00"
const LAHIRI_ZERO_DEG = 23.25;

const RAMAN_ZERO_JD = 1866049.25;          // 397.0 CE
const RAMAN_RATE_ARCSEC_YR = 50.33;

const KP_ZERO_JD = 2415020.5;              // 1900-01-01 00:00 UTC: 22°21'55"
const KP_ZERO_DEG = 22 + 21 / 60 + 55 / 3600;
const KP_RATE_ARCSEC_YR = 50.2388475;

// Fagan-Bradley Synetic Vernal Point: 24°02'31.36" at Besselian 1950.0 (JD 2433282.42345905)
const FAGAN_ZERO_JD = 2433282.42345905;
const FAGAN_ZERO_DEG = 24 + 2 / 60 + 31.36 / 3600;

// Sri Yukteswar convention (499 CE equinox anchor, 54"/yr linear rate)
const YUKTESWAR_ZERO_JD = 1903317.5;       // 499-03-21.0
const YUKTESWAR_RATE_ARCSEC_YR = 54.0;

const DEFAULT_AYANAMSA_SCHOOL = 'udaya-bija';

const AYANAMSA_SCHOOLS = Object.freeze({
  'udaya-bija': {
    id: 'udaya-bija',
    label: 'Udaya-Bīja (Canonical Sidereal Frame)',
    comparisonOnly: false,
    pramana: PRAMANA.GANITA,
    description: 'Canonical engine ayanāṃśa from yantra/udaya-bija.js calibrated on D21/D23.',
  },
  lahiri: {
    id: 'lahiri',
    aliases: ['citra-paksha', 'chitrapaksha'],
    label: 'Lahiri / Citrā-Pakṣa (ICRC 1956 + IAU-2006 P03)',
    comparisonOnly: true,
    pramana: PRAMANA.ADHUNIKA,
    description: '23°15\'00" on 1956-03-21.5 UT propagated with IAU-2006 general precession.',
  },
  raman: {
    id: 'raman',
    aliases: ['bv-raman'],
    label: 'B.V. Raman (397 CE zero-year, 50.33"/yr)',
    comparisonOnly: true,
    pramana: PRAMANA.ADHUNIKA,
    description: 'Comparison-only Raman ephemeris baseline.',
  },
  kp: {
    id: 'kp',
    aliases: ['krishnamurti'],
    label: 'Krishnamurti Paddhati (KP) 1900 baseline (22°21\'55" + 50.2388475"/yr)',
    comparisonOnly: true,
    pramana: PRAMANA.PADDHATI_KP,
    description: 'KP comparison baseline; used when auditing classical KP sub-lord boundaries.',
  },
  'true-chitra': {
    id: 'true-chitra',
    aliases: ['true-citra'],
    label: 'True Citrā (Spica fixed at 180°00\'00")',
    comparisonOnly: true,
    pramana: PRAMANA.ADHUNIKA,
    description: 'Star-anchored sidereal zero placing Spica strictly at 180° Tulā.',
  },
  'pushya-paksha': {
    id: 'pushya-paksha',
    aliases: ['pushyapaksha'],
    label: 'Puṣya-Pakṣa (δ Cancri fixed at 106°00\'00")',
    comparisonOnly: true,
    pramana: PRAMANA.ADHUNIKA,
    description: 'Star-anchored sidereal zero placing δ Cancri at 16°00\'00" Karka.',
  },
  'fagan-bradley': {
    id: 'fagan-bradley',
    aliases: ['fagan', 'svp'],
    label: 'Fagan-Bradley (SVP 24°02\'31.36" at B1950 + IAU-2006)',
    comparisonOnly: true,
    pramana: PRAMANA.ADHUNIKA,
    description: 'Western sidereal Synetic Vernal Point comparison baseline.',
  },
  yukteswar: {
    id: 'yukteswar',
    aliases: ['yukteshwar'],
    label: 'Śrī Yukteśvara (499 CE epoch, 54"/yr)',
    comparisonOnly: true,
    pramana: PRAMANA.PADDHATI_MUHURTA,
    description: 'Swāmi Śrī Yukteśvara (Kaivalya-Darśanam) linear comparison baseline.',
  },
  'surya-siddhanta': {
    id: 'surya-siddhanta',
    aliases: ['ss-text', 'bija-text'],
    label: 'Sūrya-Siddhānta 3.9–12 Textual Libration (±27°)',
    comparisonOnly: true,
    pramana: PRAMANA.PATHA_SS,
    description: 'Textual trepidation (ayaṇa-calana) directly from yantra/udaya-bija.js textAyanamsha().',
  },
});

function resolveSchoolId(school = DEFAULT_AYANAMSA_SCHOOL) {
  const key = String(school || DEFAULT_AYANAMSA_SCHOOL).trim().toLowerCase();
  if (AYANAMSA_SCHOOLS[key]) return key;
  for (const [id, meta] of Object.entries(AYANAMSA_SCHOOLS)) {
    if (Array.isArray(meta.aliases) && meta.aliases.includes(key)) return id;
  }
  throw new Error(`Unknown ayanamsa school "${school}". Valid: ${Object.keys(AYANAMSA_SCHOOLS).join(', ')}`);
}

function computeSchoolDegRaw(schoolId, jd) {
  const tDays = daysOfJd(jd);
  switch (schoolId) {
    case 'udaya-bija':
      return udayaBija.ayanamsha(tDays);
    case 'lahiri': {
      const p = generalPrecessionLongitudeArcsec(jd) - generalPrecessionLongitudeArcsec(LAHIRI_ZERO_JD);
      return LAHIRI_ZERO_DEG + p / 3600;
    }
    case 'raman':
      return (((jd - RAMAN_ZERO_JD) / DAYS_PER_JULIAN_YEAR) * RAMAN_RATE_ARCSEC_YR) / 3600;
    case 'kp':
      return KP_ZERO_DEG + (((jd - KP_ZERO_JD) / DAYS_PER_JULIAN_YEAR) * KP_RATE_ARCSEC_YR) / 3600;
    case 'true-chitra':
      return (SPICA_J2000_LON_DEG + generalPrecessionLongitudeArcsec(jd) / 3600) - SPICA_ANCHOR_DEG;
    case 'pushya-paksha':
      return (PUSHYA_J2000_LON_DEG + generalPrecessionLongitudeArcsec(jd) / 3600) - PUSHYA_ANCHOR_DEG;
    case 'fagan-bradley': {
      const p = generalPrecessionLongitudeArcsec(jd) - generalPrecessionLongitudeArcsec(FAGAN_ZERO_JD);
      return FAGAN_ZERO_DEG + p / 3600;
    }
    case 'yukteswar':
      return (((jd - YUKTESWAR_ZERO_JD) / DAYS_PER_JULIAN_YEAR) * YUKTESWAR_RATE_ARCSEC_YR) / 3600;
    case 'surya-siddhanta':
      return udayaBija.textAyanamsha(tDays);
    default:
      throw new Error(`Unsupported ayanamsa school: ${schoolId}`);
  }
}

/**
 * Compute ayanāṃśa for a Julian Day and optional comparison school.
 * Canonical default is `'udaya-bija'` per Decisions D21/D23a/D23b.
 */
function getAyanamsa(jd, school = DEFAULT_AYANAMSA_SCHOOL) {
  const resolvedKey = resolveSchoolId(school);
  const meta = AYANAMSA_SCHOOLS[resolvedKey];
  const canonicalDeg = computeSchoolDegRaw(DEFAULT_AYANAMSA_SCHOOL, jd);
  const ayanamsaDeg = computeSchoolDegRaw(resolvedKey, jd);
  const deltaFromCanonicalDeg = ayanamsaDeg - canonicalDeg;
  const comparisonOnly = meta.comparisonOnly;

  return withD11(
    {
      jd,
      school: String(school || DEFAULT_AYANAMSA_SCHOOL),
      resolvedKey,
      label: meta.label,
      description: meta.description,
      ayanamsaDeg,
      dms: formatDms(ayanamsaDeg),
      canonicalDefault: DEFAULT_AYANAMSA_SCHOOL,
      canonicalAyanamsaDeg: canonicalDeg,
      deltaFromCanonicalDeg,
      deltaArcsec: Number((deltaFromCanonicalDeg * 3600).toFixed(3)),
      comparisonOnly,
      precessionRateArcsecYr:
        resolvedKey === 'raman'
          ? RAMAN_RATE_ARCSEC_YR
          : resolvedKey === 'kp'
            ? KP_RATE_ARCSEC_YR
            : resolvedKey === 'yukteswar'
              ? YUKTESWAR_RATE_ARCSEC_YR
              : iau2006PrecessionRateArcsecPerJulYr(jd),
      warning: comparisonOnly
        ? `COMPARISON-ONLY per Decisions D21/D23a/D23b: served canonical nirayana frame is udaya-bija. Graha places stay anchored in udaya-bija; only equinox-referenced values shift by ${deltaFromCanonicalDeg >= 0 ? '+' : ''}${(deltaFromCanonicalDeg * 3600).toFixed(2)}" under "${resolvedKey}".`
        : null,
    },
    meta.pramana
  );
}

/**
 * Evaluate all supported ayanāṃśa schools side-by-side against canonical `udaya-bija`.
 */
function compareAyanamsaSchools(jd) {
  const canonical = computeSchoolDegRaw(DEFAULT_AYANAMSA_SCHOOL, jd);
  const schools = {};
  for (const id of Object.keys(AYANAMSA_SCHOOLS)) {
    const val = computeSchoolDegRaw(id, jd);
    const delta = val - canonical;
    schools[id] = {
      id,
      label: AYANAMSA_SCHOOLS[id].label,
      comparisonOnly: AYANAMSA_SCHOOLS[id].comparisonOnly,
      ayanamsaDeg: val,
      dms: formatDms(val),
      deltaFromUdayaBijaDeg: delta,
      deltaArcsec: Number((delta * 3600).toFixed(3)),
      pramana: AYANAMSA_SCHOOLS[id].pramana,
    };
  }
  return withD11(
    {
      jd,
      canonicalDefault: DEFAULT_AYANAMSA_SCHOOL,
      canonicalAyanamsaDeg: canonical,
      d23Rule: 'Canonical graha positions use udaya-bija; alternative schools are diagnostic comparison overlays only.',
      schools,
    },
    PRAMANA.GANITA
  );
}

/**
 * Project canonical `udaya-bija` longitudes into a comparison ayanāṃśa frame without mutating inputs.
 */
function convertLongitudesForComparison({ canonicalLons, jd, school = 'lahiri' }) {
  const info = getAyanamsa(jd, school);
  const shift = info.canonicalAyanamsaDeg - info.ayanamsaDeg;
  const shifted = {};
  for (const [k, deg] of Object.entries(canonicalLons || {})) {
    shifted[k] = norm360(Number(deg) + shift);
  }
  return withD11(
    {
      jd,
      school: info.resolvedKey,
      comparisonOnly: info.comparisonOnly,
      shiftAppliedDeg: shift,
      warning: info.warning,
      longitudes: shifted,
    },
    info.pramana
  );
}

module.exports = {
  DEFAULT_AYANAMSA_SCHOOL,
  AYANAMSA_SCHOOLS,
  resolveSchoolId,
  generalPrecessionLongitudeArcsec,
  iau2006PrecessionRateArcsecPerJulYr,
  getAyanamsa,
  compareAyanamsaSchools,
  convertLongitudesForComparison,
};
