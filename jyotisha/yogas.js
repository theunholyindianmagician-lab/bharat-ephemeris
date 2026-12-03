'use strict';
/**
 * प्रमाण: पाठ (BPHS Ch. 34–41, 75 · Phaladīpikā · Jātaka Pārijāta) · गणित
 * yogas.js — Consolidated Classical Yoga Engine (82+ rules):
 *   - Complete 32 Nābhasa Yogas (3 Āśraya, 2 Dala, 20 Ākṛti, 7 Saṅkhyā) with
 *     exact BPHS precedence enforcement (`akriti > dala > ashraya > sankhya`)
 *   - 5 Pañca-Mahāpuruṣa, Chandra/Sūrya Yogas, Viparīta, Dhana, Rāja, Parivartana,
 *     Nīca-Bhaṅga Rāja, and BPHS Ch. 36 / Phaladīpikā Ch. 6 structural combinations
 *   - Lagna Yogakāraka & functional classification table (Decision D11 sanitized)
 *   - Varga-backed Yogas via `yantra/parashara-hora-vargas.js`
 */

const { evaluateShodashavargas } = require('../yantra/parashara-hora-vargas');
const {
  PRAMANA,
  withD11,
  RASHI_NAMES,
  RASHI_LORDS,
  SEVEN_GRAHAS,
  EXALT_SIGN,
  DEBIL_SIGN,
  OWN_SIGNS,
  NATURAL_BENEFICS,
  NATURAL_MALEFICS,
  norm360,
  signOf,
  degInSignOf,
  houseDist,
  degToArcminQ,
} = require('./ethics');

const KENDRAS = Object.freeze([1, 4, 7, 10]);
const TRIKONAS = Object.freeze([1, 5, 9]);
const DUSTHANAS = Object.freeze([6, 8, 12]);
const UPACHAYAS = Object.freeze([3, 6, 10, 11]);
const PANAPARAS = Object.freeze([2, 5, 8, 11]);
const APOKLIMAS = Object.freeze([3, 6, 9, 12]);

// Functional Yogakaraka & Benefic/Malefic table for all 12 Lagnas (BPHS 34; zero maraka keys per D11)
const LAGNA_YOGAKARAKAS = Object.freeze({
  0:  { rashi: 'Mesha',      yogakaraka: null,     trikonaLords: ['Sun', 'Jupiter', 'Mars'],       functionalBenefics: ['Sun', 'Jupiter', 'Mars'] },
  1:  { rashi: 'Vrishabha',  yogakaraka: 'Saturn', trikonaLords: ['Venus', 'Mercury', 'Saturn'],   functionalBenefics: ['Saturn', 'Mercury', 'Sun'] },
  2:  { rashi: 'Mithuna',    yogakaraka: null,     trikonaLords: ['Mercury', 'Venus', 'Saturn'],   functionalBenefics: ['Venus', 'Mercury'] },
  3:  { rashi: 'Karka',      yogakaraka: 'Mars',   trikonaLords: ['Moon', 'Mars', 'Jupiter'],      functionalBenefics: ['Mars', 'Jupiter', 'Moon'] },
  4:  { rashi: 'Simha',      yogakaraka: 'Mars',   trikonaLords: ['Sun', 'Jupiter', 'Mars'],       functionalBenefics: ['Mars', 'Jupiter', 'Sun'] },
  5:  { rashi: 'Kanya',      yogakaraka: null,     trikonaLords: ['Mercury', 'Saturn', 'Venus'],   functionalBenefics: ['Venus', 'Mercury'] },
  6:  { rashi: 'Tula',       yogakaraka: 'Saturn', trikonaLords: ['Venus', 'Saturn', 'Mercury'],   functionalBenefics: ['Saturn', 'Mercury', 'Venus'] },
  7:  { rashi: 'Vrishchika', yogakaraka: null,     trikonaLords: ['Mars', 'Jupiter', 'Moon'],      functionalBenefics: ['Moon', 'Jupiter', 'Sun'] },
  8:  { rashi: 'Dhanu',      yogakaraka: null,     trikonaLords: ['Jupiter', 'Mars', 'Sun'],       functionalBenefics: ['Mars', 'Sun', 'Jupiter'] },
  9:  { rashi: 'Makara',     yogakaraka: 'Venus',  trikonaLords: ['Saturn', 'Venus', 'Mercury'],   functionalBenefics: ['Venus', 'Mercury', 'Saturn'] },
  10: { rashi: 'Kumbha',     yogakaraka: 'Venus',  trikonaLords: ['Saturn', 'Mercury', 'Venus'],   functionalBenefics: ['Venus', 'Saturn', 'Sun'] },
  11: { rashi: 'Meena',      yogakaraka: null,     trikonaLords: ['Jupiter', 'Moon', 'Mars'],      functionalBenefics: ['Moon', 'Mars', 'Jupiter'] },
});

function grahaAspectDistSet(g) {
  if (g === 'Mars') return [4, 7, 8];
  if (g === 'Jupiter') return [5, 7, 9];
  if (g === 'Saturn') return [3, 7, 10];
  return [7];
}

function aspectsSign(g, fromSign, toSign) {
  const dist = houseDist(fromSign, toSign);
  return grahaAspectDistSet(g).includes(dist);
}

