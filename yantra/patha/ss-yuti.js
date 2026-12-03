'use strict';
/**
 * ss-yuti.js — ग्रहयुति, बिम्ब मान, exact SS 7.14 surd enclosures, and SS 7.18–23
 * planetary conjunction verdicts (पाठ and स्वामी-परम्परा tiers).
 *
 * प्रमाण: पाठ (SS 7.13–23: planet diameters, SS 7.14 exact surd interval arithmetic
 * without square-root flooring, ullekha/bheda/apasavya/samāgama/kūṭa-vigraha conditions
 * and victor rules, SS 7.23b Candra-samāgama) · गणित · स्वामी-परम्परा (owner disc table
 * and yuddha-bheda / jayī readings; D11: study geometry, not prediction).
 */

const AB = require('./aryabhatiya.js');
const { Q, integerSqrt } = require('../spanda-lattice');

const {
  N, AMSHA, KALA, R,
  qOf, bigAbs, qTrunc, qClamp, signedHalfTurn,
  spashtaGraha, karnaSquare, defaultSighrocca, savanaDaySpanda,
  truePlace, rootsIn, sharaReport,
  BIMBA_YOJANA, MOON_ORBIT_YOJANA_PER_KALA, LABEL_SS_RULE_AB,
  AB_PLANET_VISHKAMBHA_FRACTION, AB_PLANET_PIN, bimbaSet,
  bimbaKala, bimbaKalaPatha, suryaDiscPramana,
} = AB;

const qMax = (a, b) => (a.gte(b) ? a : b);

const PIN_SS_7_13 = 'ED v7-13 :3631-3634';
const PIN_SS_7_14 = 'ED v7-14 :3644-3647, gloss :3652';
const PIN_SS_7_19 = 'ED v7-19 :3701-3704';
const PIN_SS_7_20 = 'ED v7-20 :3713-3716';
const PIN_SS_7_21 = 'ED v7-21 :3725-3728';
const PIN_SS_7_22 = 'ED v7-22 :3737-3740';
const PIN_SS_7_23 = 'ED v7-23 :3748-3751';
const PIN_SVAMI_YUDDHA = 'SVAMI-GANITA-SANGRAHA-2026-11-01.md:252-253 (yuddha-bheda, discs, jayi)';
const LABEL_SVAMI = 'स्वामी-परम्परा (Pardeep Sehrawat)';

const PLANET_BIMBA_YOJANA = Object.freeze({
  mangala: 30n, budha: 45n, guru: 60n, shukra: 75n, shani: Q(45n, 2n),
});
const SS_7_13_VISHKAMBHA_YOJANA = Object.freeze({
  mangala: 30n, shani: Q(75n, 2n), budha: 45n, guru: Q(105n, 2n), shukra: 60n,
});
const SVAMI_BIMBA_VIKALA_MADHYA_KARNA = Object.freeze({
  mangala: 120n, shani: 150n, budha: 180n, guru: 210n, shukra: 240n,
});
const SVAMI_AMSHUVIMARDA_EXTRA_KALA = 2n;
const SAMAGAMA_PARTNER = 'guru';

const D11_YUTI =
  'D11: a graha-yuddha class and victor are geometry of the text, shown for study. They are not a prediction about any person or event.';

const YUDDHA_CLASS_PATHA_PRAMANA =
  'पाठ SS 7.18 (ullekha, bheda), SS 7.19 (amshuvimarda / apasavya under 1 deg when one body is anu), SS 7.20 (samagama over 1 deg if both balanvita) + गणित; anu: पाठ NOT DEFINED';
const YUDDHA_CLASS_OLD_PRAMANA =
  'भारतीय-सदृश (prior construction): bheda d < |r1 - r2|, ullekha d <= r1 + r2, d < 1 deg amshuvimarda, else apasavya/samagama';

function planetBimbaKala(ps, body, t) {
  if (BIMBA_YOJANA[body] !== undefined) return bimbaKala(ps, body, t);
  const sp = spashtaGraha(ps, body, t);
  return qOf(PLANET_BIMBA_YOJANA[body])
    .div(MOON_ORBIT_YOJANA_PER_KALA)
    .mul(R)
    .div(qOf(sp.sighra_karna_spanda));
}

function textVishkambha(ps, body) {
  if (ps.key === 'SS') return [qOf(SS_7_13_VISHKAMBHA_YOJANA[body]), `patha SS 7.13 (${PIN_SS_7_13})`];
  return [qOf(bimbaSet(ps).candra).mul(AB_PLANET_VISHKAMBHA_FRACTION[body]), `patha ${AB_PLANET_PIN}`];
}

