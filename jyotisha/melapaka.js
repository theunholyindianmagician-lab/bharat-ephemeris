'use strict';
/**
 * प्रमाण: पद्धति (Bṛhat Saṃhitā · Muhūrta Cintāmaṇi · Daśa Porutham) · पाठ (D11)
 * melapaka.js — Classical Compatibility Engine:
 *   - 36-Guṇa Aṣṭakūṭa (Varṇa, Vaśya, Tārā, Yoni, Graha-Maitrī, Gaṇa, Bhakūṭa, Nāḍī + Parihāra)
 *   - 10-Porutham (Dinam, Ganam, Mahendram, Stree-Deergham, Yoni, Rasi, Rasyadhipati, Vasyam, Rajju, Vedhai)
 *   - Bilateral Kuja Doṣa parity check (reusing `dosha.js`)
 */

const { kujaDosha } = require('./dosha');
const {
  PRAMANA,
  withD11,
  RASHI_NAMES,
  RASHI_LORDS,
  NAKSHATRA_NAMES,
  norm360,
  signOf,
  nakIndexOf,
  padaOf,
  houseDist,
} = require('./ethics');

// Sign Varna: 0=Vipra (Water 3,7,11), 1=Kshatriya (Fire 0,4,8), 2=Vaishya (Earth 1,5,9), 3=Shudra (Air 2,6,10)
// Ordered rank (higher rank in Varna kuta traditionally): Vipra=4, Kshatriya=3, Vaishya=2, Shudra=1
const VARNA_BY_ELEM = Object.freeze([3, 2, 1, 4]); // 0=Fire(3),1=Earth(2),2=Air(1),3=Water(4)

// Sign Vashya groups: 0=Chatushpada, 1=Manava (Dwipada), 2=Vanachara, 3=Jalachara, 4=Keeta
// Whole-sign fallback (first half for Dhanu and Makara); degree-aware split in vashyaGroupOf().
const VASHYA_GROUP = Object.freeze([0, 0, 1, 3, 2, 1, 1, 4, 1, 0, 1, 3]);

function vashyaGroupOf(lonDeg) {
  const lon = norm360(lonDeg);
  const sign = Math.floor(lon / 30);
  const firstHalf = (lon % 30) < 15;
  if (sign === 8) return firstHalf ? 1 : 0; // Dhanu: 0-15 Manava, 15-30 Chatushpada
  if (sign === 9) return firstHalf ? 0 : 3; // Makara: 0-15 Chatushpada, 15-30 Jalachara
  return VASHYA_GROUP[sign];
}

// Classical 5x5 Vashya compatibility matrix (Muhurta Cintamani, symmetric):
// 0=Chatushpada, 1=Manava, 2=Vanachara, 3=Jalachara, 4=Keeta
const VASHYA_MATRIX = Object.freeze([
  Object.freeze([2, 1, 0, 1, 1]),     // Chatushpada
  Object.freeze([1, 2, 0, 0.5, 1]),   // Manava
  Object.freeze([0, 0, 2, 0, 0]),     // Vanachara
  Object.freeze([1, 0.5, 0, 2, 1]),   // Jalachara
  Object.freeze([1, 1, 0, 1, 2]),     // Keeta
]);

