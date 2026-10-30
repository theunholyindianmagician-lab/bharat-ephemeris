'use strict';
/**
 * प्रमाण: पाठ BPHS ch. 6–7 (the ṣoḍaśavarga and the vargas to D60; D150 as given) · गणित
 * parashara-hora-vargas.js — Bṛhat Parāśara Horā Śāstra Ṣoḍaśavargas & Nādī Micro-Charts
 *
 * Implements the complete divisional chart hierarchy from BPHS Chapters 6–7:
 * - 16 Classical Ṣoḍaśavargas (D1, D2, D3, D4, D7, D9, D10, D12, D16, D20, D24, D27, D30, D40, D45, D60)
 * - Complete 60-Ṣaṣṭyaṃśa Deity Matrix (Ghora, Rākṣasa, Deva, Yakṣa, etc.)
 * - Micro-Nādī D150 (Candra Kalā Nādī: 150 Nādī Aṃśas × 2 Pūrva/Uttara = 300 divisions per sign, 6' per slice)
 * - Vaiśeṣikāṃśa & Varga Bala dignities (Pārijāta, Gopura, Siṃhāsana, Pārāvata, Devaloka, Airāvata)
 *
 * All boundaries and cusp transitions are evaluated on the exact rational Spanda lattice.
 */

const { Rational, Q, N_SPANDAS } = require('./spanda-lattice');

// ── 1. The 12 Rāśi Names, Elements, and Movability ──────────────────────────
const RASHIS = [
  { index: 0,  name: 'Meṣa (मेष)',       lord: 'Mars',    lordSa: 'Maṅgala', element: 'Agni',  nature: 'Chara (चर)' },
  { index: 1,  name: 'Vṛṣabha (वृषभ)',   lord: 'Venus',   lordSa: 'Śukra',   element: 'Pṛthvī', nature: 'Sthira (स्थिर)' },
  { index: 2,  name: 'Mithuna (मिथुन)',  lord: 'Mercury', lordSa: 'Budha',   element: 'Vāyu',  nature: 'Dvisvabhāva (द्विस्वभाव)' },
  { index: 3,  name: 'Karka (कर्क)',     lord: 'Moon',    lordSa: 'Candra',  element: 'Jala',  nature: 'Chara (चर)' },
  { index: 4,  name: 'Siṃha (सिंह)',     lord: 'Sun',     lordSa: 'Sūrya',   element: 'Agni',  nature: 'Sthira (स्थिर)' },
  { index: 5,  name: 'Kanyā (कन्या)',    lord: 'Mercury', lordSa: 'Budha',   element: 'Pṛthvī', nature: 'Dvisvabhāva (द्विस्वभाव)' },
  { index: 6,  name: 'Tulā (तुला)',      lord: 'Venus',   lordSa: 'Śukra',   element: 'Vāyu',  nature: 'Chara (चर)' },
  { index: 7,  name: 'Vṛścika (वृश्चिक)', lord: 'Mars',   lordSa: 'Maṅgala', element: 'Jala',  nature: 'Sthira (स्थिर)' },
  { index: 8,  name: 'Dhanu (धनु)',      lord: 'Jupiter', lordSa: 'Guru',    element: 'Agni',  nature: 'Dvisvabhāva (द्विस्वभाव)' },
  { index: 9,  name: 'Makara (मकर)',     lord: 'Saturn',  lordSa: 'Śani',    element: 'Pṛthvī', nature: 'Chara (चर)' },
  { index: 10, name: 'Kumbha (कुम्भ)',   lord: 'Saturn',  lordSa: 'Śani',    element: 'Vāyu',  nature: 'Sthira (स्थिर)' },
  { index: 11, name: 'Mīna (मीन)',       lord: 'Jupiter', lordSa: 'Guru',    element: 'Jala',  nature: 'Dvisvabhāva (द्विस्वभाव)' },
];

