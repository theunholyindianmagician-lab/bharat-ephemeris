'use strict';
/**
 * satya-shesa-chain.js — Experimental Mode 4 (EXPERIMENTAL_MODE_4_RULE_D)
 * प्रमाण: आधुनिक (experimental Mode 4 sandbox) + गणित (exact Rational on N = 30^8) + स्वामी-परम्परा (Pardeep Sehrawat, Mandate 18)
 *
 * Propagates Earth = sesa = 0.037825 and per-graha g(1 + s) across all four zero-anchors:
 *   1. ahargana       day-count zero shifted from 0 to sesa (D13 meridian aside, D1c turn-spanda)
 *   2. Kali-0 origin  dhruva and mean motion shifted per graha dimension g(1 + s)
 *   3. manda/sighra   epicycle/deferent geometry about non-point Earth = sesa (SS 2.34-45)
 *   4. Mesadi frame   Kali-0 anchored D23 trepidation frame on shifted Mesadi zero = sesa
 *
 * Governance (Rule D - EXPERIMENTAL_MODE_4_RULE_D):
 *   - Strictly isolated experimental Mode 4; never alters canonical Mode 1 (patha),
 *     Mode 2 (mukhya / bija), or Mode 3 (drik / N-body) outputs.
 *   - No enhance-on-enhance: builds directly on pure Surya-Siddhanta patha rationals (Q)
 *     on the N = 30^8 spanda lattice, never stacking onto Mode 2 bija corrections.
 *   - Exact limit check: at sesa = 0, every formula in this module reduces to canonical
 *     aryabhatiya.js / SS patha to 0 spandas.
 */

const {
  Rational,
  Q,
  integerSqrt,
  N_SPANDAS,
  SPANDAS_PER_RASHI,
  SPANDAS_PER_NAKSHATRA,
  SPANDAS_PER_PADA,
  SPANDAS_PER_ARCMIN,
  SPANDAS_PER_ARCSEC,
} = require('../yantra/spanda-lattice');
const M = require('../yantra/meridian.js');
const AB = require('../yantra/patha/aryabhatiya.js');

const {
  HALF,
  AMSHA,
  VIKALA,
  R,
  PARAM_SETS,
  GRAHA_NODES,
  SPHUTA_AB,
  nakDays,
  epochOffset,
  dhruvaMahayugaBody,
  dhruvaKalpaBody,
  kalpaRate,
  jya,
  kotijya,
  dhanus,
  paridhiAt,
  ucca,
  pata,
  ayanamsha,
  spashtaGraha,
} = AB;

const N = N_SPANDAS;
const RASHI = SPANDAS_PER_RASHI;
const NAKSHATRA = SPANDAS_PER_NAKSHATRA;
const NAVAMSHA = RASHI / 9n;
const PADA = SPANDAS_PER_PADA;
const KALA = SPANDAS_PER_ARCMIN;

const MODE_TAG = 'EXPERIMENTAL_MODE_4_RULE_D';
const MODE_NUMBER = 4;
const RULE_D_NOTICE =
  'Rule D (EXPERIMENTAL_MODE_4_RULE_D): experimental zero = sesa chain on pure SS patha; '
  + 'never stacked on bija/drik and never mutating canonical Mode 1/2/3 outputs.';
const PRAMANA_MODE_4 =
  'आधुनिक (experimental Mode 4) + गणित (exact Q on N = 30^8) + स्वामी-परम्परा (Pardeep Sehrawat, Mandate 18, 2026-11-10, EXPERIMENTAL_MODE_4_RULE_D)';

const SESA_DECIMAL = Q(37825n, 1000000n);
const SESA_CANDRA_SHANI_EXACT = Q(
  PARAM_SETS.SS.bh.candra % PARAM_SETS.SS.bh.shani,
  PARAM_SETS.SS.bh.shani
);

