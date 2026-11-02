'use strict';
/**
 * प्रमाण: पाठ (SS 12.73, 12.75–12.77, 12.80 — the edition's own lines, cited below) · स्वामी-परम्परा (the owner's own sūtra, below,
 * in his name) · भारतीय-सदृश (Muñjāla's dvitīya, Laghumānasa
 * c. 932 CE; Candraśekhara Sāmanta's three lunar corrections, Siddhānta-darpaṇa 1899) · भारतीय-रूप·पुनर्मापित (the amplitudes
 * are measured, bija-patra.json) · the owner's own physics (his N-body sky) — never दर्शन as a proof.
 *
 * bija-vyakhya.js — बीज-व्याख्या: the READING of the phala terms in bija-samskara.js, family by family. The numbers are not here
 * (they are measured and live in bija-patra.json); here is what each family IS, in the text's own words, so that a served term
 * is never a bare coefficient. Owner, 2026-10-31: "likh de".
 *
 * The principle (SS 12.73, 12.75–12.77): the star-wheel is bound at the two poles and driven round by the pravaha wind; the
 * grahas' orbits are bound to it in order (12.73). A higher orbit is large, a lower one small; an equal portion of a large orbit
 * is large, of a small one small (12.75); so a graha on a small orbit completes its revolution in little time, on a large orbit
 * in much (12.76–77) — the same motion in yojanas, different motion in degrees, by the size of the circle the observer measures
 * it on. The phala terms are this rule applied to the CENTRE of each circle: no graha's circle is centred on the observer. The
 * Earth swings about its common point with the Moon; the Sun about its common point with Jupiter (and Saturn); Venus and Mars pull
 * the Earth's own circle; the Moon's circle is pulled by the Sun twice a month and once a year. Each such swing of a centre is
 * seen from the Earth as a small periodic displacement of the graha's place — an amplitude × jyā of a whole-number combination of
 * the text's own means (the arguments D, g, g′, F, Me, V, E, Ma, J, Sa, Ar, Va of bija-samskara.js BASIS). The text names the
 * principle; the paramparā found the first families (Muñjāla, Candraśekhara); the owner's N-body measured every amplitude.
 */

