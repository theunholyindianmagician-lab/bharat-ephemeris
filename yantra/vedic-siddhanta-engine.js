'use strict';
/**
 * प्रमाण: पाठ SS ch. 3 (tripraśna: śaṅku, palabhā, cara, dinamāna) with Āryabhaṭīya and Siddhānta-śiromaṇi where named · गणित
 * vedic-siddhanta-engine.js — परिपूर्ण वैदिक सिद्धान्त ज्योतिष यन्त्रम्
 *
 * Full-scale, indigenous Indian Astronomical Engine operating strictly according to
 * Sūrya-Siddhānta, Āryabhaṭīya, and Siddhānta-Śiromaṇi traditions:
 *
 * 1. त्रिप्रश्न अधिकार (Tripraśna: Direction, Place, and Time):
 *    - शङ्कु (12-digit gnomon) एवं पलभा (Equinoctial midday shadow)
 *    - अक्षकर्ण, अक्षज्या, लम्बज्या (त्रिज्या R = 3438' पर)
 *    - चरखण्ड, चरज्या, दिनमान (Day length) एवं रात्रिमान (Night length)
 *    - देशान्तर (उज्जयिनी मध्यरेखा से योजन दूरी, उज्जयिनी = 0 योजन)
 *
 * 2. मध्यम एवं अहर्गण अधिकार (Ahargaṇa & Mean Motions):
 *    - सौर वर्ष -> सौर मास -> अधिक मास -> चान्द्र मास -> तिथि -> क्षय तिथि -> अहर्गण
 *    - कल्यादि अहर्गण एवं कल्पादि अहर्गण शुद्ध पूर्णाङ्क अनुपातों में
 *    - वार साधन: (अहर्गण + 5) mod 7
 *    - इष्टकाल: सूर्योदय से व्यतीत काल (घटी, पल, विपल, प्राण, स्पन्द)
 *
 * 3. स्पष्टाधिकार (True Planetary Motions):
 *    - मन्दकेन्द्र, मन्दपरिधि, मन्दफल (Equation of Center)
 *    - 24-ज्या सारणी (R = 3438')
 *    - शीघ्रकेन्द्र, शीघ्रपरिधि, शीघ्रफल
 *    - स्पष्ट ग्रह (True Sidereal Nirāyaṇa Longitudes in राशि, अंश, कला, विकला)
 *
 * 4. पञ्चाङ्ग साधन (The 5 Limbs):
 *    - तिथि, वार, नक्षत्र (पाद सहित), योग, करण
 *    - तिथि-अन्त, नक्षत्र-अन्त, योग-अन्त का स्पन्द-स्तरीय काल
 *
 * 5. षष्ट्यब्द बार्हस्पत्य संवत्सर चक्र (SS 1.55, 14.17: गुरु के भगण से विजयादि):
 *    - प्रभव से क्षय तक 60 संवत्सरों का चक्र
 *
 * 6. वैदिक सङ्कल्प पाठ (Automatic Ritual Saṅkalpa Generator)
 */

const { Rational, Q, N_SPANDAS, integerBisection, SAVANA_DAY_SPANDAS, daysOfTurnSpandas } = require('./spanda-lattice');
const {
  BHAGANAS,
  EPICYCLES,
  SS_JYA_TABLE,
  R_SINE,
  ssSineRational,
  meanLongitudeArcmin,
  mandaphalaArcmin,
  sighraphalaArcmin,
  computeSpashtaGrahaSS,
  computeAllSpashtaGrahasSS,
} = require('./purnanka-graha-engine');
const { UJJAIN_PALABHA_ANGULA } = require('./paramparik-ganita');
const ShastraSphuta = require('./patha/sphuta.js');
const SSUdaya = require('./patha/ss-udaya.js');

// ── 1. 60 बार्हस्पत्य संवत्सरों की नामावली (SS 1.55: प्रभवादि) ─────────────
const SAMVATSARA_NAMES = [
  'प्रभव', 'विभव', 'शुक्ल', 'प्रमोद', 'प्रजापति', 'अङ्गिरा', 'श्रीमुख', 'भाव', 'युवा', 'धाता',
  'ईश्वर', 'बहुधान्य', 'प्रमाथी', 'विक्रम', 'वृष', 'चित्रभानु', 'सुभानु', 'तारण', 'पार्थिव', 'व्यय',
  'सर्वजित्', 'सर्वधारी', 'विरोधी', 'विकृति', 'खर', 'नन्दन', 'विजय', 'जय', 'मन्मथ', 'दुर्मुख',
  'हेमलम्बी', 'विलम्बी', 'विकारी', 'शार्वरी', 'प्लव', 'शुभकृत्', 'शोभन', 'क्रोधी', 'विश्वावसु', 'पराभव',
  'प्लवङ्ग', 'कीलक', 'सौम्य', 'साधारण', 'विरोधकृत्', 'परिधावी', 'प्रमादी', 'आनन्द', 'राक्षस', 'अनल',
  'पिङ्गल', 'कालयुक्त', 'सिद्धार्थी', 'रौद्र', 'दुर्मति', 'दुन्दुभी', 'रुधिरोद्गारी', 'रक्ताक्ष', 'क्रोधन', 'क्षय'
];