// ── 2. The 60 Ṣaṣṭyaṃśa Deities (BPHS Chapter 6, Verses 22–38) ──────────────
// Odd Signs: counted 1 to 60. Even Signs: counted in reverse order 60 to 1.
// BPHS 6.33–6.38 (the sixty names in the text's order; śubha = true where the tradition reads the name as auspicious)
const SHASHTYAMSHA_LIST = [
  ['Ghora (घोर)', false], ['Rākṣasa (राक्षस)', false], ['Deva (देव)', true], ['Kubera (कुबेर)', true], ['Yakṣa (यक्ष)', true],
  ['Kinnara (किन्नर)', true], ['Bhraṣṭa (भ्रष्ट)', false], ['Kulaghna (कुलघ्न)', false], ['Garala (गरल)', false], ['Vahni (वह्नि)', false],
  ['Māyā (माया)', false], ['Purīṣaka (पुरीषक)', false], ['Apāṃpati (अपांपति)', true], ['Marutvān (मरुत्वान्)', true], ['Kāla (काल)', false],
  ['Sarpa (सर्प)', false], ['Amṛta (अमृत)', true], ['Indu (इन्दु)', true], ['Mṛdu (मृदु)', true], ['Komala (कोमल)', true],
  ['Heramba (हेरम्ब)', true], ['Brahmā (ब्रह्मा)', true], ['Viṣṇu (विष्णु)', true], ['Maheśvara (महेश्वर)', true], ['Deva (देव)', true],
  ['Ārdra (आर्द्र)', true], ['Kalināśa (कलिनाश)', false], ['Kṣitīśa (क्षितीश)', true], ['Kamalākara (कमलाकर)', true], ['Gulika (गुलिक)', false],
  ['Mṛtyu (मृत्यु)', false], ['Kāla (काल)', false], ['Dāvāgni (दावाग्नि)', false], ['Ghora (घोर)', false], ['Yama (यम)', false],
  ['Kaṇṭaka (कण्टक)', false], ['Sudhā (सुधा)', true], ['Amṛta (अमृत)', true], ['Pūrṇacandra (पूर्णचन्द्र)', true], ['Viṣadagdha (विषदग्ध)', false],
  ['Kulanāśa (कुलनाश)', false], ['Vaṃśakṣaya (वंशक्षय)', false], ['Utpāta (उत्पात)', false], ['Kāla (काल)', false], ['Saumya (सौम्य)', true],
  ['Komala (कोमल)', true], ['Śītala (शीतल)', true], ['Karāladaṃṣṭra (करालदंष्ट्र)', false], ['Candramukhī (चन्द्रमुखी)', true], ['Pravīṇa (प्रवीण)', true],
  ['Kālapāvaka (कालपावक)', false], ['Dhanaḍāyudha (धनडायुध)', false], ['Nirmala (निर्मल)', true], ['Saumya (सौम्य)', true], ['Krūra (क्रूर)', false],
  ['Atiśītala (अतिशीतल)', true], ['Amṛta (अमृत)', true], ['Payodhi (पयोधि)', true], ['Bhramaṇa (भ्रमण)', true], ['Candrarekhā (चन्द्ररेखा)', true],
];
const SHASHTYAMSHA_DEITIES = SHASHTYAMSHA_LIST.map((x) => x[0]);
const SHASHTYAMSHA_SHUBHA = SHASHTYAMSHA_LIST.map((x) => x[1]);

// ── 3. The 150 Candra Kalā Nādī Aṃśas (12' per division) ────────────────────
const NADI_AMSHAS_SAMPLE = [
  'Vasudhā', 'Vaiṣṇavī', 'Brāhmī', 'Kālodakī', 'Jālapradā',
  'Sumedhā', 'Kāntā', 'Kalātikā', 'Ghorā', 'Kumbhinī',
  'Kuṭilā', 'Prabhā', 'Payasvinī', 'Mālā', 'Jagadīśā',
  'Mātā', 'Śobhanā', 'Rūpavatī', 'Kalyāṇī', 'Narmadā',
  'Śaśinī', 'Gajā', 'Bhadrakā', 'Candrikā', 'Vistāriṇī'
];

function getNadiAmshaName(nadiIndex1Based) {
  // only the first 25 of the 150 Candrakalā-nāḍī names are held here; beyond them the name is not served (no cycling)
  if (nadiIndex1Based > NADI_AMSHAS_SAMPLE.length) return null;
  return `${NADI_AMSHAS_SAMPLE[nadiIndex1Based - 1]} (Aṃśa ${nadiIndex1Based})`;
}

// ── 4. Exact Integer Divisional Sign Computation ────────────────────────────

/**
 * Normalizes arcminutes to [0, 21600)
 */
function normArcmin(arcminQ) {
  let a = Rational.from(arcminQ).mod(21600n);
  if (a.lt(0)) a = a.add(21600n);
  return a;
}

/**
 * Computes D1 (Rāśi) Chart position
 * Arcmin / 1800'
 */
function computeD1(arcminQ) {
  const a = normArcmin(arcminQ);
  const rashiIdx = Number(a.n / (a.d * 1800n));
  const remArcmin = a.sub(Q(BigInt(rashiIdx) * 1800n, 1n));
  return {
    division: 'D1',
    name: 'Rāśi (राशी)',
    rashiIndex: rashiIdx,
    rashi: RASHIS[rashiIdx],
    degreeInRashi: Number((remArcmin.toNumber() / 60).toFixed(4)),
    exactArcminInRashi: remArcmin,
  };
}

/**
 * Computes D2 (Horā) Chart position: 15° (900')
 * Odd signs: 0–15° Sun (Leo), 15–30° Moon (Cancer)
 * Even signs: 0–15° Moon (Cancer), 15–30° Sun (Leo)
 */
function computeD2(arcminQ) {
  const d1 = computeD1(arcminQ);
  const isOdd = (d1.rashiIndex % 2 === 0); // 0-based: 0 is Aries (odd sign)
  const isFirstHalf = d1.exactArcminInRashi.lt(900n);

  let horāSignIdx;
  if (isOdd) {
    horāSignIdx = isFirstHalf ? 4 : 3; // 4 = Leo (Sun), 3 = Cancer (Moon)
  } else {
    horāSignIdx = isFirstHalf ? 3 : 4; // 3 = Cancer (Moon), 4 = Leo (Sun)
  }

  return {
    division: 'D2',
    name: 'Horā (होरा)',
    purpose: 'Wealth & Sustenance (सम्पत्ति)',
    rashiIndex: horāSignIdx,
    rashi: RASHIS[horāSignIdx],
    lord: RASHIS[horāSignIdx].lord,
  };
}

/**
 * Computes D3 (Drekkāṇa) Chart position: 10° (600')
 * 1st part (0–10°): Same sign
 * 2nd part (10–20°): 5th from it
 * 3rd part (20–30°): 9th from it
 */
