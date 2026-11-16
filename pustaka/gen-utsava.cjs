// gen-utsava.cjs — Khaṇḍa III (उत्सव और मुहूर्त) of edition 2: the Khaṇḍa's title, chapter 19 (the festival rules, side by
// side in the three engines that carry them) and chapter 20 (the festival calendar 2026–2030). Every number in parts/10h…10j
// is produced here (run: node gen-utsava.cjs). Read-only on the engines: the one engine's text tier (bharat-ephemeris, yantra/patha:
// utsava.js and its tiers, on the D13 day; the site from yantra/meridian.js) is loaded after git reports it unmodified; sphuta's
// festival arm runs in a child process (node --experimental-strip-types) on an export of its commit (git archive; its working tree
// may carry uncommitted files) and bharat-ephemeris-web's in another (its own vite-node), each at its commit; their sources are
// read with git show HEAD:….
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const sha12 = (f) => require('crypto').createHash('sha256').update(require('fs').readFileSync(f)).digest('hex').slice(0, 12);

const R = path.resolve(__dirname, '..') + '/yantra/patha/', MER = require('../yantra/meridian.js');
const HOME = require('os').homedir() + '/';
const SPH = [HOME + 'Projects/01_KHAGOLA_CORE_ENGINES/sphuta/', HOME + 'Projects/sphuta/'].find((d) => fs.existsSync(d)) || (HOME + 'Projects/01_KHAGOLA_CORE_ENGINES/sphuta/');
const WEB = [HOME + 'Projects/03_BHARAT_EPHEMERIS_WEB_APP/bharat-ephemeris-web/', HOME + 'Projects/bharat-ephemeris-web/'].find((d) => fs.existsSync(d)) || (HOME + 'Projects/03_BHARAT_EPHEMERIS_WEB_APP/bharat-ephemeris-web/');
const HARVEST = HOME + 'Documents/04_Research_Datasets_And_Evidence/BE_Documentary_Work/BE-doc-work/harvest/INDEX.md';
const OUT = path.join(__dirname, 'parts');
const YEARS = [2026, 2027, 2028, 2029, 2030];

const git = (repo, ...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 });
const headOf = (repo) => { const [h, d] = git(repo, 'log', '-1', '--format=%h %cs').trim().split(' '); return { h, d }; };
const BEO = headOf(R), SPHH = headOf(SPH), WEBH = headOf(WEB);
const atHead = (repo, file) => git(repo, 'show', `HEAD:./${file}`);
// a repository's commit, exported to a temporary folder (its node_modules linked): a run there is a run at the commit
const exportHead = (repo) => { const d = fs.mkdtempSync('/tmp/gen-utsava-head-'); execFileSync('sh', ['-c', `git -C "${repo}" archive HEAD | tar -x -C "${d}"`]);
  if (fs.existsSync(repo + 'node_modules')) fs.symlinkSync(repo + 'node_modules', path.join(d, 'node_modules')); return d + '/'; };
const clean = (repo, files) => { const d = git(repo, 'status', '--porcelain', '--', ...files).trim(); if (d) throw new Error(`gen-utsava: ${repo} differs from its commit:\n${d}`); };
clean(R, ['utsava.js', 'panchanga.js', 'ss-tier.js', 'sphuta.js', 'dhruva.js', 'kala-dvara.js', 'ss-udaya.js', 'utsava.test.js', '../meridian.js']);
const SPHX = exportHead(SPH);                                 // sphuta at its commit
clean(WEB, ['lib/utsavas.ts', 'lib/utsavas.test.ts', 'lib/bharat-substrate', 'lib/substrate.ts']);

const ST = require(R + 'ss-tier.js'), K = require(R + 'kala-dvara.js'), P = require(R + 'panchanga.js');
const SSED = atHead(R, 'editions/surya-siddhanta-full-edition.html').split('\n');

// the places (inputs): Ujjayinī as in gen-tables.cjs, and four cities for the comparison
const SITES = [
  // Ujjayinī: the Mahākāleśvara jyotirliṅga (yantra/meridian.js)
  { id: 'ujjayini', name: 'Ujjayinī', lat: MER.UJJAYINI_LAT_DEG, lon: MER.MERIDIAN_DEG }, { id: 'delhi', name: 'Dillī', lat: 28.6139, lon: 77.2090 },
  { id: 'varanasi', name: 'Vārāṇasī', lat: 25.3176, lon: 82.9739 }, { id: 'chennai', name: 'Cennai', lat: 13.0827, lon: 80.2707 },
  { id: 'kolkata', name: 'Kolkātā', lat: 22.5726, lon: 88.3639 }];
const siteOf = (s) => ({ latitude: s.lat, deshantara: s.lon - MER.MERIDIAN_DEG });   // deśāntara from the D13 meridian
const TZ = 5.5;

