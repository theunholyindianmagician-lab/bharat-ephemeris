'use strict';
// gurutva-sarani.test.js — the shastra-patha technique's gates: accuracy on 60 instants of the owner's sky from the independent test
// grid (never fitted), the window rule, the civil→uniform lag, and the fallback to the text outside the window.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');
const SP = require('./index.js');
const G = SP.Gurutva;
const fx = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'test', 'test-bija-holdout.json'), 'utf8'));
const wrap = (d) => ((d % 360) + 540) % 360 - 180;
const rms = (a) => Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length);

test('[GURUTVA] independent-grid accuracy (60 instants, never fitted): longitude rms < 1″ for all, Rāhu < 1″; latitude rms < 1.5″', () => {
  const e = Object.fromEntries(fx.keys.map((k) => [k, { l: [], b: [] }]));
  fx.jdTT.forEach((jd, i) => { const g = G.atJDTT(jd); fx.keys.forEach((k, j) => { e[k].l.push(wrap(fx.lon[i][j] - g[k].lam) * 3600); if (k !== 'surya' && k !== 'rahu') e[k].b.push((fx.lat[i][j] - g[k].beta) * 3600); }); });
  for (const k of fx.keys) { assert.ok(rms(e[k].l) < 1, `${k} lon rms ${rms(e[k].l).toFixed(2)}″`); if (e[k].b.length) assert.ok(rms(e[k].b) < 1.5, `${k} lat rms ${rms(e[k].b).toFixed(2)}″`); }
});
test('[GURUTVA] civil ahargaṇa goes through the kāla-bīja: grahasAt(t) equals atJDTT of the uniform instant', () => {
  const t = fx.t[10], g1 = G.grahasAt(require('../meridian.js').engineDays(t)), g2 = G.atJDTT(require('../meridian.js').jdOfRecordDays(t + G.kala(t) / 86400));   // fx.t is a record day (RECORD_MERIDIAN_DEG); grahasAt takes the engine's day (owner rule A)
  assert.ok(Math.abs(wrap(g1.candra.lam - g2.candra.lam)) * 3600 < 1e-6);
  assert.ok(Math.abs(wrap(g1.candra.lam - fx.lon[10][1])) * 3600 < 3);
});
test('[GURUTVA] the window rule: null outside 1850–2150; grahas() then answers from the text, marked', () => {
  assert.equal(G.atJDTT(2300000.5), null);
  const r = SP.grahas(1000000);
  assert.equal(r.tier, 'text');
  assert.ok(Number.isFinite(r.grahas.surya.lam) && Number.isFinite(r.grahas.shani.lam));
  assert.equal(SP.grahas(1872865).tier, 'gurutva');
  assert.equal(SP.grahas(1872865, { tier: 'text' }).tier, 'text');
});
test('[GURUTVA] Ketu is Rāhu + 180°', () => { const g = G.atJDTT(2451545); assert.ok(Math.abs(wrap(g.ketu.lam - g.rahu.lam - 180)) < 1e-9); });

test('[UDAYA] lagna, madhya-lagna and sunrise on the udaya-bīja frame with the gurutva Sun (A-to-Z fixture, never fitted)', () => {
  const ux = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'test', 'test-udaya-holdout.json'), 'utf8'));
  const eL = [], eR = [];
  const MER = require('../meridian.js');   // the fixture's instants and days are record days (RECORD_MERIDIAN_DEG); the doors take the engine's civil day (owner rule A)
  for (const ins of ux.instants) for (const p of ux.places) { const te = MER.engineDays(ins.t), L = SP.lagna(te, p.lat, p.lon), dh = require('../ss8-dhruva.js').dhruvaDeg(te); L.lagna -= dh; L.madhyaLagna -= dh; eL.push(wrap(ins.site[p.key][0] - L.lagna) * 60, wrap(ins.site[p.key][1] - L.madhyaLagna) * 60); }
  for (const d of ux.days) for (const p of ux.places) { const s = d.sites[p.key]; if (!s) continue; const r = SP.sunRiseSet(MER.engineDays(d.dayStart), p.lat, p.lon, 'refracted'); eR.push((s.riseRef - MER.recordDays(r.rise)) * 86400, (s.setRef - MER.recordDays(r.set)) * 86400); }
  assert.ok(rms(eL) < 0.1, `lagna rms ${rms(eL).toFixed(3)}′`);
  assert.ok(rms(eR) < 1, `sunrise rms ${rms(eR).toFixed(2)} s`);
});