// D13 Mahakaleshvara meridian & Kali epoch JD derived from meridian.js (no raw magic literal)
const D13_MERIDIAN_DEG = Rational.from(M.MERIDIAN_DEG);
const KALI_EPOCH_JD_D13 = Rational.from(M.KALI_JD0).sub(D13_MERIDIAN_DEG.div(360n));

const GRAHA_DIMENSION_G = Object.freeze({
  prithvi: 0n,
  candra: 1n,
  surya: 2n,
  mangala: 3n,
  budha: 4n,
  guru: 5n,
  shukra: 6n,
  shani: 7n,
  rahu: 8n,
  ketu: 9n,
});

const GRAHA_ORDER_MODE_4 = Object.freeze([
  'surya',
  'candra',
  'mangala',
  'budha',
  'guru',
  'shukra',
  'shani',
  'rahu',
  'ketu',
]);

const qOf = (x) => (x instanceof Rational ? x : Rational.from(x));
const qNeg = (q) => q.neg();
const qClamp = (x, lo, hi) => (x.lt(lo) ? lo : x.gt(hi) ? hi : x);

function angleParts(a) {
  const am = qOf(a).mod(N);
  const out = {};
  let r = am;
  for (const [name, size] of [['rashi', RASHI], ['amsha', AMSHA], ['kala', KALA], ['vikala', VIKALA]]) {
    const q = r.div(size).floor();
    out[name] = q;
    r = r.sub(q * size);
  }
  out.residual_spanda = r.toString();
  out.navamsha_108 = am.div(NAVAMSHA).floor();
  out.nakshatra_27 = am.div(NAKSHATRA).floor();
  out.pada_in_nakshatra = am.mod(NAKSHATRA).div(PADA).floor() + 1n;
  return out;
}

function qToFixed(q, decimals = 6) {
  const qq = qOf(q);
  const neg = qq.n < 0n;
  const an = neg ? -qq.n : qq.n;
  const scale = 10n ** BigInt(decimals);
  const scaled = (an * scale + qq.d / 2n) / qq.d;
  const whole = scaled / scale;
  const frac = (scaled % scale).toString().padStart(decimals, '0');
  return `${neg && scaled > 0n ? '-' : ''}${whole.toString()}${decimals > 0 ? `.${frac}` : ''}`;
}

function resolveSesa(opts = {}) {
  if (opts.sesa !== undefined && opts.sesa !== null) {
    if (opts.sesa instanceof Rational) return opts.sesa;
    if (typeof opts.sesa === 'bigint' || typeof opts.sesa === 'number') {
      if (typeof opts.sesa === 'number') {
        if (!Number.isFinite(opts.sesa)) throw new RangeError('non-finite sesa');
        return Q(BigInt(Math.round(opts.sesa * 1e9)), 1000000000n);
      }
      return Q(opts.sesa);
    }
    throw new TypeError('unsupported sesa type');
  }
  if (opts.sesaReading === 'candra_shani_exact') return SESA_CANDRA_SHANI_EXACT;
  return SESA_DECIMAL;
}

function grahaScale(body, opts = {}) {
  if (!(body in GRAHA_DIMENSION_G)) throw new RangeError(`unknown body ${body}`);
  const s = resolveSesa(opts);
  const g = GRAHA_DIMENSION_G[body];
  if (g === 0n) return s;
  return Q(g).mul(Q(1n).add(s));
}

function grahaShiftDelta(body, opts = {}) {
  if (!(body in GRAHA_DIMENSION_G)) throw new RangeError(`unknown body ${body}`);
  const s = resolveSesa(opts);
  const g = GRAHA_DIMENSION_G[body];
  if (g === 0n) return s;
  return Q(g).mul(s);
}

