/* measured-samskara.test.js — the measured forms of the sibling Kerala-corrections file on the Kerala tier: the record's
 * amplitudes are physical (they agree with the known values the forms describe), the wiring reproduces the measurement
 * script's candidate exactly, and nothing is typed. */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const ST = require('./ss-tier.js');
const REC = require('./corpus/research/parampara-apply.json'), MER = require('../meridian.js');   // the records' own day is RECORD_MERIDIAN_DEG's (D13 rule A)
const BEO = require('../../tantra/_roots.js').BEO, HAS_ARCHIVE = fs.existsSync(BEO + 'math-core.js');   // the archived bharat-ephemeris-offline checkout (BEO_ARCHIVE): the dṛk series the records were measured against lives there

test('the record: five candidates fitted on 1862-2138 with provenance per form; the amplitudes agree with the values the forms are known to have (the measurement is physical, not a tuning)', () => {
  const m = REC.measured; assert.ok(m && m.terms && m.candidates); assert.match(m.fittedOn, /1862-2138/);
  for (const k of ['dvitiya', 'variation', 'annual', 'moonManda', 'sunManda']) { assert.ok(m.terms[k].form); assert.ok(m.terms[k].provenance.length > 30); }
  assert.match(m.terms.dvitiya.provenance, /Munjāla/); assert.match(m.terms.variation.provenance, /no Indian source/); assert.match(m.terms.annual.provenance, /no Indian source/);
  const all = ST.measuredFromRecord(REC, 'kerala+all'); assert.ok(all.planets, 'kerala+all carries the planets\' bīja');
  assert.ok(Math.abs(Math.abs(all.dvitiya) - 1.274) < 0.05, `evection ${all.dvitiya}`);                 // the modern evection amplitude 1.274°
  assert.ok(Math.abs(all.variation - 0.658) < 0.03, `variation ${all.variation}`);                    // 0.658°
  assert.ok(Math.abs(all.annual - 0.186) < 0.02, `annual ${all.annual}`);                             // 0.186°
  assert.ok(all.moonManda > 0.18 && all.moonManda < 0.30, `Moon epicycle scale ${all.moonManda}`);   // the text's 32° against the sky's 6.29° greatest equation
  assert.ok(all.sunManda < -0.08 && all.sunManda > -0.18, `Sun epicycle scale ${all.sunManda}`);     // the text's 14° against the sky's 1.915°
  const one = ST.measuredFromRecord(REC, 'kerala+dvitiya'); assert.deepEqual(Object.keys(one), ['dvitiya']); assert.ok(Math.abs(one.dvitiya - all.dvitiya) < 0.002);
  assert.throws(() => ST.measuredFromRecord(REC, 'nope'), /no candidate/);
});

test('the wiring: the Kerala tier with the measured forms reproduces the measurement script\'s candidate to the micro-arcsecond, and the plain tiers are untouched', { skip: !HAS_ARCHIVE && 'the archived dṛk series (BEO_ARCHIVE) is not present' }, () => {
  const A = require('../../tantra/patha/parampara-apply.cjs');
  const all = ST.measuredFromRecord(REC, 'kerala+all');
  const d = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
  for (const jd of [2451545.0, 2461041.5, 2415020.5, 2470000.25]) {
    const c = A.measuredPlaces(jd, all), p = ST.grahas(jd, { samskara: 'kerala', measured: all });          // the script's formula with the record's amplitudes, no refit
    assert.ok(d(p.surya, c.sid.sun) < 1e-6, `Sun at ${jd}: ${p.surya} vs ${c.sid.sun}`); assert.ok(d(p.candra, c.sid.moon) < 1e-6, `Moon at ${jd}: ${p.candra} vs ${c.sid.moon}`);
    const plain = ST.grahas(jd, { samskara: 'kerala', measured: false }), k = A.measuredPlaces(jd, {});
    assert.ok(d(plain.surya, k.sid.sun) < 1e-6 && d(plain.candra, k.sid.moon) < 1e-6, `plain at ${jd}`);
    assert.ok(d(p.candra, plain.candra) > 0.001 || d(p.surya, plain.surya) > 0.001);                            // the forms do move the places
  }
  const L = ST.label({ samskara: 'kerala', measured: all }); assert.match(L.label, /measured forms/); assert.equal(L.id, 'kerala'); assert.deepEqual(L.measured, all);
  for (const g of ['mangala', 'budha', 'guru', 'shukra', 'shani']) assert.ok(Math.abs(((ST.grahas(2451545, { samskara: 'kerala', measured: all })[g] - ST.grahas(2451545, { samskara: 'kerala', measured: false })[g] + 540) % 360) - 180) > 0.01, `${g} moves`);
  assert.equal(ST.label({ samskara: 'kerala', measured: false }).measured, null); assert.ok(ST.label({ samskara: 'kerala' }).measuredDefault && /joint measurement/.test(ST.label({ samskara: 'kerala' }).label), 'the default is the joint candidate');
  assert.throws(() => ST.grahas(2451545, { samskara: null, measured: all }), /paramparā tiers/);   // since 2026-10-15 both paramparā tiers take the measured forms; the plain text never
  assert.throws(() => ST.grahas(2451545, { samskara: 'kerala', measured: { bogus: 1 } }), /unknown measured form/);
  assert.throws(() => ST.grahas(2451545, { samskara: 'kerala', measured: { dvitiya: NaN } }), /finite/);
  assert.equal(ST.measuredOf({}), null); assert.equal(ST.measuredOf(undefined), null);
  // no amplitude of the record is typed in ss-tier.js
  const src = require('node:fs').readFileSync(path.join(__dirname, 'ss-tier.js'), 'utf8').replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '');
  const nums = []; (function walk(o) { for (const v of Object.values(o)) { if (typeof v === 'number') nums.push(v); else if (v && typeof v === 'object') walk(v); } })(all);
  for (const v of nums) assert.ok(!src.includes(Math.abs(v).toFixed(3).replace(/^0/, '')), `typed ${v}`);
});

