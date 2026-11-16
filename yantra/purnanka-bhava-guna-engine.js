'use strict';
/**
 * प्रमाण: पाठ (Śrīpati's bhāva cusps and sandhis; the bhāva chalita; the three guṇas as the texts assign them) · गणित · D11: the māraka classification is not served
 * purnanka-bhava-guna-engine.js — चतुःस्तम्भ (Catuḥ-stambha): the four pillars
 * ========================================================
 * Unifies the Four Fundamental Pillars of Vedic Cosmogony:
 * 
 * 1. 27 नक्षत्र (27 Nakṣatras) — 108 Pādas, Shaktis, Deities, Tattvas, Gaṇas, Nāḍīs
 * 2. 12 भाव (12 Bhāvas) — Sūrya-Siddhānta Tripraśna Lagna, Daśama (MC), Śrīpati Bhāva Sphuṭa,
 *                          Bhāva Madhyas, Bhāva Sandhis & Bhāva Chalita
 * 3. 9 ग्रह (9 Grahas) — Sūrya-Siddhānta 4-Step Spashta Positions
 * 4. 3 गुण (3 Guṇas) — Sattva (सत्त्व), Rajas (रजस्), Tamas (तमस्) Composite Equilibrium Matrix
 *
 * Lagna and madhya-lagna are the text's (SS 3.42–3.50 with 3.10 and 2.60–2.63, through shastra-patha/ss-udaya.js: the
 * 24-sine table, 1397, the rising-times — no spherical trigonometry); the bhāva arithmetic below is in degrees.
 */

const { Q, Rational, N_SPANDAS, integerSqrt, daysOfTurnSpandas } = require('./spanda-lattice');
const { computeAllSpashtaGrahasSS } = require('./purnanka-graha-engine');

const RASHI_NAMES = Object.freeze([
  'Meṣa (मेष)', 'Vṛṣabha (वृषभ)', 'Mithuna (मिथुन)', 'Karka (कर्क)',
  'Siṃha (सिंह)', 'Kanyā (कन्या)', 'Tulā (तुला)', 'Vṛścika (वृश्चिक)',
  'Dhanu (धनु)', 'Makara (मकर)', 'Kumbha (कुम्भ)', 'Mīna (मीन)'
]);
const SSUdaya = require('./patha/ss-udaya.js');
const { UJJAIN_PALABHA_ANGULA } = require('./paramparik-ganita');

// ── 1. The 27 Nakṣatras Detailed Traiguṇya Catalog ───────────────────────────
/**
 * 27 Nakshatras divided into 3 Cosmic Cycles (Paryāyas):
 * Paryāya 1 (1–9, Aśvinī to Āśleṣā): RAJAS (Creation / Utpatti / Brahmā)
 * Paryāya 2 (10–18, Maghā to Jyeṣṭhā): TAMAS (Preservation / Sthiti / Viṣṇu)
 * Paryāya 3 (19–27, Mūla to Revatī): SATTVA (Dissolution & Liberation / Laya / Śiva)
 */