// ── SS 7.14 Exact Rational Surd Enclosures (No Floor) ─────────────────────────
const DISC_WIDTH_KALA = Q(1n, N);
const DISC_MAX_EXP = 60n;
const DISC_714_METHOD =
  'exact: K3^2, K4^2 rational; disc = coefficient / (sqrt(K3^2) + sqrt(K4^2)) kala; enclosure lo <= disc <= hi via scaled integerSqrt with floor and +1 checks; hi - lo < 1/30^8 kala';

function rootBounds(x, scale) {
  const xq = qOf(x);
  const sc = BigInt(scale);
  if (xq.lt(0n)) throw new RangeError('ss-yuti: rootBounds of a negative square');
  const p = xq.n;
  const q = xq.d;
  const target = p * sc * sc;
  const a = integerSqrt(target / q);
  if (a * a * q > target) throw new Error('ss-yuti: rootBounds floor check failed');
  if (a * a * q === target) return [Q(a, sc), Q(a, sc)];
  if ((a + 1n) * (a + 1n) * q <= target) throw new Error('ss-yuti: rootBounds +1 check failed');
  return [Q(a, sc), Q(a + 1n, sc)];
}

function discExact(v) {
  const vq = qOf(v);
  return {
    lo: vq, hi: vq, exact: true, width: Q(0n), width_bound_kala: DISC_WIDTH_KALA, scale_exp: 0n,
    surd: null, method: 'exact rational (no root)',
  };
}

function disc714(coefficient, k3Sq, k4Sq, width = DISC_WIDTH_KALA) {
  const coeff = qOf(coefficient);
  const k3 = qOf(k3Sq);
  const k4 = qOf(k4Sq);
  const w = qOf(width);
  for (let e = 1n; e <= DISC_MAX_EXP; e++) {
    const m = 30n ** e;
    const [aLo, aHi] = rootBounds(k3, m);
    const [bLo, bHi] = rootBounds(k4, m);
    const lo = coeff.div(aHi.add(bHi));
    const hi = coeff.div(aLo.add(bLo));
    if (hi.sub(lo).lt(w) || lo.eq(hi)) {
      return {
        lo, hi, exact: lo.eq(hi), width: hi.sub(lo), width_bound_kala: w, scale_exp: e,
        surd: {
          coefficient: coeff, k3_sq: k3, k4_sq: k4,
          form: 'coefficient / (sqrt(k3_sq) + sqrt(k4_sq)) kala; k3_sq, k4_sq in spanda^2',
        },
        method: DISC_714_METHOD,
      };
    }
  }
  throw new Error(`ss-yuti: disc714 width not reached at 30^${DISC_MAX_EXP}`);
}

function discInterval(disc, width) {
  if (disc.surd === null) return [disc.lo, disc.hi];
  if (disc.hi.sub(disc.lo).lt(width)) return [disc.lo, disc.hi];
  const r = disc714(disc.surd.coefficient, disc.surd.k3_sq, disc.surd.k4_sq, width);
  return [r.lo, r.hi];
}

function decide(fn, discs, exps = [8n, 16n, 24n, 32n, 40n, 48n, 56n]) {
  for (const e of exps) {
    const w = Q(1n, 30n ** e);
    const r = fn(discs.map((x) => discInterval(x, w)));
    if (r !== null) return r;
  }
  return null;
}

const ivLt = (d, iv) => (d.lt(iv[0]) ? true : d.gte(iv[1]) ? false : null);
const ivLe = (d, iv) => (d.lte(iv[0]) ? true : d.gt(iv[1]) ? false : null);

function cmpDiscs(d1, d2) {
  return decide(([[l1, h1], [l2, h2]]) => {
    if (h1.lt(l2)) return -1;
    if (l1.gt(h2)) return 1;
    if (l1.eq(h1) && l2.eq(h2) && l1.eq(l2)) return 0;
    return null;
  }, [d1, d2]);
}

function discScale(disc, f) {
  const fq = qOf(f);
  const out = { ...disc, lo: disc.lo.mul(fq), hi: disc.hi.mul(fq), width: disc.width.mul(fq) };
  if (disc.surd !== null) out.surd = { ...disc.surd, coefficient: disc.surd.coefficient.mul(fq) };
  return out;
}

function karnaSq34(ps, body, t) {
  const sp = spashtaGraha(ps, body, t);
  const kendra = sp.l2 !== undefined ? sp.l2.sub(AB.ucca(ps, body, BigInt(t))) : sp.mean.sub(sp.mandocca_corrected);
  return [
    karnaSquare(kendra, ps.paridhiManda[body]),
    karnaSquare(defaultSighrocca(ps, body, t).sub(sp.manda_spashta), ps.paridhiSighra[body]),
  ];
}

