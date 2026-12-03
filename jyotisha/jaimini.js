'use strict';
/**
 * प्रमाण: पाठ (Jaimini Sūtra 1.1–1.4, 2.x · BPHS Ch. 32–33) · गणित
 * jaimini.js — Complete Jaimini Sūtra Analytical Suite:
 *   - rashiDrishti & rashiSambandha
 *   - sthiraKarakas (D11-sanitized descriptions)
 *   - charaKarakas (7- & 8-karaka schemes, Rahu subtracted from 30 deg)
 *   - arudhaPadas (A1..A12, AL, UL, exception shifts, dual-lord policy)
 *   - karakamsha (AK in D9 + Svāṃśa + D1 chart relative to Karakamsha)
 *   - badhaka (Chara=11, Sthira=9, Dual=7)
 *   - argalaJaimini (via bala-extended.js)
 *   - jaiminiYogas (AK-AmK, AK-PK, AL-UL, Karakamsha Trikona/Kendra combinations)
 */

const {
  CHARA_KARAKA_NAMES,
  computeJaiminiCharaKarakas,
  computeArudhaPadas,
} = require('../yantra/purnanka-parashara-advanced');
const { computeArgala } = require('./bala-extended');
const {
  PRAMANA,
  withD11,
  RASHI_NAMES,
  RASHI_LORDS,
  SEVEN_GRAHAS,
  EXALT_SIGN,
  OWN_SIGNS,
  norm360,
  signOf,
  degInSignOf,
  houseDist,
} = require('./ethics');

const CARA_8_NAMES = Object.freeze([
  ...CHARA_KARAKA_NAMES,
  'Sthira/Sthapaka (8th)',
]);

/**
 * Rāśi Dṛṣṭi boolean between two 0-based signs `fromSign` and `toSign`.
 * Movable <-> Fixed (except adjacent forward); Fixed <-> Movable (except adjacent backward); Dual <-> Dual.
 */
function rashiDrishti(fromSign, toSign) {
  const s1 = ((Math.trunc(fromSign) % 12) + 12) % 12;
  const s2 = ((Math.trunc(toSign) % 12) + 12) % 12;
  if (s1 === s2) return false;
  const mod1 = s1 % 3;
  const mod2 = s2 % 3;
  if (mod1 === 0 && mod2 === 1) return s2 !== (s1 + 1) % 12;
  if (mod1 === 1 && mod2 === 0) return s1 !== (s2 + 1) % 12;
  if (mod1 === 2 && mod2 === 2) return true;
  return false;
}

function allRashiAspectors(targetSign) {
  const out = [];
  for (let s = 0; s < 12; s++) {
    if (rashiDrishti(s, targetSign)) out.push(s);
  }
  return out;
}

/**
 * Rāśi Sambandha check between two signs/houses.
 */
function rashiSambandha(s1, s2) {
  const a = ((Math.trunc(s1) % 12) + 12) % 12;
  const b = ((Math.trunc(s2) % 12) + 12) % 12;
  const coTenant = a === b;
  const mutualDrishti = rashiDrishti(a, b) && rashiDrishti(b, a);
  const trinal = [5, 9].includes(houseDist(a, b));
  return withD11(
    {
      signA: RASHI_NAMES[a],
      signB: RASHI_NAMES[b],
      coTenant,
      mutualDrishti,
      trinal,
      connected: coTenant || mutualDrishti,
    },
    PRAMANA.PATHA_JAIMINI
  );
}

/**
 * Classical Jaimini Sthira Kārakas (D11-sanitized: zero forbidden terms).
 */
function sthiraKarakas() {
  return withD11(
    {
      karakas: [
        { graha: 'Sun', karaka: 'Pitru (Father / Authority)' },
        { graha: 'Moon', karaka: 'Matru (Mother / Mind)' },
        { graha: 'Mars', karaka: 'Bhratru (Siblings / Courage)' },
        { graha: 'Mercury', karaka: 'Matula (Maternal Kin / Intellect)' },
        { graha: 'Jupiter', karaka: 'Putra / Guru (Progeny / Wisdom)' },
        { graha: 'Venus', karaka: 'Kalatra (Spouse / Harmony)' },
        { graha: 'Saturn', karaka: 'Karma / Sthira-Sthiti (Endurance / Discipline)' },
      ],
    },
    PRAMANA.PATHA_JAIMINI
  );
}

