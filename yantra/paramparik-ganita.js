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

// the seven vāras from Sunday (index 0), the lord of each: the vāra of Kali day N is (N + 5) mod 7, the Kali epoch a Friday (SS 1.51)
const VARAS_SANSKRIT = Object.freeze([
  { name: 'रविवासरः (भानुवासरः)', lord: 'सूर्यः' },
  { name: 'सोमवासरः (इन्दुवासरः)', lord: 'चन्द्रः' },
  { name: 'मङ्गलवासरः (भौमवासरः)', lord: 'मङ्गलः' },
  { name: 'बुधवासरः (सौम्यवासरः)', lord: 'बुधः' },
  { name: 'गुरुवासरः (बृहस्पतिवासरः)', lord: 'गुरुः' },
  { name: 'शुक्रवासरः (भृगुवासरः)', lord: 'शुक्रः' },
  { name: 'शनिवासरः (मन्दवासरः)', lord: 'शनिः' },
]);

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

  return {
    kaliYearsElapsed: K.toString(),
    totalSolarMonths: totalSolarMonths.toString(),
    adhimasas: adhimasas.toString(),
    totalLunarMonths: totalLunarMonths.toString(),
    totalTithis: totalTithis.toString(),
    kshayatithis: kshayatithis.toString(),
    ahargana: ahargana.toString(),
    vara: { ...VARAS_SANSKRIT[varaIndex] },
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
/**
 * The saṅkalpa of civil day N, the count: civil days since the Kali epoch, midnight at Laṅkā (the ahargaṇa of SS 1.50, the one
 * seed; computeParamparikAhargana gives it from the years, months and tithis gone). Every number and name in it is computed from
 * N; none is typed:
 *   कलिगताब्द      = floor(N × REV_sun ÷ YUGA_DAYS): the Sun's whole revolutions since the Kali epoch, the Meṣādi years gone
 *                    (sphuta.js REV.sun, YUGA_DAYS: SS 1.29 ED:598-600, 1.37 ED:708-710) — गणित on पाठ
 *   कलि का चरण     = floor(4 × कलिगताब्द ÷ YEARS_KALI) + 1, the quarter of the Kali yuga (ss-kalpa.js K.YEARS_KALI)
 *   विक्रम संवत्    = कलिगताब्द − KALI_VIKRAMA;  शालिवाहन शक = कलिगताब्द − KALI_SHAKA (ss-ahargana.js, where the eras' offsets
 *                    are written [standard])
 *   the saṃvatsara = SS 1.55 (ED:933-935) from mean Guru since creation, exact (ss-graha.js samvatsara, reading A), named in
 *                    Devanāgarī by vedic-siddhanta-engine.js SAMVATSARA_NAMES
 *   the vāra       = (N + 5) mod 7 from Sunday: the Kali epoch a Friday (SS 1.51 ED:886-888), as computeParamparikAhargana
 *   the day's limbs at the civil day's sunrise at Ujjayinī (meridian.js UJJAYINI_LAT_DEG, on the meridian): by default the text's
 *                    own calendar (panchanga.js on the text's true Sun and Moon, पाठ): the tithi and its pakṣa (SS 2.66
 *                    ED:1931-1933), the next tithi when it begins before the next sunrise (civil ghaṭī and pala after sunrise), the
 *                    nakṣatra and its pāda (2.64 ED:1907-1909), the yoga (2.65 ED:1919-1921), the karaṇa (half a tithi, 2.69
 *                    ED:1965-1967; the four fixed 2.67 ED:1943-1945, the seven movable from Bava 2.68 ED:1954-1956),
 *                    the lunar month (panchanga.js lunarMonth); the ayana (SS 14.9 ED:6281-6283: from the Makara saṅkrānti six months
 *                    uttarāyaṇa, from Karka dakṣiṇāyana) and the ṛtu (14.10 ED:6293-6295: floor(((rāśi − 9) mod 12) / 2), Śiśira
 *                    first, as utsava.js rtus) from the true Sun's rāśi at that sunrise.
 *   opts.panchanga: the pañcāṅga of the same civil day N from another calendar of the same shape (web.js panchanga: the bīja
 *                    tier's), used in place of the text's; the place in the formula stays Ujjayinī.
 * The names are vedic-siddhanta-engine.js's lists (one list each). Digits are ASCII. Outside the Kali yuga (N before its epoch,
 * or past ss-kalpa.js K.YEARS_KALI years) the formula's words do not hold, and it throws.
 */
function generateVedicSankalpa(ahargana, opts = {}) {
  const whole = typeof ahargana === 'bigint' || Number.isSafeInteger(ahargana) || (typeof ahargana === 'string' && /^-?\d+$/.test(ahargana));
  if (!whole) throw new TypeError('paramparik-ganita: the saṅkalpa needs the count N, whole civil days since the Kali epoch (a BigInt, an integer or its digits)');
  const N = BigInt(ahargana);
  const S = require('./patha/sphuta.js'), SA = require('./patha/ss-ahargana.js'), SG = require('./patha/ss-graha.js'), SK = require('./patha/ss-kalpa.js');
  const P = require('./patha/panchanga.js'), M = require('./meridian.js'), VS = require('./vedic-siddhanta-engine');
  const floorDiv = (a, b) => { const q = a / b; return a % b !== 0n && (a < 0n) !== (b < 0n) ? q - 1n : q; };

  // the years, from the count
  const kaliGata = floorDiv(N * S.REV.sun, S.YUGA_DAYS);
  const charana = N < 0n ? -1n : (4n * kaliGata) / SK.K.YEARS_KALI;
  if (charana < 0n || charana > 3n) throw new RangeError(`paramparik-ganita: Kali day ${N} lies outside the Kali yuga; the saṅkalpa's words name the Kali yuga`);
  const CHARANA = ['प्रथम', 'द्वितीय', 'तृतीय', 'चतुर्थ'];
  const vikrama = kaliGata - BigInt(SA.KALI_VIKRAMA), shaka = kaliGata - BigInt(SA.KALI_SHAKA);
  const samvatsara = VS.SAMVATSARA_NAMES[SG.samvatsara(N).prabhavaIndex];
  const vara = VARAS_SANSKRIT[Number(((N + 5n) % 7n + 7n) % 7n)].name.replace(/ः/g, 'े');   // locative: …वासरे (…वासरे)

  // the day's limbs at its sunrise at Ujjayinī
  const day = opts.panchanga || P.panchanga(Number(N), { latitude: M.UJJAYINI_LAT_DEG, deshantara: 0 });
  if (!day || day.N !== Number(N)) throw new RangeError('paramparik-ganita: opts.panchanga is not the pañcāṅga of civil day N');
  if (day.polar) throw new RangeError('paramparik-ganita: the Sun does not rise or set at the place on that day; the day has no limbs at sunrise');
  const t0 = day.tithi[0], t1 = day.tithi[1], tithiIdx = t0.index;
  const paksha = tithiIdx <= 15 ? 'शुक्ल' : 'कृष्ण';
  const tithi = VS.TITHI_NAMES_SA[tithiIdx - 1];
  const civil = t1 && t0.endAfterSunrise ? t0.endAfterSunrise.civil : null;
  const after = civil ? ` (${civil.ghati} घटी ${civil.vinadi} पल उपरान्त ${VS.TITHI_NAMES_SA[t1.index - 1]} तिथौ)` : '';
  const nakshatra = VS.NAKSHATRA_DATA[day.nakshatra[0].index - 1].name.replace(/ \(.*\)$/, '');
  const yoga = VS.YOGA_DATA[day.yoga[0].index - 1];
  const kName = day.karana[0].name, mi = P.KARANA_MOVABLE.indexOf(kName), fi = P.KARANA_FIXED.indexOf(kName);
  const ST = VS.KARANA_STHIRA_SA, STHIRA = [ST.shakuni, ST.naga, ST.catushpada, ST.kimstughna];          // SS 2.67's order, as panchanga.js KARANA_FIXED
  const karana = mi >= 0 ? VS.KARANA_CARA_SA[mi] : fi >= 0 ? STHIRA[fi] : kName;
  const mIdx = P.MONTH.indexOf(day.month.name);
  const masa = (day.month.adhika ? 'अधिक ' : '') + (mIdx >= 0 ? VS.MASA_NAMES_SA[mIdx] : day.month.name);
  const rashi = Math.floor((((day.sun % 360) + 360) % 360) / 30);
  const ayana = rashi >= 3 && rashi <= 8 ? 'दक्षिणायने' : 'उत्तरायणे';                               // Karka … Dhanu: dakṣiṇāyana
  const ritu = VS.RITU_NAMES_SA[Math.floor(((((rashi - 9) % 12) + 12) % 12) / 2)];

  return `
ॐ विष्णुर्विष्णुर्विष्णुः श्रीमद्भगवतो महापुरुषस्य विष्णोराज्ञया प्रवर्तमानस्य
अद्य ब्रह्मणो द्वितीये परार्धे श्रीश्वेतवाराहकल्पे वैवस्वतमन्वन्तरे अष्टाविंशतितमे युगे
कलियुगे कलि${CHARANA[Number(charana)]}चरणे भूर्लोके जम्बूद्वीपे भारतवर्षे भरतखण्डे आर्यावर्तैकदेशान्तर्गते
पुण्यपवित्रे अवन्तिकापुर्यां (उज्जयिनी मध्यरेखायाम्)
श्रीविक्रमादित्यराज्ये विक्रम संवत्सरे ${vikrama} ${samvatsara} नाम संवत्सरे
शालिवाहन शके ${shaka}, कलिगताब्दे ${kaliGata},
सूर्ये ${ayana}, ${ritu} ऋतौ, महामाङ्गल्यप्रदे ${masa} मासे,
${paksha} पक्षे, ${tithi} तिथौ${after},
${vara}, ${nakshatra} नक्षत्रे (${day.pada} चरणे),
${yoga} योगे, ${karana} करणे,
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
