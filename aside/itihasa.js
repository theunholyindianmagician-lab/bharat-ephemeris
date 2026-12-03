'use strict';
/**
 * aside/itihasa.js — Historical Indian eclipse records (Parameshvara / Nilakantha Jyotirmimamsa)
 * referee harness against SS & AB (+ Parahita Sakabda-samskara) parameter sets.
 *
 * Pramana: आधुनिक / ऐतिहासिक (AS-03 — historical observation comparison only; never alters core patha).
 * Corpus: yantra/patha/corpus/jyotirmimamsa/eclipses.json (with optional sibling fallback).
 */

const fs = require('node:fs');
const path = require('node:path');
const MERIDIAN = require('../yantra/meridian.js');
const Lattice = require('../yantra/spanda-lattice.js');
const Aryabhatiya = require('../yantra/patha/aryabhatiya.js');
const SSGrahana = require('../yantra/patha/ss-grahana.js');
const ParahitaMadhyama = require('../yantra/patha/parahita-madhyama.js');
const DrikHorizon = require('./drik-horizon.js');

const { Q, Rational } = Lattice;
const SS = Aryabhatiya.PARAM_SETS.SS;
const AB = Aryabhatiya.PARAM_SETS.AB;
const N = Aryabhatiya.N;
const HALF = Aryabhatiya.HALF;
const KALA = Aryabhatiya.KALA;
const AMSHA = Aryabhatiya.AMSHA;
const R = Q(Aryabhatiya.R, 1n);

const PRAMANA = 'आधुनिक / ऐतिहासिक (AS-03: Jyotirmimamsa referee harness, ganita on patha vs drik observations)';

// Parameshvara's village on the Nila (JM p.36): palabha = 2 angula 18 vyangula (23/10), deshantara = -2 deg west of Ujjayini.
const VILLAGE_PALABHA = Q(23n, 10n);
const VILLAGE_DESHANTARA_DEG = -2;
const VILLAGE = Object.freeze({
  name: 'Nila-bank village (JM p.36)',
  palabha: 2.3,
  palabhaAngula: VILLAGE_PALABHA,
  deshantara: VILLAGE_DESHANTARA_DEG,
  latitude: DrikHorizon.latitudeOfPalabha(VILLAGE_PALABHA).toNumber(),
});

const RECORD_LOCUS = Object.freeze({
  'SDip-69': 'village',
  'SDip-70': 'village',
  'SDip-72': 'village',
  'SDip-74': 'village',
  'SDip-77': 'village',
  'SDip-79': 'village',
  'SDip-80': 'village',
  'SDip-81': 'village',
  'JM-Syanandurapura': 'village',
  'JM-Harihara': 'village',
});
const LOCI = Object.freeze({ village: VILLAGE });
const SEEN_AT_VILLAGE = Object.freeze({
  'SDip-69': false,
  'SDip-70': false,
  'SDip-72': true,
  'SDip-74': true,
  'SDip-77': true,
  'SDip-79': true,
  'SDip-80': true,
  'SDip-81': true,
  'SDip-83': false,
  'SDip-84': true,
  'SDip-85a': true,
  'SDip-85b': true,
});
const TIMED = Object.freeze({
  'SDip-79': Object.freeze({ contact: 'moksha', how: 'at_sunset', val: 0 }),
});