/**
 * Compute Chara Kārakas for 7-planet (without Rahu) or 8-planet (with Rahu at 30 - degInSign) scheme.
 */
function charaKarakas(grahaLons, scheme = 7) {
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  if (scheme === 7) {
    const lowerLons = Object.fromEntries(
      Object.entries(grahaLons || {}).map(([k, v]) => [k.toLowerCase(), norm360(v)])
    );
    const core = computeJaiminiCharaKarakas(lowerLons);
    const list = Object.values(core.charaKarakas || {}).map((c, idx) => ({
      karakaRank: idx + 1,
      karakaTitle: c.role,
      graha: cap(c.graha),
      degInSign: c.degInSign,
      rashiIndex: c.sign,
      rashiName: c.rashiName,
    }));
    return withD11(
      {
        scheme: 7,
        yantraKarakas: core,
        karakas: list,
      },
      PRAMANA.PATHA_JAIMINI
    );
  }

  // 8-karaka scheme: Sun..Saturn forward degInSign; Rahu = 30 - degInSign
  const candidates = [...SEVEN_GRAHAS, 'Rahu']
    .filter((g) => grahaLons[g] !== undefined)
    .map((g) => {
      const rawDeg = degInSignOf(grahaLons[g]);
      const effDeg = g === 'Rahu' ? 30 - rawDeg : rawDeg;
      return {
        graha: g,
        rashiIndex: signOf(grahaLons[g]),
        rashiName: RASHI_NAMES[signOf(grahaLons[g])],
        degInSign: Number(rawDeg.toFixed(6)),
        effectiveDeg: Number(effDeg.toFixed(6)),
      };
    })
    .sort((a, b) => b.effectiveDeg - a.effectiveDeg)
    .map((entry, idx) => ({
      ...entry,
      karakaRank: idx + 1,
      karakaTitle: CARA_8_NAMES[idx] || `Karaka ${idx + 1}`,
    }));

  return withD11(
    {
      scheme: 8,
      karakas: candidates,
      atmakaraka: candidates[0] || null,
      amatyakaraka: candidates[1] || null,
      darakaraka: candidates[candidates.length - 1] || null,
    },
    PRAMANA.PATHA_JAIMINI
  );
}

/**
 * Arudha Padas A1..A12 (AL = A1, UL = A12) with 1st/7th exception shift (+10 signs).
 */