function shesaScaleTable(opts = {}) {
  const s = resolveSesa(opts);
  const unitPlusS = Q(1n).add(s);
  const rows = {};
  for (const [body, g] of Object.entries(GRAHA_DIMENSION_G)) {
    const pos = grahaScale(body, { sesa: s });
    const shift = grahaShiftDelta(body, { sesa: s });
    rows[body] = {
      g: g.toString(),
      canonical_rung: g.toString(),
      shesa_rung: pos,
      shesa_rung_decimal: qToFixed(pos, 6),
      shift,
      shift_decimal: qToFixed(shift, 6),
    };
  }
  const ring9 = Q(9n).mul(unitPlusS);
  const ring972 = Q(972n).mul(unitPlusS);
  return {
    mode: MODE_NUMBER,
    tag: MODE_TAG,
    sesa: s,
    sesa_decimal: qToFixed(s, 9),
    unit_scale: unitPlusS,
    ring_9_scaled: ring9,
    ring_9_scaled_decimal: qToFixed(ring9, 6),
    ring_972_scaled: ring972,
    ring_972_scaled_decimal: qToFixed(ring972, 6),
    rows,
  };
}

// ── Anchor 1: Ahargana & D1c Turn-Spanda on Zero = Sesa ───────────────────────
const savanaDaySpanda = (ps = PARAM_SETS.SS) => Q(N * nakDays(ps), ps.savana);

function aharganaFromJdD13(jd) {
  const j = jd instanceof Rational ? jd : Q(BigInt(Math.round(Number(jd) * 1e9)), 1000000000n);
  return j.sub(KALI_EPOCH_JD_D13);
}
function aharganaFromSpanda(t, ps = PARAM_SETS.SS) {
  return qOf(t).div(savanaDaySpanda(ps));
}
function spandaFromAhargana(ahargana, ps = PARAM_SETS.SS) {
  return qOf(ahargana).mul(savanaDaySpanda(ps));
}
function aharganaShesa(ahargana, ps = PARAM_SETS.SS, opts = {}) {
  const s = resolveSesa(opts);
  const aq = qOf(ahargana);
  const shifted = aq.add(s);
  const daySpanda = savanaDaySpanda(ps);
  const tCanon = aq.mul(daySpanda);
  const tShesa = shifted.mul(daySpanda);
  return {
    mode: MODE_NUMBER,
    tag: MODE_TAG,
    canonical_ahargana: aq,
    sesa_day_origin: s,
    ahargana_shesa: shifted,
    canonical_spanda_q: tCanon,
    spanda_shesa_q: tShesa,
    delta_spanda_q: tShesa.sub(tCanon),
  };
}

// ── Anchor 2: Kali-0 Origin & Mean Longitude on g(1 + s) ──────────────────────
function dhruvaShesa(ps = PARAM_SETS.SS, body, opts = {}) {
  const s = resolveSesa(opts);
  const bhKey = body === 'budha' || body === 'shukra' ? 'surya' : body === 'ketu' ? 'rahu' : body;
  let base = dhruvaMahayugaBody(ps, bhKey);
  if (body === 'ketu') base = base.add(HALF).mod(N);
  const shiftBody =
    body in GRAHA_DIMENSION_G
      ? body
      : body === 'budha_sighra'
        ? 'budha'
        : body === 'shukra_sighra'
          ? 'shukra'
          : null;
  const originShift = shiftBody ? grahaShiftDelta(shiftBody, { sesa: s }).mul(AMSHA) : Q(0n);
  return {
    canonical_dhruva: base,
    origin_shift_spanda: originShift,
    dhruva_shesa: base.add(originShift).mod(N),
  };
}

function meanLongitudeShesa(ps = PARAM_SETS.SS, body, tOrQ, opts = {}) {
  const s = resolveSesa(opts);
  const tCanon = qOf(tOrQ);
  const dayShiftSpanda = s.mul(savanaDaySpanda(ps));
  const tEff = opts.preShiftedTime ? tCanon : tCanon.add(dayShiftSpanda);
  const bhKey = body === 'budha' || body === 'shukra' ? 'surya' : body;
  const off = epochOffset(ps);
  const dt = off ? tEff.sub(off) : tEff;
  const motion = Q(ps.bh[bhKey]).mul(dt).div(nakDays(ps));
  const dh = dhruvaShesa(ps, body, { sesa: s });
  const lon = motion.add(dh.dhruva_shesa).mod(N);
  return {
    mean_shesa: lon,
    canonical_dhruva: dh.canonical_dhruva,
    origin_shift_spanda: dh.origin_shift_spanda,
    t_effective_q: tEff,
  };
}

