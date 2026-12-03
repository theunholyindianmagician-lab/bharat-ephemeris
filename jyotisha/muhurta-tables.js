'use strict';
/**
 * प्रमाण: पद्धति (Muhūrta Cintāmaṇi · 30 Muhūrtas · Choghaḍiyā · Horā · Tārābala) · गणित (web.js)
 * muhurta-tables.js — Daily Electional Structure:
 *   - 15 Dina & 15 Rātri Muhūrtas (Abhijit day-8, Brahma night-14)
 *   - Parīkṣāyādh Gaṇḍānta (Nakṣatra, Tithi, Lagna junction spans)
 *   - 8-part Rāhukāla, Gulikakāla, Yamaghaṇṭa
 *   - 8-segment Day & Night Choghaḍiyā
 *   - 24 unequal sunrise-anchored Chaldean Horās backed by `yantra/web.js` `civilDay`
 *   - Tārābala integrating `yantra/patha/muhurta.js` and `yantra/purnanka-gochar-transits.js`
 */

const web = require('../yantra/web');
const { UJJAYINI_LAT_DEG, MERIDIAN_DEG } = require('../yantra/meridian');
const pathaMuhurta = require('../yantra/patha/muhurta');
const { computeTarabala } = require('../yantra/purnanka-gochar-transits');
const {
  PRAMANA,
  withD11,
  NAKSHATRA_NAMES,
  NAKSHATRA_SPAN_DEG,
  norm360,
  nakIndexOf,
} = require('./ethics');

const DAY_LORDS = Object.freeze(['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn']);
const CHALDEAN_HORA_ORDER = Object.freeze([
  'Sun', 'Venus', 'Mercury', 'Moon', 'Saturn', 'Jupiter', 'Mars',
]);

const DINA_MUHURTAS = Object.freeze([
  { index: 1, name: 'Rudra', quality: 'inauspicious' },
  { index: 2, name: 'Ahi', quality: 'inauspicious' },
  { index: 3, name: 'Mitra', quality: 'auspicious' },
  { index: 4, name: 'Pitri', quality: 'inauspicious' },
  { index: 5, name: 'Vasu', quality: 'auspicious' },
  { index: 6, name: 'Varaha', quality: 'auspicious' },
  { index: 7, name: 'Vishvedeva', quality: 'auspicious' },
  { index: 8, name: 'Abhijit (Vidhi)', quality: 'auspicious' },
  { index: 9, name: 'Satamukhi', quality: 'auspicious' },
  { index: 10, name: 'Puruhuta', quality: 'inauspicious' },
  { index: 11, name: 'Vahini', quality: 'inauspicious' },
  { index: 12, name: 'Naktankara', quality: 'inauspicious' },
  { index: 13, name: 'Varuna', quality: 'auspicious' },
  { index: 14, name: 'Aryaman', quality: 'auspicious' },
  { index: 15, name: 'Bhaga', quality: 'inauspicious' },
]);

const RATRI_MUHURTAS = Object.freeze([
  { index: 1, name: 'Girisha', quality: 'inauspicious' },
  { index: 2, name: 'Ajapada', quality: 'inauspicious' },
  { index: 3, name: 'Ahirbudhnya', quality: 'auspicious' },
  { index: 4, name: 'Pusha', quality: 'auspicious' },
  { index: 5, name: 'Ashvini', quality: 'auspicious' },
  { index: 6, name: 'Yama', quality: 'inauspicious' },
  { index: 7, name: 'Agni', quality: 'auspicious' },
  { index: 8, name: 'Vidhatri', quality: 'auspicious' },
  { index: 9, name: 'Chandra', quality: 'auspicious' },
  { index: 10, name: 'Aditi', quality: 'auspicious' },
  { index: 11, name: 'Jiva', quality: 'auspicious' },
  { index: 12, name: 'Vishnu', quality: 'auspicious' },
  { index: 13, name: 'Dyumadgadyuti', quality: 'auspicious' },
  { index: 14, name: 'Brahma Muhurta', quality: 'auspicious' },
  { index: 15, name: 'Samudra', quality: 'auspicious' },
]);

// 0-based part indices (out of 8) indexed by weekday (0=Sun..6=Sat)
const RAHUKALA_PARTS = Object.freeze([7, 1, 6, 4, 5, 3, 2]);
const GULIKA_PARTS = Object.freeze([6, 5, 4, 3, 2, 1, 0]);
const YAMAGHANDA_PARTS = Object.freeze([4, 3, 2, 1, 0, 6, 5]);