// ── 2. 12 राशियाँ एवं स्वामी (12 Rāśis & Lords) ──────────────────────────────
const RASHI_DATA = [
  { index: 0,  name: 'मेष (Meṣa)',       lord: 'मङ्गलः',  element: 'अग्नि', nature: 'चर' },
  { index: 1,  name: 'वृषभ (Vṛṣabha)',   lord: 'शुक्रः',   element: 'पृथ्वी', nature: 'स्थिर' },
  { index: 2,  name: 'मिथुन (Mithuna)',   lord: 'बुधः',    element: 'वायु',  nature: 'द्विस्वभाव' },
  { index: 3,  name: 'कर्क (Karka)',     lord: 'चन्द्रः',  element: 'जल',   nature: 'चर' },
  { index: 4,  name: 'सिंह (Siṃha)',     lord: 'सूर्यः',   element: 'अग्नि', nature: 'स्थिर' },
  { index: 5,  name: 'कन्या (Kanyā)',     lord: 'बुधः',    element: 'पृथ्वी', nature: 'द्विस्वभाव' },
  { index: 6,  name: 'तुला (Tulā)',      lord: 'शुक्रः',   element: 'वायु',  nature: 'चर' },
  { index: 7,  name: 'वृश्चिक (Vṛścika)', lord: 'मङ्गलः',  element: 'जल',   nature: 'स्थिर' },
  { index: 8,  name: 'धनु (Dhanu)',      lord: 'गुरुः',   element: 'अग्नि', nature: 'द्विस्वभाव' },
  { index: 9,  name: 'मकर (Makara)',     lord: 'शनिः',    element: 'पृथ्वी', nature: 'चर' },
  { index: 10, name: 'कुम्भ (Kumbha)',   lord: 'शनिः',    element: 'वायु',  nature: 'स्थिर' },
  { index: 11, name: 'मीन (Mīna)',       lord: 'गुरुः',   element: 'जल',   nature: 'द्विस्वभाव' },
];

// ── 3. 27 नक्षत्र, स्वामी एवं देवता (27 Nakṣatras) ──────────────────────────
const NAKSHATRA_DATA = [
  { index: 1,  name: 'अश्विनी (Aśvinī)',       lord: 'केतुः',   deity: 'अश्विनीकुमारौ' },
  { index: 2,  name: 'भरणी (Bharaṇī)',        lord: 'शुक्रः',   deity: 'यमः' },
  { index: 3,  name: 'कृत्तिका (Kṛttikā)',     lord: 'सूर्यः',   deity: 'अग्निः' },
  { index: 4,  name: 'रोहिणी (Rohiṇī)',       lord: 'चन्द्रः',  deity: 'ब्रह्मा (प्रजापतिः)' },
  { index: 5,  name: 'मृगशिरा (Mṛgaśīrṣā)',    lord: 'मङ्गलः',  deity: 'सोमः' },
  { index: 6,  name: 'आर्द्रा (Ārdrā)',        lord: 'राहुः',   deity: 'रुद्रः' },
  { index: 7,  name: 'पुनर्वसु (Punarvasu)',   lord: 'गुरुः',   deity: 'अदितिः' },
  { index: 8,  name: 'पुष्य (Puṣya)',          lord: 'शनिः',    deity: 'बृहस्पतिः' },
  { index: 9,  name: 'आश्लेषा (Āśleṣā)',      lord: 'बुधः',    deity: 'सर्पाः' },
  { index: 10, name: 'मघा (Maghā)',           lord: 'केतुः',   deity: 'पितरः' },
  { index: 11, name: 'पूर्वाफाल्गुनी (Pūrvāphālgunī)', lord: 'शुक्रः', deity: 'भगः' },
  { index: 12, name: 'उत्तराफाल्गुनी (Uttarāphālgunī)', lord: 'सूर्यः', deity: 'अर्यमा' },
  { index: 13, name: 'हस्त (Hasta)',          lord: 'चन्द्रः',  deity: 'सविता' },
  { index: 14, name: 'चित्रा (Citrā)',         lord: 'मङ्गलः',  deity: 'त्वष्टा' },
  { index: 15, name: 'स्वाती (Svātī)',         lord: 'राहुः',   deity: 'वायुः' },
  { index: 16, name: 'विशाखा (Viśākhā)',       lord: 'गुरुः',   deity: 'इन्द्राग्नी' },
  { index: 17, name: 'अनुराधा (Anurādhā)',     lord: 'शनिः',    deity: 'मित्रः' },
  { index: 18, name: 'ज्येष्ठा (Jyeṣṭhā)',      lord: 'बुधः',    deity: 'इन्द्रः' },
  { index: 19, name: 'मूल (Mūla)',            lord: 'केतुः',   deity: 'निरृतिः' },
  { index: 20, name: 'पूर्वाषाढा (Pūrvāṣāḍhā)', lord: 'शुक्रः',   deity: 'आपः' },
  { index: 21, name: 'उत्तराषाढा (Uttarāṣāḍhā)', lord: 'सूर्यः', deity: 'विश्वेदेवाः' },
  { index: 22, name: 'श्रवण (Śravaṇa)',       lord: 'चन्द्रः',  deity: 'विष्णुः' },
  { index: 23, name: 'धनिष्ठा (Dhaniṣṭhā)',   lord: 'मङ्गलः',  deity: 'वसवः' },
  { index: 24, name: 'शतभिषा (Śatabhiṣā)',    lord: 'राहुः',   deity: 'वरुणः' },
  { index: 25, name: 'पूर्वाभाद्रपदा (Pūrvābhādrapadā)', lord: 'गुरुः', deity: 'अजैकपात्' },
  { index: 26, name: 'उत्तराभाद्रपदा (Uttarābhādrapadā)', lord: 'शनिः', deity: 'अहिर्बुध्न्यः' },
  { index: 27, name: 'रेवती (Revatī)',        lord: 'बुधः',    deity: 'पूषा' },
];

