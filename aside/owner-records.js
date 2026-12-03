'use strict';
/**
 * aside/owner-records.js — Historical eclipse records (Delhi 1732 lunar, Srinagar/Jaipur 1715 solar)
 * and Moon-latitude (shara) referee checks against DE432s rows.
 *
 * Pramana: आधुनिक / ऐतिहासिक (AS-03 — aside comparison only; never alters core patha).
 * Note on 1715 solar syzygy (Sangraha MC:494-498 sec. 19): RETRACTED "86 min off Horizons" verdict
 * (16:25 IST was topocentric at Jaipur; geocentric conjunction is 09:29 UT = 14:59 IST).
 */

const Lattice = require('../yantra/spanda-lattice.js');
const Aryabhatiya = require('../yantra/patha/aryabhatiya.js');
const SSGrahana = require('../yantra/patha/ss-grahana.js');
const DrikHorizon = require('./drik-horizon.js');

const { Q, Rational } = Lattice;
const SS = Aryabhatiya.PARAM_SETS.SS;
const N = Aryabhatiya.N;
const KALA = Aryabhatiya.KALA;
const AMSHA = Aryabhatiya.AMSHA;

const LABEL_RECORDS = 'aside comparison; records svami-parampara (Pardeep Sehrawat) as carried; referee drik (MC)';
const LABEL_SHARA = 'drik (comparison only; referee = DE432s rows in MC; engine = SS text frame)';
const PRAMANA = 'आधुनिक / ऐतिहासिक (AS-03: comparison harness, never served)';

const SITES = Object.freeze({
  delhi: Object.freeze({ name: 'Delhi (record R1)', lat: '28.63', lon: '77.22' }),
  srinagar: Object.freeze({ name: 'Srinagar (record R2)', lat: '34.08', lon: '74.80' }),
  jaipur: Object.freeze({ name: 'Jaipur (record R2: no contact)', lat: '26.92', lon: '75.82' }),
});

const REFEREE_1732 = Object.freeze({
  fullMoonIst: '1732-12-02 03:05',
  maxIst: '03:10 (MC:282); mid 03:09 (MC:380)',
  U1Ist: '01:22',
  U2Ist: '02:20',
  class: 'total',
  moonAltitudeDeg: 50,
});

const REFEREE_1715 = Object.freeze({
  geocentricConjunction: '1715-05-03 09:29 UT = 14:59 IST (MC:496-498, 543)',
  srinagar: 'partial 15:55-17:05 IST, minimum separation 0.46 deg (MC:185)',
  jaipur: 'minimum separation 0.58 deg = miss (MC:185)',
  document: 'none (MC:291)',
  retractedVerdictNote: 'MC:494-498 retracts the earlier 86 min verdict (16:25 IST was Jaipur topocentric, not geocentric)',
});

const SHARA_REFEREE = Object.freeze({
  pyCrossing: Object.freeze({ ist: [2026, 10, 21, 11, 28, 50], lonDeg: 302.32, de432sBetaArcsec: -483, src: 'MC:86-87' }),
  de432sCrossing: Object.freeze({ ist: [2026, 10, 21, 14, 22, 16], lonDeg: 303.825, src: 'MC:87' }),
  de432sNext: Object.freeze({ ist: [2026, 11, 17, 17, 18, 10], lonDeg: 300.909, src: 'MC:96-97' }),
  nodeInstant: Object.freeze({ ist: [2026, 10, 30, 23, 21, 37], osculatingDeg: 302.738, meanDeg: 301.908, src: 'MC:89-90' }),
});

function daysFromSpanda(t, ps = SS) {
  const savDaySpanda = Aryabhatiya.savanaDaySpanda(ps);
  return Rational.from(t).div(savDaySpanda).toNumber();
}

function spandaFromDays(days, ps = SS) {
  const savDaySpanda = Aryabhatiya.savanaDaySpanda(ps);
  return Rational.from(days).mul(savDaySpanda).round();
}

function delhi1732(ps = SS) {
  const t0 = DrikHorizon.istToSpanda(1732, 12, 1, 12, 0, 0, ps);
  const E = SSGrahana.lunarEclipse(daysFromSpanda(t0, ps));
  const out = {
    record: 'R1 Delhi 1732 total lunar',
    label: LABEL_RECORDS,
    pramana: PRAMANA,
    engineParvanta: DrikHorizon.spandaToIst(spandaFromDays(E.parva.days, ps), ps),
    engineClass: E.total ? 'total' : (E.possible ? 'partial' : 'no eclipse'),
    engineSharaKala: E.latitude,
    engineBhubhaKala: E.discs.shadow,
    engineCandraBimbaKala: E.discs.moon,
    engineGrasaKala: E.channa,
    referee: REFEREE_1732,
  };
  if (E.contacts) {
    for (const k of ['sparsha', 'nimilana', 'unmilana', 'moksha']) {
      if (E.contacts[k] !== null && E.contacts[k] !== undefined) {
        out[`engine_${k}`] = DrikHorizon.spandaToIst(spandaFromDays(E.contacts[k], ps), ps);
      }
    }
  }
  return out;
}

