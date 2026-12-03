'use strict';
/**
 * ganita/amsha-format.js — Angular sexagesimal ladder (amsa -> kala -> vikala -> tatpara -> L5..L7)
 * paired with measured kernel p95 accuracy floors so precision past measurement is clearly marked.
 *
 * Pramana: गणित (exact base-60 decomposition) + आधुनिक / ऐतिहासिक (measured p95 floors).
 */

const PRAMANA = 'गणित (sexagesimal ladder & 21,600 kala-prana weld) + आधुनिक (measured kernel p95 honesty boundary)';

const AMSHA_MAX_DEPTH = 7;

const AMSHA_LEVEL_NAMES = Object.freeze([
  'aṃśa',   // L1 degree
  'kalā',   // L2 arcmin
  'vikalā', // L3 arcsec
  'tatpara',// L4
  'L5',     // unnamed beyond tatpara
  'L6',
  'L7',
]);

const AMSHA_LEVEL_SUFFIX = Object.freeze([
  '°', '′', '″', 'tp', 'L5', 'L6', 'L7',
]);

function isClassicalLevel(level) {
  return level >= 1 && level <= 4;
}

const KERNEL_P95_ARCSEC = Object.freeze({
  bija: Object.freeze({ surya: 0.48, candra: 0.92, budha: 1.52, shukra: 1.16, mangala: 1.03, guru: 0.24, shani: 0.24 }),
  siddhanta: Object.freeze({ surya: 21.13, candra: 65.92, budha: 12186.58, shukra: 3415.06, mangala: 9749.65, guru: 3611.25, shani: 7654.01 }),
  'kerala-max': Object.freeze({ surya: 18.44, candra: 30.06, budha: 127.48, shukra: 38.01, mangala: 53.7, guru: 38.59, shani: 26.92 }),
});

const MEASURED_P95_ARCSEC = KERNEL_P95_ARCSEC.bija;

function levelSizeDeg(level) {
  return Math.pow(60, -(level - 1));
}

function significantLevelFor(graha, kernel = 'bija') {
  if (!graha || !KERNEL_P95_ARCSEC[kernel]) return 0;
  const p95Arcsec = KERNEL_P95_ARCSEC[kernel][graha];
  if (p95Arcsec === undefined) return 0;
  const p95Deg = p95Arcsec / 3600;
  for (let level = 1; level <= AMSHA_MAX_DEPTH; level++) {
    if (levelSizeDeg(level) < p95Deg) return level - 1;
  }
  return AMSHA_MAX_DEPTH;
}

function amshaParts(deg, opts = {}) {
  const depth = Math.max(1, Math.min(opts.depth ?? AMSHA_MAX_DEPTH, AMSHA_MAX_DEPTH));
  if (!Number.isFinite(deg)) {
    throw new RangeError(`amshaParts: angle must be finite, got ${deg}.`);
  }
  const negative = deg < 0;
  let rem = Math.abs(deg);
  const degrees = Math.floor(rem);
  rem -= degrees;

  const sub = [];
  for (let i = 1; i < depth; i++) {
    rem *= 60;
    const unit = Math.min(59, Math.floor(rem + 1e-9));
    sub.push(unit);
    rem -= unit;
  }
  return {
    negative,
    degrees,
    sub,
    depth,
    significantTo: significantLevelFor(opts.graha, opts.kernel),
    graha: opts.graha,
  };
}

function formatAmsha(deg, opts = {}) {
  const parts = amshaParts(deg, { depth: opts.depth, graha: opts.graha, kernel: opts.kernel });
  const mark = opts.markSignificance ?? true;
  const cut = mark && parts.significantTo > 0 ? parts.significantTo : parts.depth;
  const tokens = [`${parts.degrees}${AMSHA_LEVEL_SUFFIX[0]}`];
  parts.sub.forEach((v, i) => tokens.push(`${v}${AMSHA_LEVEL_SUFFIX[i + 1]}`));
  const head = tokens.slice(0, cut).join(' ');
  const tail = tokens.slice(cut).join(' ');
  const sign = parts.negative ? '-' : '';
  return tail ? `${sign}${head} (${tail})` : `${sign}${head}`;
}