// ── 4. 27 योग (27 Yogas) ────────────────────────────────────────────────────
const YOGA_DATA = [
  'विष्कम्भ', 'प्रीति', 'आयुष्मान्', 'सौभाग्य', 'शोभन',
  'अतिगण्ड', 'सुकर्मा', 'धृति', 'शूल', 'गण्ड',
  'वृद्धि', 'ध्रुव', 'व्याघात', 'हर्षण', 'वज्र',
  'सिद्धि', 'व्यतीपात', 'वरीयान्', 'परिघ', 'शिव',
  'सिद्ध', 'साध्य', 'शुभ', 'शुक्ल', 'ब्रह्म',
  'इन्द्र', 'वैधृति'
];

// ── 5. 7 वार (7 Vāras) ──────────────────────────────────────────────────────
const VARA_DATA = [
  { index: 0, name: 'रविवासरः (भानुवासरः)', lord: 'सूर्यः', deity: 'अग्निः' },
  { index: 1, name: 'सोमवासरः (इन्दुवासरः)', lord: 'चन्द्रः', deity: 'आपः' },
  { index: 2, name: 'मङ्गलवासरः (भौमवासरः)', lord: 'मङ्गलः', deity: 'स्कन्दः' },
  { index: 3, name: 'बुधवासरः (सौम्यवासरः)', lord: 'बुधः', deity: 'विष्णुः' },
  { index: 4, name: 'गुरुवासरः (बृहस्पतिवासरः)', lord: 'गुरुः', deity: 'ब्रह्मा' },
  { index: 5, name: 'शुक्रवासरः (भृगुवासरः)', lord: 'शुक्रः', deity: 'इन्द्राणी' },
  { index: 6, name: 'शनिवासरः (मन्दवासरः)', lord: 'शनिः', deity: 'यमः' },
];

// ── the names of the ṛtus, the months, the tithis and the karaṇas (one list each; the saṅkalpa of paramparik-ganita.js reads them too)
const RITU_NAMES_SA = Object.freeze(['शिशिर', 'वसन्त', 'ग्रीष्म', 'वर्षा', 'शरद्', 'हेमन्त']);          // SS 14.10: two rāśis each from Makara, Śiśira first
const MASA_NAMES_SA = Object.freeze(['चैत्र', 'वैशाख', 'ज्येष्ठ', 'आषाढ', 'श्रावण', 'भाद्रपद', 'आश्विन', 'कार्तिक', 'मार्गशीर्ष', 'पौष', 'माघ', 'फाल्गुन']);   // Caitra first
const TITHI_NAMES_SA = Object.freeze([
  'प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पञ्चमी',
  'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी',
  'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी', 'पूर्णिमा',
  'प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पञ्चमी',
  'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी',
  'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी', 'अमावास्या'
]);                                                                                            // tithi 1..30, śukla then kṛṣṇa
const KARANA_CARA_SA = Object.freeze(['बव', 'बालव', 'कौलव', 'तैतिल', 'गर', 'वणिज', 'विष्टि (भद्रा)']);   // the seven movable, Bava first (SS 2.68)
const KARANA_STHIRA_SA = Object.freeze({ kimstughna: 'किंस्तुघ्न', shakuni: 'शकुनि', catushpada: 'चतुष्पद', naga: 'नाग' });   // the four fixed (SS 2.67)

// ── 6. त्रिप्रश्न अधिकार: पलभा, अक्षकर्ण एवं चरखण्ड साधन ──────────────────────
/**
 * स्थान की पलभा (विषुवद् मध्याह्न शङ्कुच्छाया) से अक्षज्या, लम्बज्या, चरखण्ड
 * और दिनमान-रात्रिमान का साधन (SS 2.60–63).
 * @param {number} palabhaAngula - शङ्कु की पलभा (default: the site's, paramparik-ganita UJJAIN_PALABHA_ANGULA = meridian.js φ by the text's 24 jyās, 5;8,07)
 * @param {number} sayanaSunDeg - सायन सूर्य के अंश [0, 360)
 */