function computeD3(arcminQ) {
  const d1 = computeD1(arcminQ);
  const part = Number(d1.exactArcminInRashi.n / (d1.exactArcminInRashi.d * 600n)); // 0, 1, or 2
  const offset = part === 0 ? 0 : (part === 1 ? 4 : 8); // 1st, 5th, 9th (0-based)
  const drekkanaSignIdx = (d1.rashiIndex + offset) % 12;

  return {
    division: 'D3',
    name: 'Drekkāṇa (द्रेक्काण)',
    purpose: 'Siblings & Courage (भ्रातृ एवं पराक्रम)',
    drekkana: part + 1,
    rashiIndex: drekkanaSignIdx,
    rashi: RASHIS[drekkanaSignIdx],
    lord: RASHIS[drekkanaSignIdx].lord,
  };
}

/**
 * Computes D4 (Caturthāṃśa) Chart position: 7°30' (450')
 * 1st: Same sign; 2nd: 4th; 3rd: 7th; 4th: 10th
 */
function computeD4(arcminQ) {
  const d1 = computeD1(arcminQ);
  const part = Number(d1.exactArcminInRashi.n / (d1.exactArcminInRashi.d * 450n)); // 0, 1, 2, 3
  const signIdx = (d1.rashiIndex + part * 3) % 12;

  return {
    division: 'D4',
    name: 'Caturthāṃśa / Turyāṃśa (चतुर्थांश)',
    purpose: 'Fortune, Property & Fixed Assets (भाग्य एवं सम्पत्ति)',
    pada: part + 1,
    rashiIndex: signIdx,
    rashi: RASHIS[signIdx],
    lord: RASHIS[signIdx].lord,
  };
}

/**
 * Computes D7 (Saptāṃśa) Chart position: 4°17'08.57" (exact rational 1800/7 arcmin)
 * Odd signs: start from same sign
 * Even signs: start from 7th sign
 */
function computeD7(arcminQ) {
  const d1 = computeD1(arcminQ);
  const isOdd = (d1.rashiIndex % 2 === 0);
  const step = new Rational(1800n, 7n);
  const part = Number(d1.exactArcminInRashi.div(step).n / d1.exactArcminInRashi.div(step).d);
  const clampedPart = Math.min(part, 6);

  const startSign = isOdd ? d1.rashiIndex : (d1.rashiIndex + 6) % 12;
  const signIdx = (startSign + clampedPart) % 12;

  return {
    division: 'D7',
    name: 'Saptāṃśa (सप्तांश)',
    purpose: 'Progeny & Dynasty (सन्तान एवं वंश)',
    divisionIndex: clampedPart + 1,
    rashiIndex: signIdx,
    rashi: RASHIS[signIdx],
    lord: RASHIS[signIdx].lord,
  };
}

/**
 * Computes D9 (Navāṃśa) Chart position: 3°20' (200' arcmin)
 * Fire signs (Aries, Leo, Sag): start from Aries (0)
 * Earth signs (Taurus, Virgo, Cap): start from Capricorn (9)
 * Air signs (Gemini, Libra, Aqu): start from Libra (6)
 * Water signs (Cancer, Scorpio, Pisces): start from Cancer (3)
 */
function computeD9(arcminQ) {
  const d1 = computeD1(arcminQ);
  const part = Number(d1.exactArcminInRashi.n / (d1.exactArcminInRashi.d * 200n)); // 0 to 8
  const clampedPart = Math.min(part, 8);

  const elementStarts = [0, 9, 6, 3]; // Fire=Aries(0), Earth=Cap(9), Air=Libra(6), Water=Cancer(3)
  const elementIdx = d1.rashiIndex % 4;
  const startSign = elementStarts[elementIdx];
  const signIdx = (startSign + clampedPart) % 12;

  const nakshatraPada = clampedPart + 1;

  return {
    division: 'D9',
    name: 'Navāṃśa (नवांश)',
    purpose: 'Dharma, Soul & Spouse (धर्म, आत्मबल एवं कलत्र)',
    padaInRashi: nakshatraPada,
    rashiIndex: signIdx,
    rashi: RASHIS[signIdx],
    lord: RASHIS[signIdx].lord,
  };
}

/**
 * Computes D10 (Daśāṃśa) Chart position: 3° (180' arcmin)
 * Odd signs: start from same sign
 * Even signs: start from 9th sign
 */
function computeD10(arcminQ) {
  const d1 = computeD1(arcminQ);
  const isOdd = (d1.rashiIndex % 2 === 0);
  const part = Number(d1.exactArcminInRashi.n / (d1.exactArcminInRashi.d * 180n)); // 0 to 9
  const clampedPart = Math.min(part, 9);

  const startSign = isOdd ? d1.rashiIndex : (d1.rashiIndex + 8) % 12;
  const signIdx = (startSign + clampedPart) % 12;

  return {
    division: 'D10',
    name: 'Daśāṃśa (दशांश)',
    purpose: 'Profession, Power & Karmic Status (कर्म एवं अधिकार)',
    part: clampedPart + 1,
    rashiIndex: signIdx,
    rashi: RASHIS[signIdx],
    lord: RASHIS[signIdx].lord,
  };
}

/**
 * Computes D12 (Dvādaśāṃśa) Chart position: 2°30' (150' arcmin)
 * Always starts from the same sign
 */