/** the edition's lines for the pāṭha (yantra/patha/editions/surya-siddhanta-full-edition.html) */
const PATHA = Object.freeze({
  verses: ['12.73', '12.75', '12.76', '12.77', '12.80'],
  lines: Object.freeze({ '12.73': 5652, '12.75': 5675, '12.76': 5686, '12.77': 5698, '12.80': 5732 }),
  iast: Object.freeze({
    '12.73': 'bhacakraṃ dhruvayorbaddhaṃ ākṣiptaṃ pravahānilaiḥ । paryetyajasraṃ tannaddhā grahakakṣā yathākramam ।।',
    '12.75': 'upariṣṭasya mahatī kakṣālpādhaḥsthitasya ca । mahatyā kakṣayā bhāgā mahānto alpāstathālpayā ।।',
    '12.76': 'kālenālpena bhagaṇaṃ bhuṅkte alpabhramaṇāśritaḥ । grahaḥ kālena mahatā maṇḍale mahati bhraman ।।',
    '12.77': 'svalpayāto bahūnbhuṅkte bhagaṇānśītadīdhitiḥ । mahatyā kakṣayā gacchantataḥ svalpaṃ śanaiścaraḥ ।।',
    '12.80': 'bhavedbhakakṣā tīkṣṇāṃśorbhramaṇaṃ ṣaṣṭitāḍitam । sarvopariṣṭādbhramati yojanaistairbhamaṇḍalam ।।',
  }),
  /** the owner's own statement of the principle — not a verse of the text; in HIS edition (which he decoded) as a स्वामी-सूत्र, apart from the 500 verses, at editionLine */
  svami: Object.freeze({
    sa: 'समानगतयो नित्यं स्वमार्गेण भ्रमन्ति हि । तथापि दृश्यन्ते विचित्रा गतयः पृथक् ।।',
    iast: 'samānagatayo nityaṃ svamārgeṇa bhramanti hi । tathāpi dṛśyante vicitrā gatayaḥ pṛthak ।।',
    hi: 'सब पिण्ड अपने-अपने मार्ग पर नित्य समान गति से चलते हैं; फिर भी (द्रष्टा के केन्द्र-भेद से) उनकी गतियाँ पृथक् और विचित्र दिखती हैं।',
    by: 'Pardeep Sehrawat (स्वामी), 2026-10-31', pramana: 'स्वामी-परम्परा — his own sūtra on SS 12.73–80, not a verse of the text', editionLine: 6512, editionId: 'svami-12-73-80',
  }),
  /** the owner's further sūtras on the text (स्वामी-परम्परा), each in HIS edition at editionId 'svami-7-9-10-11'; stated by him in his standalone engine, 2026-10-31 */
  svamiSutrani: Object.freeze([
    { on: '7.18–7.20', hi: 'युद्ध-भेद: भेदन d < |B₁−B₂|/2; उल्लेख d ≤ (B₁+B₂)/2; अंशुविमर्द d ≤ (B₁+B₂)/2 + 2 कला; समागम गुरु के साथ 1° के भीतर, अन्यत्र अपसव्य; बिम्ब शीघ्रकर्ण से', by: 'Pardeep Sehrawat (स्वामी), 2026-10-31', pramana: 'स्वामी-परम्परा' },
    { on: '7.21–7.23', hi: 'जयी: उत्तर-विक्षेपी; समान विक्षेप में बड़ा बिम्ब', by: 'Pardeep Sehrawat (स्वामी), 2026-10-31', pramana: 'स्वामी-परम्परा' },
    { on: '10.9', hi: 'शुक्लाङ्गुल = 12·(1 − cos D)/2 (उत्क्रमज्या-रूप), पाठ के रैखिक 10.9 के साथ', by: 'Pardeep Sehrawat (स्वामी), 2026-10-31', pramana: 'स्वामी-परम्परा' },
    { on: '11.1–11.13', hi: 'पात-स्थिति 4.25 घटी; क्रान्ति सायन भोगांश से, चन्द्र-विक्षेप सहित', by: 'Pardeep Sehrawat (स्वामी), 2026-10-31', pramana: 'स्वामी-परम्परा' },
    { on: '12.73–12.80', hi: 'कुल-नामानि: बीज-पत्र के 2004 पदों के 42 कुल — 12 पाठ/परम्परा-नामित, 30 स्वामी-नामित (RATIFIED_FAMILIES), यथा-सेवित अनुमोदित', by: 'Pardeep Sehrawat (स्वामी), ratified 2026-11-02 ("Ratify all")', pramana: 'स्वामी-परम्परा — the family names and the centre-reading are his; the forms measured', editionId: 'svami-kula-nama', editionLine: 6528 },
  ]),
  principle: {
    sa: 'एकैव योजनगतिः, कक्षाभेदेन भागभेदः; न कस्यापि ग्रहस्य कक्षा द्रष्टृकेन्द्रा — केन्द्रचलनं फलम्।',
    hi: 'योजनों में गति एक है, कक्षा के आकार से अंशों में गति अलग दिखती है (12.75–77); और किसी ग्रह की कक्षा का केन्द्र द्रष्टा पर नहीं है — प्रत्येक केन्द्र का झूलना ही फल-संस्कार है।',
    en: 'One motion in yojanas, different motions in degrees by the size of the circle (12.75–77); and no circle is centred on the observer — each centre\'s swing is a phala term.',
  },
});

// BASIS of bija-samskara.js: ['D','g','gp','F','Me','V','E','Ma','J','Sa','kp','Ar','Va']  (E = the Earth's heliocentric mean = Sun + 180°)
const IX = Object.freeze({ D: 0, g: 1, gp: 2, F: 3, Me: 4, V: 5, E: 6, Ma: 7, J: 8, Sa: 9, kp: 10, Ar: 11, Va: 12 });