function tripraśnaSādhana(palabhaAngula = UJJAIN_PALABHA_ANGULA, sayanaSunDeg = 0) {
  // 1. अक्षकर्ण (Gnomon Hypotenuse): sqrt(12^2 + palabhā^2)
  const akshaKarna = Math.sqrt(144 + palabhaAngula * palabhaAngula);
  
  // 2. अक्षज्या एवं लम्बज्या (R = 3438 कला में)
  const R = 3438;
  const akshajya = (R * palabhaAngula) / akshaKarna;
  const lambajya = (R * 12) / akshaKarna;

  // 3. सूर्य क्रान्ति साधन (Solar Declination in SS)
  // परमक्रान्ति = 24° = 1440 कला (SS 2.28)
  const sinParamakranti = 1397; // Sin(24°) * 3438
  const sinSayana = Math.sin((sayanaSunDeg * Math.PI) / 180);
  const sinKranti = (sinParamakranti * sinSayana);
  const krantiDeg = (Math.asin(sinKranti / 3438) * 180) / Math.PI;

  // 4. कुज्या (Kujyā) = (क्रान्तिज्या * पलभा) / 12
  const krantijya = sinKranti;
  const kujya = (krantijya * palabhaAngula) / 12;

  // 5. चरज्या (Carajyā) = (कुज्या * R) / द्युज्या
  // द्युज्या = sqrt(R^2 - क्रान्तिज्या^2)
  const dyujya = Math.sqrt(Math.max(1, R * R - krantijya * krantijya));
  const carajya = (kujya * R) / dyujya;
  
  // चरकला (असु/प्राण): 1 असु = भचक्र का 1 कला-परिभ्रमण काल; 6 असु = 1 पल (SS 1.11)
  const caraAsu = (Math.asin(Math.max(-1, Math.min(1, carajya / R))) * 180 / Math.PI) * 60; // in arcmin/asu
  const caraPala = caraAsu / 6.0; // 6 Asu = 1 Pala
  const caraGhati = caraPala / 60.0;

  // 6. दिनमान एवं रात्रिमान (Day and Night length in Ghaṭī):
  // यदि सूर्य उत्तरायण में है तो दिनमान = 30 + 2*चर, यदि दक्षिणायन में है तो दिनमान = 30 - 2*चर
  const dinamanaGhati = 30 + (2 * caraGhati);
  const ratrimanaGhati = 60 - dinamanaGhati;

  return {
    palabhaAngula,
    akshaKarna: Number(akshaKarna.toFixed(3)),
    akshajya: Math.round(akshajya),
    lambajya: Math.round(lambajya),
    krantiDeg: Number(krantiDeg.toFixed(2)),
    isDakshinayana: (sayanaSunDeg % 360 + 360) % 360 >= 90 && (sayanaSunDeg % 360 + 360) % 360 < 270,   // SS 14.9: दक्षिणायन कर्कादि (sāyana 90°–270°), उत्तरायण मकरादि
    isDakshinaGola: krantiDeg < 0,
    caraPala: Number(caraPala.toFixed(2)),
    dinamanaGhati: Number(dinamanaGhati.toFixed(2)),
    dinamanaHours: Number((dinamanaGhati * 0.4).toFixed(2)),
    ratrimanaGhati: Number(ratrimanaGhati.toFixed(2)),
    ratrimanaHours: Number((ratrimanaGhati * 0.4).toFixed(2)),
  };
}

// ── 7. विशुद्ध अहर्गण साधन (Sūrya-Siddhānta Pure Integer Ratios) ──────────────
/**
 * शुद्ध वैदिक अहर्गण साधन:
 * कलि वर्ष -> सौर मास -> अधिक मास -> चान्द्र मास -> तिथि -> क्षय तिथि -> अहर्गण
 */
function computeSiddhanticAhargana(kaliYearsElapsed, elapsedSolarMonths, elapsedTithis) {
  const K = BigInt(kaliYearsElapsed);
  const M = BigInt(elapsedSolarMonths);
  const T = BigInt(elapsedTithis);

  // 1. सौर मास = वर्ष * 12 + व्यतीत मास
  const totalSolarMonths = K * 12n + M;

  // 2. अधिक मास = (सौर मास * 1593336) / 51840000
  const adhimasas = (totalSolarMonths * 1593336n) / 51840000n;
  const totalLunarMonths = totalSolarMonths + adhimasas;

  // 3. कुल तिथियाँ = चान्द्र मास * 30 + व्यतीत तिथियाँ
  const totalTithis = totalLunarMonths * 30n + T;

  // 4. क्षय तिथियाँ = (कुल तिथियाँ * 25082252) / 1603000080
  const kshayatithis = (totalTithis * 25082252n) / 1603000080n;

  // 5. शुद्ध सावन अहर्गण = कुल तिथियाँ - क्षय तिथियाँ
  const ahargana = totalTithis - kshayatithis;

  // 6. वार = (अहर्गण + 5) mod 7 (कलि शुक्रवार से आरम्भ)
  let varaIndex = Number((ahargana + 5n) % 7n);
  if (varaIndex < 0) varaIndex += 7;

  return {
    kaliYears: K,
    solarMonths: totalSolarMonths,
    adhimasas,
    lunarMonths: totalLunarMonths,
    totalTithis,
    kshayatithis,
    ahargana,
    vara: VARA_DATA[varaIndex],
  };
}

