// BEO_ARCHIVE=<extraction of 8175e8b> node tantra/patha/validate-oos.cjs [--write] — the Kerala default measured OUT OF SAMPLE (the owner's audit point, 2026-10-12): never on the samples the fit used.
// The fit (scripts/text-tier-measure.cjs) used a golden-ratio grid of instants over 1820-2180 (the record's generatedBy names its size).
// (1) a grid of instants the fit never used, inside its window (every 97 d, 1862-2138), (2) temporal holdouts beyond the fit window
// (1806-1820 and 2180-2194) against the own series' measurement rows (siddhanta-tier.js measurementRows: the dṛk tier does not serve
// those years), (3) actual tithi-end instants by root-finding on each tier (every tithi of 2026, 1810 and 2185), compared instant for
// instant; also the planets on the holdout grids; (4) the eclipses 1900-2100.
const path = require('path'), ROOT = path.join(__dirname, '..', '..', 'yantra', 'patha');   // the text tier (as text-tier-measure.cjs and refreeze-text-tier.cjs find it)
const M = require(require('../_roots.js').BEO + 'math-core.js'), ST = require(path.join(ROOT, 'ss-tier.js')), SDT = require(require('../_roots.js').BEO + 'siddhanta-tier.js');   // math-core and the dṛk tier: the archived checkout (BEO_ARCHIVE)
const REC = require(path.join(ROOT, 'corpus', 'research', 'parampara-apply.json')).measured.candidates[ST.DEFAULT_CANDIDATES.kerala];
// the reference at a civil instant: the dṛk tier inside its span, the own series' measurement rows beyond it (identical inside, verified)
const refAt = (jd) => { const r = SDT.measurementRows(jd); if (r) return { R: Object.fromEntries(Object.keys(r.sid).map((k) => [k, { longitude: r.sid[k], latitudeDeg: r.lat[k] }])), ayD: r.ayD };
  return { R: Object.fromEntries(M.tierGrahaRows(jd, 'drik').map((x) => [x.key, x])), ayD: M.tierAyanamsha(jd, 'drik').deg }; };
