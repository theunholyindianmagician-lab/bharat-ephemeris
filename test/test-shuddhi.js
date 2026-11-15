'use strict';
/**
 * test-shuddhi.js — the śuddhi (purification) gates of 2026-10-20.
 *
 * Every default output of the core must follow from the Sūrya-Siddhānta's own numbers:
 *   1. the great-inequality harmonic is off unless asked for;
 *   2. distance is the text's karṇa × kakṣyā, not an eccentricity;
 *   3. the apsides and nodes move by SS 1.41–1.44, and match the independent text tier to the arc-second;
 *   4. the ayanāṃśa is the text's libration (3.9–3.12) by default and for any unknown model;
 *   5. pāta uses the text's obliquity 24° (2.28) by default;
 *   6. nati's greatest value is (Moon − Sun motion) ÷ 15 (5.7–5.9), from the bhagaṇas;
 *   7. π is Mādhava's (√12 series), agreeing with his stated value and the vyāsa-series with antya-saṃskāra;
 *   8. the two independent readings of the text (purnanka core vs shastra-patha) agree: Sun/Moon ≤ 6″, planets ≤ 2′
 *      under the same reading of 2.44, latitudes ≤ 1′;
 *   9. the latitude follows 2.56–2.57 (node corrected by the śīghra / reversed manda equation, ÷ the last karṇa);
 *  10. the vedic engine's Sun uses the moving mandocca (1.41), not a fixed 78°;
 *  11. no foreign-named default: the orchestrator's ayanāṃśa block carries only the text's model.
 *  17. the text TIER's default (2026-10-28, owner): the text's formulas on its own numbers re-measured against his sky and bound to
 *      a para (patha-bandha.json); { patha: 'shuddha' } gives the text's own numbers. The low-level functions stay the text's.
 */
const assert = require('node:assert');
const E = require('../yantra/purnanka-graha-engine.js');
const A = require('../yantra/purnanka-siddhanta-advanced.js');
const C = require('../yantra/purnanka-cosmic-constants.js');
const P = require('../yantra/patha');
const omni = require('../yantra/omni-cosmic-orchestrator.js');

const D = 1872865n;                       // Kali ahargaṇa of the audit day
let passed = 0;
function run(name, fn) { fn(); passed++; console.log(`  ✓ ${name}`); }

console.log('\n── śuddhi gates ──');

run('1. great inequality is opt-in (jupiter/saturn default carry 0″)', () => {
  for (const g of ['jupiter', 'saturn']) {
    assert.strictEqual(E.computeSpashtaGrahaSS(g, D).giHarmonicArcsec, 0);
    const on = E.computeSpashtaGrahaSS(g, D, { applyGreatInequality: true });
    assert.notStrictEqual(on.giHarmonicArcsec, 0);
  }
});

run('2. distance = karṇa ÷ R × kakṣyā (SS 2.39–2.42, 12.85–12.90); no distanceAU field', () => {
  for (const g of ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu']) {
    const r = E.computeSpashtaGrahaSS(g, D);
    assert.strictEqual(r.distanceAU, undefined);
    assert(r.karnaRatio > 0.2 && r.karnaRatio < 1.2, `${g} karṇa ratio ${r.karnaRatio}`);
    assert(Math.abs(r.distanceYojanas - r.kakshaYojanas * r.karnaRatio) < 1, `${g} yojana product`);
  }
  assert.strictEqual(E.computeSpashtaGrahaSS('sun', D).karnaKind, 'manda-karṇa (SS 2.39)');
  assert.strictEqual(E.computeSpashtaGrahaSS('mars', D).karnaKind, 'śīghra-karṇa (SS 2.40–2.42)');
});

run('3. apsides and nodes move per SS 1.41–1.44 and match the text tier', () => {
  const m = P.SSGraha.meanPlaces(D);
  for (const g of ['mars', 'mercury', 'jupiter', 'venus', 'saturn']) {
    const apo = E.meanLongitudeArcmin(`${g}_apogee`, D).toNumber() / 60;
    const node = E.meanLongitudeArcmin(`${g}_node`, D).toNumber() / 60;
    assert(Math.abs(apo - m[g].mandocca) * 3600 < 0.5, `${g} mandocca ${apo} vs ${m[g].mandocca}`);
    assert(Math.abs(node - m[g].node) * 3600 < 0.5, `${g} node ${node} vs ${m[g].node}`);
  }
  // at the Kali start (ahargaṇa 0) the kalpa count (1.41–1.42, 452¾ yugas gone) gives Mars 129°58′, Mercury 220°19′,
  // Jupiter 171°00′, Venus 79°39′, Saturn 236°37′, Sun 77°07′48″ — the round table 130/220/171/80/236 is their rounding
  const kali = { mars: 129.96, mercury: 220.32, jupiter: 171.0, venus: 79.65, saturn: 236.61, sun: 77.13 };
  for (const [g, deg] of Object.entries(kali)) {
    assert(Math.abs(E.meanLongitudeArcmin(`${g}_apogee`, 0n).toNumber() / 60 - deg) < 0.01, `${g} Kali-start apogee`);
  }
});