// ── 8. इष्टकाल को घटी-पल-विपल-प्राण-स्पन्द में बदलना ──────────────────────────
/**
 * @param {number} ishtakalaGhati - सूर्योदय से बीती घटी [0, 60)
 * @param {number} ishtakalaPala  - सूर्योदय से बीते पल [0, 60)
 * The iṣṭakāla is counted in CIVIL (sāvana) ghaṭī and pala — sixtieths of the civil day, as printed pañcāṅgas count it; on the
 * turn clock (D1c) it is that part of a civil day in spandas of the turn: an exact rational, never whole.
 */
function ishtakalaToSpandas(ishtakalaGhati = 27, ishtakalaPala = 17) {
  // 1 नाक्षत्र अहोरात्र = 60 घटी = 656,100,000,000 स्पन्द (30⁸, D1/D1a); 1 सावन दिन = N·R/S स्पन्द (≈ 657,896,260,837.988)
  // 1 सावन घटी = N·R/(60·S), 1 सावन पल = N·R/(3600·S) स्पन्द (परिमेय)

  const g = BigInt(Math.floor(ishtakalaGhati));
  const p = BigInt(Math.floor(ishtakalaPala));
  const dayFracQ = Q(g * 60n + p, 3600n);                          // civil ghaṭī and pala: sixtieths of the civil day
  const tick = dayFracQ.mul(SAVANA_DAY_SPANDAS);                    // the same instant in spandas of the turn (exact)

  return {
    ghati: Number(g),
    pala: Number(p),
    spandaTick: tick,
    dayFraction: dayFracQ.toNumber(),
  };
}

// ── 9. बार्हस्पत्य 60 संवत्सर चक्र (SS 1.55, 14.17) ──────────────
/**
 * SS 1.55: the mean Jupiter's revolutions × 12 + its signs, counted from Vijaya, mod 60, name the saṃvatsara (the
 * Bārhaspatya year of the mean Jupiter's sign). Given an ahargaṇa the count is exact; the older Kali-year convention
 * (luni-solar Śālivāhana count, (k + 11) mod 60) is kept under `kaliCycleName` for comparison only.
 */
function getSamvatsara(kaliYearsElapsed, aharganaQ) {
  const k = Number(kaliYearsElapsed);
  let idx;
  if (aharganaQ !== undefined) {
    const guruDeg = meanLongitudeArcmin('jupiter', Rational.from(aharganaQ)).toNumber() / 60;   // mean Jupiter (SS 1.31)
    const kalpaDays = Q(1811n * 1577917828n, 4n).add(Rational.from(aharganaQ));                   // days since creation (1.45–1.47)
    const revs = Number(kalpaDays.mul(Q(364220n, 1n)).div(Q(1577917828n, 1n)).n / kalpaDays.mul(Q(364220n, 1n)).div(Q(1577917828n, 1n)).d);
    const signs = Math.floor(guruDeg / 30);
    const VIJAYA = 25;                                                                           // index 25 is the name before Vijaya (index 26): remainder 1 = Vijaya, ss-graha.samvatsara's reading B
    idx = ((revs * 12 + signs) + VIJAYA) % 60;                                                   // 1.55: "vijayādi"
  } else idx = (k + 11) % 60;
  const name = SAMVATSARA_NAMES[idx] || SAMVATSARA_NAMES[0];
  // the eras from the Kali years: Vikrama = Kali − KALI_VIKRAMA, Śaka = Kali − KALI_SHAKA (ss-ahargana.js, the one place they are written)
  const SA = require('./patha/ss-ahargana.js');
  const vikramSamvat = k - SA.KALI_VIKRAMA;
  const shakaSamvat  = k - SA.KALI_SHAKA;

  return {
    samvatsaraName: name,
    samvatsaraIndex: idx,
    kaliCycleName: SAMVATSARA_NAMES[(k + 11) % 60],
    model: aharganaQ !== undefined ? 'SS 1.55 (mean Guru, Vijayādi)' : 'Kali-year convention (k + 11) mod 60',
    kaliSamvat: k,
    vikramSamvat,
    shakaSamvat,
  };
}