function arudhaPadas({
  lagnaSign,
  grahaSigns = null,
  grahaLons = null,
  dualLordPolicy = 'jaimini-stronger',
}) {
  const signs =
    grahaSigns ||
    Object.fromEntries(Object.entries(grahaLons || {}).map(([g, l]) => [g, signOf(l)]));

  const pickLord = (s) => {
    if (dualLordPolicy === 'parashari-single' || (s !== 7 && s !== 10)) {
      return RASHI_LORDS[s];
    }
    const [l1, l2] = s === 7 ? ['Mars', 'Ketu'] : ['Saturn', 'Rahu'];
    const occ1 = Object.values(signs).filter((x) => x === signs[l1]).length;
    const occ2 = Object.values(signs).filter((x) => x === signs[l2]).length;
    if (occ1 !== occ2) return occ1 > occ2 ? l1 : l2;
    if (EXALT_SIGN[l1] === signs[l1] && EXALT_SIGN[l2] !== signs[l2]) return l1;
    if (EXALT_SIGN[l2] === signs[l2] && EXALT_SIGN[l1] !== signs[l1]) return l2;
    return l1;
  };

  const padas = [];
  for (let h = 1; h <= 12; h++) {
    const houseSign = (lagnaSign + h - 1) % 12;
    const lord = pickLord(houseSign);
    const lordSign = signs[lord] ?? houseSign;
    const dist = (lordSign - houseSign + 12) % 12;
    let arudhaSign = (lordSign + dist) % 12;
    let exceptionApplied = false;
    // BPHS 29.3 / JS 1.1.30: if Arudha falls in the 1st or 7th from house, shift 10th from itself (9 steps 0-based)
    if (arudhaSign === houseSign || arudhaSign === (houseSign + 6) % 12) {
      arudhaSign = (arudhaSign + 9) % 12;
      exceptionApplied = true;
    }
    padas.push({
      house: h,
      label: h === 1 ? 'AL (A1)' : h === 12 ? 'UL (A12)' : `A${h}`,
      houseSignName: RASHI_NAMES[houseSign],
      lord,
      lordSignName: RASHI_NAMES[lordSign],
      arudhaSign,
      arudhaSignName: RASHI_NAMES[arudhaSign],
      exceptionApplied,
    });
  }

  // Also include core yantra output when `grahaSigns`/`grahaLons` resolved
  const lowerSigns = Object.fromEntries(
    Object.entries(signs).map(([k, v]) => [k.toLowerCase(), v])
  );
  const yantraArudha = computeArudhaPadas(((Math.trunc(lagnaSign) % 12) + 12) % 12, lowerSigns);

  return withD11(
    {
      lagnaSign,
      dualLordPolicy,
      AL: padas[0],
      UL: padas[11],
      padas,
      yantraReference: yantraArudha,
    },
    PRAMANA.PATHA_JAIMINI
  );
}

/**
 * Kārakāṃśa (Navāṃśa sign occupied by Ātmakāraka) & Svāṃśa relative placements.
 */
function karakamsha({ akLon, grahaLons, lagnaLon = null }) {
  const navPart = Math.floor(degInSignOf(akLon) / (30 / 9)) % 9;
  const rashiIdx = signOf(akLon);
  const startByElement = [0, 9, 6, 3][rashiIdx % 4];
  const klSign = (startByElement + navPart) % 12;

  const placementsFromKL = {};
  for (const [g, l] of Object.entries(grahaLons || {})) {
    const gs = signOf(l);
    placementsFromKL[g] = {
      d1Sign: RASHI_NAMES[gs],
      houseFromKL: houseDist(klSign, gs),
    };
  }

  let lagnaNavSign = null;
  if (lagnaLon !== null && lagnaLon !== undefined) {
    const lNav = Math.floor(degInSignOf(lagnaLon) / (30 / 9)) % 9;
    const lStart = [0, 9, 6, 3][signOf(lagnaLon) % 4];
    lagnaNavSign = (lStart + lNav) % 12;
  }

  return withD11(
    {
      karakamshaSignIdx: klSign,
      karakamshaSignName: RASHI_NAMES[klSign],
      svamshaFromLagnaD9: lagnaNavSign !== null ? RASHI_NAMES[lagnaNavSign] : null,
      placementsFromKL,
    },
    PRAMANA.PATHA_JAIMINI
  );
}

/**
 * Bādhaka Sthāna & Bādhakeśa (Chara=11, Sthira=9, Dvisvabhāva=7).
 */
function badhaka(lagnaSign, grahaSigns = null) {
  const l = ((Math.trunc(lagnaSign) % 12) + 12) % 12;
  const mod = l % 3;
  const badhakaHouse = mod === 0 ? 11 : mod === 1 ? 9 : 7;
  const badhakaSign = (l + badhakaHouse - 1) % 12;
  const badhakesha = RASHI_LORDS[badhakaSign];
  return withD11(
    {
      lagnaSignName: RASHI_NAMES[l],
      signModality: mod === 0 ? 'Chara' : mod === 1 ? 'Sthira' : 'Dvisvabhava',
      badhakaHouse,
      badhakaSignIdx: badhakaSign,
      badhakaSignName: RASHI_NAMES[badhakaSign],
      badhakesha,
      badhakeshaPlacedSign:
        grahaSigns && grahaSigns[badhakesha] !== undefined
          ? RASHI_NAMES[grahaSigns[badhakesha]]
          : null,
    },
    PRAMANA.PATHA_BPHS
  );
}