const mod = (a, m) => ((a % m) + m) % m, wrap = (d) => mod(d + 180, 360) - 180, tOf = (jd) => jd - require('../../yantra/meridian.js').KALI_JD0 + require('../../yantra/meridian.js').RECORD_MERIDIAN_DEG / 360;   // the measurement's own day (rule A)
const stat = (a) => ({ n: a.length, mean: +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(3), rms: +Math.sqrt(a.reduce((x, y) => x + y * y, 0) / a.length).toFixed(3), max: +Math.max(...a.map(Math.abs)).toFixed(2) });
const KER = ST.correction('kerala');
function residuals(jds, opts) {
  const r = { sun: [], moon: [], el: [], rahu: [], mangala: [], budha: [], guru: [], shukra: [], shani: [], moonLat: [] };
  for (const jd of jds) { const { R, ayD } = refAt(jd), g = ST.grahas(jd, { samskara: 'kerala', ...opts }), ayK = ST.ayanamshaDeg(jd, { samskara: 'kerala', ...opts });   /* the tier's own ayanāṃśa */
    r.sun.push(wrap(g.surya + ayK - R.surya.longitude - ayD) * 60); r.moon.push(wrap(g.candra + ayK - R.candra.longitude - ayD) * 60); r.el.push(wrap((g.candra - g.surya) - (R.candra.longitude - R.surya.longitude)) * 60);
    r.rahu.push(wrap(g.rahu + ayK - R.rahu.longitude - ayD) * 60); r.moonLat.push((g.latitudeDeg.candra - R.candra.latitudeDeg) * 60);
    for (const k of ['mangala', 'budha', 'guru', 'shukra', 'shani']) r[k].push(wrap(g[k] - R[k].longitude) * 60); }
  return Object.fromEntries(Object.entries(r).map(([k, v]) => [k, stat(v)]));
}
const grid = (from, step, n) => Array.from({ length: n }, (_, i) => from + i * step);
if (require.main === module) {
const out = { frame: 'arcminutes; Sun/Moon/Rāhu tropical (each tier its own ayanāṃśa), planets sidereal, Moon latitude; candidate minus the own series (the dṛk tier inside 1850-2150, its measurement rows beyond)',
  fitGrid: `a golden-ratio grid over 1820-2180 (${REC.generatedBy}); the dṛk tier serves 1850-2150` };
out.holdoutInterleaved = { grid: 'JD 2401190 + 97 d × 1038 (1862-2138): instants the fit never used, inside its window', ...residuals(grid(2401190, 97, 1038), {}) };
out.holdoutBefore = { grid: '1806-1820 every 7 d (before the fit window, never fitted; the own series\' measurement rows)', ...residuals(grid(2380688.5, 7, 730), {}) };
out.holdoutAfter = { grid: '2180-2194 every 7 d (after the fit window, never fitted; the own series\' measurement rows)', ...residuals(grid(2517290.5, 7, 730), {}) };
out.plainTierOnHoldout = { grid: 'the interleaved grid, the bare paramparā (measured: false)', ...residuals(grid(2401190, 97, 1038), { measured: false }) };
// tithi ends: root-find the instant the elongation crosses each multiple of 12° on each tier, by bisection on a 1 h scan
function tithiEnds(fromJd, days, elongOf) {
  const ends = []; let prev = elongOf(fromJd), t = fromJd;
  for (let h = 1; h <= days * 24; h++) { const jd = fromJd + h / 24, e = elongOf(jd);
    if (Math.floor(e / 12) !== Math.floor(prev / 12) && !(prev > 350 && e < 10)) { let lo = jd - 1 / 24, hi = jd, k = Math.floor(e / 12) * 12; if (k === 0) k = 360;
      for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; const em = elongOf(m); (em < k && !(k === 360 && em < 10)) || (k === 360 && em > 350) ? (lo = m) : (hi = m); }
      ends.push({ k: k % 360, jd: (lo + hi) / 2 }); }
    prev = e; }
  return ends;
}
function compareTithi(fromJd, days, label) {
  const dr = tithiEnds(fromJd, days, (jd) => { const { R } = refAt(jd); return mod(R.candra.longitude - R.surya.longitude, 360); });
  const kr = tithiEnds(fromJd, days, (jd) => { const g = ST.grahas(jd, { samskara: 'kerala' }); return mod(g.candra - g.surya, 360); });
  const pl = tithiEnds(fromJd, days, (jd) => { const g = ST.grahas(jd, { samskara: 'kerala', measured: false }); return mod(g.candra - g.surya, 360); });
  const pair = (a, b) => { const d = []; for (const x of a) { const y = b.find((z) => z.k === x.k && Math.abs(z.jd - x.jd) < 2); if (y) d.push((y.jd - x.jd) * 1440); } return d; };
  const dk = pair(dr, kr), dp = pair(dr, pl);
  return { label, tithiEndsFound: dr.length, matched: dk.length, keralaDefaultMinusDrikMinutes: stat(dk), plainParamparaMinusDrikMinutes: stat(dp) };
}
out.tithiEnds = [compareTithi(2461041.5, 365, '2026 (inside the fit window, instants the fit never used)'), compareTithi(2382148.5, 365, '1810 (before the fit window)'), compareTithi(2519373.5, 365, '2185 (after it)')];
// eclipses: the Kerala default's eclipse search (the measured places on the saṃskāra model) against the dṛk tier's, 1900-2100, at Ujjain —
// lunar eclipses matched by middle instant within 0.1 d (times in minutes, magnitudes as such); solar ones where both tiers list them as seen at the site
function compareEclipses(fromJd, toJd) {
  const site = [require('../../yantra/meridian.js').UJJAYINI_LAT_DEG, require('../../yantra/meridian.js').MERIDIAN_DEG], win = 3600, lists = { kerala: [], drik: [] };   // the site (meridian.js)
  for (let a = fromJd; a < toJd; a += win) for (const t of ['kerala', 'drik']) lists[t].push(...M.tierEclipses(a, Math.min(a + win, toJd), site[0], site[1], t).list);
  const uniq = (L) => L.filter((e, i) => !L.slice(0, i).some((f) => f.kind === e.kind && Math.abs(f.middleJd - e.middleJd) < 0.01));
  const K = uniq(lists.kerala), D = uniq(lists.drik);
  const lunarD = D.filter((e) => e.kind === 'lunar' && !e.penumbral), lunarK = K.filter((e) => e.kind === 'lunar');
  const dt = [], dmag = [], unmatched = [];
  for (const d of lunarD) { const k = lunarK.find((x) => Math.abs(x.middleJd - d.middleJd) < 0.1); if (!k) { unmatched.push(d.middleJd); continue; } dt.push((k.middleJd - d.middleJd) * 1440); if (d.magnitude !== null && k.magnitude !== null) dmag.push(k.magnitude - d.magnitude); }
  const solarD = D.filter((e) => e.kind === 'solar' && e.seenAtSite), solarK = K.filter((e) => e.kind === 'solar');
  const st = [], sMissing = [];
  for (const d of solarD) { const k = solarK.find((x) => Math.abs(x.middleJd - d.middleJd) < 0.1); if (!k) { sMissing.push(d.middleJd); continue; } st.push((k.middleJd - d.middleJd) * 1440); }
  return { span: `${fromJd}-${toJd} at Ujjain`, lunar: { drikUmbral: lunarD.length, keralaListed: lunarK.length, matched: dt.length, keralaMinusDrikMiddleMinutes: stat(dt), magnitudeDifference: stat(dmag), unmatchedDrikMiddles: unmatched.slice(0, 10) },
    solar: { drikSeenAtSite: solarD.length, keralaListed: solarK.length, matched: st.length, keralaMinusDrikMiddleMinutes: st.length ? stat(st) : null, drikSeenNotInKerala: sMissing.slice(0, 20) },
    note: 'the Kerala default\'s lunar middle is the Moon\'s least distance from the shadow on its measured places, its lunar magnitude the text\'s shadow (SS 4.4-4.11) — the shadow itself is not measured; the solar eclipses are the measured places seen from the site (topocentric, the measured meridian and obliquity, the discs from the same distances), the seen rule the text\'s (6.13: 3′ covered, the Sun above the horizon)' };
}
out.eclipses = compareEclipses(2415020.5, 2488069.5);
console.log(JSON.stringify(out, null, 1));
if (process.argv.includes('--write')) { require('fs').writeFileSync(path.join(ROOT, 'corpus', 'research', 'validate-oos.json'), JSON.stringify(out, null, 1) + '\n'); console.log('wrote corpus/research/validate-oos.json'); }
}