// ── 10. सर्वतोभद्र परिपूर्ण वैदिक पञ्चाङ्ग विश्लेषक ────────────────────────────
/**
 * बिना किसी विदेशी दिन-गणना के — सीधे विशुद्ध भारतीय इनपुट (कलि वर्ष, सौर मास, तिथि, इष्टकाल, पलभा) से गणना:
 */
function computeParipurnaVedicEngine({
  kaliYear = 5127,
  solarMonthsElapsed = 6, // चैत्र से भाद्रपद पूर्ण = 6 मास (आश्विन में वर्तमान)
  tithisElapsedInMonth = 5, // 5 तिथि पूर्ण = षष्ठी में वर्तमान
  ishtakalaGhati = 27,
  ishtakalaPala = 17,
  palabhaAngula = UJJAIN_PALABHA_ANGULA, // the site's equinoctial shadow (meridian.js φ by the text's 24 jyās, D-TIER; the 5;8 reading is PALABHA_5_8_ANGULA)
  deshantaraYojana = 0,   // उज्जयिनी = 0 योजन (प्रधान मध्यरेखा)
  tier = 'bija',          // the engine's default: the bīja tier; 'patha' the text tier (patha: 'shuddha' — the text's own numbers)
  patha,
} = {}) {
  const T = { tier, patha };
  // 1. अहर्गण साधन
  const aData = computeSiddhanticAhargana(kaliYear, solarMonthsElapsed, tithisElapsedInMonth);
  const ahargana = aData.ahargana;

  // 2. इष्टकाल स्पन्द साधन
  const ishta = ishtakalaToSpandas(ishtakalaGhati, ishtakalaPala);
  const spandaTick = ishta.spandaTick;

  // 3. संवत्सर साधन (SS 1.55, मध्यम गुरु से)
  const samvat = getSamvatsara(kaliYear, Q(ahargana, 1n));

  // 4. त्रिप्रश्न (पलभा, चरखण्ड एवं दिनमान) — सायन सूर्य = स्पष्ट सूर्य + अयनांश (SS 3.10; अयनांश 3.9–3.12 दोलन)
  // the ayanāṃśa of the places' own frame: the text's 3.9–3.12 on its own numbers, or on measured ones (udaya-bīja) for the bīja
  // tier and the text tier's re-measured numbers
  const ayanamshaDeg = tier === 'patha' && patha === 'shuddha' ? ShastraSphuta.ayanamshaSS(ShastraSphuta.spandasOfDays(ahargana)) : require('./udaya-bija').ayanamsha(Number(ahargana));
  const trueSunDeg = engineTrueSun(Q(ahargana, 1n), T).toNumber() / 60;
  const sayanaSunDeg = ((trueSunDeg + ayanamshaDeg) % 360 + 360) % 360;
  const trip = tripraśnaSādhana(palabhaAngula, sayanaSunDeg);
  // ऋतु (SS 14.10: सायन मकरादि द्वि-राशि = शिशिर…), मास (चैत्रादि, व्यतीत सौर मास से)
  const RITU = RITU_NAMES_SA;
  const rituName = RITU[Math.floor((((sayanaSunDeg - 270) % 360 + 360) % 360) / 60)];
  const MASA = MASA_NAMES_SA;
  const masaName = MASA[((solarMonthsElapsed % 12) + 12) % 12];

  // 5. सूक्ष्म पञ्चाङ्ग (अहर्गण एवं स्पन्द जालक पर)
  const dayFracQ = daysOfTurnSpandas(spandaTick);
  const aharganaQ = new Rational(ahargana, 1n).add(dayFracQ);

  // सूर्य एवं चन्द्रमा के शुद्ध स्फुट (Arcminutes)
  const lSunArcmin = engineTrueSun(aharganaQ, T);
  const lMoonArcmin = engineTrueMoon(aharganaQ, T);

  const lSunDeg = lSunArcmin.toNumber() / 60;
  const lMoonDeg = lMoonArcmin.toNumber() / 60;

  // तिथि: (चन्द्र - सूर्य) / 12°
  let diffDeg = lMoonDeg - lSunDeg;
  if (diffDeg < 0) diffDeg += 360;
  const tithiIndex1Based = Math.floor(diffDeg / 12) + 1;
  const tithiFrac = (diffDeg % 12) / 12;
  const paksha = tithiIndex1Based <= 15 ? 'शुक्ल पक्ष' : 'कृष्ण पक्ष';
  const tithiNamesSanskrit = TITHI_NAMES_SA;
  const tithiName = `${paksha} ${tithiNamesSanskrit[tithiIndex1Based - 1]}`;

  // नक्षत्र: चन्द्रमा / 13° 20'
  const nakIndex1Based = Math.floor(lMoonDeg / (360 / 27)) + 1;
  const nakFrac = (lMoonDeg % (360 / 27)) / (360 / 27);
  const pada = Math.floor(nakFrac * 4) + 1;
  const nakData = NAKSHATRA_DATA[nakIndex1Based - 1] || NAKSHATRA_DATA[0];

  // योग: (सूर्य + चन्द्र) / 13° 20'
  const sumDeg = (lSunDeg + lMoonDeg) % 360;
  const yogaIndex1Based = Math.floor(sumDeg / (360 / 27)) + 1;
  const yogaName = YOGA_DATA[yogaIndex1Based - 1] || YOGA_DATA[0];

  // करण: आधा तिथि = diffDeg / 6°
  const karanaIndex1Based = Math.floor(diffDeg / 6) + 1;
  const karanaData = getTraditionalKarana(karanaIndex1Based);

  // 6. नवग्रह स्फुट (DMS)
  const grahas = computeAllGrahaSphutas(aharganaQ, T);

  // 7. वैदिक सङ्कल्प पाठ
  const sankalpaText = `
ॐ विष्णुर्विष्णुर्विष्णुः श्रीमद्भगवतो महापुरुषस्य विष्णोराज्ञया प्रवर्तमानस्य 
अद्य ब्रह्मणो द्वितीये परार्धे श्रीश्वेतवाराहकल्पे वैवस्वतमन्वन्तरे अष्टाविंशतितमे कलियुगे 
कलिप्रथमचरणे जम्बूद्वीपे भारतवर्षे भरतखण्डे आर्यावर्तैकदेशे पुण्यपवित्रे 
अवन्तिकापुर्यां (उज्जयिनी मध्यरेखायाम्) विक्रम संवत्सरे ${samvat.vikramSamvat} 
${samvat.samvatsaraName} नाम संवत्सरे, शालिवाहन शके ${samvat.shakaSamvat}, 
कलिगताब्दे ${samvat.kaliSamvat}, सूर्ये ${trip.isDakshinayana ? 'दक्षिणायने' : 'उत्तरायणे'}, 
${rituName} ऋतौ, ${masaName} मासे, ${paksha}, ${tithiNamesSanskrit[tithiIndex1Based - 1]} तिथौ, 
${aData.vara.name}, ${nakData.name} नक्षत्रे (${pada} चरणे), ${yogaName} योगे, 
${karanaData.name} करणे, इष्टकाले ${ishta.ghati} घटिकाः ${ishta.pala} पलेषु...
`.trim();

  return {
    pranali: 'विशुद्ध सूर्यसिद्धान्त पूर्णाङ्क प्रणाली (Pure Vedic-Siddhānta Architecture)',
    sthana: {
      nagari: 'अवन्तिका (उज्जयिनी)',
      palabha: `${palabhaAngula} अङ्गुल (विषुवच्छाया)`,
      akshaKarna: trip.akshaKarna + ' अङ्गुल',
      akshajya: trip.akshajya + "'",
      lambajya: trip.lambajya + "'",
      deshantara: `${deshantaraYojana} योजन (शून्य मध्यरेखा)`,
    },
    kalaChakra: {
      samvatsara: samvat.samvatsaraName,
      vikramSamvat: samvat.vikramSamvat,
      shakaSamvat: samvat.shakaSamvat,
      kaliSamvat: samvat.kaliSamvat,
      ayana: trip.isDakshinayana ? 'दक्षिणायन' : 'उत्तरायण',
      ritu: `${rituName} ऋतु`,
      masa: masaName,
      ayanamshaDeg: Number(ayanamshaDeg.toFixed(4)),
      sayanaSunDeg: Number(sayanaSunDeg.toFixed(4)),
      solarMonthsElapsed: aData.solarMonths.toString(),
      adhimasas: aData.adhimasas.toString(),
      lunarMonthsElapsed: aData.lunarMonths.toString(),
      aharganaCivilDays: aData.ahargana.toString(),
      spandaTick: spandaTick.toString(),
      dinamana: `${trip.dinamanaGhati} घटी (${trip.dinamanaHours} घण्टा)`,
      ratrimana: `${trip.ratrimanaGhati} घटी (${trip.ratrimanaHours} घण्टा)`,
      ishtakala: `${ishta.ghati} घटी ${ishta.pala} पल (${(ishta.ghati * 24 + ishta.pala * 0.4).toFixed(1)} मिनट सूर्योदयात्)`,
    },
    panchanga: {
      vara: aData.vara,
      tithi: {
        index: tithiIndex1Based,
        name: tithiName,
        paksha,
        fractionElapsed: Number(tithiFrac.toFixed(4)),
        remainingFraction: Number((1.0 - tithiFrac).toFixed(4)),
      },
      nakshatra: {
        index: nakIndex1Based,
        name: nakData.name,
        pada,
        lord: nakData.lord,
        deity: nakData.deity,
      },
      yoga: {
        index: yogaIndex1Based,
        name: yogaName,
      },
      karana: {
        index: karanaIndex1Based,
        name: karanaData.name,
        type: karanaData.type,
      },
    },
    grahaSphuta: grahas,
    sankalpa: sankalpaText,
  };
}