/** The families, each a whole-number pattern on the basis (any overall sign; any harmonic n ≥ 1 of the pattern where `harmonics`). */
const FAMILIES = Object.freeze([
  { id: 'bhu-candra-kendra', pattern: { D: 1 }, bodies: ['sun'],
    sa: 'भू-चन्द्र-साधारण-केन्द्र-चलनम्', en: 'the Earth swinging about its common point with the Moon, seen as the Sun\'s monthly displacement (argument D, the Moon\'s elongation)',
    pramana: 'पाठ SS 12.75–77 (the centre\'s circle) · the owner\'s own physics · भारतीय-रूप·पुनर्मापित' },
  { id: 'surya-guru-kendra', pattern: { E: 1, J: -1 }, harmonics: true, bodies: ['sun'],
    sa: 'सूर्य-गुरु-साधारण-केन्द्र-चलनम्', en: 'the Sun swinging about its common point with Jupiter (argument E − J and its harmonics; Jupiter\'s own mean J beside it)',
    pramana: 'पाठ SS 12.75–77 · the owner\'s own physics · भारतीय-रूप·पुनर्मापित' },
  { id: 'guru-svamadhya', pattern: { J: 1 }, bodies: ['sun'], sa: 'गुरु-मध्यम-फलम्', en: 'Jupiter\'s own mean as a term on the Sun (the centre\'s slow turn)', pramana: 'the owner\'s own physics · भारतीय-रूप·पुनर्मापित' },
  { id: 'surya-shani-kendra', pattern: { E: 1, Sa: -1 }, harmonics: true, bodies: ['sun'],
    sa: 'सूर्य-शनि-साधारण-केन्द्र-चलनम्', en: 'the Sun swinging about its common point with Saturn (E − Sa, 2E − 2Sa)', pramana: 'पाठ SS 12.75–77 · the owner\'s own physics · भारतीय-रूप·पुनर्मापित' },
  { id: 'shukra-bhu-akarsana', pattern: { V: 1, E: -1 }, harmonics: true, bodies: ['sun'],
    sa: 'शुक्र-भू-कक्षाकर्षणम् (13:8)', en: 'Venus pulling the Earth\'s own circle: V − E and its harmonics — eight Earth years are thirteen Venus returns, so the pull repeats on a pentagram',
    pramana: 'पाठ SS 12.76–77 (periods by orbit size) · the owner\'s own physics · भारतीय-रूप·पुनर्मापित' },
  { id: 'bhauma-bhu-akarsana', pattern: { Ma: 1, E: -1 }, harmonics: true, bodies: ['sun'],
    sa: 'भौम-भू-कक्षाकर्षणम्', en: 'Mars pulling the Earth\'s circle (Ma − E, 2Ma − 2E; its eccentric circle gives 2Ma − E, 3Ma − 2E)', pramana: 'पाठ SS 12.75–77 · the owner\'s own physics · भारतीय-रूप·पुनर्मापित' },
  { id: 'bhauma-manda-yugma', pattern: { Ma: 2, E: -1 }, bodies: ['sun'], sa: 'भौम-मन्द-युग्मम्', en: 'Mars\'s eccentric circle on the Earth (2Ma − E)', pramana: 'the owner\'s own physics · भारतीय-रूप·पुनर्मापित' },
  { id: 'bhauma-manda-yugma-2', pattern: { Ma: 3, E: -2 }, bodies: ['sun'], sa: 'भौम-मन्द-युग्मम् (द्वितीय)', en: 'Mars\'s eccentric circle on the Earth (3Ma − 2E)', pramana: 'the owner\'s own physics · भारतीय-रूप·पुनर्मापित' },
  { id: 'bahya-graha', pattern: null, anyOf: ['Ar', 'Va'], bodies: ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'],
    sa: 'बाह्यग्रह-फलम् (अरुण, वरुण)', en: 'the two bodies beyond Saturn in the owner\'s N-body (the text has neither): their phases on the Sun and the grahas',
    pramana: 'the owner\'s own physics only (P.bahya) · भारतीय-रूप·पुनर्मापित' },
  // the Moon
  { id: 'candra-manda', pattern: { g: 1 }, harmonics: true, bodies: ['moon'], sa: 'चन्द्र-मन्दफलम् (SS 2.39)', en: 'the Moon\'s manda (its anomaly g and harmonics) — the text\'s own first correction', pramana: 'पाठ SS 2.39, 2.43–2.45' },
  { id: 'munjala-dvitiya', pattern: { D: 2, g: -1 }, bodies: ['moon'], sa: 'मुञ्जाल-द्वितीय-संस्कारः (2D − g)', en: 'Muñjāla\'s second correction (Laghumānasa, c. 932 CE): the Sun pulling the Moon\'s apse — the evection', pramana: 'भारतीय-सदृश (Laghumānasa) · पुनर्मापित' },
  { id: 'pakshika', pattern: { D: 2 }, bodies: ['moon'], sa: 'पाक्षिक-संस्कारः (2D)', en: 'the fortnightly term: the Sun pulling the Moon\'s circle twice a month (Candraśekhara Sāmanta, Siddhānta-darpaṇa 1899, found it on his own)', pramana: 'भारतीय-सदृश (Siddhānta-darpaṇa) · पुनर्मापित' },
  { id: 'varshika', pattern: { gp: 1 }, bodies: ['moon'], sa: 'वार्षिक-संस्कारः (g′)', en: 'the yearly term: the Sun\'s own anomaly on the Moon (Candraśekhara Sāmanta)', pramana: 'भारतीय-सदृश (Siddhānta-darpaṇa) · पुनर्मापित' },
  { id: 'pata-samskara', pattern: { F: 2 }, bodies: ['moon'], sa: 'पात-संस्कारः (2F)', en: 'the node term: the Moon\'s place carried from its own circle to the Sun\'s path (SS 2.56–2.58 give the latitude; this is its reflex on the longitude)', pramana: 'पाठ SS 2.56–2.58 (the latitude) · पुनर्मापित' },
  { id: 'candra-graha-akarsana', pattern: null, anyOf: ['V', 'J', 'Ma', 'Sa', 'Me'], bodies: ['moon'], sa: 'चन्द्रे ग्रहाकर्षणम्', en: 'the planets\' pull on the Moon\'s circle (Venus and Jupiter chiefly)', pramana: 'the owner\'s own physics · भारतीय-रूप·पुनर्मापित' },
]);

