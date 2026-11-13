'use strict';
/**
 * प्रमाण: पाठ SS ch. 1–2 and the pañcāṅga rules (tithi, nakṣatra, yoga, karaṇa, vāra) · गणित (exact instants on the lattice)
 * purnanka-panchanga.js — The Five Sacred Limbs (पञ्चाङ्ग) on the Pure Spanda Lattice.
 *
 * Direct derivation from Sūrya-Siddhānta:
 * 1. Vāra (वार) — Planetary Lord of the Civil Day (Ahargaṇa mod 7)
 * 2. Tithi (तिथि) — Lunar phase angle (λ_Moon - λ_Sun) / 12°
 * 3. Nakṣatra (नक्षत्र) — Moon's sidereal mansion λ_Moon / 13°20'
 * 4. Yoga (योग) — Solar-Lunar longitude sum (λ_Sun + λ_Moon) / 13°20'
 * 5. Karaṇa (करण) — Half-tithi phase (λ_Moon - λ_Sun) / 6°
 *
 * All transition boundaries are solved down to the individual Spanda (0.13 μs)
 * using pure integer bisection on the turn clock: spandas of the turn (N = 656,100,000,000 = 30⁸ a turn, D1/D1a/D1c)
 * counted from the civil day's start (a civil day is N·R/S ≈ 657,896,260,837.988 of them).
 */

const {
  Rational,
  Q,
  SPANDAS_PER_ARCMIN,
  SAVANA_DAY_SPANDAS,
  daysOfTurnSpandas,
  integerBisection,
} = require('./spanda-lattice');
// the intra-day tick is counted in spandas of the turn from the civil day's start (D1c): a civil day holds N·R/S of them
// (≈ 657,896,260,837.988, not whole), so the day's last tick is ⌈N·R/S⌉ − 1
const DAY_TICKS = SAVANA_DAY_SPANDAS.ceil();

const {
  meanLongitudeArcmin,
  mandaphalaArcmin,
  BHAGANAS,
} = require('./purnanka-graha-engine');

// ── 1. The 7 Vāras (Days of the Week) ───────────────────────────────────────
const VARAS = [
  { index: 0, name: 'Ravivāra',   sanskrit: 'रविवासरः',    graha: 'Sūrya',   deity: 'Agni' },
  { index: 1, name: 'Somavāra',   sanskrit: 'सोमवासरः',    graha: 'Chandra', deity: 'Apas' },
  { index: 2, name: 'Maṅgalavāra', sanskrit: 'मङ्गलवासरः', graha: 'Maṅgala', deity: 'Skanda' },
  { index: 3, name: 'Budhavāra',  sanskrit: 'बुधवासरः',    graha: 'Budha',   deity: 'Viṣṇu' },
  { index: 4, name: 'Guruvāra',   sanskrit: 'गुरुवासरः',   graha: 'Guru',    deity: 'Brahmā' },
  { index: 5, name: 'Śukravāra',  sanskrit: 'शुक्रवासरः',  graha: 'Śukra',   deity: 'Indrāṇī' },
  { index: 6, name: 'Śanivāra',   sanskrit: 'शनिवासरः',    graha: 'Śani',    deity: 'Yama' },
];

// ── 2. The 30 Tithis ────────────────────────────────────────────────────────
const TITHI_NAMES = [
  'Pratipadā', 'Dvitīyā', 'Tṛtīyā', 'Caturthī', 'Pañcamī',
  'Ṣaṣṭhī', 'Saptamī', 'Aṣṭamī', 'Navamī', 'Daśamī',
  'Ekādaśī', 'Dvādaśī', 'Trayodaśī', 'Caturdaśī', 'Pūrṇimā',
  'Pratipadā', 'Dvitīyā', 'Tṛtīyā', 'Caturthī', 'Pañcamī',
  'Ṣaṣṭhī', 'Saptamī', 'Aṣṭamī', 'Navamī', 'Daśamī',
  'Ekādaśī', 'Dvādaśī', 'Trayodaśī', 'Caturdaśī', 'Amāvāsyā',
];

