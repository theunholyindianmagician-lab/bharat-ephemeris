'use strict';
/**
 * yantra/bhugola-aside.js — the aside door for places (Phase B, STEP 2b).
 * प्रमाण: पाठ (SS 1.59-62, 3.12-17) · गणित · स्वामी-परम्परा (Pardeep Sehrawat): D13 (meridian.js), D-TIER palabha (the 24 jyas,
 * never 12 tan) · दृक् (cited coordinates) · D11: every served object carries the disclaimer.
 *
 * Degrees live only here and in meridian.js; patha/bhugola.js never sees a degree.
 *   B11  palabha of a coordinate = ss-udaya.palabhaOf(|lat|) on the 24 jyas (SS 2.17-22, 3.16b-17a)
 *   B12  deshantara yojana = meridian.deshantaraDays(lonEast) x localCircumference (SS 1.60-62; D13)
 */
const M = require('./meridian.js');
const B = require('./patha/bhugola.js');
const U = require('./patha/ss-udaya.js');
const TIRTHA_ROWS = require('./bhugola-tirtha.json');
const { DISCLAIMER } = require('./omni-cosmic-orchestrator');

const V = (value, sutra, pramana, source, extra) => Object.freeze({ value, sutra, pramana, source, ...(extra || {}) });
const SVAMI = 'स्वामी-परम्परा (Pardeep Sehrawat)';

const fin = (x, what) => {
  if (typeof x !== 'number' || !Number.isFinite(x)) throw new TypeError(`bhugola-aside: ${what} must be a finite number`);
  return x;
};

/** Ujjayini's own palabha on the 24 jyas, read from meridian.js UJJAYINI_LAT_DEG (never typed). */
const UJJAYINI_PALABHA = U.palabhaOf(M.UJJAYINI_LAT_DEG);

/** B11 + B12: Turn a cited coordinate (lat, lonEast in degrees) into a full Vedic place via patha/bhugola.js. */
function sthana(lat = M.UJJAYINI_LAT_DEG, lonEast = M.MERIDIAN_DEG, opts) {
  const phi = fin(lat, 'latitude (deg)'), lam = fin(lonEast, 'lonEast (deg)');
  if (phi <= -90 || phi >= 90) throw new RangeError('bhugola-aside: latitude must satisfy -90 < lat < 90');
  if (lam < -360 || lam > 360) throw new RangeError('bhugola-aside: lonEast must lie in [-360, 360]');
  const o = opts || {};
  const absPhi = Math.abs(phi);
  const hemisphere = phi < 0 ? 'south' : 'north';
  const p = U.palabhaOf(absPhi);
  const par = B.parallelOfPalabha(p);
  const deshDays = M.deshantaraDays(lam);
  const dYojana = deshDays * par.localCircumference;
  const vedic = B.sthanaFromVedic(p, dYojana, { ujjayiniPalabha: UJJAYINI_PALABHA, krantijya: o.krantijya });
  return Object.freeze({
    latitude: phi,
    lonEast: lam,
    hemisphere,
    meridianDeg: M.MERIDIAN_DEG,
    ujjayiniLatDeg: M.UJJAYINI_LAT_DEG,
    coordinateBridge: Object.freeze({
      palabhaFromCoord: V(p, 'palabha = 12 jya(|phi|) / jya(90 - |phi|) on the 24 jyas (never 12 tan)',
        `पाठ (SS 2.17-22, 3.16b-17a) + ${SVAMI} (D-TIER)`, 'B11: ss-udaya.js palabhaOf; 2-rajata-decisions.md:179'),
      deshantaraFromCoord: V(Object.freeze({ days: deshDays, nadi: deshDays * 60, yojana: dYojana }),
        'd_yojana = ((lonEast - MERIDIAN_DEG) / 360) x localCircumference; d_nadi = (lonEast - MERIDIAN_DEG) / 6',
        `पाठ (SS 1.60-62) + ${SVAMI} (D13) + दृक् (coordinate)`, 'B12: yantra/meridian.js deshantaraDays'),
    }),
    ...vedic,
    ...(o.source ? { coordinateSource: o.source } : {}),
    disclaimer: DISCLAIMER,
  });
}