const NAKSHATRA_TRAIGUNYA_CATALOG = Object.freeze([
  {
    index: 1, name: 'Aśvinī', sanskrit: 'अश्विनी', lord: 'Ketu', deity: 'Aśvinīkumāra',
    paryaya: 1, cycleGuna: 'Rajas', primaryGuna: 'Rajas', secondaryGuna: 'Sattva',
    tattva: 'Prithvi (Earth)', purusartha: 'Dharma', gana: 'Deva', yoni: 'Horse', nadi: 'Adi'
  },
  {
    index: 2, name: 'Bharaṇī', sanskrit: 'भरणी', lord: 'Śukra', deity: 'Yama',
    paryaya: 1, cycleGuna: 'Rajas', primaryGuna: 'Rajas', secondaryGuna: 'Tamas',
    tattva: 'Prithvi (Earth)', purusartha: 'Artha', gana: 'Manushya', yoni: 'Elephant', nadi: 'Madhya'
  },
  {
    index: 3, name: 'Kṛttikā', sanskrit: 'कृत्तिका', lord: 'Sūrya', deity: 'Agni',
    paryaya: 1, cycleGuna: 'Rajas', primaryGuna: 'Rajas', secondaryGuna: 'Rajas',
    tattva: 'Tejas (Fire)', purusartha: 'Kama', gana: 'Rakshasa', yoni: 'Sheep', nadi: 'Antya'
  },
  {
    index: 4, name: 'Rohiṇī', sanskrit: 'रोहिणी', lord: 'Chandra', deity: 'Brahmā / Prajāpati',
    paryaya: 1, cycleGuna: 'Rajas', primaryGuna: 'Rajas', secondaryGuna: 'Sattva',
    tattva: 'Prithvi (Earth)', purusartha: 'Moksha', gana: 'Manushya', yoni: 'Serpent', nadi: 'Antya'
  },
  {
    index: 5, name: 'Mṛgaśīrṣā', sanskrit: 'मृगशीर्षा', lord: 'Maṅgala', deity: 'Soma / Chandra',
    paryaya: 1, cycleGuna: 'Rajas', primaryGuna: 'Rajas', secondaryGuna: 'Tamas',
    tattva: 'Prithvi (Earth)', purusartha: 'Moksha', gana: 'Deva', yoni: 'Serpent', nadi: 'Madhya'
  },
  {
    index: 6, name: 'Ārdrā', sanskrit: 'आर्द्रा', lord: 'Rāhu', deity: 'Rudra',
    paryaya: 1, cycleGuna: 'Rajas', primaryGuna: 'Rajas', secondaryGuna: 'Tamas',
    tattva: 'Jala (Water)', purusartha: 'Kama', gana: 'Manushya', yoni: 'Dog', nadi: 'Adi'
  },
  {
    index: 7, name: 'Punarvasu', sanskrit: 'पुनर्वसु', lord: 'Guru', deity: 'Aditi',
    paryaya: 1, cycleGuna: 'Rajas', primaryGuna: 'Rajas', secondaryGuna: 'Sattva',
    tattva: 'Vayu (Air)', purusartha: 'Artha', gana: 'Deva', yoni: 'Cat', nadi: 'Adi'
  },
  {
    index: 8, name: 'Puṣya', sanskrit: 'पुष्य', lord: 'Śani', deity: 'Bṛhaspati',
    paryaya: 1, cycleGuna: 'Rajas', primaryGuna: 'Rajas', secondaryGuna: 'Sattva',
    tattva: 'Jala (Water)', purusartha: 'Dharma', gana: 'Deva', yoni: 'Sheep', nadi: 'Madhya'
  },
  {
    index: 9, name: 'Āśleṣā', sanskrit: 'आश्लेषा', lord: 'Budha', deity: 'Sarpas / Nāgas',
    paryaya: 1, cycleGuna: 'Rajas', primaryGuna: 'Rajas', secondaryGuna: 'Tamas',
    tattva: 'Jala (Water)', purusartha: 'Dharma', gana: 'Rakshasa', yoni: 'Cat', nadi: 'Antya'
  },
  // ── Paryāya 2: TAMAS (Sustenance & Worldly Friction) ─────────────────────
  {
    index: 10, name: 'Maghā', sanskrit: 'मघा', lord: 'Ketu', deity: 'Pitṛs',
    paryaya: 2, cycleGuna: 'Tamas', primaryGuna: 'Tamas', secondaryGuna: 'Rajas',
    tattva: 'Jala (Water)', purusartha: 'Artha', gana: 'Rakshasa', yoni: 'Rat', nadi: 'Antya'
  },
  {
    index: 11, name: 'Pūrvaphālgunī', sanskrit: 'पूर्वाफाल्गुनी', lord: 'Śukra', deity: 'Bhaga',
    paryaya: 2, cycleGuna: 'Tamas', primaryGuna: 'Tamas', secondaryGuna: 'Tamas',
    tattva: 'Jala (Water)', purusartha: 'Kama', gana: 'Manushya', yoni: 'Rat', nadi: 'Madhya'
  },
  {
    index: 12, name: 'Uttaraphālgunī', sanskrit: 'उत्तराफाल्गुनी', lord: 'Sūrya', deity: 'Aryaman',
    paryaya: 2, cycleGuna: 'Tamas', primaryGuna: 'Tamas', secondaryGuna: 'Sattva',
    tattva: 'Tejas (Fire)', purusartha: 'Moksha', gana: 'Manushya', yoni: 'Cow', nadi: 'Adi'
  },
  {
    index: 13, name: 'Hasta', sanskrit: 'हस्त', lord: 'Chandra', deity: 'Savitṛ',
    paryaya: 2, cycleGuna: 'Tamas', primaryGuna: 'Tamas', secondaryGuna: 'Rajas',
    tattva: 'Tejas (Fire)', purusartha: 'Moksha', gana: 'Deva', yoni: 'Buffalo', nadi: 'Adi'
  },
  {
    index: 14, name: 'Citrā', sanskrit: 'चित्रा', lord: 'Maṅgala', deity: 'Tvaṣṭṛ / Viśvakarmā',
    paryaya: 2, cycleGuna: 'Tamas', primaryGuna: 'Tamas', secondaryGuna: 'Tamas',
    tattva: 'Tejas (Fire)', purusartha: 'Kama', gana: 'Rakshasa', yoni: 'Tiger', nadi: 'Madhya'
  },
  {
    index: 15, name: 'Svātī', sanskrit: 'स्वाती', lord: 'Rāhu', deity: 'Vāyu',
    paryaya: 2, cycleGuna: 'Tamas', primaryGuna: 'Tamas', secondaryGuna: 'Sattva',
    tattva: 'Tejas (Fire)', purusartha: 'Artha', gana: 'Deva', yoni: 'Buffalo', nadi: 'Antya'
  },
  {
    index: 16, name: 'Viśākhā', sanskrit: 'विशाखा', lord: 'Guru', deity: 'Indrāgnī',
    paryaya: 2, cycleGuna: 'Tamas', primaryGuna: 'Tamas', secondaryGuna: 'Sattva',
    tattva: 'Tejas (Fire)', purusartha: 'Dharma', gana: 'Rakshasa', yoni: 'Tiger', nadi: 'Antya'
  },
  {
    index: 17, name: 'Anurādhā', sanskrit: 'अनुराधा', lord: 'Śani', deity: 'Mitra',
    paryaya: 2, cycleGuna: 'Tamas', primaryGuna: 'Tamas', secondaryGuna: 'Sattva',
    tattva: 'Tejas (Fire)', purusartha: 'Dharma', gana: 'Deva', yoni: 'Deer', nadi: 'Madhya'
  },
  {
    index: 18, name: 'Jyeṣṭhā', sanskrit: 'ज्येष्ठा', lord: 'Budha', deity: 'Indra',
    paryaya: 2, cycleGuna: 'Tamas', primaryGuna: 'Tamas', secondaryGuna: 'Tamas',
    tattva: 'Vayu (Air)', purusartha: 'Artha', gana: 'Rakshasa', yoni: 'Deer', nadi: 'Adi'
  },
  // ── Paryāya 3: SATTVA (Transcendence & Spiritual Liberation) ──────────────
  {
    index: 19, name: 'Mūla', sanskrit: 'मूल', lord: 'Ketu', deity: 'Nirṛti',
    paryaya: 3, cycleGuna: 'Sattva', primaryGuna: 'Sattva', secondaryGuna: 'Rajas',
    tattva: 'Vayu (Air)', purusartha: 'Kama', gana: 'Rakshasa', yoni: 'Dog', nadi: 'Adi'
  },
  {
    index: 20, name: 'Pūrvāṣāḍhā', sanskrit: 'पूर्वाषाढा', lord: 'Śukra', deity: 'Apas',
    paryaya: 3, cycleGuna: 'Sattva', primaryGuna: 'Sattva', secondaryGuna: 'Sattva',
    tattva: 'Vayu (Air)', purusartha: 'Moksha', gana: 'Manushya', yoni: 'Monkey', nadi: 'Madhya'
  },
  {
    index: 21, name: 'Uttarāṣāḍhā', sanskrit: 'उत्तराषाढा', lord: 'Sūrya', deity: 'Viśvedeva',
    paryaya: 3, cycleGuna: 'Sattva', primaryGuna: 'Sattva', secondaryGuna: 'Sattva',
    tattva: 'Vayu (Air)', purusartha: 'Moksha', gana: 'Manushya', yoni: 'Mongoose', nadi: 'Antya'
  },
  {
    index: 22, name: 'Śravaṇa', sanskrit: 'श्रवण', lord: 'Chandra', deity: 'Viṣṇu',
    paryaya: 3, cycleGuna: 'Sattva', primaryGuna: 'Sattva', secondaryGuna: 'Rajas',
    tattva: 'Vayu (Air)', purusartha: 'Artha', gana: 'Deva', yoni: 'Monkey', nadi: 'Antya'
  },
  {
    index: 23, name: 'Dhaniṣṭhā', sanskrit: 'धनिष्ठा', lord: 'Maṅgala', deity: 'Aṣṭa-Vasus',
    paryaya: 3, cycleGuna: 'Sattva', primaryGuna: 'Sattva', secondaryGuna: 'Tamas',
    tattva: 'Akasha (Ether)', purusartha: 'Dharma', gana: 'Rakshasa', yoni: 'Lion', nadi: 'Madhya'
  },
  {
    index: 24, name: 'Śatabhiṣā', sanskrit: 'शतभिषा', lord: 'Rāhu', deity: 'Varuṇa',
    paryaya: 3, cycleGuna: 'Sattva', primaryGuna: 'Sattva', secondaryGuna: 'Tamas',
    tattva: 'Akasha (Ether)', purusartha: 'Dharma', gana: 'Rakshasa', yoni: 'Horse', nadi: 'Adi'
  },
  {
    index: 25, name: 'Pūrvabhādrapadā', sanskrit: 'पूर्वभाद्रपदा', lord: 'Guru', deity: 'Ajaikapāt',
    paryaya: 3, cycleGuna: 'Sattva', primaryGuna: 'Sattva', secondaryGuna: 'Sattva',
    tattva: 'Akasha (Ether)', purusartha: 'Artha', gana: 'Manushya', yoni: 'Lion', nadi: 'Adi'
  },
  {
    index: 26, name: 'Uttarabhādrapadā', sanskrit: 'उत्तरभाद्रपदा', lord: 'Śani', deity: 'Ahirbudhnya',
    paryaya: 3, cycleGuna: 'Sattva', primaryGuna: 'Sattva', secondaryGuna: 'Sattva',
    tattva: 'Akasha (Ether)', purusartha: 'Kama', gana: 'Manushya', yoni: 'Cow', nadi: 'Madhya'
  },
  {
    index: 27, name: 'Revatī', sanskrit: 'रेवती', lord: 'Budha', deity: 'Pūṣan',
    paryaya: 3, cycleGuna: 'Sattva', primaryGuna: 'Sattva', secondaryGuna: 'Sattva',
    tattva: 'Akasha (Ether)', purusartha: 'Moksha', gana: 'Deva', yoni: 'Elephant', nadi: 'Antya'
  },
]);