// ── 3. The 27 Nakṣatras ─────────────────────────────────────────────────────
const NAKSHATRAS = [
  { index: 1,  name: 'Aśvinī',            lord: 'Ketu',    deity: 'Aśvinīkumāras' },
  { index: 2,  name: 'Bharaṇī',           lord: 'Śukra',   deity: 'Yama' },
  { index: 3,  name: 'Kṛttikā',           lord: 'Sūrya',   deity: 'Agni' },
  { index: 4,  name: 'Rohiṇī',            lord: 'Chandra', deity: 'Brahmā' },
  { index: 5,  name: 'Mṛgaśīrṣā',         lord: 'Maṅgala', deity: 'Soma' },
  { index: 6,  name: 'Ārdrā',             lord: 'Rāhu',    deity: 'Rudra' },
  { index: 7,  name: 'Punarvasu',         lord: 'Guru',    deity: 'Aditi' },
  { index: 8,  name: 'Puṣya',             lord: 'Śani',    deity: 'Bṛhaspati' },
  { index: 9,  name: 'Āśleṣā',            lord: 'Budha',   deity: 'Sarpas' },
  { index: 10, name: 'Maghā',             lord: 'Ketu',    deity: 'Pitṛs' },
  { index: 11, name: 'Pūrvaphālgunī',     lord: 'Śukra',   deity: 'Bhaga' },
  { index: 12, name: 'Uttaraphālgunī',    lord: 'Sūrya',   deity: 'Aryaman' },
  { index: 13, name: 'Hasta',             lord: 'Chandra', deity: 'Savitṛ' },
  { index: 14, name: 'Citrā',             lord: 'Maṅgala', deity: 'Tvaṣṭṛ' },
  { index: 15, name: 'Svātī',             lord: 'Rāhu',    deity: 'Vāyu' },
  { index: 16, name: 'Viśākhā',           lord: 'Guru',    deity: 'Indrāgnī' },
  { index: 17, name: 'Anurādhā',          lord: 'Śani',    deity: 'Mitra' },
  { index: 18, name: 'Jyeṣṭhā',           lord: 'Budha',   deity: 'Indra' },
  { index: 19, name: 'Mūla',              lord: 'Ketu',    deity: 'Nirṛti' },
  { index: 20, name: 'Pūrvāṣāḍhā',        lord: 'Śukra',   deity: 'Apas' },
  { index: 21, name: 'Uttarāṣāḍhā',       lord: 'Sūrya',   deity: 'Viśvedevas' },
  { index: 22, name: 'Śravaṇa',           lord: 'Chandra', deity: 'Viṣṇu' },
  { index: 23, name: 'Dhaniṣṭhā',         lord: 'Maṅgala', deity: 'Vasus' },
  { index: 24, name: 'Śatabhiṣā',         lord: 'Rāhu',    deity: 'Varuṇa' },
  { index: 25, name: 'Pūrvabhādrapadā',   lord: 'Guru',    deity: 'Ajaikapāt' },
  { index: 26, name: 'Uttarabhādrapadā',  lord: 'Śani',    deity: 'Ahirbudhnya' },
  { index: 27, name: 'Revatī',            lord: 'Budha',   deity: 'Pūṣan' },
];

// ── 4. The 27 Yogas ─────────────────────────────────────────────────────────
const YOGAS = [
  'Viṣkambha', 'Prīti', 'Āyuṣmān', 'Saubhāgya', 'Śobhana',
  'Atigaṇḍa', 'Sukarmā', 'Dhṛti', 'Śūla', 'Gaṇḍa',
  'Vṛddhi', 'Dhruva', 'Vyāghāta', 'Harṣaṇa', 'Vajra',
  'Siddhi', 'Vyatīpāta', 'Varīyān', 'Parigha', 'Śiva',
  'Siddha', 'Sādhya', 'Śubha', 'Śukla', 'Brahma',
  'Indra', 'Vaidhṛti',
];

// ── 5. The Karaṇas (60 Half-Tithis) ─────────────────────────────────────────
const CARA_KARANAS = ['Bava', 'Bālava', 'Kaulava', 'Taitila', 'Gara', 'Vaṇija', 'Viṣṭi (Bhadra)'];