function uccaShesa(ps = PARAM_SETS.SS, body, tOrQ, opts = {}) {
  const s = resolveSesa(opts);
  const tCanon = qOf(tOrQ);
  const tEff = opts.preShiftedTime ? tCanon : tCanon.add(s.mul(savanaDaySpanda(ps)));
  if (body === 'candra') {
    const off = epochOffset(ps);
    const dt = off ? tEff.sub(off) : tEff;
    const shift = grahaShiftDelta('candra', { sesa: s }).mul(AMSHA);
    return Q(ps.bh.candra_ucca, nakDays(ps))
      .mul(dt)
      .add(dhruvaMahayugaBody(ps, 'candra_ucca'))
      .add(shift)
      .mod(N);
  }
  if (ps.uccaFixed) {
    return ps.uccaFixed[body].add(grahaShiftDelta(body, { sesa: s }).mul(AMSHA)).mod(N);
  }
  const key = `${body}_ucca`;
  const shift = grahaShiftDelta(body, { sesa: s }).mul(AMSHA);
  return kalpaRate(key, ps).mul(tEff).add(dhruvaKalpaBody(key)).add(shift).mod(N);
}

function pataShesa(ps = PARAM_SETS.SS, body, tOrQ, opts = {}) {
  const s = resolveSesa(opts);
  const tCanon = qOf(tOrQ);
  const tEff = opts.preShiftedTime ? tCanon : tCanon.add(s.mul(savanaDaySpanda(ps)));
  if (body === 'candra') {
    const off = epochOffset(ps);
    const dt = off ? tEff.sub(off) : tEff;
    const shift = grahaShiftDelta('rahu', { sesa: s }).mul(AMSHA);
    return Q(ps.bh.rahu, nakDays(ps))
      .mul(dt)
      .add(dhruvaMahayugaBody(ps, 'rahu'))
      .add(shift)
      .mod(N);
  }
  if (ps.pataFixed) {
    return ps.pataFixed[body].add(grahaShiftDelta(body, { sesa: s }).mul(AMSHA)).mod(N);
  }
  const key = `${body}_pata`;
  const shift = grahaShiftDelta(body, { sesa: s }).mul(AMSHA);
  return kalpaRate(key, ps).mul(tEff).add(dhruvaKalpaBody(key)).add(shift).mod(N);
}

// ── Anchor 3: Manda & Śīghra about Non-Point Earth = Sesa (SS 2.34-45) ───────
function mandaPhalaShesa(lon, mandocca, pair, opts = {}) {
  const s = resolveSesa(opts);
  const kendra = qOf(lon).sub(mandocca).mod(N);
  const unitPlusS = Q(1n).add(s);
  const raw = jya(kendra).mul(paridhiAt(kendra, pair)).mul(unitPlusS).div(360n);
  return qNeg(dhanus(qClamp(raw, qOf(-R), qOf(R))));
}

function sighraPhalaShesa(kendra, pair, opts = {}) {
  const s = resolveSesa(opts);
  const k = qOf(kendra).mod(N);
  const p = paridhiAt(k, pair);
  const bhuja = jya(k).mul(p).div(360n);
  const koti = kotijya(k).mul(p).div(360n);
  const rShesa = qOf(R).mul(Q(1n).add(s));
  const x = rShesa.add(koti);
  const k2 = x.mul(x).add(bhuja.mul(bhuja));
  const karna = integerSqrt(k2.n * k2.d) / k2.d;
  const ratio = qClamp(bhuja.mul(R).div(karna), qOf(-R), qOf(R));
  return [dhanus(ratio), karna];
}