test('the planets\' bīja on the means (the paramparā\'s form through the text\'s four steps): the tier reproduces the measurement script\'s formula to 1e-6°, Venus and Jupiter gain more than tenfold, the plain tier is untouched', { skip: !HAS_ARCHIVE && 'the archived dṛk series (BEO_ARCHIVE) is not present' }, () => {
  const A = require('../../tantra/patha/parampara-apply.cjs'), G = require('./ss-graha.js').withSine('madhava');
  const all = ST.measuredFromRecord(REC, 'kerala+all'); assert.ok(all.planets && Object.keys(all.planets).length === 5);
  for (const g of Object.keys(all.planets)) for (const k of ['mandaScale', 'sighraScale', 'manda2']) assert.equal(typeof all.planets[g][k], 'number');
  const EN = { mangala: 'mars', budha: 'mercury', guru: 'jupiter', shukra: 'venus', shani: 'saturn' }, d = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
  for (const jd of [2451545.0, 2461041.5, 2415020.5, 2470000.25]) {
    const t = jd - MER.KALI_JD0 + MER.RECORD_MERIDIAN_DEG / 360, T = (jd - 2451545) / 36525, g = ST.grahas(jd, { samskara: 'kerala', measured: all }), plain = ST.grahas(jd, { samskara: 'kerala', measured: false });
    for (const [key, en] of Object.entries(EN)) { const b = all.planets[key], p = [b.mean.epochDeg, b.mean.ratePerCentury, b.sighrocca.epochDeg, b.sighrocca.ratePerCentury, b.mandocca.epochDeg, b.mandocca.ratePerCentury];
      const sixOnly = { ...all.planets[key], form: 'text', mandaScale: 0, sighraScale: 0, manda2: 0, radialOwn: 0, radialSun: 0 };
      assert.ok(d(ST.planetWithBija(en, G.meanPlaces(t)[en], sixOnly, jd).longitude, A.planetOnShiftedMeans(en, t, T, p)) < 1e-6, `${key} at ${jd}: the six-parameter bīja is the script's formula`);
      const sunG = { lambda: g.surya, anomaly: g.mean.surya - g.mean.suryaApogee };
      assert.ok(d(g[key], ST.planetWithBija(en, G.meanPlaces(t)[en], all.planets[key], jd, sunG).longitude) < 1e-9, `${key} through grahas`);
      assert.ok(d(ST.planetWithBija(en, G.meanPlaces(t)[en], { mean: {}, sighrocca: {}, mandocca: {} }, jd).longitude, G.truePlaces(t)[en].longitude) < 1e-9, `${key}: a zero bīja is the text`);
      assert.ok(d(plain[key], G.truePlaces(t)[en].longitude) < 1e-9); }
  }
  const b = REC.measured.planets.bodies; assert.ok(b.shukra.after.rms * 30 < b.shukra.before.rms && b.guru.after.rms * 40 < b.guru.before.rms && b.shani.after.rms * 40 < b.shani.before.rms, 'Venus, Jupiter, Saturn within 11′'); assert.ok(b.budha.after.rms < b.budha.before.rms && b.mangala.after.rms * 3 < b.mangala.before.rms);
  for (const g of Object.keys(b)) assert.ok(b[g].after.rms <= Math.min(b[g].afterText.rms, b[g].afterNilakantha.rms) + 1e-9 && b[g].afterText.rms <= b[g].afterScales.rms + 1e-9 && b[g].afterScales.rms <= b[g].afterBija.rms + 1e-9 && b[g].afterBija.rms <= b[g].afterMeansOnly.rms + 1e-9, `${g}: each stage keeps the gain`);
  assert.ok(b.budha.after.rms < 8 && b.mangala.after.rms < 12 && b.shukra.after.rms < 8 && b.guru.after.rms < 8 && b.shani.after.rms < 8, 'every star-planet within 12′ rms over 1862-2138: ' + Object.entries(b).map(([k, v]) => `${k} ${v.after.rms.toFixed(1)}`).join(', '));
  assert.throws(() => ST.grahas(2451545, { samskara: 'kerala', measured: { planets: { pluto: {} } } }), /unknown graha/);
  assert.throws(() => ST.grahas(2451545, { samskara: 'kerala', measured: { planets: { guru: { mean: { epochDeg: NaN } } } } }), /finite/);
});

