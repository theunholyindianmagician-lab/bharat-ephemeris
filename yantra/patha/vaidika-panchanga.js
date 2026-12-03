'use strict';
/**
 * vaidika-panchanga.js — वैदिक पञ्चाङ्ग साधन: Dvādaśāditya solar months (Yajurveda 22.26 /
 * Taittirīya Saṃhitā 4.4.11), 27 Taittirīya Brāhmaṇa 3.1.4 nakṣatra devatās, 108 akṣara-pāda
 * circle, 30 tithi devatās, and complete Vedic Pañcāṅga on canonical N = 30^8 spanda lattice.
 *
 * प्रमाण: पाठ (ऋग्वेद, यजुर्वेद 22.26, तैत्तिरीय संहिता 4.4.11, तैत्तिरीय ब्राह्मण 3.1.4, SS 1.55) · गणित (N = 30^8).
 * Scrubbed of Devanagari digits (AS-32, ASCII digits 0-9 only).
 */

const {
  N_SPANDAS,
  SPANDAS_PER_RASHI,
  SPANDAS_PER_NAKSHATRA,
  SPANDAS_PER_PADA,
  SPANDAS_PER_TITHI,
  SPANDAS_PER_KARANA,
} = require('../spanda-lattice');
const SG = require('./ss-graha.js');
const VS = require('../vedic-siddhanta-engine');