function computeD12(arcminQ) {
  const d1 = computeD1(arcminQ);
  const part = Number(d1.exactArcminInRashi.n / (d1.exactArcminInRashi.d * 150n)); // 0 to 11
  const clampedPart = Math.min(part, 11);
  const signIdx = (d1.rashiIndex + clampedPart) % 12;

  return {
    division: 'D12',
    name: 'Dvādaśāṃśa (द्वादशांश)',
    purpose: 'Parents & Ancestral Karma (माता-पिता एवं पितृकर्म)',
    part: clampedPart + 1,
    rashiIndex: signIdx,
    rashi: RASHIS[signIdx],
    lord: RASHIS[signIdx].lord,
  };
}

/**
 * Computes D16 (Ṣoḍaśāṃśa) Chart position: 1°52'30" (112.5' = exact rational 225/2 arcmin)
 * Movable signs: start from Aries (0)
 * Fixed signs: start from Leo (4)
 * Dual signs: start from Sagittarius (8)
 */
function computeD16(arcminQ) {
  const d1 = computeD1(arcminQ);
  const step = new Rational(225n, 2n);
  const part = Number(d1.exactArcminInRashi.div(step).n / d1.exactArcminInRashi.div(step).d);
  const clampedPart = Math.min(part, 15);

  const natureStarts = [0, 4, 8]; // Movable=Aries(0), Fixed=Leo(4), Dual=Sagittarius(8)
  const natureIdx = d1.rashiIndex % 3;
  const signIdx = (natureStarts[natureIdx] + clampedPart) % 12;

  return {
    division: 'D16',
    name: 'Ṣoḍaśāṃśa / Kalāṃśa (षोडशांश)',
    purpose: 'Vehicles, Inner Happiness & Pleasures (वाहन एवं सुख)',
    part: clampedPart + 1,
    rashiIndex: signIdx,
    rashi: RASHIS[signIdx],
    lord: RASHIS[signIdx].lord,
  };
}

/**
 * Computes D20 (Viṃśāṃśa) Chart position: 1°30' (90' arcmin)
 * Movable signs: start from Aries (0)
 * Fixed signs: start from Sagittarius (8)
 * Dual signs: start from Leo (4)
 */
function computeD20(arcminQ) {
  const d1 = computeD1(arcminQ);
  const part = Number(d1.exactArcminInRashi.n / (d1.exactArcminInRashi.d * 90n)); // 0 to 19
  const clampedPart = Math.min(part, 19);

  const natureStarts = [0, 8, 4];
  const natureIdx = d1.rashiIndex % 3;
  const signIdx = (natureStarts[natureIdx] + clampedPart) % 12;

  return {
    division: 'D20',
    name: 'Viṃśāṃśa (विंशांश)',
    purpose: 'Spiritual Practice & Divine Grace (उपासना एवं आध्यात्मिक शक्ति)',
    part: clampedPart + 1,
    rashiIndex: signIdx,
    rashi: RASHIS[signIdx],
    lord: RASHIS[signIdx].lord,
  };
}

/**
 * Computes D24 (Caturviṃśāṃśa / Siddhāṃśa) Chart position: 1°15' (75' arcmin)
 * Odd signs: start from Leo (4)
 * Even signs: start from Cancer (3)
 */
function computeD24(arcminQ) {
  const d1 = computeD1(arcminQ);
  const isOdd = (d1.rashiIndex % 2 === 0);
  const part = Number(d1.exactArcminInRashi.n / (d1.exactArcminInRashi.d * 75n)); // 0 to 23
  const clampedPart = Math.min(part, 23);

  const startSign = isOdd ? 4 : 3;
  const signIdx = (startSign + clampedPart) % 12;

  return {
    division: 'D24',
    name: 'Caturviṃśāṃśa / Siddhāṃśa (सिद्ध्वांश)',
    purpose: 'Learning, Intellect & Vidya (विद्या एवं मेधा)',
    part: clampedPart + 1,
    rashiIndex: signIdx,
    rashi: RASHIS[signIdx],
    lord: RASHIS[signIdx].lord,
  };
}

/**
 * Computes D27 (Saptaviṃśāṃśa / Bhamśa / Nakṣatrāṃśa): 1°06'40" (exact rational 200/3 arcmin)
 * Fire signs: start from Aries (0)
 * Earth signs: start from Cancer (3)
 * Air signs: start from Libra (6)
 * Water signs: start from Capricorn (9)
 */
function computeD27(arcminQ) {
  const d1 = computeD1(arcminQ);
  const step = new Rational(200n, 3n);
  const part = Number(d1.exactArcminInRashi.div(step).n / d1.exactArcminInRashi.div(step).d);
  const clampedPart = Math.min(part, 26);

  const elementStarts = [0, 3, 6, 9];
  const elementIdx = d1.rashiIndex % 4;
  const signIdx = (elementStarts[elementIdx] + clampedPart) % 12;

  return {
    division: 'D27',
    name: 'Saptaviṃśāṃśa / Bhamśa (नक्षत्रांश)',
    purpose: 'Vitality, Strengths & Weaknesses (बल एवं दुर्बलता)',
    part: clampedPart + 1,
    rashiIndex: signIdx,
    rashi: RASHIS[signIdx],
    lord: RASHIS[signIdx].lord,
  };
}

/**
 * Computes D30 (Triṃśāṃśa) Chart position: Unequal planetary portions (BPHS 6.30–32)
 * Odd signs:  0–5° Mars, 5–10° Saturn, 10–18° Jupiter, 18–25° Mercury, 25–30° Venus
 * Even signs: 0–5° Venus, 5–12° Mercury, 12–20° Jupiter, 20–25° Saturn, 25–30° Mars
 */
