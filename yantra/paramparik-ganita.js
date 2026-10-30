'use strict';
/**
 * प्रमाण: पाठ (the traditional arithmetic: ahargaṇa, deśāntara, the text's own coordinates) · गणित
 * paramparik-ganita.js — विशुद्ध पारम्परिक सिद्धान्त गणित (Traditional Siddhāntic Astronomy)
 *
 * बिना किसी विदेशी लैटीट्यूड, लॉन्गीट्यूड (ग्रीनविच) या जूलियन डे के —
 * ठीक वैसे ही जैसे हमारे ऋषि, आर्यभट, वराहमिहिर और भास्कराचार्य गणना करते थे:
 *
 * १. अक्षांश के स्थान पर: द्वादशाङ्गुल शङ्कु की "पलभा" (विषुवच्छाया)
 * २. देशान्तर के स्थान पर: अवन्ती (उज्जयिनी) मध्यरेखा से "योजन दूरी" (उज्जयिनी के लिए = ० योजन)
 * ३. जूलियन डे के स्थान पर: कल्यादि "अहर्गण" (सौर वर्ष -> सौर मास -> अधिक मास -> चान्द्र मास -> तिथि -> क्षयतिथि -> अहर्गण)
 * ४. आधुनिक घड़ी के स्थान पर: घटी-यन्त्र एवं शङ्कुच्छाया से "इष्टकाल" (घटी, पल, विपल, प्राण)
 */

const { Rational, Q } = require('./spanda-lattice');

// ── १. द्वादशाङ्गुल शङ्कु एवं उज्जयिनी की पलभा (Gnomon & Palabhā) ────────────
const SHANKU_ANGULA = 12n; // द्वादशाङ्गुल शङ्कु (12-digit standard vertical staff)

// उज्जयिनी (अवन्ती) की विषुवच्छाया (Equinoctial midday shadow of 12-angula gnomon):
// उज्जयिनी विषुवच्छाया ५ अङ्गुल ८ व्यङ्गुल = ५ + ८/६० = ५.१३३३ अङ्गुल (the paramparā's stated value; Pañcasiddhāntikā 3.13 gives 5).
// A site input of the text's own kind (a shadow in aṅgulas), shared by every module; not a modern latitude.
const UJJAIN_PALABHA_ANGULA = 5 + 8 / 60;

function ujjainAkshaGanita() {
  // अक्षकर्ण (Hypotenuse of the Gnomon triangle): sqrt(12^2 + palabhā^2)
  const karna = Math.sqrt(144 + UJJAIN_PALABHA_ANGULA * UJJAIN_PALABHA_ANGULA); // 13.053 अंगुल
  
  // त्रिज् या R = 3438 कला (Surya-Siddhanta standard radius)
  const R = 3438;
  // अक्षज्या (R * palabhā / karṇa) = R * sin(latitude)
  const akshajya = (R * UJJAIN_PALABHA_ANGULA) / karna; // 1353'
  // लम्बज्या (R * 12 / karṇa) = R * cos(latitude)
  const lambajya = (R * 12) / karna; // 3160'

  return {
    shankuAngula: 12,
    palabhaAngula: UJJAIN_PALABHA_ANGULA,
    palabhaVivarana: '५ अङ्गुल ८ व्यङ्गुल (विषुवद् दिवस मध्याह्न शङ्कुच्छाया)',
    akshaKarna: Number(karna.toFixed(3)) + ' अङ्गुल',
    akshajyaArcmin: Math.round(akshajya) + "'",
    lambajyaArcmin: Math.round(lambajya) + "'",
    deshantaraYojana: 0, // उज्जयिनी स्वयं मध्यरेखा पर है
  };
}

// ── २. विशुद्ध सिद्धान्त अहर्गण साधन (Sūrya-Siddhānta 1.48–53) ────────────────
/**
 * वर्षाणि व्यतीतानि द्वादशघ्नानि संह्वयेत् ।
 * मासैश्चैत्रादिभिर्युक्तं तद्गुणितं युगाधिभिः ॥
 * खचतुष्केषुषड्भिर्भक्तं लब्धा अधिमासकाः ।
 * तद्युतास्तिथयो ज्ञेयास्तद्गुणितं युगाधिभिः ॥
 */
