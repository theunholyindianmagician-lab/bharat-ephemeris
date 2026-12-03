'use strict';
/**
 * ss-pata.js — महापात (व्यतीपात एवं वैधृत) — SS ch.11 declinations, next pāta,
 * sthityardha, pāta-kāla (sambhava / madhya / antya), SS 11.20 third vyatīpāta, and
 * स्वामी-परम्परा 4.25 ghaṭī pāta-sthiti dual readings.
 *
 * प्रमाण: पाठ (SS 11.1–2, 11.4–6, 11.12–15, 11.20) · गणित (exact Rational on N = 30^8) ·
 * स्वामी-परम्परा (4.25 ghaṭī total/half readings).
 */

const AB = require('./aryabhatiya.js');
const { Q } = require('../spanda-lattice');

const {
  N, HALF, AMSHA, KALA, NADI,
  qOf, bigAbs, qTrunc, signedHalfTurn,
  dhanus, krantijya, ayanamsha,
  spashtaSurya, spashtaCandra, shara,
  rootsIn, savanaDaySpanda,
  dailyMotion, bimbaKala, bimbaKalaPatha, suryaDiscPramana,
} = AB;

const PIN_SS_11_12 = 'ED v11-12 :4637-4640 (krantyoh samatve patah)';
const PIN_SS_11_13 = 'ED v11-13 :4651-4654 (vivara-liptikah shashtighnyash candrabhuktyaptah)';
const PIN_SS_11_14 = 'ED v11-14 :4668-4671 (ravindu-mana-yogardham ... bhuktyantarenaptam sthityardham)';
const PIN_SS_11_15 = 'ED v11-15 :4684-4687 (patakalah sphuto madhyah; sthityardha-varjitah sambhava; tat-samyukto antya)';
const PIN_SS_11_20 = 'ED v11-20 :4744-4747 (shashankarka-yuter lipta bhabhogena vibhajitah; labdham saptadashanto)';
const PIN_SVAMI_PATA_STHITI = 'SVAMI-GANITA-SANGRAHA-2026-11-01.md:255 (pata-sthiti 4.25 ghati)';
const LABEL_SVAMI = 'स्वामी-परम्परा (Pardeep Sehrawat)';

const BHABHOGA_LIPTA = 800n;
const TRITIYA_VYATIPATA_LABDHA = 17n;
const SVAMI_PATA_STHITI_GHATI = Q(17n, 4n);

function declinations(ps, t) {
  const ay = ayanamsha(ps, t);
  const sun = spashtaSurya(ps, t).add(ay).mod(N);
  const moonN = spashtaCandra(ps, t);
  const moon = moonN.add(ay).mod(N);
  const ds = dhanus(krantijya(sun));
  const dm = dhanus(krantijya(moon)).add(shara(ps, 'candra', moonN, t));
  return { sun_sayana: sun, moon_sayana: moon, delta_sun: ds, delta_moon: dm };
}

function firstTrueRoot(F, t, step, horizon) {
  const T = BigInt(t);
  for (const r of rootsIn(F, T, T + BigInt(horizon), step)) {
    if (qOf(F(r)).abs().lt(AMSHA)) return r;
  }
  return null;
}

function nextPata(ps, t, kind = 'vyatipata') {
  const target = kind === 'vyatipata' ? qOf(HALF) : Q(0n);
  const Fsum = (u) => {
    const d = declinations(ps, u);
    return signedHalfTurn(d.sun_sayana.add(d.moon_sayana).sub(target));
  };
  const Dsav = savanaDaySpanda(ps);
  const t0 = firstTrueRoot(Fsum, t, Dsav.div(24n).floor(), qTrunc(Q(32n, 1n).mul(Dsav)));
  if (t0 === null) return null;
  const Fdecl = (u) => {
    const d = declinations(ps, u);
    return kind === 'vyatipata' ? d.delta_moon.sub(d.delta_sun) : d.delta_moon.add(d.delta_sun);
  };
  const dTrunc = qTrunc(Dsav);
  const roots = rootsIn(Fdecl, t0 - dTrunc, t0 + dTrunc, NADI);
  let tr = t0;
  if (roots.length) {
    tr = roots[0];
    let bd = bigAbs(roots[0] - t0);
    for (const r of roots) {
      const dd = bigAbs(r - t0);
      if (dd < bd) { bd = dd; tr = r; }
    }
  }
  const d = declinations(ps, tr);
  return {
    kind,
    t_sum_root: t0,
    t_declination_root: tr,
    ...d,
    residual_F_spanda: Fdecl(tr),
    pramana: 'पाठ form SS 11.1-2, 11.6 + गणित',
  };
}