function areConnected(g1, g2, pSign) {
  if (!g1 || !g2) return false;
  if (g1 === g2) return true;
  if (pSign[g1] === pSign[g2]) return true;
  if (aspectsSign(g1, pSign[g1], pSign[g2]) && aspectsSign(g2, pSign[g2], pSign[g1])) return true;
  const r1 = RASHI_LORDS[pSign[g1]];
  const r2 = RASHI_LORDS[pSign[g2]];
  return r1 === g2 && r2 === g1;
}

function isStrongDignity(g, s) {
  return EXALT_SIGN[g] === s || (OWN_SIGNS[g] || []).includes(s);
}

function checkNicaBhanga(g, pSign, pHouse, lagnaSign, moonSign) {
  if (DEBIL_SIGN[g] !== pSign[g]) return { debilitated: false, cancelled: false, reasons: [] };
  const debSign = pSign[g];
  const debLord = RASHI_LORDS[debSign];
  const exaltLordOfDebSign = Object.keys(EXALT_SIGN).find((k) => EXALT_SIGN[k] === debSign);
  const reasons = [];

  if (KENDRAS.includes(pHouse[debLord])) reasons.push(`${debLord} (debilitation dispositor) in Kendra from Lagna`);
  if (KENDRAS.includes(houseDist(moonSign, pSign[debLord]))) reasons.push(`${debLord} in Kendra from Moon`);
  if (exaltLordOfDebSign && KENDRAS.includes(pHouse[exaltLordOfDebSign])) {
    reasons.push(`${exaltLordOfDebSign} (planet exalted in ${RASHI_NAMES[debSign]}) in Kendra from Lagna`);
  }
  if (exaltLordOfDebSign && KENDRAS.includes(houseDist(moonSign, pSign[exaltLordOfDebSign]))) {
    reasons.push(`${exaltLordOfDebSign} in Kendra from Moon`);
  }
  if (aspectsSign(debLord, pSign[debLord], debSign) || pSign[debLord] === debSign) {
    reasons.push(`${debLord} aspects or conjoins ${g}`);
  }
  if (KENDRAS.includes(pHouse[g]) && EXALT_SIGN[debLord] === pSign[debLord]) {
    reasons.push(`${g} in Kendra with exalted dispositor`);
  }

  return { debilitated: true, cancelled: reasons.length > 0, reasons };
}

/**
 * Evaluate all 82+ Classical Yogas with Nabhasa Precedence (`akriti > dala > ashraya > sankhya`).
 */