function defaultSighroccaShesa(ps = PARAM_SETS.SS, body, tOrQ, opts = {}) {
  const s = resolveSesa(opts);
  if (['mangala', 'guru', 'shani'].includes(body)) {
    return meanLongitudeShesa(ps, 'surya', tOrQ, { ...opts, sesa: s }).mean_shesa;
  }
  return meanLongitudeShesa(ps, `${body}_sighra`, tOrQ, { ...opts, sesa: s }).mean_shesa;
}

function spashtaGrahaShesa(ps = PARAM_SETS.SS, body, tOrQ, opts = {}) {
  const s = resolveSesa(opts);
  const subOpts = { ...opts, sesa: s };
  if (GRAHA_NODES.includes(body)) {
    const p = pataShesa(ps, 'candra', tOrQ, subOpts);
    const lon = body === 'rahu' ? p : p.add(HALF).mod(N);
    return {
      mode: MODE_NUMBER,
      tag: MODE_TAG,
      body,
      g: GRAHA_DIMENSION_G[body].toString(),
      scale_g_1_plus_s: grahaScale(body, subOpts),
      mean: lon,
      spashta: lon,
      pata_spanda: p,
      steps: body === 'rahu' ? ['mean pata on sesa chain (no manda, no sighra)'] : ['mean pata on sesa chain (no manda, no sighra)', '+ half turn'],
      pramana: PRAMANA_MODE_4,
    };
  }
  const mObj = meanLongitudeShesa(ps, body, tOrQ, subOpts);
  const m = mObj.mean_shesa;
  const mandocca = opts.mandocca ?? uccaShesa(ps, body, tOrQ, subOpts);
  const mp = ps.paridhiManda[body];
  if (body === 'surya' || body === 'candra') {
    const ph = mandaPhalaShesa(m, mandocca, mp, subOpts);
    return {
      mode: MODE_NUMBER,
      tag: MODE_TAG,
      body,
      g: GRAHA_DIMENSION_G[body].toString(),
      scale_g_1_plus_s: grahaScale(body, subOpts),
      mean: m,
      mandocca,
      manda_phala: ph,
      spashta: m.add(ph).mod(N),
      steps: ['manda (Earth = sesa)'],
      pramana: PRAMANA_MODE_4,
    };
  }
  const sp = ps.paridhiSighra[body];
  const sighrocca = opts.sighrocca ?? defaultSighroccaShesa(ps, body, tOrQ, subOpts);
  const half = (q) => q.div(2n);
  if (ps.sphutaMethod === SPHUTA_AB) {
    if (['mangala', 'guru', 'shani'].includes(body)) {
      const l1 = m.add(half(mandaPhalaShesa(m, mandocca, mp, subOpts))).mod(N);
      const l2 = l1.add(half(sighraPhalaShesa(sighrocca.sub(l1), sp, subOpts)[0])).mod(N);
      const l3 = m.add(mandaPhalaShesa(l2, mandocca, mp, subOpts)).mod(N);
      const [s2, karna] = sighraPhalaShesa(sighrocca.sub(l3), sp, subOpts);
      return {
        mode: MODE_NUMBER, tag: MODE_TAG, body,
        g: GRAHA_DIMENSION_G[body].toString(), scale_g_1_plus_s: grahaScale(body, subOpts),
        mean: m, l1, l2, manda_spashta: l3, spashta: l3.add(s2).mod(N), sighra_karna_spanda: karna,
        steps: ['half manda', 'half sighra', 'whole manda', 'whole sighra'], method: SPHUTA_AB, pramana: PRAMANA_MODE_4,
      };
    }
    const u1 = qOf(mandocca).sub(half(sighraPhalaShesa(sighrocca.sub(m), sp, subOpts)[0])).mod(N);
    const l1 = m.add(mandaPhalaShesa(m, u1, mp, subOpts)).mod(N);
    const [s2, karna] = sighraPhalaShesa(sighrocca.sub(l1), sp, subOpts);
    return {
      mode: MODE_NUMBER, tag: MODE_TAG, body,
      g: GRAHA_DIMENSION_G[body].toString(), scale_g_1_plus_s: grahaScale(body, subOpts),
      mean: m, mandocca_corrected: u1, manda_spashta: l1, spashta: l1.add(s2).mod(N), sighra_karna_spanda: karna,
      steps: ['half sighra on the mandocca, reversed', 'whole manda', 'whole sighra'], method: SPHUTA_AB, pramana: PRAMANA_MODE_4,
    };
  }
  const l1 = m.add(half(sighraPhalaShesa(sighrocca.sub(m), sp, subOpts)[0])).mod(N);
  const l2 = l1.add(half(mandaPhalaShesa(l1, mandocca, mp, subOpts))).mod(N);
  const l3 = m.add(mandaPhalaShesa(l2, mandocca, mp, subOpts)).mod(N);
  const [s2, karna] = sighraPhalaShesa(sighrocca.sub(l3), sp, subOpts);
  return {
    mode: MODE_NUMBER, tag: MODE_TAG, body,
    g: GRAHA_DIMENSION_G[body].toString(), scale_g_1_plus_s: grahaScale(body, subOpts),
    mean: m, mandocca, sighrocca, l1, l2, manda_spashta: l3, spashta: l3.add(s2).mod(N), sighra_karna_spanda: karna,
    steps: ['half sighra', 'half manda', 'whole manda', 'whole sighra'], pramana: PRAMANA_MODE_4,
  };
}