function computeD30(arcminQ) {
  const d1 = computeD1(arcminQ);
  const isOdd = (d1.rashiIndex % 2 === 0);
  const a = d1.exactArcminInRashi;   // exact rational arcminutes in the sign — boundaries decided on the lattice

  let ruler;
  let assignedSignIdx;

  if (isOdd) {
    if (a.lt(300n))       { ruler = 'Mars';    assignedSignIdx = 0; }  // Meṣa
    else if (a.lt(600n))  { ruler = 'Saturn';  assignedSignIdx = 10; } // Kumbha
    else if (a.lt(1080n)) { ruler = 'Jupiter'; assignedSignIdx = 8; }  // Dhanu
    else if (a.lt(1500n)) { ruler = 'Mercury'; assignedSignIdx = 2; }  // Mithuna
    else                  { ruler = 'Venus';   assignedSignIdx = 6; }  // Tulā
  } else {
    if (a.lt(300n))       { ruler = 'Venus';   assignedSignIdx = 1; }  // Vṛṣabha
    else if (a.lt(720n))  { ruler = 'Mercury'; assignedSignIdx = 5; }  // Kanyā
    else if (a.lt(1200n)) { ruler = 'Jupiter'; assignedSignIdx = 11; } // Mīna
    else if (a.lt(1500n)) { ruler = 'Saturn';  assignedSignIdx = 9; }  // Makara
    else                  { ruler = 'Mars';    assignedSignIdx = 7; }  // Vṛścika
  }

  return {
    division: 'D30',
    name: 'Triṃśāṃśa (त्रिंशांश)',
    purpose: 'Misfortunes, Evil Karma & Arishta (अनिष्ट एवं दोष)',
    ruler,
    rashiIndex: assignedSignIdx,
    rashi: RASHIS[assignedSignIdx],
  };
}

/**
 * Computes D40 (Khavedāṃśa) Chart position: 0°45' (45' arcmin)
 * Odd signs: start from Aries (0)
 * Even signs: start from Libra (6)
 */
function computeD40(arcminQ) {
  const d1 = computeD1(arcminQ);
  const isOdd = (d1.rashiIndex % 2 === 0);
  const part = Number(d1.exactArcminInRashi.n / (d1.exactArcminInRashi.d * 45n));
  const clampedPart = Math.min(part, 39);

  const startSign = isOdd ? 0 : 6;
  const signIdx = (startSign + clampedPart) % 12;

  return {
    division: 'D40',
    name: 'Khavedāṃśa / Caturviṃśatikā (खवेदांश)',
    purpose: 'Auspicious & Inauspicious Destiny (शुभाशुभ फल)',
    part: clampedPart + 1,
    rashiIndex: signIdx,
    rashi: RASHIS[signIdx],
    lord: RASHIS[signIdx].lord,
  };
}

/**
 * Computes D45 (Akṣavedāṃśa) Chart position: 0°40' (40' arcmin)
 * Movable signs: start from Aries (0)
 * Fixed signs: start from Leo (4)
 * Dual signs: start from Sagittarius (8)
 */
function computeD45(arcminQ) {
  const d1 = computeD1(arcminQ);
  const part = Number(d1.exactArcminInRashi.n / (d1.exactArcminInRashi.d * 40n));
  const clampedPart = Math.min(part, 44);

  const natureStarts = [0, 4, 8];
  const natureIdx = d1.rashiIndex % 3;
  const signIdx = (natureStarts[natureIdx] + clampedPart) % 12;

  return {
    division: 'D45',
    name: 'Akṣavedāṃśa (अक्षवेदांश)',
    purpose: 'All-round Moral Character & Integrity (चरित्र एवं निष्ठा)',
    part: clampedPart + 1,
    rashiIndex: signIdx,
    rashi: RASHIS[signIdx],
    lord: RASHIS[signIdx].lord,
  };
}

/**
 * Computes D60 (Ṣaṣṭyaṃśa) Chart position: 0°30' (30' arcmin = 1800" arcsec)
 * Odd signs: deities counted 1 to 60
 * Even signs: deities counted in reverse 60 to 1
 * Sign ruler: same as Dvādaśāṃśa expansion (clampedPart % 12 from same sign)
 */
function computeD60(arcminQ) {
  const d1 = computeD1(arcminQ);
  const isOdd = (d1.rashiIndex % 2 === 0);
  const part = Number(d1.exactArcminInRashi.n / (d1.exactArcminInRashi.d * 30n));
  const clampedPart = Math.min(part, 59); // 0 to 59

  const deityIdx = isOdd ? clampedPart : (59 - clampedPart);
  const deityName = SHASHTYAMSHA_DEITIES[deityIdx];
  const signIdx = (d1.rashiIndex + clampedPart) % 12;

  const isBeneficDeity = SHASHTYAMSHA_SHUBHA[deityIdx];   // BPHS 6.33–6.38: by the sense of the name

  return {
    division: 'D60',
    name: 'Ṣaṣṭyaṃśa (षष्ट्यंश)',
    purpose: 'Past-Life Prārabdha Karma & Root Causality (पूर्वजन्म कृत कर्म)',
    shashtyamshaIndex: clampedPart + 1,
    deityIndex: deityIdx + 1,
    deity: deityName,
    nature: isBeneficDeity ? 'Śubha (Benefic)' : 'Aśubha (Malefic)',
    rashiIndex: signIdx,
    rashi: RASHIS[signIdx],
    lord: RASHIS[signIdx].lord,
  };
}