function getKaranaName(karanaIndex1Based) {
  if (karanaIndex1Based === 1) return { name: 'Kiṃstughna', type: 'Sthira (Fixed)' };
  if (karanaIndex1Based >= 2 && karanaIndex1Based <= 57) {
    const caraIdx = (karanaIndex1Based - 2) % 7;
    return { name: CARA_KARANAS[caraIdx], type: 'Cara (Movable)' };
  }
  if (karanaIndex1Based === 58) return { name: 'Śakuni', type: 'Sthira (Fixed)' };
  if (karanaIndex1Based === 59) return { name: 'Catuṣpada', type: 'Sthira (Fixed)' };
  if (karanaIndex1Based === 60) return { name: 'Nāga', type: 'Sthira (Fixed)' };
  return { name: 'Unknown', type: 'Invalid' };
}

// ── True Longitude Calculation for Sun and Moon ─────────────────────────────
function trueSunLongitudeArcmin(aharganaQ) {
  const meanSun = meanLongitudeArcmin('sun', aharganaQ);
  const apogee = meanLongitudeArcmin('sun_apogee', aharganaQ);
  const manda = mandaphalaArcmin('sun', meanSun, apogee);
  let truePos = meanSun.add(manda.appliedArcmin).mod(Q(21600n));
  if (truePos.lt(0)) truePos = truePos.add(Q(21600n));
  return truePos;
}

function trueMoonLongitudeArcmin(aharganaQ) {
  const meanMoon = meanLongitudeArcmin('moon', aharganaQ);
  const apogee = meanLongitudeArcmin('moon_apogee', aharganaQ);
  const manda = mandaphalaArcmin('moon', meanMoon, apogee);
  let truePos = meanMoon.add(manda.appliedArcmin).mod(Q(21600n));
  if (truePos.lt(0)) truePos = truePos.add(Q(21600n));
  return truePos;
}

// ── The bīja tier's Sun and Moon (bija-samskara.js), as arcminutes on the lattice's rational scale ─────────────
let BM_ = null, UB_ = null;
const BM = () => (BM_ || (BM_ = require('./bija-samskara')));
const UB = () => (UB_ || (UB_ = require('./udaya-bija')));
const arcminQ = (deg) => { let a = ((deg % 360) + 360) % 360; return Q(BigInt(Math.round(a * 60 * 1e9)), 1000000000n); };
function sunMoonArcmin(aharganaQ, tier, opts) {
  if (tier === 'patha') {
    if (opts && opts.patha === 'shuddha') return { lSun: trueSunLongitudeArcmin(aharganaQ), lMoon: trueMoonLongitudeArcmin(aharganaQ) };
    const GE = require('./purnanka-graha-engine'), o = GE.pathaOptions(opts);        // the text's formulas on its re-measured, bound numbers
    return { lSun: GE.computeRawSpashtaLongitude('sun', aharganaQ, o), lMoon: GE.computeRawSpashtaLongitude('moon', aharganaQ, o) };
  }
  const g = BM().bijaGrahas(aharganaQ.toNumber()).grahas;
  return { lSun: arcminQ(g.sun.lam), lMoon: arcminQ(g.moon.lam) };
}
const tierOf = (opts) => (opts && opts.tier === 'patha' ? 'patha' : 'bija');

// ── Main Pañcāṅga Evaluator ─────────────────────────────────────────────────
/**
 * Computes the complete 5 limbs of the Pañcāṅga for a given Ahargaṇa and Spanda offset.
 * @param {bigint|number} ahargana - Days from epoch (Kaliyuga start = 0)
 * @param {bigint|number} spandaOffset - Intra-day tick in spandas of the turn since the civil day's start [0, ⌈N·R/S⌉)
 * @param {Object} [opts] - { tier: 'bandha' (the closed system: purnanka-bandha-tantra.js) | 'bija' (default: the bīja Sun and Moon; vāra from the place's sunrise, udayād udayaṃ vāraḥ)
 *                            | 'patha' (the text's Sun and Moon; vāra from the Laṅkā-midnight ahargaṇa), latitudeDeg, longitudeDeg
 *                            (default Ujjayinī), sunriseConvention ('text' | 'refracted') }
 */