// ── 2. The 12 Bhāvas Classical Significations & Puruṣārthas ──────────────────
const BHAVA_CLASSIFICATION = Object.freeze([
  {
    bhava: 1, name: 'Tanu (तनु / लग्न)', sanskrit: 'लग्न भाव',
    signification: 'Body, Self, Vitality, Temperament, Appearance',
    karaka: ['Sūrya'], purusartha: 'Dharma', guna: 'Sattva', nature: 'Kendra / Trikona (Supreme Benefic)'
  },
  {
    bhava: 2, name: 'Dhana (धन / कोष)', sanskrit: 'धन भाव',
    signification: 'Wealth, Speech, Family, Food, Fixed Assets, Right Eye',
    karaka: ['Guru', 'Budha'], purusartha: 'Artha', guna: 'Rajas', nature: 'Panaphara'   /* D11: the māraka classification of the text is not served */
  },
  {
    bhava: 3, name: 'Bhrātṛ (भ्रातृ / सहज)', sanskrit: 'सहज भाव',
    signification: 'Courage, Siblings, Initiative, Short Journeys, Hands',
    karaka: ['Maṅgala'], purusartha: 'Kama', guna: 'Rajas', nature: 'Apoklima / Upachaya'
  },
  {
    bhava: 4, name: 'Sukha (सुख / बन्धु / मातृ)', sanskrit: 'सुख भाव',
    signification: 'Mother, Home, Lands, Vehicles, Heart, Peace of Mind',
    karaka: ['Chandra', 'Budha'], purusartha: 'Moksha', guna: 'Sattva', nature: 'Kendra'
  },
  {
    bhava: 5, name: 'Putra (पुत्र / सुत)', sanskrit: 'पुत्र भाव',
    signification: 'Children, Intelligence, Mantras, Purva Punya, Creativity',
    karaka: ['Guru'], purusartha: 'Dharma', guna: 'Sattva', nature: 'Trikona'
  },
  {
    bhava: 6, name: 'Ripu (रिपु / रोग / ऋण)', sanskrit: 'शत्रु भाव',
    signification: 'Debts, Diseases, Enemies, Obstacles, Daily Labor, Service',
    karaka: ['Maṅgala', 'Śani'], purusartha: 'Artha', guna: 'Tamas', nature: 'Apoklima / Dusthana / Upachaya'
  },
  {
    bhava: 7, name: 'Jāyā (जाया / कलत्र)', sanskrit: 'कलत्र भाव',
    signification: 'Spouse, Partnerships, Business, Public Relations, Foreign Travels',
    karaka: ['Śukra'], purusartha: 'Kama', guna: 'Rajas', nature: 'Kendra'   /* D11 */
  },
  {
    bhava: 8, name: 'Āyu (आयु / रन्ध्र)', sanskrit: 'आयु भाव',
    signification: 'Sudden events, the occult, legacies, transformation (BPHS; the text\'s āyuḥ-sthāna is not served as such — D11)',
    karaka: ['Śani'], purusartha: 'Moksha', guna: 'Tamas', nature: 'Panaphara / Dusthana'
  },
  {
    bhava: 9, name: 'Bhāgya (भाग्य / धर्म)', sanskrit: 'धर्म भाव',
    signification: 'Father, Guru, Religion, Higher Learning, Fortune, Pilgrimage',
    karaka: ['Sūrya', 'Guru'], purusartha: 'Dharma', guna: 'Sattva', nature: 'Trikona'
  },
  {
    bhava: 10, name: 'Karma (कर्म / मान)', sanskrit: 'कर्म भाव',
    signification: 'Career, Fame, Power, Government, Status, Father/Action',
    karaka: ['Sūrya', 'Budha', 'Guru', 'Śani'], purusartha: 'Artha', guna: 'Rajas', nature: 'Kendra / Upachaya'
  },
  {
    bhava: 11, name: 'Lābha (लाभ / आय)', sanskrit: 'लाभ भाव',
    signification: 'Gains, Aspirations, Elder Siblings, Social Circles, Fulfillment',
    karaka: ['Guru'], purusartha: 'Kama', guna: 'Rajas', nature: 'Panaphara / Upachaya'
  },
  {
    bhava: 12, name: 'Vyaya (व्यय / मोक्ष)', sanskrit: 'व्यय भाव',
    signification: 'Expenditure, Losses, Foreign Residence, Sleep, Liberation',
    karaka: ['Śani', 'Ketu'], purusartha: 'Moksha', guna: 'Sattva', nature: 'Apoklima / Dusthana'
  },
]);

