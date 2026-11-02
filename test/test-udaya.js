'use strict';
/**
 * test-udaya.js — gates of the उदय-बीज frame (udaya-bija.js + udaya-bija.json): lagna, madhya-lagna and sunrise/sunset against
 * test-udaya-holdout.json (the A-to-Z reference: the owner's sky, five Indian sites, 1850–2150; never fitted).
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const UB = require('../yantra/udaya-bija');
const BM = require('../yantra/bija-samskara');
const MG = require('../yantra/madhava-ganita');
const fx = JSON.parse(fs.readFileSync(path.join(__dirname, 'test-udaya-holdout.json'), 'utf8'));
const wrap = (d) => ((d % 360) + 540) % 360 - 180;
const rms = (a) => Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length), max = (a) => Math.max(...a.map(Math.abs));
let passed = 0;
const run = (name, fn) => { fn(); passed++; console.log(`  ✓ ${name}`); };
console.log('\n── उदय-बीज gates ──');

run('1. the text\'s numbers underneath: ε 24°, star-days 1,582,237,828, the ayanāṃśa a ±27° triangle zero in Kali 3600', () => {
  const r = UB.record();
  assert.strictEqual(r.text.parmaKrantiDeg, 24); assert.strictEqual(r.text.starDaysPerMahayuga, 1582237828);
  assert(Math.abs(UB.textAyanamsha(3600 * 1577917828 / 4320000)) < 1e-9);
  assert(Math.abs(UB.textAyanamsha((3600 + 1800) * 1577917828 / 4320000) - 27) < 1e-9);
});
run('2. its sine and arc are Mādhava\'s, bit for bit the same as madhava-ganita.js', () => {
  const t = 1872865.3, a = UB.equatorial(t, 123.4, 1.2), f = UB.frame(t);
  const L = 123.4 + f.ayan, se = MG.jya(f.eps), ce = MG.kojya(f.eps), sb = MG.jya(1.2), cb = MG.kojya(1.2);
  assert.strictEqual(a.ra, MG.capa(cb * MG.jya(L) * ce - sb * se, cb * MG.kojya(L)));
});
const eL = [], eM = [];
const MER = require('../yantra/meridian.js');   // the fixture's instants and days are record days (measured on 75.7885); the doors take the engine's civil day (owner rule A)
for (const ins of fx.instants) for (const p of fx.places) { const te = MER.engineDays(ins.t), L = UB.lagna(te, p.lat, p.lon), dh = require('../yantra/ss8-dhruva.js').dhruvaDeg(te); L.lagna -= dh; L.madhyaLagna -= dh; eL.push(wrap(ins.site[p.key][0] - L.lagna) * 60); eM.push(wrap(ins.site[p.key][1] - L.madhyaLagna) * 60); }
run('3. lagna and madhya-lagna (200 cases, never fitted): rms < 0.1′, none beyond 0.5′', () => {
  assert(rms(eL) < 0.1 && max(eL) < 0.5, `lagna ${rms(eL).toFixed(3)}′ / ${max(eL).toFixed(3)}′`);
  assert(rms(eM) < 0.1 && max(eM) < 0.5, `madhya ${rms(eM).toFixed(3)}′ / ${max(eM).toFixed(3)}′`);
});
const sunAt = (t) => ({ lam: BM.bijaGrahas(t).grahas.sun.lam, beta: 0 });
const eR = { text: [], refracted: [] };
for (const d of fx.days) for (const p of fx.places) { const s = d.sites[p.key]; if (!s) continue;
  for (const c of ['text', 'refracted']) { const r = UB.sunRiseSet(MER.engineDays(d.dayStart), p.lat, p.lon, sunAt, c); eR[c].push((s[c === 'text' ? 'riseText' : 'riseRef'] - MER.recordDays(r.rise)) * 86400, (s[c === 'text' ? 'setText' : 'setRef'] - MER.recordDays(r.set)) * 86400); } }
run('4. sunrise and sunset by both conventions (bīja Sun, 400 events, never fitted): rms < 1 s, none beyond 3 s', () => {
  for (const c of ['text', 'refracted']) assert(rms(eR[c]) < 1 && max(eR[c]) < 3, `${c} ${rms(eR[c]).toFixed(2)} s / ${max(eR[c]).toFixed(2)} s`);
});
run('5. outside the measured window the bīja holds: finite, and ε stays within 24° ± 1°', () => {
  for (const t of [0, 500000, 3000000]) { const f = UB.frame(t); assert(Number.isFinite(f.eps) && Math.abs(f.eps - 24) < 1 && Number.isFinite(f.ayan) && Number.isFinite(f.rot)); }
});
console.log(`\n  lagna ${rms(eL).toFixed(3)}′ rms · madhya ${rms(eM).toFixed(3)}′ · sunrise text ${rms(eR.text).toFixed(2)} s, refracted ${rms(eR.refracted).toFixed(2)} s`);
console.log(`  ${passed}/5 udaya gates pass.\n`);