function bimbaReadings(ps, body, t) {
  if (BIMBA_YOJANA[body] !== undefined) {
    const v = bimbaKala(ps, body, t);
    const vp = bimbaKalaPatha(ps, body, t);
    const sp = body === 'surya' ? suryaDiscPramana(ps) : { patha: 'पाठ: SS 4.2-4.3', mukhya: 'मुख्य = पाठ (Moon)' };
    return {
      body,
      engine_kala: v,
      patha_7_13_madhya_kala: vp,
      patha_7_13_sphuta_kala: discExact(vp),
      svami_madhya_kala: v,
      svami_sphuta_kala: v,
      tier: {
        engine_kala: 'मुख्य',
        patha_7_13_madhya_kala: 'पाठ',
        patha_7_13_sphuta_kala: 'पाठ',
        svami_madhya_kala: 'मुख्य',
        svami_sphuta_kala: 'मुख्य',
      },
      patha_pramana: `${sp.patha} (SS 7.13 has no Sun or Moon row)`,
      svami_pramana: sp.mukhya,
      pramana: 'bimba_kala_patha (पाठ) and bimba_kala (मुख्य), SS 4.1-5 form',
    };
  }
  const sp = spashtaGraha(ps, body, t);
  const k = qOf(R).div(qOf(BigInt(sp.sighra_karna_spanda)));
  const [k3Sq, k4Sq] = karnaSq34(ps, body, t);
  const [v0, pin] = textVishkambha(ps, body);
  const perKala = bimbaSet(ps).candra_yojana_per_kala;
  const mText = v0.div(perKala);
  const mSvami = Q(SVAMI_BIMBA_VIKALA_MADHYA_KARNA[body], 60n);
  const ruleAb = ps.key === 'SS' ? '' : `; SS 7.14: ${LABEL_SS_RULE_AB}`;
  return {
    body,
    engine_kala: planetBimbaKala(ps, body, t),
    engine_pramana: 'मुख्य: PLANET_BIMBA_YOJANA (owner G07 #11) x R / K4',
    patha_7_13_madhya_kala: mText,
    patha_7_13_sphuta_kala: disc714(mText.mul(2n * R), k3Sq, k4Sq),
    patha_pramana: `पाठ: ${pin} / ${perKala} + SS 7.14 (${PIN_SS_7_14}): sphuta = x 2R / (K3 + K4)${ruleAb}`,
    mukhya_7_13_sphuta_kala: mText.mul(k),
    mukhya_7_13_pramana: 'मुख्य: the same table x R / K4 (the owner reading of SS 7.14)',
    svami_madhya_kala: mSvami,
    svami_sphuta_kala: mSvami.mul(k),
    svami_pramana: `मुख्य: ${LABEL_SVAMI}; ${PIN_SVAMI_YUDDHA}; sphuta = x R / K4`,
    karna_scale: k,
    k3_sq: k3Sq,
    k4_sq: k4Sq,
    k4_spanda_floor: qOf(R).div(k).floor(),
  };
}

// ── SS 7.18–7.23 Class & Victor Rules ─────────────────────────────────────────
function yuddhaPathaReadings(dKala) {
  const d = qOf(dKala);
  return {
    ullekha: { condition: 'tarakasparsha: the two stars touch (SS 7.18)', computed: false },
    bheda: { condition: 'bhede: one pierces the other (SS 7.18)', computed: false },
    amshuvimarda: { condition: 'amshuyoge parasparam: the rays meet (SS 7.19a)', computed: false },
    apasavya: {
      condition: 'amshad une and eko atra ced anuh: d < 1 amsha and one body anu (SS 7.19b)',
      d_lt_1_amsha: d.lt(60n), anu: null, computed: 'd here; anu: पाठ NOT DEFINED',
    },
    samagama: {
      condition: 'amshad adhike and bhavatash ced balanvitau: d > 1 amsha and both strong (SS 7.20a)',
      d_gt_1_amsha: d.gt(60n), bala: null, computed: 'd here; bala: दृक् input',
    },
    at_1_amsha: d.eq(60n),
  };
}

function yuddhaClassPatha(dKala) {
  const d = qOf(dKala);
  if (d.lt(60n)) return 'apasavya if one body is anu (SS 7.19b; anu: पाठ NOT DEFINED); amshuvimarda if the rays meet (SS 7.19a; amshuyoga: दृक्)';
  if (d.gt(60n)) return 'samagama if both are balanvita (SS 7.20a; bala: दृक्)';
  return 'd = 1 amsha: SS 7.19-7.20 are silent';
}

