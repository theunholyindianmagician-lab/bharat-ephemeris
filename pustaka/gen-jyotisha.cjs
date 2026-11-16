// gen-jyotisha.cjs — Khaṇḍa IV of edition 2, chapters 23–30 (jyotiṣa-mapana: dṛṣṭi, bhāva, avasthā, bala, varga, daśā, Jaimini /
// Tājika / special lagnas / upagrahas / yogas / sahams, gocara). Every number in parts/10m…10u and data/drishti-2026.json is
// produced here (run: node gen-jyotisha.cjs). Five codebases, each at its commit, each computing its own default chart for the
// same moment and place:
//   bharat-ephemeris-offline (math-core.js, in this process), the Pūrṇāṅka engine — since 2026-10-30 the one engine, bharat-ephemeris
//   (yantra/: its orchestrator and modules; yantra/patha: dasha.js, kalachakra.js, the BPHS corpus; in this process; its day on the D13
//   meridian and the site from yantra/meridian.js), sphuta (harvest-jyotisha/sphuta.mts, its own node), vedic-ghadi
//   (harvest-jyotisha/ghadi.py, its own interpreter, isolated), bharat-ephemeris-web (harvest-jyotisha/web.ts, its own vite-node).
// Every file read is checked unmodified against its commit first; sphuta and vedic-ghadi, whose working trees carry uncommitted
// files, are run on an export of their commit (git archive, into a temporary folder); nothing is written outside this folder.
const path = require('path'), fs = require('fs'), crypto = require('crypto'), { execFileSync } = require('child_process');
const sha12 = (f) => require('crypto').createHash('sha256').update(require('fs').readFileSync(f)).digest('hex').slice(0, 12);

const ENGR = path.resolve(__dirname, '..') + '/', R = ENGR + 'yantra/patha/', MER = require('../yantra/meridian.js');   // the one engine; its text tier
const findRepo = (rel) => [P + rel, P + '01_KHAGOLA_CORE_ENGINES/' + rel, P + '03_BHARAT_EPHEMERIS_WEB_APP/' + rel].find((d) => fs.existsSync(d)) || (P + rel);
const REPO = { beo: findRepo('bharat-ephemeris-offline/'), ssp: ENGR + 'yantra/', sphuta: findRepo('sphuta/'), ghadi: findRepo('vedic-ghadi/'), web: findRepo('bharat-ephemeris-web/') };
const OUT = path.join(__dirname, 'parts'), DATA = path.join(__dirname, 'data');
const git = (repo, ...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 });
const headOf = (repo) => { const [h, d] = git(repo, 'log', '-1', '--format=%h %cs').trim().split(' '); return { h, d }; };
const H = Object.fromEntries(Object.entries(REPO).map(([k, r]) => [k, headOf(r)]));
const atHead = (repo, file) => git(repo, 'show', `HEAD:./${file}`);
// a repository's commit, exported to a temporary folder (node_modules and a venv linked): a run there is a run at the commit
const exportHead = (repo) => { const d = fs.mkdtempSync('/tmp/gen-jyotisha-head-'); execFileSync('sh', ['-c', `git -C "${repo}" archive HEAD | tar -x -C "${d}"`]);
  for (const l of ['node_modules', 'backend/.venv']) if (fs.existsSync(repo + l) && !fs.existsSync(path.join(d, l))) fs.symlinkSync(repo + l, path.join(d, l)); return d + '/'; };
const clean = (repo, files) => { const d = git(repo, 'status', '--porcelain', '--', ...files).trim(); if (d) throw new Error(`gen-jyotisha: ${repo} differs from its commit:\n${d}`); };
clean(REPO.beo, ['math-core.js', 'siddhanta-tier.js']);
clean(R, ['dasha.js', 'kalachakra.js', 'panchanga.js', 'kala-dvara.js', 'ss-tier.js', 'corpus/bphs/canon.json']);
clean(REPO.ssp, ['omni-cosmic-orchestrator.js', 'bija-samskara.js', 'bija-patra.json', 'udaya-bija.js', 'udaya-bija.json', 'parashara-shadbala.js', 'parashara-hora-vargas.js',
  'parashara-dasha-engine.js', 'purnanka-bhava-guna-engine.js', 'purnanka-gochar-transits.js', 'spanda-lattice.js', 'madhava-ganita.js', 'meridian.js']);
const SPHX = exportHead(REPO.sphuta), GHX = exportHead(REPO.ghadi);   // sphuta and vedic-ghadi at their commits
clean(REPO.web, ['lib/chart.ts', 'lib/shadbala.ts', 'lib/avastha.ts', 'lib/ashtakavarga.ts', 'lib/varga.ts', 'lib/varga-d144.ts', 'lib/varga-d150.ts', 'lib/dasha.ts', 'lib/dasha-catalog.ts',
  'lib/tajika.ts', 'lib/jaimini.ts', 'lib/yogas.ts', 'lib/dosha.ts', 'lib/karakas.ts', 'lib/arudha.ts', 'lib/bharat-substrate', 'lib/substrate.ts']);

// ── the moments ───────────────────────────────────────────────────────────────────────────────────────────────────────
const SITE = { lat: MER.UJJAYINI_LAT_DEG, lon: MER.MERIDIAN_DEG, tz: 5.5, name: 'Ujjayinī' };   // the Mahākāleśvara jyotirliṅga (yantra/meridian.js)
const MOMENTS = [[2026, 10, 24, 5, 30], [2026, 1, 1, 5, 30], [2026, 6, 21, 5, 30]];   // the worked chart, and two more for parity
const DAILY = []; for (let d = new Date(Date.UTC(2026, 0, 1)); d.getUTCFullYear() === 2026; d.setUTCDate(d.getUTCDate() + 1)) DAILY.push([d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]);
const jdOf = ([y, m, d, h = 5, mi = 30]) => Date.UTC(y, m - 1, d, h, mi) / 864e5 + 2440587.5 - SITE.tz / 24;
const W = MOMENTS[0], JDW = jdOf(W);

// ── the three harvests, each in its own process ───────────────────────────────────────────────────────────────────────
const tmp = fs.mkdtempSync('/tmp/gen-jyotisha-'), inFile = path.join(tmp, 'in.json');
fs.writeFileSync(inFile, JSON.stringify({ site: SITE, moments: MOMENTS, daily: DAILY }));
const HV = path.join(__dirname, 'harvest-jyotisha');
const run = (cmd, args, cwd) => JSON.parse(execFileSync(cmd, args, { cwd, encoding: 'utf8', maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'ignore'] }));
const run2 = (cmd, args, cwd, env) => JSON.parse(execFileSync(cmd, args, { cwd, env: { ...process.env, ...env }, encoding: 'utf8', maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'ignore'] }));
const SP = run2('node', ['--experimental-strip-types', path.join(HV, 'sphuta.mts'), inFile], SPHX, { SPHUTA_ROOT: SPHX });
const GH = run2(REPO.ghadi + 'backend/.venv/bin/python', ['-I', path.join(HV, 'ghadi.py'), inFile], tmp, { GHADI_ROOT: GHX });
// the site's own vite-node, with a config of this generator's that only maps the site's "@/" import alias to its root
fs.writeFileSync(path.join(tmp, 'vite.config.mjs'), `export default { resolve: { alias: { '@': ${JSON.stringify(REPO.web.replace(/\/$/, ''))} } } };\n`);
const WB = run(REPO.web + 'node_modules/.bin/vite-node', ['--config', path.join(tmp, 'vite.config.mjs'), path.join(HV, 'web.ts'), inFile], REPO.web);
fs.rmSync(tmp, { recursive: true }); for (const d of [SPHX, GHX]) fs.rmSync(d, { recursive: true, force: true });

// ── in this process: bharat-ephemeris-offline and the Pūrṇāṅka engine ────────────────────────────────────────────────
const M = require(REPO.beo + 'math-core.js'), DA = require(R + 'dasha.js'), KC = require(R + 'kalachakra.js');
const SSP = REPO.ssp, O = require(SSP + 'omni-cosmic-orchestrator.js'), SL = require(SSP + 'spanda-lattice.js'), BM = require(SSP + 'bija-samskara.js');
const PS = require(SSP + 'parashara-shadbala.js'), HV24 = require(SSP + 'parashara-hora-vargas.js'), PD = require(SSP + 'parashara-dasha-engine.js');
const BG = require(SSP + 'purnanka-bhava-guna-engine.js'), GO = require(SSP + 'purnanka-gochar-transits.js');
const sspAt = (mo) => { const t = MER.daysOfJd(jdOf(mo)), A = Math.floor(t), f = t - A;   // the engine's civil day (D13); the bīja doors carry it to their records
  return O.evaluateOmniCosmicSystem({ ahargana: A, subDaySpanda: (BigInt(Math.round(f * 1e9)) * SL.N_SPANDAS / 1000000000n).toString(), latitudeDeg: SITE.lat, longitudeDeg: SITE.lon }); };
const SS = MOMENTS.map(sspAt);
const beoAt = (mo) => { const jd = jdOf(mo), rows = M.tierGrahaRows(jd, 'drik'), bm = M.bhavaModel(jd, SITE.lat, SITE.lon, 'drik');
  return { jd, rows, bm, lagna: bm.lagna, rowsSS: M.tierGrahaRows(jd, 'ss+parameshvara'), bmSS: M.bhavaModel(jd, SITE.lat, SITE.lon, 'ss+parameshvara') }; };
const BE = MOMENTS.map(beoAt);

// ── names, units and formatting ──────────────────────────────────────────────────────────────────────────────────────
const G9 = ['surya', 'candra', 'mangala', 'budha', 'guru', 'shukra', 'shani', 'rahu', 'ketu'], G7 = G9.slice(0, 7);
const NM = { surya: 'Sūrya', candra: 'Candra', mangala: 'Maṅgala', budha: 'Budha', guru: 'Guru', shukra: 'Śukra', shani: 'Śani', rahu: 'Rāhu', ketu: 'Ketu', lagna: 'Lagna' };
const EN = { surya: 'Sun', candra: 'Moon', mangala: 'Mars', budha: 'Mercury', guru: 'Jupiter', shukra: 'Venus', shani: 'Saturn', rahu: 'Rahu', ketu: 'Ketu', lagna: 'Lagna' };
const FROM_EN = Object.fromEntries(Object.entries(EN).map(([k, v]) => [v, k]));
const WEBK = { surya: 'Sūrya', candra: 'Candra', mangala: 'Maṅgala', budha: 'Budha', guru: 'Guru', shukra: 'Śukra', shani: 'Śani', rahu: 'Rāhu', ketu: 'Ketu' };
const FROM_WEB = Object.fromEntries(Object.entries(WEBK).map(([k, v]) => [v, k]));
const SSPK = { surya: 'Sun', candra: 'Moon', mangala: 'Mars', budha: 'Mercury', guru: 'Jupiter', shukra: 'Venus', shani: 'Saturn', rahu: 'Rahu' };
const RASHI = ['Meṣa', 'Vṛṣabha', 'Mithuna', 'Karka', 'Siṃha', 'Kanyā', 'Tulā', 'Vṛścika', 'Dhanu', 'Makara', 'Kumbha', 'Mīna'];
const RA3 = ['Meṣ', 'Vṛṣ', 'Mit', 'Kar', 'Siṃ', 'Kan', 'Tul', 'Vṛś', 'Dha', 'Mak', 'Kum', 'Mīn'];
const NAK = ['Aśvinī', 'Bharaṇī', 'Kṛttikā', 'Rohiṇī', 'Mṛgaśiras', 'Ārdrā', 'Punarvasu', 'Puṣya', 'Āśleṣā', 'Maghā', 'Pūrva-Phalgunī', 'Uttara-Phalgunī', 'Hasta', 'Citrā',
  'Svātī', 'Viśākhā', 'Anurādhā', 'Jyeṣṭhā', 'Mūla', 'Pūrvāṣāḍhā', 'Uttarāṣāḍhā', 'Śravaṇa', 'Dhaniṣṭhā', 'Śatabhiṣaj', 'Pūrva-Bhādrapadā', 'Uttara-Bhādrapadā', 'Revatī'];