// ── formatting ──────────────────────────────────────────────────────────────────────────────────────────
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const grp = (x) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const ymd = (c) => `${c.year}-${String(c.month).padStart(2, '0')}-${String(c.day).padStart(2, '0')}`;
const jdOfKali = (t) => MER.jdOfDays(t);                  // the engine's civil day (D13) → JD
const istOf = (jd, sec = false) => new Date((jd - 2440587.5) * 864e5 + TZ * 36e5).toISOString().replace('T', ' ').slice(0, sec ? 19 : 16);
const istK = (t, sec) => istOf(jdOfKali(t), sec);
const hm = (t) => istK(t).slice(11, 16);
const dayOfK = (t) => istK(t).slice(0, 10);
const VARA = ['Ravi', 'Soma', 'Maṅgala', 'Budha', 'Guru', 'Śukra', 'Śani'];
const varaOfDate = (iso) => { const [y, m, d] = iso.split('-').map(Number); return VARA[(new Date(Date.UTC(y, m - 1, d)).getUTCDay())]; };
const src = (what, commit = `bharat-ephemeris ${BEO.h}`) => `<span class="src">source: ${what} · ${commit}</span>`;
const table = (cap, head, rows, cls = 'small') => `<table class="${cls}"><caption>${cap}</caption><thead><tr>${head.map((h) => (h.startsWith('#') ? `<th class="n">${h.slice(1)}</th>` : `<th>${h}</th>`)).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
const tr = (cells, cls = '') => `<tr${cls ? ` class="${cls}"` : ''}>${cells.map((c) => (c && typeof c === 'object' ? `<td class="${c.c}">${c.v}</td>` : `<td>${c}</td>`)).join('')}</tr>`;
const n_ = (v) => ({ c: 'n', v });
const shastra = (loc, v, t) => `<div class="shastra"><div class="loc">${loc}</div><div class="v">${v}</div><div class="t">${t}</div></div>`;
function ssVerse(id) {
  const i = SSED.findIndex((l) => l.includes(`id="v${id}"`)); if (i < 0) throw new Error('no SS verse ' + id);
  let j = i; while (!SSED[j].includes('<div class="sa">')) j++;
  return { text: SSED[j].replace(/^.*?<div class="sa">/, '').replace(/<\/div>.*$/, '').replace(/\s*<br>\s*/g, '<br>'), line: j + 1 };
}
const findings = [];
const parts = {};

// ── BEO: the two tiers that carry utsava.js ───────────────────────────────────────────────────────────
const TIERS = { def: { opts: { samskara: ST.DEFAULT_SAMSKARA } }, txt: { opts: { samskara: null } } };
for (const T of Object.values(TIERS)) { T.U = ST.utsava(T.opts); T.label = ST.label(T.opts); }
const kaliOf = (y, m = 1, d = 1) => K.kaliDayFromCivil({ calendar: 'gregorian', year: y, month: m, day: d });
const FEST = {};                                       // FEST[tier][site][year] = festivals
for (const [tk, T] of Object.entries(TIERS)) { FEST[tk] = {}; for (const s of SITES) { FEST[tk][s.id] = {};
  for (const y of YEARS) { const f = T.U.festivals(kaliOf(y), kaliOf(y + 1), siteOf(s)); FEST[tk][s.id][y] = f;
    if (f.unplaced.length) findings.push(['utsava.js', `${tk} ${s.id} ${y}: unplaced ${JSON.stringify(f.unplaced)}`]); } } }

// ── sphuta and bharat-ephemeris-web, each in its own process at its commit ───────────────────────────────
const tmp = fs.mkdtempSync('/tmp/gen-utsava-');
fs.writeFileSync(path.join(tmp, 'sphuta.mts'), `import { utsavaYear, FESTIVAL_RULES } from ${JSON.stringify(SPHX + 'engine-src/L4-vibhaga/utsava.ts')}
const site = { latDeg: ${MER.UJJAYINI_LAT_DEG}, lonDeg: ${MER.MERIDIAN_DEG}, altM: 0, name: "Ujjayinī" }
const out: any = { rules: FESTIVAL_RULES, years: {} }
for (const y of ${JSON.stringify(YEARS)}) out.years[y] = utsavaYear(y, site)
process.stdout.write(JSON.stringify(out))`);
const SP = JSON.parse(execFileSync('node', ['--experimental-strip-types', path.join(tmp, 'sphuta.mts')], { cwd: SPHX, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }));
fs.writeFileSync(path.join(tmp, 'web.ts'), `import { computeUtsavas } from ${JSON.stringify(WEB + 'lib/utsavas.ts')}
const out: any = {}
for (const y of ${JSON.stringify(YEARS)}) out[y] = computeUtsavas(y).map((u: any) => ({ id: u.id, date: u.date, type: u.type, name: u.name && u.name.iast, basis: u.basis }))
process.stdout.write(JSON.stringify(out))`);
const WB = JSON.parse(execFileSync(path.join(WEB, 'node_modules/.bin/vite-node'), [path.join(tmp, 'web.ts')], { cwd: WEB, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }));
fs.rmSync(tmp, { recursive: true }); fs.rmSync(SPHX, { recursive: true, force: true });

// bharat-ephemeris-web's rule table, read from its source at the commit (an array of plain object literals)
const webSrc = atHead(WEB, 'lib/utsavas.ts');
const arrayLiteral = (src, marker) => { const i = src.indexOf(marker); if (i < 0) throw new Error('no ' + marker); let j = src.indexOf('[', i + marker.length - 1), depth = 0, k = j;
  for (; k < src.length; k++) { const ch = src[k]; if (ch === '[') depth++; else if (ch === ']') { depth--; if (!depth) break; } else if (ch === '"' || ch === "'" || ch === '`') { const q = ch; k++; while (k < src.length && src[k] !== q) { if (src[k] === '\\') k++; k++; } } }
  return src.slice(j, k + 1); };
const WEB_RULES = Function(`"use strict"; return ${arrayLiteral(webSrc, 'const TITHI_RULES: ReadonlyArray<TithiRule> = [')};`)();