// ── 1. Dvādaśāditya & 12 Vedic Solar Months (Yajurveda 22.26 / TS 4.4.11) ──
const VAIDIKA_DVADASHADITYA_MASA = Object.freeze([
  {
    kramank: 0,
    sauraMasaNama: 'मधु (Madhu)',
    aditya: 'धाता (Dhātā)',
    ritu: 'वसन्त (Vasanta)',
    rashiBhoga: 'मेष (0°–30°)',
    startDeg: 0.0,
    endDeg: 30.0,
    shlokaRef: 'यजुर्वेद 22.26 (मधुश्च माधवश्च वासन्तिकावृतू)',
    tattva: 'अग्नि (Agni / Tejas)',
    bhavanaName: 'धातु-भवन (क्षेत्र: कुज/अग्नि)',
  },
  {
    kramank: 1,
    sauraMasaNama: 'माधव (Mādhava)',
    aditya: 'अर्यमा (Aryamā)',
    ritu: 'वसन्त (Vasanta)',
    rashiBhoga: 'वृषभ (30°–60°)',
    startDeg: 30.0,
    endDeg: 60.0,
    shlokaRef: 'यजुर्वेद 22.26 (माधवश्च वासन्तिकावृतू)',
    tattva: 'पृथ्वी (Pṛthvī)',
    bhavanaName: 'अर्यम-भवन (क्षेत्र: सौम्य/स्थिर)',
  },
  {
    kramank: 2,
    sauraMasaNama: 'शुक्र (Śukra)',
    aditya: 'मित्र (Mitra)',
    ritu: 'ग्रीष्म (Grīṣma)',
    rashiBhoga: 'मिथुन (60°–90°)',
    startDeg: 60.0,
    endDeg: 90.0,
    shlokaRef: 'यजुर्वेद 22.26 (शुक्रश्च शुचिश्च ग्रैष्मावृतू)',
    tattva: 'वायु (Vāyu)',
    bhavanaName: 'मित्र-भवन (क्षेत्र: मिथुन/द्विस्वभाव)',
  },
  {
    kramank: 3,
    sauraMasaNama: 'शुचि (Śuci)',
    aditya: 'वरुण (Varuṇa)',
    ritu: 'ग्रीष्म (Grīṣma)',
    rashiBhoga: 'कर्क (90°–120°)',
    startDeg: 90.0,
    endDeg: 120.0,
    shlokaRef: 'यजुर्वेद 22.26 (शुचिश्च ग्रैष्मावृतू)',
    tattva: 'जल (Jala / Soma)',
    bhavanaName: 'वरुण-भवन (क्षेत्र: सोम/चर)',
  },
  {
    kramank: 4,
    sauraMasaNama: 'नभ / नभस् (Nabha)',
    aditya: 'इन्द्र (Indra)',
    ritu: 'वर्षा (Varṣā)',
    rashiBhoga: 'सिंह (120°–150°)',
    startDeg: 120.0,
    endDeg: 150.0,
    shlokaRef: 'यजुर्वेद 22.26 (नभश्च नभस्यश्च वार्षिकावृतू)',
    tattva: 'तेजस् (Tejas)',
    bhavanaName: 'इन्द्र-भवन (क्षेत्र: सौर्य/स्थिर)',
  },
  {
    kramank: 5,
    sauraMasaNama: 'नभस्य (Nabhasya)',
    aditya: 'विवस्वान् (Vivasvān)',
    ritu: 'वर्षा (Varṣā)',
    rashiBhoga: 'कन्या (150°–180°)',
    startDeg: 150.0,
    endDeg: 180.0,
    shlokaRef: 'यजुर्वेद 22.26 (नभस्यश्च वार्षिकावृतू)',
    tattva: 'पृथ्वी (Pṛthvī)',
    bhavanaName: 'विवस्वद्-भवन (क्षेत्र: कन्या/द्विस्वभाव)',
  },
  {
    kramank: 6,
    sauraMasaNama: 'इष (Iṣa)',
    aditya: 'पर्जन्य (Parjanya)',
    ritu: 'शरद् (Śarat)',
    rashiBhoga: 'तुला (180°–210°)',
    startDeg: 180.0,
    endDeg: 210.0,
    shlokaRef: 'यजुर्वेद 22.26 (इषश्चोर्जश्च शारदावृतू)',
    tattva: 'वायु (Vāyu)',
    bhavanaName: 'पर्जन्य-भवन (क्षेत्र: तुला/साम्य)',
  },
  {
    kramank: 7,
    sauraMasaNama: 'ऊर्ज (Ūrja)',
    aditya: 'त्वष्टा (Tvaṣṭā)',
    ritu: 'शरद् (Śarat)',
    rashiBhoga: 'वृश्चिक (210°–240°)',
    startDeg: 210.0,
    endDeg: 240.0,
    shlokaRef: 'यजुर्वेद 22.26 (ऊर्जश्च शारदावृतू)',
    tattva: 'जल (Jala)',
    bhavanaName: 'त्वष्टृ-भवन (क्षेत्र: कीट/गूढ)',
  },
  {
    kramank: 8,
    sauraMasaNama: 'सह / सहस् (Saha)',
    aditya: 'विष्णु (Viṣṇu)',
    ritu: 'हेमन्त (Hemanta)',
    rashiBhoga: 'धनु (240°–270°)',
    startDeg: 240.0,
    endDeg: 270.0,
    shlokaRef: 'यजुर्वेद 22.26 (सहश्च सहस्यश्च हैमन्तिकावृतू)',
    tattva: 'तेजस् (Tejas)',
    bhavanaName: 'विष्णु-भवन (क्षेत्र: धनु/ज्ञान)',
  },
  {
    kramank: 9,
    sauraMasaNama: 'सहस्य (Sahasya)',
    aditya: 'अंशुमान् (Aṃśumān)',
    ritu: 'हेमन्त (Hemanta)',
    rashiBhoga: 'मकर (270°–300°)',
    startDeg: 270.0,
    endDeg: 300.0,
    shlokaRef: 'यजुर्वेद 22.26 (सहस्यश्च हैमन्तिकावृतू)',
    tattva: 'पृथ्वी (Pṛthvī)',
    bhavanaName: 'अंशुमद्-भवन (क्षेत्र: मकर/कर्म)',
  },
  {
    kramank: 10,
    sauraMasaNama: 'तप / तपस् (Tapa)',
    aditya: 'भग (Bhaga)',
    ritu: 'शिशिर (Śiśira)',
    rashiBhoga: 'कुम्भ (300°–330°)',
    startDeg: 300.0,
    endDeg: 330.0,
    shlokaRef: 'यजुर्वेद 22.26 (तपश्च तपस्यश्च शैशिरावृतू)',
    tattva: 'वायु (Vāyu)',
    bhavanaName: 'भग-भवन (क्षेत्र: कुम्भ/तपस्)',
  },
  {
    kramank: 11,
    sauraMasaNama: 'तपस्य (Tapasya)',
    aditya: 'पूषा (Pūṣā)',
    ritu: 'शिशिर (Śiśira)',
    rashiBhoga: 'मीन (330°–360°)',
    startDeg: 330.0,
    endDeg: 360.0,
    shlokaRef: 'यजुर्वेद 22.26 (तपस्यश्च शैशिरावृतू)',
    tattva: 'जल (Jala)',
    bhavanaName: 'पौष्ण-भवन (क्षेत्र: मीन/मोक्ष)',
  },
]);

const VAIDIKA_ADHIKAMASA_NAMES = Object.freeze({
  samsarpa: 'संसर्प (Saṃsarpa — वैदिक 13वाँ अधिकमास)',
  amhaspati: 'अंहस्पति (Aṃhaspati — वैदिक क्षय/सन्धि मास)',
});