function sthityardha(ps, t) {
  const ds = bimbaKalaPatha(ps, 'surya', t);
  const dm = bimbaKala(ps, 'candra', t);
  const dsM = bimbaKala(ps, 'surya', t);
  const vs = dailyMotion(ps, 'surya', t);
  const vm = dailyMotion(ps, 'candra', t);
  const antara = vm.sub(vs).div(KALA);
  const halfSum = ds.add(dm).div(2n);
  const halfSumM = dsM.add(dm).div(2n);
  const nadika = halfSum.mul(60n).div(antara);
  const nadikaM = halfSumM.mul(60n).div(antara);
  const Dsav = savanaDaySpanda(ps);
  const sp = suryaDiscPramana(ps);
  return {
    t: BigInt(t),
    surya_bimba_kala: ds,
    candra_bimba_kala: dm,
    surya_bhukti_kala: vs.div(KALA),
    candra_bhukti_kala: vm.div(KALA),
    bhukti_antara_kala: antara,
    mana_yogardha_kala: halfSum,
    sthityardha_nadika_savana: nadika,
    sthityardha_spanda: nadika.mul(Dsav).div(60n),
    tier: 'पाठ',
    surya_bimba_pramana: sp.patha,
    mukhya: {
      tier: 'मुख्य',
      surya_bimba_kala: dsM,
      surya_bimba_pramana: sp.mukhya,
      mana_yogardha_kala: halfSumM,
      sthityardha_nadika_savana: nadikaM,
      sthityardha_spanda: nadikaM.mul(Dsav).div(60n),
    },
    pramana: `पाठ SS 11.14 (${PIN_SS_11_14}) + गणित`,
  };
}

function svamiPataSthiti(ps) {
  const g = savanaDaySpanda(ps).div(60n);
  const G4 = SVAMI_PATA_STHITI_GHATI;
  return {
    ghati: G4,
    reading_total: { sthiti_ghati: G4, half_ghati: G4.div(2n), half_spanda: G4.div(2n).mul(g) },
    reading_half: { sthiti_ghati: G4.mul(2n), half_ghati: G4, half_spanda: G4.mul(g) },
    pramana: `${LABEL_SVAMI}; ${PIN_SVAMI_PATA_STHITI}`,
  };
}

function pataKala(ps, t, kind = 'vyatipata') {
  const r = nextPata(ps, t, kind);
  if (r === null) return null;
  const madhya = r.t_declination_root;
  const s = sthityardha(ps, madhya);
  const h = s.sthityardha_spanda;
  const own = svamiPataSthiti(ps);
  const ht = own.reading_total.half_spanda;
  const hh = own.reading_half.half_spanda;
  const M = qOf(madhya);
  return {
    kind,
    pata: r,
    madhya,
    patha: {
      sambhava: M.sub(h),
      madhya,
      antya: M.add(h),
      sthityardha_spanda: h,
      sthityardha_nadika_savana: s.sthityardha_nadika_savana,
      detail: s,
      pramana: `पाठ SS 11.15 (${PIN_SS_11_15}) + SS 11.14 + गणित`,
    },
    svami: {
      total_4_25: { sambhava: M.sub(ht), antya: M.add(ht) },
      half_4_25: { sambhava: M.sub(hh), antya: M.add(hh) },
      pramana: own.pramana,
    },
    difference_svami_total_minus_patha_half_spanda: ht.sub(h),
  };
}

function yogaSumLipta(ps, t) {
  return spashtaSurya(ps, t).add(spashtaCandra(ps, t)).mod(N).div(KALA);
}

function tritiyaVyatipata(ps, t) {
  const Dsav = savanaDaySpanda(ps);
  const step = Dsav.div(24n).floor();
  const horizon = qTrunc(Q(32n, 1n).mul(Dsav));
  const crossing = (k, after) => {
    const target = qOf(k * BHABHOGA_LIPTA * KALA);
    return firstTrueRoot((u) => signedHalfTurn(spashtaSurya(ps, u).add(spashtaCandra(ps, u)).sub(target)), after, step, horizon);
  };
  const end = crossing(TRITIYA_VYATIPATA_LABDHA, t);
  if (end === null) return null;
  const start = crossing(TRITIYA_VYATIPATA_LABDHA - 1n, end - qTrunc(Q(3n, 1n).mul(Dsav)));
  return {
    t_end: end,
    t_start: start,
    sum_lipta_at_end: yogaSumLipta(ps, end),
    labdha_at_end: yogaSumLipta(ps, end).div(BHABHOGA_LIPTA),
    sum_lipta_at_end_plus_1: yogaSumLipta(ps, end + 1n),
    bhabhoga_lipta: BHABHOGA_LIPTA,
    labdha_target: TRITIYA_VYATIPATA_LABDHA,
    pramana: `पाठ SS 11.20 (${PIN_SS_11_20}) + गणित (bhabhoga 800 = 21600/27)`,
  };
}

module.exports = Object.freeze({
  PIN_SS_11_12, PIN_SS_11_13, PIN_SS_11_14, PIN_SS_11_15, PIN_SS_11_20, PIN_SVAMI_PATA_STHITI,
  BHABHOGA_LIPTA, TRITIYA_VYATIPATA_LABDHA, SVAMI_PATA_STHITI_GHATI,
  declinations, firstTrueRoot, nextPata, sthityardha, svamiPataSthiti, pataKala, yogaSumLipta, tritiyaVyatipata,
});