function computePurnankaPanchanga(ahargana, spandaOffset = 0n, opts = {}) {
  ahargana = BigInt(ahargana);
  spandaOffset = BigInt(spandaOffset);
  if (opts.tier === 'loka') {                       // the text's locks alone, top-down, on the day lattice N (purnanka-bandha-tantra.js §13)
    const BT = require('./purnanka-bandha-tantra');
    const place = { lat: opts.latitudeDeg !== undefined ? Q(BigInt(Math.round(opts.latitudeDeg * 1e6)), 1000000n) : BT.UJJAYINI.lat,
      lon: opts.longitudeDeg !== undefined ? Q(BigInt(Math.round(opts.longitudeDeg * 1e6)), 1000000n) : BT.UJJAYINI.lon };
    return BT.lokaPanchanga(new Rational(ahargana, 1n).add(daysOfTurnSpandas(spandaOffset)), place);
  }
  if (opts.tier === 'bandha') {                     // the closed system (purnanka-bandha-tantra.js): locks on rings, ends by bisection
    const BT = require('./purnanka-bandha-tantra');
    const place = { lat: opts.latitudeDeg !== undefined ? Q(BigInt(Math.round(opts.latitudeDeg * 1e6)), 1000000n) : BT.UJJAYINI.lat,
      lon: opts.longitudeDeg !== undefined ? Q(BigInt(Math.round(opts.longitudeDeg * 1e6)), 1000000n) : BT.UJJAYINI.lon };
    return BT.bandhaPanchanga(new Rational(ahargana, 1n).add(daysOfTurnSpandas(spandaOffset)), place);
  }
  const tier = tierOf(opts);

  // Exact rational day: Ahargaṇa + spandaOffset·S/(N·R) (the tick is spandas of the turn)
  const dayFrac = daysOfTurnSpandas(spandaOffset);
  const aharganaQ = new Rational(ahargana, 1n).add(dayFrac);

  // 1. Vāra (Civil day lord). Kaliyuga start (Ahargaṇa = 0) was Friday (Śukravāra = index 5)
  //    patha: counted from the Laṅkā-midnight ahargaṇa; bīja: the place's civil day, which begins at its sunrise
  let dayIndex = ahargana, sunrise = null;
  if (tier === 'bija') {
    const lat = opts.latitudeDeg !== undefined ? opts.latitudeDeg : require('./meridian.js').UJJAYINI_LAT_DEG, lon = opts.longitudeDeg !== undefined ? opts.longitudeDeg : require('./meridian.js').MERIDIAN_DEG;
    const t = aharganaQ.toNumber(), desh = require('./meridian.js').deshantaraDays(lon), d0 = Math.floor(t + desh);
    const sunAt = (x) => ({ lam: BM().bijaGrahas(x).grahas.sun.lam, beta: 0 });
    let rs = UB().sunRiseSet(d0 - desh, lat, lon, sunAt, opts.sunriseConvention || 'text'); dayIndex = BigInt(d0);
    if (rs.rise !== null && t < rs.rise) { dayIndex -= 1n; rs = UB().sunRiseSet(d0 - 1 - desh, lat, lon, sunAt, opts.sunriseConvention || 'text'); }
    sunrise = rs.rise;
  }
  let varaIndex = Number((dayIndex % 7n + 5n) % 7n);
  if (varaIndex < 0) varaIndex += 7;
  const vara = VARAS[varaIndex];

  // True celestial longitudes in arcminutes [0, 21600)
  const { lSun, lMoon } = sunMoonArcmin(aharganaQ, tier, opts);

  const lSunArcmin = lSun.toNumber();
  const lMoonArcmin = lMoon.toNumber();

  // 2. Tithi: (lMoon - lSun) / 720'
  let diffArcmin = lMoonArcmin - lSunArcmin;
  if (diffArcmin < 0) diffArcmin += 21600;

  const tithiIndex1Based = Math.floor(diffArcmin / 720) + 1;
  const tithiFractionElapsed = (diffArcmin % 720) / 720;
  const paksha = tithiIndex1Based <= 15 ? 'Śukla Pakṣa' : 'Kṛṣṇa Pakṣa';
  const tithiName = `${paksha} ${TITHI_NAMES[tithiIndex1Based - 1]}`;

  // 3. Nakṣatra: lMoon / 800'
  const nakshatraIndex1Based = Math.floor(lMoonArcmin / 800) + 1;
  const nakshatraFracElapsed = (lMoonArcmin % 800) / 800;
  const pada = Math.floor((lMoonArcmin % 800) / 200) + 1;
  const nakshatraData = NAKSHATRAS[nakshatraIndex1Based - 1] || NAKSHATRAS[0];

  // 4. Yoga: (lSun + lMoon) / 800'
  let sumArcmin = (lSunArcmin + lMoonArcmin) % 21600;
  const yogaIndex1Based = Math.floor(sumArcmin / 800) + 1;
  const yogaFracElapsed = (sumArcmin % 800) / 800;
  const yogaName = YOGAS[yogaIndex1Based - 1] || YOGAS[0];

  // 5. Karaṇa: Half-Tithi = diffArcmin / 360'
  const karanaIndex1Based = Math.floor(diffArcmin / 360) + 1;
  const karanaFracElapsed = (diffArcmin % 360) / 360;
  const karanaData = getKaranaName(karanaIndex1Based);

  return {
    tier,
    ahargana: ahargana.toString(),
    spandaOffset: spandaOffset.toString(),
    sunriseAhargana: sunrise,
    sunLongitudeDeg: Number((lSunArcmin / 60).toFixed(4)),
    moonLongitudeDeg: Number((lMoonArcmin / 60).toFixed(4)),
    vara: {
      index: vara.index,
      name: vara.name,
      sanskrit: vara.sanskrit,
      graha: vara.graha,
    },
    tithi: {
      index: tithiIndex1Based,
      name: tithiName,
      paksha,
      fractionElapsed: Number(tithiFractionElapsed.toFixed(4)),
    },
    nakshatra: {
      index: nakshatraIndex1Based,
      name: nakshatraData.name,
      pada,
      lord: nakshatraData.lord,
      deity: nakshatraData.deity,
      fractionElapsed: Number(nakshatraFracElapsed.toFixed(4)),
    },
    yoga: {
      index: yogaIndex1Based,
      name: yogaName,
      fractionElapsed: Number(yogaFracElapsed.toFixed(4)),
    },
    karana: {
      index: karanaIndex1Based,
      name: karanaData.name,
      type: karanaData.type,
      fractionElapsed: Number(karanaFracElapsed.toFixed(4)),
    },
  };
}