// Choghadiya metadata (strictly D11-safe descriptions; no death wording)
const CHOGHADIYA_META = Object.freeze({
  Amrita: { name: 'Amrita', quality: 'best', ruler: 'Moon', tone: 'ambrosial / auspicious' },
  Shubha: { name: 'Shubha', quality: 'good', ruler: 'Jupiter', tone: 'benign / constructive' },
  Labha:  { name: 'Labha',  quality: 'good', ruler: 'Mercury', tone: 'gainful / intellectual' },
  Chara:  { name: 'Chara',  quality: 'neutral-good', ruler: 'Venus', tone: 'mobile / travel' },
  Udvega: { name: 'Udvega', quality: 'caution', ruler: 'Sun', tone: 'agitated / official rush' },
  Roga:   { name: 'Roga',   quality: 'caution', ruler: 'Saturn', tone: 'strain / obstruction' },
  Kala:   { name: 'Kala',   quality: 'caution', ruler: 'Mars', tone: 'severe restraint window' },
});

const CHOGHADIYA_DAY_TABLE = Object.freeze([
  ['Udvega', 'Chara', 'Labha', 'Amrita', 'Kala', 'Shubha', 'Roga', 'Udvega'], // Sun
  ['Amrita', 'Kala', 'Shubha', 'Roga', 'Udvega', 'Chara', 'Labha', 'Amrita'], // Mon
  ['Roga', 'Udvega', 'Chara', 'Labha', 'Amrita', 'Kala', 'Shubha', 'Roga'],   // Tue
  ['Labha', 'Amrita', 'Kala', 'Shubha', 'Roga', 'Udvega', 'Chara', 'Labha'],  // Wed
  ['Shubha', 'Roga', 'Udvega', 'Chara', 'Labha', 'Amrita', 'Kala', 'Shubha'], // Thu
  ['Chara', 'Labha', 'Amrita', 'Kala', 'Shubha', 'Roga', 'Udvega', 'Chara'],  // Fri
  ['Kala', 'Shubha', 'Roga', 'Udvega', 'Chara', 'Labha', 'Amrita', 'Kala'],   // Sat
]);

const CHOGHADIYA_NIGHT_TABLE = Object.freeze([
  ['Shubha', 'Amrita', 'Chara', 'Roga', 'Kala', 'Labha', 'Udvega', 'Shubha'], // Sun
  ['Chara', 'Roga', 'Kala', 'Labha', 'Udvega', 'Shubha', 'Amrita', 'Chara'],  // Mon
  ['Kala', 'Labha', 'Udvega', 'Shubha', 'Amrita', 'Chara', 'Roga', 'Kala'],   // Tue
  ['Udvega', 'Shubha', 'Amrita', 'Chara', 'Roga', 'Kala', 'Labha', 'Udvega'], // Wed
  ['Amrita', 'Chara', 'Roga', 'Kala', 'Labha', 'Udvega', 'Shubha', 'Amrita'], // Thu
  ['Roga', 'Kala', 'Labha', 'Udvega', 'Shubha', 'Amrita', 'Chara', 'Roga'],   // Fri
  ['Labha', 'Udvega', 'Shubha', 'Amrita', 'Chara', 'Roga', 'Kala', 'Labha'],  // Sat
]);

function resolveDayWindow(jd, latDeg = UJJAYINI_LAT_DEG, lonEastDeg = MERIDIAN_DEG) {
  const cd = web.civilDay(jd, latDeg, lonEastDeg);
  const sunriseJd = cd.sunriseJd;
  const sunsetJd = cd.sunsetJd;
  const nextSunriseJd = sunriseJd + 1;
  const weekday = Math.floor(sunriseJd + 1.5) % 7;
  return { sunriseJd, sunsetJd, nextSunriseJd, weekday };
}