// 27 Nakshatra Yonis (0..13 species id) + Sex ('M'|'F')
// Order: 0 Ashva, 1 Gaja, 2 Mesha, 3 Sarpa, 4 Shwana, 5 Marjara, 6 Mushaka,
//        7 Gau, 8 Mahisha, 9 Vyaghra, 10 Mriga, 11 Vanara, 12 Nakula, 13 Simha
const YONI_BY_NAK = Object.freeze([
  ['Ashva', 'M', 0], ['Gaja', 'M', 1], ['Mesha', 'F', 2], ['Sarpa', 'M', 3], ['Sarpa', 'F', 3], ['Shwana', 'F', 4],
  ['Marjara', 'F', 5], ['Mesha', 'M', 2], ['Marjara', 'M', 5], ['Mushaka', 'M', 6], ['Mushaka', 'F', 6], ['Gau', 'M', 7],
  ['Mahisha', 'F', 8], ['Vyaghra', 'F', 9], ['Mahisha', 'M', 8], ['Vyaghra', 'M', 9], ['Mriga', 'F', 10], ['Mriga', 'M', 10],
  ['Shwana', 'M', 4], ['Vanara', 'M', 11], ['Nakula', 'M', 12], ['Vanara', 'F', 11], ['Simha', 'F', 13], ['Ashva', 'F', 0],
  ['Simha', 'M', 13], ['Gau', 'F', 7], ['Gaja', 'F', 1],
]);

// Classical 14x14 Yoni compatibility matrix (Muhurta Cintamani, symmetric):
// 4 same, 3 friendly, 2 neutral, 1 hostile, 0 sworn enemy (7 classical enemy pairs)
const YONI_MATRIX = Object.freeze([
  Object.freeze([4, 2, 2, 3, 2, 2, 2, 1, 0, 1, 1, 3, 2, 1]), // 0 Ashva
  Object.freeze([2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 2, 0]), // 1 Gaja
  Object.freeze([2, 3, 4, 2, 1, 2, 1, 3, 3, 1, 2, 0, 3, 1]), // 2 Mesha
  Object.freeze([3, 3, 2, 4, 2, 1, 1, 1, 1, 2, 2, 2, 0, 2]), // 3 Sarpa
  Object.freeze([2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 1]), // 4 Shwana
  Object.freeze([2, 2, 2, 1, 2, 4, 0, 2, 2, 1, 3, 3, 2, 1]), // 5 Marjara
  Object.freeze([2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 2, 1]), // 6 Mushaka
  Object.freeze([1, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 2, 1]), // 7 Gau
  Object.freeze([0, 3, 3, 1, 2, 2, 2, 3, 4, 1, 2, 2, 2, 1]), // 8 Mahisha
  Object.freeze([1, 1, 1, 2, 1, 1, 2, 0, 1, 4, 1, 1, 2, 1]), // 9 Vyaghra
  Object.freeze([1, 2, 2, 2, 0, 3, 2, 3, 2, 1, 4, 2, 2, 1]), // 10 Mriga
  Object.freeze([3, 3, 0, 2, 2, 3, 2, 2, 2, 1, 2, 4, 3, 2]), // 11 Vanara
  Object.freeze([2, 2, 3, 0, 1, 2, 2, 2, 2, 2, 2, 3, 4, 2]), // 12 Nakula
  Object.freeze([1, 0, 1, 2, 1, 1, 1, 1, 1, 1, 1, 2, 2, 4]), // 13 Simha
]);

const YONI_ENEMIES = Object.freeze({
  Ashva: 'Mahisha', Mahisha: 'Ashva',
  Gaja: 'Simha', Simha: 'Gaja',
  Mesha: 'Vanara', Vanara: 'Mesha',
  Sarpa: 'Nakula', Nakula: 'Sarpa',
  Shwana: 'Mriga', Mriga: 'Shwana',
  Marjara: 'Mushaka', Mushaka: 'Marjara',
  Gau: 'Vyaghra', Vyaghra: 'Gau',
});

// Gana: Deva=0, Manushya=1, Rakshasa=2
const GANA_BY_NAK = Object.freeze([
  0, 1, 2, 1, 0, 1, 0, 0, 2,
  2, 1, 1, 0, 2, 0, 2, 0, 2,
  2, 1, 1, 0, 2, 2, 1, 1, 0,
]);