function fromAmsha(...levels) {
  if (levels.length === 0) return 0;
  if (levels.some((v) => !Number.isFinite(v))) {
    throw new RangeError('fromAmsha: every component must be finite.');
  }
  const signs = levels.filter((v) => v !== 0).map((v) => Math.sign(v));
  if (signs.length > 1 && signs.some((s) => s !== signs[0])) {
    throw new RangeError(`fromAmsha: mixed signs across levels [${levels.join(', ')}]`);
  }
  const negative = (signs[0] ?? 1) < 0;
  let v = 0;
  levels.forEach((u, i) => {
    v += Math.abs(u) * Math.pow(60, -i);
  });
  return negative ? -v : v;
}

const fromKala = (kala) => kala / 60;
const fromVikala = (vikala) => vikala / 3600;

const KALA_PER_CIRCLE = 21600;
const PRANA_PER_AHORATRA = 21600;
const PRANA_SEC_MEAN = 86400 / PRANA_PER_AHORATRA;
const SIDEREAL_DAY_SEC = 86164.0905;
const KALA_SEC_SIDEREAL = SIDEREAL_DAY_SEC / KALA_PER_CIRCLE;

function angleToSeconds(deg, reckoning = 'sidereal') {
  const perKala = reckoning === 'civil' ? PRANA_SEC_MEAN : KALA_SEC_SIDEREAL;
  return deg * 60 * perKala;
}

function secondsToAngle(sec, reckoning = 'sidereal') {
  const perKala = reckoning === 'civil' ? PRANA_SEC_MEAN : KALA_SEC_SIDEREAL;
  return sec / perKala / 60;
}

function motionInKalaPerDay(degPerDay) {
  return degPerDay * 60;
}

function amshaToDeg(parts) {
  let v = parts.degrees;
  parts.sub.forEach((u, i) => {
    v += u * Math.pow(60, -(i + 1));
  });
  return parts.negative ? -v : v;
}

function amshaRecord(deg, graha) {
  const parts = amshaParts(deg, { graha });
  const s = parts.significantTo;
  const note = s === 0
    ? 'No measured accuracy on file for this quantity — exact arithmetic only.'
    : `Exact sexagesimal arithmetic to L${parts.depth}. Measured p95 for ${graha} is ` +
      `${MEASURED_P95_ARCSEC[graha].toFixed(2)}" (bija kernel), so digits past ` +
      `${AMSHA_LEVEL_NAMES[s - 1]} (L${s}) are arithmetic rather than measurement.`;
  return {
    deg,
    formatted: formatAmsha(deg, { graha }),
    parts,
    significantTo: s,
    significantLevelName: s > 0 ? AMSHA_LEVEL_NAMES[s - 1] : '(none)',
    note,
  };
}

module.exports = Object.freeze({
  PRAMANA,
  AMSHA_MAX_DEPTH,
  AMSHA_LEVEL_NAMES,
  AMSHA_LEVEL_SUFFIX,
  isClassicalLevel,
  KERNEL_P95_ARCSEC,
  MEASURED_P95_ARCSEC,
  levelSizeDeg,
  significantLevelFor,
  amshaParts,
  formatAmsha,
  fromAmsha,
  fromKala,
  fromVikala,
  KALA_PER_CIRCLE,
  PRANA_PER_AHORATRA,
  PRANA_SEC_MEAN,
  SIDEREAL_DAY_SEC,
  KALA_SEC_SIDEREAL,
  angleToSeconds,
  secondsToAngle,
  motionInKalaPerDay,
  amshaToDeg,
  amshaRecord,
});
