'use strict';
/**
 * प्रमाण: स्वामी-परम्परा (the owner's gravity: his force law's series as a sealed table, sarani.json/sarani.bin) · स्वामी-परम्परा (Pardeep Sehrawat): the N-body EIH-1PN relation is the owner's derivation (canon rule 7); the borrowed constants stay named in PROVENANCE.honestEdges
 * gurutva-sarani.js — गुरुत्व-सारणी: the shastra-patha engine's sky by the owner's own gravity.
 * =================================================================================================
 * Technique (one of three; SSP carries the Vedic bīja-saṃskāra, anda the pūrṇāṅka dṛk-śreṇī):
 *   the owner's complete force law (Newton n-body with the EIH first post-Newtonian terms, the Earth's J2 on the Moon, the lunar
 *   figure, the tidal acceleration) integrated by his Gauss–Radau method, every starting state seeded from the Sūrya-Siddhānta
 *   (revolutions, apsides, nodes, epicycles, latitudes of SS 1–2; the Moon as the owner fitted it to the text), and then the bīja
 *   of the starting states — each body's mean longitude, mean distance, apsis-and-eccentricity and node-and-inclination corrected
 *   (asakṛt) until the integrated sky meets the owner's sky — with the frame's slow turn and the Moon's vṛddhi measured beside them.
 *   The integrated sky (light-time, the Sun's bending of light, aberration) is tabulated here as a sāraṇī: per graha, segments of
 *   the polynomials whose value at cos θ is cos nθ. Rāhu: the mean of the integrated Moon's own node.
 * Window: the integrated span only (1850–2150); outside it every entry returns null — use the bīja tier or the text there.
 */
// the sealed table: sarani.json (its header) and sarani.bin (the coefficients). A bundler inlines both (esbuild: --loader:.bin=binary gives
// the bytes); in Node the binary cannot be required, so the file is read — from GURUTVA_SARANI_DIR when that is set (the tantra's rebuilds).
const DIR_ENV = typeof process !== 'undefined' && process.env ? process.env.GURUTVA_SARANI_DIR : undefined;
let H = null, DV = null;
function load() {
  if (H) return;
  let json, bytes;
  try { if (DIR_ENV) throw new Error('GURUTVA_SARANI_DIR'); json = require('./corpus/gurutva/sarani.json'); bytes = require('./corpus/gurutva/sarani.bin'); }
  catch (e) { const fs = require('node:fs'), path = require('node:path'), dir = DIR_ENV || path.join(__dirname, 'corpus', 'gurutva'); json = JSON.parse(fs.readFileSync(path.join(dir, 'sarani.json'), 'utf8')); bytes = fs.readFileSync(path.join(dir, 'sarani.bin')); }
  H = json; DV = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}
const LANKA = require('../meridian.js').RECORD_MERIDIAN_DEG / 360;   // the table's own day: Laṅkā midnight on the meridian it was sealed on (D13 rule A)
const KEYS = Object.freeze(['surya', 'candra', 'mangala', 'budha', 'guru', 'shukra', 'shani']);
/** Σ c_n·T_n(x) by the recurrence T_{n+1} = 2x·T_n − T_{n−1} (Clenshaw's backward form). */
function series(off, m, x) {
  let b1 = 0, b2 = 0;
  for (let k = m - 1; k >= 1; k--) { const c = k >= 2 ? DV.getFloat32(off + 16 + 4 * (k - 2), true) : DV.getFloat64(off + 8, true); const b0 = 2 * x * b1 - b2 + c; b2 = b1; b1 = b0; }
  return x * b1 - b2 + DV.getFloat64(off, true);
}
function bodyAt(key, jdTT) {
  const b = H.bodies[key], { JD0, DT, N } = H.grid, per = Math.round(b.segmentDays / DT), rec = 16 + 4 * (b.coefficients - 2);
  let sg = Math.floor((jdTT - JD0) / b.segmentDays); if (sg < 0) sg = 0; if (sg > b.segments - 1) sg = b.segments - 1;
  const a = Math.min(sg * per, N - 1 - per), ta = JD0 + a * DT, x = 2 * (jdTT - ta) / b.segmentDays - 1;
  const lam = series(b.offset + sg * rec, b.coefficients, x), beta = series(b.offset + (b.segments + sg) * rec, b.coefficients, x);
  return { lam: ((lam % 360) + 360) % 360, beta };
}
/** The grahas at a uniform-time Julian day; null outside the integrated window. */
function atJDTT(jdTT) {
  load();
  if (!(jdTT >= H.window.fromJDTT && jdTT <= H.window.toJDTT)) return null;
  const out = {}; for (const k of KEYS) out[k] = bodyAt(k, jdTT);
  const T = (jdTT - H.epochJDTT) / 36525, c = H.rahu.meanNodeDeg, r = (((c[0] + T * (c[1] + T * (c[2] + T * c[3]))) % 360) + 360) % 360;
  out.rahu = { lam: r, beta: 0 }; out.ketu = { lam: (r + 180) % 360, beta: 0 };
  return out;
}
/** काल-बीज: seconds by which the civil instant lags uniform time (half-year knots, edge values held). */
function kala(t) {
  load(); const K = H.kala, x = (t - K.t0) / K.step, last = K.sec.length - 1;
  if (!(x > 0)) return K.sec[0]; if (x >= last) return K.sec[last];
  const i = Math.floor(x); return K.sec[i] + (x - i) * (K.sec[i + 1] - K.sec[i]);
}
/** The grahas at a civil ahargaṇa (days since Laṅkā midnight at the Kali start; number, BigInt or rational with toNumber). */
function grahasAt(ahargana) {
  const t = typeof ahargana === 'bigint' ? Number(ahargana) : (ahargana && ahargana.toNumber ? ahargana.toNumber() : Number(ahargana));
  const M = require('../meridian.js'), tr = M.recordDays(t), tu = tr + kala(tr) / 86400;   // the engine's day → this table's own (its LANKA)
  return atJDTT(M.jdOfRecordDays(tu, LANKA * 360));                                    // the JD ↔ day relation lives in meridian.js (the aside boundary)
}
function header() { load(); return H; }
module.exports = Object.freeze({ atJDTT, grahasAt, kala, header, KEYS,
  PROVENANCE: Object.freeze({ technique: "the owner's gravity integrated from the text's seeds, corrected by the bīja of the starting states", window: '1850–2150 (integrated span; null outside)',
    honestEdges: "the owner's force law reads borrowed constants (GMs, J2, the lunar figure, c, the AU) from his force file; his own sky, against which the bīja was measured, was itself started from external anchor states; aruṇa and varuṇa, which no text names, are seeded as circles on the owner's measured means and their remaining pull on Śani is measured as phala" }) });
