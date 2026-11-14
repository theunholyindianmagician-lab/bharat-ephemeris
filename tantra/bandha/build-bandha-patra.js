'use strict';
/**
 * build-bandha-patra.js — the bandha tier's record (bandha-patra.json) from the owner's series
 * (BHARAT-SOVEREIGN-ENGINE data/drik-siddhanta-series.json, fitted to his EIH-1PN N-body).
 *   • every fundamental angle's rate → a whole number of revolutions per kalpa (1,577,917,828,000 days): R = round(n·KD/360)
 *   • its epoch → a whole number of spandas at the Kali start (Laṅkā midnight, τ = 0), chosen so that at J2000 the
 *     lattice angle is the series' a0 (to the spanda): E = round(a0·N/360 − R·τ₀·N/KD) mod N (R·τ·N/KD = R·τₛ/(K·R⊕) with τₛ the
 *     spandas of the turn, D1c: the same exact rational the engine's anglesAt uses)
 *   • the slow parts of the angles (secular, corr) and every lock-pulse term of the bodies, as the series has them
 *   • the frame: Citrā-pakṣa = series − 23.857092287629797° (the IAE realisation moved by the owner's p_A, which cancels:
 *     the series is sidereal of date, so the offset is one constant), on the lattice
 * Usage: node scripts/bandha/build-bandha-patra.js  (writes bandha-patra.json at the repository root)
 */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const SRC = require('../_roots.js').BSE + 'data/drik-siddhanta-series.json';
const raw = fs.readFileSync(SRC), S = JSON.parse(raw);
const N = require(path.join(__dirname, '..', '..', 'spanda-lattice.js')).N_SPANDAS, KD = 1577917828000n;   // spandas per turn (the engine's N); civil days per kalpa
// τ₀ = J2000 TT in τ (days from Laṅkā midnight at the Kali start, on the record's own meridian): 2451545 − 588465.5 + RECORD_MERIDIAN_DEG/360
// (meridian.js, D13 rule A), exact: the meridian in ten-thousandths of a degree over 360·10⁴
const TAU0 = { n: 2451545n * 3600000n - 588465n * 3600000n - 1800000n + BigInt(Math.round(require(require('../_roots.js').YANTRA + 'meridian.js').RECORD_MERIDIAN_DEG * 1e4)), d: 3600000n };
const toRat = (x, scale = 10n ** 18n) => { const s = x.toFixed(18); const neg = s.startsWith('-'); const [i, f] = s.replace('-', '').split('.'); let v = BigInt(i) * scale + BigInt((f + '0'.repeat(18)).slice(0, 18)); return neg ? -v : v; }; // x·10¹⁸ as BigInt
const roundDiv = (a, b) => { const q = a / b, r = a % b; return 2n * (r < 0n ? -r : r) >= b ? q + (a < 0n ? -1n : 1n) : q; };
const mod = (a, m) => ((a % m) + m) % m;
const SC = 10n ** 18n;
const angles = {};
for (const [k, v] of Object.entries(S.angles)) {
  const nQ = toRat(v.n);                                         // deg/day ·10¹⁸
  const R = roundDiv(nQ * KD, 360n * SC);                        // revolutions per kalpa
  const a0 = toRat(v.a0);                                        // deg ·10¹⁸
  // E·(360·SC·KD·d) = a0·N·KD·d − R·τ₀n·N·360·SC
  const den = 360n * SC * KD * TAU0.d;
  const E = mod(roundDiv(a0 * N * KD * TAU0.d - R * TAU0.n * N * 360n * SC, den), N);
  const driftArcsecPerCentury = Number((nQ * KD - R * 360n * SC)) / Number(KD) / 1e18 * 36525 * 3600; // (n − 360R/KD)·36525·3600
  angles[k] = { R: R.toString(), E: E.toString(), n: v.n, a0: v.a0, roundingArcsecPerCentury: driftArcsecPerCentury };
  if (v.secular) angles[k].secular = v.secular;
  if (v.corr) angles[k].corr = v.corr;
}
const FRAME_DEG = 23.857092287629797;
const out = {
  name: 'bandha-patra', technique: 'the closed system (purnanka-bandha-tantra.js): integer kalpa bhagaṇas, lattice epochs, lock-pulse terms, vector composition',
  // the record names its source by the folder's own name, not by where that folder sat on one machine
  source: { file: 'BHARAT-SOVEREIGN-ENGINE/' + path.relative(require('../_roots.js').BSE, SRC), built: S.built, sha256: crypto.createHash('sha256').update(raw).digest('hex'), certification: S.certification && S.certification.inSpan },
  lattice: { spandasPerTurn: N.toString(), kalpaCivilDays: KD.toString(), tauJ2000: { n: TAU0.n.toString(), d: TAU0.d.toString() } },
  frame: { name: 'citra-paksha', seriesFrame: S.frame, offsetDeg: FRAME_DEG, offsetSpandas: roundDiv(toRat(FRAME_DEG) * N, 360n * SC).toString() },
  time: 'τ = uniform (TT) days from Laṅkā midnight at the Kali start; civil ahargaṇa + the kāla-bīja (bija-patra.json params.kala)',
  angles, bodies: S.bodies,
};
fs.writeFileSync(path.join(__dirname, '..', '..', 'bandha-patra.json'), JSON.stringify(out));
for (const [k, v] of Object.entries(angles)) console.log(k.padEnd(5), 'R/kalpa', v.R.padStart(12), ' E', v.E.padStart(13), ' rounding', v.roundingArcsecPerCentury.toExponential(2), '″/cy');
console.log('frame', out.frame.offsetSpandas, 'spandas');