// ── आन्तरिक सहायक फलन (Internal Helpers) ────────────────────────────────────
// the Sun and Moon of a tier, as arcminutes: the bīja tier (default), or the text tier ({ tier: 'patha', patha })
const bijaArcmin = (aharganaQ, k) => { const lam = require('./bija-samskara').bijaGrahas(Rational.from(aharganaQ).toNumber()).grahas[k].lam; return Q(BigInt(Math.round((((lam % 360) + 360) % 360) * 60 * 1e9)), 1000000000n); };
function tierPlace(k, aharganaQ, T) {
  if (!T || T.tier !== 'patha') return bijaArcmin(aharganaQ, k);
  const GE = require('./purnanka-graha-engine');
  return GE.computeRawSpashtaLongitude(k, aharganaQ, GE.pathaOptions({ patha: T.patha }));
}
function engineTrueSun(aharganaQ, T) {
  if (T) return tierPlace('sun', aharganaQ, T);
  const meanSun = meanLongitudeArcmin('sun', aharganaQ);
  const apogee = meanLongitudeArcmin('sun_apogee', aharganaQ); // SS 1.41: the Sun's mandocca moves 387 rev/kalpa (77°7′48″ at the Kali start) — not a fixed 78°
  const manda = mandaphalaArcmin('sun', meanSun, apogee);
  let truePos = meanSun.add(manda.appliedArcmin).mod(Q(21600n));
  if (truePos.lt(0)) truePos = truePos.add(Q(21600n));
  return truePos;
}