test('the joint candidates (both paramparā tiers, 2026-10-15): the record\'s scores are what the tier itself gives on the same instants; the forms\' amplitudes are the sky\'s own series term by term; the bīja are small', { skip: !HAS_ARCHIVE && 'the archived dṛk series (BEO_ARCHIVE) is not present' }, () => {
  const M = require(BEO + 'math-core.js'), wrap = (x) => ((x + 540) % 360) - 180;
  const drik = Array.from({ length: 1039 }, (_, i) => { const jd = 2401141.5 + i * 97; return { jd, rows: Object.fromEntries(M.tierGrahaRows(jd, 'drik').map((x) => [x.key, x.longitude])) }; });
  for (const tier of ['parameshvara', 'kerala']) {
    const key = ST.DEFAULT_CANDIDATES[tier], c = REC.measured.candidates[key]; assert.ok(c && c.bija && c.planets === true && c.isDefault === true, key);
    const m = ST.measuredFromRecord(REC, key); assert.ok(m.planets && m.sunMean && m.moonApogee && m.node && m.moonTermsX && m.sunTerms && m.frameRate);
    const a = c.moonFit.amplitudes;
    assert.ok(Math.abs(Math.abs(a.dvitiya) - 1.274) < 0.01 && Math.abs(a.variation - 0.658) < 0.01 && Math.abs(a.annual - 0.186) < 0.01, `${tier}: evection, variation, annual`);
    assert.ok(Math.abs(a.moonManda2 - 0.2136) < 0.01 && Math.abs(a.reduction + 0.1143) < 0.01, `${tier}: second harmonic ${a.moonManda2}, reduction ${a.reduction}`);
    for (const k of ['sunMean', 'moonMean', 'node']) assert.ok(Math.abs(c.bija[k].ratePerCentury) < 1, `${tier} ${k} bīja rate small`);
    // the tier reproduces the record's scores on the record's own every-97-days grid (the measurement is of the tier, not of a copy)
    const r = Object.fromEntries(['surya', 'candra', 'rahu', 'mangala', 'budha', 'guru', 'shukra', 'shani'].map((k) => [k, []]));
    for (const d of drik) { const g = ST.grahas(d.jd, { samskara: tier }); for (const k of Object.keys(r)) r[k].push(wrap(g[k] - d.rows[k]) * 3600); }
    for (const k of Object.keys(r)) { const rms = Math.sqrt(r[k].reduce((x, y) => x + y * y, 0) / r[k].length); assert.ok(Math.abs(rms - c.score.grid97[k].rmsArcsec) < 0.01, `${tier} ${k}: the tier ${rms.toFixed(3)}″ vs the record ${c.score.grid97[k].rmsArcsec.toFixed(3)}″`); }
    // the default tier IS the joint candidate; measured:false is the bare tier; the eclipse model runs on the measured places
    const g0 = ST.grahas(2461041.5, { samskara: tier }), g1 = ST.grahas(2461041.5, { samskara: tier, measured: m }), g2 = ST.grahas(2461041.5, { samskara: tier, measured: false });
    for (const k of ['surya', 'candra', 'rahu', 'budha', 'shani']) { assert.equal(g0[k], g1[k], `${tier} ${k}: the default is the joint candidate`); assert.notEqual(g0[k], g2[k], `${tier} ${k}: measured:false is the bare tier`); }
    const model = ST.model({ samskara: tier }), t = 1870000.3, q = ST.places(t, { samskara: tier }); assert.ok(Math.abs(model.places(t).moon - q.moon) < 1e-12 && Math.abs(model.places(t).sun - q.sun) < 1e-12, `${tier}: the eclipse model carries the measured places`);
  }
  const plain = ST.measuredFromRecord(REC, 'kerala+all'); assert.equal(plain.moonManda2, undefined); assert.equal(plain.sunMean, undefined);
  assert.equal(ST.DEFAULT_CANDIDATE, 'kerala+all+bija'); assert.equal(ST.DEFAULT_CANDIDATES.parameshvara, 'parameshvara+all+bija');
  assert.throws(() => ST.grahas(2451545, { samskara: 'kerala', measured: { sunMean: { epochDeg: 'x' } } }), /finite/);
  assert.throws(() => ST.grahas(2451545, { samskara: 'kerala', measured: { node: 3 } }), /epochDeg, ratePerCentury/);
  assert.throws(() => ST.grahas(2451545, { samskara: 'kerala', measured: { sunTerms: [{ k: [1, 2], sin: 1 }] } }), /10 integers/);
});

test('a bīja is epoch-bound: its rate is held at ±20 Julian centuries from J2000 (continuous; deep-time.test.js measured the rates as real mean-motion corrections that far), so the 100,000-year calendar never sees a linear extrapolation', () => {
  const G = require('./ss-graha.js').withSine('madhava'); assert.equal(ST.BIJA_SPAN_CENTURIES, 20);
  const means = G.meanPlaces(1870000).jupiter, bija = { form: 'text', mean: { epochDeg: 0, ratePerCentury: 1 }, sighrocca: { epochDeg: 0, ratePerCentury: 0 }, mandocca: { epochDeg: 0, ratePerCentury: 0 }, mandaScale: 0, sighraScale: 0, manda2: 0, radialOwn: 0, radialSun: 0, series: [0, 0, 0], radial: [0, 0] };
  const at = (T) => ST.planetWithBija('jupiter', means, bija, 2451545 + T * 36525).measuredMeans.mean;
  assert.equal(at(20), at(50)); assert.equal(at(-20), at(-500)); assert.notEqual(at(19), at(20)); assert.ok(Math.abs(((at(5) - at(4) + 540) % 360) - 180 - 1) < 1e-9, 'one degree a century inside the span');
  const d = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
  const far = 2451545 + 400 * 36525, g = ST.grahas(far, { samskara: 'kerala' }), h = ST.grahas(far, { samskara: 'kerala', measured: false });
  for (const k of ['surya', 'candra', 'rahu', 'budha', 'shani']) assert.ok(d(g[k], h[k]) < 30, `${k} at +400 centuries: the measured tier stays within 30° of the bare paramparā (${d(g[k], h[k]).toFixed(2)}°)`);
});

test('the latitudes and the true node: the planets\' latitudes on the heliocentric argument with the node\'s bīja and a measured series, the Moon\'s latitude with the sky\'s inclination and its series, the true node at the latitude crossings — measured, held out, and the plain tier keeps the text\'s', () => {
  for (const tier of ['parameshvara', 'kerala']) {
    const c = REC.measured.candidates[ST.DEFAULT_CANDIDATES[tier]];
    for (const [g, b] of Object.entries(c.planetBodies)) { const L = b.fit.latitude; assert.ok(L.after.holdout.rmsArcsec < L.before.holdout.rmsArcsec / 20 && L.after.holdout.rmsArcsec < 5, `${tier} ${g}: latitude ${L.before.holdout.rmsArcsec.toFixed(1)}″ → ${L.after.holdout.rmsArcsec.toFixed(2)}″ held out`); }
    assert.ok(Math.abs(c.latFit.amplitudes.moonLatScale - (5.145 / 4.5 - 1)) < 0.02, `the Moon's latitude scale ${c.latFit.amplitudes.moonLatScale} (the sky's 5.145° over the text's 4.5°)`);
    assert.ok(c.score.holdout.candraLat.rmsArcsec < 1, `${tier}: the Moon's latitude ${c.score.holdout.candraLat.rmsArcsec}″ held out`);
    assert.ok(c.nodeFit.crossingsFit > 2000 && c.nodeFit.before.rmsArcsec > 3000 && c.score.trueNode.holdout.rmsArcsec < 10, `${tier}: true node ${c.nodeFit.before.rmsArcsec} → ${c.score.trueNode.holdout.rmsArcsec}″ (the crossing method on the tier's own Moon)`);
    assert.ok(Math.abs(c.nodeFit.amplitudes.nodeTrue2SF - 1.6) < 0.1, `the principal term ${c.nodeFit.amplitudes.nodeTrue2SF} (the sky's 1.498° + 0.123° folded)`);
    const jd = 2461041.5, g = ST.grahas(jd, { samskara: tier }), h = ST.grahas(jd, { samskara: tier, measured: false }), G = require('./ss-graha.js').withSine('madhava');
    assert.notEqual(g.rahuTrue, g.rahu); assert.equal(h.rahuTrue, h.rahu); assert.equal(h.ketuTrue, h.ketu); assert.ok(Math.abs(((g.ketuTrue - g.rahuTrue + 360) % 360) - 180) < 1e-9, 'Ketu opposite the true Rāhu');
    assert.notEqual(g.latitudeDeg.candra, h.latitudeDeg.candra); assert.ok(Math.abs(h.latitudeDeg.guru * 60 - G.truePlaces(jd - MER.KALI_JD0 + MER.RECORD_MERIDIAN_DEG / 360).jupiter.latitude) < 1e-9, 'the plain tier keeps the text\'s latitude');
    const m = ST.measuredFromRecord(REC, ST.DEFAULT_CANDIDATES[tier]); assert.ok(m.moonLatScale !== undefined && m.nodeTrue2SF !== undefined && m.moonLatTerms && m.nodeTermsX && m.planets.guru.node && typeof m.planets.guru.latScale === 'number' && m.planets.guru.latTerms.length);
  }
});