// ── Anchor 4: Meṣādi Frame (D23 Kali-0 Formula) on Zero = Sesa ─────────────────
function ayanamshaD23Shesa(ps = PARAM_SETS.SS, tOrQ, opts = {}) {
  const s = resolveSesa(opts);
  if (!ps.trepidation) {
    return {
      mode: MODE_NUMBER,
      tag: MODE_TAG,
      ayanamsha_spanda: Q(0n),
      mesadi_zero_spanda: s.mul(AMSHA),
      kali_years_shesa: Q(0n),
    };
  }
  const tCanon = qOf(tOrQ);
  const tEff = opts.preShiftedTime ? tCanon : tCanon.add(s.mul(savanaDaySpanda(ps)));
  const kaliYears = tEff.mul(ps.years).div(nakDays(ps) * N);
  const phase = kaliYears.div(7200n).mod(1n);
  const theta = phase.mul(N);
  const qn4 = N / 4n;
  const q = theta.div(qn4).floor();
  const rem = theta.sub(q * qn4);
  const bhuja = q === 0n || q === 2n ? rem : qOf(qn4).sub(rem);
  const mag = bhuja.mul(Q(3n, 10n));
  const libration = phase.gte(Q(1n, 2n)) ? mag : qNeg(mag);
  const mesadiZeroSpanda = s.mul(AMSHA);
  const ayanShesa = libration.add(mesadiZeroSpanda);
  return {
    mode: MODE_NUMBER,
    tag: MODE_TAG,
    ayanamsha_spanda: ayanShesa,
    libration_d23_spanda: libration,
    mesadi_zero_spanda: mesadiZeroSpanda,
    kali_years_shesa: kaliYears,
    frame_rule: 'D23/D23a/D23b on Mode 4: nirayana grahas stay un-rotated by frame choice; sayana = nirayana + ayanamsha_spanda',
  };
}

function signedArcsecDiff(aSpanda, bSpanda) {
  let d = qOf(aSpanda).sub(bSpanda).mod(N);
  if (d.gt(HALF)) d = d.sub(N);
  return d.div(VIKALA);
}