const mod = (x, m = 360) => ((x % m) + m) % m;
const wrap = (x) => { const y = mod(x); return y > 180 ? y - 360 : y; };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const dms = (x) => { const a = mod(x), r = Math.floor(a / 30), d = a - 30 * r; let D = Math.floor(d), Mi = Math.round((d - D) * 60); if (Mi === 60) { D++; Mi = 0; } return `${RA3[r]} ${String(D).padStart(2, '0')}°${String(Mi).padStart(2, '0')}′`; };
const f2 = (x) => (x == null || !Number.isFinite(+x) ? '—' : (+x).toFixed(2)), f1 = (x) => (x == null || !Number.isFinite(+x) ? '—' : (+x).toFixed(1)), f3 = (x) => (x == null ? '—' : (+x).toFixed(3));
const sec = (x) => { const v = x * 3600; return (Math.abs(v) < 0.005 ? 0 : v).toFixed(2); };   // signed arcseconds
const istOf = (jd) => new Date((jd - 2440587.5) * 864e5 + SITE.tz * 36e5).toISOString().replace('T', ' ').slice(0, 16);
const isoIst = (iso) => istOf(new Date(iso).getTime() / 864e5 + 2440587.5);
const ymd = ([y, m, d]) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const C = { beo: `BEO ${H.beo.h}`, ssp: `SSP (bharat-ephemeris) ${H.ssp.h}`, sphuta: `sphuta ${H.sphuta.h}`, ghadi: `vedic-ghadi ${H.ghadi.h}`, web: `bharat-ephemeris-web ${H.web.h}` };
const src = (what, commit) => `<span class="src">source: ${what} · ${commit}</span>`;
const table = (cap, head, rows, cls = 'small') => `<table class="${cls}"><caption>${cap}</caption><thead><tr>${head.map((h) => (h.startsWith('#') ? `<th class="n">${h.slice(1)}</th>` : `<th>${h}</th>`)).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
const tr = (cells, cls = '') => `<tr${cls ? ` class="${cls}"` : ''}>${cells.map((c) => (c && typeof c === 'object' ? `<td class="${c.c}">${c.v}</td>` : `<td>${c}</td>`)).join('')}</tr>`;
const n_ = (v) => ({ c: 'n', v });
const shastra = (loc, v, t) => `<div class="shastra"><div class="loc">${loc}</div><div class="v">${v}</div><div class="t">${t}</div></div>`;
const BPHS = JSON.parse(atHead(R, 'corpus/bphs/canon.json')).chapters;
const bphs = (c, vs) => vs.map((v) => { const x = BPHS[String(c)].verses.find((q) => q.n === v); if (!x) throw new Error(`no BPHS ${c}.${v}`); return x.sa.replace(/\n/g, '<br>'); }).join('<br>');
const bphsBox = (c, vs, t) => shastra(`Bṛhat-Pārāśara-Horāśāstra ${c}.${vs.join(', ')} (${esc(BPHS[String(c)].title.trim())}) · yantra/patha/corpus/bphs/canon.json at ${H.ssp.h}`, bphs(c, vs), t);
const FIND = [];   // findings, for FINDINGS.md
const find = (s) => FIND.push(s);
const parts = {};
const statusLine = 'Every number below was computed by the engines named, at their commits, when this document was generated; none is quoted from a session record.';

// convenient views of the worked chart (moment 0) in every engine
const sp0 = SP.moments[0], gh0 = GH.moments[0], wb0 = WB.moments[0], be0 = BE[0], ss0 = SS[0];
const lonSP = Object.fromEntries(G9.map((g) => [g, sp0.grahas[g].lon]));
const lonGH = Object.fromEntries(G9.map((g) => [g, gh0.pos[EN[g]]]));
const lonWB = Object.fromEntries(wb0.grahas.map((g) => [FROM_WEB[g.key], g.lon]));
const lonBE = Object.fromEntries(be0.rows.map((r) => [r.key, r.longitude]));
const lonBEss = Object.fromEntries(be0.rowsSS.map((r) => [r.key, r.longitude]));
const lonSS = Object.fromEntries(Object.entries(SSPK).map(([g, k]) => [g, ss0.planets[k].trueLongitudeDeg]));
lonSS.ketu = mod(lonSS.rahu + 180);
const LAG = { sphuta: sp0.lagna, ghadi: gh0.lagna, web: wb0.lagna, beo: be0.lagna, ssp: ss0.meta.lagnaDeg };
const rashiOf = (x) => Math.floor(mod(x) / 30);

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Khaṇḍa IV — the opening: the worked chart in every engine, and the session records
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  let h = `<section class="khanda"><h1 id="k4">Khaṇḍa IV · Jyotiṣa-mapana, the jyotiṣa measurements · <span class="sa">ज्योतिष-मापन</span></h1>
${bphsBox(1, [2], '“Lord, the highest, holiest and most secret limb of the Veda: jyotiṣa, of three branches, horā, gaṇita and saṃhitā.”')}
<p>Chapters 23 to 30 take the parts of a chart that rest on the grahas' places: the glances they cast (dṛṣṭi), the houses (bhāva), the states (avasthā), the strengths (bala), the divisions (varga), the periods (daśā), the Jaimini and Tājika apparatus with the special lagnas, upagrahas, yogas and sahams, and the transits (gocara). Five codebases implement them, each in its own way. Every chapter states what each one implements, with the verse it rests on, and then computes one chart in all of them.</p>
<div class="extra"><p>One worked chart throughout: Ujjayinī, the Mahākāleśvara jyotirliṅga (${SITE.lat.toFixed(4)}° N, ${SITE.lon.toFixed(4)}° E), ${ymd(W)} at 05:30 IST (JD ${JDW.toFixed(4)} UT). Where a rule is compared alone, the engines are given the same longitudes. Two more moments of 2026 (${ymd(MOMENTS[1])} and ${ymd(MOMENTS[2])}, 05:30 IST) check parity, and for the dṛṣṭi every day of 2026 at 05:30 IST is computed.</p></div>
<p>The engines and their commits: bharat-ephemeris-offline ${H.beo.h} (${H.beo.d}); the Pūrṇāṅka engine (SSP below), since 2026-10-30 the one engine bharat-ephemeris, ${H.ssp.h} (${H.ssp.d}); sphuta ${H.sphuta.h} (${H.sphuta.d}); vedic-ghadi ${H.ghadi.h} (${H.ghadi.d}); bharat-ephemeris-web ${H.web.h} (${H.web.d}). ${statusLine}</p>`;
  h += `<h2 id="k4-1">The worked chart in each engine</h2>