/**
 * Jaimini Rāśi-Dṛṣṭi & Kāraka Yogas evaluator.
 */
function jaiminiYogas({ lagnaSign, grahaLons, scheme = 7 }) {
  const gSigns = Object.fromEntries(Object.entries(grahaLons).map(([g, l]) => [g, signOf(l)]));
  const ck = charaKarakas(grahaLons, scheme);
  const list = ck.karakas || ck.yantraKarakas?.karakas || [];
  const ak = list[0];
  const amk = list[1];
  const pk = list[4];
  const dk = list[list.length - 1];
  const ar = arudhaPadas({ lagnaSign, grahaSigns: gSigns, grahaLons });
  const kl = ak ? karakamsha({ akLon: grahaLons[ak.graha], grahaLons }) : null;

  const connected = (sA, sB) => sA !== undefined && sB !== undefined && (sA === sB || rashiDrishti(sA, sB));

  const yogas = [];
  if (ak && amk) {
    const active = connected(gSigns[ak.graha], gSigns[amk.graha]);
    yogas.push({
      id: 'jaimini-ak-amk',
      name: 'AK–AmK Raja Yoga (Jaimini)',
      active,
      details: `${ak.graha} (${RASHI_NAMES[gSigns[ak.graha]]}) & ${amk.graha} (${RASHI_NAMES[gSigns[amk.graha]]})`,
    });
  }
  if (ak && pk) {
    const active = connected(gSigns[ak.graha], gSigns[pk.graha]);
    yogas.push({
      id: 'jaimini-ak-pk',
      name: 'AK–PK Vidya / Creative Yoga',
      active,
      details: `${ak.graha} & ${pk.graha}`,
    });
  }
  if (ak && dk) {
    const active = connected(gSigns[ak.graha], gSigns[dk.graha]);
    yogas.push({
      id: 'jaimini-ak-dk',
      name: 'AK–DK Partnership Congruence',
      active,
      details: `${ak.graha} & ${dk.graha}`,
    });
  }

  const alSign = ar.AL.arudhaSign;
  const ulSign = ar.UL.arudhaSign;
  const alUlRel = houseDist(alSign, ulSign);
  yogas.push({
    id: 'jaimini-al-ul',
    name: 'AL–UL Mutual Kendra / Trikona Alignment',
    active: [1, 4, 5, 7, 9, 10].includes(alUlRel),
    details: `AL=${RASHI_NAMES[alSign]}, UL=${RASHI_NAMES[ulSign]} (house distance ${alUlRel})`,
  });

  if (kl) {
    const klSign = kl.karakamshaSignIdx;
    const jupKendra = [1, 4, 7, 10].includes(houseDist(klSign, gSigns.Jupiter));
    yogas.push({
      id: 'jaimini-kl-guru',
      name: 'Guru in Kendra / Trikona from Karakamsha',
      active: jupKendra || [5, 9].includes(houseDist(klSign, gSigns.Jupiter)),
      details: `KL=${kl.karakamshaSignName}, Jupiter in ${RASHI_NAMES[gSigns.Jupiter]}`,
    });
  }

  return withD11(
    {
      activeCount: yogas.filter((y) => y.active).length,
      yogas,
      charaKarakas: ck,
      arudhaPadas: ar,
      karakamsha: kl,
      badhaka: badhaka(lagnaSign, gSigns),
    },
    PRAMANA.PATHA_JAIMINI
  );
}

module.exports = {
  rashiDrishti,
  allRashiAspectors,
  rashiSambandha,
  sthiraKarakas,
  charaKarakas,
  arudhaPadas,
  karakamsha,
  badhaka,
  argalaJaimini: computeArgala,
  jaiminiYogas,
};