function muhurtaForMoment({ jd, latDeg = UJJAYINI_LAT_DEG, lonEastDeg = MERIDIAN_DEG }) {
  const { sunriseJd, sunsetJd, nextSunriseJd } = resolveDayWindow(jd, latDeg, lonEastDeg);
  const isDay = jd >= sunriseJd && jd < sunsetJd;
  const spanStart = isDay ? sunriseJd : sunsetJd;
  const spanEnd = isDay ? sunsetJd : nextSunriseJd;
  const slotLen = (spanEnd - spanStart) / 15;
  const idx = Math.max(0, Math.min(14, Math.floor((jd - spanStart) / slotLen)));
  const meta = isDay ? DINA_MUHURTAS[idx] : RATRI_MUHURTAS[idx];

  return withD11(
    {
      jd,
      isDaytime: isDay,
      muhurtaType: isDay ? 'Dina' : 'Ratri',
      slotIndex1Based: idx + 1,
      ...meta,
      startJd: spanStart + idx * slotLen,
      endJd: spanStart + (idx + 1) * slotLen,
    },
    PRAMANA.PADDHATI_MUHURTA
  );
}

/**
 * Parīkṣāyādh Gaṇḍānta checks across Nakṣatra (3 junctions), Tithi Sandhi, and Lagna Sandhi.
 */
function parikshayadhGandanta({
  moonLon,
  lagnaLon = null,
  tithiAngleDeg = null,
}) {
  const m = norm360(moonLon);
  const nakGandantaWindows = [
    { label: 'Revati–Ashwini', centerDeg: 0, startDeg: 356.6667, endDeg: 3.3333 },
    { label: 'Ashlesha–Magha', centerDeg: 120, startDeg: 116.6667, endDeg: 123.3333 },
    { label: 'Jyeshtha–Mula', centerDeg: 240, startDeg: 236.6667, endDeg: 243.3333 },
  ];
  const nakDist = (deg, center) => Math.abs(((norm360(deg - center) + 180) % 360) - 180);
  const nakHit = nakGandantaWindows.find((w) => nakDist(m, w.centerDeg) <= 3.3333334) || null;

  let lagnaHit = null;
  if (lagnaLon !== null && lagnaLon !== undefined) {
    const l = norm360(lagnaLon);
    lagnaHit = nakGandantaWindows.find((w) => nakDist(l, w.centerDeg) <= 0.5) || null;
  }

  let tithiHit = null;
  if (tithiAngleDeg !== null && tithiAngleDeg !== undefined) {
    const t = norm360(tithiAngleDeg);
    const mod12 = t % 12;
    const isSandhi = mod12 <= 0.8 || mod12 >= 11.2;
    if (isSandhi) {
      const idx = Math.floor(t / 12) + 1;
      tithiHit = { tithiApprox: idx, isPurnaPratipadaSandhi: [5, 10, 15, 20, 25, 30].includes(idx) };
    }
  }

  return withD11(
    {
      moonNakshatra: NAKSHATRA_NAMES[nakIndexOf(m)],
      nakshatraGandanta: Boolean(nakHit),
      nakshatraGandantaDetail: nakHit,
      lagnaGandanta: Boolean(lagnaHit),
      lagnaGandantaDetail: lagnaHit,
      tithiSandhi: Boolean(tithiHit),
      tithiSandhiDetail: tithiHit,
      anyGandantaActive: Boolean(nakHit || lagnaHit || tithiHit),
    },
    PRAMANA.PADDHATI_MUHURTA
  );
}

/**
 * 8-part Rāhukāla, Gulikakāla & Yamaghaṇṭa spans for day at `(jd, latDeg, lonEastDeg)`.
 */
function sadhayahKalaKhandas({ jd, latDeg = UJJAYINI_LAT_DEG, lonEastDeg = MERIDIAN_DEG }) {
  const { sunriseJd, sunsetJd, weekday } = resolveDayWindow(jd, latDeg, lonEastDeg);
  const partLen = (sunsetJd - sunriseJd) / 8;

  const spanOf = (partIdx0) => ({
    partNumber1Based: partIdx0 + 1,
    startJd: sunriseJd + partIdx0 * partLen,
    endJd: sunriseJd + (partIdx0 + 1) * partLen,
  });

  const rahukala = spanOf(RAHUKALA_PARTS[weekday]);
  const gulikakala = spanOf(GULIKA_PARTS[weekday]);
  const yamaghanda = spanOf(YAMAGHANDA_PARTS[weekday]);

  return withD11(
    {
      weekday,
      dayLord: DAY_LORDS[weekday],
      sunriseJd,
      sunsetJd,
      rahukala,
      gulikakala,
      yamaghanda,
      activeAtMoment: {
        rahukala: jd >= rahukala.startJd && jd < rahukala.endJd,
        gulikakala: jd >= gulikakala.startJd && jd < gulikakala.endJd,
        yamaghanda: jd >= yamaghanda.startJd && jd < yamaghanda.endJd,
      },
    },
    PRAMANA.PADDHATI_MUHURTA
  );
}

