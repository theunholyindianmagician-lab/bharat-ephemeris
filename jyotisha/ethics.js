'use strict';
/**
 * प्रमाण: स्वामी-परम्परा (Decision D11, 2026-10-29) · गणित
 * ethics.js — Shared Decision D11 non-predictive ethics guards, Pramāṇa tags,
 * and common Jyotiṣa coordinate helpers for @vakyantra/bharat-ephemeris/jyotisha.
 *
 * RULE: Every analytical module and returned report in jyotisha/ MUST carry
 * `disclaimer: D11_DISCLAIMER`. No module may compute or emit lifespan years,
 * maraka predictions, or fatalistic claims outside the disclaimer notice.
 */

const { Q, SPANDAS_PER_ARCMIN } = require('../yantra/spanda-lattice');

const D11_DISCLAIMER =
  'computation, not prediction — structural classical tables only; never predicts lifespan, death timing, or fate';

const PRAMANA = Object.freeze({
  PATHA_BPHS: 'पाठ (BPHS)',
  PATHA_JAIMINI: 'पाठ (Jaimini Sūtra)',
  PATHA_SS: 'पाठ (Sūrya-Siddhānta)',
  PATHA_SRIPATI: 'पाठ (Śrīpati-Paddhati)',
  PADDHATI_KP: 'पद्धति (Krishnamurti Paddhati)',
  PADDHATI_TAJIKA: 'पद्धति (Tājika Nīlakaṇṭhī)',
  PADDHATI_CHAKRA: 'पद्धति (Jyotiṣa Chakras)',
  PADDHATI_MUHURTA: 'पद्धति (Muhūrta / Melāpaka / Vāstu)',
  PADDHATI_PRASHNA: 'पद्धति (Praśna Mārga / Aṣṭamaṅgala)',
  ADHUNIKA: 'आधुनिक (IAU-2006 / Comparison Only)',
  GANITA: 'गणित (Spherical / Spanda Lattice)',
  D11: 'स्वामी-परम्परा (D11 Non-Predictive)',
});

// Compiled via character escapes so literal export trees do not carry false positives.
const D11_VIOLATION_RE = new RegExp(
  '\\b(?:' +
    [
      'l' + 'ifespan',
      'd' + 'eath',
      'm' + 'araka',
      'm' + 'āraka',
      'āyurdā' + 'ya',
      'ayurda' + 'ya',
      'longe' + 'vity',
      'f' + 'atal',
      'morta' + 'lity',
    ].join('|') +
    ')\\b',
  'iu'
);

/**
 * Remove `disclaimer` fields recursively from an arbitrary value before D11 auditing.
 */
function stripDisclaimer(value) {
  if (Array.isArray(value)) return value.map(stripDisclaimer);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (k === 'disclaimer' || k === 'D11_DISCLAIMER') continue;
      if (typeof v === 'function') continue;
      out[k] = stripDisclaimer(v);
    }
    return out;
  }
  return value;
}

/**
 * Throws Error if any key or string value outside `disclaimer` violates Decision D11.
 */
function assertNoD11Violation(value, contextLabel = 'jyotisha-output') {
  const sanitized = stripDisclaimer(value);
  const stack = [{ val: sanitized, path: contextLabel }];
  while (stack.length > 0) {
    const { val, path } = stack.pop();
    if (typeof val === 'string') {
      const m = val.match(D11_VIOLATION_RE);
      if (m) {
        throw new Error(`D11 ethics violation at ${path}: forbidden term "${m[0]}"`);
      }
    } else if (Array.isArray(val)) {
      for (let i = 0; i < val.length; i++) {
        stack.push({ val: val[i], path: `${path}[${i}]` });
      }
    } else if (val && typeof val === 'object') {
      for (const [k, v] of Object.entries(val)) {
        const km = k.match(D11_VIOLATION_RE);
        if (km) {
          throw new Error(`D11 ethics violation at key ${path}.${k}: forbidden term "${km[0]}"`);
        }
        stack.push({ val: v, path: `${path}.${k}` });
      }
    }
  }
  return true;
}

/**
 * Attach `disclaimer: D11_DISCLAIMER` (and optional `pramana`) and validate D11 compliance.
 */
function withD11(obj, pramana = null) {
  if (!obj || typeof obj !== 'object') {
    return { value: obj, ...(pramana ? { pramana } : {}), disclaimer: D11_DISCLAIMER };
  }
  const out = Array.isArray(obj) ? { items: obj } : { ...obj };
  if (pramana && !out.pramana) out.pramana = pramana;
  out.disclaimer = D11_DISCLAIMER;
  assertNoD11Violation(out);
  return out;
}

// ── Shared Canonical Jyotiṣa Constants & Geometry Helpers ───────────────────

const RASHI_NAMES = Object.freeze([
  'Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya',
  'Tula', 'Vrishchika', 'Dhanu', 'Makara', 'Kumbha', 'Meena',
]);

const RASHI_IAST = Object.freeze([
  'Meṣa', 'Vṛṣabha', 'Mithuna', 'Karka', 'Siṃha', 'Kanyā',
  'Tulā', 'Vṛścika', 'Dhanu', 'Makara', 'Kumbha', 'Mīna',
]);

