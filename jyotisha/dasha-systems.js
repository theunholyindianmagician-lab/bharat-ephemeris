'use strict';
/**
 * प्रमाण: पाठ (BPHS · Jaimini Sūtra 2.1, 2.3, 2.4) · गणित
 * dasha-systems.js — Rāśi & Nakṣatra Daśā Systems (Chara, Nārāyaṇa, Dvisaptati-sama, Śūla)
 * plus wrappers over `yantra/parashara-dasha-engine.js` (Viṃśottarī, Aṣṭottarī, Yoginī).
 *
 * Decision D11 Guard:
 *   Śūla Daśā computes strictly structural sign-progression and house-axis markers only
 *   (`house-2-axis`, `house-7-axis`, `trine-8th-axis`). No lifespan, māraka, or end-of-life
 *   forecasting is ever emitted.
 */

const {
  VIMSHOTTARI_LORDS,
  computeDashaBalanceAtBirth,
  computeAshtottariDasha,
  computeYoginiDasha,
} = require('../yantra/parashara-dasha-engine');
const {
  PRAMANA,
  withD11,
  RASHI_NAMES,
  RASHI_LORDS,
  OWN_SIGNS,
  EXALT_SIGN,
  DEBIL_SIGN,
  norm360,
  signOf,
  degInSignOf,
  houseDist,
  nakIndexOf,
  NAKSHATRA_NAMES,
} = require('./ethics');

const SOLAR_YEAR_DAYS = 365.24219;

// ── JD -> ISO helper (civil Gregorian from JD) ───────────────────────────────
function jdToIso(jd) {
  const z = Math.floor(jd + 0.5);
  const f = jd + 0.5 - z;
  let a = z;
  if (z >= 2299161) {
    const alpha = Math.floor((z - 1867216.25) / 36524.25);
    a = z + 1 + alpha - Math.floor(alpha / 4);
  }
  const b = a + 1524;
  const c = Math.floor((b - 122.1) / 365.25);
  const d = Math.floor(365.25 * c);
  const e = Math.floor((b - d) / 30.6001);
  const dayFrac = b - d - Math.floor(30.6001 * e) + f;
  const day = Math.floor(dayFrac);
  const hourFloat = (dayFrac - day) * 24;
  const hour = Math.floor(hourFloat);
  const minFloat = (hourFloat - hour) * 60;
  const min = Math.floor(minFloat);
  const sec = Math.floor((minFloat - min) * 60);
  const month = e < 14 ? e - 1 : e - 13;
  const year = month > 2 ? c - 4716 : c - 4715;
  const pad2 = (n) => String(Math.max(0, n)).padStart(2, '0');
  const yStr = year >= 0 ? String(year).padStart(4, '0') : `-${String(-year).padStart(4, '0')}`;
  return `${yStr}-${pad2(month)}-${pad2(day)}T${pad2(hour)}:${pad2(min)}:${pad2(sec)}Z`;
}

// ── Shared Jaimini Foot & Sign-Strength Geometry ─────────────────────────────

// Odd-footed signs (0=Mesha,1=Vrishabha,2=Mithuna, 6=Tula,7=Vrishchika,8=Dhanu) progress forward;
// Even-footed signs (3=Karka,4=Simha,5=Kanya, 9=Makara,10=Kumbha,11=Meena) progress backward.
const ODD_FOOTED_SIGNS = new Set([0, 1, 2, 6, 7, 8]);
const MOVABLE_SIGNS = new Set([0, 3, 6, 9]);
const FIXED_SIGNS = new Set([1, 4, 7, 10]);

// Signs that count direct vs reverse when finding distance to their lord (Chara/Narayana)
const DIRECT_RASHI_GROUP = new Set([0, 1, 2, 6, 7, 8]);

function isOddFooted(signIdx) {
  return ODD_FOOTED_SIGNS.has(((signIdx % 12) + 12) % 12);
}

function rashiDrishtiAspectors(targetSign) {
  const s = ((targetSign % 12) + 12) % 12;
  if (MOVABLE_SIGNS.has(s)) {
    return [1, 4, 7, 10].filter((x) => x !== (s + 1) % 12);
  }
  if (FIXED_SIGNS.has(s)) {
    return [0, 3, 6, 9].filter((x) => x !== (s + 11) % 12);
  }
  return [2, 5, 8, 11].filter((x) => x !== s);
}

/**
 * Determine stronger lord for dual-ruled signs Vṛścika (Mars/Ketu) and Kumbha (Saturn/Rahu),
 * returning `{ lord, reason }`.
 */
