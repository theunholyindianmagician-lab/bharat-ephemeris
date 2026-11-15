'use strict';
/**
 * प्रमाण: पाठ (the traditional arithmetic: ahargaṇa, deśāntara, the text's own coordinates) · गणित
 * paramparik-ganita.js — विशुद्ध पारम्परिक सिद्धान्त गणित (Traditional Siddhāntic Astronomy)
 *
 * बिना किसी विदेशी लैटीट्यूड, लॉन्गीट्यूड (ग्रीनविच) या जूलियन डे के —
 * ठीक वैसे ही जैसे हमारे ऋषि, आर्यभट, वराहमिहिर और भास्कराचार्य गणना करते थे:
 *
 * 1. अक्षांश के स्थान पर: द्वादशाङ्गुल शङ्कु की "पलभा" (विषुवच्छाया)
 * 2. देशान्तर के स्थान पर: अवन्ती (उज्जयिनी) मध्यरेखा से "योजन दूरी" (उज्जयिनी के लिए = 0 योजन)
 * 3. जूलियन डे के स्थान पर: कल्यादि "अहर्गण" (सौर वर्ष -> सौर मास -> अधिक मास -> चान्द्र मास -> तिथि -> क्षयतिथि -> अहर्गण)
 * 4. आधुनिक घड़ी के स्थान पर: घटी-यन्त्र एवं शङ्कुच्छाया से "इष्टकाल" (घटी, पल, विपल, प्राण)
 */

const { Rational, Q } = require('./spanda-lattice');

// ── 1. द्वादशाङ्गुल शङ्कु एवं उज्जयिनी की पलभा (Gnomon & Palabhā) ────────────
const SHANKU_ANGULA = 12n; // द्वादशाङ्गुल शङ्कु (12-digit standard vertical staff)

// उज्जयिनी की विषुवच्छाया (the equinoctial midday shadow of the 12-aṅgula gnomon at the site): the default of every door that takes a
// palabhā is the SITE's, φ = meridian.js UJJAYINI_LAT_DEG — the Mahākāleśvara jyotirliṅga (owner 2026-11-13, D13) — by the text's 24 jyās:
// 12 × akṣajyā ÷ lambajyā = 12·jyā φ ÷ jyā(90° − φ) (SS 3.13-3.14 reversed; shastra-patha/ss-udaya palabhaOf) = 5;8,07 aṅgula (owner, D-TIER:
// his latitude by the text's table; the sphere's 12·tan φ is not the default). The orchestrator takes a given latitude's by the same rule.
// A site input of the text's own kind (a shadow in aṅgulas), shared by every module; ujjainAkshaGanita() below gives it in aṅgula and vyaṅgula.
const UJJAIN_PALABHA_ANGULA = require('./patha/ss-udaya.js').palabhaOf(require('./meridian.js').UJJAYINI_LAT_DEG);
// इतर (D-TIER, a commentarial reading, kept and named, not the default): उज्जयिनी विषुवच्छाया 5 अङ्गुल 8 व्यङ्गुल = 5 + 8/60 aṅgula (the
// paramparā's stated value; Pañcasiddhāntikā 3.13 gives 5). It is a stated round figure, not this site's shadow.
const PALABHA_5_8_ANGULA = 5 + 8 / 60;

/** the gnomon triangle of a palabhā (the site's by default): akṣa-karṇa, akṣajyā and lambajyā on R = 3438 */
function ujjainAkshaGanita(palabhaAngula = UJJAIN_PALABHA_ANGULA) {
  // अक्षकर्ण (Hypotenuse of the Gnomon triangle): sqrt(12^2 + palabhā^2)
  const karna = Math.sqrt(144 + palabhaAngula * palabhaAngula);

  // त्रिज्या R = 3438 कला (Surya-Siddhanta standard radius)
  const R = 3438;
  // अक्षज्या (R * palabhā / karṇa) = R * sin(latitude)
  const akshajya = (R * palabhaAngula) / karna;
  // लम्बज्या (R * 12 / karṇa) = R * cos(latitude)
  const lambajya = (R * 12) / karna;
  const angula = Math.floor(palabhaAngula), vyangula = (palabhaAngula - angula) * 60;

  return {
    shankuAngula: 12,
    palabhaAngula,
    palabhaVivarana: `${angula} अङ्गुल ${Number(vyangula.toFixed(2))} व्यङ्गुल (विषुवद् दिवस मध्याह्न शङ्कुच्छाया)`,
    akshaKarna: Number(karna.toFixed(3)) + ' अङ्गुल',
    akshajyaArcmin: Math.round(akshajya) + "'",
    lambajyaArcmin: Math.round(lambajya) + "'",
    deshantaraYojana: 0, // उज्जयिनी स्वयं मध्यरेखा पर है (D13: the meridian is the site's own)
  };
}