const sign = (k) => { for (const v of k) if (v) return v > 0 ? 1 : -1; return 1; };
/** The record writes a fixed phase on a Moon term as n × (g′ − E) = −n × (the Sun's mandocca + 180°), a quasi-constant: strip it
 *  (its E count moves onto g′) before reading the argument. Muñjāla's dvitīya is a step of moonAt, not a term, so 2D − g itself
 *  is absent from the record; what remains at 2D − g is its mixing with g′. */
const unphase = (kk, body) => { if (body !== 'moon' || !kk[IX.E]) return kk; const o = kk.slice(); o[IX.gp] += o[IX.E]; o[IX.E] = 0; return o; };
/** families by the SET of basis elements an argument uses (after the named patterns): the pull of one circle on another */
const SUPPORT = Object.freeze([
  { id: 'shukra-bhu-akarsana', set: ['V', 'E'], sa: 'शुक्र-भू-कक्षाकर्षणम् (13:8)', en: 'Venus pulling the Earth\'s circle — any whole-number combination of V and E (8V − 13E is the pentagram itself)', pramana: 'पाठ SS 12.76–77 · the owner\'s own physics · भारतीय-रूप·पुनर्मापित' },
  { id: 'surya-guru-kendra', set: ['E', 'J'], sa: 'सूर्य-गुरु-साधारण-केन्द्र-चलनम्', en: 'the Sun about its common point with Jupiter — any combination of E and J', pramana: 'पाठ SS 12.75–77 · the owner\'s own physics · भारतीय-रूप·पुनर्मापित' },
  { id: 'guru-shani-mahayugma', set: ['J', 'Sa'], sa: 'गुरु-शनि-महायुग्मम् (5:2, षष्ट्यब्द)', en: 'Jupiter and Saturn pulling each other — 2J − 5Sa and its kin (five Jupiter years to two of Saturn: sixty years)', pramana: 'पाठ SS 12.76–77 (periods by orbit) · the owner\'s own physics · भारतीय-रूप·पुनर्मापित' },
  { id: 'surya-guru-shani', set: ['E', 'J', 'Sa'], sa: 'सूर्य-गुरु-शनि-त्रिकम्', en: 'the Sun with both Jupiter and Saturn', pramana: 'the owner\'s own physics · भारतीय-रूप·पुनर्मापित' },
  { id: 'surya-shani-kendra', set: ['E', 'Sa'], sa: 'सूर्य-शनि-साधारण-केन्द्र-चलनम्', en: 'the Sun about its common point with Saturn', pramana: 'पाठ SS 12.75–77 · the owner\'s own physics · भारतीय-रूप·पुनर्मापित' },
  { id: 'bhauma-bhu-akarsana', set: ['Ma', 'E'], sa: 'भौम-भू-कक्षाकर्षणम्', en: 'Mars pulling the Earth\'s circle — any combination of Ma and E', pramana: 'पाठ SS 12.75–77 · the owner\'s own physics · भारतीय-रूप·पुनर्मापित' },
  { id: 'budha-bhu-akarsana', set: ['Me', 'E'], sa: 'बुध-भू-कक्षाकर्षणम्', en: 'Mercury pulling the Earth\'s circle', pramana: 'the owner\'s own physics · भारतीय-रूप·पुनर्मापित' },
  { id: 'bahya-graha', set: null, anyOf: ['Ar', 'Va'], sa: 'बाह्यग्रह-फलम् (अरुण, वरुण)', en: 'the two bodies beyond Saturn in the owner\'s N-body (the text has neither)', pramana: 'the owner\'s own physics only (P.bahya) · भारतीय-रूप·पुनर्मापित' },
  { id: 'candra-graha-akarsana', moon: true, anyOf: ['V', 'J', 'Ma', 'Sa', 'Me'], sa: 'चन्द्रे ग्रहाकर्षणम्', en: 'the planets\' pull on the Moon\'s circle (Venus and Jupiter chiefly)', pramana: 'the owner\'s own physics · भारतीय-रूप·पुनर्मापित' },
  { id: 'candra-dhruva', moon: true, zero: true, sa: 'चन्द्र-ध्रुवकम्', en: 'a constant on the Moon\'s mean (the fixed-phase form of a dhruva)', pramana: 'भारतीय-रूप·पुनर्मापित (a bīja slot in disguise)' },
]);
/** families on a star-planet's own manda-kendra kp (the graha's own eccentric circle), by the SET of basis elements beside kp —
 *  reading proposed 2026-11-02 from the record's 650 unread terms (Maṅgala 235, Budha 142, Śukra 138, Guru 89, Śani 49);
 *  pramāṇa स्वामी-परम्परा (Pardeep Sehrawat) unless the owner names them otherwise */