// ── 3. The 9 Grahas Fundamental Guṇa Assignments ────────────────────────────
const GRAHA_GUNAS = Object.freeze({
  sun:     { name: 'Sūrya',   guna: 'Sattva', weight: 3, nature: 'Atma / Sovereign Soul' },
  moon:    { name: 'Chandra', guna: 'Sattva', weight: 3, nature: 'Manas / Radiant Mind' },
  mars:    { name: 'Maṅgala', guna: 'Tamas',  weight: 2, nature: 'Tejas / Kinetic Warrior' },
  mercury: { name: 'Budha',   guna: 'Rajas',  weight: 2, nature: 'Buddhi / Analytical Commerce' },
  jupiter: { name: 'Guru',    guna: 'Sattva', weight: 3, nature: 'Jnana / Divine Grace' },
  venus:   { name: 'Śukra',   guna: 'Rajas',  weight: 2, nature: 'Kama / Refined Aesthetics' },
  saturn:  { name: 'Śani',    guna: 'Tamas',  weight: 2, nature: 'Vairagya / Enduring Discipline' },
  rahu:    { name: 'Rāhu',    guna: 'Tamas',  weight: 2, nature: 'Maya / Worldly Obsession' },
  ketu:    { name: 'Ketu',    guna: 'Tamas',  weight: 2, nature: 'Moksha / Dissolving Light' },
});

