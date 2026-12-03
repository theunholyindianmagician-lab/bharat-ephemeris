'use strict';
/**
 * ganita/numerology.js — Anka-shastra (mulanka, bhagyanka, namanka, Z/9Z Psi-cycle,
 * graha correspondences, and 9x9 mitra/sama/satru compatibility matrix).
 *
 * Pramana: गणित (Z/9Z modular arithmetic) + दर्शन (classical correspondence tables; D11 no predictions).
 */

const PRAMANA = 'गणित (mod-9 / Z/9Z Psi-cycle arithmetic) + दर्शन (ankashastra correspondences, never prediction)';

const PSI_CYCLE = Object.freeze([1, 2, 4, 8, 7, 5]);
const PSI_PERIOD = PSI_CYCLE.length;
const PSI_NORMALISED = Object.freeze(PSI_CYCLE.map((v) => v / 9));

function psiSample(t) {
  const phase = ((t % 1) + 1) % 1;
  const index = Math.floor(phase * PSI_PERIOD) % PSI_PERIOD;
  return PSI_CYCLE[index];
}

function digitRoot(n) {
  if (!Number.isFinite(n) || !Number.isInteger(n)) {
    throw new Error('numerology/digitRoot: integer required');
  }
  const a = Math.abs(n);
  if (a === 0) return 9;
  const r = a % 9;
  return r === 0 ? 9 : r;
}

function digitSum(n) {
  let x = Math.abs(Math.trunc(n));
  let s = 0;
  while (x > 0) {
    s += x % 10;
    x = Math.floor(x / 10);
  }
  return s;
}

function mulanka(birthDay) {
  if (!Number.isInteger(birthDay) || birthDay < 1 || birthDay > 31) {
    throw new Error('numerology/mulanka: birthDay must be integer in 1..31');
  }
  return digitRoot(birthDay);
}

function bhagyanka(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new Error('numerology/bhagyanka: valid Date required');
  }
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + 1;
  const d = date.getUTCDate();
  return digitRoot(digitSum(y) + digitSum(m) + digitSum(d));
}

function namanka(name) {
  if (typeof name !== 'string') {
    throw new Error('numerology/namanka: name must be a string');
  }
  let sum = 0;
  for (const ch of name.toUpperCase()) {
    const code = ch.charCodeAt(0) - 64;
    if (code >= 1 && code <= 26) {
      sum += ((code - 1) % 9) + 1;
    }
  }
  return sum === 0 ? 1 : digitRoot(sum);
}

const ANKA_GRAHA = Object.freeze([
  Object.freeze({ anka: 0, grahaSa: '-', grahaIast: '-', grahaEn: '-', archetype: '-', luckyDay: '-', luckyColour: '-', gemstone: '-', direction: '-' }),
  Object.freeze({ anka: 1, grahaSa: 'सूर्य', grahaIast: 'Sūrya', grahaEn: 'Sun', archetype: 'Leadership · fame · will', luckyDay: 'Sunday (Ravivāra)', luckyColour: 'Gold / saffron', gemstone: 'Ruby (māṇikya)', direction: 'East' }),
  Object.freeze({ anka: 2, grahaSa: 'चन्द्र', grahaIast: 'Candra', grahaEn: 'Moon', archetype: 'Emotion · intuition · receptivity', luckyDay: 'Monday (Somavāra)', luckyColour: 'Silver / pearl-white', gemstone: 'Pearl (muktā)', direction: 'North-West' }),
  Object.freeze({ anka: 3, grahaSa: 'गुरु', grahaIast: 'Guru', grahaEn: 'Jupiter', archetype: 'Wisdom · expansion · dharma', luckyDay: 'Thursday (Guruvāra)', luckyColour: 'Yellow / golden-amber', gemstone: 'Yellow sapphire (puṣparāga)', direction: 'North-East' }),
  Object.freeze({ anka: 4, grahaSa: 'राहु', grahaIast: 'Rāhu', grahaEn: 'Rāhu', archetype: 'Innovation · restlessness · paradox', luckyDay: 'Saturday (Śanivāra) - secondary', luckyColour: 'Blue-grey / smoky', gemstone: 'Gomedha (hessonite)', direction: 'South-West' }),
  Object.freeze({ anka: 5, grahaSa: 'बुध', grahaIast: 'Budha', grahaEn: 'Mercury', archetype: 'Communication · agility · intellect', luckyDay: 'Wednesday (Budhavāra)', luckyColour: 'Green / pale-jade', gemstone: 'Emerald (marakata)', direction: 'North' }),
  Object.freeze({ anka: 6, grahaSa: 'शुक्र', grahaIast: 'Śukra', grahaEn: 'Venus', archetype: 'Beauty · harmony · refinement', luckyDay: 'Friday (Śukravāra)', luckyColour: 'White / pastel-rose', gemstone: 'Diamond (vajra)', direction: 'South-East' }),
  Object.freeze({ anka: 7, grahaSa: 'केतु', grahaIast: 'Ketu', grahaEn: 'Ketu', archetype: 'Contemplation · solitude · jñāna', luckyDay: 'Tuesday (Maṅgalavāra) - secondary', luckyColour: 'Multicolour / iridescent', gemstone: "Cat's eye (vaiḍūrya)", direction: 'Centre / Urdhva' }),
  Object.freeze({ anka: 8, grahaSa: 'शनि', grahaIast: 'Śani', grahaEn: 'Saturn', archetype: 'Discipline · structure · endurance', luckyDay: 'Saturday (Śanivāra)', luckyColour: 'Dark blue / black', gemstone: 'Blue sapphire (nīlamaṇi)', direction: 'West' }),
  Object.freeze({ anka: 9, grahaSa: 'मङ्गल', grahaIast: 'Maṅgala', grahaEn: 'Mars', archetype: 'Energy · action · valour', luckyDay: 'Tuesday (Maṅgalavāra)', luckyColour: 'Red / coral-orange', gemstone: 'Red coral (pravāla)', direction: 'South' }),
]);