function yuddhaClassEngineOld(dKala, r1Kala, r2Kala) {
  const d = qOf(dKala);
  const r1 = qOf(r1Kala);
  const r2 = qOf(r2Kala);
  if (d.lt(r1.sub(r2).abs())) return 'bheda (occultation)';
  if (d.lte(r1.add(r2))) return 'ullekha (grazing)';
  if (d.lt(60n)) return 'amshuvimarda (rays mix)';
  return 'apasavya / samagama (separate)';
}

function svamiClass(dKala, B1, B2, body1, body2) {
  const d = qOf(dKala);
  const b1 = qOf(B1);
  const b2 = qOf(B2);
  const half = b1.add(b2).div(2n);
  if (d.lt(b1.sub(b2).abs().div(2n))) return 'bhedana';
  if (d.lte(half)) return 'ullekha';
  if (d.lte(half.add(SVAMI_AMSHUVIMARDA_EXTRA_KALA))) return 'amshuvimarda';
  if (d.lte(60n)) return body1 === SAMAGAMA_PARTNER || body2 === SAMAGAMA_PARTNER ? 'samagama' : 'apasavya';
  return 'beyond 1 deg: no owner class (text SS 7.20: samagama if both balanvita)';
}

function svamiClassDisc(dKala, D1, D2, body1, body2, f = Q(1n)) {
  const d = qOf(dKala);
  const fq = qOf(f);
  const r = decide((ivs) => {
    const [[l1, h1], [l2, h2]] = ivs.map(([lo, hi]) => [fq.mul(lo), fq.mul(hi)]);
    const dlo = l1.sub(h2);
    const dhi = h1.sub(l2);
    const ad = dlo.gte(0n) ? [dlo, dhi] : dhi.lte(0n) ? [dhi.neg(), dlo.neg()] : [Q(0n), qMax(dlo.neg(), dhi)];
    let c = ivLt(d, [ad[0].div(2n), ad[1].div(2n)]);
    if (c === null) return null;
    if (c) return 'bhedana';
    const half = [l1.add(l2).div(2n), h1.add(h2).div(2n)];
    c = ivLe(d, half);
    if (c === null) return null;
    if (c) return 'ullekha';
    c = ivLe(d, [half[0].add(SVAMI_AMSHUVIMARDA_EXTRA_KALA), half[1].add(SVAMI_AMSHUVIMARDA_EXTRA_KALA)]);
    if (c === null) return null;
    if (c) return 'amshuvimarda';
    if (d.lte(60n)) return body1 === SAMAGAMA_PARTNER || body2 === SAMAGAMA_PARTNER ? 'samagama' : 'apasavya';
    return 'beyond 1 deg: no owner class (text SS 7.20: samagama if both balanvita)';
  }, [D1, D2]);
  return r !== null ? r : 'undecided: d meets a threshold of the surd discs within 1/30^56 kala';
}

function jayiSvami(body1, body2, s1, s2, b1, b2) {
  const sq1 = qOf(s1);
  const sq2 = qOf(s2);
  const bq1 = qOf(b1);
  const bq2 = qOf(b2);
  let w;
  let rule;
  if (!sq1.eq(sq2)) {
    w = sq1.gt(sq2) ? body1 : body2;
    rule = 'uttara-vikshepi jayi';
  } else if (!bq1.eq(bq2)) {
    w = bq1.gt(bq2) ? body1 : body2;
    rule = 'equal vikshepa: larger bimba';
  } else {
    w = null;
    rule = 'equal vikshepa and equal bimba: no victor by this rule';
  }
  return { jayi: w, rule, pramana: `${LABEL_SVAMI}; ${PIN_SVAMI_YUDDHA}` };
}

function jayiPatha(body1, body2, s1, s2, dKala) {
  const c = qOf(s1).cmp(qOf(s2));
  const north = c > 0 ? body1 : c < 0 ? body2 : null;
  const south = north === null ? null : north === body1 ? body2 : body1;
  let w;
  let rule;
  if (body1 === 'shukra' || body2 === 'shukra') {
    w = 'shukra';
    rule = 'SS 7.23 bhargavah prayasho jayi (mostly; not absolute)';
  } else if (north !== null) {
    w = north;
    rule = 'SS 7.21 vijito dakshinashritah; udakstho ... jayi (unless the southern one is bali: yamye api yo bali)';
  } else {
    w = null;
    rule = 'equal shara: SS 7.21 gives no side; bala / dipti decide (दृक् inputs, yuddhaTextVerdict)';
  }
  const apas = qOf(dKala).lt(60n);
  return {
    jayi: w,
    vijita: w === null ? null : w === body1 ? body2 : body1,
    rule,
    northern: north,
    southern: south,
    apasavya_text: apas,
    pihita_if_apasavya: apas && w !== null,
    open: [
      'SS 7.19b eko atra ced anuh: apasavya also needs one body anu (anu: पाठ NOT DEFINED)',
      'SS 7.21 yamye api yo bali: bala is a दृक् input',
      'SS 7.22 dipti (samagama / kuta-vigraha) is a दृक् input',
    ],
    verdict: 'yuddhaTextVerdict (conditions, class and victor with sources)',
    pramana: `पाठ SS 7.19-7.23 (${[PIN_SS_7_19, PIN_SS_7_20, PIN_SS_7_21, PIN_SS_7_23].join('; ')})`,
  };
}

