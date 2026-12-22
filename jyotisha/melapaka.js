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

// Sign Vashya groups: 0=Chatushpada, 1=Dwipada, 2=Jalachara, 3=Vanachara, 4=Keeta
const VASHYA_GROUP = Object.freeze([0, 0, 1, 2, 3, 1, 1, 4, 1, 2, 1, 2]);

// 27 Nakshatra Yonis (0..13 species pairs) + Sex ('M'|'F')
const YONI_BY_NAK = Object.freeze([
  ['Ashva', 'M'], ['Gaja', 'M'], ['Mesha', 'F'], ['Sarpa', 'M'], ['Sarpa', 'F'], ['Shwana', 'F'],
  ['Marjara', 'F'], ['Mesha', 'M'], ['Marjara', 'M'], ['Mushaka', 'M'], ['Mushaka', 'F'], ['Gau', 'M'],
  ['Mahisha', 'F'], ['Vyaghra', 'F'], ['Mahisha', 'M'], ['Vyaghra', 'M'], ['Mriga', 'F'], ['Mriga', 'M'],
  ['Shwana', 'M'], ['Vanara', 'M'], ['Nakula', 'M'], ['Vanara', 'F'], ['Simha', 'F'], ['Ashva', 'F'],
  ['Simha', 'M'], ['Gau', 'F'], ['Gaja', 'F'],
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

  // 2. Vashya (2)
  const vG = VASHYA_GROUP[gSign];
  const vB = VASHYA_GROUP[bSign];
  const vashya = vG === vB ? 2 : vG === 1 || vB === 1 ? 1 : 0.5;

  // 3. Tara (3)
  const taraBG = ((gNak - bNak + 27) % 27) % 9;
  const taraGB = ((bNak - gNak + 27) % 27) % 9;
  const badTara = new Set([2, 4, 6]); // 3rd Vipat, 5th Pratyari, 7th Naidhana (0-based 2,4,6)
  const bGood = !badTara.has(taraBG);
  const gGood = !badTara.has(taraGB);
  const tara = bGood && gGood ? 3 : bGood || gGood ? 1.5 : 0;

  // 4. Yoni (4)
  const [yB, sB] = YONI_BY_NAK[bNak];
  const [yG, sG] = YONI_BY_NAK[gNak];
  let yoni = 2;
  if (yB === yG) yoni = 4;
  else if (YONI_ENEMIES[yB] === yG) yoni = 0;
  else if (sB !== sG) yoni = 3;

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

  // 6. Gana (6)
  const ganB = GANA_BY_NAK[bNak];
  const ganG = GANA_BY_NAK[gNak];
  let gana = 0;
  if (ganB === ganG) gana = 6;
  else if (ganB === 0 && ganG === 1) gana = 6;
  else if (ganB === 1 && ganG === 0) gana = 5;
  else if ((ganB === 0 && ganG === 2) || (ganB === 2 && ganG === 0)) gana = 1;

  // 7. Bhakoota (7) + Maitri/Vashya Parihara
  const d = houseDist(bSign, gSign);
  const bhakootaDoshaPairs = new Set([2, 12, 5, 9, 6, 8]);
  const rawBhakootaDosha = bhakootaDoshaPairs.has(d);
  const bhakootaParihara = rawBhakootaDosha && (maitri >= 4 || lB === lG);
  const bhakoota = !rawBhakootaDosha || bhakootaParihara ? 7 : 0;

  // 8. Nadi (8) + Pada/Nakshatra/Rashi Parihara
  const nB = NADI_BY_NAK[bNak];
  const nG = NADI_BY_NAK[gNak];
  const rawNadiDosha = nB === nG;
  const nadiParihara =
    rawNadiDosha &&
    ((bSign === gSign && bNak !== gNak) || (bNak === gNak && bPada !== gPada));
  const nadi = !rawNadiDosha || nadiParihara ? 8 : 0;

  const totalScore = varna + vashya + tara + yoni + maitri + gana + bhakoota + nadi;

  return {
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
      bhakoota: { score: bhakoota, max: 7, pariharaApplied: bhakootaParihara, signDistance: d },
      nadi: { score: nadi, max: 8, pariharaApplied: nadiParihara },
    },
  };
}

// ── 10-Porutham (South Indian Structural Harmony Table) ───────────────────────
const RAJJU_GROUP = Object.freeze([
  'Pada', 'Kati', 'Nabhi', 'Kantha', 'Shiro', 'Kantha', 'Nabhi', 'Kati', 'Pada',
  'Pada', 'Kati', 'Nabhi', 'Kantha', 'Shiro', 'Kantha', 'Nabhi', 'Kati', 'Pada',
  'Pada', 'Kati', 'Nabhi', 'Kantha', 'Shiro', 'Kantha', 'Nabhi', 'Kati', 'Pada',
]);

// Vedhai mutually sensitive Nakshatra index pairs. Lists differ on Mrigashira-Chitra-Dhanishtha (4, 13, 22): not held here.
const VEDHAI_PAIRS = Object.freeze([
  [0, 17], [1, 16], [2, 15], [3, 14], [5, 21], [6, 20],
  [7, 19], [8, 18], [9, 26], [10, 25], [11, 24], [12, 23],
]);

function computeTenPorutham({ brideMoonLon, groomMoonLon }) {
  const bNak = nakIndexOf(brideMoonLon);
  const gNak = nakIndexOf(groomMoonLon);
  const bSign = signOf(brideMoonLon);
  const gSign = signOf(groomMoonLon);
  const nakCount = ((gNak - bNak + 27) % 27) + 1;
  const rasiDist = houseDist(bSign, gSign);

  const dinam = [2, 4, 6, 8, 9, 11, 13, 15, 18, 20, 24, 26].includes(nakCount);
  const ganam = GANA_BY_NAK[bNak] === GANA_BY_NAK[gNak] || (GANA_BY_NAK[bNak] === 0 && GANA_BY_NAK[gNak] === 1);
  const mahendram = [4, 7, 10, 13, 16, 19, 22, 25].includes(nakCount);
  const streeDeergham = nakCount > 13;
  const yoni = YONI_ENEMIES[YONI_BY_NAK[bNak][0]] !== YONI_BY_NAK[gNak][0];
  const rasi = rasiDist > 6 || [1, 7].includes(rasiDist);
  const rasyadhipati = grahaRelation(RASHI_LORDS[bSign], RASHI_LORDS[gSign]) !== 'enemy';
  const vasyam = VASHYA_GROUP[bSign] === VASHYA_GROUP[gSign];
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
  computeAshtakoota,
  computeTenPorutham,
  evaluateMelapaka,
};