// ── 2. विशुद्ध सिद्धान्त अहर्गण साधन (Sūrya-Siddhānta 1.48–53) ────────────────
/**
 * वर्षाणि व्यतीतानि द्वादशघ्नानि संह्वयेत् ।
 * मासैश्चैत्रादिभिर्युक्तं तद्गुणितं युगाधिभिः ॥
 * खचतुष्केषुषड्भिर्भक्तं लब्धा अधिमासकाः ।
 * तद्युतास्तिथयो ज्ञेयास्तद्गुणितं युगाधिभिः ॥
 */
function computeParamparikAhargana(kaliYearsElapsed, monthsElapsedInYear, tithisElapsedInMonth) {
  const K = BigInt(kaliYearsElapsed);       // 5127 सौर वर्ष
  const M = BigInt(monthsElapsedInYear);     // 6 मास (चैत्र से भाद्रपद पूर्ण)
  const T = BigInt(tithisElapsedInMonth);    // 5 तिथि पूर्ण (षष्ठी में वर्तमान)

  // 1. सौर मास = कलि वर्ष * 12 + व्यतीत सौर मास
  const totalSolarMonths = K * 12n + M; // 61,530 सौर मास

  // 2. अधिक मास साधन: (सौर मास * 1593336) / 51840000
  // महायुग में 15,93,336 अधिक मास और 5,18,40,000 सौर मास होते हैं
  const adhimasaRatioNum = 1593336n;
  const adhimasaRatioDen = 51840000n;
  const adhimasas = (totalSolarMonths * adhimasaRatioNum) / adhimasaRatioDen; // 1891 अधिक मास
  const adhimasaShesha = (totalSolarMonths * adhimasaRatioNum) % adhimasaRatioDen;

  // 3. चान्द्र मास = सौर मास + अधिक मास
  const totalLunarMonths = totalSolarMonths + adhimasas; // 63,421 चान्द्र मास

  // 4. कुल तिथियाँ = चान्द्र मास * 30 + व्यतीत तिथियाँ
  const totalTithis = totalLunarMonths * 30n + T; // 19,02,635 तिथियाँ

  // 5. क्षय तिथि (अवम दिन) साधन: (कुल तिथियाँ * 25082252) / 1603000080
  // महायुग में 2,50,82,252 क्षय तिथियाँ और 1,60,30,00,080 चान्द्र तिथियाँ होती हैं
  const kshayaRatioNum = 25082252n;
  const kshayaRatioDen = 1603000080n;
  const kshayatithis = (totalTithis * kshayaRatioNum) / kshayaRatioDen; // 29,770 क्षय तिथियाँ
  const kshayaShesha = (totalTithis * kshayaRatioNum) % kshayaRatioDen;

  // 6. शुद्ध सावन अहर्गण = कुल तिथियाँ - क्षय तिथियाँ
  const ahargana = totalTithis - kshayatithis; // 1,872,865 सावन दिन

  // 7. वार साधन: (अहर्गण + 5) mod 7
  // कलियुग का आरम्भ शुक्रवार (5) के सूर्योदय से हुआ था
  const varaIndex = Number((ahargana + 5n) % 7n);
  const VARAS_SANSKRIT = [
    { name: 'रविवासरः (भानुवासरः)', lord: 'सूर्यः' },
    { name: 'सोमवासरः (इन्दुवासरः)', lord: 'चन्द्रः' },
    { name: 'मङ्गलवासरः (भौमवासरः)', lord: 'मङ्गलः' },
    { name: 'बुधवासरः (सौम्यवासरः)', lord: 'बुधः' },
    { name: 'गुरुवासरः (बृहस्पतिवासरः)', lord: 'गुरुः' },
    { name: 'शुक्रवासरः (भृगुवासरः)', lord: 'शुक्रः' },
    { name: 'शनिवासरः (मन्दवासरः)', lord: 'शनिः' },
  ];

  return {
    kaliYearsElapsed: K.toString(),
    totalSolarMonths: totalSolarMonths.toString(),
    adhimasas: adhimasas.toString(),
    totalLunarMonths: totalLunarMonths.toString(),
    totalTithis: totalTithis.toString(),
    kshayatithis: kshayatithis.toString(),
    ahargana: ahargana.toString(),
    vara: VARAS_SANSKRIT[varaIndex],
    varaIndex,
  };
}