test('the dṛk tier\'s own true node by the crossing method: the latitude is zero at the crossings it finds, the node is the Moon\'s longitude there, it agrees with the Kerala tier\'s measured true node to the record\'s rms, and the API serves all tiers', { skip: !HAS_ARCHIVE && 'the archived dṛk series (BEO_ARCHIVE) is not present' }, () => {
  const D = require(BEO + 'siddhanta-tier.js'), M = require(BEO + 'math-core.js'), d = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
  const diffs = [];
  for (const jd of [2451545.0, 2461041.5, 2415020.5, 2470000.25, 2440000.5, 2455000.0]) {
    const n = D.trueNode(jd); assert.ok(n && n.crossings.length === 2 && n.crossings[0].jd < jd && n.crossings[1].jd > jd && n.crossings[1].jd - n.crossings[0].jd < 15, `crossings bracket ${jd}`);
    for (const c of n.crossings) { const m = D.sunMoon(c.jd); assert.ok(Math.abs(m.moonLat) < 1e-6, `latitude zero at the crossing (${m.moonLat})`); assert.ok(d(c.node, c.kind === 'ascending' ? m.moonSid : m.moonSid + 180) < 1e-9); }
    assert.ok(n.crossings[0].kind !== n.crossings[1].kind, 'one ascending, one descending'); assert.ok(d(n.descending, n.ascending + 180) < 1e-9);
    const k = M.tierTrueNode(jd, 'kerala'), s = M.tierTrueNode(jd, 'drik'); assert.equal(s.rahu, n.ascending); diffs.push(d(k.rahu, s.rahu) * 60);
    assert.ok(d(k.rahu, k.mean) > 0.01 || jd === 2451545.0, 'the Kerala true node moves off the mean');
  }
  assert.ok(Math.max(...diffs) < 45, `Kerala vs dṛk true node within 45′ at six dates (${diffs.map((x) => x.toFixed(1)).join(', ')})`);
  const t = M.tierTrueNode(2461041.5, 'ss'); assert.equal(t.rahu, t.mean); assert.match(t.method, /mean node/);
  assert.throws(() => M.tierTrueNode(2300000, 'drik'), /served for 1850/, 'outside the span the dṛk true node is refused, as every dṛk call is (DK-1)');
});

test('the registry carries the Tantrasaṅgraha: source TS held privately (the scan is not here), five text records quoting this session\'s transcriptions line for line, the owner-statement retired, stamped', () => {
  const R = require('./corpus/parampara/registry.json');
  assert.ok(R.sources.TS && /PRIVATELY/.test(R.sources.TS.fileKind) && R.sources.TS.file === 'corpus/sources/tantrasangraha-transcriptions.md');
  assert.ok(!R.records.find((r) => r.id === 'NIL-tantrasangraha-planets'), 'the owner-statement is replaced by the text');
  const ts = R.records.filter((r) => r.source === 'TS'); assert.deepEqual(ts.map((r) => r.id), ['TS-1-40-mandocca', 'TS-2-60-four-operations', 'TS-2-68b-74-budha-shukra', 'TS-2-75-76-shukra-visesha', 'TS-YD-1003-vikshepa']);
  const file = fs.readFileSync(path.join(__dirname, 'corpus/sources/tantrasangraha-transcriptions.md'), 'utf8').split('\n');
  for (const r of ts) { assert.match(r.sha256, /^[0-9a-f]{64}$/); assert.ok(r.quote.length >= 1); assert.ok(r.tags.includes('[reading]') && r.tags.includes('[text]'));
    for (const q of r.quote) { const m = /^(.*):(\d+)$/.exec(q.from); assert.equal(m[1], 'corpus/sources/tantrasangraha-transcriptions.md'); assert.equal(file[+m[2] - 1], q.sa, `${r.id}: the quoted line stands at ${q.from}`); } }
  assert.equal(R.records.find((r) => r.id === 'TS-1-40-mandocca').value.mandoccaDegrees.sun, 78, "the Sun's apogee of the Kerala tier is the one Nīlakaṇṭha states");
  assert.ok(!fs.existsSync('editions/tantrasangraha-sarma-1977.pdf') && !fs.existsSync('corpus/sources/tantrasangraha-sarma-1977.pdf'), 'the private scan is not in the repository');
  const PA = require('./parampara.js'); assert.doesNotThrow(() => PA.load({ registry: R, samskara: require('./corpus/parampara/samskara.json') }));
});