const OWN = Object.freeze({ mars: 'Ma', mercury: 'Me', jupiter: 'J', venus: 'V', saturn: 'Sa' });
const KP_FAMILIES = Object.freeze([
  { id: 'sva-manda-phala', others: [], sa: 'स्व-मन्दफलम् (kp के हार्मोनिक)', en: 'the graha\'s own eccentric circle beyond the text\'s first manda (2kp, 3kp… on its own mean): the ellipse\'s higher harmonics', pramana: 'पाठ SS 2.39 (the manda; its harmonics beyond the first) · भारतीय-रूप·पुनर्मापित' },
  { id: 'manda-shighra-samyoga', others: ['E'], sa: 'मन्द-शीघ्र-संयोगफलम् (kp, E)', en: 'the Earth\'s circle (śīghra) crossed with the graha\'s own eccentric circle: what Nīlakaṇṭha\'s construction (TS 2.68b–74) leaves as cross terms', pramana: 'भारतीय-सदृश (Tantrasaṅgraha 2.68b–74) · the owner\'s own physics · पुनर्मापित' },
  { id: 'sva-manda-guru-akarsana', others: ['J'], sa: 'स्व-मन्दे गुर्वाकर्षणम्', en: 'Jupiter\'s pull felt on the graha\'s own eccentric circle', pramana: 'the owner\'s own physics · पुनर्मापित' },
  { id: 'sva-manda-shani-akarsana', others: ['Sa'], sa: 'स्व-मन्दे शन्याकर्षणम्', en: 'Saturn\'s pull felt on the graha\'s own eccentric circle', pramana: 'the owner\'s own physics · पुनर्मापित' },
  { id: 'sva-manda-shukra-akarsana', others: ['V'], sa: 'स्व-मन्दे शुक्राकर्षणम्', en: 'Venus\'s pull felt on the graha\'s own eccentric circle', pramana: 'the owner\'s own physics · पुनर्मापित' },
  { id: 'sva-manda-bhauma-akarsana', others: ['Ma'], sa: 'स्व-मन्दे भौमाकर्षणम्', en: 'Mars\'s pull felt on the graha\'s own eccentric circle', pramana: 'the owner\'s own physics · पुनर्मापित' },
  { id: 'sva-manda-budha-akarsana', others: ['Me'], sa: 'स्व-मन्दे बुधाकर्षणम्', en: 'Mercury\'s pull felt on the graha\'s own eccentric circle', pramana: 'the owner\'s own physics · पुनर्मापित' },
  { id: 'sva-manda-bahu-akarsana', others: null, sa: 'स्व-मन्दे बहुग्रहाकर्षणम्', en: 'two or more grahas\' pulls felt on the graha\'s own eccentric circle (kp with the Earth and another graha, or two grahas)', pramana: 'the owner\'s own physics · पुनर्मापित' },
]);
/** families on the Sun's own anomaly g′ (the Earth's eccentric circle) seen on a graha — the text's śīghra is drawn on the MEAN Sun
 *  (SS 2.43–45), so the Earth's own ellipse (2g′ 72″ on the Sun itself; up to the full 2M on a planet) is never in the text's place;
 *  Nīlakaṇṭha's true-Sun śīghrocca (TS 2.68b–74) carries the first order, these terms the rest. Reading proposed 2026-11-02. */