const DRIK_OBS = 'दृक् (observation), not computable from the text';
const OBS_SET_KEYS = Object.freeze(['anu', 'bali', 'dipta', 'svalpa', 'vidhvasta', 'vivarna', 'ruksha']);
const SRC_7_18 = "SS 7.18 'ullekham tarakasparshad bhede bhedah' (ED:3692-3693)";
const SRC_7_19A = "SS 7.19a 'yuddham amshuvimardakhyam amshuyoge parasparam' (ED:3703-3704)";
const SRC_7_19B = "SS 7.19b 'amshad une apasavyakhyam yuddham eko atra ced anuh' (ED:3703-3704)";
const SRC_7_20A = "SS 7.20a 'samagamo amshad adhike bhavatash ced balanvitau' (ED:3715-3716)";
const SRC_7_20B = "SS 7.20b 'apasavye jito yuddhe pihito anur adiptiman' (ED:3715-3716)";
const SRC_7_21 = "SS 7.21 'ruksho vivarno vidhvasto vijito dakshinashritah; udakstho diptiman sthulo jayi yamye api yo bali' (ED:3727-3728)";
const SRC_7_22A = "SS 7.22a 'asannav apy ubhau diptau bhavatash cet samagamah' (ED:3739-3740)";
const SRC_7_22B = "SS 7.22b 'svalpau dvav api vidhvastau bhavetam kutavigrahau' (ED:3739-3740)";
const SRC_7_23 = "SS 7.23a 'udakstho dakshinastho va bhargavah prayasho jayi' (ED:3750-3751)";
const ANU_PATHA = "NOT DEFINED in text: SS 7.19b 'eko atra ced anuh' and 7.20b give no threshold";
const ANU_MUKHYA = 'मुख्य reading: the smaller पाठ disc (SS 7.13-7.14) of the two is anu';
const ANU_ITARA = 'itara reading: a body whose पाठ disc is below the stated fraction f of the other disc is anu';
const VERDICT_NOTE =
  "D11: geometry of the text, for study only. A class is 'decided' only when all its conditions are known; 'possible' lists classes with an open (दृक्) condition";

function obsNorm(obs, body1, body2) {
  const o = obs || {};
  const a = o.amshuyoga === undefined ? null : o.amshuyoga;
  if (a !== null && a !== true && a !== false) throw new RangeError('amshuyoga must be true, false or absent');
  const out = { amshuyoga: a };
  for (const k of OBS_SET_KEYS) {
    const v = o[k];
    if (v === undefined || v === null) {
      out[k] = null;
      continue;
    }
    const arr = [...v];
    const bad = arr.filter((x) => x !== body1 && x !== body2);
    if (bad.length) throw new RangeError(`observation ${k} names ${bad.join(',')}, not one of ${body1}, ${body2}`);
    out[k] = [body1, body2].filter((x) => arr.includes(x));
  }
  return out;
}

function classStatus(d, anu, o) {
  const lt = d.lt(60n);
  const gt = d.gt(60n);
  const both = (v) => (v === null ? null : v.length === 2);
  const apas = !lt ? false : anu === null ? null : anu.length === 1;
  const samA = !gt ? false : both(o.bali);
  const sv = both(o.svalpa);
  const vd = both(o.vidhvasta);
  const kuta = sv === false || vd === false ? false : sv === null || vd === null ? null : true;
  return {
    amshuvimarda: { status: o.amshuyoga, conditions: 'amshuyoga (दृक्)', source: SRC_7_19A },
    apasavya: { status: apas, conditions: "d < 60 kala and exactly one body anu ('eko')", source: SRC_7_19B },
    samagama_7_20: { status: samA, conditions: 'd > 60 kala and both balanvita (दृक्)', source: SRC_7_20A },
    samagama_7_22: { status: both(o.dipta), conditions: 'both dipta even when near (दृक्)', source: SRC_7_22A },
    kuta_vigraha: { status: kuta, conditions: 'both svalpa and both vidhvasta (दृक्)', source: SRC_7_22B },
  };
}