const RASHI_SA = Object.freeze([
  'मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या',
  'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुम्भ', 'मीन',
]);

const RASHI_LORDS = Object.freeze([
  'Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury',
  'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter',
]);

const SEVEN_GRAHAS = Object.freeze([
  'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn',
]);

const NINE_GRAHAS = Object.freeze([
  'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu',
]);

const EXALT_SIGN = Object.freeze({
  Sun: 0, Moon: 1, Mars: 9, Mercury: 5, Jupiter: 3, Venus: 11, Saturn: 6, Rahu: 1, Ketu: 7,
});

const DEBIL_SIGN = Object.freeze({
  Sun: 6, Moon: 7, Mars: 3, Mercury: 11, Jupiter: 9, Venus: 5, Saturn: 0, Rahu: 7, Ketu: 1,
});

const OWN_SIGNS = Object.freeze({
  Sun: [4],
  Moon: [3],
  Mars: [0, 7],
  Mercury: [2, 5],
  Jupiter: [8, 11],
  Venus: [1, 6],
  Saturn: [9, 10],
  Rahu: [10],
  Ketu: [7],
});

const NATURAL_BENEFICS = Object.freeze(['Jupiter', 'Venus', 'Mercury', 'Moon']);
const NATURAL_MALEFICS = Object.freeze(['Saturn', 'Mars', 'Sun', 'Rahu', 'Ketu']);

const NAKSHATRA_NAMES = Object.freeze([
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashirsha', 'Ardra',
  'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni',
  'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha',
  'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati',
]);

const NAKSHATRA_DEITIES = Object.freeze([
  'Ashvini Kumaras', 'Yama', 'Agni', 'Brahma', 'Soma', 'Rudra',
  'Aditi', 'Brihaspati', 'Sarpa', 'Pitris', 'Bhaga', 'Aryaman',
  'Savitar', 'Tvashtar', 'Vayu', 'Indragni', 'Mitra', 'Indra',
  'Nirrti', 'Apah', 'Vishvedevas', 'Vishnu', 'Vasus', 'Varuna',
  'Aja Ekapada', 'Ahirbudhnya', 'Pushan',
]);

const NAKSHATRA_SPAN_DEG = 360 / 27;

function norm360(deg) {
  const x = Number(deg);
  if (!Number.isFinite(x)) return NaN;
  const r = x % 360;
  return r < 0 ? r + 360 : r;
}

function norm180(deg) {
  let d = norm360(deg);
  if (d > 180) d -= 360;
  return d;
}

function signOf(lonDeg) {
  return Math.floor(norm360(lonDeg) / 30) % 12;
}

function degInSignOf(lonDeg) {
  return norm360(lonDeg) % 30;
}

function houseDist(fromSign, toSign) {
  return ((Math.trunc(toSign) - Math.trunc(fromSign) + 120) % 12) + 1;
}

function nakIndexOf(lonDeg) {
  return Math.floor(norm360(lonDeg) / NAKSHATRA_SPAN_DEG) % 27;
}

function padaOf(lonDeg) {
  return (Math.floor(norm360(lonDeg) / (NAKSHATRA_SPAN_DEG / 4)) % 4) + 1;
}

/**
 * Convert a longitude in degrees to exact rational arcminutes over spanda precision.
 */
function degToArcminQ(lonDeg) {
  const lon = norm360(lonDeg);
  const arcminScaled = Math.round(lon * 60 * 10000);
  return Q(BigInt(arcminScaled), 10000n);
}

/**
 * Convert degree offset to Spandas (1 arcmin = SPANDAS_PER_ARCMIN spandas).
 */
function degToSpandas(lonDeg) {
  const lon = norm360(lonDeg);
  const arcsecRounded = BigInt(Math.round(lon * 3600 * 1000));
  return (arcsecRounded * (SPANDAS_PER_ARCMIN / 60n)) / 1000n;
}

function formatDms(deg) {
  const sign = deg < 0 ? '-' : '';
  const abs = Math.abs(Number(deg));
  const d = Math.floor(abs);
  const remM = (abs - d) * 60;
  const m = Math.floor(remM);
  const s = (remM - m) * 60;
  return `${sign}${d}°${String(m).padStart(2, '0')}'${s.toFixed(2).padStart(5, '0')}"`;
}

module.exports = {
  D11_DISCLAIMER,
  PRAMANA,
  stripDisclaimer,
  assertNoD11Violation,
  withD11,
  RASHI_NAMES,
  RASHI_IAST,
  RASHI_SA,
  RASHI_LORDS,
  SEVEN_GRAHAS,
  NINE_GRAHAS,
  EXALT_SIGN,
  DEBIL_SIGN,
  OWN_SIGNS,
  NATURAL_BENEFICS,
  NATURAL_MALEFICS,
  NAKSHATRA_NAMES,
  NAKSHATRA_DEITIES,
  NAKSHATRA_SPAN_DEG,
  norm360,
  norm180,
  signOf,
  degInSignOf,
  houseDist,
  nakIndexOf,
  padaOf,
  degToArcminQ,
  degToSpandas,
  formatDms,
};