// Muhurta Cintamani Vivaha Prakarana Gana matrix, indexed [groomGana][brideGana]:
//   same gana = 6; Deva groom + Manushya bride = 6; Manushya groom + Deva bride = 5;
//   Rakshasa groom + Deva bride = 1; Deva groom + Rakshasa bride = 0; Manushya <-> Rakshasa = 0.
const GANA_MATRIX = Object.freeze([
  Object.freeze([6, 6, 0]), // groom = Deva
  Object.freeze([5, 6, 0]), // groom = Manushya
  Object.freeze([1, 0, 6]), // groom = Rakshasa
]);

// Nadi: Adi=0, Madhya=1, Antya=2
const NADI_BY_NAK = Object.freeze([
  0, 1, 2, 2, 1, 0, 0, 1, 2,
  2, 1, 0, 0, 1, 2, 2, 1, 0, // the count turns back at Magha: Magha Antya ... Jyeshtha Adi
  0, 1, 2, 2, 1, 0, 0, 1, 2,
]);

// Natural planetary friendships for Graha-Maitri
const MAITRI_FRIENDS = Object.freeze({
  Sun: ['Moon', 'Mars', 'Jupiter'],
  Moon: ['Sun', 'Mercury'],
  Mars: ['Sun', 'Moon', 'Jupiter'],
  Mercury: ['Sun', 'Venus'],
  Jupiter: ['Sun', 'Moon', 'Mars'],
  Venus: ['Mercury', 'Saturn'],
  Saturn: ['Mercury', 'Venus'],
});

const MAITRI_ENEMIES = Object.freeze({
  Sun: ['Venus', 'Saturn'],
  Moon: [],
  Mars: ['Mercury'],
  Mercury: ['Moon'],
  Jupiter: ['Mercury', 'Venus'],
  Venus: ['Sun', 'Moon'],
  Saturn: ['Sun', 'Moon', 'Mars'],
});

function grahaRelation(a, b) {
  if (a === b) return 'same';
  if ((MAITRI_FRIENDS[a] || []).includes(b)) return 'friend';
  if ((MAITRI_ENEMIES[a] || []).includes(b)) return 'enemy';
  return 'neutral';
}