/**
 * Computes D150 (Candra Kalā Nādī Aṃśa): 12' arcmin (720" arcsec)
 * 150 divisions per sign, each further split into Pūrvabhāga (0–6') & Uttarabhāga (6–12')
 */
function computeD150Nadi(arcminQ) {
  const d1 = computeD1(arcminQ);
  const step = Q(12n, 1n); // 12'
  const part = Number(d1.exactArcminInRashi.div(step).n / d1.exactArcminInRashi.div(step).d);
  const clampedPart = Math.min(part, 149); // 0 to 149

  const arcminInNadi = d1.exactArcminInRashi.sub(Q(BigInt(clampedPart) * 12n, 1n));
  const isPurvaBhaga = arcminInNadi.lt(6n);

  // Candrakalā-nāḍī: counted direct in odd signs, reverse in even signs (as the ṣaṣṭyaṃśa above)
  const isOddSign = (d1.rashiIndex % 2 === 0);
  const nadiIdx1Based = isOddSign ? clampedPart + 1 : 150 - clampedPart;
  const nadiName = getNadiAmshaName(nadiIdx1Based);

  return {
    division: 'D150',
    name: 'Candra Kalā Nādī Aṃśa (चन्द्रकला नाडी अंश)',
    purpose: 'Candrakalā-nāḍī aṃśa (नाड्यंश) — not a BPHS 6 varga',
    source: 'Candrakalā Nāḍī (Deva Keralam) — extension, not Parāśara',
    nadiIndex: nadiIdx1Based,
    nadiName,
    bhaga: isPurvaBhaga ? 'Pūrva Bhāga (0–6\')' : 'Uttara Bhāga (6–12\')',
    arcminWithinNadi: arcminInNadi.toNumber(),
  };
}

/**
 * Computes D5 (Pañcāṃśa) Chart position: 6°00' (360' arcmin)
 * Movable signs: start from Aries (0)
 * Fixed signs: start from Leo (4)
 * Dual signs: start from Sagittarius (8)
 */
function computeD5(arcminQ) {
  const d1 = computeD1(arcminQ);
  const part = Number(d1.exactArcminInRashi.n / (d1.exactArcminInRashi.d * 360n));
  const clampedPart = Math.min(part, 4);

  const starts = [0, 4, 8];
  const signIdx = (starts[d1.rashiIndex % 3] + clampedPart) % 12;

  return {
    division: 'D5',
    name: 'Pañcāṃśa (पञ्चांश)',
    purpose: 'Spiritual Merit, Fame & Punya (पुण्य एवं ख्याति)',
    part: clampedPart + 1,
    rashiIndex: signIdx,
    rashi: RASHIS[signIdx],
    lord: RASHIS[signIdx].lord,
  };
}

/**
 * Computes D6 (Ṣaṣṭhāṃśa) Chart position: 5°00' (300' arcmin)
 * Odd signs: start from Aries (0)
 * Even signs: start from Libra (6)
 */
function computeD6(arcminQ) {
  const d1 = computeD1(arcminQ);
  const isOdd = (d1.rashiIndex % 2 === 0);
  const part = Number(d1.exactArcminInRashi.n / (d1.exactArcminInRashi.d * 300n));
  const clampedPart = Math.min(part, 5);

  const startSign = isOdd ? 0 : 6;
  const signIdx = (startSign + clampedPart) % 12;

  return {
    division: 'D6',
    name: 'Ṣaṣṭhāṃśa (षष्ठांश)',
    purpose: 'Health, Debts, Enemies & Litigation (रोग, ऋण एवं शत्रु)',
    part: clampedPart + 1,
    rashiIndex: signIdx,
    rashi: RASHIS[signIdx],
    lord: RASHIS[signIdx].lord,
  };
}

/**
 * Computes D8 (Aṣṭāṃśa) Chart position: 3°45' (225' arcmin)
 * Movable signs: start from Aries (0)
 * Fixed signs: start from Sagittarius (8)
 * Dual signs: start from Leo (4)
 */
function computeD8(arcminQ) {
  const d1 = computeD1(arcminQ);
  const part = Number(d1.exactArcminInRashi.n / (d1.exactArcminInRashi.d * 225n));
  const clampedPart = Math.min(part, 7);

  const starts = [0, 8, 4];
  const signIdx = (starts[d1.rashiIndex % 3] + clampedPart) % 12;

  return {
    division: 'D8',
    name: 'Aṣṭāṃśa (अष्टांश)',
    purpose: 'Aṣṭamāṃśa: sudden obstacles and transformations (BPHS 6; the text\'s āyuḥ assignment is not served — D11)',
    part: clampedPart + 1,
    rashiIndex: signIdx,
    rashi: RASHIS[signIdx],
    lord: RASHIS[signIdx].lord,
  };
}

/**
 * Computes D11 (Ekādaśāṃśa / Rudrāṃśa) Chart position: 1800'/11 arcmin
 * Movable signs: start from Aries (0)
 * Fixed signs: start from Scorpio (7)
 * Dual signs: start from Sagittarius (8)
 */