// ── 2. 27 Nakṣatra Devatās (Taittirīya Brāhmaṇa 3.1.4) ──────────────────────
const VAIDIKA_NAKSHATRA_DEVATAS = Object.freeze([
  { index: 1, nakshatra: 'अश्विनी', devata: 'अश्विनीकुमारौ (नासत्यौ)', vedaMantra: 'अश्विभ्यां स्वाहा' },
  { index: 2, nakshatra: 'भरणी', devata: 'यमः', vedaMantra: 'यमाय स्वाहा' },
  { index: 3, nakshatra: 'कृत्तिका', devata: 'अग्निः', vedaMantra: 'अग्नये स्वाहा' },
  { index: 4, nakshatra: 'रोहिणी', devata: 'प्रजापतिः (धाता)', vedaMantra: 'प्रजापतये स्वाहा' },
  { index: 5, nakshatra: 'मृगशीर्षा', devata: 'सोमः (चन्द्रमा)', vedaMantra: 'सोमाय स्वाहा' },
  { index: 6, nakshatra: 'आर्द्रा', devata: 'रुद्रः', vedaMantra: 'रुद्राय स्वाहा' },
  { index: 7, nakshatra: 'पुनर्वसु', devata: 'अदितिः', vedaMantra: 'अदितये स्वाहा' },
  { index: 8, nakshatra: 'पुष्य', devata: 'बृहस्पतिः', vedaMantra: 'बृहस्पतये स्वाहा' },
  { index: 9, nakshatra: 'आश्लेषा', devata: 'सर्पाः', vedaMantra: 'सर्पेभ्यः स्वाहा' },
  { index: 10, nakshatra: 'मघा', devata: 'पितरः', vedaMantra: 'पितृभ्यः स्वाहा' },
  { index: 11, nakshatra: 'पूर्वाफाल्गुनी', devata: 'भगः', vedaMantra: 'भगाय स्वाहा' },
  { index: 12, nakshatra: 'उत्तराफाल्गुनी', devata: 'अर्यमा', vedaMantra: 'अर्यम्णे स्वाहा' },
  { index: 13, nakshatra: 'हस्त', devata: 'सविता', vedaMantra: 'सवित्रे स्वाहा' },
  { index: 14, nakshatra: 'चित्रा', devata: 'त्वष्टा', vedaMantra: 'त्वष्ट्रे स्वाहा' },
  { index: 15, nakshatra: 'स्वाती', devata: 'वायुः', vedaMantra: 'वायवे स्वाहा' },
  { index: 16, nakshatra: 'विशाखा', devata: 'इन्द्राग्नी', vedaMantra: 'इन्द्राग्निभ्यां स्वाहा' },
  { index: 17, nakshatra: 'अनुराधा', devata: 'मित्रः', vedaMantra: 'मित्राय स्वाहा' },
  { index: 18, nakshatra: 'ज्येष्ठा', devata: 'इन्द्रः', vedaMantra: 'इन्द्राय स्वाहा' },
  { index: 19, nakshatra: 'मूल', devata: 'निरृतिः / प्रजापतिः', vedaMantra: 'निरृतये स्वाहा' },
  { index: 20, nakshatra: 'पूर्वाषाढा', devata: 'आपः (जलम्)', vedaMantra: 'अद्भ्यः स्वाहा' },
  { index: 21, nakshatra: 'उत्तराषाढा', devata: 'विश्वेदेवाः', vedaMantra: 'विश्वेभ्यो देवेभ्यः स्वाहा' },
  { index: 22, nakshatra: 'श्रवण', devata: 'विष्णुः', vedaMantra: 'विष्णवे स्वाहा' },
  { index: 23, nakshatra: 'धनिष्ठा', devata: 'वसवः', vedaMantra: 'वसुभ्यः स्वाहा' },
  { index: 24, nakshatra: 'शतभिषा', devata: 'वरुणः', vedaMantra: 'वरुणाय स्वाहा' },
  { index: 25, nakshatra: 'पूर्वाभाद्रपदा', devata: 'अज एकपात्', vedaMantra: 'अजायैकपदे स्वाहा' },
  { index: 26, nakshatra: 'उत्तराभाद्रपदा', devata: 'अहिर्बुध्न्यः', vedaMantra: 'अहिर्बुध्न्याय स्वाहा' },
  { index: 27, nakshatra: 'रेवती', devata: 'पूषा', vedaMantra: 'पूष्णे स्वाहा' },
]);

