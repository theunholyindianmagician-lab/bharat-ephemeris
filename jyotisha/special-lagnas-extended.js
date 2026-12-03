'use strict';
/**
 * प्रमाण: पाठ (BPHS Ch. 3 & Ch. 5 · Uttara-Kālāmṛta · Bhrigu) · गणित
 * special-lagnas-extended.js — Extended Viśeṣa Lagnas & Upagrahas.
 *
 * Wraps `yantra/parashara-dasha-engine.js` (`computeParasharaSpecialLagnas` BL/HL/GL/Pranapada
 * and `computeParasharaUpagrahas` Dhūma..Upaketu) and adds:
 *   - Indu Lagna (BPHS 5.15 ray kalās)
 *   - Śrī Lagna (Moon nakṣatra elapsed fraction projected on Lagna)
 *   - Bhṛgu Bindu (Moon–Rāhu midpoint)
 *   - Dual-witness Prāṇapada Lagna (Pāṭha-A vs Commentary-B)
 *   - All 6 Kāla-velā Upagrahas: Gulika, Māṇḍī, Kāla, Mṛtyu, Yamaghaṇṭaka, Ardhaprahara
 *     anchored to sunrise/sunset via `yantra/udaya-bija.js` + `yantra/web.js`.
 */

const { daysOfJd, UJJAYINI_LAT_DEG, MERIDIAN_DEG } = require('../yantra/meridian');
const udayaBija = require('../yantra/udaya-bija');
const web = require('../yantra/web');
const {
  computeParasharaSpecialLagnas,
  computeParasharaUpagrahas,
} = require('../yantra/parashara-dasha-engine');
const {
  PRAMANA,
  withD11,
  RASHI_NAMES,
  RASHI_LORDS,
  NAKSHATRA_SPAN_DEG,
  norm360,
  signOf,
  degInSignOf,
  degToArcminQ,
} = require('./ethics');

// Indu Lagna Ray Kalās (BPHS 5.15): Sun=30, Moon=16, Mars=6, Mercury=8, Jupiter=10, Venus=12, Saturn=1
const INDU_RAY_KALAS = Object.freeze({
  Sun: 30,
  Moon: 16,
  Mars: 6,
  Mercury: 8,
  Jupiter: 10,
  Venus: 12,
  Saturn: 1,
});

// Classical weekday-lord cycle indices (Sun=0 .. Saturn=6)
const DAY_GRAHAS = Object.freeze([
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
]);

// Kala-vela presiding planets (6 Upagrahas)
const KALA_VELA_RULERS = Object.freeze({
  gulika: { ruler: 'Saturn', label: 'Gulika (start of Saturn part)' },
  mandi: { ruler: 'Saturn', label: 'Mandi (mid-ghati / culmination of Saturn part)' },
  kala: { ruler: 'Sun', label: 'Kala (Sun part)' },
  mrityu: { ruler: 'Mars', label: 'Mrityu (Mars part)' },
  yamaghantaka: { ruler: 'Jupiter', label: 'Yamaghantaka (Jupiter part)' },
  ardhaprahara: { ruler: 'Mercury', label: 'Ardhaprahara (Mercury part)' },
});

/**
 * Compute Indu Lagna (BPHS 5.15).
 */
function computeInduLagna({ lagnaLon, moonLon }) {
  const ninthFromLagna = (signOf(lagnaLon) + 8) % 12;
  const ninthFromMoon = (signOf(moonLon) + 8) % 12;
  const l9Lagna = RASHI_LORDS[ninthFromLagna];
  const l9Moon = RASHI_LORDS[ninthFromMoon];
  const totalKalas = (INDU_RAY_KALAS[l9Lagna] || 0) + (INDU_RAY_KALAS[l9Moon] || 0);
  const rem = totalKalas % 12 || 12;
  const induSign = (signOf(moonLon) + rem - 1) % 12;
  const induLon = induSign * 30 + degInSignOf(lagnaLon);

  return withD11(
    {
      name: 'Indu Lagna',
      ninthLordFromLagna: l9Lagna,
      ninthLordFromMoon: l9Moon,
      rayKalas: totalKalas,
      remainder: rem,
      rashiIndex: induSign,
      rashiName: RASHI_NAMES[induSign],
      longitudeDeg: norm360(induLon),
    },
    PRAMANA.PATHA_BPHS
  );
}

/**
 * Compute Śrī Lagna (Moon nakṣatra elapsed fraction * 360° added to Udaya Lagna).
 */
function computeSriLagna({ lagnaLon, moonLon }) {
  const m = norm360(moonLon);
  const fracInNak = (m % NAKSHATRA_SPAN_DEG) / NAKSHATRA_SPAN_DEG;
  const lon = norm360(norm360(lagnaLon) + fracInNak * 360);
  const s = signOf(lon);
  return withD11(
    {
      name: 'Sri Lagna',
      moonNakFraction: Number(fracInNak.toFixed(6)),
      longitudeDeg: lon,
      rashiIndex: s,
      rashiName: RASHI_NAMES[s],
      degInRashi: Number(degInSignOf(lon).toFixed(4)),
    },
    PRAMANA.PATHA_BPHS
  );
}