/**
 * Spanda-Exact Bisection for Tithi Transition (तिथि अन्त).
 * Finds the exact Spanda tick when (λ_Moon - λ_Sun) crosses targetArcmin.
 */
function findTithiAntaSpanda(ahargana, targetTithiIndex1Based, opts = {}) {
  ahargana = BigInt(ahargana);
  const targetArcmin = Q(BigInt(targetTithiIndex1Based) * 720n);
  const tier = tierOf(opts);

  return integerBisection(
    (spanda) => {
      const dayFrac = daysOfTurnSpandas(spanda);
      const aharganaQ = new Rational(ahargana, 1n).add(dayFrac);
      const { lSun, lMoon } = sunMoonArcmin(aharganaQ, tier, opts);
      let diff = lMoon.sub(lSun);
      if (diff.lt(Q(0n))) diff = diff.add(Q(21600n));
      return diff;
    },
    targetArcmin,
    0n,
    DAY_TICKS
  );
}

/**
 * Spanda-Exact Bisection for Nakṣatra Transition (नक्षत्र अन्त).
 * Finds the exact Spanda tick when λ_Moon crosses targetArcmin.
 */
function findNakshatraAntaSpanda(ahargana, targetNakshatraIndex1Based, opts = {}) {
  ahargana = BigInt(ahargana);
  const targetArcmin = Q(BigInt(targetNakshatraIndex1Based) * 800n);
  const tier = tierOf(opts);

  return integerBisection(
    (spanda) => {
      const dayFrac = daysOfTurnSpandas(spanda);
      const aharganaQ = new Rational(ahargana, 1n).add(dayFrac);
      return sunMoonArcmin(aharganaQ, tier, opts).lMoon;
    },
    targetArcmin,
    0n,
    DAY_TICKS
  );
}

module.exports = {
  VARAS,
  TITHI_NAMES,
  NAKSHATRAS,
  YOGAS,
  CARA_KARANAS,
  getKaranaName,
  trueSunLongitudeArcmin,
  trueMoonLongitudeArcmin,
  computePurnankaPanchanga,
  findTithiAntaSpanda,
  findNakshatraAntaSpanda,
};