const sameList = (a, b) => a !== null && b !== null && a.length === b.length && a.every((x, i) => x === b[i]);

function verdictOf(body1, body2, d, north, larger, anu, anuLabel, o) {
  const cls = classStatus(d, anu, o);
  const decided = Object.keys(cls).filter((k) => cls[k].status === true);
  const possible = Object.keys(cls).filter((k) => cls[k].status === null);
  const meetingOnly = decided.length > 0 && decided.every((k) => ['samagama_7_20', 'samagama_7_22', 'kuta_vigraha'].includes(k));
  const south = north === null ? null : north === body1 ? body2 : body1;
  const bali = o.bali;
  let w;
  let rule;
  if (meetingOnly) {
    w = null;
    rule = 'samagama / kuta-vigraha: a meeting, no victor rule in SS 7.20a / 7.22';
  } else if (body1 === 'shukra' || body2 === 'shukra') {
    w = 'shukra';
    rule = `${SRC_7_23}: Venus mostly (prayashah) wins, north or south`;
  } else if (north === null) {
    if (bali !== null && bali.length === 1) {
      w = bali[0];
      rule = `${SRC_7_21}: equal shara; the bali one (दृक् input)`;
    } else {
      w = null;
      rule = 'equal shara: SS 7.21 gives no side; bala decides (दृक् input not supplied or not one body)';
    }
  } else if (bali !== null && sameList(bali, [south])) {
    w = south;
    rule = `${SRC_7_21}: 'yamye api yo bali' (the southern one is bali by दृक् input)`;
  } else {
    w = north;
    rule = `${SRC_7_21}: the southern one is vijita, the northern jayi${bali !== null ? '' : ' (unless the southern one is bali: दृक् input not supplied)'}`;
  }
  const vijita = w === null ? null : w === body1 ? body2 : body1;
  let open = [...(o.amshuyoga === null ? ['amshuyoga'] : []), ...OBS_SET_KEYS.filter((k) => k !== 'anu' && o[k] === null)];
  if (anu === null) open = ['anu', ...open];
  return {
    class: decided,
    class_possible: possible,
    class_status: cls,
    at_1_amsha: d.eq(60n),
    at_1_amsha_note: d.eq(60n) ? 'd = 60 kala: SS 7.19-7.20 are silent' : null,
    anu,
    anu_reading: anuLabel,
    jayi: w,
    vijita,
    jayi_rule: rule,
    pihita: cls.apasavya.status === true ? vijita : null,
    pihita_source: SRC_7_20B,
    jayi_marks: {
      udakstha: north, sthula: larger, diptiman: o.dipta, source: SRC_7_21,
      udakstha_is_sthula: north === null || larger === null ? null : north === larger,
    },
    open_inputs: open,
    note: VERDICT_NOTE,
  };
}