function grahaForAnka(anka) {
  if (anka < 1 || anka > 9 || !Number.isInteger(anka)) return ANKA_GRAHA[0];
  return ANKA_GRAHA[anka];
}

const _F = 'mitra';
const _N = 'sama';
const _E = 'śatru';
const ANKA_COMPATIBILITY = Object.freeze([
  [_N, _N, _N, _N, _N, _N, _N, _N, _N, _N],
  [_N, _F, _F, _F, _F, _N, _E, _N, _E, _F],
  [_N, _F, _F, _N, _F, _N, _N, _F, _E, _N],
  [_N, _F, _N, _F, _N, _F, _E, _F, _N, _F],
  [_N, _F, _F, _N, _F, _N, _N, _E, _F, _N],
  [_N, _N, _N, _F, _N, _F, _F, _N, _F, _E],
  [_N, _E, _N, _E, _N, _F, _F, _N, _F, _N],
  [_N, _N, _F, _F, _E, _N, _N, _F, _N, _F],
  [_N, _E, _E, _N, _F, _F, _F, _N, _F, _E],
  [_N, _F, _N, _F, _N, _E, _N, _F, _E, _F],
].map((row) => Object.freeze(row)));

function compatibility(a, b) {
  const ai = a >= 1 && a <= 9 ? a : 0;
  const bi = b >= 1 && b <= 9 ? b : 0;
  return ANKA_COMPATIBILITY[ai][bi];
}

function computeNumerology(input) {
  const birthDate = input.birthDate instanceof Date ? input.birthDate : new Date(input.birthDate);
  const mul = mulanka(birthDate.getUTCDate());
  const bhag = bhagyanka(birthDate);
  const innerHarmony = compatibility(mul, bhag);
  const namankaVal = input.name && String(input.name).trim().length > 0 ? namanka(input.name) : undefined;
  return {
    mulanka: mul,
    mulankaGraha: grahaForAnka(mul),
    bhagyanka: bhag,
    bhagyankaGraha: grahaForAnka(bhag),
    namanka: namankaVal,
    namankaGraha: namankaVal ? grahaForAnka(namankaVal) : undefined,
    innerHarmony,
    substrateLink: {
      psiCycle: PSI_CYCLE,
      note: 'mulanka digit-root operates mod 9 identically to Psi(n) = 2^n mod 9 [1, 2, 4, 8, 7, 5].',
    },
    pramana: PRAMANA,
  };
}

function psiPositionOf(anka) {
  const i = PSI_CYCLE.indexOf(anka);
  return i === -1 ? null : i;
}

const NUMEROLOGY_STAMP =
  'anka-shastra · Brhat-Samhita 52 + Cheiro 1926 · mulanka === Psi(n) === digit-root in Z/9Z';

module.exports = Object.freeze({
  PRAMANA,
  PSI_CYCLE,
  PSI_PERIOD,
  PSI_NORMALISED,
  PSI_CYCLE_CROSSREF: PSI_CYCLE,
  psiSample,
  digitRoot,
  digitSum,
  mulanka,
  bhagyanka,
  namanka,
  ANKA_GRAHA,
  grahaForAnka,
  ANKA_COMPATIBILITY,
  compatibility,
  computeNumerology,
  psiPositionOf,
  NUMEROLOGY_STAMP,
});