// Attach pure Vedic measurement doors so surfaces can invoke B5, B6, B7 and pure (p, d) without degrees
Object.defineProperties(sthana, {
  core: { value: B },
  ujjayiniPalabha: { value: UJJAYINI_PALABHA },
  fromVedic: {
    value: (palabha, deshantaraYojana = 0, opts) => Object.freeze({
      ...B.sthanaFromVedic(palabha, deshantaraYojana, { ujjayiniPalabha: UJJAYINI_PALABHA, ...(opts || {}) }),
      disclaimer: DISCLAIMER,
    }),
  },
  fromShadow: {
    value: (input, opts) => {
      const m = B.palabhaFromShadow(input, opts);
      return Object.freeze({ ...m, sthana: B.sthanaFromVedic(m.palabha.value, 0, { ujjayiniPalabha: UJJAYINI_PALABHA }), disclaimer: DISCLAIMER });
    },
  },
  fromGrahana: {
    value: (seen, ujj, palabha) => {
      const m = B.deshantaraFromGrahana(seen, ujj, palabha);
      const p = m.palabha !== null ? m.palabha : UJJAYINI_PALABHA;
      return Object.freeze({ ...m, sthana: B.sthanaFromVedic(p, m.yojana.value, { ujjayiniPalabha: UJJAYINI_PALABHA }), disclaimer: DISCLAIMER });
    },
  },
  fromMadhyahna: {
    value: (opts) => {
      const m = B.deshantaraFromMadhyahna(opts);
      return Object.freeze({ ...m, sthana: B.sthanaFromVedic(opts.palabha, m.yojana.value, { ujjayiniPalabha: UJJAYINI_PALABHA }), disclaimer: DISCLAIMER });
    },
  },
});

let _tirthaCache = null;
/** All 67 tirthas (12 jyotirlinga + 4 dham + 51 shaktipitha) computed live from bhugola-tirtha.json (zero derived values stored). */
function tirthas(opts) {
  const customKj = opts && opts.krantijya !== undefined;
  if (!customKj && _tirthaCache) return _tirthaCache;
  const rows = TIRTHA_ROWS.map((r, index) => {
    const isNull = r.lat === null || r.lon === null;
    if (isNull) {
      return Object.freeze({
        index: index + 1,
        varga: r.varga,
        nama: r.nama,
        anga: r.anga,
        lat: null,
        lon: null,
        source: r.source,
        reason: r.reason,
        sthana: null,
      });
    }
    const isMahakala = r.varga === 'ज्योतिर्लिङ्ग' && Math.abs(r.lon - M.MERIDIAN_DEG) < 1e-6;
    const lat = isMahakala ? M.UJJAYINI_LAT_DEG : r.lat;
    const lon = isMahakala ? M.MERIDIAN_DEG : r.lon;
    return Object.freeze({
      index: index + 1,
      varga: r.varga,
      nama: r.nama,
      anga: r.anga,
      lat,
      lon,
      source: r.source,
      sthana: sthana(lat, lon, { krantijya: opts && opts.krantijya, source: r.source }),
    });
  });
  const counts = Object.freeze({
    total: rows.length,
    jyotirlinga: rows.filter((x) => x.varga === 'ज्योतिर्लिङ्ग').length,
    dham: rows.filter((x) => x.varga === 'धाम').length,
    shaktipitha: rows.filter((x) => x.varga === 'शक्तिपीठ').length,
    withCoords: rows.filter((x) => x.sthana !== null).length,
    nullRows: rows.filter((x) => x.sthana === null).length,
  });
  const res = Object.freeze({
    meridianDeg: M.MERIDIAN_DEG,
    ujjayiniLatDeg: M.UJJAYINI_LAT_DEG,
    counts,
    rows: Object.freeze(rows),
    sutra: 'every row stores only (varga, nama, anga, lat, lon, source); palabha, akshakarna, localCircumference, deshantara, sunriseDifference and shesha are computed live on the 24 jyas and meridian.js',
    pramana: `पाठ (SS 1.59-62, 3.12-17) + गणित + ${SVAMI} (D13, D-TIER, K9) + दृक् (coordinates)`,
    source: 'yantra/bhugola-tirtha.json (gen-tirtha.js:17-83; Mahakalesvara = yantra/meridian.js)',
    disclaimer: DISCLAIMER,
  });
  if (!customKj) _tirthaCache = res;
  return res;
}

module.exports = Object.freeze({ sthana, tirthas, UJJAYINI_PALABHA });
