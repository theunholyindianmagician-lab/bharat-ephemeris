'use strict';
/**
 * samvatsara.js — 60-year Bārhaspatya (Jovian) cycle and Caitra / Meṣa / Karka /
 * Makara / Kārttika saṃvatsara boundary calculations built natively on yantra/web.js
 * and yantra/patha/ss-graha.js.
 *
 * प्रमाण: पाठ (SS 1.55 Jovian cycle, SS 14.3 / 14.9–10 saura saṅkrānti & ayana,
 * SS 14.15–18 lunar month & sunrise-to-sunrise civil day) · गणित.
 */

const W = require('../web.js');
const SG = require('./ss-graha.js');
const S = require('./sphuta.js');
const P = require('./panchanga.js');
const K = require('./kala-dvara.js');
const M = require('../meridian.js');
const VS = require('../vedic-siddhanta-engine');

const DEFAULT_SITE = Object.freeze({ latitude: M.UJJAYINI_LAT_DEG, deshantara: 0 });
const KALI_SHAKA = 3179;
const KALI_VIKRAMA = -57;

function calendarOfTier(tier = 'bija') {
  if (tier === 'patha') return P;
  if (tier === 'bija') return W.calendar;
  throw new RangeError(`samvatsara: unknown tier "${tier}" (use "bija" or "patha")`);
}

function toKaliDay(input) {
  if (typeof input === 'bigint') return input;
  if (typeof input === 'number' && Number.isFinite(input)) return input;
  if (input && typeof input === 'object' && Number.isInteger(input.year)) {
    return K.kaliDayFromCivil({ calendar: input.calendar || 'gregorian', year: input.year, month: input.month, day: input.day });
  }
  throw new TypeError('samvatsara: expected Kali days (number/bigint) or { year, month, day }');
}

function floorDiv(a, b) {
  const q = a / b;
  return a % b !== 0n && (a < 0n) !== (b < 0n) ? q - 1n : q;
}

/** SS 1.55 60-year Bārhaspatya saṃvatsara and its next transition instant. */
function jovianSamvatsara(aharganaOrDate, opts = {}) {
  const days = toKaliDay(aharganaOrDate);
  const s = SG.samvatsara(days, opts);
  const nextDays = SG.samvatsaraChangeAfter(days);
  const nextCivil = K.civilFromKaliDay(Math.floor(nextDays), 'gregorian');
  return Object.freeze({
    ...s,
    nameSa: VS.SAMVATSARA_NAMES[s.prabhavaIndex],
    nextChangeDays: nextDays,
    nextChangeCivil: nextCivil,
    pramana: 'पाठ SS 1.55 + गणित',
  });
}

function findSankrantiInYear(cal, year, rashiIndex) {
  const t1 = K.kaliDayFromCivil({ calendar: 'gregorian', year, month: 1, day: 1 }) - 2;
  const t2 = K.kaliDayFromCivil({ calendar: 'gregorian', year: year + 1, month: 1, day: 1 }) + 2;
  const list = cal.sankrantisBetween(t1, t2);
  const hit = list.find((s) => s.index === rashiIndex);
  if (!hit) return null;
  return hit;
}

function pratipadaAfterNewMoon(cal, newMoonDays, site) {
  const startDay = Math.floor(newMoonDays + site.deshantara / 360);
  for (let N = startDay - 1; N <= startDay + 3; N++) {
    const rise = cal.sunrise(N, site);
    if (rise !== null && rise > newMoonDays) {
      return {
        N,
        sunrise: rise,
        civil: K.civilFromKaliDay(N, 'gregorian'),
        vara: K.varaOfKaliDay(N),
      };
    }
  }
  const N = startDay + 1;
  return { N, sunrise: null, civil: K.civilFromKaliDay(N, 'gregorian'), vara: K.varaOfKaliDay(N) };
}

function solarSamvatsaraBoundary(year, rashiIndex, label, opts = {}) {
  const tier = opts.tier || 'bija';
  const site = opts.site || DEFAULT_SITE;
  const cal = calendarOfTier(tier);
  const s = findSankrantiInYear(cal, year, rashiIndex);
  if (!s) return null;
  const d0 = Math.floor(s.at + site.deshantara / 360);
  const day = cal.civilDayOf(s.at, site);
  return Object.freeze({
    kind: label,
    tier,
    rashiIndex,
    rashi: cal.RASHI[rashiIndex],
    sankrantiDays: s.at,
    civilDayNumber: Number.isInteger(day.N) ? day.N : d0,
    civil: K.civilFromKaliDay(Number.isInteger(day.N) ? day.N : d0, 'gregorian'),
    sunrise: day.sunrise,
    vara: day.vara,
    pramana: 'पाठ SS 14.3, 14.9–10 + गणित',
  });
}