// ── 4. Sūrya-Siddhānta Tripraśna: Svadīya Udayapramāṇa & Lagna Sādhana ────────
/**
 * Rising times of the twelve signs at a place (asus), SS 3.42–3.45 by the text's arithmetic (shastra-patha/ss-udaya.js):
 * the Laṅkā risings 1670, 1795, 1935 as stated in 3.44, the cara-khaṇḍas from the palabhā through the sine table and 1397.
 * @param {number} palabhaAngula - equinoctial noon shadow of the 12-aṅgula gnomon (default: the site's, 5;8,07 aṅgula by the text's 24 jyās, paramparik-ganita)
 */
function computeSiddhanticRisingTimes(palabhaAngula = UJJAIN_PALABHA_ANGULA) {
  const rs = SSUdaya.risings(palabhaAngula, { stated: true });
  const lanka = SSUdaya.risings(0, { stated: true });
  const k = [30, 60, 90].map((l) => SSUdaya.caraAsus(l, palabhaAngula));
  return {
    palabhaAngula,
    carakhandas: { c1: k[0], c2: k[1] - k[0], c3: k[2] - k[1] },
    lankodaya: lanka,
    svadeshUdayaAsus: rs,
    totalAsus: rs.reduce((x, y) => x + y, 0),
  };
}

/**
 * Lagna and madhya-lagna (daśama) by the Sūrya-Siddhānta:
 *   3.10  the Sun is first corrected by the ayanāṃśa (sāyana) for everything that follows declination;
 *   3.46–3.48  lagna from the Sun's bhogya asus, whole signs, and the remainder in the sign reached;
 *   2.62–2.63, 3.49  the half-day is 15 ghaṭīs ± the Sun's cara; the nata (asus from midday) added to the Sun's Laṅkā
 *   ascension gives the meridian's asus, turned into an arc by the Laṅkā risings — the madhya-lagna;
 *   the ayanāṃśa is taken off both at the end (nirayaṇa).
 * @param {number} sunNirayanaDeg  true nirayaṇa Sun
 * @param {number} ishtakalaGhati   ghaṭīs since sunrise
 * @param {number} [palabhaAngula]  site shadow (default the site's, 5;8,07 by the text's 24 jyās)
 * @param {number} [ayanamshaDeg=0] SS 3.9–3.12 ayanāṃśa for the instant (0 = treat the input as sāyana)
 */
function computeSiddhanticLagnaAndMC(sunNirayanaDeg, ishtakalaGhati, palabhaAngula = UJJAIN_PALABHA_ANGULA, ayanamshaDeg = 0) {
  const mod = (x) => ((x % 360) + 360) % 360;
  const sunTrop = mod(sunNirayanaDeg + ayanamshaDeg);                       // 3.10
  const rs = SSUdaya.risings(palabhaAngula, { stated: true });
  const lanka = SSUdaya.risings(0, { stated: true });
  const ishtakalaAsus = ((ishtakalaGhati * 360) % 21600 + 21600) % 21600;
  const lagnaTrop = SSUdaya.lagna(sunTrop, ishtakalaAsus, rs);              // 3.46–3.48
  const halfDay = SSUdaya.halfDay(sunTrop, palabhaAngula);                  // 2.62–2.63
  const nata = ishtakalaAsus - halfDay;                                      // asus past midday (negative before)
  const meridianAsus = ((SSUdaya.ascension(sunTrop, lanka) + nata) % 21600 + 21600) % 21600;
  const madhyaTrop = SSUdaya.longitudeOfAscension(meridianAsus, lanka);     // 3.49
  const lagnaDeg = Number(mod(lagnaTrop - ayanamshaDeg).toFixed(4));
  const madhyaLagnaDeg = Number(mod(madhyaTrop - ayanamshaDeg).toFixed(4));
  return {
    lagnaDeg,
    madhyaLagnaDeg,
    mcDeg: madhyaLagnaDeg,                 // alias kept for callers; the text's name is madhya-lagna
    ishtakalaAsus: Number(ishtakalaAsus.toFixed(1)),
    halfDayAsus: Number(halfDay.toFixed(1)),
    dinamanaGhati: Number((2 * halfDay / 360).toFixed(4)),
    ayanamshaDeg,
    sayanaSunDeg: Number(sunTrop.toFixed(4)),
    model: 'SS 3.10, 3.42–3.50, 2.60–2.63 (shastra-patha/ss-udaya)',
  };
}

// ── 5. Classical Śrīpati Bhāva Sphuṭa (12 House Cusps, Sandhis & Chalita) ────
/**
 * Computes all 12 Bhāva Madhyas (House Cusps) and Bhāva Sandhis (Boundaries)
 * according to the canonical Śrīpati Paddhati.
 *
 * @param {number} lagnaDeg - 1st House cusp (Ascendant) [0, 360)
 * @param {number} mcDeg - 10th House cusp (Midheaven / Daśama) [0, 360)
 */