function strongerDualLord(signIdx, grahaSigns, grahaLons) {
  const candidates = signIdx === 7 ? ['Mars', 'Ketu'] : ['Saturn', 'Rahu'];
  const [a, b] = candidates;
  const sA = grahaSigns[a];
  const sB = grahaSigns[b];
  // 1. One co-tenant in its own sign stays subordinate -> pick the one outside own sign
  if (sA === signIdx && sB !== signIdx) return b;
  if (sB === signIdx && sA !== signIdx) return a;
  // 2. More planets conjoined in lord's sign
  const occ = (s) => Object.values(grahaSigns).filter((x) => x === s).length;
  const oA = occ(sA);
  const oB = occ(sB);
  if (oA !== oB) return oA > oB ? a : b;
  // 3. Own/exaltation over other
  const dig = (g, s) => (EXALT_SIGN[g] === s ? 2 : (OWN_SIGNS[g] || []).includes(s) ? 1 : 0);
  if (dig(a, sA) !== dig(b, sB)) return dig(a, sA) > dig(b, sB) ? a : b;
  // 4. Higher degree in sign (Rahu/Ketu subtracted from 30 per Jaimini if available)
  if (grahaLons) {
    const dA = a === 'Rahu' || a === 'Ketu' ? 30 - degInSignOf(grahaLons[a] ?? 0) : degInSignOf(grahaLons[a] ?? 0);
    const dB = b === 'Rahu' || b === 'Ketu' ? 30 - degInSignOf(grahaLons[b] ?? 0) : degInSignOf(grahaLons[b] ?? 0);
    if (Math.abs(dA - dB) > 1e-6) return dA > dB ? a : b;
  }
  return a;
}

/**
 * Jaimini 4-tier relative sign strength comparer between two signs `s1` and `s2`.
 */
function strongerSign(s1, s2, grahaSigns, grahaLons) {
  const occ = (s) =>
    Object.entries(grahaSigns)
      .filter(([, gs]) => gs === s)
      .map(([g]) => g);

  // Rule 1: More occupants
  const o1 = occ(s1).length;
  const o2 = occ(s2).length;
  if (o1 !== o2) return o1 > o2 ? s1 : s2;

  // Rule 2: Aspect/conjunction by Atmakaraka, Jupiter, or Mercury
  const rashiScore = (s) => {
    const asp = new Set(rashiDrishtiAspectors(s));
    let sc = 0;
    for (const benef of ['Jupiter', 'Mercury']) {
      if (grahaSigns[benef] === s || asp.has(grahaSigns[benef])) sc += 1;
    }
    return sc;
  };
  const sc1 = rashiScore(s1);
  const sc2 = rashiScore(s2);
  if (sc1 !== sc2) return sc1 > sc2 ? s1 : s2;

  // Rule 3: Exaltation/Moolatrikona/Own in sign
  const lordScore = (s) => {
    const l = s === 7 || s === 10 ? strongerDualLord(s, grahaSigns, grahaLons) : RASHI_LORDS[s];
    const ls = grahaSigns[l];
    if (EXALT_SIGN[l] === ls) return 3;
    if ((OWN_SIGNS[l] || []).includes(ls)) return 2;
    if (DEBIL_SIGN[l] === ls) return 0;
    return 1;
  };
  const ls1 = lordScore(s1);
  const ls2 = lordScore(s2);
  if (ls1 !== ls2) return ls1 > ls2 ? s1 : s2;

  // Rule 4: Dual > Fixed > Movable
  const nat = (s) => (s % 3 === 2 ? 3 : s % 3 === 1 ? 2 : 1);
  return nat(s1) >= nat(s2) ? s1 : s2;
}

/**
 * Compute years in a Jaimini rāśi dasha for sign `s` (0..11).
 * Counts steps from sign to its lord's sign (12 if lord is in own sign; +1 if exalted, -1 if debilitated optionally).
 */
function jaiminiSignYears(signIdx, grahaSigns, grahaLons, useDignityAdjust = true) {
  const s = ((signIdx % 12) + 12) % 12;
  const lord = s === 7 || s === 10 ? strongerDualLord(s, grahaSigns, grahaLons) : RASHI_LORDS[s];
  const lordSign = grahaSigns[lord];

  let count;
  if (lordSign === s) {
    count = 12;
  } else if (DIRECT_RASHI_GROUP.has(s)) {
    count = ((lordSign - s + 12) % 12);
  } else {
    count = ((s - lordSign + 12) % 12);
  }
  if (count <= 0) count = 12;

  if (useDignityAdjust) {
    if (EXALT_SIGN[lord] === lordSign && count < 12) count += 1;
    else if (DEBIL_SIGN[lord] === lordSign && count > 1) count -= 1;
  }
  return { years: Math.max(1, Math.min(12, count)), lord, lordSign };
}