// ── 3. 108 Nakṣatra-Pāda Akṣara Circle (1 pāda = SPANDAS_PER_PADA) ──────────
const PADA_AKSHARAS_108 = Object.freeze([
  'चू', 'चे', 'चो', 'ला', 'ली', 'लू', 'ले', 'लो', 'अ', 'ई', 'उ', 'ए',
  'ओ', 'वा', 'वी', 'वू', 'वे', 'वो', 'का', 'की', 'कु', 'घ', 'ङ', 'छ',
  'के', 'को', 'हा', 'ही', 'हू', 'हे', 'हो', 'डा', 'डी', 'डू', 'डे', 'डो',
  'मा', 'मी', 'मू', 'मे', 'मो', 'टा', 'टी', 'टू', 'टे', 'टो', 'पा', 'पी',
  'पू', 'ष', 'ण', 'ठ', 'पे', 'पो', 'रा', 'री', 'रू', 'रे', 'रो', 'ता',
  'ती', 'तू', 'ते', 'तो', 'ना', 'नी', 'नू', 'ने', 'नो', 'या', 'यी', 'यू',
  'ये', 'यो', 'भा', 'भी', 'भू', 'धा', 'फा', 'ढा', 'भे', 'भो', 'जा', 'जी',
  'खी', 'खू', 'खे', 'खो', 'गा', 'गी', 'गू', 'गे', 'गो', 'सा', 'सी', 'सू',
  'से', 'सो', 'दा', 'दी', 'दू', 'थ', 'झ', 'ञ', 'दे', 'दो', 'चा', 'ची',
]);

const PADA_CHAKRA_108_CATALOG = Object.freeze(
  Array.from({ length: 108 }, (_, i) => {
    const globalPada1Based = i + 1;
    const nakIdx0 = Math.floor(i / 4);
    const padaInNak = (i % 4) + 1;
    const devataInfo = VAIDIKA_NAKSHATRA_DEVATAS[nakIdx0];
    const startSpanda = BigInt(i) * SPANDAS_PER_PADA;
    const endSpanda = BigInt(i + 1) * SPANDAS_PER_PADA;
    const startDeg = (i * 360.0) / 108.0;
    const endDeg = ((i + 1) * 360.0) / 108.0;
    return Object.freeze({
      globalPada1Based,
      nakshatraIndex1Based: nakIdx0 + 1,
      nakshatraName: devataInfo.nakshatra,
      padaInNakshatra: padaInNak,
      aksharaBeeja: PADA_AKSHARAS_108[i],
      presidingDevata: devataInfo.devata,
      vedaMantra: devataInfo.vedaMantra,
      spanDeg: `${startDeg.toFixed(2)}° – ${endDeg.toFixed(2)}°`,
      startSpanda: startSpanda.toString(),
      endSpanda: endSpanda.toString(),
    });
  })
);

