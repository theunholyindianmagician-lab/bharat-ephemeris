'use strict';
/**
 * test-bija.js — gates of the बीज-संस्कार tier (bija-samskara.js + bija-patra.json + madhava-ganita.js).
 * The accuracy gates read test-bija-holdout.json: 60 instants of the owner's sky from the INDEPENDENT test grid (uniform time, every 5.1 d, incommensurate with every fitting grid; never fitted), 1850–2150; t is the civil ahargaṇa.
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const BM = require('../yantra/bija-samskara');
const MG = require('../yantra/madhava-ganita');
const E = require('../yantra/purnanka-graha-engine');
const O = require('../yantra/omni-cosmic-orchestrator');
const { Q } = require('../yantra/spanda-lattice.js');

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
    const src = fs.readFileSync(path.join(__dirname, '..', 'yantra', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    assert(!/Math\.(sin|cos|tan|atan2?|asin|acos)\b/.test(src), `${f} calls library trigonometry`);
  }
});

const DH = require('../yantra/ss8-dhruva.js');   // the fixture is in the measured frame; the served zero (SS 8, D21) is subtracted before comparing
const rec = BM.patra(), fx = JSON.parse(fs.readFileSync(path.join(__dirname, 'test-bija-holdout.json'), 'utf8'));
const MAP = { surya: 'sun', candra: 'moon', mangala: 'mars', budha: 'mercury', guru: 'jupiter', shukra: 'venus', shani: 'saturn', rahu: 'rahu' };
const errs = Object.fromEntries(fx.keys.map((k) => [k, { lon: [], lat: [] }]));
const MER = require('../yantra/meridian.js');   // the fixture's t are record days (measured on meridian.js RECORD_MERIDIAN_DEG); bijaGrahas takes the engine's civil day (owner rule A)
fx.t.forEach((tr, i) => { const t = MER.engineDays(tr), g = BM.bijaGrahas(t).grahas;
  fx.keys.forEach((k, j) => { const x = g[MAP[k]]; errs[k].lon.push(BM.wrap(fx.lon[i][j] - (x.lam - DH.dhruvaDeg(t))) * 3600); if (k !== 'surya' && k !== 'rahu') errs[k].lat.push((fx.lat[i][j] - x.beta) * 3600); }); });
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
  const all = E.computeAllSpashtaGrahasBija(Q(1872865n, 1n).add(require('../yantra/spanda-lattice').daysOfTurnSpandas(O.OMNI_DEFAULT.subDaySpanda)));   // the orchestrator's default instant (D1c)
  assert.strictEqual(all.tier, 'bija');
  assert(Math.abs(b.planets.Sun.trueLongitudeDeg - all.sun.spashtaDeg) < 1e-3);
  assert(Math.abs(p.planets.Sun.trueLongitudeDeg - all.sun.pathaSpashtaDeg) < 1e-3);
  for (const g of ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu']) assert(Number.isFinite(all[g].pathaSpashtaDeg), g);
});

run('9. far beyond the measured span (500–3000) the tier stays finite and smooth: the dīrgha polynomials hold their end values, the measured rates run on', () => {
  for (const t of [0, 500000, 1000000, 2500000, 3000000]) { const g = BM.bijaGrahas(t).grahas; for (const [k, v] of Object.entries(g)) assert(Number.isFinite(v.lam), `${k} at ${t}`); }
  const a = BM.bijaGrahas(1000000).grahas.sun.lam, b = BM.bijaGrahas(1000001).grahas.sun.lam;
  assert(Math.abs(BM.wrap(b - a) - 0.9856) < 0.05);
});

run('10. Rāhu and Ketu are served as the Moon\'s real crossings of the Sun\'s path (rahu-ketu-sandhi.js): each on its own crossing track, within 2° of the mean pāta — which stays exactly opposite — and within 0.4° of opposite to each other at one instant', () => {
  const all = E.computeAllSpashtaGrahasBija(Q(1872865n, 1n)), wrap = (x) => ((x % 360) + 540) % 360 - 180;
  assert.strictEqual(wrap(all.ketu.meanPataDeg - all.rahu.meanPataDeg - 180), 0, 'the mean pāta: one line, two ends');
  for (const k of ['rahu', 'ketu']) {
    assert(Math.abs(all[k].fromMeanPataDeg) < 2, `${k} ${all[k].fromMeanPataDeg}° from the mean pāta`);
    const s = all[k].sandhi, f = (1872865 - s.last.ahargana) / (s.next.ahargana - s.last.ahargana);
    assert(Math.abs(wrap(all[k].spashtaDeg - (s.last.lonDeg + f * wrap(s.next.lonDeg - s.last.lonDeg)))) < 1e-6, `${k} on the line through its crossings`);
  }
  assert(Math.abs(all.rahuKetuSeparationMinus180Deg) < 0.4, `Ketu − Rāhu − 180° = ${all.rahuKetuSeparationMinus180Deg}`);
});

run('11. outside 1850–2150: every graha against the owner\'s own N-body (test-bija-dirgha.json, 160 instants 500–3000 never fitted), continuous at both edges, unchanged inside', () => {
  // params.dirgha (2026-10-24): outside the window the bīja rates run on and every body carries its own dīrgha slots and
  // dīrgha-phala, measured against the owner's N-body over 500–3000 (record.dirgha). The fixture's sky is that N-body turned into
  // the record's frame by the frame turn measured inside the window. Bounds (arcminutes, λ and β): the record's own judged worst
  // on the 3.3-day grid never fitted (record.dirgha.judged), with a quarter added and rounded up.
  const D = JSON.parse(fs.readFileSync(path.join(__dirname, 'test-bija-dirgha.json'), 'utf8')), REC = BM.patra(), P = REC.params, LANKA = MER.RECORD_MERIDIAN_DEG / 360;   // correctedMeans takes the record's own day
  const MAP = { surya: 'sun', candra: 'moon', mangala: 'mars', budha: 'mercury', guru: 'jupiter', shukra: 'venus', shani: 'saturn' };
  const BOUND = {"surya": [0.3,null], "candra": [1,0.3], "mangala": [1.1,0.4], "budha": [0.4,0.3], "guru": [0.9,0.4], "shukra": [1.3,0.9], "shani": [1,0.3]};
  const at = (cm, k, sun) => (k === 'surya' ? { lam: sun.lam, beta: 0 } : k === 'candra' ? BM.moonAt(cm, P) : BM.planetAt(MAP[k], cm, P, sun));
  for (const r of D.rows) {
    const y = 2000 + (r[0] - 2451545) / 365.25, cm = BM.correctedMeans(r[0] - MER.KALI_JD0 + LANKA, P), sun = BM.sunAt(cm, P);
    D.keys.forEach((k, j) => { const x = at(cm, k, sun), dl = Math.abs(BM.wrap(x.lam - r[1 + 2 * j])) * 60, db = Math.abs((x.beta || 0) - r[2 + 2 * j]) * 60;
      assert(dl < BOUND[k][0], `${k} ${y.toFixed(0)}: λ ${dl.toFixed(2)}′ from the owner's N-body`);
      if (k !== 'surya') assert(db < BOUND[k][1], `${k} ${y.toFixed(0)}: β ${db.toFixed(2)}′ from the owner's N-body`); });
  }
  // continuous at both edges, every graha
  for (const e of [-1, 1]) {
    const t = BM.BIJA_MADHYA + e * BM.WINDOW_T * 36525, a = BM.correctedMeans(t - e * 1e-9, P), b = BM.correctedMeans(t + e * 1e-9, P), sa = BM.sunAt(a, P), sb = BM.sunAt(b, P);
    for (const k of D.keys) { const xa = at(a, k, sa), xb = at(b, k, sb);
      assert(Math.abs(BM.wrap(xb.lam - xa.lam)) * 3600 < 0.01 && Math.abs((xb.beta || 0) - (xa.beta || 0)) * 3600 < 0.01, `${k} jumps at the window's ${e < 0 ? 'past' : 'future'} edge`); }
  }
  // inside the window the dīrgha part changes nothing
  const P0 = { ...P }; delete P0.dirgha;
  for (let t = BM.BIJA_MADHYA - BM.WINDOW_T * 36525 + 0.5; t < BM.BIJA_MADHYA + BM.WINDOW_T * 36525; t += 547.3) {
    const a = BM.grahasAt(t, P), b = BM.grahasAt(t, P0); for (const k of Object.keys(a)) assert(a[k].lam === b[k].lam && a[k].beta === b[k].beta, `${k} changed inside the window`);
  }
});

run('12. the star-planets\' phala terms are of physical size — none above 1° (distance 0.01), the per-century part counted over the half-window — and aruṇa and varuṇa run at their true means', () => {
  // 2026-10-24: params.bahya had been fitted on a folded angle, so Guru's and Śani's terms on it stood almost still and the fit
  // paired them into terms of up to 15,404° that cancelled only inside the window. This gate keeps that from coming back.
  const P = BM.patra().params, mag = (t) => Math.hypot(t.s, t.c) + 1.5 * Math.hypot(t.sT || 0, t.cT || 0);
  for (const p of ['mars', 'mercury', 'jupiter', 'venus', 'saturn']) for (const [f, ts] of Object.entries(P[p])) { if (!/Terms$/.test(f)) continue;
    const cap = f === 'radialTerms' || f === 'sunRadTerms' ? 0.01 : 1;
    for (const t of ts) assert(mag(t) <= cap + 1e-9, `${p} ${f} [${t.k.join(',')}] is ${mag(t).toFixed(3)} (cap ${cap})`); }
  // the owner's series: Uranus about 84 years, Neptune about 165 years (seen from the Earth's frame), so the daily means are 360/(P·365.25)
  assert(Math.abs(P.bahya.Ar[1] - 360 / (84.0 * 365.25)) < 0.0003 && Math.abs(P.bahya.Va[1] - 360 / (164.8 * 365.25)) < 0.0003, `bahya means ${P.bahya.Ar[1]}, ${P.bahya.Va[1]} °/day`);
});

run('13. बन्ध: inside 1850–2150 the Sun–Moon means are whole counts of a para (epoch 1 January 2024), derived exactly by the engine from the record itself: the witness (candra-bandha.json) agrees to the last digit, the text\'s identities hold, the means equal the slot means, outside nothing changes, and a new seal is bound too', () => {
  const crypto = require('crypto'), REC = BM.patra(), P = REC.params, bd = BM.bandhaFor(P), w = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'yantra', 'candra-bandha.json'), 'utf8'));
  assert(bd, 'the sealed record is bound');
  assert.strictEqual(w.boundTo.paramsSha256, REC.sha256, 'the witness is the sealed record\'s (a seal script rewrites it: scripts/bandha/build-candra-bandha.js)');
  const z = bd.derived, S = String;
  assert.strictEqual(S(z.days), w.days); for (const k of BM.BANDHA_BODIES) { assert.strictEqual(S(z.counts[k]), w.counts[k], k); assert.strictEqual(S(z.dhruva[k]), S(w.dhruva[k]), k); assert.strictEqual(S(z.vrddhi[k]), S(w.vrddhi[k]), k); }
  const c = z.counts, days = z.days, L = c.moon - c.sun, id = Object.fromEntries(Object.entries(w.identities).map(([k, v]) => [k, BigInt(v)]));
  assert.strictEqual(days, 1577917828n * BigInt(w.paraMahayugas), 'the para\'s civil days are the text\'s (SS 1.37)');
  assert.strictEqual(id['starDays (1.34)'], days + c.sun);
  assert.strictEqual(id.lunations, L);
  assert.strictEqual(id['adhika (1.38)'], L - 12n * c.sun);
  assert.strictEqual(id['kshaya (1.39)'], 30n * L - days);
  assert.strictEqual(id.draconic, c.moon - c.rahu);
  assert.strictEqual(id.anomalistic, c.moon - c.moonApogee);
  assert.strictEqual(id.eclipseYears, c.sun - c.rahu);
  assert.strictEqual(id.anomalisticYears, c.sun - c.sunApogee);
  const g = (x, y) => (y === 0n ? x : g(y, x % y)), k = g(days, L);
  assert.strictEqual(w.month.synodic, `${days / k}/${L / k}`, 'the synodic month is days/(R☾ − R☉)');
  assert.strictEqual(BM.kalaBija(w.epoch.civilAhargana, P.kala), w.epoch.kalaSeconds, 'kāla at the epoch');
  assert.strictEqual(w.epoch.kalaSlopeSecondsPerDay, 0, 'the kāla is flat at the epoch: the civil day is the uniform day');
  const meansGap = (Pb) => { const P1 = { ...Pb }; delete P1[BM.BANDHA]; let worst = 0;
    for (let t = BM.BIJA_MADHYA - BM.WINDOW_T * 36525 + 0.5; t < BM.BIJA_MADHYA + BM.WINDOW_T * 36525; t += 29.7) {
      const a = BM.correctedMeans(t, Pb).c, s = BM.correctedMeans(t, P1).c;
      for (const x of BM.BANDHA_BODIES) worst = Math.max(worst, Math.abs(BM.wrap(a[x] - s[x])) * 3600);
    }
    return worst; };
  const gap = meansGap(P);
  assert(gap < 5e-5, `bound means ${(gap * 1e6).toFixed(1)} µas from the slot means`);
  const P1 = { ...P }; delete P1[BM.BANDHA];
  for (const t of [BM.BIJA_MADHYA - 9 * 36525, BM.BIJA_MADHYA - 1.6 * 36525, BM.BIJA_MADHYA + 1.6 * 36525, BM.BIJA_MADHYA + 9 * 36525]) {
    const a = BM.grahasAt(t, P), s = BM.grahasAt(t, P1); for (const k of Object.keys(a)) assert(a[k].lam === s[k].lam && a[k].beta === s[k].beta, `${k} changed outside the window`);
  }
  const Pm = { ...P, moon: { ...P.moon, mean: P.moon.mean.slice() } }; Pm.moon.mean[1] += 1e-6;
  assert.strictEqual(BM.bandhaFor(Pm), null, 'a slot moved in place is no longer this bandha\'s');
  // a new seal: the Moon's bīja rate and the Sun's dhruva moved — the engine binds it from its own slots, no witness needed
  const P2 = JSON.parse(JSON.stringify(P)); P2.moon.mean[1] += 1e-4; P2.sun.mean[0] += 1e-3;
  const R2 = BM.attachBandha({ params: P2, sha256: crypto.createHash('sha256').update(JSON.stringify(P2)).digest('hex') }), z2 = BM.bandhaFor(R2.params).derived;
  assert(z2.counts.moon !== c.moon && z2.dhruva.sun !== z.dhruva.sun, 'the new seal has its own counts');
  const gap2 = meansGap(R2.params);
  assert(gap2 < 5e-5, `a new seal: bound means ${(gap2 * 1e6).toFixed(1)} µas from its slot means`);
});

run('14. राहु-केतु सन्धि: the Moon\'s real crossings of the Sun\'s path are not opposite — the place law (Sūrya against the pāta) and the time law (Candra\'s apogee against the pāta) measured on this engine\'s own crossings hold on them; the mean shortfall is the pāta\'s half-draconic regression from the bound counts', () => {
  const RK = require('../yantra/rahu-ketu-sandhi'), rec = RK.record(), cb = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'yantra', 'candra-bandha.json'), 'utf8'));
  const node = -Number(cb.counts.rahu), moon = Number(cb.counts.moon);
  assert(Math.abs(rec.meanRegressionHalfDraconicDeg - 180 * node / (moon + node)) < 1e-12);
  assert(Math.abs(rec.observed.nextMinusThisMinus180.mean + rec.meanRegressionHalfDraconicDeg) < 0.01, 'the mean shortfall is the pāta\'s regression in half a draconic month');
  const X = RK.crossingsBetween(1871845, 1871845 + 730), wrap = (x) => ((x + 540) % 360) - 180;
  assert(X.length > 50);
  let worstPlace = 0, worstTime = 0;
  for (let i = 0; i < X.length; i++) {
    const x = X[i]; assert(Math.abs(RK.moonCivil(x.t).beta) < 1e-6, 'on the Sun\'s path');
    worstPlace = Math.max(worstPlace, Math.abs(x.offset - RK.placeLaw(x.args)));
    if (i + 1 < X.length) { assert.notStrictEqual(x.kind, X[i + 1].kind); worstTime = Math.max(worstTime, Math.abs(X[i + 1].t - x.t - RK.timeLaw(x.args))); }
  }
  assert(worstPlace < 0.25 && worstTime < 0.5, `law vs crossings: place ${worstPlace.toFixed(3)}°, time ${worstTime.toFixed(3)} d`);
  const s = RK.sandhi(1872865.3);
  assert(s.rahu && s.ketu && Math.abs(s.separationMinus180) < 0.4, JSON.stringify(s.separationMinus180));   // at one instant the two crossing tracks: 180° ± 0.34° (1950–2050)
  assert(Math.abs(wrap(s.rahu.lon - s.rahu.last.lon)) < 2 && Math.abs(wrap(s.ketu.lon - s.ketu.last.lon)) < 2);
});

console.log('\n  holdout (60 instants, ″):', fx.keys.map((k) => `${k} ${rms(errs[k].lon).toFixed(2)}/${errs[k].lat.length ? rms(errs[k].lat).toFixed(2) : '–'}`).join('  '));
console.log(`  ${passed}/14 bīja gates pass.\n`);