function lunarSamvatsaraBoundary(year, sankrantiRashiIndex, kind, opts = {}) {
  const tier = opts.tier || 'bija';
  const site = opts.site || DEFAULT_SITE;
  const cal = calendarOfTier(tier);
  const s = findSankrantiInYear(cal, year, sankrantiRashiIndex);
  if (!s) return null;
  const nm = cal.syzygyNear(s.at, 0, -1);
  let month = cal.lunarMonth(nm + 0.25);
  let adhikaPreceded = null;
  if (month.adhika) {
    adhikaPreceded = {
      name: month.name,
      newMoonDays: month.start,
      pratipada: pratipadaAfterNewMoon(cal, month.start, site),
    };
    month = cal.lunarMonth(month.end + 0.25);
  }
  const pratipada = pratipadaAfterNewMoon(cal, month.start, site);
  const kaliGata = Number(floorDiv(BigInt(pratipada.N) * S.REV.sun, S.YUGA_DAYS));
  return Object.freeze({
    kind,
    tier,
    month: month.name,
    adhikaPreceded,
    newMoonDays: month.start,
    sankrantiDays: s.at,
    civilDayNumber: pratipada.N,
    civil: pratipada.civil,
    sunrise: pratipada.sunrise,
    vara: pratipada.vara,
    kaliGata,
    saka: kaliGata - KALI_SHAKA,
    vikrama: kaliGata - KALI_VIKRAMA,
    pramana: 'पाठ SS 14.3, 14.15–18 + गणित',
  });
}

/** Caitrādi New Year (Amānta Caitra Śukla Pratipadā, holding or opening the Meṣa saṅkrānti lunation). */
function caitraSamvatsaraBoundary(year, opts = {}) {
  return lunarSamvatsaraBoundary(year, 0, 'caitra', opts);
}

/** Kārttikādi New Year (Amānta Kārttika Śukla Pratipadā, day after Dīpāvalī amāvasyā). */
function karttikaSamvatsaraBoundary(year, opts = {}) {
  return lunarSamvatsaraBoundary(year, 7, 'karttika', opts);
}

/** Meṣādi Saura New Year (true Sun entering Meṣa 0°). */
function meshaSamvatsaraBoundary(year, opts = {}) {
  return solarSamvatsaraBoundary(year, 0, 'mesha', opts);
}

/** Karka Saṅkrānti boundary (true Sun entering Karka 90°, Dakṣiṇāyana start). */
function karkaSamvatsaraBoundary(year, opts = {}) {
  return solarSamvatsaraBoundary(year, 3, 'karka', opts);
}

/** Makara Saṅkrānti boundary (true Sun entering Makara 270°, Uttarāyaṇa start). */
function makaraSamvatsaraBoundary(year, opts = {}) {
  return solarSamvatsaraBoundary(year, 9, 'makara', opts);
}

/** All Samvatsara boundaries and 60-year Jovian year state for a Gregorian year. */
function samvatsaraBoundariesForYear(year, opts = {}) {
  const caitra = caitraSamvatsaraBoundary(year, opts);
  const jovian = caitra ? jovianSamvatsara(caitra.civilDayNumber, opts) : null;
  return Object.freeze({
    year,
    tier: opts.tier || 'bija',
    jovian,
    caitra,
    mesha: meshaSamvatsaraBoundary(year, opts),
    karka: karkaSamvatsaraBoundary(year, opts),
    makara: makaraSamvatsaraBoundary(year, opts),
    karttika: karttikaSamvatsaraBoundary(year, opts),
    pramana: 'पाठ SS 1.55, 14.3, 14.9–18 + गणित (built natively on yantra/web.js & ss-graha.js)',
  });
}

module.exports = Object.freeze({
  SAMVATSARA_LIST: SG.SAMVATSARA,
  SAMVATSARA_NAMES_SA: VS.SAMVATSARA_NAMES,
  DEFAULT_SITE,
  jovianSamvatsara,
  caitraSamvatsaraBoundary,
  meshaSamvatsaraBoundary,
  karkaSamvatsaraBoundary,
  makaraSamvatsaraBoundary,
  karttikaSamvatsaraBoundary,
  samvatsaraBoundariesForYear,
});