function normalizeGrahaSigns(grahaSigns, grahaLons) {
  if (grahaSigns) return grahaSigns;
  const out = {};
  for (const [g, lon] of Object.entries(grahaLons || {})) {
    out[g] = signOf(lon);
  }
  return out;
}

function build12SignSequence(startSign, forward, jumpStep = 1) {
  const seq = [];
  for (let i = 0; i < 12; i++) {
    const s = ((startSign + (forward ? 1 : -1) * i * jumpStep) % 12 + 12) % 12;
    seq.push(s);
  }
  return seq;
}

// ── 1. Chara Daśā (Jaimini Sūtra 2.1, P.V.R. Narasimha Rao & BPHS Ch. 46) ──
function charaDasha({
  birthJd,
  lagnaSign,
  grahaSigns,
  grahaLons = null,
  variant = 'bphs-standard',
}) {
  const gSigns = normalizeGrahaSigns(grahaSigns, grahaLons);
  const start = ((Math.trunc(lagnaSign) % 12) + 12) % 12;
  const ninthSign = (start + 8) % 12;
  // Odd-footed 9th house -> forward; Even-footed 9th house -> backward
  const forward = isOddFooted(ninthSign);

  let seq;
  if (variant === 'vishama-pada') {
    const step1 = isOddFooted(start) ? 1 : -1;
    seq = Array.from({ length: 12 }, (_, i) => ((start + step1 * i) % 12 + 12) % 12);
  } else {
    seq = build12SignSequence(start, forward, 1);
  }

  let curJd = birthJd;
  const mahadashas = seq.map((signIdx, order) => {
    const info = jaiminiSignYears(signIdx, gSigns, grahaLons, true);
    const spanDays = info.years * SOLAR_YEAR_DAYS;
    const endJd = curJd + spanDays;

    // 12 equal antardashas inside this mahadasha
    const adForward = isOddFooted(signIdx);
    const adSeq = build12SignSequence((signIdx + (adForward ? 1 : -1) + 12) % 12, adForward, 1);
    const adDays = spanDays / 12;
    const antardashas = adSeq.map((adSign, adIdx) => {
      const aStart = curJd + adIdx * adDays;
      const aEnd = aStart + adDays;
      return {
        order: adIdx + 1,
        signIdx: adSign,
        signName: RASHI_NAMES[adSign],
        startJd: aStart,
        endJd: aEnd,
        startIso: jdToIso(aStart),
        endIso: jdToIso(aEnd),
      };
    });

    const row = {
      order: order + 1,
      signIdx,
      signName: RASHI_NAMES[signIdx],
      lord: info.lord,
      lordSign: RASHI_NAMES[info.lordSign],
      years: info.years,
      startJd: curJd,
      endJd,
      startIso: jdToIso(curJd),
      endIso: jdToIso(endJd),
      antardashas,
    };
    curJd = endJd;
    return row;
  });

  return withD11(
    {
      system: 'chara-dasha',
      variant,
      lagnaSign: RASHI_NAMES[start],
      direction: forward ? 'savya (forward)' : 'apasavya (backward)',
      totalCycleYears: mahadashas.reduce((s, m) => s + m.years, 0),
      mahadashas,
    },
    PRAMANA.PATHA_JAIMINI
  );
}

// ── 2. Nārāyaṇa Daśā (Jaimini Sūtra 2.3 — Padakrama) ────────────────────────
function narayanaDasha({
  birthJd,
  lagnaSign,
  grahaSigns,
  grahaLons = null,
}) {
  const gSigns = normalizeGrahaSigns(grahaSigns, grahaLons);
  const startL = ((Math.trunc(lagnaSign) % 12) + 12) % 12;
  const seventh = (startL + 6) % 12;
  const arambhaSign = strongerSign(startL, seventh, gSigns, grahaLons);

  // Padakrama progression step from 9th house from Arambha sign
  const ninth = (arambhaSign + 8) % 12;
  const jump = ninth % 3 === 0 ? 1 : ninth % 3 === 1 ? 5 : 9;
  const dir = isOddFooted(arambhaSign) ? 1 : -1;

  // Preserve 12 unique signs (if jump=9 skips, fill 4 signs per triad starting at offset 0, +1, +2)
  const seq = [];
  const used = new Set();
  for (let pass = 0; seq.length < 12 && pass < 12; pass++) {
    let candidate = ((arambhaSign + dir * (pass * jump)) % 12 + 12) % 12;
    while (used.has(candidate)) {
      candidate = (candidate + dir + 12) % 12;
    }
    used.add(candidate);
    seq.push(candidate);
  }

  let curJd = birthJd;
  const mahadashas = seq.map((signIdx, idx) => {
    const info = jaiminiSignYears(signIdx, gSigns, grahaLons, true);
    const spanDays = info.years * SOLAR_YEAR_DAYS;
    const endJd = curJd + spanDays;
    const row = {
      order: idx + 1,
      signIdx,
      signName: RASHI_NAMES[signIdx],
      lord: info.lord,
      years: info.years,
      startJd: curJd,
      endJd,
      startIso: jdToIso(curJd),
      endIso: jdToIso(endJd),
    };
    curJd = endJd;
    return row;
  });

  return withD11(
    {
      system: 'narayana-dasha',
      arambhaSign: RASHI_NAMES[arambhaSign],
      padakramaStep: jump,
      direction: dir === 1 ? 'forward' : 'backward',
      totalCycleYears: mahadashas.reduce((s, m) => s + m.years, 0),
      mahadashas,
    },
    PRAMANA.PATHA_JAIMINI
  );
}