// ── 36-Guṇa Aṣṭakūṭa ────────────────────────────────────────────────────────
function computeAshtakoota({ brideMoonLon, groomMoonLon }) {
  const bLon = norm360(brideMoonLon);
  const gLon = norm360(groomMoonLon);
  const bSign = signOf(bLon);
  const gSign = signOf(gLon);
  const bNak = nakIndexOf(bLon);
  const gNak = nakIndexOf(gLon);
  const bPada = padaOf(bLon);
  const gPada = padaOf(gLon);

  // 1. Varna (1)
  const bVarna = VARNA_BY_ELEM[bSign % 4];
  const gVarna = VARNA_BY_ELEM[gSign % 4];
  const varna = gVarna >= bVarna ? 1 : 0;

  // 2. Vashya (2) — degree-aware half-sign splits + Muhurta Cintamani 5x5 matrix
  const vG = vashyaGroupOf(gLon);
  const vB = vashyaGroupOf(bLon);
  const vashya = VASHYA_MATRIX[vG][vB];

  // 3. Tara (3)
  const taraBG = ((gNak - bNak + 27) % 27) % 9;
  const taraGB = ((bNak - gNak + 27) % 27) % 9;
  const badTara = new Set([2, 4, 6]); // 3rd Vipat, 5th Pratyari, 7th Naidhana (0-based 2,4,6)
  const bGood = !badTara.has(taraBG);
  const gGood = !badTara.has(taraGB);
  const tara = bGood && gGood ? 3 : bGood || gGood ? 1.5 : 0;

  // 4. Yoni (4) — Muhurta Cintamani 14x14 matrix
  const yBIdx = YONI_BY_NAK[bNak][2];
  const yGIdx = YONI_BY_NAK[gNak][2];
  const yoni = YONI_MATRIX[yBIdx][yGIdx];

  // 5. Graha Maitri (5)
  const lB = RASHI_LORDS[bSign];
  const lG = RASHI_LORDS[gSign];
  const rBG = grahaRelation(lB, lG);
  const rGB = grahaRelation(lG, lB);
  let maitri = 3;
  if (rBG === 'same') maitri = 5;
  else if (rBG === 'friend' && rGB === 'friend') maitri = 5;
  else if ((rBG === 'friend' && rGB === 'neutral') || (rGB === 'friend' && rBG === 'neutral')) maitri = 4;
  else if (rBG === 'neutral' && rGB === 'neutral') maitri = 3;
  else if ((rBG === 'friend' && rGB === 'enemy') || (rGB === 'friend' && rBG === 'enemy')) maitri = 1;
  else if ((rBG === 'neutral' && rGB === 'enemy') || (rGB === 'neutral' && rBG === 'enemy')) maitri = 0.5;
  else if (rBG === 'enemy' && rGB === 'enemy') maitri = 0;

  // 6. Gana (6) — Muhurta Cintamani [groom][bride] matrix
  const ganB = GANA_BY_NAK[bNak];
  const ganG = GANA_BY_NAK[gNak];
  const gana = GANA_MATRIX[ganG][ganB];

  // 7. Bhakoota (7) + Maitri/Same-Lord Parihara (D-TIER: rawScore & effective score both exposed)
  const d = houseDist(bSign, gSign);
  const bhakootaDoshaPairs = new Set([2, 12, 5, 9, 6, 8]);
  const rawBhakootaDosha = bhakootaDoshaPairs.has(d);
  const rawBhakoota = rawBhakootaDosha ? 0 : 7;
  const bhakootaParihara = rawBhakootaDosha && (maitri >= 4 || lB === lG);
  const bhakoota = !rawBhakootaDosha || bhakootaParihara ? 7 : 0;

  // 8. Nadi (8) + Classical Pada/Rashi Parihara (D-TIER: rawScore & effective score both exposed)
  const nB = NADI_BY_NAK[bNak];
  const nG = NADI_BY_NAK[gNak];
  const rawNadiDosha = nB === nG;
  const rawNadi = rawNadiDosha ? 0 : 8;
  const nadiParihara =
    rawNadiDosha &&
    ((bSign === gSign && bNak !== gNak) || (bNak === gNak && bPada !== gPada));
  const nadi = !rawNadiDosha || nadiParihara ? 8 : 0;

  const rawTotalScore = varna + vashya + tara + yoni + maitri + gana + rawBhakoota + rawNadi;
  const totalScore = varna + vashya + tara + yoni + maitri + gana + bhakoota + nadi;

  return {
    rawTotalScore,
    totalScore,
    maxScore: 36,
    bride: { sign: RASHI_NAMES[bSign], nakshatra: NAKSHATRA_NAMES[bNak], pada: bPada },
    groom: { sign: RASHI_NAMES[gSign], nakshatra: NAKSHATRA_NAMES[gNak], pada: gPada },
    kutas: {
      varna: { score: varna, max: 1 },
      vashya: { score: vashya, max: 2 },
      tara: { score: tara, max: 3 },
      yoni: { score: yoni, max: 4 },
      grahaMaitri: { score: maitri, max: 5 },
      gana: { score: gana, max: 6 },
      bhakoota: { score: bhakoota, rawScore: rawBhakoota, max: 7, pariharaApplied: bhakootaParihara, signDistance: d },
      nadi: { score: nadi, rawScore: rawNadi, max: 8, pariharaApplied: nadiParihara },
    },
  };
}

// ── 10-Porutham (South Indian Structural Harmony Table) ───────────────────────
const RAJJU_GROUP = Object.freeze([
  'Pada', 'Kati', 'Nabhi', 'Kantha', 'Shiro', 'Kantha', 'Nabhi', 'Kati', 'Pada',
  'Pada', 'Kati', 'Nabhi', 'Kantha', 'Shiro', 'Kantha', 'Nabhi', 'Kati', 'Pada',
  'Pada', 'Kati', 'Nabhi', 'Kantha', 'Shiro', 'Kantha', 'Nabhi', 'Kati', 'Pada',
]);