function computeParamparikAhargana(kaliYearsElapsed, monthsElapsedInYear, tithisElapsedInMonth) {
  const K = BigInt(kaliYearsElapsed);       // ५१२७ सौर वर्ष
  const M = BigInt(monthsElapsedInYear);     // ६ मास (चैत्र से भाद्रपद पूर्ण)
  const T = BigInt(tithisElapsedInMonth);    // ५ तिथि पूर्ण (षष्ठी में वर्तमान)

  // १. सौर मास = कलि वर्ष * १२ + व्यतीत सौर मास
  const totalSolarMonths = K * 12n + M; // 61,530 सौर मास

  // २. अधिक मास साधन: (सौर मास * १५९३३३६) / ५१८४००००
  // महायुग में १५,९३,३३६ अधिक मास और ५,१८,४०,००० सौर मास होते हैं
  const adhimasaRatioNum = 1593336n;
  const adhimasaRatioDen = 51840000n;
  const adhimasas = (totalSolarMonths * adhimasaRatioNum) / adhimasaRatioDen; // १८९१ अधिक मास
  const adhimasaShesha = (totalSolarMonths * adhimasaRatioNum) % adhimasaRatioDen;

  // ३. चान्द्र मास = सौर मास + अधिक मास
  const totalLunarMonths = totalSolarMonths + adhimasas; // ६३,४२१ चान्द्र मास

  // ४. कुल तिथियाँ = चान्द्र मास * ३० + व्यतीत तिथियाँ
  const totalTithis = totalLunarMonths * 30n + T; // १९,०२,६३५ तिथियाँ

  // ५. क्षय तिथि (अवम दिन) साधन: (कुल तिथियाँ * २५०८२२५२) / १६०३००००८०
  // महायुग में २,५०,८२,२५२ क्षय तिथियाँ और १,६०,३०,००,०८० चान्द्र तिथियाँ होती हैं
  const kshayaRatioNum = 25082252n;
  const kshayaRatioDen = 1603000080n;
  const kshayatithis = (totalTithis * kshayaRatioNum) / kshayaRatioDen; // २९,७७० क्षय तिथियाँ
  const kshayaShesha = (totalTithis * kshayaRatioNum) % kshayaRatioDen;

  // ६. शुद्ध सावन अहर्गण = कुल तिथियाँ - क्षय तिथियाँ
  const ahargana = totalTithis - kshayatithis; // १,८७२,८६५ सावन दिन

  // ७. वार साधन: (अहर्गण + ५) mod ७
  // कलियुग का आरम्भ शुक्रवार (५) के सूर्योदय से हुआ था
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

// ── ३. काल विभाजन एवं इष्टकाल साधन (Time in Ghaṭī-Pala-Vipala-Prāṇa) ──────────
/**
 * १ सावन अहोरात्र = ६० घटी = ३,६०० पल = २,१६,००० विपल
 * १ प्राण = ४ सेकण्ड = स्वस्थ मनुष्य का १ श्वास-उच्छ्वास
 * १ पल = ६ प्राण = २४ सेकण्ड
 * १ घटी = ६० पल = २४ मिनट = नाड़ी/दण्ड
 */
function computeIshtakala(sunriseLocalMinutes, currentLocalMinutes) {
  let elapsedMinutes = currentLocalMinutes - sunriseLocalMinutes;
  if (elapsedMinutes < 0) elapsedMinutes += 1440; // अगले दिन का चक्र

  // मिनट को घटी-पल में बदलना: १ मिनट = २.५ पल, २४ मिनट = १ घटी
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

// ── ४. पारम्परिक वैदिक सङ्कल्प पाठ (Traditional Vedic Saṅkalpa) ────────────────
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
  ujjainAkshaGanita,
  computeParamparikAhargana,
  computeIshtakala,
  generateVedicSankalpa,
};