// ── 4. 30 Tithi Devatās (Taittirīya Saṃhitā) ─────────────────────────────────
const VAIDIKA_TITHI_DEVATAS = Object.freeze([
  { tithiNum: 1, name: 'प्रतिपदा', paksha: 'शुक्ल', devata: 'अग्निः', phala: 'हव्य-कव्य, ब्रह्मवर्चस्' },
  { tithiNum: 2, name: 'द्वितीया', paksha: 'शुक्ल', devata: 'अश्विनीकुमारौ / विधाता', phala: 'आरोग्य, सौन्दर्य, सिद्धि' },
  { tithiNum: 3, name: 'तृतीया', paksha: 'शुक्ल', devata: 'गौरी (पार्वती) / विष्णुः', phala: 'सौभाग्य, धन-धान्य' },
  { tithiNum: 4, name: 'चतुर्थी', paksha: 'शुक्ल', devata: 'गणेशः / यमः', phala: 'विघ्न-विनाश, शत्रु-दमन' },
  { tithiNum: 5, name: 'पञ्चमी', paksha: 'शुक्ल', devata: 'सर्पाः (अनन्तादि नाग)', phala: 'ज्ञान, विष-दोष-मुक्ति' },
  { tithiNum: 6, name: 'षष्ठी', paksha: 'शुक्ल', devata: 'कार्तिकेयः (स्कन्दः)', phala: 'बल, पराक्रम, यश' },
  { tithiNum: 7, name: 'सप्तमी', paksha: 'शुक्ल', devata: 'सविता (सूर्यः)', phala: 'तेजस्, आरोग्य, कीर्ति' },
  { tithiNum: 8, name: 'अष्टमी', paksha: 'शुक्ल', devata: 'दुर्गा / शिवः (रुद्रः)', phala: 'शक्ति, अभीष्ट-सिद्धि' },
  { tithiNum: 9, name: 'नवमी', paksha: 'शुक्ल', devata: 'दिक्पालाः / दुर्गा', phala: 'विजय, पुरुषार्थ' },
  { tithiNum: 10, name: 'दशमी', paksha: 'शुक्ल', devata: 'धर्मः / यमः', phala: 'सत्य, धर्म-वृद्धि' },
  { tithiNum: 11, name: 'एकादशी', paksha: 'शुक्ल', devata: 'विश्वेदेवाः / रुद्रः', phala: 'तपस्, उपवास, वैकुण्ठ' },
  { tithiNum: 12, name: 'द्वादशी', paksha: 'शुक्ल', devata: 'विष्णुः (नारायणः)', phala: 'मोक्ष, सर्वपाप-नाश' },
  { tithiNum: 13, name: 'त्रयोदशी', paksha: 'शुक्ल', devata: 'कामदेवः / शिवः', phala: 'प्रेम, प्रीति, सन्तान' },
  { tithiNum: 14, name: 'चतुर्दशी', paksha: 'शुक्ल', devata: 'शिवः (महाकालः)', phala: 'सदाशिव-कृपा, कालजय' },
  { tithiNum: 15, name: 'पूर्णिमा', paksha: 'शुक्ल', devata: 'सोमः (चन्द्रमा)', phala: 'पूर्णता, अमृत, पुष्टि' },
  { tithiNum: 16, name: 'प्रतिपदा', paksha: 'कृष्ण', devata: 'अग्निः', phala: 'यज्ञ-फल, तेज' },
  { tithiNum: 17, name: 'द्वितीया', paksha: 'कृष्ण', devata: 'विधाता', phala: 'शान्ति, कर्म-सिद्धि' },
  { tithiNum: 18, name: 'तृतीया', paksha: 'कृष्ण', devata: 'गौरी', phala: 'मङ्गल' },
  { tithiNum: 19, name: 'चतुर्थी', paksha: 'कृष्ण', devata: 'सङ्कष्टहर गणेशः', phala: 'सङ्कट-निवारण' },
  { tithiNum: 20, name: 'पञ्चमी', paksha: 'कृष्ण', devata: 'नागदेवता', phala: 'भूमि-लाभ' },
  { tithiNum: 21, name: 'षष्ठी', paksha: 'कृष्ण', devata: 'स्कन्दः', phala: 'विजय' },
  { tithiNum: 22, name: 'सप्तमी', paksha: 'कृष्ण', devata: 'सूर्यः', phala: 'आरोग्य' },
  { tithiNum: 23, name: 'अष्टमी', paksha: 'कृष्ण', devata: 'कालभैरवः / कृष्णः', phala: 'भय-मुक्ति, भक्ति' },
  { tithiNum: 24, name: 'नवमी', paksha: 'कृष्ण', devata: 'मातृकाः', phala: 'संरक्षण' },
  { tithiNum: 25, name: 'दशमी', paksha: 'कृष्ण', devata: 'यमः', phala: 'आयु-वृद्धि' },
  { tithiNum: 26, name: 'एकादशी', paksha: 'कृष्ण', devata: 'विष्णुः', phala: 'पुण्य, एकादशी व्रत' },
  { tithiNum: 27, name: 'द्वादशी', paksha: 'कृष्ण', devata: 'हरिः', phala: 'प्रपत्ति' },
  { tithiNum: 28, name: 'त्रयोदशी', paksha: 'कृष्ण', devata: 'प्रदोष शिवः', phala: 'प्रदोष-व्रत-फल' },
  { tithiNum: 29, name: 'चतुर्दशी', paksha: 'कृष्ण', devata: 'रुद्रः (मासिक शिवरात्रि)', phala: 'मोक्ष, कालसर्प-शान्ति' },
  { tithiNum: 30, name: 'अमावस्या', paksha: 'कृष्ण', devata: 'पितरः (अर्यमा)', phala: 'पितृ-तृप्ति, तर्पण, पिण्डदान' },
]);

const DINA_MUHURTA_NAMES = Object.freeze([
  'Rudra', 'Ahi', 'Mitra', 'Pitri', 'Vasu', 'Varaha', 'Vishvedeva', 'Abhijit',
  'Vidhatri', 'Agni', 'Indra', 'Vayu', 'Aryama', 'Bhaga', 'Girisha',
  'Kandala', 'Sarpa', 'Varuna', 'Ayasma', 'Amrita', 'Brahma', 'Vidhi', 'Chandra',
  'Aditi', 'Jiva', 'Vishnu', 'Yama', 'Shiva', 'Brahma-Muhurta', 'Samudra',
]);

