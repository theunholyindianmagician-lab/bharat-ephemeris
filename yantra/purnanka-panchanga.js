'use strict';
/**
 * purnanka-panchanga.js — The Five Sacred Limbs (पञ्चाङ्ग) on the Pure Spanda Lattice.
 *
 * Direct derivation from Sūrya-Siddhānta:
 * 1. Vāra (वार) — Planetary Lord of the Civil Day (Ahargaṇa mod 7)
 * 2. Tithi (तिथि) — Lunar phase angle (λ_Moon - λ_Sun) / 12°
 * 3. Nakṣatra (नक्षत्र) — Moon's sidereal mansion λ_Moon / 13°20'
 * 4. Yoga (योग) — Solar-Lunar longitude sum (λ_Sun + λ_Moon) / 13°20'
 * 5. Karaṇa (करण) — Half-tithi phase (λ_Moon - λ_Sun) / 6°
 *
 * All transition boundaries are solved down to the individual Spanda (0.26 μs)
 * using pure integer bisection over the N = 328,050,000,000 lattice.
 */

const {
  Rational,
  Q,
  N_SPANDAS,
  SPANDAS_PER_ARCMIN,
  integerBisection,
} = require('./spanda-lattice');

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

// ── Main Pañcāṅga Evaluator ─────────────────────────────────────────────────
/**
 * Computes the complete 5 limbs of the Pañcāṅga for a given Ahargaṇa and Spanda offset.
 * @param {bigint|number} ahargana - Days from epoch (Kaliyuga start = 0)
 * @param {bigint|number} spandaOffset - Intra-day tick [0, N_SPANDAS)
 */
function computePurnankaPanchanga(ahargana, spandaOffset = 0n) {
  ahargana = BigInt(ahargana);
  spandaOffset = BigInt(spandaOffset);

  // Exact rational day: Ahargaṇa + spandaOffset / N_SPANDAS
  const dayFrac = new Rational(spandaOffset, N_SPANDAS);
  const aharganaQ = new Rational(ahargana, 1n).add(dayFrac);

  // 1. Vāra (Civil day lord)
  // Kaliyuga start (Ahargaṇa = 0) was Friday (Śukravāra = index 5)
  let varaIndex = Number((ahargana % 7n + 5n) % 7n);
  if (varaIndex < 0) varaIndex += 7;
  const vara = VARAS[varaIndex];

  // True celestial longitudes in arcminutes [0, 21600)
  const lSun = trueSunLongitudeArcmin(aharganaQ);
  const lMoon = trueMoonLongitudeArcmin(aharganaQ);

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
    ahargana: ahargana.toString(),
    spandaOffset: spandaOffset.toString(),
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
function findTithiAntaSpanda(ahargana, targetTithiIndex1Based) {
  ahargana = BigInt(ahargana);
  const targetArcmin = Q(BigInt(targetTithiIndex1Based) * 720n);

  return integerBisection(
    (spanda) => {
      const dayFrac = new Rational(spanda, N_SPANDAS);
      const aharganaQ = new Rational(ahargana, 1n).add(dayFrac);
      const lSun = trueSunLongitudeArcmin(aharganaQ);
      const lMoon = trueMoonLongitudeArcmin(aharganaQ);
      let diff = lMoon.sub(lSun);
      if (diff.lt(Q(0n))) diff = diff.add(Q(21600n));
      return diff;
    },
    targetArcmin,
    0n,
    N_SPANDAS
  );
}

/**
 * Spanda-Exact Bisection for Nakṣatra Transition (नक्षत्र अन्त).
 * Finds the exact Spanda tick when λ_Moon crosses targetArcmin.
 */
function findNakshatraAntaSpanda(ahargana, targetNakshatraIndex1Based) {
  ahargana = BigInt(ahargana);
  const targetArcmin = Q(BigInt(targetNakshatraIndex1Based) * 800n);

  return integerBisection(
    (spanda) => {
      const dayFrac = new Rational(spanda, N_SPANDAS);
      const aharganaQ = new Rational(ahargana, 1n).add(dayFrac);
      return trueMoonLongitudeArcmin(aharganaQ);
    },
    targetArcmin,
    0n,
    N_SPANDAS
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