const GP_FAMILIES = Object.freeze({
  sun: { id: 'surya-manda-harmonika', sa: 'सूर्य-मन्दफल-हार्मोनिकम् (2g′, 3g′)', en: 'the Sun\'s own eccentric circle beyond the text\'s first manda (the ellipse\'s 2M, 3M) — the 72″ the text\'s arc-of-r·|sin κ| cannot hold', pramana: 'पाठ SS 2.39 (the manda; its harmonics beyond the first) · भारतीय-रूप·पुनर्मापित' },
  pure: { id: 'bhu-manda-phala', sa: 'भू-मन्दफलम् (g′ on the graha)', en: 'the Earth\'s own eccentric circle seen on the graha: the śīghra drawn from the true Sun instead of the mean (Nīlakaṇṭha), to all orders', pramana: 'भारतीय-सदृश (Tantrasaṅgraha 2.68b–74) · पाठ SS 2.43–45 · पुनर्मापित' },
  mixed: { id: 'bhu-manda-samyoga', sa: 'भू-मन्द-संयोगफलम् (g′ with the graha\'s circles)', en: 'the Earth\'s eccentric circle mixing with the graha\'s own mean, kendra or the other grahas\' pulls', pramana: 'the owner\'s own physics · पुनर्मापित' },
});
function gpFamily(kk, body) {
  if (body === 'moon' || !kk[IX.gp]) return null;
  const others = kk.map((v, i) => (v ? Object.keys(IX)[i] : null)).filter((a) => a && a !== 'gp');
  if (others.some((a) => a === 'Ar' || a === 'Va')) return null;
  if (body === 'sun') return others.length === 0 ? GP_FAMILIES.sun : null;
  return others.length === 0 ? GP_FAMILIES.pure : GP_FAMILIES.mixed;
}
/** a star-planet's own circle pulled by one other graha (the set {own, X}), or by several — the counterpart of the Sun's families above */
const GRAHA_NAME = Object.freeze({ Me: 'बुध', V: 'शुक्र', Ma: 'भौम', J: 'गुरु', Sa: 'शनि' });
const SVA_NAME = Object.freeze({ mars: 'भौम', mercury: 'बुध', jupiter: 'गुरु', venus: 'शुक्र', saturn: 'शनि' });
function grahaOnOwnFamily(kk, body) {
  const own = OWN[body]; if (!own) return null;
  const others = kk.map((v, i) => (v ? Object.keys(IX)[i] : null)).filter((a) => a && a !== own);
  if (others.length === 0) return { id: 'sva-madhyama-phala', sa: 'स्व-मध्यम-फलम्', en: 'the graha\'s own mean alone (a term on its own period: its circle\'s own breathing)', pramana: 'पाठ SS 12.75–77 · पुनर्मापित' };
  if (others.some((a) => !GRAHA_NAME[a])) return null;                                  // E, D, g, g′, F, kp, Ar, Va: other families
  if (others.length === 1) { const x = others[0]; return { id: `${body}-${x.toLowerCase()}-akarsana`, sa: `${SVA_NAME[body]}-कक्षायां ${GRAHA_NAME[x]}-आकर्षणम्`, en: `${GRAHA_NAME[x]}\'s pull on ${SVA_NAME[body]}\'s own circle (${own} with ${x})`, pramana: 'पाठ SS 12.75–77 (the centre\'s circle) · the owner\'s own physics · पुनर्मापित' }; }
  return { id: `${body}-bahu-graha-akarsana`, sa: `${SVA_NAME[body]}-कक्षायां बहुग्रहाकर्षणम्`, en: `two or more grahas\' pulls on ${SVA_NAME[body]}\'s own circle`, pramana: 'the owner\'s own physics · पुनर्मापित' };
}
function kpFamily(kk, body) {
  const own = OWN[body]; if (!own || !kk[IX.kp]) return null;
  const others = kk.map((v, i) => (v ? Object.keys(IX)[i] : null)).filter((a) => a && a !== 'kp' && a !== own);
  if (others.some((a) => a === 'Ar' || a === 'Va')) return null;                       // bāhya-graha claims those
  if (others.length === 0) return KP_FAMILIES[0];
  if (others.length === 1) return KP_FAMILIES.find((f) => f.others && f.others[0] === others[0]) || KP_FAMILIES[KP_FAMILIES.length - 1];
  return KP_FAMILIES[KP_FAMILIES.length - 1];
}
const MOON_NAMED = Object.freeze([
  { id: 'pakshika', pattern: { D: 2 }, sa: 'पाक्षिक-संस्कारः (2D)', en: 'the fortnightly term: the Sun pulling the Moon\'s circle twice a month (Candraśekhara Sāmanta, Siddhānta-darpaṇa 1899, found it on his own)', pramana: 'भारतीय-सदृश (Siddhānta-darpaṇa) · पुनर्मापित' },
  { id: 'varshika', pattern: { gp: 1 }, harmonics: true, sa: 'वार्षिक-संस्कारः (g′)', en: 'the yearly term: the Sun\'s own anomaly on the Moon (Candraśekhara Sāmanta)', pramana: 'भारतीय-सदृश (Siddhānta-darpaṇa) · पुनर्मापित' },
  { id: 'pata-samskara', pattern: { F: 2 }, sa: 'पात-संस्कारः (2F)', en: 'the node term: the Moon\'s place carried from its own circle to the Sun\'s path', pramana: 'पाठ SS 2.56–2.58 (the latitude) · पुनर्मापित' },
  { id: 'munjala-mishra', pattern: { D: 2, g: -1 }, free: ['gp'], sa: 'मुञ्जाल-द्वितीय-मिश्रम् (2D − g ± g′)', en: 'Muñjāla\'s second correction (a step of moonAt, Laghumānasa c. 932 CE) mixing with the yearly term', pramana: 'भारतीय-सदृश (Laghumānasa) · पुनर्मापित' },
  { id: 'munjala-dvitiya-2', pattern: { D: 2, g: -2 }, free: ['gp'], sa: 'मुञ्जाल-द्वितीय-हरमोनिकम् (2D − 2g)', en: 'the second harmonic of Muñjāla\'s correction', pramana: 'भारतीय-सदृश (Laghumānasa) · पुनर्मापित' },
  { id: 'candra-manda', pattern: { g: 1 }, harmonics: true, free: ['gp'], sa: 'चन्द्र-मन्दफलम् (SS 2.39)', en: 'the Moon\'s manda and its harmonics — the text\'s own first correction', pramana: 'पाठ SS 2.39, 2.43–2.45' },
  { id: 'parallactic', pattern: { D: 1 }, free: ['gp'], sa: 'भू-चन्द्र-एक-दिवसीयम् (D)', en: 'the monthly term in D alone (the Sun\'s distance on the Moon)', pramana: 'the owner\'s own physics · भारतीय-रूप·पुनर्मापित' },
  { id: 'candra-samyoga', pattern: null, only: ['D', 'g', 'gp', 'F'], sa: 'चन्द्र-सूर्य-संयोगफलम्', en: 'a Sun–Moon combination of D, g, g′, F beyond the named ones', pramana: 'the owner\'s own physics · भारतीय-रूप·पुनर्मापित' },
]);
function matchPattern(kk, f) {
  const want = new Array(13).fill(0); for (const [a, v] of Object.entries(f.pattern)) want[IX[a]] = v;
  const free = new Set((f.free || []).map((a) => IX[a]));
  const n = f.harmonics ? Math.max(...want.map((w, i) => (w ? Math.abs(kk[i] / w) : 0))) : 1;
  if (!Number.isInteger(n) || n < 1) return false;
  return want.every((w, i) => free.has(i) || kk[i] === w * n) || want.every((w, i) => free.has(i) || kk[i] === -w * n);
}
/** The family of a term's k-vector (bija-samskara BASIS order) for a body, or null if no family claims it. */
/** the 30 family names the owner ratified as served (2026-11-02, "Ratify all"; sangraha/svami-ganita/KULA-NAMA-ANUMODANA-2026-11-02.md); the other 12 carry the text's or a paramparā's name */
const RATIFIED_FAMILIES = Object.freeze({ on: '2026-11-02', by: 'Pardeep Sehrawat (स्वामी)', ids: Object.freeze(["bahya-graha", "bhauma-manda-yugma", "bhauma-manda-yugma-2", "bhu-manda-phala", "bhu-manda-samyoga", "budha-bhu-akarsana", "candra-dhruva", "candra-graha-akarsana", "candra-samyoga", "guru-svamadhya", "jupiter-ma-akarsana", "jupiter-v-akarsana", "manda-shighra-samyoga", "mars-j-akarsana", "mars-sa-akarsana", "mars-v-akarsana", "mercury-j-akarsana", "mercury-ma-akarsana", "mercury-sa-akarsana", "mercury-v-akarsana", "parallactic", "saturn-ma-akarsana", "saturn-v-akarsana", "surya-guru-shani", "surya-manda-harmonika", "sva-manda-phala", "venus-j-akarsana", "venus-ma-akarsana", "venus-me-akarsana", "venus-sa-akarsana"]) });
const ratify = (f) => (f && RATIFIED_FAMILIES.ids.includes(f.id) ? { ...f, pramana: `${f.pramana} · स्वामी-परम्परा (Pardeep Sehrawat), ratified ${RATIFIED_FAMILIES.on}`, ratified: RATIFIED_FAMILIES.on } : f);
function familyOf(k, body) { return ratify(familyOf0(k, body)); }
function familyOf0(k, body) {
  if (!Array.isArray(k) || k.length !== 13) return null;
  const s = sign(k), kk = unphase(k.map((v) => v * s), body);
  const used = kk.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
  if (body === 'moon') {
    if (used.length === 0) return SUPPORT.find((f) => f.zero);
    for (const f of MOON_NAMED) { if (f.pattern ? matchPattern(kk, f) : used.every((i) => f.only.includes(Object.keys(IX)[i]))) return f; }
    return SUPPORT.find((f) => f.moon && f.anyOf && f.anyOf.some((a) => kk[IX[a]] !== 0)) || null;
  }
  { const f = kpFamily(kk, body) || gpFamily(kk, body); if (f) return f; }
  if (OWN[body]) { const used = kk.map((v, i) => (v ? Object.keys(IX)[i] : null)).filter(Boolean); if (used.length && used.every((a) => a === 'D' || a === 'g')) return { id: 'bhu-candra-kendra', sa: 'भू-चन्द्र-साधारण-केन्द्र-चलनम् (on the graha, via the Sun\'s distance)', en: 'the Earth swinging about its common point with the Moon, seen on the graha through the Sun\'s distance (D, D ± g)', pramana: 'पाठ SS 12.75–77 · the owner\'s own physics · पुनर्मापित' }; }
  { const f = grahaOnOwnFamily(kk, body); if (f) { for (const g of FAMILIES.concat(SUPPORT)) { if (g.set && !g.moon && !g.anyOf && kk.map((v, i) => (v ? Object.keys(IX)[i] : null)).filter(Boolean).every((a) => g.set.includes(a))) return g; } return f; } }
  for (const f of FAMILIES) { if (f.bodies && body && !f.bodies.includes(body)) continue; if (f.anyOf) { if (f.anyOf.some((a) => kk[IX[a]] !== 0)) return f; continue; } if (matchPattern(kk, f)) return f; }
  for (const f of SUPPORT) { if (f.moon || f.zero) continue; if (f.anyOf) { if (f.anyOf.some((a) => kk[IX[a]] !== 0)) return f; continue; } if (used.every((i) => f.set.includes(Object.keys(IX)[i]))) return f; }
  return null;
}
/** Every term of a body with its family (or 'अव्याख्यात' — measured, not yet read). */
function explain(terms, body) {
  return (terms || []).map((t) => { const f = familyOf(t.k, body); return { k: t.k, amplitudeArcsec: { s: t.s * 3600, c: t.c * 3600 }, family: f ? f.id : 'अव्याख्यात', sa: f ? f.sa : 'मापितं, अद्यापि अपठितम्', en: f ? f.en : 'measured; not yet read as a family', pramana: f ? f.pramana : 'भारतीय-रूप·पुनर्मापित' }; });
}

module.exports = Object.freeze({ PATHA, RATIFIED_FAMILIES, FAMILIES, SUPPORT, MOON_NAMED, KP_FAMILIES, GP_FAMILIES, IX, familyOf, explain });