// ── 5. 108-Pāda Coordinate Resolver on Canonical N = 30^8 ─────────────────────
function resolve108PadaCoord(spanda) {
  const normSpanda = ((BigInt(spanda) % N_SPANDAS) + N_SPANDAS) % N_SPANDAS;
  const globalIndex0 = Number(normSpanda / SPANDAS_PER_PADA);
  const padaCatalogItem = PADA_CHAKRA_108_CATALOG[globalIndex0];
  const spandaInsidePada = normSpanda % SPANDAS_PER_PADA;
  const padaProgressPct = Number(((Number(spandaInsidePada) / Number(SPANDAS_PER_PADA)) * 100).toFixed(2));
  const sauraMasaIdx0 = Number(normSpanda / SPANDAS_PER_RASHI);
  const dvadashadityaItem = VAIDIKA_DVADASHADITYA_MASA[sauraMasaIdx0];

  return {
    globalPadaIndex: globalIndex0 + 1,
    nakshatraName: padaCatalogItem.nakshatraName,
    padaInNakshatra: padaCatalogItem.padaInNakshatra,
    aksharaBeeja: padaCatalogItem.aksharaBeeja,
    presidingDevata: padaCatalogItem.presidingDevata,
    spandaOffsetInPada: spandaInsidePada.toString(),
    padaProgressPct,
    dvadashadityaMasa: dvadashadityaItem.sauraMasaNama,
    adityaName: dvadashadityaItem.aditya,
    bhavanaName: dvadashadityaItem.bhavanaName,
    spandaTotal: normSpanda.toString(),
    equivalentModernRashiDeg: Number(((Number(normSpanda) / Number(N_SPANDAS)) * 360.0).toFixed(4)),
  };
}