function computeD11(arcminQ) {
  const d1 = computeD1(arcminQ);
  const step = new Rational(1800n, 11n);
  const part = Number(d1.exactArcminInRashi.div(step).n / d1.exactArcminInRashi.div(step).d);
  const clampedPart = Math.min(part, 10);

  const starts = [0, 7, 8];
  const signIdx = (starts[d1.rashiIndex % 3] + clampedPart) % 12;

  return {
    division: 'D11',
    name: 'Ekādaśāṃśa / Rudrāṃśa (रुद्रांश)',
    purpose: 'Rudrāṃśa: unearned gains and windfalls (BPHS 6; D11)',
    part: clampedPart + 1,
    rashiIndex: signIdx,
    rashi: RASHIS[signIdx],
    lord: RASHIS[signIdx].lord,
  };
}

/**
 * Computes D72 (Aṣṭottarī Aṃśa): 25' arcmin (72 divisions/sign)
 * 6 cycles of 12 signs
 */
function computeD72(arcminQ) {
  const d1 = computeD1(arcminQ);
  const part = Number(d1.exactArcminInRashi.n / (d1.exactArcminInRashi.d * 25n));
  const clampedPart = Math.min(part, 71);

  const starts = [0, 4, 8];
  const signIdx = (starts[d1.rashiIndex % 3] + (clampedPart % 12)) % 12;

  return {
    division: 'D72',
    name: 'Aṣṭottarī Aṃśa (अष्टोत्तरी अंश)',
    purpose: 'Micro-Karmic Modulations & Planetary Energy Distribution (सूक्ष्म कर्म)',
    part: clampedPart + 1,
    rashiIndex: signIdx,
    rashi: RASHIS[signIdx],
    lord: RASHIS[signIdx].lord,
  };
}

/**
 * Computes D81 (Navanavāṃśa): 200'/9 arcmin (81 divisions/sign)
 * 9 sub-divisions within each Navāṃśa
 */
function computeD81(arcminQ) {
  const d9 = computeD9(arcminQ);
  const step = new Rational(200n, 9n);
  const d1 = computeD1(arcminQ);
  const navStep = new Rational(200n, 1n);
  const navPart = Number(d1.exactArcminInRashi.div(navStep).n / d1.exactArcminInRashi.div(navStep).d);
  const arcInNav = d1.exactArcminInRashi.sub(new Rational(BigInt(Math.min(navPart, 8)) * 200n, 1n));
  const subPart = Math.min(Number(arcInNav.div(step).n / arcInNav.div(step).d), 8);

  const signIdx = (d9.rashiIndex + subPart) % 12;

  return {
    division: 'D81',
    name: 'Navanavāṃśa (नवनवांश)',
    purpose: 'Supreme Spiritual Core of Navāṃśa (अन्तर्चेतना नवांश)',
    part: navPart * 9 + subPart + 1,
    rashiIndex: signIdx,
    rashi: RASHIS[signIdx],
    lord: RASHIS[signIdx].lord,
  };
}

/**
 * Computes D108 (Aṣṭottaraśatāṃśa): 50'/3 arcmin (108 divisions/sign)
 * 9 cycles of 12 signs (Nakṣatra Pāda modulation)
 */
function computeD108(arcminQ) {
  const d1 = computeD1(arcminQ);
  const step = new Rational(50n, 3n);
  const part = Number(d1.exactArcminInRashi.div(step).n / d1.exactArcminInRashi.div(step).d);
  const clampedPart = Math.min(part, 107);

  const starts = [0, 4, 8];
  const signIdx = (starts[d1.rashiIndex % 3] + (clampedPart % 12)) % 12;

  return {
    division: 'D108',
    name: 'Aṣṭottaraśatāṃśa (अष्टोत्तरशतांश)',
    purpose: 'Cosmic Fortune & Sacred Nakṣatra Pāda Alignment (परम भाग्य)',
    part: clampedPart + 1,
    rashiIndex: signIdx,
    rashi: RASHIS[signIdx],
    lord: RASHIS[signIdx].lord,
  };
}

/**
 * Computes D144 (Dvādaśa-Dvādaśāṃśa): 25'/2 arcmin (144 divisions/sign)
 * 12 divisions within each Dvādaśāṃśa
 */
function computeD144(arcminQ) {
  const d12 = computeD12(arcminQ);
  const d1 = computeD1(arcminQ);
  const d12Step = new Rational(150n, 1n);
  const d12Part = Number(d1.exactArcminInRashi.div(d12Step).n / d1.exactArcminInRashi.div(d12Step).d);
  const arcInD12 = d1.exactArcminInRashi.sub(new Rational(BigInt(Math.min(d12Part, 11)) * 150n, 1n));
  const subStep = new Rational(25n, 2n);
  const subPart = Math.min(Number(arcInD12.div(subStep).n / arcInD12.div(subStep).d), 11);

  const signIdx = (d12.rashiIndex + subPart) % 12;

  return {
    division: 'D144',
    name: 'Dvādaśa-Dvādaśāṃśa (द्वादश-द्वादशांश)',
    purpose: 'Deep Ancestral Lineage & Soul Transmigration (कुल परम्परा संस्कार)',
    part: d12Part * 12 + subPart + 1,
    rashiIndex: signIdx,
    rashi: RASHIS[signIdx],
    lord: RASHIS[signIdx].lord,
  };
}

/**
 * Master Ṣoḍaśavarga Evaluator (16 Classical Vargas + D150 Nādī)
 */
function evaluateShodashavargas(arcminQ) {
  const q = Rational.from(arcminQ);
  return {
    d1: computeD1(q),
    d2: computeD2(q),
    d3: computeD3(q),
    d4: computeD4(q),
    d7: computeD7(q),
    d9: computeD9(q),
    d10: computeD10(q),
    d12: computeD12(q),
    d16: computeD16(q),
    d20: computeD20(q),
    d24: computeD24(q),
    d27: computeD27(q),
    d30: computeD30(q),
    d40: computeD40(q),
    d45: computeD45(q),
    d60: computeD60(q),
    d150Nadi: computeD150Nadi(q),
  };
}