function solar1715(siteKey, ps = SS) {
  const info = SITES[siteKey];
  if (!info) throw new RangeError(`owner-records: unknown site "${siteKey}"`);
  const place = DrikHorizon.siteOf(info.name, info.lat, info.lon);
  const t0 = DrikHorizon.istToSpanda(1715, 5, 2, 12, 0, 0, ps);
  const E = SSGrahana.solarEclipse(daysFromSpanda(t0, ps), {
    latitude: place.latitude,
    deshantara: place.deshantara,
    palabha: place.palabha,
  });
  const classStr = E.possible ? (E.total ? 'total' : 'partial') : 'no eclipse (miss)';
  const out = {
    record: `R2 1715 partial solar at ${info.name}`,
    label: LABEL_RECORDS,
    pramana: PRAMANA,
    palabhaAngula: place.palabhaAngula,
    deshantaraYojana: place.deshantaraYojana,
    engineParvantaGeocentric: DrikHorizon.spandaToIst(spandaFromDays(E.parva.days, ps), ps),
    engineApparentMiddle: DrikHorizon.spandaToIst(spandaFromDays(E.middle, ps), ps),
    engineLambanaNadi: E.lambana ? E.lambana.middle : null,
    engineNatiKala: E.nati,
    engineSharaGeocentricKala: E.trueLatitude,
    engineSharaTopocentricKala: E.latitude,
    engineManaikyardhaKala: E.halfSum,
    engineGrasaKala: E.channa,
    engineClass: classStr,
    referee: REFEREE_1715,
  };
  if (E.contacts) {
    for (const k of ['sparsha', 'moksha']) {
      if (E.contacts[k] !== null && E.contacts[k] !== undefined) {
        out[`engine_${k}`] = DrikHorizon.spandaToIst(spandaFromDays(E.contacts[k], ps), ps);
      }
    }
  }
  return out;
}

function moonShara(t, ps = SS) {
  return Aryabhatiya.shara(ps, 'candra', Aryabhatiya.spashtaCandra(ps, t), t);
}

function sharaRootsNear(t, halfDays = 3, ps = SS) {
  const dsav = Aryabhatiya.savanaDaySpanda(ps).floor();
  const fn = (u) => moonShara(u, ps);
  const roots = Aryabhatiya.rootsIn(fn, BigInt(t) - BigInt(halfDays) * dsav, BigInt(t) + BigInt(halfDays) * dsav, dsav / 24n);
  return roots.map((r) => {
    const step = dsav / 1440n;
    const ascend = fn(r + step).gt(fn(r - step));
    return {
      t: r,
      ist: DrikHorizon.spandaToIst(r, ps),
      moonDeg: Aryabhatiya.spashtaCandra(ps, r).div(AMSHA).toNumber(),
      rahuMeanDeg: Aryabhatiya.pata(ps, 'candra', r).div(AMSHA).toNumber(),
      direction: ascend ? 'ascending' : 'descending',
    };
  });
}

function refereeRows(ps = SS) {
  const out = { label: LABEL_SHARA, pramana: PRAMANA, rows: [] };
  for (const key of ['de432sCrossing', 'de432sNext']) {
    const ref = SHARA_REFEREE[key];
    const t = DrikHorizon.istToSpanda(...ref.ist, ps);
    const roots = sharaRootsNear(t, 3, ps).filter((r) => r.direction === 'ascending');
    if (roots.length === 0) continue;
    roots.sort((a, b) => {
      const da = a.t >= t ? a.t - t : t - a.t;
      const db = b.t >= t ? b.t - t : t - b.t;
      return da < db ? -1 : da > db ? 1 : 0;
    });
    const r = roots[0];
    const dtMin = DrikHorizon.spandaToJd(r.t, ps).sub(DrikHorizon.spandaToJd(t, ps)).mul(1440n).toNumber();
    out.rows.push({
      row: key,
      src: ref.src,
      refereeIst: DrikHorizon.spandaToIst(t, ps),
      refereeLonDeg: ref.lonDeg,
      engineIst: r.ist,
      engineMoonDeg: r.moonDeg,
      engineRahuMeanDeg: r.rahuMeanDeg,
      engineMinusRefereeMinutes: dtMin,
      engineMinusRefereeLonDeg: r.moonDeg - ref.lonDeg,
      engineSharaAtRefereeInstantArcmin: moonShara(t, ps).div(KALA).toNumber(),
    });
  }
  const py = SHARA_REFEREE.pyCrossing;
  const tPy = DrikHorizon.istToSpanda(...py.ist, ps);
  out.pyInstant = {
    ist: DrikHorizon.spandaToIst(tPy, ps),
    de432sBetaArcsec: py.de432sBetaArcsec,
    engineSharaArcmin: moonShara(tPy, ps).div(KALA).toNumber(),
    src: py.src,
  };
  const nd = SHARA_REFEREE.nodeInstant;
  const tNd = DrikHorizon.istToSpanda(...nd.ist, ps);
  out.nodeInstant = {
    ist: DrikHorizon.spandaToIst(tNd, ps),
    refereeOsculatingDeg: nd.osculatingDeg,
    refereeMeanDeg: nd.meanDeg,
    engineRahuMeanDeg: Aryabhatiya.pata(ps, 'candra', tNd).div(AMSHA).toNumber(),
    engineAyanamshaSsDeg: Aryabhatiya.ayanamsha(ps, tNd).div(AMSHA).toNumber(),
    src: nd.src,
  };
  return out;
}

function runAll(ps = SS) {
  return {
    delhi_1732: delhi1732(ps),
    srinagar_1715: solar1715('srinagar', ps),
    jaipur_1715: solar1715('jaipur', ps),
    sharaReferee: refereeRows(ps),
  };
}

module.exports = Object.freeze({
  PRAMANA,
  LABEL_RECORDS,
  LABEL_SHARA,
  SITES,
  REFEREE_1732,
  REFEREE_1715,
  SHARA_REFEREE,
  delhi1732,
  solar1715,
  moonShara,
  sharaRootsNear,
  refereeRows,
  runAll,
});