// ── 3. Dvisaptati-Sama Daśā (BPHS Ch. 46 / 50 — 72 years, 8 x 9y) ────────────
const DVISAPTATI_LORDS = Object.freeze([
  'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu',
]);

function dvisaptatiEligibility(lagnaSign, grahaSigns) {
  const l = ((Math.trunc(lagnaSign) % 12) + 12) % 12;
  const seventh = (l + 6) % 12;
  const lagnaLord = RASHI_LORDS[l];
  const seventhLord = RASHI_LORDS[seventh];
  const llSign = grahaSigns[lagnaLord];
  const s7Sign = grahaSigns[seventhLord];
  const c1 = llSign === l || llSign === seventh;
  const c2 = s7Sign === l;
  return {
    eligible: c1 || c2,
    lagnaLord,
    seventhLord,
    reasons: [
      ...(llSign === l ? ['Lagna lord in 1st'] : []),
      ...(llSign === seventh ? ['Lagna lord in 7th'] : []),
      ...(s7Sign === l ? ['7th lord in 1st'] : []),
    ],
  };
}

function dvisaptatiSamaDasha({ birthJd, lagnaSign, grahaSigns, grahaLons = null, moonLon }) {
  const gSigns = normalizeGrahaSigns(grahaSigns, grahaLons);
  const elig = dvisaptatiEligibility(lagnaSign, gSigns);
  const nakIdx = nakIndexOf(moonLon); // 0..26
  const nakSpan = 360 / 27;
  const fracElapsed = (norm360(moonLon) - nakIdx * nakSpan) / nakSpan;
  const fracRemaining = 1 - fracElapsed;

  // Count from Mūla (index 18) inclusive, modulo 8
  const offsetFromMula = (nakIdx - 18 + 27) % 27;
  const startLordIdx = offsetFromMula % 8;

  const mahadashas = [];
  let curJd = birthJd;
  for (let i = 0; i < 8; i++) {
    const lIdx = (startLordIdx + i) % 8;
    const lord = DVISAPTATI_LORDS[lIdx];
    const yrs = i === 0 ? 9 * fracRemaining : 9;
    const spanDays = yrs * SOLAR_YEAR_DAYS;
    const endJd = curJd + spanDays;

    const antardashas = [];
    let adJd = curJd;
    const fullAdYears = 9 / 8;
    for (let j = 0; j < 8; j++) {
      const adLord = DVISAPTATI_LORDS[(lIdx + j) % 8];
      const adSpan = (i === 0 ? yrs / 8 : fullAdYears) * SOLAR_YEAR_DAYS;
      const adEnd = adJd + adSpan;
      antardashas.push({
        order: j + 1,
        lord: adLord,
        startJd: adJd,
        endJd: adEnd,
        startIso: jdToIso(adJd),
        endIso: jdToIso(adEnd),
      });
      adJd = adEnd;
    }

    mahadashas.push({
      order: i + 1,
      lord,
      years: Number(yrs.toFixed(6)),
      fullYears: 9,
      startJd: curJd,
      endJd,
      startIso: jdToIso(curJd),
      endIso: jdToIso(endJd),
      antardashas,
    });
    curJd = endJd;
  }

  return withD11(
    {
      system: 'dvisaptati-sama-dasha',
      nakshatra: NAKSHATRA_NAMES[nakIdx],
      eligible: elig.eligible,
      eligibilityReasons: elig.reasons,
      totalCycleYears: 72,
      balanceYearsAtBirth: Number((9 * fracRemaining).toFixed(6)),
      mahadashas,
    },
    PRAMANA.PATHA_BPHS
  );
}