function yuddhaTextVerdict(body1, body2, s1, s2, D1, D2, obs = null, anuFraction = null) {
  const o = obsNorm(obs, body1, body2);
  const sq1 = qOf(s1);
  const sq2 = qOf(s2);
  const d = sq1.sub(sq2).abs().div(KALA);
  const c12 = sq1.cmp(sq2);
  const north = c12 > 0 ? body1 : c12 < 0 ? body2 : null;
  const south = north === null ? null : north === body1 ? body2 : body1;
  const c = cmpDiscs(D1, D2);
  const larger = c === null || c === 0 ? null : c > 0 ? body1 : body2;
  const smaller = c === null || c === 0 ? null : c > 0 ? body2 : body1;
  const touch = decide((ivs) => ivLe(d, [ivs[0][0].add(ivs[1][0]).div(2n), ivs[0][1].add(ivs[1][1]).div(2n)]), [D1, D2]);
  const anuM = smaller === null ? null : [smaller];
  let anuI = null;
  if (anuFraction !== null) {
    const f = qOf(anuFraction);
    if (!(f.gt(0n) && f.lt(1n))) throw new RangeError('anuFraction must lie in (0, 1)');
    anuI = [];
    for (const [x, X, Y] of [[body1, D1, D2], [body2, D2, D1]]) {
      const r = decide((ivs) => (ivs[0][1].lt(f.mul(ivs[1][0])) ? true : ivs[0][0].gte(f.mul(ivs[1][1])) ? false : null), [X, Y]);
      if (r === null) { anuI = null; break; }
      if (r) anuI.push(x);
    }
  }
  const obsC = (k, src) => ({ value: o[k], pramana: DRIK_OBS, source: src, api_parameter: k });
  const conditions = {
    d_kala: d,
    d_lt_1_amsha: { value: d.lt(60n), pramana: 'गणित (d = |shara_1 - shara_2| / kala against 60 kala)', source: SRC_7_19B },
    d_gt_1_amsha: { value: d.gt(60n), pramana: 'गणित', source: SRC_7_20A },
    udakstha: {
      value: north, dakshinashrita: south, shara_spanda: { [body1]: sq1, [body2]: sq2 },
      pramana: 'गणित: served shara (north positive); equal shara: null', source: `${SRC_7_21}; ${SRC_7_23}`,
    },
    sthula: {
      value: larger, decided: c !== null, discs_kala: { [body1]: D1, [body2]: D2 },
      pramana: 'गणित on पाठ discs SS 7.13-7.14 (exact enclosures)', source: 'SS 7.21, 7.13-14',
    },
    tarakasparsha: { value: touch, pramana: 'गणित: d <= r1 + r2 (पाठ names contact only)', source: SRC_7_18 },
    anu: {
      patha: null, patha_status: ANU_PATHA, observed: o.anu, observed_pramana: DRIK_OBS,
      api_parameter: 'anu', mukhya: { value: anuM, pramana: ANU_MUKHYA },
      itara: { fraction: anuFraction === null ? null : qOf(anuFraction), value: anuI, pramana: ANU_ITARA },
    },
    amshuyoga: { value: o.amshuyoga, pramana: DRIK_OBS, api_parameter: 'amshuyoga', source: SRC_7_19A },
    bala: obsC('bali', `${SRC_7_20A}; ${SRC_7_21}`),
    dipti: obsC('dipta', `${SRC_7_21}; ${SRC_7_22A}; ${SRC_7_20B}`),
    svalpa: obsC('svalpa', SRC_7_22B),
    vidhvasta: obsC('vidhvasta', `${SRC_7_21}; ${SRC_7_22B}`),
    vivarna: obsC('vivarna', SRC_7_21),
    ruksha: obsC('ruksha', SRC_7_21),
  };
  const anuP = o.anu;
  const vp = verdictOf(body1, body2, d, north, larger, anuP, `पाठ: observed only (${ANU_PATHA})`, o);
  const vm = verdictOf(body1, body2, d, north, larger, anuP !== null ? anuP : anuM, anuP !== null ? 'observed (दृक्)' : ANU_MUKHYA, o);
  const vi = anuFraction === null ? null : verdictOf(body1, body2, d, north, larger, anuP !== null ? anuP : anuI, ANU_ITARA, o);
  vp.tier = 'पाठ';
  vm.tier = 'मुख्य';
  if (vi !== null) vi.tier = 'itara';
  return { conditions, verdict_patha: vp, verdict_mukhya: vm, verdict_itara: vi };
}

function nextYuti(ps, body1, body2, t, horizonDays = 800) {
  const F = (u) => signedHalfTurn(truePlace(ps, body1, u).sub(truePlace(ps, body2, u)));
  const Dsav = savanaDaySpanda(ps);
  const T = BigInt(t);
  for (const r of rootsIn(F, T, T + qTrunc(Q(BigInt(horizonDays), 1n).mul(Dsav)), qTrunc(Dsav))) {
    if (F(r).abs().lt(AMSHA)) return r;
  }
  return null;
}

function yuddha(ps, body1, body2, tYuti, obs = null, anuFraction = null) {
  const s1 = sharaReport(ps, body1, tYuti).shara_spanda;
  const s2 = sharaReport(ps, body2, tYuti).shara_spanda;
  const b1 = bimbaReadings(ps, body1, tYuti);
  const b2 = bimbaReadings(ps, body2, tYuti);
  const D1 = b1.patha_7_13_sphuta_kala;
  const D2 = b2.patha_7_13_sphuta_kala;
  const m1 = planetBimbaKala(ps, body1, tYuti).div(2n);
  const m2 = planetBimbaKala(ps, body2, tYuti).div(2n);
  const dk = s1.sub(s2).abs().div(KALA);
  const tv = yuddhaTextVerdict(body1, body2, s1, s2, D1, D2, obs, anuFraction);
  return {
    t: BigInt(tYuti),
    shara_1: s1,
    shara_2: s2,
    dshara_kala: dk,
    r1_kala: discScale(D1, Q(1n, 2n)),
    r2_kala: discScale(D2, Q(1n, 2n)),
    class: yuddhaClassPatha(dk),
    class_tier: 'पाठ',
    class_pramana: YUDDHA_CLASS_PATHA_PRAMANA,
    class_patha_readings: yuddhaPathaReadings(dk),
    conditions: tv.conditions,
    verdict_patha: tv.verdict_patha,
    verdict_mukhya: tv.verdict_mukhya,
    verdict_itara: tv.verdict_itara,
    r1_kala_mukhya: m1,
    r2_kala_mukhya: m2,
    class_mukhya: svamiClass(dk, m1.mul(2n), m2.mul(2n), body1, body2),
    class_mukhya_tier: 'मुख्य',
    class_mukhya_pramana: `${LABEL_SVAMI} SVG:252 thresholds on मुख्य discs`,
    class_engine_old: yuddhaClassEngineOld(dk, m1, m2),
    class_engine_old_pramana: YUDDHA_CLASS_OLD_PRAMANA,
    southern: s1.lt(s2) ? body1 : body2,
    pramana: ps.key === 'SS' ? 'पाठ form SS 7.18-23 + गणित' : `SS 7.18-23: ${LABEL_SS_RULE_AB} + गणित`,
    disclaimer: D11_YUTI,
  };
}

