'use strict';
/**
 * प्रमाण: भारतीय-सदृश (the Bhṛgu cakra paddhati: a paramparā technique, not a Sūrya-Siddhānta or BPHS verse) · गणित
 * bhrigu-chakra-samhita.js — Bhṛgu Chakra Paddhati (BCP), Bhṛgu Bindu & Prāṇa-Zodiac Mathematics
 *
 * A paddhati (modern Indian technique, Bhṛgu-nāḍī usage; no śloka of a printed Bhṛgu Saṃhitā states these rules):
 * 1. Bhṛgu Chakra Paddhati (BCP):
 *    - 120-year lifespan progression (10 cycles of 12 years)
 *    - Year Ruler, Month Sub-Chakra, and Day Micro-Cycle
 * 2. Bhṛgu Bindu (The Point of Karmic Destiny):
 *    - Exact midpoint between Moon and Rāhu on the shortest celestial arc
 * 3. Bhṛgu Prāṇa-Zodiac Equivalence:
 *    - SS 1.11–1.12: 6 prāṇa = 1 vināḍī, 60 vināḍī = 1 nāḍī, 60 nāḍī = one turn of the star-wheel (nākṣatra ahorātra):
 *      21,600 prāṇa to the turn = 21,600 kalā of the circle — one prāṇa is the time of one kalā of the turn.
 */

const { Rational, Q, N_SPANDAS } = require('./spanda-lattice');
const RASHI_NAMES = ['Meṣa', 'Vṛṣabha', 'Mithuna', 'Karka', 'Siṃha', 'Kanyā', 'Tulā', 'Vṛścika', 'Dhanu', 'Makara', 'Kumbha', 'Mīna'];
const BHRIGU_PRANA_ZODIAC_RATIO = new Rational(21600n, 21600n);   // SS 1.11–1.12: 21,600 prāṇa a turn, 21,600 kalā a circle

// ── 1. The 12 Houses (Bhāvas) and their Bhṛgu Significations ─────────────────
const BHRIGU_BHAVAS = [
  { house: 1,  name: 'Tanu Bhāva',    karaka: 'Sūrya',   signification: 'Self, Physical Vitality, Head, Character, Birth' },
  { house: 2,  name: 'Dhana Bhāva',   karaka: 'Guru',    signification: 'Wealth, Family, Speech, Food, Right Eye' },
  { house: 3,  name: 'Bhrātṛ Bhāva',  karaka: 'Maṅgala', signification: 'Siblings, Courage, Writing, Hands, Short Journeys' },
  { house: 4,  name: 'Sukha Bhāva',   karaka: 'Candra',  signification: 'Mother, Home, Vehicles, Heart, Inner Peace' },
  { house: 5,  name: 'Putra Bhāva',   karaka: 'Guru',    signification: 'Children, Intellect, Past Karma, Mantras, Romance' },
  { house: 6,  name: 'Ripu Bhāva',    karaka: 'Maṅgala', signification: 'Enemies, Debts, Disease, Litigation, Service' },
  { house: 7,  name: 'Kalatra Bhāva', karaka: 'Śukra',   signification: 'Spouse, Partnerships, Trade, Foreign Travel' },
  { house: 8,  name: 'Āyur Bhāva',    karaka: 'Śani',    signification: 'Longevity, Occult, Sudden Transformation, Inheritance' },
  { house: 9,  name: 'Dharma Bhāva',  karaka: 'Guru',    signification: 'Father, Guru, Higher Truth, Pilgrimages, Fortune' },
  { house: 10, name: 'Karma Bhāva',   karaka: 'Budha',   signification: 'Profession, Status, Authority, Fame, Father\'s Legacy' },
  { house: 11, name: 'Lābha Bhāva',   karaka: 'Guru',    signification: 'Gains, Aspirations, Eldest Sibling, Social Network' },
  { house: 12, name: 'Vyaya Bhāva',   karaka: 'Śani',    signification: 'Losses, Liberation (Moksha), Foreign Lands, Sleep' },
];

/**
 * Computes the active Bhṛgu Chakra Paddhati (BCP) house, sub-month house, and transit ruler.
 * @param {number} ageYears - Age of native (e.g. 28.5)
 * @param {number} ascendantRashiIdx - Lagna rāśi (0 = Meṣa, 1 = Vṛṣabha, …); the year is the saura varṣa of the daśā engine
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
  // nakṣatra and pāda of the bindu, on the exact rational (800′ a nakṣatra, 200′ a pāda — SS 2.64, 1.28)
  const nakIdx = Number(binduArcmin.div(800n).floor ? binduArcmin.div(800n).floor() : BigInt(Math.floor(binduArcmin.toNumber() / 800))) + 1;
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
    significance: 'Point of destined karmic manifestation (paddhati): events when Śani, Guru or Rāhu transit it.',
  };
}

// ── 3. Bhṛgu Prāṇa-Zodiac Mathematical Equivalence ──────────────────────────

/**
 * SS 1.11–1.12: the prāṇa is the time of one kalā of the star-wheel's turn — 6 prāṇa = 1 vināḍī, 60 vināḍī = 1 nāḍī,
 * 60 nāḍī = the nākṣatra ahorātra: 21,600 prāṇa to the turn, and the circle has 21,600 kalā. The identity is the text's;
 * no clock second enters it.
 */
function verifyBhriguPranaZodiacIdentity() {
  const PRANA_PER_VINADI = 6n, VINADI_PER_NADI = 60n, NADI_PER_TURN = 60n;
  const pranasPerTurn = PRANA_PER_VINADI * VINADI_PER_NADI * NADI_PER_TURN;   // 21,600
  const zodiacTotalArcmin = 360n * 60n;                                          // 21,600 kalā
  const ratio = new Rational(zodiacTotalArcmin, pranasPerTurn);                   // 1/1
  const spandasPerBreath = N_SPANDAS / pranasPerTurn;                             // 30,375,000 spandas of the turn

  return {
    pranasPerNakshatraAhoratra: Number(pranasPerTurn),
    arcminutesInZodiac: Number(zodiacTotalArcmin),
    exactPranaToZodiacRatio: `${ratio.n}/${ratio.d}`,
    spandasPerHumanBreath: spandasPerBreath.toString(),
    isPerfectIsomorphism: ratio.n === 1n && ratio.d === 1n,
    source: 'SS 1.11–1.12',
    philosophicalPrinciple: 'यथा पिण्डे तथा ब्रह्माण्डे (As is the individual body, so is the cosmic universe). Every breath advances the microcosm by exactly one minute of the celestial sphere.',
  };
}

module.exports = {
  BHRIGU_BHAVAS,
  BHRIGU_PRANA_ZODIAC_RATIO,
  computeBhriguChakraProgression,
  computeBhriguBindu,
  verifyBhriguPranaZodiacIdentity,
};