/**
 * Compute Bhṛgu Bindu (exact midpoint between Moon and Rahu).
 */
function computeBhriguBindu({ moonLon, rahuLon }) {
  const m = norm360(moonLon);
  const r = norm360(rahuLon);
  const arcHalf = m + norm360(r - m) / 2;
  const lon = norm360(arcHalf);
  const s = signOf(lon);
  return withD11(
    {
      name: 'Bhrigu Bindu',
      longitudeDeg: lon,
      rashiIndex: s,
      rashiName: RASHI_NAMES[s],
      degInRashi: Number(degInSignOf(lon).toFixed(4)),
    },
    PRAMANA.PADDHATI_MUHURTA
  );
}

/**
 * Compute Dual-Witness Prāṇapada Lagna (BPHS 3.71-74 / Ch. 5).
 * Witness A (standard BPHS): base offset by Sun's sign nature (Movable=Sun, Fixed=Sun+240°, Dual=Sun+120°) + vighatis * 2°.
 * Witness B (commentarial variant): base offset Movable=Sun+0°, Fixed=Sun+120° (or Sun+240° from Lagna), plus vighatis / 15 signs.
 */
function computePranapadaDualWitness({
  sunLonAtSunrise,
  sunLonAtBirth,
  ishtakalaHours,
  lagnaLon = null,
}) {
  const ishtHours = Number(ishtakalaHours ?? 0);
  const parasharaBase = computeParasharaSpecialLagnas(
    degToArcminQ(sunLonAtSunrise ?? sunLonAtBirth),
    ishtHours
  );
  const vighatis = ishtHours * 150;
  const advDeg = norm360((vighatis / 15) * 30);

  const sunB = norm360(sunLonAtBirth ?? sunLonAtSunrise);
  const sunSignB = signOf(sunB);
  const nat = sunSignB % 3;
  // Commentary witness B (alternating Fixed=9th->5th order, anchored to Lagna if provided)
  const anchorB = lagnaLon !== null && lagnaLon !== undefined ? norm360(lagnaLon) : sunB;
  const offsetB = nat === 0 ? 0 : nat === 1 ? 120 : 240;
  const witnessBLon = norm360(anchorB + offsetB + advDeg);

  return withD11(
    {
      ishtakalaHours: Number(ishtHours.toFixed(6)),
      vighatis: Number(vighatis.toFixed(3)),
      witnessA: {
        label: 'Patha-A (BPHS standard: Sun at sunrise + Chara/Sthira 9th/Dual 5th + vighati*2deg)',
        rashiIndex: parasharaBase.pranapadaLagna.rashiIndex,
        rashiName: RASHI_NAMES[parasharaBase.pranapadaLagna.rashiIndex],
        longitudeDeg: parasharaBase.pranapadaLagna.totalLongitudeDeg,
      },
      witnessB: {
        label: 'Commentary-B (Lagna/Sun anchor + 0/120/240 progression)',
        rashiIndex: signOf(witnessBLon),
        rashiName: RASHI_NAMES[signOf(witnessBLon)],
        longitudeDeg: Number(witnessBLon.toFixed(4)),
      },
      parasharaSpecialLagnas: parasharaBase,
    },
    PRAMANA.PATHA_BPHS
  );
}

/**
 * Determine 0-based part index (0..7) for a ruling Graha during day/night on weekday (Sun=0..Sat=6).
 * Daytime 8 parts start with weekday lord at part 0; Nighttime 8 parts start with 5th lord from weekday (weekday + 4) mod 7.
 */
function kalaVelaPartIndex(rulerGraha, weekday0Sun, isDay) {
  const targetIdx = DAY_GRAHAS.indexOf(rulerGraha);
  const startIdx = isDay ? weekday0Sun % 7 : (weekday0Sun + 4) % 7;
  return (targetIdx - startIdx + 7) % 7; // 0..6 (7th index is the 8th lordless part)
}

/**
 * Compute all 6 Kāla-velā Upagrahas (Gulika, Māṇḍī, Kāla, Mṛtyu, Yamaghaṇṭaka, Ardhaprahara)
 * plus the 5 mathematical Upagrahas (Dhūma..Upaketu) from `yantra/parashara-dasha-engine.js`.
 */