test('the terms the paramparā never had (2026-10-15): each series of each tier lowered both the fit and the held-out residual; the tier carries exactly the record\'s terms; bad terms are refused', () => {
  assert.deepEqual(ST.X_BASIS, ['D', 'g', 'gp', 'F', 'Me', 'V', 'E', 'Ma', 'J', 'Sa']);
  for (const tier of ['parameshvara', 'kerala']) {
    const c = REC.measured.candidates[ST.DEFAULT_CANDIDATES[tier]], m = ST.measuredFromRecord(REC, ST.DEFAULT_CANDIDATES[tier]);
    for (const k of ['sunTerms', 'moonTermsX', 'moonLatTerms', 'nodeTermsX']) { const f = c.termsFit[k]; assert.ok(f.terms.length > 5 && f.after.holdout.rmsArcsec < f.before.holdout.rmsArcsec / 5, `${tier} ${k}: ${f.before.holdout.rmsArcsec.toFixed(2)}″ → ${f.after.holdout.rmsArcsec.toFixed(2)}″ held out`); assert.equal(m[k].length, f.terms.length); assert.ok(f.terms.every((t) => t.k.length === 10)); }
    assert.ok(c.termsFit.moonTermsX.after.holdout.rmsArcsec < 1, `${tier}: the Moon ${c.termsFit.moonTermsX.after.holdout.rmsArcsec}″ held out`);
    for (const [g, b] of Object.entries(c.planetBodies)) { assert.equal(m.planets[g].geoTerms.length, b.geoTerms.length); assert.equal(m.planets[g].ratioTerms.length, (b.ratioTerms || []).length); assert.equal(m.planets[g].terms.length, (b.terms || []).length);
      for (const f of ['terms', 'ratioTerms', 'geoTerms', 'latTerms']) assert.ok((b[f] || []).every((t) => t.k.length === 6), `${g} ${f}`); }
  }
  assert.throws(() => ST.grahas(2451545, { samskara: 'kerala', measured: { moonTerms: [{ k: [1, 0, 0], sin: 1 }] } }), /4 integers/);
  assert.throws(() => ST.grahas(2451545, { samskara: 'kerala', measured: { planets: { guru: { terms: [{ k: [1, 0, 0, 0, 0, 0.5], sin: 1 }] } } } }), /6 integers/);
  assert.throws(() => ST.grahas(2451545, { samskara: 'kerala', measured: { moonTerms: { k: [1, 0, 0, 0] } } }), /array/);
  assert.throws(() => ST.grahas(2451545, { samskara: 'parameshvara', measured: { sunTerms: [{ k: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0], sinT: 'x' }] } }), /finite/);
});

test('out of sample (the owner\'s audit point): every term was kept only if it also lowered the residual on the held-out grid; each body\'s held-out rms is within 1.25× its in-sample rms (+0.1″); the Kerala default validated on separate grids and by tithi ends', () => {
  for (const tier of ['parameshvara', 'kerala']) {
    const c = REC.measured.candidates[ST.DEFAULT_CANDIDATES[tier]];
    for (const [k, f] of Object.entries(c.score.fit)) assert.ok(c.score.holdout[k].rmsArcsec < 1.25 * f.rmsArcsec + 0.1, `${tier} ${k}: held out ${c.score.holdout[k].rmsArcsec.toFixed(2)}″ vs in-sample ${f.rmsArcsec.toFixed(2)}″`);
  }
  const V = require('./corpus/research/validate-oos.json'); assert.ok(V.tithiEnds.length === 3 && V.tithiEnds.every((t) => t.matched > 350 && t.keralaDefaultMinusDrikMinutes.rms < (t.label.startsWith('2026') ? 0.1 : 0.5)), 'tithi ends by root-finding within 6 s rms in 2026 and half a minute in 1810 and 2185');
  // inside the window (interleaved) every body within arcseconds; beyond it (1806-1820, 2180-2194, never fitted: the own series'
  // measurement rows) the Sun, the Moon and the inner planets stay within seconds of arc, Mars within half a minute; Jupiter and Saturn
  // drift by minutes within those 15 years (their slow inequalities, which the tier's terms carry only inside the window) [measured]
  assert.ok(V.holdoutInterleaved.sun.rms < 0.02 && V.holdoutInterleaved.moon.rms < 0.02 && V.holdoutInterleaved.el.rms < 0.03 && V.holdoutInterleaved.rahu.rms < 0.01, 'interleaved: Sun, Moon, elongation, Rāhu');
  for (const g of ['mangala', 'budha', 'guru', 'shukra', 'shani']) assert.ok(V.holdoutInterleaved[g].rms < 0.05, `interleaved ${g} ${V.holdoutInterleaved[g].rms}′`);
  for (const k of ['holdoutBefore', 'holdoutAfter']) { assert.ok(V[k].sun.rms < 0.1 && V[k].moon.rms < 0.2 && V[k].el.rms < 0.2 && V[k].rahu.rms < 0.1, `${k}`); for (const g of ['budha', 'shukra']) assert.ok(V[k][g].rms < 0.2, `${k} ${g} ${V[k][g].rms}′`); assert.ok(V[k].mangala.rms < 1, `${k} mangala ${V[k].mangala.rms}′`); for (const g of ['guru', 'shani']) assert.ok(V[k][g].rms < 4, `${k} ${g} ${V[k][g].rms}′`); }
  // the lunar eclipses 1900-2100 at Ujjain: the middle where the Moon is nearest the shadow (the measured model; the text takes the
  // opposition in longitude, minutes away) — seconds from the dṛk tier's (2026-10-16)
  assert.ok(V.eclipses.lunar.matched >= 280 && V.eclipses.lunar.keralaMinusDrikMiddleMinutes.rms < 0.1 && V.eclipses.lunar.keralaMinusDrikMiddleMinutes.max < 0.3, `lunar eclipse middles ${JSON.stringify(V.eclipses.lunar.keralaMinusDrikMiddleMinutes)}`);
  for (const tier of ['parameshvara', 'kerala']) {
    const sc = REC.measured.candidates[ST.DEFAULT_CANDIDATES[tier]].score, e = sc.edges, se = sc.servedEdges, show = (x) => JSON.stringify(Object.fromEntries(Object.entries(x).filter(([, v]) => v.rmsArcsec !== undefined).map(([k, v]) => [k, +v.rmsArcsec.toFixed(1)])));
    // the served span's ends (1850-1862, 2138-2150) lie inside the fit window now: every body within seconds of arc there
    assert.ok(se && ['surya', 'candra', 'budha', 'guru', 'shani'].every((k) => se[k].rmsArcsec < 3) && se.mangala.rmsArcsec < 5 && se.shukra.rmsArcsec < 5, `${tier}: the served span's ends ${show(se)}`);
    // the temporal holdouts beyond the fit window (1806-1820, 2180-2194): the Sun and Moon within seconds, the planets bounded
    assert.ok(e && e.surya.rmsArcsec < 3 && e.candra.rmsArcsec < 10 && e.budha.rmsArcsec < 10 && e.shukra.rmsArcsec < 10 && e.mangala.rmsArcsec < 40 && e.guru.rmsArcsec < 300 && e.shani.rmsArcsec < 300, `${tier}: the temporal holdouts ${show(e)}`);
  }
});