function evaluateSatyaShesaChain(input = {}, opts = {}) {
  const psKey = input.psKey || 'SS';
  const ps = PARAM_SETS[psKey];
  if (!ps) throw new RangeError(`unknown parameter set ${psKey}`);
  const s = resolveSesa(opts);

  let tBase;
  let aharganaBase;
  if (input.tSpanda !== undefined) {
    tBase = typeof input.tSpanda === 'bigint' ? input.tSpanda : BigInt(input.tSpanda);
    aharganaBase = aharganaFromSpanda(tBase, ps);
  } else if (input.ahargana !== undefined) {
    aharganaBase = qOf(input.ahargana);
    tBase = spandaFromAhargana(aharganaBase, ps).floor();
  } else {
    tBase = 0n;
    aharganaBase = Q(0n);
  }

  const subOpts = { ...opts, sesa: s };
  const ah = aharganaShesa(aharganaBase, ps, subOpts);
  const frame = ayanamshaD23Shesa(ps, tBase, subOpts);
  const canonAyanBefore = ayanamsha(ps, tBase);

  const grahas = {};
  const canonicalGrahas = {};
  const deltaVsCanonicalArcsec = {};

  for (const b of GRAHA_ORDER_MODE_4) {
    const m4 = spashtaGrahaShesa(ps, b, tBase, subOpts);
    const c1 = spashtaGraha(ps, b, tBase);
    grahas[b] = {
      ...m4,
      spashta_parts: angleParts(m4.spashta),
      sayana_spashta: m4.spashta.add(frame.ayanamsha_spanda).mod(N),
    };
    canonicalGrahas[b] = c1;
    deltaVsCanonicalArcsec[b] = signedArcsecDiff(m4.spashta, c1.spashta);
  }

  const canonAyanAfter = ayanamsha(ps, tBase);
  let canonicalUntouched = canonAyanBefore.eq(canonAyanAfter);
  for (const b of GRAHA_ORDER_MODE_4) {
    const again = spashtaGraha(ps, b, tBase);
    if (!again.spashta.eq(canonicalGrahas[b].spashta)) canonicalUntouched = false;
  }
  if (!canonicalUntouched) {
    throw new Error('Rule D violation: canonical Mode 1 state mutated');
  }

  const sunLon = grahas.surya.spashta;
  const moonLon = grahas.candra.spashta;
  const elong = moonLon.sub(sunLon).mod(N);
  const tithiArc = 12n * AMSHA;
  const karanaArc = 6n * AMSHA;

  return {
    mode: MODE_NUMBER,
    tag: MODE_TAG,
    rule_d: RULE_D_NOTICE,
    pramana: PRAMANA_MODE_4,
    canonical_untouched: canonicalUntouched,
    parameter_set: psKey,
    t_spanda_input: tBase.toString(),
    sesa: s,
    scale_table: shesaScaleTable(subOpts),
    ahargana: ah,
    frame_d23: {
      ...frame,
      canonical_d23_spanda: canonAyanBefore,
      delta_arcsec: signedArcsecDiff(frame.ayanamsha_spanda, canonAyanBefore),
    },
    grahas,
    panchanga_mode_4: {
      tithi_index: elong.div(tithiArc).floor().toString(),
      nakshatra_index: moonLon.div(NAKSHATRA).floor().toString(),
      yoga_index: sunLon.add(moonLon).mod(N).div(NAKSHATRA).floor().toString(),
      karana_index: elong.div(karanaArc).floor().toString(),
      surya_rashi_index: sunLon.div(RASHI).floor().toString(),
    },
    canonical_mode_1_reference: {
      ayanamsha_spanda: canonAyanBefore,
      spashta_spanda: Object.fromEntries(GRAHA_ORDER_MODE_4.map((b) => [b, canonicalGrahas[b].spashta])),
    },
    delta_mode_4_minus_mode_1_arcsec: Object.fromEntries(
      Object.entries(deltaVsCanonicalArcsec).map(([b, q]) => [b, qToFixed(q, 4)])
    ),
  };
}