function resolveEclipsesCorpus(overridePath) {
  if (overridePath && fs.existsSync(overridePath)) return overridePath;
  const candidates = [
    path.join(__dirname, '..', 'yantra', 'patha', 'corpus', 'jyotirmimamsa', 'eclipses.json'),
    path.join(__dirname, '..', 'corpus', 'jyotirmimamsa', 'eclipses.json'),
    path.join(__dirname, '..', '..', 'surya-siddhanta-purnanka-engine', 'shastra-patha', 'corpus', 'jyotirmimamsa', 'eclipses.json'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function load(opts = {}) {
  const filePath = resolveEclipsesCorpus(opts.corpusPath);
  if (!filePath) return null;
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function tOfAhargana(A, ps = SS) {
  const savDaySpanda = Aryabhatiya.savanaDaySpanda(ps);
  const off = Aryabhatiya.epochOffset(ps) || Q(0n, 1n);
  return off.add(savDaySpanda.mul(BigInt(A)));
}

function signedSpanda(a) {
  return Aryabhatiya.signedHalfTurn(Rational.from(a).mod(N));
}

function sakaYear(t, ps = SS) {
  const off = Aryabhatiya.epochOffset(ps) || Q(0n, 1n);
  const savDaySpanda = Aryabhatiya.savanaDaySpanda(ps);
  return Rational.from(t).sub(off).div(savDaySpanda).mul(ps.years).div(ps.savana).sub(3179n);
}

function sakabdaMinutes(t, ps = SS, opts = {}) {
  const data = opts.data || load(opts);
  const sk = data ? data.sakabda_samskara.moon_apogee_node : { multipliers: [9, 65, 13], divisors: [85, 134, 32] };
  const zeroYear = data ? BigInt(data.sakabda_samskara.zero_year_saka || 444) : 444n;
  const y = sakaYear(t, ps).sub(zeroYear);
  const names = ['moon', 'apogee', 'node'];
  const out = {};
  for (let i = 0; i < 3; i++) {
    out[names[i]] = y.mul(BigInt(sk.multipliers[i])).div(BigInt(sk.divisors[i])).mul(KALA);
  }
  return out;
}

function moonTrue(t, ps = SS, bija = null, opts = {}) {
  if (bija !== 'sakabda') return Aryabhatiya.spashtaCandra(ps, t);
  const c = sakabdaMinutes(t, ps, opts);
  const mean = Aryabhatiya.meanLongitude(ps, 'candra', t).sub(c.moon).mod(N);
  const uc = Aryabhatiya.ucca(ps, 'candra', t).sub(c.apogee).mod(N);
  return mean.add(Aryabhatiya.mandaPhala(mean, uc, ps.paridhiManda.candra)).mod(N);
}

function moonShara(moon, t, ps = SS, bija = null, opts = {}) {
  let node = Aryabhatiya.pata(ps, 'candra', BigInt(t));
  if (bija === 'sakabda') {
    node = node.sub(sakabdaMinutes(t, ps, opts).node).mod(N);
  }
  const diff = Rational.from(moon).sub(node).mod(N);
  return Q(Aryabhatiya.PARAMA_VIKSHEPA.candra, 1n).mul(Aryabhatiya.jya(diff)).div(R);
}

function elongation(t, ps = SS, bija = null, opts = {}) {
  return moonTrue(t, ps, bija, opts).sub(Aryabhatiya.spashtaSurya(ps, t)).mod(N);
}

function nearestParvanta(t, kind, ps = SS, days = 2, bija = null, opts = {}) {
  const target = kind === 'lunar' ? HALF : 0n;
  const dsav = Aryabhatiya.savanaDaySpanda(ps).floor();
  const fn = (u) => signedSpanda(elongation(u, ps, bija, opts).sub(target));
  const tInt = Rational.from(t).floor();
  const lo = tInt - BigInt(days) * dsav;
  const hi = tInt + BigInt(days) * dsav;
  const roots = Aryabhatiya.rootsIn(fn, lo, hi, dsav / 24n);
  if (!roots.length) return null;
  roots.sort((a, b) => {
    const da = a >= tInt ? a - tInt : tInt - a;
    const db = b >= tInt ? b - tInt : tInt - b;
    return da < db ? -1 : da > db ? 1 : 0;
  });
  return roots[0];
}

function classifyGrasa(absBetaSp, dBigSp, dMoonSp, isLunar) {
  const m0 = dBigSp.add(dMoonSp).div(2n);
  const g = m0.sub(absBetaSp);
  if (g.lte(0n)) return 'none';
  if (isLunar) {
    return g.gte(dMoonSp) ? 'total' : 'partial';
  }
  return g.gte(dBigSp) ? 'total_or_annular' : 'partial';
}

function eclipseRecord(rec, ps = SS, bija = null, opts = {}) {
  const A = rec.printed_number;
  const t = tOfAhargana(A, ps);
  const dsav = Aryabhatiya.savanaDaySpanda(ps);
  const tp = nearestParvanta(t, rec.kind, ps, 2, bija, opts);
  const setLabel = ps.key + (bija ? `+${bija}` : '');
  const out = { id: rec.id, kind: rec.kind, ahargana: A, set: setLabel };
  if (tp === null) {
    return { ...out, parvanta: null, hit: false, note: 'no syzygy within 2 days' };
  }
  const offsetDays = Rational.from(tp).sub(t).div(dsav);
  const moon = moonTrue(tp, ps, bija, opts);
  const beta = moonShara(moon, tp, ps, bija, opts);
  const dMoon = Aryabhatiya.bimbaKala(ps, 'candra', tp).mul(KALA);
  const dBig = rec.kind === 'lunar'
    ? Q(1600n, 1n) // placeholder shadow when bhūbhā comes from ssGrahana below
    : Aryabhatiya.bimbaKalaPatha(ps, 'surya', tp).mul(KALA);

  // Use ss-grahana for exact shadow & topocentric SS5 parity when SS is used; AB uses AB discs + ss-grahana days mapping.
  let grasaKala;
  let betaKala = beta.div(KALA);
  let m0Kala;
  let clsGeo;
  const absDays = offsetDays.abs().toNumber();
  if (rec.kind === 'lunar') {
    const E = SSGrahana.lunarEclipse(A, null);
    m0Kala = Rational.from(E.halfSum);
    grasaKala = m0Kala.sub(betaKala.abs());
    clsGeo = grasaKala.lte(0n) ? 'none' : (grasaKala.gte(E.grahyaDisc) ? 'total' : 'partial');
  } else {
    m0Kala = dBig.add(dMoon).div(2n).div(KALA);
    grasaKala = m0Kala.sub(betaKala.abs());
    clsGeo = classifyGrasa(beta.abs(), dBig, dMoon, false);
  }
  Object.assign(out, {
    parvantaSpanda: tp.toString(),
    parvantaOffsetDays: offsetDays.toNumber(),
    sharaKala: betaKala.toNumber(),
    manaikyardhaKala: m0Kala.toNumber(),
    grasaKala: grasaKala.toNumber(),
    classGeocentric: clsGeo,
    hitGeocentric: grasaKala.gt(0n) && absDays <= 1,
  });

  if (rec.kind === 'solar' && RECORD_LOCUS[rec.id]) {
    const place = LOCI[RECORD_LOCUS[rec.id]];
    const daysApprox = Rational.from(tp).div(dsav).toNumber();
    const Es = SSGrahana.solarEclipse(daysApprox, {
      latitude: place.latitude,
      deshantara: place.deshantara,
      palabha: place.palabha,
    });
    const tpl = Rational.from(Es.middle).mul(dsav).floor();
    const natiSp = Rational.from(Es.nati).mul(KALA);
    const betaLocal = moonShara(moonTrue(tpl, ps, bija, opts), tpl, ps, bija, opts).sub(natiSp);
    const grasaLocalKala = m0Kala.sub(betaLocal.abs().div(KALA));
    Object.assign(out, {
      locus: place.name,
      sharaTopocentricKala: betaLocal.div(KALA).toNumber(),
      grasaTopocentricKala: grasaLocalKala.toNumber(),
      classTopocentric: grasaLocalKala.lte(0n) ? 'none' : (grasaLocalKala.gte(Es.grahyaDisc) ? 'total' : 'partial'),
      hitTopocentric: grasaLocalKala.gt(0n),
    });
  }
  return out;
}

function parameshvaraEpoch(ps = SS, opts = {}) {
  const data = opts.data || load(opts);
  if (!data || !data.parameshvara_epoch) return { available: false, reason: 'eclipses.json not found' };
  const d = data.parameshvara_epoch;
  const A = d.ahargana_printed;
  const t = tOfAhargana(A, ps).floor();
  const rec = {};
  for (const [k, v] of Object.entries(d.values)) {
    rec[k] = Q(BigInt(v.rashi_index) * 30n + BigInt(v.degrees), 1n).add(Q(BigInt(v.minutes), 60n)).mul(AMSHA);
  }
  const eng = {
    sun: Aryabhatiya.spashtaSurya(ps, t),
    moon: Aryabhatiya.spashtaCandra(ps, t),
    apogee: Aryabhatiya.ucca(ps, 'candra', t),
    node: Aryabhatiya.pata(ps, 'candra', t),
  };
  let engBija = null;
  if (ps.sphutaMethod === AB.sphutaMethod) {
    // Also expose ParahitaMadhyama Sakabda-samskara with Parameshvara fractions.
    const tPm = ParahitaMadhyama.spandasOfDays(A);
    engBija = {
      sun: eng.sun,
      moon: moonTrue(t, ps, 'sakabda', { data }),
      apogee: eng.apogee.sub(sakabdaMinutes(t, ps, { data }).apogee).mod(N),
      node: eng.node.sub(sakabdaMinutes(t, ps, { data }).node).mod(N),
      parahitaMoonArcsec: ParahitaMadhyama.parahitaArcsec('moon', tPm, { parameshvara: true }),
    };
  }
  const rows = {};
  for (const b of Object.keys(rec)) {
    const raw = signedSpanda(eng[b].sub(rec[b])).div(KALA).toNumber();
    const bija = engBija ? signedSpanda(engBija[b].sub(rec[b])).div(KALA).toNumber() : null;
    rows[b] = {
      recordDeg: rec[b].div(AMSHA).toNumber(),
      engineDeg: eng[b].div(AMSHA).toNumber(),
      errorKalaPatha: raw,
      errorKalaWithSakabdaBija: bija,
    };
  }
  return {
    available: true,
    set: ps.key,
    ahargana: A,
    sakaYear: sakaYear(t, ps).toNumber(),
    rows,
  };
}

function ayanamshaCheck(opts = {}) {
  const data = opts.data || load(opts);
  if (!data || !data.ayanamsha) return { available: false, reason: 'eclipses.json not found' };
  const d = data.ayanamsha;
  const ky = BigInt(d.observed_kali_year);
  const yearSp = Aryabhatiya.savanaDaySpanda(SS).mul(SS.savana).div(SS.years);
  const t = yearSp.mul(ky).floor();
  const ay = Aryabhatiya.ayanamsha(SS, t);
  const obsSp = Q(BigInt(d.observed_value_degrees), 1n).mul(AMSHA);
  return {
    available: true,
    kaliYear: Number(ky),
    observedDeg: d.observed_value_degrees,
    engineSs3912Deg: ay.div(AMSHA).toNumber(),
    errorKala: ay.sub(obsSp).div(KALA).toNumber(),
    note: 'SS 3.9-12 trepidation (patha) against Parameshvara observation (drik); AB set has no trepidation',
  };
}

function scorecard(eclipses) {
  const card = {};
  for (const e of eclipses) {
    if (!(e.id in SEEN_AT_VILLAGE)) continue;
    if (!card[e.set]) card[e.set] = { agree: 0, disagree: 0, disagreeIds: [] };
    const seen = SEEN_AT_VILLAGE[e.id];
    const found = e.kind === 'solar' ? Boolean(e.hitTopocentric) : Boolean(e.hitGeocentric);
    if (found === seen) card[e.set].agree++;
    else {
      card[e.set].disagree++;
      card[e.set].disagreeIds.push(e.id);
    }
  }
  return card;
}

function runAll(opts = {}) {
  const data = load(opts);
  if (!data) {
    return {
      available: false,
      reason: 'eclipses.json not found in local corpus paths',
      pramana: PRAMANA,
    };
  }
  const eclipses = [];
  for (const [ps, bija] of [[SS, null], [AB, null], [AB, 'sakabda']]) {
    for (const rec of data.records) {
      eclipses.push(eclipseRecord(rec, ps, bija, { data }));
    }
  }
  return {
    available: true,
    pramana: PRAMANA,
    eclipses,
    scorecard: scorecard(eclipses),
    epoch: [parameshvaraEpoch(SS, { data }), parameshvaraEpoch(AB, { data })],
    ayanamsha: ayanamshaCheck({ data }),
  };
}

module.exports = Object.freeze({
  PRAMANA,
  VILLAGE,
  RECORD_LOCUS,
  LOCI,
  SEEN_AT_VILLAGE,
  TIMED,
  resolveEclipsesCorpus,
  load,
  tOfAhargana,
  sakaYear,
  sakabdaMinutes,
  moonTrue,
  moonShara,
  elongation,
  nearestParvanta,
  eclipseRecord,
  parameshvaraEpoch,
  ayanamshaCheck,
  scorecard,
  runAll,
});