// ── 4. Śūla Daśā (Jaimini Sūtra 2.4 — Structural Windows Only, D11-Safe) ───
function shulaDasha({
  birthJd,
  lagnaSign,
  grahaSigns,
  grahaLons = null,
  periodMode = 'fixed-9',
}) {
  const gSigns = normalizeGrahaSigns(grahaSigns, grahaLons);
  const startL = ((Math.trunc(lagnaSign) % 12) + 12) % 12;
  const seventh = (startL + 6) % 12;
  const arambhaSign = strongerSign(startL, seventh, gSigns, grahaLons);
  const forward = isOddFooted(arambhaSign);
  const seq = build12SignSequence(arambhaSign, forward, 1);

  const moonSign = gSigns.Moon;
  let curJd = birthJd;
  const windows = seq.map((signIdx, order) => {
    const years =
      periodMode === 'count-to-lord'
        ? jaiminiSignYears(signIdx, gSigns, grahaLons, true).years
        : 9;
    const spanDays = years * SOLAR_YEAR_DAYS;
    const endJd = curJd + spanDays;

    const houseFromLagna = houseDist(startL, signIdx);
    const houseFromMoon = moonSign !== undefined ? houseDist(moonSign, signIdx) : null;

    // Purely structural house-axis flags (zero maraka / end-of-life labels per D11)
    const structuralAxisTags = [];
    if (houseFromLagna === 2) structuralAxisTags.push('house-2-axis');
    if (houseFromLagna === 7) structuralAxisTags.push('house-7-axis');
    if ([4, 8, 12].includes(houseFromLagna)) structuralAxisTags.push('eighth-trine-axis');
    if (houseFromMoon === 8) structuralAxisTags.push('moon-8th-axis');

    const row = {
      order: order + 1,
      signIdx,
      signName: RASHI_NAMES[signIdx],
      lord: RASHI_LORDS[signIdx],
      houseFromLagna,
      houseFromMoon,
      structuralAxisTags,
      years,
      startJd: curJd,
      endJd,
      startIso: jdToIso(curJd),
      endIso: jdToIso(endJd),
    };
    curJd = endJd;
    return row;
  });

  return withD11(
    {
      system: 'shula-dasha-structural-windows',
      periodMode,
      arambhaSign: RASHI_NAMES[arambhaSign],
      direction: forward ? 'forward' : 'backward',
      totalCycleYears: windows.reduce((s, w) => s + w.years, 0),
      scope: 'Structural Jaimini 2.4 sign/period windows only; house-axis tags are geometric metadata without predictive claims.',
      windows,
    },
    PRAMANA.PATHA_JAIMINI
  );
}

// ── Wrappers over core yantra/parashara-dasha-engine.js ─────────────────────
function computeVimshottari(moonLonDeg, birthJd) {
  const base = computeDashaBalanceAtBirth(moonLonDeg, birthJd);
  const order = VIMSHOTTARI_LORDS.map((x) => x.lord);
  const startIdx = order.indexOf(base.birthLord);
  const yearsMap = Object.fromEntries(VIMSHOTTARI_LORDS.map((x) => [x.lord, x.years]));

  let curJd = birthJd;
  const mahadashas = [];
  for (let i = 0; i < 9; i++) {
    const lord = order[(startIdx + i) % 9];
    const yrs = i === 0 ? base.balanceYears : yearsMap[lord];
    const endJd = curJd + yrs * SOLAR_YEAR_DAYS;
    mahadashas.push({
      order: i + 1,
      lord,
      years: yrs,
      startJd: curJd,
      endJd,
      startIso: jdToIso(curJd),
      endIso: jdToIso(endJd),
    });
    curJd = endJd;
  }
  return withD11({ ...base, mahadashas }, PRAMANA.PATHA_BPHS);
}

function computeAshtottari(moonLonDeg, birthJd) {
  return withD11(computeAshtottariDasha(moonLonDeg, birthJd), PRAMANA.PATHA_BPHS);
}

function computeYogini(moonLonDeg, birthJd) {
  return withD11(computeYoginiDasha(moonLonDeg, birthJd), PRAMANA.PATHA_BPHS);
}

module.exports = {
  SOLAR_YEAR_DAYS,
  jdToIso,
  isOddFooted,
  strongerSign,
  jaiminiSignYears,
  charaDasha,
  narayanaDasha,
  dvisaptatiEligibility,
  dvisaptatiSamaDasha,
  shulaDasha,
  computeVimshottari,
  computeAshtottari,
  computeYogini,
};