function computeSripatiBhavaSphuta(lagnaDeg, mcDeg) {
  const L1 = lagnaDeg % 360;
  const L10 = mcDeg % 360;
  const L7 = (L1 + 180) % 360;
  const L4 = (L10 + 180) % 360;

  function arcDist(from, to) {
    let d = to - from;
    if (d < 0) d += 360;
    return d;
  }

  // Quadrant Trisections:
  // Quadrant 1: 10th to 1st (Houses 11, 12)
  const d1 = arcDist(L10, L1) / 3.0;
  const L11 = (L10 + d1) % 360;
  const L12 = (L10 + 2 * d1) % 360;

  // Quadrant 2: 1st to 4th (Houses 2, 3)
  const d2 = arcDist(L1, L4) / 3.0;
  const L2 = (L1 + d2) % 360;
  const L3 = (L1 + 2 * d2) % 360;

  // Quadrant 3: 4th to 7th (Houses 5, 6)
  const d3 = arcDist(L4, L7) / 3.0;
  const L5 = (L4 + d3) % 360;
  const L6 = (L4 + 2 * d3) % 360;

  // Quadrant 4: 7th to 10th (Houses 8, 9)
  const d4 = arcDist(L7, L10) / 3.0;
  const L8 = (L7 + d4) % 360;
  const L9 = (L7 + 2 * d4) % 360;

  const madhyas = [L1, L2, L3, L4, L5, L6, L7, L8, L9, L10, L11, L12];

  // Bhāva Sandhis: Midpoint between consecutive Bhāva Madhyas
  const sandhis = [];
  for (let i = 0; i < 12; i++) {
    const cur = madhyas[i];
    const nxt = madhyas[(i + 1) % 12];
    const arc = arcDist(cur, nxt);
    const sandhi = (cur + arc / 2.0) % 360;
    sandhis.push(Number(sandhi.toFixed(4)));
  }

  // Construct structured 12 Bhavas
  const bhavas = [];
  for (let i = 0; i < 12; i++) {
    const bhavaNum = i + 1;
    const info = BHAVA_CLASSIFICATION[i];
    const cuspDeg = madhyas[i];
    const startSandhi = sandhis[(i + 11) % 12]; // Previous sandhi
    const endSandhi = sandhis[i];              // Next sandhi

    const rashiIdx = Math.floor(cuspDeg / 30);
    const degInRashi = cuspDeg % 30;

    bhavas.push({
      bhava: bhavaNum,
      name: info.name,
      sanskrit: info.sanskrit,
      cuspDeg: Number(cuspDeg.toFixed(4)),
      cuspDMS: formatDMS(cuspDeg),
      rashiIndex: rashiIdx,
      rashiName: RASHI_NAMES[rashiIdx],
      startSandhi,
      endSandhi,
      purusartha: info.purusartha,
      guna: info.guna,
      karakas: info.karaka,
      nature: info.nature,
      signification: info.signification,
    });
  }

  return {
    lagnaCuspDeg: Number(L1.toFixed(4)),
    mcCuspDeg: Number(L10.toFixed(4)),
    madhyas: madhyas.map(m => Number(m.toFixed(4))),
    sandhis,
    bhavas,
  };
}

/**
 * Evaluates Bhāva Chalita (House placement) for all 9 Grahas.
 * A graha is placed in Bhāva i if startSandhi <= planetDeg < endSandhi.
 */
function evaluateBhavaChalita(grahaPositions, bhavaSphuta) {
  const sandhis = bhavaSphuta.sandhis;
  const lagnaDeg = bhavaSphuta.lagnaCuspDeg !== undefined ? bhavaSphuta.lagnaCuspDeg : 0;
  const lagnaRashiIdx = Math.floor(((lagnaDeg % 360) + 360) % 360 / 30);
  const chalita = {};

  for (const [key, p] of Object.entries(grahaPositions)) {
    const rawDeg = p.trueLongitudeDeg !== undefined ? p.trueLongitudeDeg : (p.spashtaDeg || 0);
    const deg = ((rawDeg % 360) + 360) % 360;
    const rashiIndex = Math.floor(deg / 30);
    const rashiSign = rashiIndex + 1; // 1-based Rashi (1=Aries ... 12=Pisces)
    const houseInRashiChart = ((rashiIndex - lagnaRashiIdx + 12) % 12) + 1;

    // Find which Bhāva interval contains this degree
    let assignedBhava = 1;
    for (let i = 0; i < 12; i++) {
      const start = sandhis[(i + 11) % 12];
      const end = sandhis[i];

      let inHouse = false;
      if (start < end) {
        inHouse = (deg >= start && deg < end);
      } else {
        // Crossing 0° Meṣa boundary
        inHouse = (deg >= start || deg < end);
      }

      if (inHouse) {
        assignedBhava = i + 1;
        break;
      }
    }

    const shifted = (assignedBhava !== houseInRashiChart);
    chalita[key] = {
      planetName: key,
      trueLongitudeDeg: Number(deg.toFixed(4)),
      dms: formatDMS(deg),
      rashiIndex,
      rashiName: RASHI_NAMES[rashiIndex],
      rashiSign,
      houseInRashiChart,
      assignedBhava,
      bhavaName: BHAVA_CLASSIFICATION[assignedBhava - 1].name,
      purusartha: BHAVA_CLASSIFICATION[assignedBhava - 1].purusartha,
      bhavaGuna: BHAVA_CLASSIFICATION[assignedBhava - 1].guna,
      isShiftedFromRashi: shifted,
    };
  }

  return chalita;
}