// Classical Dasha-Porutham Vedhai pairs (15 pairs = 12 dual pairs + Mars Shiro-Rajju triad:
// Mrigashira (4) - Chitra (13) - Dhanishtha (22) mutually afflict each other).
const VEDHAI_PAIRS = Object.freeze([
  [0, 17], [1, 16], [2, 15], [3, 14], [5, 21], [6, 20],
  [7, 19], [8, 18], [9, 26], [10, 25], [11, 24], [12, 23],
  [4, 13], [4, 22], [13, 22],
]);

function computeTenPorutham({ brideMoonLon, groomMoonLon }) {
  const bLon = norm360(brideMoonLon);
  const gLon = norm360(groomMoonLon);
  const bNak = nakIndexOf(bLon);
  const gNak = nakIndexOf(gLon);
  const bSign = signOf(bLon);
  const gSign = signOf(gLon);
  const nakCount = ((gNak - bNak + 27) % 27) + 1;
  const rasiDist = houseDist(bSign, gSign);

  const dinam = [2, 4, 6, 8, 9, 11, 13, 15, 18, 20, 24, 26].includes(nakCount);
  const ganam = GANA_MATRIX[GANA_BY_NAK[gNak]][GANA_BY_NAK[bNak]] >= 5;
  const mahendram = [4, 7, 10, 13, 16, 19, 22, 25].includes(nakCount);
  const streeDeergham = nakCount > 13;
  const yoni = YONI_ENEMIES[YONI_BY_NAK[bNak][0]] !== YONI_BY_NAK[gNak][0];
  const rasi = rasiDist > 6 || [1, 7].includes(rasiDist);
  const rasyadhipati = grahaRelation(RASHI_LORDS[bSign], RASHI_LORDS[gSign]) !== 'enemy';
  const vasyam = VASHYA_MATRIX[vashyaGroupOf(gLon)][vashyaGroupOf(bLon)] >= 1;
  const rajju = RAJJU_GROUP[bNak] !== RAJJU_GROUP[gNak];
  const vedhai = !VEDHAI_PAIRS.some(
    ([a, b]) => (a === bNak && b === gNak) || (a === gNak && b === bNak)
  );

  const checks = {
    dinam, ganam, mahendram, streeDeergham, yoni, rasi, rasyadhipati, vasyam, rajju, vedhai,
  };
  const passCount = Object.values(checks).filter(Boolean).length;
  return { passCount, total: 10, checks };
}

/**
 * Complete Melāpaka report: 36-Guṇa + 10-Porutham + Bilateral Kuja parity.
 */
function evaluateMelapaka({
  brideMoonLon,
  groomMoonLon,
  brideChart = null,
  groomChart = null,
}) {
  const ashtakoota = computeAshtakoota({ brideMoonLon, groomMoonLon });
  const tenPorutham = computeTenPorutham({ brideMoonLon, groomMoonLon });

  let kujaParity = null;
  if (brideChart && groomChart) {
    const kB = kujaDosha(brideChart);
    const kG = kujaDosha(groomChart);
    kujaParity = {
      brideEffective: kB.effectiveKujaDosha,
      groomEffective: kG.effectiveKujaDosha,
      bilateralBalance: kB.effectiveKujaDosha === kG.effectiveKujaDosha,
      bride: kB,
      groom: kG,
    };
  }

  return withD11(
    {
      ashtakoota,
      tenPorutham,
      kujaParity,
    },
    PRAMANA.PADDHATI_MUHURTA
  );
}

module.exports = {
  VASHYA_MATRIX,
  YONI_MATRIX,
  GANA_MATRIX,
  VEDHAI_PAIRS,
  vashyaGroupOf,
  computeAshtakoota,
  computeTenPorutham,
  evaluateMelapaka,
};