// ── the months and the normalised key of a tithi rule: amānta month · pakṣa · tithi 1…15 ──────────────────
const MONTHS = ['Caitra', 'Vaiśākha', 'Jyeṣṭha', 'Āṣāḍha', 'Śrāvaṇa', 'Bhādrapada', 'Āśvina', 'Kārttika', 'Mārgaśīrṣa', 'Pauṣa', 'Māgha', 'Phālguna'];
const normMonth = (m) => { const x = String(m).replace('Kārtika', 'Kārttika'); if (!MONTHS.includes(x)) throw new Error('month ' + m); return x; };
const keyOf = (month, paksha, tithi) => `${normMonth(month)} · ${paksha} ${tithi}`;
const PK = { S: 'śukla', K: 'kṛṣṇa' };
const ROWS = new Map();                                  // key → { order, beo: [], sphuta: [], web: [] }
const addRow = (key, order, eng, entry) => { if (!ROWS.has(key)) ROWS.set(key, { key, order, beo: [], sphuta: [], web: [] }); const r = ROWS.get(key); r[eng].push(entry); r.order = Math.min(r.order, order); };
const ordOf = (month, paksha, tithi) => MONTHS.indexOf(normMonth(month)) * 100 + (paksha === 'kṛṣṇa' ? 50 : 0) + tithi;
const RASHI = ['Meṣa', 'Vṛṣabha', 'Mithuna', 'Karka', 'Siṃha', 'Kanyā', 'Tulā', 'Vṛścika', 'Dhanu', 'Makara', 'Kumbha', 'Mīna'];
const KALA_WORDS = { sunrise: 'at sunrise', purvahna: 'pūrvāhṇa', madhyahna: 'madhyāhna', aparahna: 'aparāhṇa', sayahna: 'sāyāhna', pradosha: 'pradoṣa', nishitha: 'niśītha', arunodaya: 'aruṇodaya', candrodaya: 'moonrise', pratah: 'prātaḥ', sangava: 'saṅgava' };
const PREFER = { first: 'the first day', second: 'the second day', more: 'the day with more of the window' };
// BEO
const BU = TIERS.def.U;
for (const r of BU.RULES) {
  if (typeof r.solar === 'number') { addRow(`saṅkrānti · ${RASHI[r.solar]}`, 2000 + r.solar, 'beo', `${esc(r.name)}: the civil day whose daylight holds most of the SS 14.11 puṇya time`); continue; }
  if (r.after) { const a = BU.RULES.find((x) => x.id === r.after); addRow(keyOf(a.month, 'kṛṣṇa', 1), ordOf(a.month, 'kṛṣṇa', 1), 'beo', `${esc(r.name)}: ${r.days} day after ${esc(a.name)}`); continue; }
  addRow(keyOf(r.month, r.paksha, r.tithi), ordOf(r.month, r.paksha, r.tithi), 'beo', `${esc(r.name)}: ${KALA_WORDS[r.kala] || r.kala}; two days → ${PREFER[r.prefer] || r.prefer}${r.avoid ? `; not in ${r.avoid.join(', ')}` : ''}${r.purnimanta ? ` (pūrṇimānta ${r.purnimanta})` : ''}`);
}
// sphuta
const SPR = SP.rules;
const OFFSET_OF = { '-2': ['Āśvina', 'kṛṣṇa', 13], '-1': ['Āśvina', 'kṛṣṇa', 14], 1: ['Kārttika', 'śukla', 1], 2: ['Kārttika', 'śukla', 2], 6: ['Kārttika', 'śukla', 6], 12: ['Kārttika', 'śukla', 12] };
const EKA_OF = { Prabodhinī: ['Kārttika', 'śukla', 11], Mokṣadā: ['Mārgaśīrṣa', 'śukla', 11], Nirjalā: ['Jyeṣṭha', 'śukla', 11] };
const ANCHOR = { sunrise: 'at sunrise', pradosh: 'pradoṣa', nishitha: 'niśītha', 'nishitha-suddha': 'niśītha (śuddha)' };
for (const r of SPR) {
  if (r.kind === 'tithi') { const pk = r.a < 15 ? 'śukla' : 'kṛṣṇa', ti = (r.a % 15) + 1; addRow(keyOf(r.masa, pk, ti), ordOf(r.masa, pk, ti), 'sphuta', `${esc(r.name)}: ${ANCHOR[r.anchor] || r.anchor}`); }
  else if (r.kind === 'sankranti') addRow(`saṅkrānti · ${RASHI[r.rashi]}`, 2000 + r.rashi, 'sphuta', `${esc(r.name)}: the civil day (IST) of the saṅkrānti instant`);
  else if (r.kind === 'diwali-offset') { const [m, p, t] = OFFSET_OF[r.offset]; addRow(keyOf(m, p, t), ordOf(m, p, t), 'sphuta', `${esc(r.name)}: Dīpāvalī ${r.offset > 0 ? '+' : '−'} ${Math.abs(r.offset)} days`); }
  else if (r.kind === 'ekadashi-named') { const [m, p, t] = EKA_OF[r.ekadashi]; addRow(keyOf(m, p, t), ordOf(m, p, t), 'sphuta', `${esc(r.name)}: the ekādaśī named ${esc(r.ekadashi)}`); }
  else if (r.kind === 'solar-guarded-ekadashi') addRow('ekādaśī · Sun in Dhanu', 1900, 'sphuta', `${esc(r.name)}: the śukla ekādaśī whose sunrise Sun is in ${RASHI[r.guardRashi]}`);
  else if (r.kind === 'nakshatra-solar') addRow('nakṣatra · Śravaṇa, Sun in Siṃha', 1901, 'sphuta', `${esc(r.name)}: the Moon in nakṣatra ${r.nakshatra + 1} while the Sun is in ${RASHI[r.sunRashi]}`);
}
// bharat-ephemeris-web: month index 0 = Caitra in the pūrṇimānta count; a kṛṣṇa tithi belongs to the amānta month before
for (const r of WEB_RULES) {
  const pk = PK[r.paksha], ti = r.tithi + 1, mi = r.paksha === 'K' ? (r.month + 11) % 12 : r.month;
  addRow(keyOf(MONTHS[mi], pk, ti), ordOf(MONTHS[mi], pk, ti), 'web', `${esc(r.name.iast)}: the first civil day whose noon (IST) falls in the tithi`);
}