// ── 6. The 3 Guṇa (त्रिगुण) Composite Cosmic Equilibrium Matrix ────────────────
/**
 * Calculates the exact Guṇa (Sattva, Rajas, Tamas) balance of the entire cosmic sky
 * at any moment, integrating all 4 pillars: 27 Nakṣatras, 12 Bhāvas, 9 Grahas, and 12 Rāśis.
 */
function computeTriGunaEquilibriumMatrix(grahaPositions, bhavaChalita) {
  let scoreSattva = 0.0;
  let scoreRajas = 0.0;
  let scoreTamas = 0.0;

  const breakdown = [];

  for (const [key, c] of Object.entries(bhavaChalita)) {
    const pKey = key.toLowerCase();
    const gInfo = GRAHA_GUNAS[pKey] || { guna: 'Rajas', weight: 2 };

    // 1. Graha Inherent Guṇa (Weight = 3)
    const gGuna = gInfo.guna;
    const gWeight = 3.0;

    // 2. Nakṣatra Guṇa (Weight = 2)
    const nakIdx = Math.floor(c.trueLongitudeDeg / (360.0 / 27.0));
    const nak = NAKSHATRA_TRAIGUNYA_CATALOG[nakIdx] || NAKSHATRA_TRAIGUNYA_CATALOG[0];
    const nGuna = nak.cycleGuna;
    const nWeight = 2.0;

    // 3. Bhāva Puruṣārtha Guṇa (Weight = 2)
    const bGuna = c.bhavaGuna;
    const bWeight = 2.0;

    // Add up
    const addGuna = (g, w) => {
      if (g === 'Sattva') scoreSattva += w;
      else if (g === 'Rajas') scoreRajas += w;
      else if (g === 'Tamas') scoreTamas += w;
    };

    addGuna(gGuna, gWeight);
    addGuna(nGuna, nWeight);
    addGuna(bGuna, bWeight);

    breakdown.push({
      graha: key,
      grahaGuna: gGuna,
      nakshatra: nak.name,
      nakshatraParyayaGuna: nGuna,
      bhava: c.assignedBhava,
      bhavaGuna: bGuna,
      totalWeight: gWeight + nWeight + bWeight,
    });
  }

  const totalScore = scoreSattva + scoreRajas + scoreTamas;
  const pctSattva = Number(((scoreSattva / totalScore) * 100).toFixed(2));
  const pctRajas = Number(((scoreRajas / totalScore) * 100).toFixed(2));
  const pctTamas = Number(((scoreTamas / totalScore) * 100).toFixed(2));

  // Determine dominant temperament (प्रकृति)
  let prakriti = 'Sāttvika';
  if (pctRajas > pctSattva && pctRajas > pctTamas) {
    prakriti = pctSattva > pctTamas ? 'Rājasika-Sāttvika' : 'Rājasika-Tāmasika';
  } else if (pctTamas > pctSattva && pctTamas > pctRajas) {
    prakriti = pctRajas > pctSattva ? 'Tāmasika-Rājasika' : 'Tāmasika-Sāttvika';
  } else {
    prakriti = pctRajas > pctTamas ? 'Sāttvika-Rājasika' : 'Sāttvika-Tāmasika';
  }

  return {
    scores: {
      sattva: Number(scoreSattva.toFixed(1)),
      rajas: Number(scoreRajas.toFixed(1)),
      tamas: Number(scoreTamas.toFixed(1)),
      total: Number(totalScore.toFixed(1)),
    },
    percentages: {
      sattva: pctSattva,
      rajas: pctRajas,
      tamas: pctTamas,
    },
    dominantPrakriti: prakriti,
    breakdown,
  };
}

// ── 7. Master Unified Evaluator (Four Pillars Integrated) ───────────────────
/**
 * Master evaluator unifying the 4 cosmic pillars:
 * 27 Nakṣatras + 12 Bhāvas + 9 Grahas + 3 Guṇas.
 */