/**
 * All 24 vargas + D150: the 16 of BPHS 6 (evaluateShodashavargas) and the later extensions D5, D6, D8, D11, D72, D81,
 * D108, D144, D150 — whose start rules are paddhati (later usage), not Parāśara's verses; each carries `source`.
 */
const EXTENSION_NOTE = 'extension (paddhati) — not a BPHS 6 varga';
function evaluateAll24Vargas(arcminQ) {
  const q = Rational.from(arcminQ);
  const ext = (v) => Object.assign(v, { source: EXTENSION_NOTE });
  return {
    d1: computeD1(q),
    d2: computeD2(q),
    d3: computeD3(q),
    d4: computeD4(q),
    d5: ext(computeD5(q)),
    d6: ext(computeD6(q)),
    d7: computeD7(q),
    d8: ext(computeD8(q)),
    d9: computeD9(q),
    d10: computeD10(q),
    d11: ext(computeD11(q)),
    d12: computeD12(q),
    d16: computeD16(q),
    d20: computeD20(q),
    d24: computeD24(q),
    d27: computeD27(q),
    d30: computeD30(q),
    d40: computeD40(q),
    d45: computeD45(q),
    d60: computeD60(q),
    d72: ext(computeD72(q)),
    d81: ext(computeD81(q)),
    d108: ext(computeD108(q)),
    d144: ext(computeD144(q)),
    d150Nadi: computeD150Nadi(q),
  };
}

/**
 * Vaiśeṣikāṃśa (BPHS 7.3–7.10): over the ṣoḍaśavargas, count the vargas where the graha is in its own sign or its
 * exaltation sign (sva-ucca); the count names the aṃśa by the ṣoḍaśavarga ladder (2 Bhedaka … 16 Śrīvallabha).
 */
function computeVaishesikakshaScore(grahaName, arcminQ) {
  const vargas = evaluateShodashavargas(arcminQ);
  const ownSigns = {
    Sun: [4],
    Moon: [3],
    Mars: [0, 7],
    Mercury: [2, 5],
    Jupiter: [8, 11],
    Venus: [1, 6],
    Saturn: [9, 10],
  };
  const uccaSign = { Sun: 0, Moon: 1, Mars: 9, Mercury: 5, Jupiter: 3, Venus: 11, Saturn: 6 };   // BPHS 3.49

  const vargaKeys = ['d1', 'd2', 'd3', 'd4', 'd7', 'd9', 'd10', 'd12', 'd16', 'd20', 'd24', 'd27', 'd30', 'd40', 'd45', 'd60'];
  let beneficialDignityCount = 0;

  for (const k of vargaKeys) {
    const v = vargas[k];
    if (v.lord === grahaName || (ownSigns[grahaName] && ownSigns[grahaName].includes(v.rashiIndex)) || uccaSign[grahaName] === v.rashiIndex) {
      beneficialDignityCount++;
    }
  }

  // BPHS 7.8–7.10, the ṣoḍaśavarga ladder (one name per count)
  const SHODASHA_LADDER = { 2: 'Bhedakāṃśa (भेदकांश)', 3: 'Kusumāṃśa (कुसुमांश)', 4: 'Nāgapuṣpāṃśa (नागपुष्पांश)', 5: 'Kandukāṃśa (कन्दुकांश)',
    6: 'Keralāṃśa (केरलांश)', 7: 'Kalpavṛkṣāṃśa (कल्पवृक्षांश)', 8: 'Candanavanāṃśa (चन्दनवनांश)', 9: 'Pūrṇacandrāṃśa (पूर्णचन्द्रांश)',
    10: 'Uccaiḥśravāṃśa (उच्चैःश्रवांश)', 11: 'Dhanvantaryaṃśa (धन्वन्तर्यंश)', 12: 'Sūryakāntāṃśa (सूर्यकान्तांश)', 13: 'Vidrumāṃśa (विद्रुमांश)',
    14: 'Indrāsanāṃśa (इन्द्रासनांश)', 15: 'Golakāṃśa (गोलकांश)', 16: 'Śrīvallabhāṃśa (श्रीवल्लभांश)' };
  const title = SHODASHA_LADDER[beneficialDignityCount] || 'Sādhāraṇa (साधारण)';

  return {
    graha: grahaName,
    beneficialVargaHits: beneficialDignityCount,
    totalVargasEvaluated: vargaKeys.length,
    vaishesikakshaTitle: title,
    vargas,
  };
}

module.exports = {
  RASHIS,
  SHASHTYAMSHA_DEITIES,
  SHASHTYAMSHA_SHUBHA,
  computeD1,
  computeD2,
  computeD3,
  computeD4,
  computeD5,
  computeD6,
  computeD7,
  computeD8,
  computeD9,
  computeD10,
  computeD11,
  computeD12,
  computeD16,
  computeD20,
  computeD24,
  computeD27,
  computeD30,
  computeD40,
  computeD45,
  computeD60,
  computeD72,
  computeD81,
  computeD108,
  computeD144,
  computeD150Nadi,
  evaluateShodashavargas,
  evaluateAll24Vargas,
  computeVaishesikakshaScore,
};