// ════════════════════════════════════════════════════════════════════════════════════════════════════════
// Khaṇḍa III — title
// ════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const v3 = ssVerse('14-03');
  const H = fs.readFileSync(HARVEST, 'utf8');
  const hRow = (topic) => { const m = H.match(new RegExp(`<tr><td>${topic}</td><td>(\\d+)</td><td>(\\d+)</td><td>(\\d+)</td><td>(\\d+)</td></tr>`)); return m ? m.slice(1).map(Number) : null; };
  const CH = [
    ['19', 'Utsava-nirṇaya, the rules', 'what the Sūrya-Siddhānta itself fixes (saṅkrānti, its puṇya time, the ṣaḍaśītimukhas, the first sighting of the Moon); the rules of every festival in the three engines that carry them, side by side; what each engine\'s tests assert'],
    ['20', 'The festival calendar 2026–2030', 'every festival of bharat-ephemeris at Ujjayinī and four cities, by its default and its text tier, with the dates of sphuta and bharatephemeris.com beside them; the ekādaśīs, pūrṇimās and amāvāsyās of 2026–2027'],
    ['21', 'Muhūrta', 'the thirty muhūrtas, the windows the texts tell us to avoid and their sources, Rāhu-kāla, yamagaṇḍa, gulika, abhijit, the choghaḍiyā and the horās; a daily table for 2026 at Ujjayinī'],
    ['22', 'Saṅkalpa', 'the saṅkalpa of the edition\'s day at Ujjayinī, each of its words traced to the function that supplied it'],
  ];
  const rows = [['utsava', 'utsava'], ['muhurta', 'muhūrta']].map(([k, l]) => { const r = hRow(k); return tr([l, n_(grp(r[0])), n_(grp(r[1])), n_(grp(r[2]))]); });
  parts['10h-khanda-3.html'] = `<section class="khanda"><h1 id="k3">Khaṇḍa III · Utsava and muhūrta, the festivals and the hours · <span class="sa">उत्सव और मुहूर्त</span></h1>
${shastra(`Sūrya-Siddhānta 14.3 · yantra/patha/editions/surya-siddhanta-full-edition.html:${v3.line}`, v3.text, '“By the solar measure are reckoned the length of day and night, the ṣaḍaśītimukhas, the ayana and the viṣuvat, and the puṇya time of a saṅkrānti.”')}
<div class="extra"><p>The local texts fix the saṅkrānti and its puṇya time, the ayanas and viṣuvats, the ṣaḍaśītimukhas and the pitṛ days (SS 14.3–14.11), the first evening the Moon is seen (SS 10.1–10.4), the junctions to be avoided (SS 11.20–11.22; BPHS 89, 92), the day count and the lords of the day, month, year and horā (SS 1.51–1.52, 12.78–12.79). The rules of the festivals themselves, the five-fold day, pradoṣa, niśītha and aruṇodaya, and the choice between two days are not in any local text. The engines carry them as common practice and say so. This Khaṇḍa prints both, each with its status. Nothing in it has a counterpart in the Swiss Ephemeris.</p></div>
${table(`The chapters of Khaṇḍa III. ${src('pustaka/gen-utsava.cjs, gen-muhurta.cjs')}`, ['Ch.', 'Title', 'Contents'], CH.map(([n, t, c]) => tr([n, t, c])))}
<h2 id="k3-1">The engines and their places · <span class="sa">यन्त्र और स्थान</span></h2>
<p>Three of the owner's engines carry a festival calendar. They are read here at their commits: bharat-ephemeris ${BEO.h} (${BEO.d}), sphuta ${SPHH.h} (${SPHH.d}) and bharat-ephemeris-web ${WEBH.h} (${WEBH.d}), the source of bharatephemeris.com. bharat-ephemeris computes at a place. Its two tiers here are the default, “${esc(TIERS.def.label.label)}”, and the plain text, “${esc(TIERS.txt.label.label)}”. Its dṛk tier has no festival binding in the code. sphuta computes at a place (its default is Kailāśa; it is given Ujjayinī here). bharat-ephemeris-web computes one calendar for India, at noon IST, with no place.</p>
${table('Blocks of the session transcripts on these topics (the harvest\'s own counts; their semantic and privacy review is pending, so nothing from them is printed as a finding). source: ' + HARVEST.replace(HOME, '~/') + ' · sha256 ' + sha12(HARVEST), ['Topic', '#Unique blocks', '#Sessions', '#Numeric candidates'], rows)}
</section>`;
}

