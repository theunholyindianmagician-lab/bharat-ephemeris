'use strict';
/**
 * test-bija.js — gates of the बीज-संस्कार tier (bija-samskara.js + bija-patra.json + madhava-ganita.js).
 * The accuracy gates read test-bija-holdout.json: 60 instants of the owner's sky from the INDEPENDENT test grid (uniform time, every 5.1 d, incommensurate with every fitting grid; never fitted), 1850–2150; t is the civil ahargaṇa.
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const BM = require('./bija-samskara');
const MG = require('./madhava-ganita');
const E = require('./purnanka-graha-engine');
const O = require('./omni-cosmic-orchestrator');
const { Q } = require('./spanda-lattice.js');

let passed = 0;
const run = (name, fn) => { fn(); passed++; console.log(`  ✓ ${name}`); };
console.log('\n── बीज-संस्कार gates ──');

run('1. the means are the text\'s own integers (SS 1.29–1.44): revolutions, apsides and nodes per kalpa', () => {
  assert.deepStrictEqual({ ...BM.REV }, { sun: 4320000, moon: 57753336, moonApogee: 488203, node: 232238, mars: 2296832, mercury: 17937060, jupiter: 364220, venus: 7022376, saturn: 146568 });
  assert.deepStrictEqual({ ...BM.KALPA_APSIS }, { sun: 387, mars: 204, mercury: 368, jupiter: 900, venus: 535, saturn: 39 });
  assert.deepStrictEqual({ ...BM.KALPA_NODE }, { mars: 214, mercury: 488, jupiter: 174, venus: 903, saturn: 662 });
});

run('2. Mādhava\'s jyā matches the circle to < 0.01″ and his arc inverts it; R = 3437′44″48‴', () => {
  assert.strictEqual(MG.R_MIN, 3437 + 44 / 60 + 48 / 3600);
  let worst = 0;
  for (let d = -720; d <= 720; d += 0.37) worst = Math.max(worst, Math.abs(MG.jya(d) - Math.sin(d * Math.PI / 180)));
  assert(worst * 206265 < 0.01, `jyā error ${worst * 206265}″`);
  for (const d of [0.1, 15, 30, 44.9, 60, 89.9, 135, 200, 359]) assert(Math.abs(MG.capa(MG.jya(d), MG.kojya(d)) - d) * 3600 < 0.004, `cāpa ${d}`);
});

run('3. no library trigonometry on the bīja path (every sine and arc is Mādhava\'s)', () => {
  for (const f of ['bija-samskara.js', 'madhava-ganita.js']) {
    const src = fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    assert(!/Math\.(sin|cos|tan|atan2?|asin|acos)\b/.test(src), `${f} calls library trigonometry`);
  }
});

const rec = BM.patra(), fx = JSON.parse(fs.readFileSync(path.join(__dirname, 'test-bija-holdout.json'), 'utf8'));
const MAP = { surya: 'sun', candra: 'moon', mangala: 'mars', budha: 'mercury', guru: 'jupiter', shukra: 'venus', shani: 'saturn', rahu: 'rahu' };
const errs = Object.fromEntries(fx.keys.map((k) => [k, { lon: [], lat: [] }]));
fx.t.forEach((t, i) => { const g = BM.bijaGrahas(t).grahas;
  fx.keys.forEach((k, j) => { const x = g[MAP[k]]; errs[k].lon.push(BM.wrap(fx.lon[i][j] - x.lam) * 3600); if (k !== 'surya' && k !== 'rahu') errs[k].lat.push((fx.lat[i][j] - x.beta) * 3600); }); });
const rms = (a) => Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length), max = (a) => Math.max(...a.map(Math.abs));

run('4. the record is sealed: its parameters\' sha256 and its holdout rms are written beside them', () => {
  const crypto = require('crypto');
  assert.strictEqual(crypto.createHash('sha256').update(JSON.stringify(rec.params)).digest('hex'), rec.sha256);
  for (const k of fx.keys) assert(Number.isFinite(rec.holdoutRms[k].lonArcsec), k);
});

run('5. independent-grid longitudes (never fitted): rms Sun < 1″, Moon < 1″, the five < 1.5″, Rāhu < 0.1″; no instant beyond 6″', () => {
  const LIM = { surya: 1, candra: 1, mangala: 1.5, budha: 1.5, guru: 1.5, shukra: 1.5, shani: 1.5, rahu: 0.1 };
  for (const k of fx.keys) { assert(rms(errs[k].lon) < LIM[k], `${k} rms ${rms(errs[k].lon).toFixed(2)}″`); assert(max(errs[k].lon) < 6, `${k} max ${max(errs[k].lon).toFixed(2)}″`); }
});

run('6. independent-grid latitudes: rms < 1.5″ for the Moon and the five', () => {
  for (const k of ['candra', 'mangala', 'budha', 'guru', 'shukra', 'shani']) assert(rms(errs[k].lat) < 1.5, `${k} lat rms ${rms(errs[k].lat).toFixed(2)}″`);
});

run('7. the kāla-bīja moves civil days onto uniform ones: measured seconds, held at the edges', () => {
  const K = rec.params.kala;
  assert(K && K.sec.length > 500 && K.step === 182.625);
  assert.strictEqual(BM.kalaBija(K.t0 - 1e5, K), K.sec[0]);
  assert.strictEqual(BM.kalaBija(K.t0 + K.step * (K.sec.length - 1) + 1e5, K), K.sec[K.sec.length - 1]);
});

run('8. the orchestrator serves the bīja tier by default; tier \'patha\' gives the text alone, side by side', () => {
  const b = O.evaluateOmniCosmicSystem({ ahargana: 1872865 }), p = O.evaluateOmniCosmicSystem({ ahargana: 1872865, tier: 'patha' });
  const all = E.computeAllSpashtaGrahasBija(Q(1872865n, 1n).add(Q(149171625000n, 328050000000n)));
  assert.strictEqual(all.tier, 'bija');
  assert(Math.abs(b.planets.Sun.trueLongitudeDeg - all.sun.spashtaDeg) < 1e-3);
  assert(Math.abs(p.planets.Sun.trueLongitudeDeg - all.sun.pathaSpashtaDeg) < 1e-3);
  for (const g of ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu']) assert(Number.isFinite(all[g].pathaSpashtaDeg), g);
});

run('9. deep time: outside the window the bīja holds (finite, smooth) and the text\'s own motion carries on', () => {
  for (const t of [0, 500000, 1000000, 2500000, 3000000]) { const g = BM.bijaGrahas(t).grahas; for (const [k, v] of Object.entries(g)) assert(Number.isFinite(v.lam), `${k} at ${t}`); }
  const a = BM.bijaGrahas(1000000).grahas.sun.lam, b = BM.bijaGrahas(1000001).grahas.sun.lam;
  assert(Math.abs(BM.wrap(b - a) - 0.9856) < 0.05);
});

run('10. Rāhu–Ketu are exact antipodes on the lattice', () => {
  const all = E.computeAllSpashtaGrahasBija(Q(1872865n, 1n));
  assert(all.ketu.spashta.sub(all.rahu.spashta).add(21600n).mod(21600n).eq(Q(10800n, 1n)));
});

run('11. outside 1850–2150 no graha runs away: elongations against the owner\'s own N-body (test-bija-dirgha.json, 128 instants 500–3000)', () => {
  // the record's star-planets once carried giant cancelling phala terms that sent Guru and Śani 100–180° off within decades of the
  // window (repaired 2026-10-23: Śukra and Maṅgala re-solved under a 1° cap; Guru and Śani take the bare construction outside,
  // carried by the edge offset). Bounds: within 1700–2300 2°, beyond it 25° — the record's own judged worst (outsideJudged) with room.
  const D = JSON.parse(fs.readFileSync(path.join(__dirname, 'test-bija-dirgha.json'), 'utf8')), P = BM.patra().params, LANKA = 75.7885 / 360;
  const MAP = { candra: 'moon', mangala: 'mars', budha: 'mercury', guru: 'jupiter', shukra: 'venus', shani: 'saturn' };
  for (const r of D.rows) {
    const y = 2000 + (r[0] - 2451545) / 365.25, t = r[0] - 588465.5 + LANKA, cm = BM.correctedMeans(t, P), sun = BM.sunAt(cm, P);
    D.keys.forEach((k, j) => { if (!MAP[k]) return;
      const lam = k === 'candra' ? BM.moonAt(cm, P).lam : BM.planetAt(MAP[k], cm, P, sun).lam;
      const d = Math.abs(BM.wrap(BM.wrap(lam - sun.lam) - BM.wrap(r[1 + 2 * j] - r[1])));
      assert(d < (y >= 1700 && y <= 2300 ? 2 : 25), `${k} ${y.toFixed(0)}: ${d.toFixed(2)}° from the owner's N-body`); });
  }
  // and the handover is continuous at both edges
  for (const p of ['jupiter', 'saturn']) for (const e of [-1, 1]) {
    const t = BM.BIJA_MADHYA + e * BM.WINDOW_T * 36525, a = BM.correctedMeans(t - e * 1e-4, P), b = BM.correctedMeans(t + e * 1e-4, P);
    const la = BM.planetAt(p, a, P, BM.sunAt(a, P)).lam, lb = BM.planetAt(p, b, P, BM.sunAt(b, P)).lam;
    assert(Math.abs(BM.wrap(lb - la)) * 3600 < 0.5, `${p} jumps ${(BM.wrap(lb - la) * 3600).toFixed(2)}″ at the window's edge`);
  }
});

console.log('\n  holdout (60 instants, ″):', fx.keys.map((k) => `${k} ${rms(errs[k].lon).toFixed(2)}/${errs[k].lat.length ? rms(errs[k].lat).toFixed(2) : '–'}`).join('  '));
console.log(`  ${passed}/11 bīja gates pass.\n`);