run('4. ayanāṃśa default and unknown model = SS 3.9–3.12 libration', () => {
  const y = 2026.8;
  const t = A.computeAyanamshaSuryaSiddhantaTrepidation(y);
  assert.strictEqual(A.computeAyanamsha(y), t);
  assert.strictEqual(A.computeAyanamsha(y, 'anything-else'), t);
  assert(Math.abs(t - 22.917) < 0.01);
  assert.notStrictEqual(A.computeAyanamsha(y, 'lahiri'), t, 'the referee value exists only when asked for by name');
});

run('5. pāta uses ε = 24° (SS 2.28) by default', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'yantra', 'purnanka-siddhanta-advanced.js'), 'utf8');
  assert(/epsDeg = 24\)/.test(src), 'evaluatePata default obliquity is 24°');
  const r = A.evaluatePata(45, 135, 0);
  assert(Math.abs(r.deltaSunDeg - Math.asin(Math.sin(24 * Math.PI / 180) * Math.sin(45 * Math.PI / 180)) * 180 / Math.PI) < 1e-6);
});

run('6. greatest nati = (790′35″ − 59′08″) ÷ 15 from the bhagaṇas (SS 5.7–5.9)', () => {
  const r = A.evaluateSolarEclipse(0, 0, 0, 90, 0, 0);   // zenith distance 90° → sin z = 1 (the ayanāṃśa, required for the horizon, does not enter the nati)
  assert(Math.abs(r.natiArcmin - (790.5813 - 59.1364) / 15) < 0.05, `nati ${r.natiArcmin}`);
});

run('7. π is Mādhava\'s: √12 series canon = stated value (11 places) = vyāsa-series with antya-saṃskāra', () => {
  assert(C.PI_RATIONAL.toFixed(25).startsWith('3.1415926535897932384626433'));
  assert(Math.abs(C.MADHAVA_PI_STATED.ratio.toNumber() - C.PI_RATIONAL.toNumber()) < 1e-11);
  assert(Math.abs(C.PI_MADHAVA_VYASA_RATIONAL.toNumber() - C.PI_RATIONAL.toNumber()) < 1e-11);
  assert(!C.PI_CONVERGENTS.some((c) => /Metius|Archimedes|Machin|Zu/.test(c.name)));
});

run('8. two independent implementations of the text agree (Sun/Moon ≤ 6″; planets ≤ 2′ same reading; latitude ≤ 1′)', () => {
  const sp = P.Sphuta.sphutaAtDays(D);
  assert(Math.abs(E.computeSpashtaGrahaSS('sun', D).spashtaDeg - sp.sun) * 3600 < 6);
  assert(Math.abs(E.computeSpashtaGrahaSS('moon', D).spashtaDeg - sp.moon) * 3600 < 6);
  assert(Math.abs(E.computeSpashtaGrahaSS('rahu', D).spashtaDeg - sp.rahu) * 3600 < 1);
  for (const g of ['mars', 'mercury', 'jupiter', 'venus', 'saturn']) {
    const t = P.SSGraha.truePlace(D, g);
    const r = E.computeSpashtaGrahaSS(g, D, { halfMandaOn: 'place' });   // shastra-patha reads 2.44's half-manda "on that place"
    assert(Math.abs(r.spashtaDeg - t.longitude) * 60 < 2, `${g} longitude ${r.spashtaDeg} vs ${t.longitude}`);
    assert(Math.abs(r.vikshepaArcmin - t.latitude) < 1, `${g} latitude ${r.vikshepaArcmin} vs ${t.latitude}`);
  }
});

run('9. the formulary\'s reading of 2.44 (half-manda on the place, λ2 = λ1 ∓ ½Δλm(λ1)) is the default; Raṅganātha\'s (on the mean) is selectable', () => {
  const a = E.computeSpashtaGrahaSS('mars', D).spashtaDeg;
  assert.strictEqual(a, E.computeSpashtaGrahaSS('mars', D, { halfMandaOn: 'place' }).spashtaDeg, 'the default is the place');
  const b = E.computeSpashtaGrahaSS('mars', D, { halfMandaOn: 'mean' }).spashtaDeg;
  assert(Math.abs(a - b) > 0.5 && Math.abs(a - b) < 3, 'the two readings differ by a degree or two for Mars at this date');
});