// ════════════════════════════════════════════════════════════════════════════════════════════════════════
// 19. Utsava-nirṇaya
// ════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const v11 = ssVerse('14-11'), v101 = ssVerse('10-01');
  const U = TIERS.def.U, t26 = kaliOf(2026), t27 = kaliOf(2027), UJ = siteOf(SITES[0]);
  const sk = U.sankrantis(t26, t27);
  const pk = U.punyakala(sk[0].at);
  let h = `<h1 id="s19">19. Utsava-nirṇaya, the rules of the festivals · <span class="sa">उत्सव-निर्णय</span></h1>
${shastra(`Sūrya-Siddhānta 14.11 · yantra/patha/editions/surya-siddhanta-full-edition.html:${v11.line}`, v11.text, '“The minutes of the Sun\'s disc, multiplied by sixty and divided by his daily motion: half those nāḍīs before the saṅkrānti is puṇya, and as much after.”')}
<p>A festival is fixed by a rule: a month, a tithi, and the part of the day that must hold the tithi. When two days qualify, one more rule decides. The Sūrya-Siddhānta gives the solar measures and the first sighting of the Moon. The rest is the practice of the printed pañcāṅgas, which every engine marks as such. This chapter sets out what the text fixes, the rules each engine applies, and what each engine's tests assert.</p>
<div class="extra"><p>Three engines' rules for the same festival, side by side, each with its kāla window and its tie-break, and the status every rule carries in its own code.</p></div>
<h2 id="s19-1">19.1. What the Sūrya-Siddhānta fixes</h2>
<p><span class="k">utsava.js</span> computes the saṅkrāntis with their classes (SS 14.7–14.9), the puṇya time of each (SS 14.11 with the disc of 4.1–4.3), the ṣaḍaśītimukhas and the pitṛ days (14.4–14.6), and the two ayanas both by the saṅkrānti and by the turning of the Sun's declination in the sky. The puṇya time comes out the same at every saṅkrānti, because the true daily motion cancels between 4.2 and 14.11: ${pk.halfNadis.toFixed(4)} nāḍī on each side (the disc ${pk.discArcmin.toFixed(2)}′ at the Makara saṅkrānti of 2026, the motion ${pk.bhuktiArcmin.toFixed(2)}′ a day).</p>`;
  h += table(`The saṅkrāntis of 2026 by the default tier, with their class and their puṇya time (IST). ${src('utsava.js sankrantis, punyakala; ss-tier.js utsava(default)')}`,
    ['Saṅkrānti', 'Instant (IST)', 'Class', 'Source', 'Puṇya time from', 'to'],
    sk.map((s) => tr([`${RASHI[s.index]}`, istK(s.at), esc(s.kind || '—'), esc(s.source || ''), istK(s.punya.from), istK(s.punya.to)])));
  // ṣaḍaśītimukha, pitṛ days, ayana in the sky
  const sh = U.shadashitimukhas(t26, t27), pd = U.pitrDays(t26, t27), cs = U.cardinalInSky(t26, t27);
  const shRows = sh.map((x) => tr([`the Sun at ${esc(x.rashi)} ${x.degree}° (Tulā 0° + ${x.k} × 86°)`, istK(x.at), esc(x.source)]));
  h += table(`The ṣaḍaśītimukhas of 2026 (SS 14.4–14.5: from Tulā 0°, every 86 degrees of the Sun). ${src('utsava.js shadashitimukhas')}`, ['Point', 'Instant (IST)', 'Source'], shRows);
  const pdx = Array.isArray(pd) ? pd[0] : pd;
  h += `<p>The pitṛ days of 2026 (SS 14.6, the sixteen degrees of the Sun from Kanyā 14° to Tulā 0°) run from ${istK(pdx.from)} to ${istK(pdx.to)} IST.</p>`;
  const SK_OF = { 270: 9, 90: 3, 0: 0, 180: 6 };
  h += table(`The ayanas and viṣuvats of 2026: in the sky (the Sun's sāyana longitude at 270°, 90°, 0°, 180° with the text's ayanāṃśa, SS 3.9–3.12) and by the saṅkrānti (SS 14.7–14.9 as worded). ${src('utsava.js cardinalInSky, sankrantis')}`, ['Point', 'In the sky (IST)', 'By the saṅkrānti (IST)', '#Days apart'],
    cs.map((c) => { const near = U.sankrantis(c.at - 60, c.at + 60).filter((x) => x.index === SK_OF[c.sayana]).sort((a, b) => Math.abs(a.at - c.at) - Math.abs(b.at - c.at))[0];
      return tr([esc(c.kind), istK(c.at), near ? `${RASHI[near.index]} ${istK(near.at)}` : '—', n_(near ? (near.at - c.at).toFixed(2) : '—')]); }));
  // candra-darśana
  const cd = U.candraDarshana(t26, t27, UJ);
  h += `<h3 id="s19-1-1">19.1.1. The first sighting of the Moon (SS 10.1–10.4)</h3>
${shastra(`Sūrya-Siddhānta 10.1 · yantra/patha/editions/surya-siddhanta-full-edition.html:${v101.line}`, v101.text, '“The rule of rising and setting is to be done for the Moon as before: twelve degrees behind the Sun she is seen; ahead of him she passes into invisibility.”')}
<p>The Moon is first seen on the evening when twelve kālāṃśa separate the settings of the Sun and the Moon, the Moon setting after the Sun. <span class="k">utsava.js candraDarshana</span> tries each evening after the new moon at the site.</p>`;
  h += table(`The first evening of each lunar month of 2026 at Ujjayinī, by the default tier. ${src('utsava.js candraDarshana (SS 10.1–10.4, 9.5, 7.8–7.10)')}`, ['New moon (IST)', 'First evening', '#Hours after it', '#Kālāṃśa', 'Moonset (IST)', '#Ghaṭī after sunset'],
    cd.map((c) => c.first ? tr([istK(c.amavasya), ymd(c.civil), n_(c.first.hoursAfterConjunction.toFixed(1)), n_(c.first.kalamsa.toFixed(2)), istK(c.first.moonset), n_(c.first.moonsetAfterSunsetGhati.toFixed(2))]) : tr([istK(c.amavasya), 'not within four evenings', '', '', '', ''])));

  // the day windows
  const N = kaliOf(2026, 10, 24), W = U.kalaWindows(N, UJ, {}, { moon: true });
  const WIN = [['sunrise', 'sunrise'], ['pratah', 'prātaḥ: the first fifth of the day'], ['sangava', 'saṅgava: the second fifth'], ['madhyahna', 'madhyāhna: the third fifth'], ['aparahna', 'aparāhṇa: the fourth fifth'], ['sayahna', 'sāyāhna: the last fifth'], ['purvahna', 'pūrvāhṇa: the first half of the day'], ['pradosha', 'pradoṣa: the first fifth of the night'], ['nishitha', 'niśītha: the eighth of fifteen parts of the night'], ['arunodaya', 'aruṇodaya: four nāḍīs before sunrise'], ['candrodaya', 'candrodaya: moonrise']];
  h += `<h2 id="s19-2">19.2. What the texts do not fix: the parts of the day</h2>
<p>Every festival rule names a part of the day that must hold its tithi. None of these parts is defined in a local text. <span class="k">utsava.js kalaWindows</span> defines them from sunrise, sunset and the next sunrise, and marks every one: “${esc(U.UNVERIFIED)}”.</p>`;
  h += table(`The parts of the day on ${ymd(K.civilFromKaliDay(N, 'gregorian'))} at Ujjayinī, by the default tier (IST). ${src('utsava.js kalaWindows')}`, ['Part (as the code defines it)', 'From', 'To'],
    WIN.map(([k, d]) => { const w = W[k]; return tr([esc(d), w ? istK(w[0]).slice(11) : '—', w ? (w[1] !== w[0] ? istK(w[1]).slice(11) : '') : '']); }));

  // BEO rules
  h += `<h2 id="s19-3">19.3. The rules of bharat-ephemeris</h2>
<p><span class="k">utsava.js</span> carries ${BU.RULES.length} rules. A tithi rule names the amānta month, the pakṣa, the tithi, the part of the day that must hold it, and how to choose between two days: the first, the second, or the one whose window holds more of the tithi. Some rules also name a karaṇa whose time is cut out (Viṣṭi). A rule may give the pūrṇimānta name beside the amānta one. A kṣaya month carries the rites of the month it drops. Every rule's status is the module's: “${esc(U.UNVERIFIED)}”.</p>`;
  h += table(`Every festival rule of utsava.js, in its order. ${src('utsava.js RULES')}`, ['Festival', 'Month (amānta)', 'Pakṣa · tithi', 'Part of the day', 'Two days →', 'Note'],
    BU.RULES.map((r) => typeof r.solar === 'number' ? tr([esc(r.name), '—', `the Sun enters ${RASHI[r.solar]}`, 'the day holding most of the puṇya time', '—', '']) : r.after ? tr([esc(r.name), '—', `${r.days} day after ${esc(BU.RULES.find((x) => x.id === r.after).name)}`, '', '', ''])
      : tr([esc(r.name), esc(r.month) + (r.purnimanta ? `<br><span class="small">pūrṇimānta ${esc(r.purnimanta)}</span>` : ''), `${r.paksha} ${r.tithi}`, KALA_WORDS[r.kala] || r.kala, PREFER[r.prefer] || r.prefer, esc([r.avoid ? 'not in ' + r.avoid.join(', ') : '', r.note || ''].filter(Boolean).join('; '))])));

  // three engines side by side
  const rows = [...ROWS.values()].sort((a, b) => a.order - b.order || a.key.localeCompare(b.key));
  const diff = (r) => {
    const out = [], have = ['beo', 'sphuta', 'web'].filter((e) => r[e].length);
    const missing = ['beo', 'sphuta', 'web'].filter((e) => !r[e].length).map((e) => ({ beo: 'offline', sphuta: 'sphuta', web: 'web' }[e]));
    if (missing.length && have.length) out.push('not in ' + missing.join(', '));
    const kalas = new Set(); for (const e of have) for (const x of r[e]) kalas.add(x.split(': ').slice(1).join(': ').split(';')[0]);
    if (have.length > 1 && kalas.size > 1) out.push('the part of the day differs');
    return out.join('; ') || '—';
  };
  h += `<h2 id="s19-4">19.4. The three engines side by side</h2>
<p>The rules of the three engines are joined on the amānta month, the pakṣa and the tithi. A kṛṣṇa tithi named by a pūrṇimānta month belongs to the amānta month before it. Saṅkrāntis are joined on the rāśi. sphuta fixes some festivals by an offset from Dīpāvalī, or by a named ekādaśī, and these are placed at the tithi they stand for. The last column states where the rules differ. It does not judge them.</p>`;
  h += table(`Every festival rule of the three engines, joined. ${src('utsava.js RULES', `bharat-ephemeris ${BEO.h} · sphuta ${SPHH.h} engine-src/L4-vibhaga/utsava.ts FESTIVAL_RULES · bharat-ephemeris-web ${WEBH.h} lib/utsavas.ts TITHI_RULES`)}`,
    ['Month · pakṣa · tithi', 'bharat-ephemeris', 'sphuta', 'bharat-ephemeris-web', 'Where they differ'],
    rows.map((r) => tr([`<b>${esc(r.key)}</b>`, r.beo.join('<br>') || '—', r.sphuta.join('<br>') || '—', r.web.join('<br>') || '—', diff(r)])), 'small units');
  const cnt = (e) => rows.filter((r) => r[e].length).length;
  h += `<p class="note">${rows.length} days carry a rule in at least one engine: ${cnt('beo')} in bharat-ephemeris, ${cnt('sphuta')} in sphuta, ${cnt('web')} in bharat-ephemeris-web (its ekādaśīs, saṅkrāntis, eclipses and regional festivals are produced by other parts of the module, outside this table). ${rows.filter((r) => ['beo', 'sphuta', 'web'].every((e) => r[e].length)).length} are in all three.</p>`;

  // what the tests assert
  const beoTests = [...atHead(R, 'utsava.test.js').matchAll(/^test\('([^']+)'/gm)].map((m) => m[1].replace(/\\'/g, "'"));
  const weld = [...atHead(SPH, 'test/utsava_weld.mts').matchAll(/console\.log\('(§[^']+)'\)/g)].map((m) => m[1]);
  const webT = atHead(WEB, 'lib/utsavas.test.ts');
  const asserts = [...webT.matchAll(/assertFestival\("([^"]+)", (\d{4}), "(\d{4}-\d{2}-\d{2})", (\d+)\)/g)].map((m) => ({ id: m[1], year: +m[2], date: m[3], tol: +m[4] }));
  h += `<h2 id="s19-5">19.5. What the engines' tests assert</h2>
<p>Quoted from the test files at their commits. The tests were not run here.</p>
<h3 id="s19-5-1">19.5.1. bharat-ephemeris, utsava.test.js</h3><ol class="small">${beoTests.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
<h3 id="s19-5-2">19.5.2. sphuta, test/utsava_weld.mts</h3><ol class="small">${weld.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
<h3 id="s19-5-3">19.5.3. bharat-ephemeris-web, lib/utsavas.test.ts</h3>
<p>Each assertion names a festival, a year, an expected date and a tolerance in days. The engine's own result at its commit, computed here, stands beside it.</p>`;
  const webDate = (id, y) => { const f = (WB[y] || []).filter((x) => x.id === id); return f.length ? f.map((x) => x.date).join(', ') : '—'; };
  h += table(`The expectations of lib/utsavas.test.ts and the module's own dates. source: bharat-ephemeris-web ${WEBH.h} lib/utsavas.test.ts, lib/utsavas.ts computeUtsavas`, ['Festival (id)', '#Year', 'Expected', '#Tolerance (days)', 'computeUtsavas'],
    asserts.map((a) => tr([esc(a.id), n_(a.year), a.date, n_(a.tol), YEARS.includes(a.year) ? webDate(a.id, a.year) : '(year not computed here)'])));
  parts['10i-19-utsava-rules.html'] = h;
}

// ════════════════════════════════════════════════════════════════════════════════════════════════════════
// 20. The festival calendar 2026–2030
// ════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const v15 = ssVerse('14-15'), v16 = ssVerse('14-16');
  // cross-engine identity: the joined key of each BEO festival, and the other engines' festivals under the same key
  const beoKey = (f) => { const r = BU.RULES.find((x) => x.id === f.id); if (typeof r.solar === 'number') return `saṅkrānti · ${RASHI[r.solar]}`; if (r.after) return keyOf(BU.RULES.find((x) => x.id === r.after).month, 'kṛṣṇa', 1); return keyOf(r.month, r.paksha, r.tithi); };
  const spKey = (r) => r.kind === 'tithi' ? keyOf(r.masa, r.a < 15 ? 'śukla' : 'kṛṣṇa', (r.a % 15) + 1) : r.kind === 'sankranti' ? `saṅkrānti · ${RASHI[r.rashi]}` : r.kind === 'diwali-offset' ? keyOf(...OFFSET_OF[r.offset]) : r.kind === 'ekadashi-named' ? keyOf(...EKA_OF[r.ekadashi]) : null;
  const webKey = (r) => keyOf(MONTHS[r.paksha === 'K' ? (r.month + 11) % 12 : r.month], PK[r.paksha], r.tithi + 1);
  const SAMK_WEB = { 0: 'samkranti-mesha', 3: 'samkranti-karka', 6: 'samkranti-tula', 9: 'samkranti-makara' };
  const spDates = (key, y, beoId) => { if (beoId === 'holi') return SP.years[y].festivals.filter((f) => f.key === 'holi').map((f) => f.civilDay);
    const keys = SPR.filter((r) => spKey(r) === key && r.key !== 'holi').map((r) => r.key); return SP.years[y].festivals.filter((f) => keys.includes(f.key)).map((f) => f.civilDay); };
  const webDates = (key, y, beoId) => { if (beoId === 'holi') return (WB[y] || []).filter((x) => x.id === 'holi').map((x) => x.date);
    const m = key.match(/^saṅkrānti · (.*)$/); if (m) { const id = SAMK_WEB[RASHI.indexOf(m[1])]; return id ? (WB[y] || []).filter((x) => x.id === id).map((x) => x.date) : []; }
    const ids = WEB_RULES.filter((r) => webKey(r) === key && r.id !== 'holi').map((r) => r.id); return (WB[y] || []).filter((x) => ids.includes(x.id)).map((x) => x.date); };
  const mark = (d0, ref) => { const d = [...new Set(d0)]; return !d.length ? '—' : d.map((x) => (x === ref ? x.slice(5) : `<b>${x.slice(5)}</b>`)).join(', '); };
  let h = `<h1 id="s20">20. The festival calendar, 2026–2030 · <span class="sa">उत्सव-पञ्जिका</span></h1>
${shastra(`Sūrya-Siddhānta 14.15–14.16 · yantra/patha/editions/surya-siddhanta-full-edition.html:${v15.line}, ${v16.line}`, `${v15.text}<br>${v16.text}`, '“The constant turning of the star-wheel is called the nākṣatra day; the months are known by the names of the nakṣatras, from the conjunction at the parvan\'s end. In Kārttika and the rest, from Kṛttikā two by two; the last, the one before it and the fifth take three — so are three months remembered.”')}
<p>Every festival of <span class="k">utsava.js</span> for the five years 2026–2030 at Ujjayinī, by the default tier of bharat-ephemeris, with the instant that governs it. Beside it stand the same festival by the plain text tier, by sphuta at Ujjayinī and by bharatephemeris.com (India, noon IST). A date in bold differs from the default tier's. Months are amānta, and the pūrṇimānta name is added where the rule gives one.</p>
<div class="extra"><p>Five years of festivals computed at a place by the text's own rules of month and tithi, with every governing instant and every disagreement between the engines shown.</p></div>`;
  let nDiffText = 0, nDiffSp = 0, nDiffWeb = 0, nAll = 0;
  for (const y of YEARS) {
    const list = FEST.def.ujjayini[y], txt = FEST.txt.ujjayini[y];
    const rows = list.map((f) => {
      const key = beoKey(f), d = ymd(f.civil), t2 = txt.filter((x) => x.id === f.id).map((x) => ymd(x.civil));
      const sp = spDates(key, y, f.id).filter((x) => x.slice(0, 4) === String(y)), wb = webDates(key, y, f.id).filter((x) => x.slice(0, 4) === String(y));
      nAll++; if (t2.length && !t2.includes(d)) nDiffText++; if (sp.length && !sp.includes(d)) nDiffSp++; if (wb.length && !wb.includes(d)) nDiffWeb++;
      const gov = f.sankranti != null ? `saṅkrānti ${istK(f.sankranti).slice(5)}` : f.tithiSpan ? `${istK(f.tithiSpan.start).slice(5)} → ${istK(f.tithiSpan.end).slice(5)}` : '';
      const how = f.kala ? `${KALA_WORDS[f.kala] || f.kala}${f.share != null ? ` · ${(f.share * 100).toFixed(0)} %` : ''}${f.fallback ? ' · <b>fallback</b>' : ''}${f.alternatives > 1 ? ` · ${f.alternatives} days qualify` : ''}${f.free && !f.free.length ? ' · <b>avoided karaṇa fills it</b>' : ''}` : f.kind ? esc(f.kind) : 'after its pair';
      return tr([d.slice(5), varaOfDate(d), esc(f.name), f.month ? esc(f.month) + (f.paksha ? ` · ${f.paksha} ${f.tithi}` : '') : '', `<span class="small">${gov}</span>`, `<span class="small">${how}</span>`, mark(t2, d), mark(sp, d), mark(wb, d)]);
    });
    h += `<h2 id="s20-${y - 2025}">20.${y - 2025}. ${y}</h2>`;
    h += table(`The festivals of ${y} at Ujjayinī by the default tier; the governing tithi or saṅkrānti (IST); the part of the day and how much of it the tithi fills; the dates by the text tier, sphuta (at Ujjayinī) and bharatephemeris.com. ${src('ss-tier.js utsava(default).festivals, utsava(text).festivals', `bharat-ephemeris ${BEO.h} · sphuta ${SPHH.h} utsavaYear · bharat-ephemeris-web ${WEBH.h} computeUtsavas`)}`,
      ['Date', 'Vāra', 'Festival', 'Month · tithi', 'Governing (IST)', 'Part of the day', 'Text tier', 'sphuta', 'web'], rows, 'small tight');
  }
  h += `<p class="note">Over the five years, ${nAll} festival days by the default tier. The text tier gives another date for ${nDiffText}, sphuta for ${nDiffSp}, bharatephemeris.com for ${nDiffWeb}. Each engine applies its own rule (§19.4), so a different date says which rules differ, not which is right.</p>`;

  // other cities
  const cityRows = [];
  for (const y of YEARS) for (const f of FEST.def.ujjayini[y]) {
    const d0 = ymd(f.civil), ds = SITES.slice(1).map((s) => { const g = FEST.def[s.id][y].filter((x) => x.id === f.id); return g.length ? ymd(g[0].civil) : '—'; });
    if (ds.some((x) => x !== d0)) cityRows.push(tr([String(y), esc(f.name), d0.slice(5), ...ds.map((x) => (x === d0 ? x.slice(5) : `<b>${x.slice(5)}</b>`))]));
  }
  h += `<h2 id="s20-6">20.6. The same festivals in four cities</h2>
<p>The default tier at Dillī (${SITES[1].lat}° N, ${SITES[1].lon}° E), Vārāṇasī (${SITES[2].lat}° N, ${SITES[2].lon}° E), Cennai (${SITES[3].lat}° N, ${SITES[3].lon}° E) and Kolkātā (${SITES[4].lat}° N, ${SITES[4].lon}° E). Sunrise, sunset and the windows move with the place, so a tithi near a window's edge can change the day. Only the festivals whose date differs somewhere are listed. The other ${nAll - cityRows.length} fall on the same day in all five places.</p>`;
  h += table(`Festival days that differ between the five places, 2026–2030 (bold: differs from Ujjayinī). ${src('ss-tier.js utsava(default).festivals at each place')}`, ['Year', 'Festival', 'Ujjayinī', 'Dillī', 'Vārāṇasī', 'Cennai', 'Kolkātā'], cityRows);

  // the monthly lists 2026–2027
  const cal = ST.calendar(TIERS.def.opts);
  const syz = (y, deg) => { const out = []; let t = cal.syzygyNear(kaliOf(y), deg, +1); while (t < kaliOf(y + 1)) { out.push(t); t = cal.syzygyNear(t + 25, deg, +1); } return out; };
  h += `<h2 id="s20-7">20.7. Ekādaśī, pūrṇimā and amāvāsyā, 2026–2027</h2>
<p>The instants of every full and new moon by the default tier of bharat-ephemeris (<span class="k">syzygyNear</span>), and the ekādaśīs, pūrṇimās and amāvāsyās of sphuta at Ujjayinī, with their names and the rule each states. bharat-ephemeris exposes no list of ekādaśīs, and no engine exposes pradoṣa-vrata or saṅkaṣṭī lists, so those are not printed.</p>`;
  for (const y of [2026, 2027]) {
    const fm = syz(y, 180), nm = syz(y, 0), spP = SP.years[y].purnimas, spA = SP.years[y].amavasyas, spE = SP.years[y].ekadashis;
    h += table(`Pūrṇimā ${y}: the instant of the full moon by bharat-ephemeris (IST) and sphuta's day and name. ${src('ss-tier.js calendar(default).syzygyNear(t, 180)', `bharat-ephemeris ${BEO.h} · sphuta ${SPHH.h} purnimas`)}`, ['Full moon (IST)', 'sphuta: day', 'Name', 'Month (amānta)'],
      fm.map((t, i) => { const s = spP.find((x) => Math.abs(new Date(x.instantISO).getTime() / 864e5 + 2440587.5 - jdOfKali(t)) < 0.5); return tr([istK(t), s ? s.civilDay : '—', s ? esc(s.name) : '—', s ? esc(s.masaAmanta) : '—']); }));
    h += table(`Amāvāsyā ${y}: the instant of the new moon by bharat-ephemeris (IST) and sphuta's day and name. ${src('ss-tier.js calendar(default).syzygyNear(t, 0)', `bharat-ephemeris ${BEO.h} · sphuta ${SPHH.h} amavasyas`)}`, ['New moon (IST)', 'sphuta: day', 'Name', 'Month (amānta)'],
      nm.map((t) => { const s = spA.find((x) => Math.abs(new Date(x.instantISO).getTime() / 864e5 + 2440587.5 - jdOfKali(t)) < 0.5); return tr([istK(t), s ? s.civilDay : '—', s ? esc(s.name) : '—', s ? esc(s.masaAmanta) : '—']); }));
    h += table(`Ekādaśī ${y} by sphuta at Ujjayinī: the day (the ekādaśī current at sunrise) and its name; the tithi's span (IST). ${src(`engine-src/L4-vibhaga/utsava.ts ekadashis`, `sphuta ${SPHH.h}`)}`, ['Day', 'Vāra', 'Name', 'Month (amānta) · pakṣa', 'Tithi from (IST)', 'to'],
      spE.map((e) => { const w = (e.note.match(/window (\S+) → (\S+)/) || []); const ist = (iso) => iso ? istOf(new Date(iso).getTime() / 864e5 + 2440587.5) : '—';
        return tr([e.civilDay, varaOfDate(e.civilDay), esc(e.name), esc(e.masaAmanta) + ' · ' + (e.key.includes('krishna') ? 'kṛṣṇa' : 'śukla'), ist(w[1]), ist(w[2])]); }));
  }
  parts['10j-20-utsava-tables.html'] = h;
}

for (const [f, html] of Object.entries(parts)) fs.writeFileSync(path.join(OUT, f), html + '\n');
fs.writeFileSync(path.join(__dirname, 'gen-utsava.findings.json'), JSON.stringify(findings, null, 1) + '\n');
console.log('wrote', Object.keys(parts).join(', '), '·', findings.length, 'findings');