// ── 3. काल विभाजन एवं इष्टकाल साधन (Time in Ghaṭī-Pala-Vipala-Prāṇa) ──────────
/**
 * 1 सावन अहोरात्र = 60 घटी = 3,600 पल = 2,16,000 विपल
 * 1 प्राण = 4 सेकण्ड = स्वस्थ मनुष्य का 1 श्वास-उच्छ्वास
 * 1 पल = 6 प्राण = 24 सेकण्ड
 * 1 घटी = 60 पल = 24 मिनट = नाड़ी/दण्ड
 */
function computeIshtakala(sunriseLocalMinutes, currentLocalMinutes) {
  let elapsedMinutes = currentLocalMinutes - sunriseLocalMinutes;
  if (elapsedMinutes < 0) elapsedMinutes += 1440; // अगले दिन का चक्र

  // मिनट को घटी-पल में बदलना: 1 मिनट = 2.5 पल, 24 मिनट = 1 घटी
  const totalGhatiFloat = elapsedMinutes / 24.0;
  const ghati = Math.floor(totalGhatiFloat);
  const remMinutes = elapsedMinutes - ghati * 24;
  
  const palaFloat = remMinutes * 2.5;
  const pala = Math.floor(palaFloat);
  const remPala = palaFloat - pala;

  const vipalaFloat = remPala * 60;
  const vipala = Math.floor(vipalaFloat);
  const prana = Math.floor((vipalaFloat - vipala) * 6);

  return {
    elapsedMinutes,
    ghati,
    pala,
    vipala,
    prana,
    formatted: `${ghati} घटी ${pala} पल ${vipala} विपल ${prana} प्राण`,
  };
}

// ── 4. पारम्परिक वैदिक सङ्कल्प पाठ (Traditional Vedic Saṅkalpa) ────────────────
function generateVedicSankalpa() {
  return `
ॐ विष्णुर्विष्णुर्विष्णुः श्रीमद्भगवतो महापुरुषस्य विष्णोराज्ञया प्रवर्तमानस्य 
अद्य ब्रह्मणो द्वितीये परार्धे श्रीश्वेतवाराहकल्पे वैवस्वतमन्वन्तरे अष्टाविंशतितमे युगे 
कलियुगे कलिप्रथमचरणे भूर्लोके जम्बूद्वीपे भारतवर्षे भरतखण्डे आर्यावर्तैकदेशान्तर्गते 
पुण्यपवित्रे अवन्तिकापुर्यां (उज्जयिनी मध्यरेखायाम्) 
श्रीविक्रमादित्यराज्ये विक्रम संवत्सरे २०८३ प्रमाथी नाम संवत्सरे 
शालिवाहन शके १९४८, कलिगताब्दे ५१२७, 
सूर्ये दक्षिणायने, शरद् ऋतौ, महामाङ्गल्यप्रदे आश्विन मासे, 
शुक्ल पक्षे, षष्ठ्यां तिथौ (सायंकालोपरान्त सप्तम्याम्), 
मन्दवासरे (शनिवासरे), मूल नक्षत्रे (तृतीये चरणे), 
अतिगण्ड योगे, तैतिल करणे, 
एवं पञ्चाङ्गगुणविशेषणविशिष्टायां शुभपुण्यतिथौ...
`.trim();
}

module.exports = {
  SHANKU_ANGULA,
  UJJAIN_PALABHA_ANGULA,
  PALABHA_5_8_ANGULA,
  ujjainAkshaGanita,
  computeParamparikAhargana,
  computeIshtakala,
  generateVedicSankalpa,
};