function engineTrueMoon(aharganaQ, T) {
  if (T) return tierPlace('moon', aharganaQ, T);
  const meanMoon = meanLongitudeArcmin('moon', aharganaQ);
  const apogee = meanLongitudeArcmin('moon_apogee', aharganaQ);
  const manda = mandaphalaArcmin('moon', meanMoon, apogee);
  let truePos = meanMoon.add(manda.appliedArcmin).mod(Q(21600n));
  if (truePos.lt(0)) truePos = truePos.add(Q(21600n));
  return truePos;
}

function formatDMS(deg) {
  let d = deg % 360;
  if (d < 0) d += 360;
  const rIdx = Math.floor(d / 30);
  const degInR = d % 30;
  const dInt = Math.floor(degInR);
  const mFloat = (degInR - dInt) * 60;
  const mInt = Math.floor(mFloat);
  const sInt = Math.round((mFloat - mInt) * 60);

  return {
    totalDeg: Number(d.toFixed(4)),
    rashi: RASHI_DATA[rIdx].name,
    dms: `${dInt}° ${mInt}' ${sInt}''`,
    fullText: `${dInt}° ${mInt}' ${sInt}'' ${RASHI_DATA[rIdx].name}`,
  };
}

function computeAllGrahaSphutas(aharganaQ, T = { tier: 'bija' }) {
  const GE = require('./purnanka-graha-engine');
  const all = T.tier === 'patha' ? GE.computeAllSpashtaGrahasPatha(aharganaQ, { patha: T.patha }) : GE.computeAllSpashtaGrahasBija(aharganaQ);

  return {
    सूर्य:   formatDMS(all.sun.spashtaDeg),
    चन्द्र:  formatDMS(all.moon.spashtaDeg),
    मङ्गल:  formatDMS(all.mars.spashtaDeg),
    बुध:    formatDMS(all.mercury.spashtaDeg),
    गुरु:   formatDMS(all.jupiter.spashtaDeg),
    शुक्र:   formatDMS(all.venus.spashtaDeg),
    शनि:   formatDMS(all.saturn.spashtaDeg),
    राहु:   formatDMS(all.rahu.spashtaDeg),
    केतु:   formatDMS(all.ketu.spashtaDeg),
  };
}

function getTraditionalKarana(kIdx) {
  const CARA = KARANA_CARA_SA;
  if (kIdx === 1) return { name: KARANA_STHIRA_SA.kimstughna, type: 'स्थिर' };
  if (kIdx >= 2 && kIdx <= 57) {
    return { name: CARA[(kIdx - 2) % 7], type: 'चर' };
  }
  if (kIdx === 58) return { name: KARANA_STHIRA_SA.shakuni, type: 'स्थिर' };
  if (kIdx === 59) return { name: KARANA_STHIRA_SA.catushpada, type: 'स्थिर' };
  if (kIdx === 60) return { name: KARANA_STHIRA_SA.naga, type: 'स्थिर' };
  return { name: 'अज्ञात', type: 'अवैध' };
}

module.exports = {
  SAMVATSARA_NAMES,
  RASHI_DATA,
  NAKSHATRA_DATA,
  YOGA_DATA,
  VARA_DATA,
  RITU_NAMES_SA,
  MASA_NAMES_SA,
  TITHI_NAMES_SA,
  KARANA_CARA_SA,
  KARANA_STHIRA_SA,
  tripraśnaSādhana,
  computeSiddhanticAhargana,
  ishtakalaToSpandas,
  getSamvatsara,
  computeParipurnaVedicEngine,
};