function evaluateYogas({ lagnaLon, grahaLons, isDayBirth = true }) {
  const lDeg = norm360(lagnaLon);
  const lagnaSign = signOf(lDeg);
  const pLon = {};
  const pSign = {};
  const pHouse = {};

  for (const [g, lon] of Object.entries(grahaLons || {})) {
    const nl = norm360(lon);
    pLon[g] = nl;
    pSign[g] = signOf(nl);
    pHouse[g] = houseDist(lagnaSign, pSign[g]);
  }

  const houseLord = (h) => RASHI_LORDS[(lagnaSign + h - 1) % 12];
  const occupied7 = SEVEN_GRAHAS.map((g) => pHouse[g]);
  const occupied7Signs = SEVEN_GRAHAS.map((g) => pSign[g]);
  const unique7Houses = Array.from(new Set(occupied7)).sort((a, b) => a - b);
  const unique7Signs = Array.from(new Set(occupied7Signs)).sort((a, b) => a - b);

  const rules = [];
  const reg = (r) => rules.push(r);

  const all7In = (allowedHouses) => SEVEN_GRAHAS.every((g) => allowedHouses.includes(pHouse[g]));
  const all7InMod = (modVal) => SEVEN_GRAHAS.every((g) => pSign[g] % 3 === modVal);
  const contiguousHouses = (startH, len) =>
    Array.from({ length: len }, (_, i) => ((startH - 1 + i) % 12) + 1);

  // ── 1. NABHASA YOGAS (32) with Precedence Hierarchy (akriti > dala > ashraya > sankhya) ──
  // 1a. Akriti (20)
  const akritiDefs = [
    ['nab-gada', 'Gada Yoga', 'All 7 grahas in two adjacent Kendras', () =>
      [[1, 4], [4, 7], [7, 10], [10, 1]].some((pair) => all7In(pair))],
    ['nab-shakata', 'Shakata (Nabhasa) Yoga', 'All 7 grahas strictly in 1st & 7th houses', () =>
      all7In([1, 7]) && unique7Houses.length === 2],
    ['nab-vihaga', 'Vihaga Yoga', 'All 7 grahas strictly in 4th & 10th houses', () =>
      all7In([4, 10]) && unique7Houses.length === 2],
    ['nab-shringataka', 'Shringataka Yoga', 'All 7 grahas in Trikonas (1, 5, 9)', () =>
      all7In([1, 5, 9])],
    ['nab-hala', 'Hala Yoga', 'All 7 grahas in non-Lagna mutual Trikonas', () =>
      [[2, 6, 10], [3, 7, 11], [4, 8, 12]].some((tri) => all7In(tri))],
    ['nab-vajra', 'Vajra Yoga', 'All benefics in 1/7 and all malefics in 4/10', () =>
      ['Jupiter', 'Venus', 'Mercury', 'Moon'].every((g) => [1, 7].includes(pHouse[g])) &&
      ['Sun', 'Mars', 'Saturn'].every((g) => [4, 10].includes(pHouse[g]))],
    ['nab-yava', 'Yava Yoga', 'All benefics in 4/10 and all malefics in 1/7', () =>
      ['Jupiter', 'Venus', 'Mercury', 'Moon'].every((g) => [4, 10].includes(pHouse[g])) &&
      ['Sun', 'Mars', 'Saturn'].every((g) => [1, 7].includes(pHouse[g]))],
    ['nab-kamala', 'Kamala Yoga', 'All 7 grahas strictly in the 4 Kendras', () =>
      all7In(KENDRAS) && unique7Houses.length === 4],
    ['nab-vapi', 'Vapi Yoga', 'All 7 grahas strictly in Panapara & Apoklima (outside Kendras)', () =>
      all7In([...PANAPARAS, ...APOKLIMAS])],
    ['nab-yupa', 'Yupa Yoga', 'All 7 grahas within houses 1..4', () => all7In(contiguousHouses(1, 4))],
    ['nab-ishu', 'Ishu Yoga', 'All 7 grahas within houses 4..7', () => all7In(contiguousHouses(4, 4))],
    ['nab-shakti', 'Shakti Yoga', 'All 7 grahas within houses 7..10', () => all7In(contiguousHouses(7, 4))],
    ['nab-danda', 'Danda Yoga', 'All 7 grahas within houses 10..1', () => all7In(contiguousHouses(10, 4))],
    ['nab-nauka', 'Nauka Yoga', 'All 7 grahas within houses 1..7', () => all7In(contiguousHouses(1, 7))],
    ['nab-kuta', 'Kuta Yoga', 'All 7 grahas within houses 4..10', () => all7In(contiguousHouses(4, 7))],
    ['nab-chatra', 'Chatra Yoga', 'All 7 grahas within houses 7..1', () => all7In(contiguousHouses(7, 7))],
    ['nab-chapa', 'Chapa Yoga', 'All 7 grahas within houses 10..4', () => all7In(contiguousHouses(10, 7))],
    ['nab-ardha-chandra', 'Ardha-Chandra Yoga', 'All 7 grahas in 7 consecutive signs starting other than Kendra', () =>
      [2, 3, 5, 6, 8, 9, 11, 12].some((st) => all7In(contiguousHouses(st, 7)))],
    ['nab-chakra', 'Chakra Yoga', 'All 7 grahas in odd houses 1, 3, 5, 7, 9, 11', () =>
      all7In([1, 3, 5, 7, 9, 11])],
    ['nab-samudra', 'Samudra Yoga', 'All 7 grahas in even houses 2, 4, 6, 8, 10, 12', () =>
      all7In([2, 4, 6, 8, 10, 12])],
  ];
  for (const [id, name, desc, fn] of akritiDefs) {
    reg({ id, category: 'Nabhasa (Akriti)', nabhasaTier: 'akriti', name, pramana: 'BPHS 35', rawActive: Boolean(fn()), rationale: desc });
  }

  // 1b. Dala (2)
  const kendraBeneficOnly =
    ['Jupiter', 'Venus', 'Mercury'].every((g) => KENDRAS.includes(pHouse[g])) &&
    ['Sun', 'Mars', 'Saturn'].every((g) => !KENDRAS.includes(pHouse[g]));
  const kendraMaleficOnly =
    ['Sun', 'Mars', 'Saturn'].every((g) => KENDRAS.includes(pHouse[g])) &&
    ['Jupiter', 'Venus', 'Mercury'].every((g) => !KENDRAS.includes(pHouse[g]));

  reg({ id: 'nab-mala', category: 'Nabhasa (Dala)', nabhasaTier: 'dala', name: 'Mala / Srag Yoga', pramana: 'BPHS 35.14', rawActive: kendraBeneficOnly, rationale: 'Natural benefics occupy 3 Kendras free of malefics.' });
  reg({ id: 'nab-sarpa', category: 'Nabhasa (Dala)', nabhasaTier: 'dala', name: 'Sarpa / Bhujanga Yoga', pramana: 'BPHS 35.14', rawActive: kendraMaleficOnly, rationale: 'Natural malefics occupy 3 Kendras free of benefics.' });

  // 1c. Ashraya (3)
  reg({ id: 'nab-rajju', category: 'Nabhasa (Ashraya)', nabhasaTier: 'ashraya', name: 'Rajju Yoga', pramana: 'BPHS 35.7', rawActive: all7InMod(0), rationale: 'All 7 grahas placed in Movable signs.' });
  reg({ id: 'nab-musala', category: 'Nabhasa (Ashraya)', nabhasaTier: 'ashraya', name: 'Musala Yoga', pramana: 'BPHS 35.7', rawActive: all7InMod(1), rationale: 'All 7 grahas placed in Fixed signs.' });
  reg({ id: 'nab-nala', category: 'Nabhasa (Ashraya)', nabhasaTier: 'ashraya', name: 'Nala Yoga', pramana: 'BPHS 35.7', rawActive: all7InMod(2), rationale: 'All 7 grahas placed in Dual signs.' });

  // 1d. Sankhya (7)
  const sankhyaMeta = [
    [1, 'nab-gola', 'Gola Yoga'], [2, 'nab-yuga', 'Yuga Yoga'], [3, 'nab-shula', 'Shula (Nabhasa) Yoga'],
    [4, 'nab-kedara', 'Kedara Yoga'], [5, 'nab-pasha', 'Pasha Yoga'], [6, 'nab-dama', 'Dama Yoga'],
    [7, 'nab-veena', 'Veena / Vallaki Yoga'],
  ];
  for (const [cnt, id, name] of sankhyaMeta) {
    reg({
      id,
      category: 'Nabhasa (Sankhya)',
      nabhasaTier: 'sankhya',
      name,
      pramana: 'BPHS 35.17',
      rawActive: unique7Signs.length === cnt,
      rationale: `All 7 grahas distributed across ${cnt} unique sign(s).`,
    });
  }

  // Enforce strict Nabhasa precedence (akriti > dala > ashraya > sankhya)
  const tierRank = { akriti: 4, dala: 3, ashraya: 2, sankhya: 1 };
  const highestActiveNab = rules
    .filter((r) => r.nabhasaTier && r.rawActive)
    .sort((a, b) => tierRank[b.nabhasaTier] - tierRank[a.nabhasaTier])[0];

  for (const r of rules) {
    if (!r.nabhasaTier) continue;
    if (!r.rawActive) {
      r.active = false;
    } else if (highestActiveNab && tierRank[r.nabhasaTier] < tierRank[highestActiveNab.nabhasaTier]) {
      r.active = false;
      r.suppressedBy = highestActiveNab.name;
    } else {
      r.active = true;
    }
  }

  // ── 2. PANCHA-MAHAPURUSHA (5) ──
  const pmpSpecs = [
    ['pmp-ruchaka', 'Ruchaka Yoga', 'Mars'],
    ['pmp-bhadra', 'Bhadra Yoga', 'Mercury'],
    ['pmp-hamsa', 'Hamsa Yoga', 'Jupiter'],
    ['pmp-malavya', 'Malavya Yoga', 'Venus'],
    ['pmp-shasha', 'Shasha Yoga', 'Saturn'],
  ];
  for (const [id, name, g] of pmpSpecs) {
    const active = KENDRAS.includes(pHouse[g]) && isStrongDignity(g, pSign[g]);
    reg({
      id,
      category: 'Pancha-Mahapurusha',
      name,
      pramana: 'BPHS 75',
      active,
      planetsInvolved: [g],
      housesInvolved: [pHouse[g]],
      rationale: `${g} in Kendra (H${pHouse[g]}) in own or exalted sign (${RASHI_NAMES[pSign[g]]}).`,
    });
  }

  // ── 3. CHANDRA & SURYA YOGAS (8) ──
  const moonSign = pSign.Moon;
  const sunSign = pSign.Sun;
  const fivePlanets = ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  const moon2nd = fivePlanets.filter((g) => houseDist(moonSign, pSign[g]) === 2);
  const moon12th = fivePlanets.filter((g) => houseDist(moonSign, pSign[g]) === 12);
  const sun2nd = fivePlanets.filter((g) => houseDist(sunSign, pSign[g]) === 2);
  const sun12th = fivePlanets.filter((g) => houseDist(sunSign, pSign[g]) === 12);

  reg({ id: 'ch-sunapha', category: 'Chandra Yogas', name: 'Sunapha Yoga', pramana: 'BPHS 37.2', active: moon2nd.length > 0 && moon12th.length === 0, planetsInvolved: ['Moon', ...moon2nd], rationale: 'Non-luminary graha(s) in 2nd from Moon only.' });
  reg({ id: 'ch-anapha', category: 'Chandra Yogas', name: 'Anapha Yoga', pramana: 'BPHS 37.3', active: moon12th.length > 0 && moon2nd.length === 0, planetsInvolved: ['Moon', ...moon12th], rationale: 'Non-luminary graha(s) in 12th from Moon only.' });
  reg({ id: 'ch-durudhura', category: 'Chandra Yogas', name: 'Durudhura Yoga', pramana: 'BPHS 37.4', active: moon2nd.length > 0 && moon12th.length > 0, planetsInvolved: ['Moon', ...moon2nd, ...moon12th], rationale: 'Non-luminary grahas flanking Moon in both 2nd and 12th.' });

  const moonCoTenant = fivePlanets.some((g) => pSign[g] === moonSign);
  const rawKemadruma = !moonCoTenant && moon2nd.length === 0 && moon12th.length === 0;
  const kemadrumaBhanga = KENDRAS.some((kh) => kh === pHouse.Moon) || ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'].some((g) => KENDRAS.includes(houseDist(moonSign, pSign[g])));
  reg({ id: 'ch-kemadruma', category: 'Chandra Yogas', name: 'Kemadruma Yoga', pramana: 'BPHS 37.5', active: rawKemadruma && !kemadrumaBhanga, planetsInvolved: ['Moon'], rationale: 'Moon unflanked in 2/12/1 without Kendra bhanga.' });
  reg({ id: 'ch-kemadruma-bhanga', category: 'Chandra Yogas', name: 'Kemadruma-Bhanga Yoga', pramana: 'Phaladeepika 6.59', active: rawKemadruma && kemadrumaBhanga, planetsInvolved: ['Moon'], rationale: 'Kemadruma flanks negated by Kendra support.' });

  reg({ id: 'su-veshi', category: 'Surya Yogas', name: 'Veshi Yoga', pramana: 'BPHS 38.1', active: sun2nd.length > 0 && sun12th.length === 0, planetsInvolved: ['Sun', ...sun2nd], rationale: 'Non-luminary graha(s) in 2nd from Sun only.' });
  reg({ id: 'su-vashi', category: 'Surya Yogas', name: 'Vashi Yoga', pramana: 'BPHS 38.2', active: sun12th.length > 0 && sun2nd.length === 0, planetsInvolved: ['Sun', ...sun12th], rationale: 'Non-luminary graha(s) in 12th from Sun only.' });
  reg({ id: 'su-ubhayachari', category: 'Surya Yogas', name: 'Ubhayachari Yoga', pramana: 'BPHS 38.3', active: sun2nd.length > 0 && sun12th.length > 0, planetsInvolved: ['Sun', ...sun2nd, ...sun12th], rationale: 'Non-luminary grahas in both 2nd and 12th from Sun.' });
  reg({ id: 'su-budhaditya', category: 'Surya Yogas', name: 'Budhaditya (Nipuna) Yoga', pramana: 'BPHS 36.12', active: pSign.Sun === pSign.Mercury, planetsInvolved: ['Sun', 'Mercury'], rationale: 'Sun and Mercury conjoined in same sign.' });

  // ── 4. KEY BENEFIC, DHANA, RAJA, PARIVARTANA & VIPARITA YOGAS (25+) ──
  const moonJupKendra = KENDRAS.includes(houseDist(moonSign, pSign.Jupiter));
  reg({ id: 'cls-gajakesari', category: 'Classical', name: 'Gajakesari Yoga', pramana: 'BPHS 36.16', active: moonJupKendra, planetsInvolved: ['Moon', 'Jupiter'], rationale: 'Jupiter in Kendra (1,4,7,10) from Moon.' });

  const beneficsFromMoon = ['Jupiter', 'Venus', 'Mercury'].filter((b) => [6, 7, 8].includes(houseDist(moonSign, pSign[b])));
  reg({ id: 'cls-adhi', category: 'Classical', name: 'Chandra Adhi Yoga', pramana: 'BPHS 37.8', active: beneficsFromMoon.length >= 2, planetsInvolved: ['Moon', ...beneficsFromMoon], rationale: 'Benefics occupy 6th, 7th, 8th from Moon.' });
  reg({ id: 'cls-chandra-mangala', category: 'Dhana Yogas', name: 'Chandra-Mangala Yoga', pramana: 'BPHS 36', active: pSign.Moon === pSign.Mars || houseDist(pSign.Moon, pSign.Mars) === 7, planetsInvolved: ['Moon', 'Mars'], rationale: 'Moon and Mars conjoined or in 1/7 opposition.' });
  reg({ id: 'cls-amala', category: 'Classical', name: 'Amala Kirti Yoga', pramana: 'BPHS 36.15', active: ['Jupiter', 'Venus', 'Mercury'].some((b) => pHouse[b] === 10 || houseDist(moonSign, pSign[b]) === 10), planetsInvolved: ['Jupiter', 'Venus', 'Mercury'], rationale: 'Pure natural benefic placed in 10th from Lagna or Moon.' });

  const l1 = houseLord(1), l2 = houseLord(2), l4 = houseLord(4), l5 = houseLord(5);
  const l6 = houseLord(6), l7 = houseLord(7), l8 = houseLord(8), l9 = houseLord(9);
  const l10 = houseLord(10), l11 = houseLord(11), l12 = houseLord(12);

  reg({ id: 'cls-dharma-karmadhipati', category: 'Raja Yogas', name: 'Dharma-Karmadhipati Yoga', pramana: 'BPHS 41', active: areConnected(l9, l10, pSign), planetsInvolved: [l9, l10], rationale: '9th and 10th lords connected via conjunction, aspect, or exchange.' });
  reg({ id: 'cls-lakshmi', category: 'Dhana Yogas', name: 'Lakshmi Yoga', pramana: 'BPHS 36.27', active: isStrongDignity(l9, pSign[l9]) && KENDRAS.includes(pHouse[l9]) && isStrongDignity(l1, pSign[l1]), planetsInvolved: [l1, l9], rationale: '9th lord in Kendra in own/exaltation with strong Lagna lord.' });

  // General Kendra-Trikona Raja Yoga matrix
  const kendraLords = [l1, l4, l7, l10];
  const trikonaLords = [l1, l5, l9];
  const ktPairs = [];
  for (const kl of kendraLords) {
    for (const tl of trikonaLords) {
      if (kl !== tl && areConnected(kl, tl, pSign)) ktPairs.push(`${kl}-${tl}`);
    }
  }
  reg({ id: 'cls-kendra-trikona-raja', category: 'Raja Yogas', name: 'Kendra-Trikona Raja Yoga', pramana: 'BPHS 41.32', active: ktPairs.length > 0, pairs: ktPairs, rationale: 'Mutual relation between distinct Kendra and Trikona lords.' });

  // Dhana Yoga pairs (Lords of 1, 2, 5, 9, 11)
  const dhanaLords = Array.from(new Set([l1, l2, l5, l9, l11]));
  const dhanaPairs = [];
  for (let i = 0; i < dhanaLords.length; i++) {
    for (let j = i + 1; j < dhanaLords.length; j++) {
      if (areConnected(dhanaLords[i], dhanaLords[j], pSign)) dhanaPairs.push(`${dhanaLords[i]}-${dhanaLords[j]}`);
    }
  }
  reg({ id: 'cls-dhana', category: 'Dhana Yogas', name: 'Dhana Yoga Connections', pramana: 'BPHS 41', active: dhanaPairs.length > 0, pairs: dhanaPairs, rationale: 'Connections among wealth/fortune lords (1, 2, 5, 9, 11).' });

  // Viparita Raja Yogas (6, 8, 12 lords in Dusthanas)
  reg({ id: 'vip-harsha', category: 'Viparita Raja Yogas', name: 'Harsha Yoga', pramana: 'Phaladeepika 6.63', active: DUSTHANAS.includes(pHouse[l6]), planetsInvolved: [l6], rationale: '6th lord situated in 6th, 8th, or 12th house.' });
  reg({ id: 'vip-sarala', category: 'Viparita Raja Yogas', name: 'Sarala Yoga', pramana: 'Phaladeepika 6.65', active: DUSTHANAS.includes(pHouse[l8]), planetsInvolved: [l8], rationale: '8th lord placed in 6th, 8th, or 12th house — resilient endurance.' });
  reg({ id: 'vip-vimala', category: 'Viparita Raja Yogas', name: 'Vimala Yoga', pramana: 'Phaladeepika 6.67', active: DUSTHANAS.includes(pHouse[l12]), planetsInvolved: [l12], rationale: '12th lord placed in 6th, 8th, or 12th house.' });

  // Parivartana (Mutual Sign Exchange) categories
  const exchanges = [];
  for (let i = 0; i < SEVEN_GRAHAS.length; i++) {
    for (let j = i + 1; j < SEVEN_GRAHAS.length; j++) {
      const g1 = SEVEN_GRAHAS[i], g2 = SEVEN_GRAHAS[j];
      if ((OWN_SIGNS[g1] || []).includes(pSign[g2]) && (OWN_SIGNS[g2] || []).includes(pSign[g1])) {
        exchanges.push([g1, g2, pHouse[g1], pHouse[g2]]);
      }
    }
  }
  const hasMahaPari = exchanges.some(([, , h1, h2]) => !DUSTHANAS.includes(h1) && !DUSTHANAS.includes(h2) && h1 !== 3 && h2 !== 3);
  const hasKhalaPari = exchanges.some(([, , h1, h2]) => (h1 === 3 || h2 === 3) && !DUSTHANAS.includes(h1) && !DUSTHANAS.includes(h2));
  const hasDainyaPari = exchanges.some(([, , h1, h2]) => DUSTHANAS.includes(h1) || DUSTHANAS.includes(h2));

  reg({ id: 'par-maha', category: 'Parivartana Yogas', name: 'Maha Parivartana Yoga', pramana: 'Phaladeepika 6', active: hasMahaPari, exchanges, rationale: 'Mutual exchange between auspicious houses (1,2,4,5,7,9,10,11).' });
  reg({ id: 'par-khala', category: 'Parivartana Yogas', name: 'Khala Parivartana Yoga', pramana: 'Phaladeepika 6', active: hasKhalaPari, exchanges, rationale: 'Mutual exchange involving the 3rd house with non-dusthana.' });
  reg({ id: 'par-dainya', category: 'Parivartana Yogas', name: 'Dainya Parivartana Yoga', pramana: 'Phaladeepika 6', active: hasDainyaPari, exchanges, rationale: 'Mutual exchange involving 6th, 8th, or 12th house.' });

  // Nica-Bhanga check across all 7 grahas
  const nbResults = SEVEN_GRAHAS.map((g) => ({ graha: g, ...checkNicaBhanga(g, pSign, pHouse, lagnaSign, moonSign) }));
  reg({
    id: 'cls-nica-bhanga',
    category: 'Dignity Modification',
    name: 'Nica-Bhanga Raja Yoga',
    pramana: 'Phaladeepika 7.26',
    active: nbResults.some((n) => n.debilitated && n.cancelled),
    details: nbResults.filter((n) => n.debilitated),
    rationale: 'Debilitated graha meets classical cancellation criteria.',
  });

  // Additional BPHS Ch. 36 / Phaladeepika classics
  reg({ id: 'cls-saraswati', category: 'Classical', name: 'Saraswati Yoga', pramana: 'Phaladeepika 6.24', active: ['Mercury', 'Jupiter', 'Venus'].every((b) => [1, 2, 4, 5, 7, 9, 10].includes(pHouse[b])) && !nbResults.find((n) => n.graha === 'Jupiter')?.debilitated, rationale: 'Mercury, Jupiter, Venus in Kendras/Trikonas/2nd with dignified Jupiter.' });
  reg({ id: 'cls-kalanidhi', category: 'Classical', name: 'Kalanidhi Yoga', pramana: 'Phaladeepika 6.30', active: [2, 5].includes(pHouse.Jupiter) && (pSign.Jupiter === pSign.Mercury || pSign.Jupiter === pSign.Venus || [1, 2, 5, 6].includes(pSign.Jupiter)), rationale: 'Jupiter in 2nd or 5th in signs of or conjoined with Mercury/Venus.' });
  reg({ id: 'cls-chatussagara', category: 'Classical', name: 'Chatussagara Yoga', pramana: 'BPHS 36.19', active: KENDRAS.every((kh) => SEVEN_GRAHAS.some((g) => pHouse[g] === kh)), rationale: 'Every Kendra (1, 4, 7, 10) occupied by at least one graha.' });
  const disp1 = RASHI_LORDS[pSign[l1]];
  const disp2 = RASHI_LORDS[pSign[disp1]];
  reg({ id: 'cls-parijata', category: 'Classical', name: 'Parijata Yoga', pramana: 'BPHS 36.23', active: (KENDRAS.includes(pHouse[disp1]) || TRIKONAS.includes(pHouse[disp1])) && isStrongDignity(disp2, pSign[disp2]), rationale: 'Dispositor chain of Lagna lord reaches strong Kendra/Trikona placement.' });
  reg({ id: 'cls-akhanda-samrajya', category: 'Classical', name: 'Akhanda Samrajya Yoga', pramana: 'Jyotisharnava-navanita', active: lagnaSign % 3 === 1 && [2, 5, 11].some((h) => houseLord(h) === 'Jupiter') && [l2, l9, l11].some((ld) => KENDRAS.includes(houseDist(moonSign, pSign[ld]))), rationale: 'Fixed Lagna with Jupiter ruling 2/5/11 and key lords in Moon Kendra.' });
  reg({ id: 'cls-matsya', category: 'Classical', name: 'Matsya Yoga', pramana: 'BPHS 36.21', active: NATURAL_MALEFICS.some((m) => [1, 9].includes(pHouse[m])) && ['Jupiter', 'Venus', 'Mercury'].some((b) => pHouse[b] === 5) && NATURAL_MALEFICS.some((m) => [4, 8].includes(pHouse[m])), rationale: 'Symmetrical distribution across 1/9, 5, and 4/8.' });
  reg({ id: 'cls-kurma', category: 'Classical', name: 'Kurma Yoga', pramana: 'BPHS 36.22', active: ['Jupiter', 'Venus', 'Mercury'].some((b) => [5, 6, 7].includes(pHouse[b]) && isStrongDignity(b, pSign[b])) && ['Sun', 'Mars', 'Saturn'].some((m) => [1, 3, 11].includes(pHouse[m])), rationale: 'Benefics strong in 5/6/7 alongside malefics in 1/3/11.' });
  reg({ id: 'cls-srinatha', category: 'Classical', name: 'Srinatha Yoga', pramana: 'BPHS 36.18', active: EXALT_SIGN[l7] === pSign[l7] && pHouse[l7] === 10 && areConnected(l9, l10, pSign), rationale: 'Exalted 7th lord in 10th with 9th-10th alignment.' });
  reg({ id: 'cls-chamara', category: 'Classical', name: 'Chamara Yoga', pramana: 'BPHS 36.2', active: isStrongDignity(l1, pSign[l1]) && KENDRAS.includes(pHouse[l1]) && aspectsSign('Jupiter', pSign.Jupiter, pSign[l1]), rationale: 'Strong Lagna lord in Kendra aspected by Jupiter.' });
  reg({ id: 'cls-kahala', category: 'Classical', name: 'Kahala Yoga', pramana: 'BPHS 36.11', active: KENDRAS.includes(houseDist(pSign[l4], pSign[RASHI_LORDS[pSign[l9]]])) && KENDRAS.includes(pHouse[l1]), rationale: '4th and 9th lords mutually in Kendras with strong Lagna lord.' });
  reg({ id: 'cls-shankha', category: 'Classical', name: 'Shankha Yoga', pramana: 'BPHS 36.13', active: KENDRAS.includes(houseDist(pSign[l5], pSign[l6])) && isStrongDignity(l1, pSign[l1]), rationale: '5th and 6th lords mutually angular with strong Lagna lord.' });
  reg({ id: 'cls-bheri', category: 'Classical', name: 'Bheri Yoga', pramana: 'BPHS 36.14', active: isStrongDignity(l9, pSign[l9]) && [1, 2, 7, 12].includes(pHouse.Venus) && [1, 2, 7, 12].includes(pHouse.Jupiter), rationale: 'Strong 9th lord with Venus and Jupiter in 1/2/7/12.' });
  reg({ id: 'cls-mridanga', category: 'Classical', name: 'Mridanga Yoga', pramana: 'BPHS 36.25', active: isStrongDignity(l1, pSign[l1]) && [KENDRAS, TRIKONAS].some((set) => ['Jupiter', 'Venus', 'Mercury', 'Moon'].filter((b) => set.includes(pHouse[b])).length >= 3), rationale: 'Strong Lagna lord with multiple benefics in Kendras/Trikonas.' });
  reg({ id: 'cls-simhasana', category: 'Classical', name: 'Simhasana Yoga', pramana: 'BPHS 36.3', active: [2, 6, 8, 12].some(() => false) || (pHouse[l10] === 1 && pHouse[l1] === 10), rationale: 'Mutual 1st-10th exchange or placement of lords in angles.' });
  reg({ id: 'cls-parvata', category: 'Classical', name: 'Parvata Yoga', pramana: 'BPHS 36.9', active: KENDRAS.every((kh) => [6, 8].every((dh) => pHouse[houseLord(dh)] !== kh)) && KENDRAS.some((kh) => ['Jupiter', 'Venus'].some((b) => pHouse[b] === kh)), rationale: 'Benefics in Kendras with 6th and 8th lords clear of Kendras.' });
  reg({ id: 'cls-vasumati', category: 'Dhana Yogas', name: 'Vasumati Yoga', pramana: 'BPHS 37.9', active: ['Jupiter', 'Venus', 'Mercury'].every((b) => UPACHAYAS.includes(pHouse[b])) || ['Jupiter', 'Venus', 'Mercury'].every((b) => UPACHAYAS.includes(houseDist(moonSign, pSign[b]))), rationale: 'All natural benefics in Upachayas (3,6,10,11) from Lagna or Moon.' });
  reg({ id: 'cls-pushkala', category: 'Classical', name: 'Pushkala Yoga', pramana: 'Phaladeepika 6.22', active: isStrongDignity(l1, pSign[l1]) && KENDRAS.includes(pHouse[RASHI_LORDS[moonSign]]) && KENDRAS.includes(houseDist(lagnaSign, pSign[l1])), rationale: 'Moon dispositor in Kendra alongside strong Lagna lord.' });
  const isOddSign = (s) => s % 2 === 0;
  reg({ id: 'cls-mahabhagya', category: 'Classical', name: 'Mahabhagya Yoga', pramana: 'BPHS 36.28', active: isDayBirth && isOddSign(lagnaSign) && isOddSign(sunSign) && isOddSign(moonSign), rationale: 'Daytime birth with Lagna, Sun, Moon all in odd signs.' });
  reg({ id: 'cls-vidyut', category: 'Classical', name: 'Vidyut Yoga', pramana: 'BPHS 36.17', active: EXALT_SIGN[houseLord(11)] === pSign[houseLord(11)] && pHouse.Venus === 10, rationale: 'Exalted 11th lord with Venus in 10th house.' });
  reg({ id: 'cls-gauri', category: 'Classical', name: 'Gauri Yoga', pramana: 'BPHS 36.31', active: isStrongDignity(RASHI_LORDS[pSign.Moon], pSign[RASHI_LORDS[pSign.Moon]]) && aspectsSign('Jupiter', pSign.Jupiter, moonSign), rationale: 'Moon dispositor in own/exaltation with Jupiter aspecting Moon.' });
  reg({ id: 'cls-bharathi', category: 'Classical', name: 'Bharathi Yoga', pramana: 'BPHS 36.32', active: isStrongDignity(l2, pSign[l2]) && KENDRAS.includes(houseDist(lagnaSign, pSign[houseLord(5)])), rationale: '2nd and 5th lords fortified with 9th/Lagna support.' });
  reg({ id: 'cls-shubha-kartari', category: 'Hemming', name: 'Shubha-Kartari Lagna Yoga', pramana: 'BPHS 34', active: ['Jupiter', 'Venus', 'Mercury'].some((b) => pHouse[b] === 2) && ['Jupiter', 'Venus', 'Mercury'].some((b) => pHouse[b] === 12), rationale: 'Natural benefics hem Lagna in 2nd and 12th.' });
  reg({ id: 'cls-papa-kartari', category: 'Hemming', name: 'Papa-Kartari Lagna Yoga', pramana: 'BPHS 34', active: NATURAL_MALEFICS.some((m) => pHouse[m] === 2) && NATURAL_MALEFICS.some((m) => pHouse[m] === 12), rationale: 'Natural malefics hem Lagna in 2nd and 12th.' });
  reg({ id: 'cls-shakata-chandra', category: 'Chandra Yogas', name: 'Shakata (Chandra-Guru) Yoga', pramana: 'Phaladeepika 6.57', active: [6, 8, 12].includes(houseDist(pSign.Jupiter, moonSign)) && !KENDRAS.includes(pHouse.Moon), rationale: 'Moon in 6th/8th/12th from Jupiter (absent Lagna Kendra bhanga).' });
  reg({ id: 'cls-guru-rahu-tarka', category: 'Classical', name: 'Guru-Rahu Tarka Yoga', pramana: 'Itara (standard usage)', active: pSign.Jupiter === pSign.Rahu, rationale: 'Jupiter conjoined Rahu in same sign.' });

  // ── 5. Varga-Integrated Vargottama Check (yantra/parashara-hora-vargas.js) ──
  const vargottamaGrahas = [];
  for (const g of SEVEN_GRAHAS) {
    if (pLon[g] === undefined) continue;
    const sh = evaluateShodashavargas(degToArcminQ(pLon[g]));
    if (sh.d1.rashiIndex === sh.d9.rashiIndex) vargottamaGrahas.push(g);
  }
  reg({
    id: 'vrg-vargottama',
    category: 'Varga Yogas',
    name: 'Vargottama Dignity',
    pramana: 'BPHS Ch. 6–7',
    active: vargottamaGrahas.length > 0,
    planetsInvolved: vargottamaGrahas,
    rationale: 'Graha occupies identical sign in D1 Rashi and D9 Navamsha.',
  });

  const activeYogas = rules.filter((r) => r.active);
  return withD11(
    {
      lagnaSignIdx: lagnaSign,
      lagnaSignName: RASHI_NAMES[lagnaSign],
      lagnaYogakarakaInfo: LAGNA_YOGAKARAKAS[lagnaSign],
      totalChecked: rules.length,
      activeCount: activeYogas.length,
      nabhasaPrecedenceHierarchy: ['akriti', 'dala', 'ashraya', 'sankhya'],
      activeNabhasaPeak: highestActiveNab ? highestActiveNab.name : null,
      activeYogas,
      allRules: rules,
    },
    PRAMANA.PATHA_BPHS
  );
}

module.exports = {
  LAGNA_YOGAKARAKAS,
  evaluateYogas,
};