run('10. the vedic engine\'s Sun uses the moving mandocca, not a fixed 78°', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'yantra', 'vedic-siddhanta-engine.js'), 'utf8');
  assert(!/Q\(4680n\)/.test(src));
  assert(/sun_apogee/.test(src));
});

run('11. the orchestrator carries no foreign-frame ayanāṃśa in its default report', () => {
  const rep = omni.evaluateOmniCosmicSystem({});
  const ay = rep.advancedSiddhanta.ayanamsha;
  assert.strictEqual(ay.lahiriDeg, undefined);
  assert(/3\.9–3\.12/.test(ay.model));
});

run('12. Rāhu/Ketu kakṣyā = 80,572,864 (SS 12.88), karṇa ratio 1', () => {
  const r = E.computeSpashtaGrahaSS('rahu', D);
  assert.strictEqual(r.kakshaYojanas, 80572864); assert.strictEqual(r.karnaRatio, 1);
});

run('13. the orchestrator: one ayanāṃśa per tier, carried by the lagna — text: SS 3.9–3.12 and the iṣṭakāla from the text sunrise (or the given one); bīja: udaya-bīja, iṣṭakāla from the solved sunrise', () => {
  const txt = omni.evaluateOmniCosmicSystem({ tier: 'patha', patha: 'shuddha' });                 // the text's own numbers
  assert(Math.abs(txt.meta.ayanamshaDeg - A.computeAyanamshaSuryaSiddhantaTrepidation(txt.meta.yearCE)) < 1e-6);
  const tb = omni.evaluateOmniCosmicSystem({ tier: 'patha' });                                       // its re-measured, bound numbers: the frame's ayanāṃśa
  assert(Math.abs(tb.meta.ayanamshaDeg - require('../yantra/udaya-bija').ayanamsha(1872865 + require('../yantra/spanda-lattice').daysOfTurnSpandas(omni.OMNI_DEFAULT.subDaySpanda).toNumber())) < 1e-9);
  // the text tier's iṣṭakāla is the instant less the text's sunrise at the place (SS 2.60–2.63), never a fixed 27.5; a given one is honoured
  assert(Math.abs(txt.specialLagnas.ishtakala.ghatis - txt.meta.ishtakalaGhati) < 1e-4 && /sunrise/.test(txt.meta.istakalaSource));
  assert.strictEqual(omni.evaluateOmniCosmicSystem({ tier: 'patha', patha: 'shuddha', istakalaGhati: 27.5 }).specialLagnas.ishtakala.ghatis, 27.5);
  assert.strictEqual(txt.bhavas.lagnaAndMC.ayanamshaDeg, txt.meta.ayanamshaDeg);
  const rep = omni.evaluateOmniCosmicSystem({});
  const UB = require('../yantra/udaya-bija'), t = 1872865 + require('../yantra/spanda-lattice').daysOfTurnSpandas(omni.OMNI_DEFAULT.subDaySpanda).toNumber(), L = UB.lagna(t, require('../yantra/meridian.js').UJJAYINI_LAT_DEG, require('../yantra/meridian.js').MERIDIAN_DEG);   // the default site: Mahākāleśvara
  assert(Math.abs(rep.meta.ayanamshaDeg - UB.ayanamsha(t)) < 1e-9);
  assert.strictEqual(rep.bhavas.lagnaAndMC.ayanamshaDeg, rep.meta.ayanamshaDeg);
  assert(Math.abs(rep.bhavas.lagnaAndMC.lagnaDeg - L.lagna) < 1e-5);
  const lm = rep.bhavas.lagnaAndMC; assert(Math.abs(lm.ishtakalaGhati - (t - lm.sunriseAhargana) * 60) < 1e-5 && lm.ishtakalaGhati > 0);
  assert(rep.planets.Sun.eggOrbit === undefined);
});

run('14. ṣaḍbala on the default report is BPHS 27 and reflects the actual longitudes', () => {
  const rep = omni.evaluateOmniCosmicSystem({});
  const sb = rep.advancedParashara.shadbala;
  assert.strictEqual(sb.surya.model, 'BPHS 27.1–27.29');
  assert(sb.surya.sthana.ucca !== 60, 'Sun is not at its ucca point by default');
  assert(sb.surya.kala.lords.vara && sb.surya.kala.lords.hora);
});