function yutiReadings(ps, body1, body2, tYuti, obs = null, anuFraction = null) {
  const eng = yuddha(ps, body1, body2, tYuti, obs, anuFraction);
  const s1 = eng.shara_1;
  const s2 = eng.shara_2;
  const d = s1.sub(s2).abs().div(KALA);
  const r1 = bimbaReadings(ps, body1, tYuti);
  const r2 = bimbaReadings(ps, body2, tYuti);
  const owner = {};
  for (const [name, key] of [['svami_sphuta', 'svami_sphuta_kala'], ['svami_madhya', 'svami_madhya_kala']]) {
    const b1 = r1[key];
    const b2 = r2[key];
    owner[name] = {
      B_is_bimba: svamiClass(d, b1, b2, body1, body2),
      B_is_ardhavyasa: svamiClass(d, b1.div(2n), b2.div(2n), body1, body2),
    };
  }
  const D1 = r1.patha_7_13_sphuta_kala;
  const D2 = r2.patha_7_13_sphuta_kala;
  owner.patha_sphuta = {
    B_is_bimba: svamiClassDisc(d, D1, D2, body1, body2, Q(1n)),
    B_is_ardhavyasa: svamiClassDisc(d, D1, D2, body1, body2, Q(1n, 2n)),
  };
  return {
    t: BigInt(tYuti),
    dshara_kala: d,
    engine: eng,
    bimba: { [body1]: r1, [body2]: r2 },
    svami_class: owner,
    svami_class_pramana: `${LABEL_SVAMI}; ${PIN_SVAMI_YUDDHA}`,
    jayi_patha: jayiPatha(body1, body2, s1, s2, d),
    jayi_svami: jayiSvami(body1, body2, s1, s2, r1.svami_sphuta_kala, r2.svami_sphuta_kala),
    disclaimer: D11_YUTI,
  };
}

function candraSamagama(ps, body, t) {
  const ty = nextYuti(ps, body, 'candra', t, 40);
  if (ty === null) return null;
  const out = yutiReadings(ps, body, 'candra', ty);
  out.pramana = `पाठ SS 7.23 (${PIN_SS_7_23}) + गणित`;
  return out;
}

module.exports = Object.freeze({
  PIN_SS_7_13, PIN_SS_7_14, PIN_SS_7_19, PIN_SS_7_20, PIN_SS_7_21, PIN_SS_7_22, PIN_SS_7_23,
  PIN_SVAMI_YUDDHA, LABEL_SVAMI,
  PLANET_BIMBA_YOJANA, SS_7_13_VISHKAMBHA_YOJANA, SVAMI_BIMBA_VIKALA_MADHYA_KARNA,
  SVAMI_AMSHUVIMARDA_EXTRA_KALA, SAMAGAMA_PARTNER,
  D11_YUTI, YUDDHA_CLASS_PATHA_PRAMANA, YUDDHA_CLASS_OLD_PRAMANA,
  DRIK_OBS, OBS_SET_KEYS, ANU_PATHA, ANU_MUKHYA, ANU_ITARA,
  DISC_WIDTH_KALA, DISC_MAX_EXP, DISC_714_METHOD,
  planetBimbaKala, textVishkambha,
  rootBounds, discExact, disc714, discInterval, decide, cmpDiscs, discScale,
  karnaSq34, bimbaReadings,
  yuddhaPathaReadings, yuddhaClassPatha, yuddhaClassEngineOld,
  svamiClass, svamiClassDisc, jayiSvami, jayiPatha,
  obsNorm, yuddhaTextVerdict,
  nextYuti, yuddha, yutiReadings, candraSamagama,
});