function computeKalaVelaUpagrahas({
  birthJd,
  sunriseJd,
  sunsetJd,
  nextSunriseJd,
  latDeg = UJJAYINI_LAT_DEG,
  lonEastDeg = MERIDIAN_DEG,
  weekday = null,
}) {
  let srJd = sunriseJd;
  let ssJd = sunsetJd;
  let nsrJd = nextSunriseJd;
  let wd = weekday;

  if (srJd === undefined || ssJd === undefined || nsrJd === undefined || wd === null) {
    const cd = web.civilDay(birthJd, latDeg, lonEastDeg);
    srJd = srJd ?? cd.sunriseJd;
    ssJd = ssJd ?? cd.sunsetJd;
    nsrJd = nsrJd ?? srJd + 1;
    if (wd === null || wd === undefined) {
      // JD 0 was Monday (-1 -> 1); standard weekday at noon: Math.floor(srJd + 1.5) % 7 with Sun=0
      const base = Math.floor(srJd + 0.5 + 1) % 7;
      // Wait: verify JD 2451545.0 (2000-01-01 12:00 UTC, Saturday=6): floor(2451545.0+1.5)%7 = 2451546%7 = 6!
      wd = Math.floor(srJd + 1.5) % 7;
      void base;
    }
  }

  const isDay = birthJd >= srJd && birthJd < ssJd;
  const spanStart = isDay ? srJd : ssJd;
  const spanEnd = isDay ? ssJd : nsrJd;
  const partLenDays = (spanEnd - spanStart) / 8;

  // Classic BPHS commentary Mandi ghati-offset fractions out of 30 ghatis of diurnal/nocturnal half
  const MANDI_DAY_FRAC = [26 / 30, 22 / 30, 18 / 30, 14 / 30, 10 / 30, 6 / 30, 2 / 30];
  const MANDI_NIGHT_FRAC = [10 / 30, 6 / 30, 2 / 30, 26 / 30, 22 / 30, 18 / 30, 14 / 30];

  const kalaVelas = {};
  for (const [key, meta] of Object.entries(KALA_VELA_RULERS)) {
    const partIdx = kalaVelaPartIndex(meta.ruler, wd, isDay);
    let momentJd;
    if (key === 'mandi') {
      // Distinguish Māṇḍī (traditional ghaṭī fraction / midpoint of Saturn's 1/8th part) from Gulika (start)
      const frac = isDay ? MANDI_DAY_FRAC[wd % 7] : MANDI_NIGHT_FRAC[wd % 7];
      momentJd = spanStart + frac * (spanEnd - spanStart);
    } else {
      // Standard start of the ruling planet's 1/8th part
      momentJd = spanStart + partIdx * partLenDays;
    }

    const rising = udayaBija.lagna(daysOfJd(momentJd), latDeg, lonEastDeg);
    const lon = norm360(rising.lagna);
    kalaVelas[key] = {
      key,
      label: meta.label,
      ruler: meta.ruler,
      partNumber1Based: partIdx + 1,
      momentJd,
      longitudeDeg: Number(lon.toFixed(4)),
      rashiIndex: signOf(lon),
      rashiName: RASHI_NAMES[signOf(lon)],
      degInRashi: Number(degInSignOf(lon).toFixed(4)),
    };
  }

  const birthGrahas = web.grahas(birthJd);
  const mathUpagrahas = computeParasharaUpagrahas(degToArcminQ(birthGrahas.sun.lon));

  return withD11(
    {
      birthJd,
      weekdaySunZero: wd,
      isDaytime: isDay,
      sunriseJd: srJd,
      sunsetJd: ssJd,
      kalaVelaUpagrahas: kalaVelas,
      mathematicalUpagrahas: mathUpagrahas,
    },
    PRAMANA.PATHA_BPHS
  );
}

/**
 * Convenience all-in-one bundle for Special Lagnas & Upagrahas at an epoch/location.
 */
function computeAllSpecialLagnasAndUpagrahas({
  birthJd,
  latDeg = UJJAYINI_LAT_DEG,
  lonEastDeg = MERIDIAN_DEG,
}) {
  const cd = web.civilDay(birthJd, latDeg, lonEastDeg);
  const sunAtSunrise = web.grahas(cd.sunriseJd).sun.lon;
  const g = web.grahas(birthJd);
  const l = web.lagna(birthJd, latDeg, lonEastDeg).lagna;
  const ishtakalaHours = (birthJd - cd.sunriseJd) * 24;

  return withD11(
    {
      birthJd,
      lagnaLon: l,
      induLagna: computeInduLagna({ lagnaLon: l, moonLon: g.moon.lon }),
      sriLagna: computeSriLagna({ lagnaLon: l, moonLon: g.moon.lon }),
      bhriguBindu: computeBhriguBindu({ moonLon: g.moon.lon, rahuLon: g.rahu.lon }),
      pranapadaDualWitness: computePranapadaDualWitness({
        sunLonAtSunrise: sunAtSunrise,
        sunLonAtBirth: g.sun.lon,
        ishtakalaHours,
        lagnaLon: l,
      }),
      upagrahas: computeKalaVelaUpagrahas({
        birthJd,
        sunriseJd: cd.sunriseJd,
        sunsetJd: cd.sunsetJd,
        nextSunriseJd: cd.sunriseJd + 1,
        latDeg,
        lonEastDeg,
      }),
    },
    PRAMANA.PATHA_BPHS
  );
}

module.exports = {
  INDU_RAY_KALAS,
  KALA_VELA_RULERS,
  computeInduLagna,
  computeSriLagna,
  computeBhriguBindu,
  computePranapadaDualWitness,
  computeKalaVelaUpagrahas,
  computeAllSpecialLagnasAndUpagrahas,
};