run('15. no foreign name on the served report outside the owner-research keys', () => {
  const rep = omni.evaluateOmniCosmicSystem({});
  const skip = new Set(['nbodyResonances', 'sriYantraResonanceGeometry', 'cosmicConstantsTrinity', 'audit108Report', 'brahmandaSpaceExpansion', 'brahmandaEggGeometry', 'substrateRing']);
  const js = JSON.stringify(rep, (k, v) => skip.has(k) ? undefined : typeof v === 'bigint' ? v.toString() : (v && typeof v === 'object' && typeof v.n === 'bigint') ? Number(v.n) / Number(v.d) : v);
  for (const w of ['Kepler', 'Lahiri', 'Machin', 'Julian', 'NASA', 'JPL', 'Aries', 'Taurus', 'Gemini', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces', 'Spica', 'Regulus']) assert(!js.includes(w), `residual: ${w}`);
});

run('16. saṃvatsara by SS 1.55 (mean Guru, Vijayādi): Kali 5127 → सिद्धार्थी', () => {
  const V = require('../yantra/vedic-siddhanta-engine.js');
  assert.strictEqual(V.getSamvatsara(5127, 1872865n).samvatsaraName, 'सिद्धार्थी');
});

run('17. the text tier: the text\'s formulas on its re-measured numbers bound to a para (patha-bandha.json) — the record keeps the formulas, the counts are whole, the default is it, \'shuddha\' is the text alone, and on the owner\'s sky it holds what the record says', () => {
  const fs = require('fs'), path = require('path'), rec = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'yantra', 'patha-bandha.json'), 'utf8'));
  assert.strictEqual(BigInt(rec.days), 1577917828n * 72000000n, 'the para\'s civil days are the text\'s');
  assert.strictEqual(rec.asakrt, true); assert(/table/.test(rec.sine));
  for (const g of Object.values(rec.grahas)) for (const l of [g.mean, g.ucca, g.node].filter(Boolean)) { assert.strictEqual(String(BigInt(l.count)), l.count); assert(Number.isInteger(l.dhruva) && l.dhruva >= 0 && l.dhruva < Number(rec.N)); } assert.strictEqual(rec.N, '656100000000');   // whole arc-spandas of 30⁸ (D1, re-derived D1b)
  const { Q } = require('../yantra/spanda-lattice.js'), q = Q(1872865n, 1n);
  const tier = E.computeAllSpashtaGrahasPatha(q), own = E.computeAllSpashtaGrahasPatha(q, { patha: 'shuddha' }), low = E.computeAllSpashtaGrahasSS(q);
  assert.strictEqual(tier.patha, 'bandha'); assert.strictEqual(own.patha, 'shuddha');
  for (const g of ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu']) assert.strictEqual(own[g].spashtaDeg, low[g].spashtaDeg, `${g}: 'shuddha' is the text alone`);
  // against the owner's sky (test-bija-holdout.json, 60 instants never fitted, civil t): within 1.6 × the record's judged rms
  const fx = JSON.parse(fs.readFileSync(path.join(__dirname, 'test-bija-holdout.json'), 'utf8')), o = E.pathaOptions({}), oS = E.pathaOptions({ patha: 'shuddha' });
  const KEY = { surya: 'sun', candra: 'moon', mangala: 'mars', budha: 'mercury', guru: 'jupiter', shukra: 'venus', shani: 'saturn' }, wrap = (x) => ((x % 360) + 540) % 360 - 180;
  const lines = [];
  for (const [k, e] of Object.entries(KEY)) {
    const j = fx.keys.indexOf(k); let s2 = 0, s2s = 0;
    fx.t.forEach((t, i) => { const tq = Q(BigInt(Math.round(t * 1e9)), 1000000000n);
      s2 += (wrap(E.computeRawSpashtaLongitude(e, tq, o).toNumber() / 60 - fx.lon[i][j]) * 3600) ** 2;
      s2s += (wrap(E.computeRawSpashtaLongitude(e, tq, oS).toNumber() / 60 - fx.lon[i][j]) * 3600) ** 2; });
    const rms = Math.sqrt(s2 / fx.t.length), rmsS = Math.sqrt(s2s / fx.t.length), lim = 1.6 * rec.grahas[k].judged.lonRms;
    lines.push(`${k} ${rms.toFixed(1)}″ (text's own numbers ${rmsS.toFixed(0)}″)`);
    assert(rms < lim, `${k}: ${rms.toFixed(1)}″ against the owner's sky, record ${rec.grahas[k].judged.lonRms}″`);
  }
  console.log('     text tier λ rms on the owner\'s sky: ' + lines.join(', '));
});

console.log(`\n  ${passed}/17 śuddhi gates pass — the core follows the text.\n`);