/**
 * Day & Night Choghaḍiyā windows anchored on sunrise/sunset.
 */
function choghadiyaForDay({ jd, latDeg = UJJAYINI_LAT_DEG, lonEastDeg = MERIDIAN_DEG }) {
  const { sunriseJd, sunsetJd, nextSunriseJd, weekday } = resolveDayWindow(jd, latDeg, lonEastDeg);
  const dayLen = (sunsetJd - sunriseJd) / 8;
  const nightLen = (nextSunriseJd - sunsetJd) / 8;

  const daySlots = CHOGHADIYA_DAY_TABLE[weekday].map((name, i) => ({
    slot: i + 1,
    period: 'day',
    ...CHOGHADIYA_META[name],
    startJd: sunriseJd + i * dayLen,
    endJd: sunriseJd + (i + 1) * dayLen,
  }));

  const nightSlots = CHOGHADIYA_NIGHT_TABLE[weekday].map((name, i) => ({
    slot: i + 1,
    period: 'night',
    ...CHOGHADIYA_META[name],
    startJd: sunsetJd + i * nightLen,
    endJd: sunsetJd + (i + 1) * nightLen,
  }));

  const allSlots = [...daySlots, ...nightSlots];
  const current = allSlots.find((s) => jd >= s.startJd && jd < s.endJd) || daySlots[0];

  return withD11(
    {
      weekday,
      dayLord: DAY_LORDS[weekday],
      current,
      daySlots,
      nightSlots,
    },
    PRAMANA.PADDHATI_MUHURTA
  );
}

/**
 * 24 unequal sunrise-anchored Chaldean Horās via `yantra/web.js` `civilDay`.
 */
function horasForDay({ jd, latDeg = UJJAYINI_LAT_DEG, lonEastDeg = MERIDIAN_DEG }) {
  const { sunriseJd, sunsetJd, nextSunriseJd, weekday } = resolveDayWindow(jd, latDeg, lonEastDeg);
  const dayLen = (sunsetJd - sunriseJd) / 12;
  const nightLen = (nextSunriseJd - sunsetJd) / 12;
  const startOrderIdx = CHALDEAN_HORA_ORDER.indexOf(DAY_LORDS[weekday]);

  const horas = [];
  for (let h = 0; h < 24; h++) {
    const isDay = h < 12;
    const startJd = isDay ? sunriseJd + h * dayLen : sunsetJd + (h - 12) * nightLen;
    const endJd = isDay ? startJd + dayLen : startJd + nightLen;
    horas.push({
      horaNumber: h + 1,
      period: isDay ? 'day' : 'night',
      lord: CHALDEAN_HORA_ORDER[(startOrderIdx + h) % 7],
      startJd,
      endJd,
    });
  }
  const currentHora = horas.find((x) => jd >= x.startJd && jd < x.endJd) || horas[0];

  return withD11(
    {
      weekday,
      dayLord: DAY_LORDS[weekday],
      currentHora,
      horas,
    },
    PRAMANA.PADDHATI_MUHURTA
  );
}

function sadhayahTarabala(janmaNak0, transitNak0) {
  const core = computeTarabala(janmaNak0, transitNak0);
  const patha = pathaMuhurta.tara(janmaNak0 + 1, transitNak0 + 1);
  return withD11({ ...core, pathaTara: patha }, PRAMANA.PATHA_SS);
}

module.exports = {
  DINA_MUHURTAS,
  RATRI_MUHURTAS,
  RAHUKALA_PARTS,
  GULIKA_PARTS,
  YAMAGHANDA_PARTS,
  CHOGHADIYA_META,
  CHOGHADIYA_DAY_TABLE,
  CHOGHADIYA_NIGHT_TABLE,
  CHALDEAN_HORA_ORDER,
  muhurtaForMoment,
  parikshayadhGandanta,
  sadhayahKalaKhandas,
  choghadiyaForDay,
  horasForDay,
  sadhayahTarabala,
  pathaMuhurta,
};
