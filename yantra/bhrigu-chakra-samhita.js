'use strict';
/**
 * bhrigu-chakra-samhita.js — Bhṛgu Chakra Paddhati (BCP), Bhṛgu Bindu & Prāṇa-Zodiac Mathematics
 *
 * Implements the core time rhythms of the Bhṛgu Saṃhitā and Bhṛgu Nādī traditions:
 * 1. Bhṛgu Chakra Paddhati (BCP):
 *    - 120-year lifespan progression (10 cycles of 12 years)
 *    - Year Ruler, Month Sub-Chakra, and Day Micro-Cycle
 * 2. Bhṛgu Bindu (The Point of Karmic Destiny):
 *    - Exact midpoint between Moon and Rāhu on the shortest celestial arc
 * 3. Bhṛgu Prāṇa-Zodiac Equivalence:
 *    - 21,600 Breaths per Civil Day = 21,600 Arcminutes in the Zodiac
 *    - 1 Human Respiration (4 seconds) = Exactly 1 Arcminute of the Cosmic Wheel!
 */

const { Rational, Q, N_SPANDAS } = require('./spanda-lattice');

// ── 1. The 12 Houses (Bhāvas) and their Bhṛgu Significations ─────────────────
const BHRIGU_BHAVAS = [
  { house: 1,  name: 'Tanu Bhāva',    karaka: 'Sun',     signification: 'Self, Physical Vitality, Head, Character, Birth' },
  { house: 2,  name: 'Dhana Bhāva',   karaka: 'Jupiter', signification: 'Wealth, Family, Speech, Food, Right Eye' },
  { house: 3,  name: 'Bhrātṛ Bhāva',  karaka: 'Mars',    signification: 'Siblings, Courage, Writing, Hands, Short Journeys' },
  { house: 4,  name: 'Sukha Bhāva',   karaka: 'Moon',    signification: 'Mother, Home, Vehicles, Heart, Inner Peace' },
  { house: 5,  name: 'Putra Bhāva',   karaka: 'Jupiter', signification: 'Children, Intellect, Past Karma, Mantras, Romance' },
  { house: 6,  name: 'Ripu Bhāva',    karaka: 'Mars',    signification: 'Enemies, Debts, Disease, Litigation, Service' },
  { house: 7,  name: 'Kalatra Bhāva', karaka: 'Venus',   signification: 'Spouse, Partnerships, Trade, Foreign Travel' },
  { house: 8,  name: 'Āyur Bhāva',    karaka: 'Saturn',  signification: 'Longevity, Occult, Sudden Transformation, Inheritance' },
  { house: 9,  name: 'Dharma Bhāva',  karaka: 'Jupiter', signification: 'Father, Guru, Higher Truth, Pilgrimages, Fortune' },
  { house: 10, name: 'Karma Bhāva',   karaka: 'Mercury', signification: 'Profession, Status, Authority, Fame, Father\'s Legacy' },
  { house: 11, name: 'Lābha Bhāva',   karaka: 'Jupiter', signification: 'Gains, Aspirations, Eldest Sibling, Social Network' },
  { house: 12, name: 'Vyaya Bhāva',   karaka: 'Saturn',  signification: 'Losses, Liberation (Moksha), Foreign Lands, Sleep' },
];

/**
 * Computes the active Bhṛgu Chakra Paddhati (BCP) house, sub-month house, and transit ruler.
 * @param {number} ageYears - Age of native (e.g. 28.5)
 * @param {number} ascendantRashiIdx - Lagna rāśi (0 = Aries, 1 = Taurus, ...)
 */
function computeBhriguChakraProgression(ageYears, ascendantRashiIdx = 0) {
  const age = Math.max(0, ageYears);
  const currentRunningYear = Math.floor(age) + 1; // e.g. age 27.5 is 28th running year

  // BCP Cycle: 12-year repeating loop
  // Year 1 -> House 1, Year 2 -> House 2, ..., Year 12 -> House 12, Year 13 -> House 1
  const cycleNumber = Math.floor((currentRunningYear - 1) / 12) + 1;
  const activeHouse1Based = ((currentRunningYear - 1) % 12) + 1; // 1 to 12
  const activeSignIdx = (ascendantRashiIdx + (activeHouse1Based - 1)) % 12;

  // Month sub-chakra: During this 1-year period, each month traverses 1 house starting from activeHouse
  const yearFraction = age - Math.floor(age);
  const runningMonth1Based = Math.floor(yearFraction * 12) + 1; // 1 to 12
  const activeSubHouse1Based = ((activeHouse1Based - 1 + (runningMonth1Based - 1)) % 12) + 1;
  const activeSubSignIdx = (ascendantRashiIdx + (activeSubHouse1Based - 1)) % 12;

  const bhavaData = BHRIGU_BHAVAS[activeHouse1Based - 1];
  const subBhavaData = BHRIGU_BHAVAS[activeSubHouse1Based - 1];

  const RASHI_NAMES = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];

  return {
    ageEvaluated: age,
    currentRunningYear,
    bcpCycleNumber: cycleNumber,
    activeYearHouse: {
      house: activeHouse1Based,
      name: bhavaData.name,
      karaka: bhavaData.karaka,
      significations: bhavaData.signification,
      activatedSign: RASHI_NAMES[activeSignIdx],
      signIndex: activeSignIdx,
    },
    activeMonthSubHouse: {
      runningMonth: runningMonth1Based,
      house: activeSubHouse1Based,
      name: subBhavaData.name,
      activatedSign: RASHI_NAMES[activeSubSignIdx],
      signIndex: activeSubSignIdx,
    },
    bhriguFormula: `BCP Year ${currentRunningYear} activates House ${activeHouse1Based} (Cycle ${cycleNumber}), Month ${runningMonth1Based} activates Sub-House ${activeSubHouse1Based}`,
  };
}

