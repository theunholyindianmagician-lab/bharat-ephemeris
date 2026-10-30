'use strict';
/**
 * build-candra-bandha.js — write candra-bandha.json, the witness of the बन्ध for the sealed bīja record.
 *
 * The engine derives the bandha itself from whatever record it loads (bija-samskara.js deriveBandha, exact); this file writes the
 * same integers out, with the record's sha256, the identities and the month, so they can be read and checked (test-bija.js
 * gate 13: when the sha256 is the record's the two must agree to the last digit). Every seal script calls build() right after
 * it writes bija-patra.json; build() then rebuilds rahu-ketu-sandhi.json (the Rāhu–Ketu laws, measured on the engine's crossings). Run by hand: node scripts/bandha/build-candra-bandha.js
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..');

const decimal = (q, digits) => {                       // an exact ratio [n, d] (n ≥ 0) to `digits` decimals, cut, not rounded
  let [n, d] = q, s = String(n / d) + '.'; n %= d;
  for (let i = 0; i < digits; i++) { n *= 10n; s += String(n / d); n %= d; }
  return s;
};
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };

function build({ quiet = false } = {}) {
  const BM = require(path.join(ROOT, 'bija-samskara.js')), SL = require(path.join(ROOT, 'spanda-lattice.js'));
  const rec = JSON.parse(fs.readFileSync(path.join(ROOT, 'bija-patra.json'), 'utf8'));          // fresh from disk, not the cache
  const sha = crypto.createHash('sha256').update(JSON.stringify(rec.params)).digest('hex');
  if (sha !== rec.sha256) throw new Error('bija-patra.json: its params do not match its own sha256');
  const z = BM.deriveBandha(rec.params), c = z.counts, S = (x) => String(x);
  const L = c.moon - c.sun, g = gcd(z.days, L);
  const sky = [z.rates.moon[1] * z.rates.sun[1], z.rates.moon[0] * z.rates.sun[1] - z.rates.sun[0] * z.rates.moon[1]];   // 1/(n☾ − n☉)
  const bound = decimal([z.days, L], 40), seen = decimal(sky, 40);
  let agree = 0; while (agree < 40 && bound[bound.indexOf('.') + 1 + agree] === seen[seen.indexOf('.') + 1 + agree]) agree++;
  const out = {
    name: 'चन्द्र-बन्ध — the Sun–Moon means of the bīja record bound to whole counts of a para, at 1 January 2024 (witness)',
    technique: 'the record\'s own mean rates (SS integers + bīja slots) at the epoch × the para\'s civil days (the text\'s, SS 1.37), rounded to '
      + 'whole revolutions; the place at the epoch (dhruva) and the slots\' T² part (vṛddhi) in whole arc-spandas; exact, every number of the '
      + 'record taken as its written decimal. The engine derives the same itself (bija-samskara.js deriveBandha); this file witnesses it.',
    boundTo: { file: 'bija-patra.json', paramsSha256: rec.sha256 },
    // the kāla in spandas of the turn (D1c: a civil second is N·R/(86,400·S) spandas, never whole) — the exact rational
    epoch: { civilAhargana: z.epoch, kalaSeconds: Number(z.kala[0]) / Number(z.kala[1]), kalaSpandas: SL.Q(z.kala[0], z.kala[1]).mul(SL.CIVIL_SECOND_SPANDAS).toString(),
      kalaSlopeSecondsPerDay: Number(z.kalaSlope[0]) / Number(z.kalaSlope[1]),
      note: 'Laṅkā (Ujjain) midnight beginning 1 January 2024' + (z.kalaSlope[0] === 0n ? '; the kāla is flat here, so the civil day is the uniform day' : '') },
    N: S(z.N), paraMahayugas: Number(z.para), days: S(z.days),
    counts: Object.fromEntries(BM.BANDHA_BODIES.map((k) => [k, S(c[k])])),
    identities: { civilDays: S(z.days), 'starDays (1.34)': S(z.days + c.sun), lunations: S(L), 'adhika (1.38)': S(L - 12n * c.sun), 'kshaya (1.39)': S(30n * L - z.days),
      draconic: S(c.moon - c.rahu), anomalistic: S(c.moon - c.moonApogee), eclipseYears: S(c.sun - c.rahu), anomalisticYears: S(c.sun - c.sunApogee) },
    dhruva: Object.fromEntries(BM.BANDHA_BODIES.map((k) => [k, Number(z.dhruva[k])])),
    vrddhi: Object.fromEntries(BM.BANDHA_BODIES.map((k) => [k, Number(z.vrddhi[k])])),
    window: 'inside 1850–2150 (|T| ≤ 1.5 centuries from the record\'s middle) these give the Sun–Moon means; outside, the record (slots + dīrgha) as before',
    law: 'mean λ (turns) = dhruva/N + count·Δ/days + vṛddhi/N·(Δ/36525)², Δ = uniform days since the epoch (civil ahargaṇa + kāla/86400)',
    month: { synodic: `${z.days / g}/${L / g}`, decimal: bound, skyAtEpoch: seen, agreeDecimals: agree },
  };
  fs.writeFileSync(path.join(ROOT, 'candra-bandha.json'), JSON.stringify(out, null, 1) + '\n');
  if (!quiet) console.log('candra-bandha.json for record', rec.sha256.slice(0, 16), '— month', out.month.synodic, '=', bound.slice(0, 32), `(sky at the epoch to ${agree} decimals)`);
  // the Rāhu–Ketu laws are measured on the engine's own crossings, so they follow every seal too — in a fresh process, which reads
  // the record just written (a seal script may hold the old one in its cache)
  require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'build-rahu-ketu-sandhi.js')], { stdio: quiet ? 'ignore' : 'inherit' });
  return out;
}

module.exports = { build };
if (require.main === module) build();