test('the nirayaṇa frame rate (2026-10-15): measured, a rotation of the nirayaṇa places alone (elongation, kendras and latitudes unchanged; the sāyana places follow the measured ayanāṃśa), and it stops the Kerala frame drifting against the stars', { skip: !HAS_ARCHIVE && 'the archived dṛk series (BEO_ARCHIVE) is not present' }, () => {
  const c = REC.measured.candidates['kerala+all+bija'], fr = c.frameRate;
  assert.ok(fr && Math.abs(fr.arcsecPerYear - 7.44) < 0.2, `frame rate ${fr && fr.arcsecPerYear}″/yr`);
  assert.ok(Math.abs(fr.lineResidualArcsec.holdout - fr.lineResidualArcsec.fit) < 0.5, 'the held-out grid gives the same line');
  const m = ST.measuredFromRecord(REC, 'kerala+all+bija'); assert.ok(m.frameRate && m.frameRate.ratePerCentury === fr.ratePerCentury);
  const noFrame = Object.fromEntries(Object.entries(m).filter(([k]) => k !== 'frameRate'));
  const d = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
  for (const jd of [2415020.5, 2451545.0, 2461327.5, 2488070.5]) {
    const a = ST.grahas(jd, { samskara: 'kerala', measured: m }), b = ST.grahas(jd, { samskara: 'kerala', measured: noFrame });
    const shift = fr.epochDeg + fr.ratePerCentury * (jd - 2451545) / 36525;
    for (const k of ['surya', 'candra', 'mangala', 'budha', 'guru', 'shukra', 'shani', 'rahu']) assert.ok(d(a[k] - b[k], shift) < 1e-7, `${k}: the frame adds the same ${shift}° to every nirayaṇa place at ${jd}`);
    assert.ok(d(a.candra - a.surya, b.candra - b.surya) < 1e-9, 'the elongation (tithi) is unchanged');
    assert.ok(Math.abs(a.latitudeDeg.candra - b.latitudeDeg.candra) < 1e-9, 'the latitudes are unchanged');
    assert.ok(Math.abs(ST.ayanamshaDeg(jd, { samskara: 'kerala', measured: m }) - ST.ayanamshaDeg(jd, { samskara: 'kerala', measured: noFrame })) < 1e-12, 'the measured ayanāṃśa does not depend on the frame');
  }
  // the served Kerala Sun no longer drifts against the own series' nirayaṇa Sun (year-averaged, 1900 → 2100)
  const D = require(BEO + 'siddhanta-tier.js'), w = (x) => ((x + 540) % 360) - 180;
  const avg = (y) => { let s2 = 0, n = 0; for (let i = 0; i < 365; i += 7) { const jd = 2451545 + (y - 2000) * 365.25 + i; s2 += w(ST.grahas(jd, { samskara: 'kerala' }).surya - D.grahas(jd).surya); n++; } return s2 / n; };
  const drift = (avg(2100) - avg(1900)) / 200 * 3600;
  assert.ok(Math.abs(drift) < 0.5, `Kerala nirayaṇa Sun drift ${drift.toFixed(3)}″/yr (was −7.45″/yr before the frame rate)`);
});