function evaluateFourPillarsCosmicSystem(params = {}) {
  const ahargana = params.ahargana !== undefined ? BigInt(params.ahargana) : 1872865n;
  // the tick: spandas of the turn since the civil day's start (D1c). The default is the instant this engine has always used,
  // 152,658,675,089/1,640,250,000,000 of the civil day (02:14:01.6), as the nearest spanda of the turn (22 ns earlier)
  const spandaTick = params.spandaTick !== undefined ? BigInt(params.spandaTick) : 61230648697n;
  const ishtakalaGhati = params.ishtakalaGhati !== undefined ? params.ishtakalaGhati : 27.2692; // ~10h 55m
  const palabhaAngula = params.palabhaAngula !== undefined ? params.palabhaAngula : UJJAIN_PALABHA_ANGULA; // the site's palabhā (meridian.js φ by the text's 24 jyās, D-TIER)

  // 1. 9 Grahas (Sūrya-Siddhānta 4-Step Spashta)
  const dayFracQ = daysOfTurnSpandas(spandaTick);
  const aharganaQ = new Rational(ahargana, 1n).add(dayFracQ);
  const tier = params.tier === 'patha' ? 'patha' : 'bija';                 // bīja: the bīja grahas and the udaya-bīja lagna; patha: the text
  const GE = require('./purnanka-graha-engine');
  const allSpashta = tier === 'bija' ? GE.computeAllSpashtaGrahasBija(aharganaQ) : GE.computeAllSpashtaGrahasPatha(aharganaQ, { patha: params.patha });

  const grahas = {
    Sun: { trueLongitudeDeg: allSpashta.sun.spashtaDeg },
    Moon: { trueLongitudeDeg: allSpashta.moon.spashtaDeg },
    Mars: { trueLongitudeDeg: allSpashta.mars.spashtaDeg },
    Mercury: { trueLongitudeDeg: allSpashta.mercury.spashtaDeg },
    Jupiter: { trueLongitudeDeg: allSpashta.jupiter.spashtaDeg },
    Venus: { trueLongitudeDeg: allSpashta.venus.spashtaDeg },
    Saturn: { trueLongitudeDeg: allSpashta.saturn.spashtaDeg },
    Rahu: { trueLongitudeDeg: allSpashta.rahu.spashtaDeg },
    Ketu: { trueLongitudeDeg: allSpashta.ketu.spashtaDeg },
  };

  // 2. 12 Bhāvas (Lagna, MC, Śrīpati Cusps, Sandhis)
  //    (the text's lagna takes the sāyana Sun: SS 3.10 adds the text's own ayanāṃśa — it was missing here before 2026-10-21)
  let lagnaAndMC;
  if (tier === 'bija') {
    const L = require('./udaya-bija').lagna(aharganaQ.toNumber(), params.latitudeDeg !== undefined ? params.latitudeDeg : require('./meridian.js').UJJAYINI_LAT_DEG, params.longitudeDeg !== undefined ? params.longitudeDeg : require('./meridian.js').MERIDIAN_DEG);
    lagnaAndMC = { lagnaDeg: L.lagna, madhyaLagnaDeg: L.madhyaLagna, mcDeg: L.madhyaLagna, ayanamshaDeg: L.ayanamsha, epsilonDeg: L.eps, model: 'udaya-bīja (bīja tier)' };
  } else {
    const kaliYears = aharganaQ.toNumber() * 4320000 / 1577917828;
    const ayan = params.patha === 'shuddha' ? require('./purnanka-siddhanta-advanced').computeAyanamsha(kaliYears - 3101, 'surya_siddhanta') : require('./udaya-bija').ayanamsha(aharganaQ.toNumber());
    lagnaAndMC = computeSiddhanticLagnaAndMC(allSpashta.sun.spashtaDeg, ishtakalaGhati, palabhaAngula, ayan);
  }
  const bhavaSphuta = computeSripatiBhavaSphuta(lagnaAndMC.lagnaDeg, lagnaAndMC.mcDeg);

  // 3. Bhāva Chalita (Planets placed in the 12 houses)
  const chalita = evaluateBhavaChalita(grahas, bhavaSphuta);

  // 4. 3 Guṇas (Composite Equilibrium Matrix)
  const triGuna = computeTriGunaEquilibriumMatrix(grahas, chalita);

  return {
    pillars: {
      nakshatrasTotal: 27,
      bhavasTotal: 12,
      grahasTotal: 9,
      gunasTotal: 3,
    },
    lagna: {
      deg: lagnaAndMC.lagnaDeg,
      dms: formatDMS(lagnaAndMC.lagnaDeg),
      rashi: RASHI_NAMES[Math.floor(lagnaAndMC.lagnaDeg / 30)],
    },
    madhyaLagna: {
      deg: lagnaAndMC.madhyaLagnaDeg,
      dms: formatDMS(lagnaAndMC.madhyaLagnaDeg),
      rashi: RASHI_NAMES[Math.floor(lagnaAndMC.madhyaLagnaDeg / 30)],
    },
    bhavaSphuta,
    bhavaChalita: chalita,
    triGunaEquilibrium: triGuna,
  };
}

function formatDMS(deg) {
  let d = deg % 360;
  if (d < 0) d += 360;
  const dInt = Math.floor(d);
  const mFloat = (d - dInt) * 60;
  const mInt = Math.floor(mFloat);
  const sInt = Math.round((mFloat - mInt) * 60);
  return `${dInt}° ${mInt}' ${sInt}''`;
}

module.exports = {
  NAKSHATRA_TRAIGUNYA_CATALOG,
  BHAVA_CLASSIFICATION,
  GRAHA_GUNAS,
  computeSiddhanticRisingTimes,
  computeSiddhanticLagnaAndMC,
  computeSripatiBhavaSphuta,
  evaluateBhavaChalita,
  computeTriGunaEquilibriumMatrix,
  evaluateFourPillarsCosmicSystem,
};