// ── 6. Master Authentic Vedic Pañcāṅga Evaluator ──────────────────────────────
function sadhayahVaidikaPanchanga(options = {}) {
  const ah = options.ahargana !== undefined ? BigInt(options.ahargana) : 1872865n;
  const sS = options.sunSpanda !== undefined ? ((BigInt(options.sunSpanda) % N_SPANDAS) + N_SPANDAS) % N_SPANDAS : 0n;
  const cS = options.moonSpanda !== undefined ? ((BigInt(options.moonSpanda) % N_SPANDAS) + N_SPANDAS) % N_SPANDAS : 0n;
  const ishtakalaGhati = options.ishtakalaGhati !== undefined ? Number(options.ishtakalaGhati) : 30.0;

  const YUGA_5_NAMES = [
    { name: 'संवत्सर (Saṃvatsara)', devata: 'अग्निः' },
    { name: 'परिवत्सर (Parivatsara)', devata: 'सूर्यः' },
    { name: 'इदावत्सर (Idāvatsara)', devata: 'सोमः' },
    { name: 'अनुवत्सर (Anuvatsara)', devata: 'प्रजापतिः (ब्रह्मा)' },
    { name: 'इद्वत्सर (Idvatsara)', devata: 'रुद्रः' },
  ];
  const samvatsaraObj = SG.samvatsara(ah);
  const samvatsaraIdx = samvatsaraObj.prabhavaIndex;
  const samvatsaraNameSa = VS.SAMVATSARA_NAMES[samvatsaraIdx];
  const current5YearYuga = YUGA_5_NAMES[samvatsaraIdx % 5];

  const sunDeg = (Number(sS) / Number(N_SPANDAS)) * 360.0;
  const sauraMasaIdx0 = Math.floor(sunDeg / 30.0) % 12;
  const currentSauraMasa = VAIDIKA_DVADASHADITYA_MASA[sauraMasaIdx0];

  const isUdaksadhana = sunDeg >= 270.0 || sunDeg < 90.0;
  const ayanaInfo = isUdaksadhana
    ? { nama: 'उदगयन (Uttarāyaṇa / देवयान)', devata: 'देवाः', pravritti: 'प्रकाश, ज्ञान, आन्तरिक ऊर्ध्वगमन' }
    : { nama: 'दक्षिणायन (Dakṣiṇāyana / पितृयान)', devata: 'पितरः', pravritti: 'तपस्, संयम, श्राद्ध, कर्म' };
  const rituInfo = currentSauraMasa.ritu;

  let tithiAntara = (cS - sS) % N_SPANDAS;
  if (tithiAntara < 0n) tithiAntara += N_SPANDAS;
  const tithiIndex0 = Number(tithiAntara / SPANDAS_PER_TITHI);
  const tithiData = VAIDIKA_TITHI_DEVATAS[tithiIndex0];
  const tithiGataSpanda = tithiAntara % SPANDAS_PER_TITHI;
  const tithiBhogyaSpanda = SPANDAS_PER_TITHI - tithiGataSpanda;

  const VARESHA_NAMES = [
    { ahar: 'आदित्य-अहर (रविवार)', devata: 'सूर्यः (सविता)' },
    { ahar: 'सोम-अहर (सोमवार)', devata: 'चन्द्रमा (सोमः)' },
    { ahar: 'भौम-अहर (मङ्गलवार)', devata: 'अग्निपुत्र भौमः' },
    { ahar: 'सौम्य-अहर (बुधवार)', devata: 'बुधः (सौम्यः)' },
    { ahar: 'बार्हस्पत्य-अहर (गुरुवार)', devata: 'बृहस्पतिः' },
    { ahar: 'भार्गव-अहर (शुक्रवार)', devata: 'शुक्राचार्यः (भृगुः)' },
    { ahar: 'सौरि-अहर (शनिवार)', devata: 'शनैश्चरः (सौरिः)' },
  ];
  const varaIndex = Number(((ah + 5n) % 7n + 7n) % 7n);
  const currentAhar = VARESHA_NAMES[varaIndex];

  const moonPadaInfo = resolve108PadaCoord(cS);
  const sunPadaInfo = resolve108PadaCoord(sS);

  const YOGA_NAMES = [
    'विष्कम्भ', 'प्रीति', 'आयुष्मान्', 'सौभाग्य', 'शोभन', 'अतिगण्ड', 'सुकर्मा', 'धृति', 'शूल',
    'गण्ड', 'वृद्धि', 'ध्रुव', 'व्याघात', 'हर्षण', 'वज्र', 'सिद्धि', 'व्यतीपात', 'वरीयान्',
    'परिघ', 'शिव', 'सिद्ध', 'साध्य', 'शुभ', 'शुक्ल', 'ब्रह्म', 'ऐन्द्र', 'वैधृति',
  ];
  const yogaYuti = (sS + cS) % N_SPANDAS;
  const yogaIdx0 = Number(yogaYuti / SPANDAS_PER_NAKSHATRA);
  const currentYoga = YOGA_NAMES[yogaIdx0];

  // SS 2.67 verse order: 57 Śakuni, 58 Nāga, 59 Catuṣpada, 0 Kiṃstughna
  const CHARA_KARANA = ['बव', 'बालव', 'कौलव', 'तैतिल', 'गर', 'वणिज', 'विष्टि (भद्रा)'];
  const STHIRA_KARANA = { 57: 'शकुनि', 58: 'नाग', 59: 'चतुष्पाद', 0: 'किंस्तुघ्न' };
  const karanaIdx0 = Number(tithiAntara / SPANDAS_PER_KARANA);
  const karanaNama = STHIRA_KARANA[karanaIdx0] !== undefined
    ? STHIRA_KARANA[karanaIdx0]
    : CHARA_KARANA[(karanaIdx0 - 1) % 7];

  const activeMuhurtaIdx = Math.max(0, Math.min(29, Math.floor(ishtakalaGhati / 2.0)));
  const currentMuhurtaName = DINA_MUHURTA_NAMES[activeMuhurtaIdx];
  const isAbhijitActive = activeMuhurtaIdx === 7;

  let navagrahaVaidikaMandala = null;
  if (options.grahaMandala) {
    navagrahaVaidikaMandala = {};
    for (const [k, v] of Object.entries(options.grahaMandala)) {
      if (v && v.spashtaSpanda !== undefined) {
        const padaRes = resolve108PadaCoord(v.spashtaSpanda);
        navagrahaVaidikaMandala[k] = {
          grahaKey: k,
          spashtaSpanda: v.spashtaSpanda.toString(),
          vaidikaKshetraDevata: padaRes.presidingDevata,
          nakshatraName: padaRes.nakshatraName,
          padaInNakshatra: padaRes.padaInNakshatra,
          globalPadaIndex108: padaRes.globalPadaIndex,
          aksharaBeeja: padaRes.aksharaBeeja,
          dvadashadityaBhavana: padaRes.bhavanaName,
          sauraMasaCategory: padaRes.dvadashadityaMasa,
          degEquivalent: padaRes.equivalentModernRashiDeg,
          isRetrograde: v.isRetrograde || false,
        };
      }
    }
  }

  const sankalpaVakya =
    `ॐ विष्णुर्विष्णुर्विष्णुः। श्रीब्रह्मणो द्वितीये परार्धे, श्वेतवाराहकल्पे, वैवस्वतमन्वन्तरे, अष्टाविंशतितमे युगे कलियुगे, कलिप्रथमचरणे, ` +
    `संवत्सरे ${samvatsaraNameSa} नाम्नि (${current5YearYuga.name}), अयने ${ayanaInfo.nama}, ऋतौ ${rituInfo}, ` +
    `वैदिकसौरमासे ${currentSauraMasa.sauraMasaNama} (आदित्य: ${currentSauraMasa.aditya}), पक्षे ${tithiData.paksha} पक्षे, ` +
    `तिथौ ${tithiData.name} तिथौ (अधिदेवता: ${tithiData.devata}), वासरे ${currentAhar.ahar}, ` +
    `नक्षत्रे ${moonPadaInfo.nakshatraName} नक्षत्रे (पाद ${moonPadaInfo.padaInNakshatra}, अक्षरात्मक पादवर्ण: "${moonPadaInfo.aksharaBeeja}", अधिष्ठातृ देवता: ${moonPadaInfo.presidingDevata}), ` +
    `योगे ${currentYoga} योगे, करणे ${karanaNama} करणे, मुहूर्ते ${currentMuhurtaName} मुहूर्ते...`;

  return {
    shastraPramana: 'ऋग्वेद, यजुर्वेद 22.26, तैत्तिरीय संहिता 4.4.11, तैत्तिरीय ब्राह्मण 3.1.4, SS 1.55',
    panchangaType: 'सम्पूर्ण प्रामाणिक वैदिक पञ्चाङ्ग (Vedic 108-Pada & Dvādaśāditya System)',
    yugaAndSamvatsara: {
      running5YearYuga: current5YearYuga.name,
      yugaPresidingDevata: current5YearYuga.devata,
      samvatsara60: samvatsaraNameSa,
      samvatsaraId1Based: samvatsaraIdx + 1,
    },
    ayana: ayanaInfo,
    ritu: { name: rituInfo },
    sauraMasaDvadasaditya: {
      vaidikaMasa: currentSauraMasa.sauraMasaNama,
      aditya: currentSauraMasa.aditya,
      bhavana: currentSauraMasa.bhavanaName,
      tattva: currentSauraMasa.tattva,
      shloka: currentSauraMasa.shlokaRef,
    },
    paksha: tithiData.paksha,
    tithi: {
      kramank: tithiIndex0 + 1,
      name: tithiData.name,
      paksha: tithiData.paksha,
      devata: tithiData.devata,
      phala: tithiData.phala,
      tithiGataSpanda: tithiGataSpanda.toString(),
      tithiBhogyaSpanda: tithiBhogyaSpanda.toString(),
    },
    aharVara: {
      ahar: currentAhar.ahar,
      devata: currentAhar.devata,
      varaNama: currentAhar.ahar,
      varaIndex,
    },
    nakshatraPada: {
      nakshatraName: moonPadaInfo.nakshatraName,
      pada: moonPadaInfo.padaInNakshatra,
      globalPada108: moonPadaInfo.globalPadaIndex,
      aksharaBeeja: moonPadaInfo.aksharaBeeja,
      presidingDevata: moonPadaInfo.presidingDevata,
      padaProgressPct: moonPadaInfo.padaProgressPct,
    },
    sunPada: {
      nakshatraName: sunPadaInfo.nakshatraName,
      pada: sunPadaInfo.padaInNakshatra,
      globalPada108: sunPadaInfo.globalPadaIndex,
      aksharaBeeja: sunPadaInfo.aksharaBeeja,
      presidingDevata: sunPadaInfo.presidingDevata,
    },
    yoga: { name: currentYoga, kramank: yogaIdx0 + 1 },
    karana: { name: karanaNama, kramank: karanaIdx0 + 1 },
    muhurta: {
      activeMuhurtaName: currentMuhurtaName,
      activeMuhurtaNumber: activeMuhurtaIdx + 1,
      isAbhijitActive,
      abhijitDescription: isAbhijitActive
        ? 'मध्याह्न अभिजित् मुहूर्त (8वाँ मुहूर्त) — सर्वदोषहरं विजयप्रदम्'
        : 'अभिजित् व्यतीत/आगामी',
    },
    navagrahaVaidikaMandala,
    sankalpaVakya,
  };
}

module.exports = Object.freeze({
  VAIDIKA_DVADASHADITYA_MASA,
  VAIDIKA_ADHIKAMASA_NAMES,
  VAIDIKA_NAKSHATRA_DEVATAS,
  PADA_AKSHARAS_108,
  PADA_CHAKRA_108_CATALOG,
  VAIDIKA_TITHI_DEVATAS,
  resolve108PadaCoord,
  sadhayahVaidikaPanchanga,
});
