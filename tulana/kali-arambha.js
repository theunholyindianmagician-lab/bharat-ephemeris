'use strict';
/**
 * tulana/kali-arambha.js — कलि-आरम्भ-तुलना: SS 1.57 says that at the start of the Kali-yuga (midnight at Laṅkā, 18 Feb 3102 BCE)
 * every graha stood at the beginning of Meṣa. The means do so by construction (no kṣepa). The question worth an answer is where
 * the TRUE places — the text's four steps, and the bīja tier with its measured slots — fall at ahargaṇa 0, and how far they are
 * from Meṣādi. Printed as what it is: an extrapolation 50 centuries outside the measured window (1850–2150) — a statement about
 * the text and the bīja's form, not a verified sky. Owner, 2026-10-31 (from the standalone's "Kali-ārambha anchor").
 * pramāṇa: पाठ (SS 1.57) · गणित; the result is labelled extrapolated, never दृक्.
 * Usage: node tulana/kali-arambha.js
 */
const BM = require('../yantra/bija-samskara.js');
const SSG = require('../yantra/patha/ss-graha.js');
const S = require('../yantra/patha/sphuta.js');
const K = require('../yantra/patha/kala-dvara.js');

const wrap = (x) => ((x + 540) % 360 + 360) % 360 - 180;
const rows = [];
for (const t of [0, 1, 365]) {
  const text = S.sphutaAtDays(t), five = SSG.truePlaces(t), bija = BM.bijaGrahas(t).grahas;
  const textPlace = { sun: text.sun, moon: text.moon, mars: five.mars.longitude, mercury: five.mercury.longitude, jupiter: five.jupiter.longitude, venus: five.venus.longitude, saturn: five.saturn.longitude };
  for (const b of ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn']) rows.push({ t, body: b, text: wrap(textPlace[b]), bija: wrap(bija[b].lam) });
}
console.log('कलि-आरम्भ (ahargaṇa 0 = midnight at Laṅkā, Kali day 0; SS 1.57: all at Meṣādi). Distance from 0° Meṣa, degrees (+ ahead). EXTRAPOLATED: 50 centuries outside the measured window.');
console.log('ahargaṇa  body      text tier (SS as written, bound numbers)   bīja tier (the measured slots run back)');
for (const r of rows) console.log(String(r.t).padStart(8), r.body.padEnd(9), r.text.toFixed(3).padStart(10) + '°', ' '.repeat(26), r.bija.toFixed(3).padStart(10) + '°');
const sp = K.turnSpandasOfDays(0); console.log(`\nthe clock at Kali day 0: ${sp.num}/${sp.den} spandas of the turn (D1c); the mean places are 0 by construction — the text\'s statement is about them.`);