// ── 2. Bhṛgu Bindu (The Destiny Point) ──────────────────────────────────────

/**
 * Computes the exact Bhṛgu Bindu (भृगु बिन्दु).
 * The mathematical midpoint between Moon (Chandra) and Rāhu on the shortest arc.
 * @param {Rational|number} moonArcminQ - Moon longitude in arcminutes
 * @param {Rational|number} rahuArcminQ - Rāhu longitude in arcminutes
 */
function computeBhriguBindu(moonArcminQ, rahuArcminQ) {
  let m = Rational.from(moonArcminQ).mod(21600n);
  if (m.lt(0)) m = m.add(21600n);

  let r = Rational.from(rahuArcminQ).mod(21600n);
  if (r.lt(0)) r = r.add(21600n);

  // Shortest arc calculation:
  // Forward distance from Moon to Rahu
  let fwdDiff = r.sub(m);
  if (fwdDiff.lt(0)) fwdDiff = fwdDiff.add(21600n);

  let binduArcmin;
  if (fwdDiff.lte(10800n)) {
    // Forward arc is <= 180°
    binduArcmin = m.add(fwdDiff.div(2n)).mod(21600n);
  } else {
    // Backward arc is shorter
    let bwdDiff = Q(21600n, 1n).sub(fwdDiff);
    binduArcmin = m.sub(bwdDiff.div(2n));
    if (binduArcmin.lt(0)) binduArcmin = binduArcmin.add(21600n);
  }

  const bDeg = binduArcmin.toNumber() / 60;
  const rashiIdx = Math.floor(bDeg / 30);
  const degInRashi = bDeg % 30;
  const RASHI_NAMES = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];

  // Nakshatra of Bhrigu Bindu (800' per nakshatra)
  const nakIdx = Math.floor(binduArcmin.toNumber() / 800) + 1;
  const pada = Math.floor((binduArcmin.toNumber() % 800) / 200) + 1;

  return {
    moonLongitudeDeg: Number((m.toNumber() / 60).toFixed(4)),
    rahuLongitudeDeg: Number((r.toNumber() / 60).toFixed(4)),
    bhriguBinduArcmin: binduArcmin.toNumber(),
    bhriguBinduDeg: Number(bDeg.toFixed(4)),
    rashi: RASHI_NAMES[rashiIdx],
    rashiIndex: rashiIdx,
    degreesInRashi: Number(degInRashi.toFixed(4)),
    nakshatraNumber: nakIdx,
    pada,
    significance: 'Point of Destined Karmic Manifestation. Major life events occur when Saturn, Jupiter, or Rahu transit this point.',
  };
}

// ── 3. Bhṛgu Prāṇa-Zodiac Mathematical Equivalence ──────────────────────────

/**
 * Validates the fundamental Bhṛgu Prāṇa-Zodiac identity:
 * 1 Human Breath (Prāṇa = 4 seconds) = Exactly 1 Arcminute of the Zodiac (21,600 breaths = 21,600 arcminutes).
 *
 * @param {number} respirationsCount - Number of human breaths (default 21600)
 */
function verifyBhriguPranaZodiacIdentity(respirationsCount = 21600) {
  // 1 Civil Day = 24 hours = 1440 minutes = 86400 seconds
  const totalSecondsInDay = 86400n;
  // 1 Prana (classical Vedic measure) = 4 seconds
  const secondsPerPrana = 4n;
  const standardBreathsPerDay = totalSecondsInDay / secondsPerPrana; // 21600 breaths!

  // Zodiac circle: 360 degrees * 60 arcminutes/degree = 21600 arcminutes!
  const zodiacTotalArcmin = 360n * 60n; // 21600 arcminutes!

  const ratio = new Rational(zodiacTotalArcmin, standardBreathsPerDay); // 1/1 exact!

  // Intra-breath Spanda ticks:
  // N_SPANDAS = 328,050,000,000 per day
  // Spandas per breath = N_SPANDAS / 21600 = 15,187,500 Spandas!
  const spandasPerBreath = N_SPANDAS / standardBreathsPerDay;

  return {
    civilDaySeconds: Number(totalSecondsInDay),
    secondsPerBreath: Number(secondsPerPrana),
    breathsInCivilDay: Number(standardBreathsPerDay),
    arcminutesInZodiac: Number(zodiacTotalArcmin),
    exactPranaToZodiacRatio: `${ratio.n}/${ratio.d}`,
    spandasPerHumanBreath: spandasPerBreath.toString(),
    isPerfectIsomorphism: ratio.n === 1n && ratio.d === 1n,
    philosophicalPrinciple: 'यथा पिण्डे तथा ब्रह्माण्डे (As is the individual body, so is the cosmic universe). Every breath advances the microcosm by exactly one minute of the celestial sphere.',
  };
}

module.exports = {
  BHRIGU_BHAVAS,
  computeBhriguChakraProgression,
  computeBhriguBindu,
  verifyBhriguPranaZodiacIdentity,
};