function runSelfVerification() {
  let checks = 0;
  const assert = (cond, msg) => {
    if (!cond) throw new Error(`satya-shesa-chain self-check failed: ${msg}`);
    checks += 1;
  };

  assert(MODE_TAG === 'EXPERIMENTAL_MODE_4_RULE_D', 'explicit Rule D tag');
  assert(MODE_NUMBER === 4, 'mode 4 number');
  assert(SESA_DECIMAL.eq(Q(37825n, 1000000n)), 'sesa = 0.037825');
  assert(SESA_CANDRA_SHANI_EXACT.eq(Q(231n, 6107n)), 'Candra/Shani exact remainder 231/6107');

  for (const t of [0n, 1232162381436609092n]) {
    const zeroRun = evaluateSatyaShesaChain({ tSpanda: t }, { sesa: Q(0n) });
    assert(zeroRun.canonical_untouched === true, 'canonical untouched at s=0');
    assert(zeroRun.frame_d23.ayanamsha_spanda.eq(ayanamsha(PARAM_SETS.SS, t)), `D23 exact match at s=0, t=${t}`);
    for (const b of GRAHA_ORDER_MODE_4) {
      const c1 = spashtaGraha(PARAM_SETS.SS, b, t).spashta;
      assert(zeroRun.grahas[b].spashta.eq(c1), `${b} exact match at s=0, t=${t}`);
    }
  }

  const k0 = evaluateSatyaShesaChain({ ahargana: 0n });
  assert(k0.canonical_untouched === true, 'canonical untouched at Kali-0');
  assert(k0.ahargana.ahargana_shesa.eq(SESA_DECIMAL), 'ahargana zero shifted to 0.037825');
  assert(!k0.frame_d23.ayanamsha_spanda.eq(0n), 'Mesadi D23 shifted at Kali-0');
  assert(k0.scale_table.rows.ketu.shesa_rung.eq(Q(9n).mul(Q(1n).add(SESA_DECIMAL))), 'ring 9 -> 9(1+s)');

  const modern = evaluateSatyaShesaChain({ ahargana: 1872889n });
  assert(modern.canonical_untouched === true, 'canonical untouched at ahargana 1872889');
  for (const b of GRAHA_ORDER_MODE_4) {
    assert(!modern.grahas[b].spashta.eq(modern.canonical_mode_1_reference.spashta_spanda[b]), `${b} shifted on Mode 4`);
  }

  return { ok: true, checks, mode: MODE_NUMBER, tag: MODE_TAG, sesa: SESA_DECIMAL.toString() };
}

if (typeof require !== 'undefined' && require.main === module) {
  const verify = runSelfVerification();
  const ah = process.argv[2] !== undefined && !process.argv[2].startsWith('--') ? BigInt(process.argv[2]) : 1872889n;
  const sample = evaluateSatyaShesaChain({ ahargana: ah });
  console.log(JSON.stringify({
    verification: verify,
    mode: sample.mode,
    tag: sample.tag,
    canonical_untouched: sample.canonical_untouched,
    ahargana_shesa_decimal: qToFixed(sample.ahargana.ahargana_shesa, 6),
    d23_shesa_deg: qToFixed(sample.frame_d23.ayanamsha_spanda.div(AMSHA), 6),
    d23_canon_deg: qToFixed(sample.frame_d23.canonical_d23_spanda.div(AMSHA), 6),
    delta_mode_4_minus_mode_1_arcsec: sample.delta_mode_4_minus_mode_1_arcsec,
  }, null, 2));
}

module.exports = Object.freeze({
  MODE_TAG,
  MODE_NUMBER,
  RULE_D_NOTICE,
  PRAMANA_MODE_4,
  SESA_DECIMAL,
  SESA_CANDRA_SHANI_EXACT,
  D13_MERIDIAN_DEG,
  KALI_EPOCH_JD_D13,
  GRAHA_DIMENSION_G,
  GRAHA_ORDER_MODE_4,
  qToFixed,
  resolveSesa,
  grahaScale,
  grahaShiftDelta,
  shesaScaleTable,
  savanaDaySpanda,
  aharganaFromJdD13,
  aharganaFromSpanda,
  spandaFromAhargana,
  aharganaShesa,
  dhruvaShesa,
  meanLongitudeShesa,
  uccaShesa,
  pataShesa,
  mandaPhalaShesa,
  sighraPhalaShesa,
  defaultSighroccaShesa,
  spashtaGrahaShesa,
  ayanamshaD23Shesa,
  evaluateSatyaShesaChain,
  runSelfVerification,
});