test("each paramparā tier's own joint measurement (2026-10-15, owner: the Moon and every graha as exact as the Sun, and the terms the paramparā never had): each default sits on the own series to arcseconds, out of sample too; the bare tier and the plain text are untouched", { skip: !HAS_ARCHIVE && 'the archived dṛk series (BEO_ARCHIVE) is not present' }, () => {
  const D = require(BEO + 'siddhanta-tier.js'), w = (x) => ((x + 540) % 360) - 180;
  const LIM = { surya: 0.7, candra: 0.6, mangala: 2, budha: 1, guru: 1, shukra: 0.8, shani: 0.8 };   // rms, arcseconds, on the record's holdout grid (2026-10-16)
  for (const tier of ['parameshvara', 'kerala']) {
    const c = REC.measured.candidates[ST.DEFAULT_CANDIDATES[tier]];
    assert.ok(c && c.isDefault && c.termsFit && c.planetBodies && c.frameRate, `${tier}: the record carries the joint candidate`);
    for (const [k, lim] of Object.entries(LIM)) assert.ok(c.score.holdout[k].rmsArcsec < lim, `${tier} ${k}: ${c.score.holdout[k].rmsArcsec}″ on the holdout`);
    assert.ok(c.score.holdout.candraLat.rmsArcsec < 0.5 && c.score.holdout.rahu.rmsArcsec < 0.1 && c.score.trueNode.holdout.rmsArcsec < 5, `${tier}: latitude, Rāhu, true node ${c.score.trueNode.holdout.rmsArcsec}″`);
    assert.ok(c.deltaT && c.deltaT.seconds.length > 900 && c.trueNodeByCrossing === true && c.termHoldCenturies > 0 && c.elements && c.elements.L_Ur && c.secular && c.secular.moon, `${tier}: dynamical time, the crossing node, the term hold, the own series' elements and slow parts`);
    assert.ok(c.ayanamshaModel && c.ayanamshaModel.fit.holdout.rmsArcsec < 0.5 && c.ayanamshaModel.terms.length > 3 && c.ayanamshaModel.continue === 'linear', `${tier}: the measured ayanāṃśa (precession and nutation) ${c.ayanamshaModel && c.ayanamshaModel.fit.holdout.rmsArcsec}″ held out`);
    assert.ok(c.obliquity && c.obliquity.fit.holdout.rmsArcsec < 0.2 && c.obliquity.continue === 'hold', `${tier}: the measured true obliquity ${c.obliquity && c.obliquity.fit.holdout.rmsArcsec}″ held out`);
    assert.ok(c.rotation && c.rotation.fit.holdout.rmsArcsec < 0.2 && c.rotation.continue === 'hold', `${tier}: the measured meridian correction (the own series' sidereal time against the text's meridian) ${c.rotation && c.rotation.fit.holdout.rmsArcsec}″ held out, held beyond its window`);
    assert.ok(c.timeScale && c.timeScale.leaps.length >= 28 && c.timeScale.ut1tai.values.length > 1500 && c.deltaT.stepYears === 1, `${tier}: the civil time scale (leap seconds, UT1) and the annual ΔT`);
    const MC = require(BEO + 'math-core.js');
    for (const jd of [2410000.6, 2440000.2, 2465000.8]) {                                   // the sāyana frame: the tier's places + its ayanāṃśa against the own series' true equinox
      const g = ST.grahas(jd, { samskara: tier }), A = ST.ayanamshaDeg(jd, { samskara: tier }), ayD = MC.tierAyanamsha(jd, 'drik').deg, rows = Object.fromEntries(MC.tierGrahaRows(jd, 'drik').map((x) => [x.key, x.longitude]));
      for (const k of ['surya', 'candra']) assert.ok(Math.abs(w((g[k] + A) - (rows[k] + ayD))) * 3600 < 12, `${tier} ${k} sāyana at ${jd}: ${(w((g[k] + A) - (rows[k] + ayD)) * 3600).toFixed(2)}″`);
    }
    for (const jd of [2405000.3, 2430000.7, 2451545.1, 2461327.5, 2475000.9]) {          // fresh instants, in neither grid: the served tier itself
      const g = ST.grahas(jd, { samskara: tier }), d = D.grahas(jd);
      for (const [k, lim] of Object.entries(LIM)) assert.ok(Math.abs(w(g[k] - d[k])) * 3600 < lim * 6, `${tier} ${k} at ${jd}: ${(w(g[k] - d[k]) * 3600).toFixed(2)}″`);
    }
  }
  const bare = { samskara: 'parameshvara', measured: false }, jd = 2461327.5;
  const bareMoon = Array.from({ length: 20 }, (_, i) => { const j = 2415020.5 + i * 3650.3; return w(ST.grahas(j, bare).candra - D.grahas(j).candra); });
  assert.ok(Math.sqrt(bareMoon.reduce((x, y) => x + y * y, 0) / 20) > 0.5, 'the bare tier stays the saṃskāra alone (its Moon about a degree off)');
  assert.match(ST.label({ samskara: 'parameshvara' }).label, /joint measurement/); assert.doesNotMatch(ST.label(bare).label, /measure/);
  assert.ok(Math.abs(w(ST.grahas(jd, { samskara: null }).surya - D.grahas(jd).surya)) > 0.2, 'the plain text stays the text');
});

test('the own series is read outside 1850-2150 only by the offline measurement (SiddhantaTier.measurementRows): no page or served module calls it', { skip: !HAS_ARCHIVE && 'the archived dṛk series (BEO_ARCHIVE) is not present' }, () => {
  const files = fs.readdirSync(__dirname).filter((f) => /\.(js|html)$/.test(f) && !/\.test\.js$/.test(f) && f !== 'siddhanta-tier.js' && f !== 'parampara-record.js');
  for (const f of files) assert.ok(!fs.readFileSync(path.join(__dirname, f), 'utf8').includes('measurementRows'), `${f} must not read the own series outside its served span`);
  const SDT = require(BEO + 'siddhanta-tier.js'), M = require(BEO + 'math-core.js'), jd = 2451545.3, a = SDT.measurementRows(jd), b = M.tierGrahaRows(jd, 'drik');
  for (const r of b) assert.equal(a.sid[r.key], r.longitude, `${r.key}: the same rows as the served tier inside the span`);
  assert.equal(SDT.measurementRows(2451545 + (1800 - 2000) * 365.25), null); assert.equal(SDT.measurementRows(2451545 + (2200 - 2000) * 365.25), null);
});

test('the two paramparā defaults, each measured against the same own series, serve the same places (2026-10-16: said so in their labels); their bare tiers keep the paramparās apart', { skip: !HAS_ARCHIVE && 'the archived dṛk series (BEO_ARCHIVE) is not present' }, () => {
  const w = (x) => Math.abs(((x + 540) % 360) - 180) * 3600; let worst = 0, bare = 0;
  for (let jd = 2396760.5; jd < 2501950; jd += 1009.7) {
    const a = ST.grahas(jd, { samskara: 'parameshvara' }), b = ST.grahas(jd, { samskara: 'kerala' }), a0 = ST.grahas(jd, { samskara: 'parameshvara', measured: false }), b0 = ST.grahas(jd, { samskara: 'kerala', measured: false });
    for (const k of ['surya', 'candra', 'mangala', 'budha', 'guru', 'shukra', 'shani', 'rahu']) { worst = Math.max(worst, w(a[k] - b[k])); }
    bare = Math.max(bare, w(a0.candra - b0.candra));
  }
  assert.ok(worst < 0.01, `the measured defaults differ by ${worst}″`);
  assert.ok(bare > 60, `the bare paramparās differ (the Moon by ${bare.toFixed(0)}″ at most)`);
  const M = require(BEO + 'math-core.js');
  for (const id of ['ss+parameshvara', 'kerala']) assert.match(M.TIERS[id].engine, /serve the same places to 10⁻⁶″/);
});

