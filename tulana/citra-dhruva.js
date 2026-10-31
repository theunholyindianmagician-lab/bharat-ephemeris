'use strict';
/**
 * tulana/citra-dhruva.js — measures the served zero (yantra/ss8-dhruva.json): where Citrā's star (α Virginis) sits in the udaya-bīja
 * frame as the IAE 1956 + measured-precession zero realises it, so that the served frame can put it at 180°00′00″ (SS 8).
 *
 *   place    the star's MEAN place of date — Hipparcos 2007 position + proper motion, precessed (the owner's EO matrix), referred to the
 *            mean equinox and ecliptic of date; NO annual aberration, NO nutation. D21a (owner, 2026-10-31, "haan, madhyam sthan"):
 *            the apparent place swings ±20″ with the season (aberration), so the anchor is the mean place, steady but for the star's
 *            own proper motion.
 *   fit      yearly samples over the bīja window 1950–2049 (TT), straight line in T (Julian centuries from BIJA_MADHYA = J2000.0):
 *            offset″ + drift″/century; the rms of the line is printed (the residual is the star's non-linear motion, ≪ 1″).
 *   write    node tulana/citra-dhruva.js --write   → yantra/ss8-dhruva.json (numbers + provenance; the rule and the epoch unchanged)
 * pramāṇa: पाठ SS 8 (Citrā 180°) · दृक् (Hipparcos) · भारतीय-रूप·पुनर्मापित (one offset, one drift).
 */
const fs = require('fs'), path = require('path');
const F = require('./nasa-frame.js');
const { ST, EO } = F, D = 180 / Math.PI, J2000 = 2451545;
const SPICA = { ra: (13 + 25 / 60 + 11.57937 / 3600) * 15, dec: -(11 + 9 / 60 + 40.7501 / 3600), pmra: -42.35, pmdec: -30.67 };
/** Citrā's mean place of date (no aberration, no nutation) in the IAE/udaya-bīja frame, as an offset from 180° in arcseconds. */
function citraMeanOffsetArcsec(jdTT) {
  const y = (jdTT - J2000) / 365.25, dec = SPICA.dec + SPICA.pmdec * y / 3.6e6, ra = SPICA.ra + SPICA.pmra * y / 3.6e6 / Math.cos(SPICA.dec / D);
  const u = [Math.cos(dec / D) * Math.cos(ra / D), Math.cos(dec / D) * Math.sin(ra / D), Math.sin(dec / D)];
  const e = EO.apparentEclipticOfDate(u, (jdTT - J2000) / 36525), a = ST.ayanamsha(jdTT, { timeScale: 'TT' }).meanDeg;
  return F.wrap(e.lonMeanDeg - a - 180) * 3600;
}
function measure() {
  const rows = []; for (let yr = 1950; yr <= 2049; yr++) { const jd = J2000 + (yr - 2000) * 365.25; rows.push({ T: (jd - J2000) / 36525, off: citraMeanOffsetArcsec(jd) }); }
  const n = rows.length, sT = rows.reduce((s, r) => s + r.T, 0), sO = rows.reduce((s, r) => s + r.off, 0), sTT = rows.reduce((s, r) => s + r.T * r.T, 0), sTO = rows.reduce((s, r) => s + r.T * r.off, 0);
  const drift = (n * sTO - sT * sO) / (n * sTT - sT * sT), offset = (sO - drift * sT) / n;
  const rms = Math.sqrt(rows.reduce((s, r) => s + (r.off - offset - drift * r.T) ** 2, 0) / n);
  return { offset, drift, rms, at1950: rows[0].off, at2000: rows[50].off, at2049: rows[99].off };
}
if (require.main === module) {
  const m = measure(), f = (x) => x.toFixed(2);
  console.log(`Citrā MEAN place in the IAE frame: ${f(m.at1950)}″ (1950) ${f(m.at2000)}″ (2000) ${f(m.at2049)}″ (2049); line: ${f(m.offset)}″ + ${f(m.drift)}″/century, rms ${m.rms.toFixed(3)}″`);
  if (process.argv.includes('--write')) {
    const file = path.join(__dirname, '..', 'yantra', 'ss8-dhruva.json'), rec = JSON.parse(fs.readFileSync(file, 'utf8'));
    rec.pramana = "पाठ SS 8 (Citra 180°) · दृक् (Citra's star: Hipparcos 2007 place and proper motion, MEAN place of date — no aberration, no nutation; tulana/citra-dhruva.js) · भारतीय-रूप·पुनर्मापित (one measured number and its drift)";
    rec.measuredAgainst = `Citra (alpha Virginis), mean place of date, in the udaya-bija frame as served until 2026-10-31 (its zero: IAE 1956 + measured precession): ${(180 + m.at2000 / 3600).toFixed(5)}° at J2000, ${(180 + m.at1950 / 3600).toFixed(5)}° (1950), ${(180 + m.at2049 / 3600).toFixed(5)}° (2049); line rms ${m.rms.toFixed(3)}″`;
    rec.citraOffsetArcsecAtEpoch = Number(m.offset.toFixed(2)); rec.citraDriftArcsecPerCentury = Number(m.drift.toFixed(2));
    rec.sealedOn = '2026-10-31'; rec.decision = "D21 (owner, 2026-10-31): 'hatao IAE' — the zero is SS 8's Citra, not a committee's constant. D21a (owner, 2026-10-31, 'haan, madhyam sthan'): the anchor is the star's MEAN place — the apparent place swings ±20″ with the season (annual aberration) and is not a zero.";
    fs.writeFileSync(file, JSON.stringify(rec, null, 1) + '\n'); console.log('written', file);
  }
}
module.exports = { citraMeanOffsetArcsec, measure };