<p>Each engine computes the chart with its own default sky. sphuta (kernel “${esc(sp0.kernel)}”, frame “${esc(sp0.ayan)}”), vedic-ghadi and the Pūrṇāṅka engine use the same measured bīja record (SSP <span class="k">bija-patra.json</span>), so their places agree to the last digits; bharat-ephemeris-offline's dṛk tier is the owner's sky itself; bharat-ephemeris-web reads its own substrate. The default tier of bharat-ephemeris-offline (ss+parameshvara) is given beside the dṛk tier.</p>`;
  const rows = G9.map((g) => tr([NM[g], dms(lonSP[g]), `${NAK[Math.floor(lonSP[g] / (360 / 27))]} ${sp0.grahas[g].pada}`, n_(sec(wrap(lonGH[g] - lonSP[g]))), n_(sec(wrap(lonSS[g] - lonSP[g]))), n_(sec(wrap(lonBE[g] - lonSP[g]))), n_(sec(wrap(lonBEss[g] - lonSP[g]))), n_(sec(wrap(lonWB[g] - lonSP[g])))]));
  rows.push(tr(['Lagna', dms(LAG.sphuta), `${NAK[Math.floor(LAG.sphuta / (360 / 27))]}`, n_(sec(wrap(LAG.ghadi - LAG.sphuta))), n_(sec(wrap(LAG.ssp - LAG.sphuta))), n_(sec(wrap(LAG.beo - LAG.sphuta))), n_(sec(wrap(be0.bmSS.lagna - LAG.sphuta))), n_(sec(wrap(LAG.web - LAG.sphuta)))]));
  h += table(`The worked chart, ${ymd(W)} 05:30 IST at Ujjayinī: nirayaṇa places by sphuta, and each other engine's difference from them. ${src('sphuta computeAkashaFresh; vedic-ghadi drik.drik_graha_longitudes, apparent_ascendant_deg; SSP evaluateOmniCosmicSystem; BEO tierGrahaRows, bhavaModel (drik, ss+parameshvara); bharat-ephemeris-web computeChart', `${C.sphuta} · ${C.ghadi} · ${C.ssp} · ${C.beo} · ${C.web}`)}`,
    ['Graha', 'sphuta', 'Nakṣatra, pāda', '#ghadi − sphuta (″)', '#SSP − sphuta (″)', '#BEO dṛk − sphuta (″)', '#BEO ss+p. − sphuta (″)', '#web − sphuta (″)'], rows, 'small keep');
  h += `<p class="note">The dṛk tier's starting states come from DE440s; §1.2 gives its provenance as the repository states it.</p>`;
  // the session records
  const idx = fs.readFileSync('/Users/theunholyindianmagician/Documents/04_Research_Datasets_And_Evidence/BE_Documentary_Work/BE-doc-work/harvest/INDEX.md', 'utf8');
  const status = (idx.match(/^Status: (.*)$/m) || [])[1] || '';
  const hrows = ['drishti', 'bhava', 'avastha', 'kala', 'bala', 'geometry_relations', 'chandra_science'].map((t) => { const m = idx.match(new RegExp(`<tr><td>${t}</td><td>(\\d+)</td><td>(\\d+)</td><td>(\\d+)</td>`)); return m && tr([t.replace('_', ' '), n_(Number(m[1]).toLocaleString('en-US')), n_(Number(m[2]).toLocaleString('en-US')), n_(Number(m[3]).toLocaleString('en-US'))]); }).filter(Boolean);
  h += `<h2 id="k4-2">The session records · <span class="sa">सत्र-अभिलेख</span></h2>
<p>The owner's statement is that the dṛṣṭi, the bhāvas, the avasthās, the strengths and every kalā, with the geometry, resonance and relations among them and the whole science of the Moon, were measured day by day in conversation. The transcript harvest of Phase T found the blocks counted below. Its index gives its own status as: “${esc(status)}” Until that review is done nothing from the harvest is printed here as a finding; the daily dṛṣṭi of §23.5 is a new run, made for this document. Appendix J (Phase 5) will list each harvested item with its pointer and status.</p>
${table('Blocks of the session transcripts on the topics of this Khaṇḍa (the harvest\'s own counts; not counts of validated measurements). source: ~/Documents/04_Research_Datasets_And_Evidence/BE_Documentary_Work/BE-doc-work/harvest/INDEX.md · sha256 ' + sha12('/Users/theunholyindianmagician/Documents/04_Research_Datasets_And_Evidence/BE_Documentary_Work/BE-doc-work/harvest/INDEX.md'), ['Topic', '#Unique blocks', '#Sessions', '#Numeric candidates'], hrows, 'small keep')}`;
  parts['10m-khanda-4.html'] = h + '\n</section>\n';
}
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// 23. Dṛṣṭi
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const SPR = SP.rules, GHR = GH.rules, WBF = WB.castsFull;
  let h = `<h1 id="s23">23. Dṛṣṭi, the glances of the grahas · <span class="sa">दृष्टि</span></h1>
${bphsBox(26, [3, 4], '“In the third and tenth, in the trines, in the fourth and eighth and in the seventh, they see with the glance growing by quarters, and give their results so. All see the seventh fully; Śani, Jīva and Kuja moreover see the third and tenth, the trines, and the fourth and eighth especially.”')}
<p>BPHS 26 gives two glances. The first is counted in whole rāśis and grows by quarters (26.3–4); the second, the sphuṭa-dṛṣṭi, is graded on the exact distance between the two grahas (26.6–13). A glance is one-way: the graha that sees and the graha that is seen are not interchangeable. Jaimini's rāśi-dṛṣṭi (BPHS 8, the Upadeśa-sūtra 1.1.8), by which signs see signs mutually, is a third, separate instrument.</p>
<div class="extra"><p>The whole-rāśi ladder and the special aspects in five engines, the sphuṭa curve in three, the worked chart's glances, parity on three dates, and a new run: every day of 2026 at 05:30 IST, in two engines.</p></div>`;
  // 23.1 the rules
  const ladder = SPR.base, ssp = (g, d) => PS.drishtiVirupa(g, d);
  h += `<h2 id="s23-1">23.1. The whole-rāśi ladder and the special aspects</h2>
<p>Counted from the graha's own rāśi as the first, the 3rd and 10th receive a quarter of the glance, the 5th and 9th a half, the 4th and 8th three quarters, the 7th all of it (60 virūpas). sphuta keeps this ladder as <span class="k">basePartialVirupa</span>; vedic-ghadi and the Pūrṇāṅka engine have only the graded curve (§23.2), whose value at the rāśi's own distance is the ladder's. bharat-ephemeris-offline has neither: <span class="k">math-core.js computeShadbala</span> sets its dṛk term to a constant ${'30'} virūpas, and <span class="k">computeAspects</span> is a market-regime function on the angles ${esc(M.ASPECT_DEFINITIONS.map((a) => `${a.name} ${a.angle}°`).join(', '))} (it returns <span class="k">marketRegime</span>); it is documented with the research modules, not here.</p>`;
  h += table(`The whole-rāśi ladder: virūpas received in each house counted from the graha. ${src('sphuta L7-yoga/drishti.ts basePartialVirupa; vedic-ghadi aspects.drsti_virupa; SSP parashara-shadbala.js drishtiVirupa (at the house\'s own distance)', `${C.sphuta} · ${C.ghadi} · ${C.ssp}`)}`,
    ['House', '#1', '#2', '#3', '#4', '#5', '#6', '#7', '#8', '#9', '#10', '#11', '#12'],
    [tr(['sphuta ladder', ...ladder.map((v) => n_(v))]), tr(['ghadi curve at 30(h−1)°', ...ladder.map((_, i) => n_(GHR.curve[30 * i]))]), tr(['SSP curve at 30(h−1)°', ...ladder.map((_, i) => n_(ssp('surya', 30 * i)))])], 'small keep');
  const spec = (g) => { const s = SPR.special[g] || []; return [...new Set([7, ...s])].sort((a, b) => a - b).join(', '); };
  const sspSpec = { mangala: '4, 7, 8 (+15 inside the 4th and 8th)', guru: '5, 7, 9 (+30 inside the 5th and 9th)', shani: '3, 7, 10 (+45 inside the 3rd and 10th)' };
  h += table(`The houses each graha sees with its full glance. ${src('sphuta SPECIAL_FULL_HOUSES, NODE_FULL_HOUSES; vedic-ghadi aspects.SPECIAL_ASPECTS, SPECIAL_ASPECTS_WITH_NODES; bharat-ephemeris-web lib/shadbala.ts castsFullAspect; SSP parashara-shadbala.js drishtiVirupa', `${C.sphuta} · ${C.ghadi} · ${C.web} · ${C.ssp}`)}`,
    ['Graha', 'sphuta', 'vedic-ghadi', 'bharat-ephemeris-web', 'SSP (additions to the curve)'],
    G9.map((g) => tr([NM[g], g === 'rahu' || g === 'ketu' ? `7; ${SPR.nodeFull.join(', ')} if nodes cast` : spec(g), `${(GHR.special[EN[g]] || []).join(', ')}${g === 'rahu' || g === 'ketu' ? `; ${(GHR.specialNodes[EN[g]] || []).join(', ')} with nodes` : ''}`, (WBF[WEBK[g]] || []).join(', ') || '—', sspSpec[g] || (G7.includes(g) ? '7' : '—')])), 'small keep');
  // 23.2 the sphuṭa curve
  const sc = SPR.specialCurve, gc = GHR.curve, rows = [];
  for (let d = 0; d < 360; d += 15) rows.push(tr([n_(d), n_(f2(gc[d])), n_(f2(SPR.curve[d])), n_(f2(ssp('surya', d))), n_(f2(sc.shani[d])), n_(f2(ssp('shani', d))), n_(f2(sc.guru[d])), n_(f2(ssp('guru', d))), n_(f2(sc.mangala[d])), n_(f2(ssp('mangala', d)))]));
  let mxG = 0, mxS = 0; const dif = { shani: [], guru: [], mangala: [] };
  for (let d = 0; d <= 360; d++) { mxG = Math.max(mxG, Math.abs(gc[d] - SPR.curve[d])); mxS = Math.max(mxS, Math.abs(ssp('surya', d % 360) - gc[d])); for (const g of ['shani', 'guru', 'mangala']) { const x = Math.abs(sc[g][d] - ssp(g, d % 360)); if (x > 1e-6) dif[g].push([d, x]); } }
  h += `<h2 id="s23-2">23.2. The sphuṭa-dṛṣṭi curve (BPHS 26.6–13)</h2>
<p>The forward distance from the graha that sees to the graha seen decides the glance: nothing up to 30°, rising to a quarter at 60°, three quarters at 90°, back to a half at 120°, nothing at 150°, the whole at 180°, then a long fall to nothing at 300°. The three engines draw the same seven segments: at every whole degree from 0° to 360° sphuta and vedic-ghadi differ by at most ${mxG.toFixed(6)} virūpas, the Pūrṇāṅka engine and vedic-ghadi by at most ${mxS.toFixed(6)}. The special glances of Śani, Guru and Maṅgala are where they part. vedic-ghadi's curve is the same for every graha (its special aspects are a separate yes/no instrument, or a whole-rāśi lift it names “${esc(GHR.specialModes.join('”, “'))}”); sphuta and the Pūrṇāṅka engine add to the curve inside the special houses, each by its own reading.</p>`;
  h += table(`The curve every 15°, in virūpas. ${src('vedic-ghadi aspects.drsti_virupa; sphuta sphutaDrishtiGenericVirupa, sphutaDrishti; SSP parashara-shadbala.js drishtiVirupa', `${C.ghadi} · ${C.sphuta} · ${C.ssp}`)}`,
    ['#Distance °', '#ghadi (any graha)', '#sphuta', '#SSP', '#Śani sphuta', '#Śani SSP', '#Guru sphuta', '#Guru SSP', '#Maṅgala sphuta', '#Maṅgala SSP'], rows, 'small tight');
  const span = (a) => (a.length ? `${a.length} whole degrees between ${a[0][0]}° and ${a[a.length - 1][0]}°, by up to ${Math.max(...a.map((x) => x[1])).toFixed(2)} virūpas` : 'nowhere');
  h += `<p class="note">sphuta and the Pūrṇāṅka engine differ for Śani on ${span(dif.shani)}; for Guru on ${span(dif.guru)}; for Maṅgala on ${span(dif.mangala)}.</p>`;
  if (dif.shani.length + dif.guru.length + dif.mangala.length) find(`sphuta (sphutaDrishti) and SSP (parashara-shadbala.js drishtiVirupa) read the special glances of BPHS 26.7–8 differently: Śani ${span(dif.shani)}; Guru ${span(dif.guru)}; Maṅgala ${span(dif.mangala)}.`);
  // 23.3 the worked chart
  const cell = (m, a, b) => { const c = m.drishti.cells.find((x) => x[0] === a && x[1] === b); return c; };
  const mrows = G7.map((a) => tr([NM[a], ...G9.map((b) => { if (a === b) return n_('—'); const c = cell(sp0, a, b); return n_(`${f1(c[5])}${c[4] ? '*' : ''}`); })]));
  h += `<h2 id="s23-3">23.3. The worked chart</h2>
<p>Each cell is the sphuṭa-dṛṣṭi, in virūpas, that the graha of the row casts on the graha of the column, by sphuta; a star marks a special glance. The seven cast; Rāhu and Ketu are seen but, by sphuta's default, do not cast.</p>`;
  h += table(`Sphuṭa-dṛṣṭi in the worked chart (${ymd(W)} 05:30 IST, Ujjayinī), virūpas, by sphuta. ${src('sphuta L7-yoga/drishti.ts drishtiMatrix', C.sphuta)}`, ['From \\ to', ...G9.map((g) => NM[g])], mrows, 'small keep');
  const ghCell = (m, a, b) => m.drsti[EN[a]] && m.drsti[EN[a]][EN[b]];
  const rec = (m) => Object.fromEntries(m.drishti.received.map((r) => [r[0], r]));
  const sb = gh0.shadbala && gh0.shadbala.grahas, rcv = rec(sp0), wsb = Object.fromEntries(wb0.shadbala.map((x) => [FROM_WEB[x.key], x]));
  h += table(`The glances each graha receives in the worked chart. ${src('sphuta drishtiMatrix received (Σ of the whole-rāśi glances; the net dṛg = Σ nature × virūpa ÷ 4); vedic-ghadi shadbala drgbala; bharat-ephemeris-web calcShadbala drk; BEO computeShadbala drikBala', `${C.sphuta} · ${C.ghadi} · ${C.web} · ${C.beo}`)}`,
    ['Graha', '#Σ received, sphuta', '#net dṛg, sphuta', '#dṛg-bala, ghadi', '#dṛk, web', '#dṛk, BEO'],
    G7.map((g) => tr([NM[g], n_(rcv[g][1]), n_(f2(rcv[g][2])), n_(sb ? f2(sb[EN[g]].drgbala) : '—'), n_(wsb[g] ? f2(wsb[g].drk) : '—'), n_(f2(M.computeShadbala(be0.rows, be0.lagna, be0.jd, SITE.lat, SITE.lon).find((x) => x.key === g).drikBala))])), 'small keep');
  // 23.4 parity on three dates
  const blind = ['surya', 'candra', 'budha', 'shukra'], specialG = ['mangala', 'guru', 'shani'];
  const prow = SP.moments.map((m, i) => { const gm = GH.moments[i]; let a = 0, b = 0, nb = 0, s2 = 0; const lon = Object.fromEntries(G9.map((g) => [g, m.grahas[g].lon]));
    for (const c of m.drishti.cells) { const v = ghCell(gm, c[0], c[1]); if (v == null) continue; const d = Math.abs(c[5] - v); if (blind.includes(c[0])) a = Math.max(a, d); else { b = Math.max(b, d); if (d > 0.01) nb++; }
      s2 = Math.max(s2, Math.abs(c[5] - ssp(c[0], mod(lon[c[1]] - lon[c[0]])))); }
    return tr([ymd(m.when), n_(f3(a)), n_(f3(b)), n_(nb), n_(f3(s2))]); });
  h += `<h2 id="s23-4">23.4. Parity on three dates</h2><p>sphuta and vedic-ghadi compute their own places, which agree to the last digits (the same bīja record), so their differences are the rules'. The Pūrṇāṅka engine's curve is evaluated here on sphuta's longitudes.</p>`;
  h += table(`Largest difference in a cell of the sphuṭa-dṛṣṭi matrix, virūpas. ${src('sphuta drishtiMatrix; vedic-ghadi graha_drsti_matrix (virupa); SSP drishtiVirupa', `${C.sphuta} · ${C.ghadi} · ${C.ssp}`)}`,
    ['Date (05:30 IST)', '#sphuta − ghadi: Sūrya, Candra, Budha, Śukra', '#… Maṅgala, Guru, Śani', '#cells of the three over 0.01', '#sphuta − SSP, every cell'], prow, 'small keep');
  // 23.5 the daily run
  const days = SP.daily.map((d, i) => { const g = GH.daily[i]; if (ymd(g.date) !== ymd(d.date)) throw new Error('daily dates differ');
    return { date: ymd(d.date), lagnaDeg: +d.lagna.toFixed(6), lonDeg: Object.fromEntries(G9.map((k) => [k, +d.lon[k].toFixed(6)])),
      sphuta: d.cells.map((c) => [c[0], c[1], c[2], c[3], c[4], c[5]]),
      ghadi: Object.fromEntries(G9.map((a) => [a, Object.fromEntries(G9.filter((b) => b !== a).map((b) => [b, +(g.drsti[EN[a]][EN[b]]).toFixed(4)]))])),
      bhava: Object.fromEntries(d.bhava.map(([k, v]) => [k, v])) }; });
  const dataObj = { name: 'drishti-2026 — the sphuṭa-dṛṣṭi of every day of 2026 at 05:30 IST, Ujjayinī', generator: 'pustaka/gen-jyotisha.cjs',
    site: SITE, instant: 'each civil day of 2026, 05:30 IST (00:00 UT)', engines: { sphuta: H.sphuta.h, 'vedic-ghadi': H.ghadi.h },
    fields: { sphuta: '[from, to, whole-rāśi house distance, whole-rāśi virūpa, special (1/0), sphuṭa virūpa] (sphuta drishtiMatrix)', ghadi: '{from: {to: sphuṭa virūpa}} (vedic-ghadi graha_drsti_matrix, mode virupa, no special lift)', bhava: '{graha: sphuṭa virūpa on the 12 bhāva-madhyas of equal houses from the lagna degree} (sphuta sphutaDrishti)' }, days };
  fs.mkdirSync(DATA, { recursive: true });
  const dataTxt = JSON.stringify(dataObj) + '\n', dataSha = crypto.createHash('sha256').update(dataTxt).digest('hex');
  fs.writeFileSync(path.join(DATA, 'drishti-2026.json'), dataTxt);
  // monthly means of sphuta's sphuṭa virūpa, per caster → target
  const pairs = []; for (const a of G7) for (const b of G9) if (a !== b) pairs.push([a, b]);
  const mon = Array.from({ length: 12 }, (_, k) => days.filter((d) => +d.date.slice(5, 7) === k + 1));
  const mrows2 = pairs.map(([a, b]) => tr([`${NM[a]} → ${NM[b]}`, ...mon.map((ds) => n_(f1(ds.reduce((s, d) => s + d.sphuta.find((c) => c[0] === a && c[1] === b)[5], 0) / ds.length)))]));
  const gen = (x) => { const a = Math.floor(x), b = Math.min(360, a + 1); return SPR.curve[a] + (SPR.curve[b] - SPR.curve[a]) * (x - a); };   // sphuta's own graha-blind curve
  let dB = 0, dS = 0, dSn = 0, dSx = 0; const monPar = mon.map((ds) => { let x = 0, y = 0; for (const d of ds) for (const c of d.sphuta) { const v = d.ghadi[c[0]][c[1]], e = Math.abs(c[5] - v); if (blind.includes(c[0])) x = Math.max(x, e); else { y = Math.max(y, e); if (e > 0.01) { dSn++; if (Math.abs((c[5] - gen(mod(d.lonDeg[c[1]] - d.lonDeg[c[0]]))) - (c[5] - v)) < 0.01) dSx++; } } } dB = Math.max(dB, x); dS = Math.max(dS, y); return [x, y]; });
  h += `<h2 id="s23-5">23.5. Every day of 2026 (a new run)</h2>
<p>The owner's statement is that the glances were measured every day. That historical run has not been identified in the session records (Khaṇḍa IV's opening), so the document makes its own: every civil day of 2026 at 05:30 IST at Ujjayinī, the full matrix by sphuta and by vedic-ghadi, and each graha's glance on the twelve bhāvas (equal houses from the lagna degree, at their madhyas) by sphuta. The data are in <span class="k">data/drishti-2026.json</span> beside this document (${(dataTxt.length / 1024).toFixed(0)} KiB), SHA-256 <span class="k">${dataSha}</span>.</p>
<p>Over the ${days.length} days, sphuta and vedic-ghadi differ by at most ${f3(dB)} virūpas for Sūrya, Candra, Budha and Śukra. For Maṅgala, Guru and Śani they differ by up to ${f2(dS)} virūpas, in ${dSn} cells of the year; in ${dSx} of them the whole difference is what sphuta adds to its own graha-blind curve (the special glance), which vedic-ghadi's curve does not carry.</p>`;
  h += table(`Monthly mean of the daily sphuṭa-dṛṣṭi, virūpas, 2026 at 05:30 IST, Ujjayinī, by sphuta. ${src('sphuta drishtiMatrix (data/drishti-2026.json)', C.sphuta)}`,
    ['Glance', ...['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m) => '#' + m)], mrows2, 'small tight');
  h += table(`Largest daily difference sphuta − vedic-ghadi in each month, virūpas. ${src('sphuta drishtiMatrix; vedic-ghadi graha_drsti_matrix (data/drishti-2026.json)', `${C.sphuta} · ${C.ghadi}`)}`,
    ['', ...['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m) => '#' + m)],
    [tr(['Sūrya, Candra, Budha, Śukra', ...monPar.map((x) => n_(f3(x[0])))]), tr(['Maṅgala, Guru, Śani', ...monPar.map((x) => n_(f2(x[1])))])], 'small keep');
  const today = days.find((d) => d.date === ymd(W));
  h += table(`Each graha's glance on the twelve bhāvas of the worked chart (equal houses from the lagna degree, at their madhyas), virūpas, by sphuta. ${src('sphuta sphutaDrishti (data/drishti-2026.json, ' + ymd(W) + ')', C.sphuta)}`,
    ['Graha', ...Array.from({ length: 12 }, (_, i) => '#' + (i + 1))], Object.entries(today.bhava).map(([g, v]) => tr([NM[g], ...v.map((x) => n_(f1(x)))])), 'small keep');
  parts['10n-23-drishti.html'] = h;
}

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// 24. Bhāva
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  let h = `<h1 id="s24">24. Bhāva, the houses · <span class="sa">भाव</span></h1>
${bphsBox(11, [2, 3], '“Body, form, knowledge, complexion, strength and weakness, happiness, sorrow and nature are to be examined from the lagna-bhāva. Wealth and grain, kin, the snare of death, enmity, metals, gems and all such, from the house of wealth.”')}
<p>A bhāva is either the whole rāśi counted from the lagna's rāśi (rāśi-bhāva), or an arc of the ecliptic around a bhāva-madhya. In Śrīpati's construction the four kendras are madhyas (lagna, the fourth, the seventh, the meridian), each quadrant between them is trisected for the other madhyas, and the sandhi (the boundary) lies halfway between successive madhyas. A graha near a sandhi can stand in one bhāva by rāśi and in the next by Śrīpati.</p>
<div class="extra"><p>The systems each engine offers, the worked chart's madhyas and sandhis in four engines, each graha's bhāva by both constructions, and bhāva-bala in the one engine that computes it.</p></div>`;
  h += `<h2 id="s24-1">24.1. The systems</h2>`;
  h += table(`Bhāva systems by engine. ${src('the engines\' own system lists', `${C.sphuta} · ${C.ghadi} · ${C.beo} · ${C.ssp} · ${C.web}`)}`, ['Engine', 'Systems', 'What a cusp means'], [
    tr(['sphuta (L3-akasha/lagna-bhava.ts)', esc(Object.keys(sp0.bhava).join(', ')), 'rāśi starts (whole-sign); lagna + 30° steps (equal); sandhis (sripati); quadrant trisection from the lagna (porphyry), equal to Śrīpati\'s madhyas; placidus and koch are labelled foreign']),
    tr(['vedic-ghadi (bhava.py bhava_cusps)', 'whole_sign, sripati', 'the madhyas: 15° into each rāśi (whole_sign); Śrīpati madhyas, from the true midheaven when it is given']),
    tr(['bharat-ephemeris-offline (math-core.js bhavaModel)', 'Śrīpati, with the whole-sign occupants beside it', 'madhya and sandhi (the start) of every bhāva; a reliability flag for spans under 1° and polar latitudes']),
    tr(['SSP (purnanka-bhava-guna-engine.js)', 'Śrīpati bhāva-sphuṭa, bhāva-chalita', 'madhyas and sandhis (the end of each bhāva); each graha\'s bhāva after chalita']),
    tr(['bharat-ephemeris-web (lib/chart.ts)', 'whole-sign', 'rāśi of each bhāva and its occupants'])], 'small keep');
  // 24.2 madhyas and sandhis
  const bm = be0.bm.bhavas, gs = gh0.bhava.sripati, sm = sp0.bhava.porphyry, ss = sp0.bhava.sripati, pm = ss0.bhavas.bhavaSphuta.madhyas, pe = ss0.bhavas.bhavaSphuta.sandhis;
  h += `<h2 id="s24-2">24.2. The worked chart: Śrīpati's madhyas and sandhis</h2><p>bharat-ephemeris-offline's values on its dṛk tier; the others' differences from them, in arcseconds. The Pūrṇāṅka engine names each sandhi as the end of its bhāva, so its start of bhāva n is its sandhi of bhāva n−1.</p>`;
  h += table(`Śrīpati bhāvas of the worked chart. ${src('BEO bhavaModel (drik); vedic-ghadi bhava_cusps (sripati, true midheaven); sphuta lagnaBhava systems porphyry and sripati; SSP computeSripatiBhavaSphuta (evaluateOmniCosmicSystem)', `${C.beo} · ${C.ghadi} · ${C.sphuta} · ${C.ssp}`)}`,
    ['Bhāva', 'Madhya (BEO)', '#ghadi (″)', '#sphuta (″)', '#SSP (″)', 'Sandhi, start (BEO)', '#sphuta (″)', '#SSP (″)'],
    bm.map((b, i) => tr([`${b.no} ${esc(b.karaka.iast)}`, dms(b.madhya), n_(sec(wrap(gs[i] - b.madhya))), n_(sec(wrap(sm[i] - b.madhya))), n_(sec(wrap(pm[i] - b.madhya))), dms(b.sandhi), n_(sec(wrap(ss[i] - b.sandhi))), n_(sec(wrap(pe[(i + 11) % 12] - b.sandhi)))])), 'small keep');
  // 24.3 each graha's bhāva
  const lr = rashiOf(LAG.sphuta), occ = (list, g) => { const b = list.find((x) => x.occupants.includes(g)); return b ? b.no : '—'; };
  const webHouse = (g) => { const b = wb0.bhavas.find((x) => x.occupants.includes(WEBK[g])); return b ? b.idx + 1 : '—'; };
  const chal = ss0.bhavas.bhavaChalita;
  h += `<h2 id="s24-3">24.3. Each graha's bhāva</h2>`;
  h += table(`The bhāva of each graha in the worked chart, by rāśi and by Śrīpati. ${src('sphuta (rāśi count from the lagna\'s rāśi); vedic-ghadi house_of; bharat-ephemeris-web computeChart bhavas; BEO bhavaModel occupants, occupantsWholeSign; SSP evaluateBhavaChalita', `${C.sphuta} · ${C.ghadi} · ${C.web} · ${C.beo} · ${C.ssp}`)}`,
    ['Graha', '#Rāśi: sphuta', '#ghadi', '#web', '#BEO', '#Śrīpati: BEO', '#ghadi', '#SSP chalita'],
    G9.map((g) => tr([NM[g], n_(mod(rashiOf(lonSP[g]) - lr, 12) + 1), n_(gh0.house.whole_sign[EN[g]]), n_(webHouse(g)), n_(occ(bm.map((b) => ({ no: b.no, occupants: b.occupantsWholeSign })), g)), n_(occ(bm, g)), n_(gh0.house.sripati[EN[g]]), n_(chal[SSPK[g]] ? chal[SSPK[g]].assignedBhava : '—')])), 'small keep');
  const moved = G9.filter((g) => occ(bm, g) !== mod(rashiOf(lonSP[g]) - lr, 12) + 1).map((g) => NM[g]);
  h += `<p class="note">${moved.length ? `By Śrīpati, ${moved.join(', ')} stand${moved.length === 1 ? 's' : ''} in a different bhāva from the rāśi count.` : 'Every graha stands in the same bhāva by both constructions.'} bharat-ephemeris-offline reports the chart's houses as “${esc(be0.bm.reliability.level)}” (smallest span ${f2(be0.bm.reliability.minSpanDeg)}°).</p>`;
  // 24.4 bhāva-bala
  const bb = gh0.bhavaBala_sripati, bw = gh0.bhavaBala_whole_sign;
  h += `<h2 id="s24-4">24.4. Bhāva-bala</h2><p>Only vedic-ghadi computes it (<span class="k">bhava.py bhava_bala</span>): the ṣaḍbala of the bhāva's lord (bhāvādhipati-bala), the bhāva's dig-bala by the class of the rāśi its madhya falls in, and the net graded glance the madhya receives. The other four engines have no bhāva-bala.</p>`;
  h += table(`Bhāva-bala of the worked chart by vedic-ghadi, virūpas, Śrīpati bhāvas (true midheaven). ${src('vedic-ghadi bhava.bhava_bala', C.ghadi)}`, ['Bhāva', 'Lord', '#Adhipati', '#Dig', '#Dṛṣṭi', '#Total', 'Occupants', '#Rank (Śrīpati)', '#Rank (rāśi)'],
    Array.from({ length: 12 }, (_, i) => { const x = bb.bhavas[String(i + 1)]; return tr([n_(i + 1), NM[FROM_EN[x.lord]], n_(f1(x.adhipati_bala)), n_(f1(x.dig_bala)), n_(f1(x.drsti_bala)), n_(f1(x.total)), x.occupants.map((o) => NM[FROM_EN[o]]).join(', ') || '—', n_(bb.rank.indexOf(i + 1) + 1), n_(bw.rank.indexOf(i + 1) + 1)]); }), 'small keep');
  parts['10o-24-bhava.html'] = h;
}

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// 25. Avasthā
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const av = gh0.avastha.grahas, wav = Object.fromEntries(wb0.avasthas.map((a) => [FROM_WEB[a.graha], a]));
  let h = `<h1 id="s25">25. Avasthā, the states of the grahas · <span class="sa">अवस्था</span></h1>
${bphsBox(45, [3, 4], '“In order, bāla, kumāra, yuvā, vṛddha and mṛta, by sixths, for a graha in an odd rāśi; in an even rāśi the reverse. The fruit is a quarter in bāla, half in kumāra; full in yuvā, a little in vṛddha, and nothing in mṛta.”')}
<p>BPHS 45 gives several families of states. Each rests on a different property of the graha: its degree within the rāśi (bālādi), its dignity (jāgradādi, dīptādi), its company and the glances on it (lajjitādi), and an arithmetic of the nakṣatra, the birth time and the name's letters (śayanādi). Two engines implement them; sphuta, bharat-ephemeris-offline and the Pūrṇāṅka engine have none.</p>
<div class="extra"><p>Every family with its verse, and the worked chart's states in both engines.</p></div>`;
  const loc = (re) => { const v = BPHS['45'].verses.find((x) => re.test(x.sa)); return v ? `45.${v.n}` : '—'; };
  const fam = [['Bālādi (5 states, by sixths of the rāśi)', loc(/बालः कुमार/), 'baladi, baladi_fraction', 'computeAvasthas'], ['Jāgradādi (3, by dignity)', loc(/जाग्र/), 'jagradadi', '—'],
    ['Dīptādi (9, by dignity and company)', loc(/दीप्तः स्वस्थः/), 'diptadi', '—'], ['Lajjitādi (6, by bhāva, company and glance)', loc(/लज्जितो गर्वित/), 'lajjitadi', '—'],
    ['Śayanādi (12, by nakṣatra, time and name)', loc(/शयनं चोपवेशं/), `not computed: “${esc(String(gh0.sayanadi.Sun).replace(/^ERR /, '').slice(0, 150))}…”`, '—']];
  h += `<h2 id="s25-1">25.1. The families</h2>`;
  h += table(`Avasthā families, the verse each opens with (found in the canon by its opening words), and the engines. ${src('corpus/bphs/canon.json ch. 45; vedic-ghadi avastha.py; bharat-ephemeris-web lib/avastha.ts', `${C.beo} · ${C.ghadi} · ${C.web}`)}`, ['Family', 'BPHS', 'vedic-ghadi', 'bharat-ephemeris-web'], fam.map((r) => tr(r)), 'small keep');
  find('vedic-ghadi avastha.py: śayanādi (BPHS 45.30 onward) is deliberately unimplemented; the module raises and says so (its twelve names are kept).');
  h += `<h2 id="s25-2">25.2. The worked chart</h2>`;
  const L = (x) => (Array.isArray(x) ? x.join(', ') : x || '—');
  h += table(`States of each graha in the worked chart. ${src('vedic-ghadi avastha.avastha_report; bharat-ephemeris-web computeChart avasthas (computeAvasthas)', `${C.ghadi} · ${C.web}`)}`,
    ['Graha', 'Bālādi (ghadi)', '#Fraction', 'Bālādi (web)', '#Strength % (web)', 'Jāgradādi', 'Dīptādi', 'Lajjitādi'],
    G7.map((g) => { const a = av[EN[g]], w = wav[g] || {}; return tr([NM[g], a.baladi, n_(a.baladi_fraction), esc(w.avastha_iast || '—'), n_(w.strength_percent ?? '—'), a.jagradadi, L(a.diptadi), L(a.lajjitadi)]); }), 'small keep');
  const dis = G7.filter((g) => wav[g] && wav[g].avastha_iast && wav[g].avastha_iast.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '') !== av[EN[g]].baladi.replace(/[^a-z]/g, ''));
  h += `<p class="note">The two engines' bālādi ${dis.length ? `differ for ${dis.map((g) => NM[g]).join(', ')}` : 'agree for all seven'}. They state the fruit differently: vedic-ghadi as a fraction (the verse's quarter, half, whole), bharat-ephemeris-web as a percentage of its own table.${(gh0.avastha.notes || []).length ? ` vedic-ghadi notes: “${esc(gh0.avastha.notes.join(' '))}”` : ''}</p>`;
  parts['10p-25-avastha.html'] = h;
}

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// 26. Bala
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const gsb = gh0.shadbala.grahas, ssb = ss0.advancedParashara.shadbala, wsb = Object.fromEntries(wb0.shadbala.map((x) => [FROM_WEB[x.key], x]));
  const bsb = Object.fromEntries(M.computeShadbala(be0.rows, be0.lagna, be0.jd, SITE.lat, SITE.lon).map((x) => [x.key, x]));
  const sk = (g) => (g === 'candra' ? 'chandra' : g);
  const six = {
    ghadi: (g) => { const x = gsb[EN[g]]; return [x.sthanabala, x.digbala, x.kalabala, x.cestabala, x.naisargikabala, x.drgbala, x.total_rupa, x.required_rupa]; },
    sphuta: (g) => { const x = sp0.shadbala[g]; return [x.sthanaBala.totalVirupa, x.digBala.virupa, x.kalaBala.totalVirupa, x.cheshtaBala.virupa, x.naisargikaBala.virupa, x.drkBala.virupa, x.totalRupa, x.requiredVirupa / 60]; },
    ssp: (g) => { const x = ssb[sk(g)]; return [x.sthanaBalaVirupas, x.digBalaVirupas, x.kalaBalaVirupas, x.chestaBalaVirupas, x.naisargikaBalaVirupas, x.drigBalaVirupas, x.totalRupas, x.requiredRupas]; },
    web: (g) => { const x = wsb[g]; return [x.sthana, x.dik, x.kala, x.cesta, x.ns, x.drk, x.total / 60, x.minReq / 60]; },
    beo: (g) => { const x = bsb[g]; return [x.sthanaBala, x.digBala, x.kalaBala, x.cheshtaBala, x.naisargikaBala, x.drikBala, x.totalRupas, x.reqRupas]; } };
  const ENG = [['ghadi', 'vedic-ghadi'], ['sphuta', 'sphuta'], ['ssp', 'SSP'], ['web', 'bharat-ephemeris-web'], ['beo', 'bharat-ephemeris-offline']];
  const COMP = ['Sthāna', 'Dig', 'Kāla', 'Ceṣṭā', 'Naisargika', 'Dṛk'];
  let h = `<h1 id="s26">26. Bala, the strengths · <span class="sa">बल</span></h1>
${bphsBox(27, [1, 2], '“Now I shall tell the sphuṭa-bala arising from place, time and the rest: subtract the graha\'s debilitation point from it; if more than half the circle, subtract that from the circle. Turned into degrees and divided by three, the quotient is the ucca-bala.”')}
<p>Ṣaḍbala adds six strengths in virūpas (60 to a rūpa): sthāna (place: ucca, saptavargaja, oja-yugma, kendra, drekkāṇa), dig (direction), kāla (time: nata-unnata, pakṣa, tribhāga, the lords of year, month, day and horā, ayana, yuddha), ceṣṭā (motion), naisargika (natural) and dṛk (the glances received). Each graha has a required total. Aṣṭakavarga (BPHS 66–72) is a second, separate count of benefic points.</p>
<div class="extra"><p>What each engine computes for each of the six, the worked chart's ṣaḍbala in five engines, the aṣṭakavarga in five, iṣṭa-kaṣṭa and viṃśopaka.</p></div>`;
  // 26.1 implemented / constant / caller's input
  const status = (e, i) => { if (e === 'web' && i === 2) return 'the caller\'s input (the graha-bala page forms ayana + pakṣa ± yuddha)'; const v = G7.map((g) => six[e](g)[i]); return new Set(v.map((x) => +(+x).toFixed(6))).size === 1 && e === 'beo' ? `constant ${v[0]}` : 'computed'; };
  h += `<h2 id="s26-1">26.1. The six strengths in each engine</h2><p>“Constant” means the engine returns the same value for all seven grahas in the worked chart and its source sets it as a number.</p>`;
  h += table(`Ṣaḍbala components by engine. ${src('vedic-ghadi shadbala.shadbala; sphuta computeShadbala; SSP computeShadbalaBPHS27 (evaluateOmniCosmicSystem); bharat-ephemeris-web calcShadbala; BEO computeShadbala', `${C.ghadi} · ${C.sphuta} · ${C.ssp} · ${C.web} · ${C.beo}`)}`,
    ['Strength', ...ENG.map((e) => e[1])], COMP.map((c, i) => tr([c, ...ENG.map(([e]) => status(e, i))])), 'small keep');
  const beoConst = COMP.map((c, i) => [c, status('beo', i)]).filter((x) => x[1].startsWith('constant'));
  find(`bharat-ephemeris-offline math-core.js computeShadbala: ${beoConst.map((x) => `${x[0]} ${x[1]}`).join(', ')} virūpas for every graha; sthāna is 120 (+60 in the exaltation rāśi) and dig 30 or 60 by whole-sign house (EXPANSION-PLAN T-C5 named the kāla constant).`);
  find(`sphuta computeShadbala: by default it takes its longitudes from its own siddhānta-frame geometry, not from the chart's kernel (options.lonDeg passes the chart's); graha-yuddha is omitted (the module says so). In the worked chart Sūrya's ceṣṭā is ${f2(sp0.shadbala.surya.cheshtaBala.virupa)} in sphuta, ${f2(gsb.Sun.cestabala)} in vedic-ghadi and ${f2(ssb.surya.chestaBalaVirupas)} in SSP.`);
  // 26.2 totals
  h += `<h2 id="s26-2">26.2. The worked chart: totals</h2>`;
  h += table(`Ṣaḍbala of the worked chart, rūpas, with each engine's required rūpas. ${src('as in the table above', `${C.ghadi} · ${C.sphuta} · ${C.ssp} · ${C.web} · ${C.beo}`)}`,
    ['Graha', ...ENG.map((e) => '#' + e[1]), '#Required (ghadi · sphuta · SSP · web · BEO)'],
    G7.map((g) => tr([NM[g], ...ENG.map(([e]) => n_(f2(six[e](g)[6]))), n_(ENG.map(([e]) => f2(six[e](g)[7])).join(' · '))])), 'small keep');
  // 26.3 components of the three full implementations
  h += `<h2 id="s26-3">26.3. The components in the three full implementations</h2>`;
  const rows = []; for (const g of G7) for (const [e, nm] of ENG.slice(0, 3)) { const v = six[e](g); rows.push(tr([e === 'ghadi' ? NM[g] : '', nm, ...v.slice(0, 6).map((x) => n_(f1(x))), n_(f2(v[6]))])); }
  h += table(`Ṣaḍbala components of the worked chart, virūpas. ${src('vedic-ghadi shadbala; sphuta computeShadbala (the chart\'s longitudes); SSP computeShadbalaBPHS27', `${C.ghadi} · ${C.sphuta} · ${C.ssp}`)}`, ['Graha', 'Engine', ...COMP.map((c) => '#' + c), '#Rūpas'], rows, 'small tight');
  // 26.4 aṣṭakavarga
  const avs = { sphuta: (g) => sp0.av.bav[g], ghadi: (g) => gh0.av.bhinna[EN[g]], beo: (g) => M.computeAshtakavarga(be0.rows, be0.lagna).bav[g].bindus,
    ssp: (g) => ss0.advancedParashara.ashtakavarga.bhinnashtakavarga[EN[g].toLowerCase()].bindus, web: (g) => (wb0.ashtakavarga.bhinna.find((x) => x.graha === EN[g]) || {}).bindus };
  const sameR = [lonGH, lonBE, lonSS, lonWB].every((L) => G7.every((g) => rashiOf(L[g]) === rashiOf(lonSP[g]))) && ['ghadi', 'beo', 'ssp', 'web'].every((e) => rashiOf(LAG[e]) === rashiOf(LAG.sphuta));
  h += `<h2 id="s26-4">26.4. Aṣṭakavarga</h2><p>Each graha's bhinnāṣṭakavarga in the worked chart by sphuta (rāśis Meṣa to Mīna), and which engines give the same twelve numbers. ${sameR ? 'All five place the grahas and the lagna in the same rāśis here.' : 'The engines do not all place the grahas and the lagna in the same rāśis here, so a difference below can come from the places as well as the rules.'}</p>`;
  h += table(`Bhinnāṣṭakavarga of the worked chart. ${src('sphuta computeAshtakavarga; vedic-ghadi compute_bhinna_sarva; BEO computeAshtakavarga; SSP (evaluateOmniCosmicSystem); bharat-ephemeris-web computeChart', `${C.sphuta} · ${C.ghadi} · ${C.beo} · ${C.ssp} · ${C.web}`)}`,
    ['Kartā', ...RA3.map((r) => '#' + r), '#Σ', 'Differs (engine: its row)'],
    G7.map((g) => { const r = avs.sphuta(g), d = ['ghadi', 'beo', 'ssp', 'web'].filter((e) => JSON.stringify(avs[e](g)) !== JSON.stringify(r)); return tr([NM[g], ...r.map((x) => n_(x)), n_(r.reduce((a, b) => a + b, 0)), d.map((e) => `${e}: ${(avs[e](g) || []).join(' ')}`).join('; ') || 'none']); }), 'small tight');
  for (const g of G7) for (const e of ['ghadi', 'beo', 'ssp', 'web']) if (JSON.stringify(avs[e](g)) !== JSON.stringify(avs.sphuta(g))) find(`Aṣṭakavarga of ${NM[g]} in the worked chart: ${e} gives ${avs[e](g).join(' ')} where sphuta gives ${avs.sphuta(g).join(' ')} (same rāśis in both).`);
  h += `<p class="note">Sarvāṣṭakavarga by sphuta: ${sp0.av.sav.join(' ')} (Σ ${sp0.av.sav.reduce((a, b) => a + b, 0)}); by vedic-ghadi: ${gh0.av.sarva.join(' ')} (Σ ${gh0.av.sarva_total}).</p>`;
  // 26.5 iṣṭa-kaṣṭa and viṃśopaka
  h += `<h2 id="s26-5">26.5. Iṣṭa-kaṣṭa and viṃśopaka</h2>`;
  h += table(`Iṣṭa and kaṣṭa phala (BPHS 28) and viṃśopaka-bala (of 20, ṣoḍaśavarga) of the worked chart. ${src('sphuta computeIshtaKashta, vimshopakaBala; vedic-ghadi shadbala istaphala/kastaphala, vimshopaka.vimshopaka', `${C.sphuta} · ${C.ghadi}`)}`,
    ['Graha', '#Iṣṭa sphuta', '#ghadi', '#Kaṣṭa sphuta', '#ghadi', '#Viṃśopaka sphuta', '#ghadi'],
    G7.map((g) => { const v = gh0.vimshopaka[EN[g]]; return tr([NM[g], n_(f2(sp0.ishta[g].ishta)), n_(f2(gsb[EN[g]].istaphala)), n_(f2(sp0.ishta[g].kashta)), n_(f2(gsb[EN[g]].kastaphala)), n_(f2(sp0.vimshopaka[g])), n_(f2(typeof v === 'object' ? v.total ?? v.score : v))]); }), 'small keep');
  parts['10q-26-bala.html'] = h;
}

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// 27. Varga
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const meta = GH.rules.vargaMeta, ghN = meta.map((m) => m.n);
  const spV = (k, n) => { const x = sp0.vargas[k].find((v) => v[0] === n); return x ? x[1] : null; };
  const ghV = (k, n) => { const i = ghN.indexOf(n), row = gh0.vargas[k === 'lagna' ? 'Lagna' : EN[k]]; return i >= 0 && row ? row[i] : null; };
  const beCodes = M.VARGAS.concat(M.VARGAS_EXTENDED || []).map((v) => v.divisor);
  const beV = (k, n) => (beCodes.includes(n) ? M.computeVarga(k === 'lagna' ? be0.lagna : lonBE[k], `D${n}`) : null);
  const ssV = (k, n) => { const v = ss0.vargasByGraha[SSPK[k]]; const x = v && v.vargas24[`d${n}`]; return x ? x.rashiIndex : null; };
  const wbV = (k, n) => { const x = wb0.vargas.find((v) => v.varga === `D${n}`); if (!x) return null; const p = x.positions[k === 'lagna' ? 'Lagna' : WEBK[k]]; return p == null ? null : p; };
  const ENGV = [['ghadi', ghV], ['beo', beV], ['ssp', ssV], ['web', wbV]];
  const all = [...new Set([...sp0.vargaRules.map((r) => r[0]), ...ghN, ...beCodes, ...Object.keys(ss0.vargasByGraha.Jupiter.vargas24).map((k) => +k.slice(1)), ...wb0.vargas.map((v) => +v.varga.slice(1))])].filter(Number.isFinite).sort((a, b) => a - b);
  const rule = Object.fromEntries(sp0.vargaRules.map((r) => [r[0], r]));
  const has = (n) => ({ sphuta: !!rule[n], ghadi: ghN.includes(n), beo: beCodes.includes(n), ssp: ssV('guru', n) != null, web: wbV('guru', n) != null });
  let h = `<h1 id="s27">27. Varga, the divisions · <span class="sa">वर्ग</span></h1>
${bphsBox(6, [3, 4], '“Kṣetra, horā, dreṣkāṇa, the fourth part, the seventh part, the navāṃśa, the tenth part, the sūryāṃśa (twelfth), the sixteenth part, the twentieth, the twenty-fourth, the bhāṃśa (twenty-seventh), the thirtieth, the fortieth, the forty-fifth, and then the sixtieth.”')}
<p>A varga divides each rāśi into n parts and maps each part to a rāśi by a rule of its own. BPHS 6 names sixteen; the engines carry more, up to the D150 nāḍī-aṃśa. The Pūrṇāṅka engine computes its vargas on exact rationals of the arcminute.</p>
<div class="extra"><p>Every varga with its rule, its locus and the engines carrying it; the worked chart in all of them, with every disagreement between engines listed.</p></div>`;
  h += `<h2 id="s27-1">27.1. The vargas and their rules</h2>`;
  h += table(`Vargas by engine; rule and locus as sphuta states them (vedic-ghadi's name where sphuta has none). ${src('sphuta L4-vibhaga/varga.ts allVargas; vedic-ghadi vargas.varga_metadata; BEO VARGAS, VARGAS_EXTENDED; SSP parashara-hora-vargas.js evaluateAll24Vargas; bharat-ephemeris-web computeChart vargas', `${C.sphuta} · ${C.ghadi} · ${C.beo} · ${C.ssp} · ${C.web}`)}`,
    ['D', 'Name', 'Rule (sphuta)', 'Locus', 'sphuta', 'ghadi', 'BEO', 'SSP', 'web'],
    all.map((n) => { const r = rule[n], m = meta.find((x) => x.n === n), e = has(n); return tr([n_(n), esc(r ? r[1] : m ? m.name_en : '—'), esc(r ? r[2] : '—'), esc(r ? r[3] : '—'), ...['sphuta', 'ghadi', 'beo', 'ssp', 'web'].map((k) => (e[k] ? '✓' : '—'))]); }), 'small tight');
  const K = [...G9, 'lagna'], dis = [];
  const rowsW = all.map((n) => tr([n_(n), ...K.map((k) => { const base = spV(k, n) ?? ghV(k, n) ?? beV(k, n); if (base == null) return '—'; const d = ENGV.filter(([e, f]) => { const v = f(k, n); return v != null && v !== base; });
    for (const [e, f] of d) dis.push([n, k, e, f(k, n), base]); return d.length ? `<b>${RA3[base]}*</b>` : RA3[base]; })]));
  h += `<h2 id="s27-2">27.2. The worked chart in every varga</h2><p>Each cell is the rāśi by sphuta (by vedic-ghadi or bharat-ephemeris-offline where sphuta lacks the varga); a star marks a cell where another engine carrying that varga gives a different rāśi (listed in §27.3).</p>`;
  h += table(`The worked chart's vargas. ${src('as in §27.1', `${C.sphuta} · ${C.ghadi} · ${C.beo} · ${C.ssp} · ${C.web}`)}`, ['D', ...K.map((k) => NM[k])], rowsW, 'small tight');
  h += `<h2 id="s27-3">27.3. Where the engines part</h2>`;
  if (dis.length) { h += table(`Every varga cell of the worked chart where an engine's rāśi differs from sphuta's (or the first engine's). ${src('as in §27.1', `${C.sphuta} · ${C.ghadi} · ${C.beo} · ${C.ssp} · ${C.web}`)}`, ['D', 'Graha', 'Engine', 'Its rāśi', 'sphuta\'s', '#Degree in rāśi (sphuta)'],
    dis.map(([n, k, e, v, b]) => tr([n_(n), NM[k], e, RASHI[v], RASHI[b], n_(f3(mod(k === 'lagna' ? LAG.sphuta : lonSP[k], 30)))])), 'small tight');
    const byE = {}; for (const d of dis) byE[d[2]] = (byE[d[2]] || 0) + 1;
    find(`Varga cells of the worked chart where an engine differs from sphuta: ${Object.entries(byE).map(([e, c]) => `${e} ${c}`).join(', ')} (vargas ${[...new Set(dis.map((d) => 'D' + d[0]))].join(', ')}); listed in §27.3.`); }
  else h += '<p>No engine differs from another in any cell.</p>';
  parts['10r-27-varga.html'] = h;
}

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// 28. Daśā
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const t = MER.daysOfJd(jdOf(W)), A = Math.floor(t), f = t - A;
  const S10 = O.evaluateOmniCosmicSystem({ ahargana: A, subDaySpanda: (BigInt(Math.round(f * 1e9)) * SL.N_SPANDAS / 1000000000n).toString(), latitudeDeg: SITE.lat, longitudeDeg: SITE.lon, elapsedYears: 10 });
  const moonBE = lonBE.candra, v0 = M.vimshottariAtJd(moonBE, be0.jd, be0.jd + 1e-6), y10 = M.yoginiAtJd(moonBE, be0.jd, be0.jd + 3652.5);
  const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');
  const spSys = ['vimshottari', ...sp0.od.map((o) => o.system)], ghSys = ['vimshottari'], beSys = ['vimshottari', 'yogini', 'kalachakra'], ssSys = ['vimshottari', 'ashtottari', 'yogini'];
  const inS = (list, slug) => list.some((x) => { const a = norm(x), b = norm(slug); return a === b || a.slice(0, 6) === b.slice(0, 6); });
  const grab = (repo, file, re) => { const m = atHead(repo, file).match(re); return m ? m[1] : '—'; };
  const BY = [['sphuta (L4-vibhaga/nakshatra.ts)', grab(REPO.sphuta, 'engine-src/L4-vibhaga/nakshatra.ts', /budha:\s*(\d+)/)], ['vedic-ghadi (vimshottari.py)', grab(REPO.ghadi, 'backend/vedic_ghadi/vimshottari.py', /\("Mercury",\s*(\d+)\)/)],
    ['bharat-ephemeris-offline (dasha.js YEARS)', String(DA.YEARS[DA.LORDS.indexOf('Budha')])], ['bharat-ephemeris-offline (math-core.js VIMSHOTTARI_YEARS)', String(M.VIMSHOTTARI_YEARS.Budha)],
    ['SSP (parashara-dasha-engine.js)', String((PD.VIMSHOTTARI_LORDS.find((x) => x.lord === 'Mercury') || {}).years)], ['bharat-ephemeris-web (lib/dasha.ts VIMSHOTTARI_YEARS)', ((atHead(REPO.web, 'lib/dasha.ts').match(/VIMSHOTTARI_YEARS[^=]*=\s*\{([^}]*)\}/) || [])[1] || '').match(/Budha"?\s*:\s*(\d+)/)?.[1] ?? '—']];
  const budhaYears = BY.map(([e, v]) => `${e} ${v}`).join('; ');
  let h = `<h1 id="s28">28. Daśā, the periods · <span class="sa">दशा</span></h1>
${bphsBox(46, [12, 14], '“Beginning from Kṛttikā, three times over, the lords of the daśās are in order Ā(ditya), Ca(ndra), Ku(ja), Rā(hu), Gu(ru), Śa(ni), Bu(dha), Ke(tu), Śu(kra). A full life was declared before to be a hundred and twenty years; in Kali, therefore, the Viṃśottarī daśā is the principal one.”')}
<p>A daśā system divides a life into periods ruled in turn by grahas (or rāśis), each divided again in the same proportions. The starting point is the Moon's nakṣatra at birth: the part of the nakṣatra still to run is the balance of the first period. The engines differ in the year they count in, which moves every date after the first.</p>
<p class="note">Of the years of the nine lords, BPHS 46.15 in this witness reads “नवचन्द्रा” (19) twice, where Budha's seventeen stands in the usual text; the box quotes 46.12 and 46.14 instead. Budha's years as each engine carries them: ${budhaYears}.</p>
<div class="extra"><p>The systems each engine carries; the worked chart, taken as a birth, with its Viṃśottarī periods at birth and ten years on; the other systems ten years on.</p></div>`;
  find('corpus/bphs/canon.json (witness-a) 46.15 reads “नृपाला नवचन्द्राश्च नवचन्द्रा नगा नखाः”: Budha\'s years read as 19 (नवचन्द्रा) where the usual text has 17 (नगचन्द्राः); the engines carry: ' + budhaYears + '.');
  h += `<h2 id="s28-1">28.1. The systems</h2>`;
  h += table(`Daśā systems: bharat-ephemeris-web's catalogue (cycle, number of periods, the source it names) and which engines compute each. ${src('bharat-ephemeris-web lib/dasha-catalog.ts DASHA_CATALOG; sphuta L5-kalacakra (vimshottari.ts, other-dashas.ts surveyEligibility); vedic-ghadi vimshottari.py; BEO math-core.js vimshottariAtJd, yoginiAtJd, kalachakra.js; SSP parashara-dasha-engine.js', `${C.web} · ${C.sphuta} · ${C.ghadi} · ${C.beo} · ${C.ssp}`)}`,
    ['System', '#Years', '#Periods', 'Source named', 'web', 'sphuta', 'ghadi', 'BEO', 'SSP'],
    WB.catalog.map((d) => tr([`${esc(d.iast)} <span class="dev">${esc(d.sa)}</span>`, n_(d.cycleYears), n_(d.periodCount), esc(d.source), '✓', inS(spSys, d.slug) ? '✓' : '—', inS(ghSys, d.slug) ? '✓' : '—', inS(beSys, d.slug) ? '✓' : '—', inS(ssSys, d.slug) ? '✓' : '—'])), 'small tight');
  const spB = sp0.vimAt.birth, sp10 = sp0.vimAt.plus10, gB = gh0.dasha.birth, g10 = gh0.dasha.plus10;
  const LV = ['Mahā', 'Antara', 'Pratyantara', 'Sūkṣma', 'Prāṇa'], jdIso = (s) => new Date(s).getTime() / 864e5 + 2440587.5;
  const gl = (x) => NM[FROM_EN[x]] || x, sl = (x) => NM[x] || x;
  const row = (lv, s, g) => tr([LV[lv], s ? sl(s[1]) : '—', s ? isoIst(s[2]) : '—', s ? isoIst(s[3]) : '—', g ? gl(g[0]) : '—', g && s ? n_(f1((g[1] - jdIso(s[2])) * 1440)) : '—', g && s ? n_(f1((g[2] - jdIso(s[3])) * 1440)) : '—']);
  h += `<h2 id="s28-2">28.2. Viṃśottarī: the worked chart as a birth</h2><p>The Moon of the worked chart stands in ${NAK[sp0.grahas.candra.nak]}, whose lord begins the sequence. sphuta's periods in IST, and vedic-ghadi's starts and ends against sphuta's, in minutes.</p>`;
  for (const [nm, S, G] of [['at the birth', spB, gB], ['ten years on', sp10, g10]]) h += table(`Viṃśottarī ${nm}. ${src('sphuta dashaAt; vedic-ghadi vimshottari.dasha_at', `${C.sphuta} · ${C.ghadi}`)}`, ['Level', 'Lord (sphuta)', 'From (IST)', 'To (IST)', 'Lord (ghadi)', '#Start ghadi − sphuta (min)', '#End (min)'], S.map((s, i) => row(i, s, G[i])), 'small keep');
  const vb = sp0.vimBirth, ssb = ss0.dashas.vimsottari.birthBalance, wr = wb0.dasha.running['mahā'] || Object.values(wb0.dasha.running)[0];
  h += table(`The first period at birth, five engines. ${src('sphuta vimshottariBirthState; vedic-ghadi dasha_at; BEO vimshottariAtJd; SSP computeDashaBalanceAtBirth; bharat-ephemeris-web computeChart dasha.running', `${C.sphuta} · ${C.ghadi} · ${C.beo} · ${C.ssp} · ${C.web}`)}`,
    ['Engine', 'First lord', 'First period ends (IST)', '#End − sphuta (min)', 'The year it counts (its own words)'], [
      tr(['sphuta', sl(spB[0][1]), isoIst(spB[0][3]), n_('0.0'), esc(`${vb.yearDays ?? '—'} days (${vb.basisName ?? '—'})`)]),
      tr(['vedic-ghadi', gl(gB[0][0]), istOf(gB[0][2]), n_(f1((gB[0][2] - jdIso(spB[0][3])) * 1440)), '—']),
      tr(['bharat-ephemeris-offline', esc(v0.maha.lord), istOf(v0.maha.endJd), n_(f1((v0.maha.endJd - jdIso(spB[0][3])) * 1440)), '—']),
      tr(['SSP', esc(ssb.startingLord), istOf(JDW + ssb.balanceDaysFloat), n_(f1((JDW + ssb.balanceDaysFloat - jdIso(spB[0][3])) * 1440)), 'saura years of the text, exact: balance ' + esc(ssb.balanceYears) + ' y']),
      tr(['bharat-ephemeris-web', esc(wr.lord), istOf(wr.end_jd), n_(f1((wr.end_jd - jdIso(spB[0][3])) * 1440)), '—'])], 'small keep');
  const lordAt = (p, q) => (p.children || []).find((c) => c.startJD <= q && c.endJD > q);
  const odr = sp0.od.map((o) => { const p = o.at10 && o.at10.periods && o.at10.periods[0]; const c = p && lordAt(p, JDW + 3652.5); return tr([esc(o.system), o.eligible ? 'yes' : 'no', esc(o.reason || '—'), p ? `${esc(NM[p.lord] || p.lord)} → ${esc(c ? NM[c.lord] || c.lord : '—')}` : '—']); });
  h += `<h2 id="s28-3">28.3. The other systems, ten years on</h2>`;
  h += table(`sphuta's other daśās for the worked chart as a birth: whether the chart activates each, and the running mahā → antara ten years on. ${src('sphuta other-dashas.ts surveyEligibility, computeOtherDasha, otherDashaAt', C.sphuta)}`, ['System', 'Active', 'Why (sphuta\'s words)', 'Mahā → antara at +10 y'], odr, 'small keep');
  const pick = (x) => { if (!x) return '—'; const c = x.current || x.currentMahadasha || x.mahadasha || x.running || x; return esc(JSON.stringify(c, (k, v) => (typeof v === 'bigint' ? String(v) : v)).replace(/[{}"\[\]]/g, ' ').replace(/\s+/g, ' ').slice(0, 170)); };
  h += table(`Yoginī and Aṣṭottarī ten years on in the other engines. ${src('BEO yoginiAtJd; SSP computeYoginiDasha, computeAshtottariDasha (evaluateOmniCosmicSystem, elapsedYears 10, saura years)', `${C.beo} · ${C.ssp}`)}`, ['System', 'Engine', 'Running period (the engine\'s own record)'], [
    tr(['Yoginī', 'bharat-ephemeris-offline', esc(`${y10.maha.meta ? y10.maha.meta.name : y10.maha.key}${y10.maha.meta ? ` (${NM[y10.maha.meta.lord] || y10.maha.meta.lord})` : ''}`)]),
    tr(['Yoginī', 'SSP', pick(S10.dashas.yogini)]), tr(['Aṣṭottarī', 'SSP', pick(S10.dashas.ashtottari)])], 'small keep');
  parts['10s-28-dasha.html'] = h;
}

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// 29. Jaimini, Tājika, special lagnas, upagrahas, yogas, sahams
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  // the inventory: every engine's exported names at its commit, matched against each feature
  const lsTree = (repo, dirs) => git(repo, 'ls-tree', '-r', '--name-only', 'HEAD', '--', ...dirs).trim().split('\n').filter(Boolean);
  const NAMES = { sphuta: [], ghadi: [], web: [], beo: [], ssp: [] };
  for (const f of lsTree(REPO.sphuta, ['engine-src/L3-akasha', 'engine-src/L4-vibhaga', 'engine-src/L5-kalacakra', 'engine-src/L6-bala', 'engine-src/L7-yoga']).filter((f) => f.endsWith('.ts')))
    for (const m of atHead(REPO.sphuta, f).matchAll(/^export (?:async )?function (\w+)/gm)) NAMES.sphuta.push([f.replace('engine-src/', ''), m[1]]);
  for (const f of lsTree(REPO.ghadi, ['backend/vedic_ghadi']).filter((f) => /\/[a-z_]+\.py$/.test(f)))
    for (const m of atHead(REPO.ghadi, f).matchAll(/^def ([a-z]\w*)/gm)) NAMES.ghadi.push([f.replace('backend/vedic_ghadi/', ''), m[1]]);
  for (const f of lsTree(REPO.web, ['lib']).filter((f) => /^lib\/[\w-]+\.ts$/.test(f)))
    for (const m of atHead(REPO.web, f).matchAll(/^export (?:async )?function (\w+)/gm)) NAMES.web.push([f, m[1]]);
  for (const [file, mod] of [['math-core.js', M], ['dasha.js', DA], ['kalachakra.js', KC]]) for (const k of Object.keys(mod)) if (typeof mod[k] === 'function') NAMES.beo.push([file, k]);
  for (const [file, mod] of [['parashara-shadbala.js', PS], ['parashara-hora-vargas.js', HV24], ['parashara-dasha-engine.js', PD], ['purnanka-bhava-guna-engine.js', BG], ['purnanka-gochar-transits.js', GO]]) for (const k of Object.keys(mod)) if (typeof mod[k] === 'function') NAMES.ssp.push([file, k]);
  const FEAT = [['Chara kārakas', /chara_?karaka|charakaraka|jaiminicharakarakas|computecharakarakas/i], ['Ārūḍha padas', /arudha/i], ['Upapada', /upapada/i], ['Argalā', /argal/i], ['Kārakāṃśa', /karakam?s/i],
    ['Special lagnas', /vishesh|visesa|speciallagna|special_lagna|horalagna|bhavalagna|ghati/i], ['Upagrahas', /upagraha|gulika|mandi|kala_vela/i], ['Yogas', /yoga(s|catalog|_|$)|detect_yogas|detectyogas|evaluateyogas|classicalyogas/i],
    ['Doṣas', /dosha|manglik|kaal?_?sarpa|kuja/i], ['Sahams', /saham/i], ['Tājika / varṣaphala', /tajika|varsha|muntha|ithasala|nakta|yamaya/i], ['Graha-yuddha', /yuddha/i],
    ['Bhṛgu-bindu', /bhrigu/i], ['Indu-lagna', /indu/i], ['Puṣkara', /pushkara/i], ['Mṛtyu-bhāga', /mrityu/i], ['Kakṣyā', /kakshya/i], ['Praśna', /prashna|prasna/i], ['KP', /^kp|computekp|krishnamurti/i], ['Gocara', /gochar|gocara|transit|sadesati|sade_sati/i]];
  const cell = (e, re) => { const m = NAMES[e].filter(([f, n]) => re.test(n)); if (!m.length) return '—'; const byF = {}; for (const [f, n] of m) (byF[f] = byF[f] || []).push(n);
    return Object.entries(byF).slice(0, 2).map(([f, ns]) => `${esc(f.replace(/^.*\//, ''))}: ${esc(ns.slice(0, 3).join(', '))}${ns.length > 3 ? ` +${ns.length - 3}` : ''}`).join('; ') + (Object.keys(byF).length > 2 ? ` (+${Object.keys(byF).length - 2} files)` : ''); };
  let h = `<h1 id="s29">29. Jaimini, Tājika, special lagnas, upagrahas, yogas and sahams</h1>
${bphsBox(29, [2], '“Counting from the lagna to the rāśi where the lagna\'s lord stands, the rāśi as many again from there is called the pada of the lagna.”')}
${bphsBox(32, [3], '“Among the grahas from the Sun, the ātmā is the graha with the most degrees; with the degrees equal, the one with more minutes; with those equal, more seconds.”')}
<p>Around the rāśi chart stand derived points and relations: the Jaimini kārakas and padas (BPHS 29–33), the special lagnas of the hour (BPHS 5), the shadow points (upagrahas, BPHS 25), the combinations (yogas, BPHS 34–42), and from the Tājika school the sahams and its own aspects. The engines carry different parts of it.</p>
<div class="extra"><p>An inventory made from the engines' own exported names, then the worked chart's kārakas, padas, special lagnas, upagrahas, yogas, sahams and Tājika aspects in every engine that has them.</p></div>`;
  h += `<h2 id="s29-1">29.1. Inventory</h2><p>Every exported function at each commit (sphuta's L3–L7 layers, vedic-ghadi's package, bharat-ephemeris-web's lib, bharat-ephemeris-offline's math-core, dasha and kalachakra, and the Pūrṇāṅka engine's jyotiṣa modules), matched by name against each feature. A dash means no exported name matched; a feature may still live inside another function.</p>`;
  h += table(`Feature × engine: the files and exported names that carry it. ${src('git ls-tree and the sources at each commit (a name match, not a reading of the code)', `${C.sphuta} · ${C.ghadi} · ${C.web} · ${C.beo} · ${C.ssp}`)}`, ['Feature', 'sphuta', 'vedic-ghadi', 'bharat-ephemeris-web', 'bharat-ephemeris-offline', 'SSP'],
    FEAT.map(([nm, re]) => tr([nm, ...['sphuta', 'ghadi', 'web', 'beo', 'ssp'].map((e) => cell(e, re))])), 'small tight');
  // 29.2 kārakas
  const R8 = ['AK', 'AmK', 'BK', 'MK', 'PiK', 'PK', 'GK', 'DK'];
  const kar = { sphuta: Object.fromEntries(sp0.chara.map((x) => [x[0], x[1]])), ghadi: Object.fromEntries(Object.entries(gh0.chara).map(([k, v]) => [k, FROM_EN[v]])),
    web: Object.fromEntries(wb0.chara.map((x) => [x.label_short, FROM_WEB[x.graha] || x.graha])),
    beo: Object.fromEntries(M.computeJaiminiCharaKarakas(be0.rows).karakas.map((x) => [x.karaka.code, x.key])),
    ssp: Object.fromEntries(Object.entries(ss0.advancedParashara.charaKarakas.charaKarakas || ss0.advancedParashara.charaKarakas).map(([k, v]) => [k, FROM_EN[v.graha.charAt(0).toUpperCase() + v.graha.slice(1)] || v.graha])) };
  const KE = ['sphuta', 'ghadi', 'web', 'beo', 'ssp'];
  h += `<h2 id="s29-2">29.2. Chara kārakas</h2>`;
  h += table(`The eight chara kārakas of the worked chart (Rāhu counted backward from 30°). ${src('sphuta charaKarakas; vedic-ghadi jaimini.chara_karakas; bharat-ephemeris-web computeChart chara_karakas; BEO computeJaiminiCharaKarakas; SSP computeJaiminiCharaKarakas (evaluateOmniCosmicSystem)', `${C.sphuta} · ${C.ghadi} · ${C.web} · ${C.beo} · ${C.ssp}`)}`,
    ['Kāraka', ...KE, '#Degree in rāśi (sphuta)'], R8.map((r) => { const s = sp0.chara.find((x) => x[0] === r); return tr([r, ...KE.map((e) => (kar[e][r] ? NM[kar[e][r]] || esc(kar[e][r]) : '—')), n_(s ? f3(s[2]) : '—')]); }), 'small keep');
  const seven = KE.filter((e) => !kar[e].PiK), eight = KE.filter((e) => kar[e].PiK);
  h += `<p class="note">${seven.length ? `${seven.join(' and ')} rank seven grahas (no Rāhu, so no Pitṛ-kāraka); ${eight.join(', ')} rank eight. BPHS 32.1–2 gives both counts.` : 'All five rank eight grahas.'}</p>`;
  const sp7 = Object.fromEntries((sp0.chara7 || []).map((x) => [x[0], x[1]]));
  for (const e of seven) for (const r of Object.keys(kar[e])) if (sp7[r] && kar[e][r] !== sp7[r]) find(`Chara kāraka ${r} (seven-graha count) of the worked chart: ${e} gives ${NM[kar[e][r]] || kar[e][r]} where sphuta's seven-graha count gives ${NM[sp7[r]]}.`);
  for (const r of R8) for (const e of eight.filter((x) => x !== 'sphuta')) if (kar[e][r] && kar[e][r] !== kar.sphuta[r]) find(`Chara kāraka ${r} of the worked chart: ${e} gives ${NM[kar[e][r]] || kar[e][r]} where sphuta gives ${NM[kar.sphuta[r]]}.`);
  // 29.3 padas
  const pad = { sphuta: Object.fromEntries(sp0.arudha.map((x) => [x[0] === 'AL' ? 1 : x[0] === 'UL' ? 12 : +String(x[0]).replace(/\D/g, ''), x[1]])), ghadi: Object.fromEntries(Object.entries(gh0.arudha).map(([k, v]) => [+k, v])),
    web: Object.fromEntries(wb0.arudhas.map((x) => [x.bhava_idx + 1, x.arudha_rashi_idx])), beo: Object.fromEntries(M.computeArudhaPadas(be0.lagna, be0.rows).map((x) => [x.house, x.rashiIndex])),
    ssp: Object.fromEntries(Object.values(ss0.advancedParashara.arudhaPadas).map((x) => [x.house, x.arudhaSign])) };
  h += `<h2 id="s29-3">29.3. Ārūḍha padas</h2>`;
  h += table(`The pada of each bhāva in the worked chart (rāśi). ${src('sphuta arudhaPadas; vedic-ghadi jaimini.all_arudhas; bharat-ephemeris-web computeChart arudhas; BEO computeArudhaPadas; SSP computeArudhaPadas', `${C.sphuta} · ${C.ghadi} · ${C.web} · ${C.beo} · ${C.ssp}`)}`,
    ['Bhāva', ...KE], Array.from({ length: 12 }, (_, i) => tr([i === 0 ? '1 (AL)' : i === 11 ? '12 (UL)' : String(i + 1), ...KE.map((e) => (pad[e][i + 1] != null ? RA3[pad[e][i + 1]] : '—'))])), 'small keep');
  const pd = []; for (let i = 1; i <= 12; i++) for (const e of KE.slice(1)) if (pad[e][i] != null && pad[e][i] !== pad.sphuta[i]) pd.push(`${e} A${i}`);
  if (pd.length) { h += `<p class="note">Different from sphuta: ${pd.join(', ')}.</p>`; find(`Ārūḍha padas of the worked chart that differ from sphuta's: ${pd.join(', ')} (the engines read the exceptions of BPHS 29 / JS 1.1.29–30 differently).`); }
  // 29.4 special lagnas
  const sunBE = lonBE.surya, moonBE = lonBE.candra, slB = M.computeSpecialLagnas(be0.jd, SITE.lat, SITE.lon, sunBE, moonBE, be0.lagna, SITE.tz, 'drik'), slS = ss0.specialLagnas, slP = sp0.vlagna || {};
  const sspSunrise = MER.jdOfDays(ss0.bhavas.lagnaAndMC.sunriseAhargana);   // the orchestrator's sunrise is on the engine's day (D13)
  h += `<h2 id="s29-4">29.4. The special lagnas (BPHS 5)</h2><p>Each counts from the Sun at sunrise: the bhāva-lagna one rāśi per five ghaṭīs, the horā-lagna one per two and a half, the ghaṭī-lagna one per ghaṭī. They therefore turn on the sunrise each engine finds and on how it counts the ghaṭīs.</p>`;
  h += table(`Special lagnas of the worked chart. ${src('sphuta computeVisheshaLagna (with its own trueDayAt sunrise); BEO computeSpecialLagnas (drik); SSP computeParasharaSpecialLagnas (evaluateOmniCosmicSystem)', `${C.sphuta} · ${C.beo} · ${C.ssp}`)}`,
    ['', 'sphuta', 'bharat-ephemeris-offline', 'SSP'], [
      tr(['Sunrise (IST)', sp0.sunrise ? istOf(sp0.sunrise.jdUT) : '—', istOf(slB.sunriseJd), istOf(sspSunrise)]),
      tr(['Bhāva-lagna', slP.bhavaLagnaDeg != null ? dms(slP.bhavaLagnaDeg) : '—', dms(slB.bhavaLagna.deg), dms(slS.bhavaLagna.totalLongitudeDeg)]),
      tr(['Horā-lagna', slP.horaLagnaDeg != null ? dms(slP.horaLagnaDeg) : '—', dms(slB.horaLagna.deg), slS.horaLagna ? dms(slS.horaLagna.totalLongitudeDeg) : '—']),
      tr(['Ghaṭī-lagna', slP.ghatikaLagnaDeg != null ? dms(slP.ghatikaLagnaDeg) : '—', dms(slB.ghatiLagna.deg), (slS.ghatiLagna || slS.ghatikaLagna) ? dms((slS.ghatiLagna || slS.ghatikaLagna).totalLongitudeDeg) : '—']),
      tr(['Their rule for the hour', esc(`hours since sunrise ${sp0.sunrise ? f3(sp0.sunrise.hours) : '—'}`), esc(slB.ishtaRule), esc(`iṣṭakāla ${slS.ishtakala.ghatis} ghaṭīs`)])], 'small keep');
  find(`sphuta computeVisheshaLagna without a SunriseContext falls back to “sunrise ≈ local noon − 6h” and the instantaneous Sun; for the worked chart (05:30 IST, before sunrise) it gives ${sp0.vlagnaFallback ? f3(sp0.vlagnaFallback.hoursSinceSunrise) : '—'} hours since sunrise, against ${sp0.sunrise ? f3(sp0.sunrise.hours) : '—'} from its own trueDayAt.`);
  // 29.5 upagrahas
  const U = { ghadi: gh0.upagraha, beo: M.computeUpagrahas(sunBE, be0.jd, SITE.lat, SITE.lon, SITE.tz, 'drik'), ssp: ss0.upagrahas };
  const un = (s) => String(s).toLowerCase().replace(/deg$/, '').replace(/[^a-z]/g, '').replace('indrachapa', 'indracapa').replace('parivesha', 'parivesa').replace('mrityu', 'mrtyu').replace(/^yamaghanta$/, 'yamaghantaka');
  const uval = (e, k) => { const o = U[e]; for (const [kk, v] of Object.entries(o)) if (un(kk) === k) return typeof v === 'object' && v ? v.deg : v; return null; };
  const ukeys = [...new Set([...Object.keys(U.ghadi), ...Object.keys(U.beo), ...Object.keys(U.ssp)].map(un))].filter((k) => k && k !== 'tier' && ['ghadi', 'beo', 'ssp'].some((e) => Number.isFinite(uval(e, k))));
  h += `<h2 id="s29-5">29.5. Upagrahas (BPHS 25)</h2>`;
  h += table(`Upagrahas of the worked chart: the five counted from the Sun, and the kāla-velās of the day's divisions. ${src('vedic-ghadi upagraha.upagrahas; BEO computeUpagrahas (drik); SSP computeParasharaUpagrahas', `${C.ghadi} · ${C.beo} · ${C.ssp}`)}`, ['Upagraha', 'vedic-ghadi', 'bharat-ephemeris-offline', 'SSP'],
    ukeys.map((k) => tr([k.charAt(0).toUpperCase() + k.slice(1), ...['ghadi', 'beo', 'ssp'].map((e) => { const v = uval(e, k); return Number.isFinite(v) ? dms(v) : '—'; })])), 'small keep');
  // 29.6 yogas
  const ghY = gh0.yogas.filter((y) => y.present), wbY = wb0.yogas.filter((y) => y.present), beY = M.computeClassicalYogas(be0.rows, be0.lagna);
  h += `<h2 id="s29-6">29.6. Yogas</h2>`;
  h += table(`Yogas found in the worked chart. ${src('sphuta evaluateYogasFromAkasha; vedic-ghadi yogas.detect_yogas; bharat-ephemeris-web computeChart yogas; BEO computeClassicalYogas', `${C.sphuta} · ${C.ghadi} · ${C.web} · ${C.beo}`)}`, ['Engine', '#Evaluated', '#Present', 'Present'], [
    tr(['sphuta', n_(sp0.yogas.count), n_(sp0.yogas.present.length), esc(sp0.yogas.present.map((y) => y[1]).join(', '))]),
    tr(['vedic-ghadi', n_(gh0.yogas.length), n_(ghY.length), esc(ghY.map((y) => y.name).join(', '))]),
    tr(['bharat-ephemeris-web', n_(wb0.yogas.length), n_(wbY.length), esc(wbY.map((y) => y.iast || y.key).join(', '))]),
    tr(['bharat-ephemeris-offline', '—', n_(beY.length), esc(beY.map((y) => y.name).join(', '))])], 'small tight');
  // 29.7 sahams and Tājika
  h += `<h2 id="s29-7">29.7. Sahams and the Tājika aspects</h2>`;
  h += table(`sphuta's sahams of the worked chart. ${src('sphuta L4-vibhaga/sahama.ts computeSahamas', C.sphuta)}`, ['Saham', '', 'Place', 'From'], sp0.sahama.map((s) => tr([esc(s[0]), `<span class="dev">${esc(s[1])}</span>`, dms(s[2]), `${NM[s[3]]} − ${NM[s[4]]}`])), 'small tight');
  const tg = gh0.tajika.filter((x) => x[2] && typeof x[2] === 'object' && x[2].name), tw = wb0.tajikaAspects || [];
  h += table(`Tājika aspects among the seven in the worked chart. ${src('vedic-ghadi varshaphala.tajika_aspect; bharat-ephemeris-web lib/tajika.ts tajikaAspects', `${C.ghadi} · ${C.web}`)}`, ['Pair', 'vedic-ghadi', 'bharat-ephemeris-web'],
    [...new Set([...tg.map((x) => `${FROM_EN[x[0]]}|${FROM_EN[x[1]]}`), ...tw.map((x) => `${FROM_WEB[x.a]}|${FROM_WEB[x.b]}`)])].map((p) => { const [a, b] = p.split('|'); const g = tg.find((x) => FROM_EN[x[0]] === a && FROM_EN[x[1]] === b), w = tw.find((x) => FROM_WEB[x.a] === a && FROM_WEB[x.b] === b);
      return tr([`${NM[a]} – ${NM[b]}`, g ? esc(`${g[2].name}, orb ${f2(g[2].orb)}°`) : '—', w ? esc(`${w.saType || w.type}, ${f2(w.orb_deg)}° from exact${w.applying ? ', applying' : ''}`) : '—']); }), 'small keep');
  parts['10t-29-jaimini-tajika-yoga.html'] = h;
}

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// 30. Gocara
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const PB = JSON.parse(atHead(REPO.ssp, 'bija-patra.json')).params, KEY = { shani: 'saturn', guru: 'jupiter', rahu: 'rahu' };
  const lonAt = (jd, g) => BM.grahasAt(MER.daysOfJd(jd), PB)[KEY[g]].lam;   // grahasAt takes the engine's day and carries it to the record's (rule A)
  const j0 = jdOf([2026, 1, 1, 0, 0]), j1 = jdOf([2027, 1, 1, 0, 0]), ev = [];
  for (const g of Object.keys(KEY)) {
    const part = (x, n) => Math.floor(mod(x) / (360 / n));
    let a = j0, la = lonAt(a, g);
    for (let b = a + 1; b <= j1 + 1e-9; b += 1) { const lb = lonAt(b, g);
      for (const [n, kind] of [[12, 'rāśi'], [27, 'nakṣatra']]) if (part(la, n) !== part(lb, n)) { let x = a, y = b; for (let i = 0; i < 40; i++) { const m = (x + y) / 2; if (part(lonAt(m, g), n) === part(la, n)) x = m; else y = m; }
        const to = part(lb, n); ev.push([y, g, kind, kind === 'rāśi' ? RASHI[part(la, 12)] : NAK[part(la, 27)], kind === 'rāśi' ? RASHI[to] : NAK[to], wrap(lb - la) < 0]); }
      a = b; la = lb; } }
  ev.sort((p, q) => p[0] - q[0]);
  let h = `<h1 id="s30">30. Gocara, the transits · <span class="sa">गोचर</span></h1>
${bphsBox(72, [31], '“Gocara is to be looked to so long as the aṣṭaka is not obtained; once the aṣṭavarga is obtained, gocara becomes fruitless.”')}
<p>Gocara reads the grahas of the day against the birth chart, counted from the natal Moon: each transiting graha is favourable in certain houses from it, and that favour is obstructed (vedha) when another graha stands in the paired house. Śani's passage through the twelfth, first and second from the Moon is the sāḍe-sātī. BPHS treats transits within the aṣṭakavarga (BPHS 66–72); the Pūrṇāṅka engine carries the house-and-vedha rules as tables.</p>
<div class="extra"><p>The 2026 movements of Śani, Guru and Rāhu through the rāśis and nakṣatras, the rule tables, and the gocara of each month of 2026 for the worked chart taken as a birth.</p></div>`;
  h += `<h2 id="s30-1">30.1. Śani, Guru and Rāhu in 2026</h2><p>Every crossing of a rāśi or nakṣatra boundary in 2026 by the bīja tier (the record of Khaṇḍa IV's opening), found day by day and bisected to the second.</p>`;
  h += table(`Ingresses of 2026 (IST). ${src('SSP bija-samskara.js grahasAt with bija-patra.json', C.ssp)}`, ['Instant (IST)', 'Graha', 'Boundary', 'From', 'To', 'Motion'],
    ev.map((e) => tr([istOf(e[0]), NM[e[1]], e[2], e[3], e[4], e[5] ? 'backward' : 'forward'])), 'small keep');
  h += `<h2 id="s30-2">30.2. The rules</h2>`;
  const GE = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];
  h += table(`Favourable houses from the natal Moon and their vedha (obstructing) houses. ${src('SSP purnanka-gochar-transits.js GOCHARA_BENEFIC_HOUSES, VEDDHA_PAIRS', C.ssp)}`, ['Graha', 'Favourable houses', 'Vedha (favourable house → obstructing house)'],
    GE.map((g) => tr([NM[FROM_EN[g]], GO.GOCHARA_BENEFIC_HOUSES[g].join(', '), Object.entries(GO.VEDDHA_PAIRS[g] || {}).map(([a, b]) => `${a}→${b}`).join(', ')])), 'small keep');
  // 30.3 the months of 2026 for the worked chart as a birth
  const natal = { moonRashiIdx: rashiOf(lonSP.candra), moonNakshatra: sp0.grahas.candra.nak + 1, lagnaRashiIdx: rashiOf(LAG.sphuta) };
  const rows = []; for (let m = 1; m <= 12; m++) { const d = SP.daily.find((x) => x.date[1] === m && x.date[2] === 1); const pos = Object.fromEntries(G9.map((g) => [EN[g], d.lon[g]]));
    const r = GO.evaluateFullGochara(natal, pos), cellG = (k) => { const x = r.transits[k]; return `${x.houseFromMoon}${GO.GOCHARA_BENEFIC_HOUSES[k].includes(x.houseFromMoon) ? (x.hasVeddha ? ' fav., vedha' : ' fav.') : ''}`; };
    rows.push(tr([ymd(d.date), cellG('Saturn'), cellG('Jupiter'), cellG('Rahu'), esc(r.sadeSati.isSadeSati ? r.sadeSati.phase : (r.sadeSati.dhayyaType || '—')), esc(r.transits.Moon.tarabala ? r.transits.Moon.tarabala.taraName : '—'), n_(r.compositeTransitScore)])); }
  h += `<h2 id="s30-3">30.3. The worked chart as a birth: each month of 2026</h2><p>Natal Moon in ${RASHI[natal.moonRashiIdx]} (${NAK[natal.moonNakshatra - 1]}), lagna ${RASHI[natal.lagnaRashiIdx]}. On the first of each month at 05:30 IST: the house from the natal Moon of Śani, Guru and Rāhu (“fav.” where favourable, “vedha” where obstructed), Śani's sāḍe-sātī phase or ḍhaiyā, the Moon's tārā, and the module's composite score.</p>`;
  h += table(`Gocara of 2026 for the worked chart. ${src('SSP purnanka-gochar-transits.js evaluateFullGochara on sphuta\'s daily places (data/drishti-2026.json)', `${C.ssp} · ${C.sphuta}`)}`, ['Date', 'Śani', 'Guru', 'Rāhu', 'Sāḍe-sātī / ḍhaiyā', 'Candra\'s tārā', '#Score'], rows, 'small keep');
  h += `<p class="note">The Pūrṇāṅka engine's orchestrator also reports a gocara, but for natal values of its own defaults (Moon in Dhanu, lagna Vṛṣabha) and an age of 32.5 years, not for the moment it is given; this chapter calls the module directly.</p>`;
  find('SSP omni-cosmic-orchestrator.js evaluateOmniCosmicSystem: its gochara and its current daśā hierarchy use default natal values (Moon in Dhanu, lagna Vṛṣabha) and a default elapsedYears of 32.5, not the instant passed in; only the janma balance follows the instant.');
  parts['10u-30-gocara.html'] = h;
}

module.exports = { parts, FIND, SP, GH, WB, BE, SS };
if (require.main === module) { for (const [f, h] of Object.entries(parts)) { fs.writeFileSync(path.join(OUT, f), h); console.log('wrote', f, h.length); }
  fs.writeFileSync(path.join(__dirname, 'gen-jyotisha.findings.json'), JSON.stringify({ commits: Object.fromEntries(Object.entries(H).map(([k, v]) => [k, v.h])), findings: FIND }, null, 1) + '\n'); }