test('what the paramparā missed, found by measurement (2026-10-16): the Earth circles the Earth–Moon centre — each planet\'s measured offset is the Moon\'s mass ÷ both × its distance ÷ the planet\'s orbit; the Sun carries terms on the own elements (Uranus, Neptune among them); the clock, the rotation and the obliquity are the own series\'', () => {
  const MU_RM = 0.0121505856 * 384400 / 149597870.7;                     // the Earth's offset from the Earth–Moon centre, AU (the mass ratio × the mean distance)
  const A = { mangala: 1.5237, guru: 5.2026, shani: 9.5549, shukra: 1, budha: 1 };   // the śīghra deferent: the planet's orbit (outer), the Earth's (inner), AU
  for (const tier of ['parameshvara', 'kerala']) {
    const c = REC.measured.candidates[ST.DEFAULT_CANDIDATES[tier]];
    for (const g of ['mangala', 'guru', 'shani', 'shukra']) { const want = MU_RM / A[g] * 206264.806, got = c.planetBodies[g].moonPull * 3600;
      assert.ok(Math.abs(got - want) / want < 0.05, `${tier} ${g}: the measured offset ${got.toFixed(2)}″ against the physics' ${want.toFixed(2)}″`); }
    assert.ok(c.termsFit.sunTermsLP.terms.length > 10 && c.termsFit.sunTermsLP.terms.some((t) => t.k[6] !== 0 || t.k[7] !== 0), `${tier}: the Sun carries terms on the own series' elements, Uranus and Neptune among them`);
    assert.ok(c.score.lagna.rmsArcsec < 0.05 && c.score.madhyaLagna.rmsArcsec < 0.05, `${tier}: the lagna ${c.score.lagna.rmsArcsec}″ and the madhya-lagna ${c.score.madhyaLagna.rmsArcsec}″ against the own series`);
  }
});

test('the measured defaults\' eclipses as the sky gives them (2026-10-16), computed live: the lunar middle at the least distance from the shadow, the solar eclipse seen from the site — middles and contacts within seconds of the dṛk tier; deep in time the search still finds the model\'s eclipse', { skip: !HAS_ARCHIVE && 'the archived dṛk series (BEO_ARCHIVE) is not present' }, () => {
  const M = require(BEO + 'math-core.js'), at = [MER.UJJAYINI_LAT_DEG, MER.MERIDIAN_DEG], min = (a, b) => Math.abs(a - b) * 1440;
  for (const tier of ['ss+parameshvara', 'kerala']) {
    // the lunar eclipses of 2026-03-03 and 2026-08-28
    const D = M.tierEclipses(2461090, 2461290, at[0], at[1], 'drik').list.filter((e) => e.kind === 'lunar' && !e.penumbral), K = M.tierEclipses(2461090, 2461290, at[0], at[1], tier).list.filter((e) => e.kind === 'lunar');
    assert.equal(D.length, 2);
    for (const d of D) { const k = K.find((x) => Math.abs(x.middleJd - d.middleJd) < 0.1); assert.ok(k && min(k.middleJd, d.middleJd) < 0.2, `${tier} lunar ${d.middleJd}: ${k && min(k.middleJd, d.middleJd)} min`); assert.match(k.method, /least distance/); }
    // the total solar eclipse of 2009-07-22, total at Ujjain
    const ds = M.tierEclipses(2455020, 2455050, at[0], at[1], 'drik').list.find((e) => e.kind === 'solar'), ks = M.tierEclipses(2455020, 2455050, at[0], at[1], tier).list.find((e) => e.kind === 'solar');
    assert.ok(ds && ks && ks.seenAtSite && ks.total, `${tier}: the 2009 solar eclipse seen and total at Ujjain`);
    const c = ds.local.contacts;
    assert.ok(min(ks.middleJd, ds.middleJd) < 0.5, `${tier} solar middle ${min(ks.middleJd, ds.middleJd)} min`);
    for (const [ours, sky] of [['sparsha', 'C1'], ['nimilana', 'C2'], ['unmilana', 'C3'], ['moksha', 'C4']]) assert.ok(min(ks.contactsJd[ours], c[sky].jdUT) < 0.5, `${tier} ${ours}: ${min(ks.contactsJd[ours], c[sky].jdUT)} min from ${sky}`);
    assert.match(ks.method, /seen from the site/);
  }
  // in deep time the plain text's middle drifts hours from the model's eclipse: the search starts at the model's own conjunction
  const ST2 = require('./ss-tier.js'), deep = ST2.eclipsesNear(1356082.5134, { latitude: MER.UJJAYINI_LAT_DEG, longitude: MER.MERIDIAN_DEG }, 3, { samskara: 'kerala' }).filter((e) => e.kind === 'solar');
  assert.ok(deep.length === 1 && deep[0].magnitude > 0.2, 'the Kerala model\'s solar eclipse near −1500 is found');
});

test('the research ledger quotes its figures verbatim: every quoted line sits at its cited file:line (2026-10-16)', () => {
  const fs = require('node:fs'), D = JSON.parse(fs.readFileSync(path.join(__dirname, 'corpus/research/derivations.json'), 'utf8')); let n = 0;
  for (const [ei, e] of D.entries.entries()) for (const f of Array.isArray(e.figures) ? e.figures : []) {
    const m = /^([\w./-]+\.(?:js|cjs|json|mjs|md)):(\d+)$/.exec(f.where || ''); if (!m || !f.verbatim) continue;
    const line = fs.readFileSync(path.join(__dirname, m[1]), 'utf8').split('\n')[Number(m[2]) - 1] || ''; n++;
    assert.ok(line.includes(f.verbatim.split('\n')[0]), `entry ${ei} (${e.id}): ${f.where} no longer reads ${f.verbatim.slice(0, 60)}`);
  }
  assert.ok(n > 30, `${n} quoted figures checked`);
});

