// gen-sangraha.cjs — Khaṇḍa VIII (chapters 47–53), first printed in edition 3.1: what came after 29 October 2026 — the one engine
// bharat-ephemeris, the ayanāṃśa fixed at Kali 0 (D23) with the frame rulings D23a and D23b, the nine-scale and śeṣa-scale reading of
// the text's counts, the integer pañcāṅga of Ujjayinī, the Saṅgraha observatory (the app), the audit of 12 November, and the app's v3.
// Every number in parts/10zo…10zv is produced here (run: node gen-sangraha.cjs; set BE_SOURCES when the engine stands outside its hub
// folder). The engine is this repository. What is not the engine (the canon's register and its D23 module, the app) is reached only
// through tools/sources.cjs and read at its commit: records and decisions by git show HEAD:, modules only after git reports them
// unmodified, the app's doors in-process through its own router at one fixed instant (no server is started).
// No suite is run by default: the gates (tools/gates.js), the tests (tools/test-all.js) and the app's audit suite are described from
// their own sources, and the chapters say that they were not run. `node gen-sangraha.cjs --run-suites` runs the three and prints
// what they say instead.
'use strict';
const path = require('path'), fs = require('fs'), crypto = require('crypto'), { execFileSync } = require('child_process');
const SRC = require('../tools/sources.cjs');   // the one root (BE_SOURCES, default inside the engine) for what is not the engine
const BE = path.resolve(__dirname, '..') + '/';                                   // the engine itself: this repository
const SG = SRC.source('sangraha');                                              // the canon (audits/, decisions/)
const APP = SRC.source('bharat-ephemeris-sangraha');                            // the app
const AS_REL = 'audits/anka-sarani-2026-11-09/', AS = SG + AS_REL;
const OUT = path.join(__dirname, 'parts');
const NODE = process.execPath;
const RUN_SUITES = process.argv.includes('--run-suites');
const git = (repo, ...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1 << 30 });
const headOf = (repo) => { const [h, d] = git(repo, 'log', '-1', '--format=%h %cs').trim().split(' '); return { h, d }; };
const atHead = (repo, f) => git(repo, 'show', `HEAD:${f}`);
const clean = (repo, ...files) => { const d = git(repo, 'status', '--porcelain', '--', ...files).trim(); if (d) throw new Error(`gen-sangraha: ${repo} differs from its commit:\n${d}`); };
const H = { be: headOf(BE), sg: headOf(SG), app: headOf(APP) };
clean(BE, 'yantra', 'tools', 'test');
clean(SG, AS_REL + 'ayanamsha-kali0.js', AS_REL + 'purnanka-panchanga.js', 'decisions/DECISIONS.md');
clean(APP, 'backend/src', 'backend/package.json', 'backend/vendor', 'backend/vendor.manifest.json', 'scripts', 'frontend/src', 'frontend/package.json', ':!frontend/src/app/tailwind-compiled.css');   // the compiled CSS is rewritten by every build

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const grp = (x) => (typeof x === 'bigint' || Number.isInteger(x) ? BigInt(x).toLocaleString('en-US') : String(x));
const src = (what, at) => `<span class="src">source: ${what} · ${at}</span>`;
const table = (cap, head, rows, cls = 'small') => `<table class="${cls}"><caption>${cap}</caption><thead><tr>${head.map((h) => (h.startsWith('#') ? `<th class="n">${h.slice(1)}</th>` : `<th>${h}</th>`)).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
const tr = (cells, cls = '') => `<tr${cls ? ` class="${cls}"` : ''}>${cells.map((c) => (c && typeof c === 'object' ? `<td class="${c.c}">${c.v}</td>` : `<td>${c}</td>`)).join('')}</tr>`;
const n_ = (v) => ({ c: 'n', v });
const f = (x, d) => (x === null || x === undefined || Number.isNaN(x) ? '—' : Number(x).toFixed(d).replace(/^-/, '−'));
const sha12 = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 12);
const shastra = (loc, v, t) => `<div class="shastra"><div class="loc">${loc}</div><div class="v">${v}</div><div class="t">${t}</div></div>`;
// a line of the register (markdown) as HTML: struck words stay struck, code stays code
const md = (s) => esc(s).replace(/~~([\s\S]+?)~~/g, '<s>$1</s>').replace(/`([^`]+)`/g, '<span class="k">$1</span>').replace(/\*\*([\s\S]+?)\*\*/g, '<b>$1</b>');
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
const word = (n) => (Number.isInteger(n) && n >= 0 && n < WORDS.length ? WORDS[n] : String(n));
const Word = (n) => { const w = word(n); return w[0].toUpperCase() + w.slice(1); };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dateEn = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const sci = (x) => { const [m, e] = x.toExponential(1).split('e'); return `${m}·10${String(Number(e)).split('').map((c) => SUP[c]).join('')}`; };
const SSED = atHead(BE, 'yantra/patha/editions/surya-siddhanta-full-edition.html').split('\n');
const ssVerse = (id) => { const i = SSED.findIndex((l) => l.includes(`id="v${id}"`)); if (i < 0) throw new Error('no SS verse ' + id); let j = i; while (!SSED[j].includes('<div class="sa">')) j++;
  return { text: SSED[j].replace(/^.*?<div class="sa">/, '').replace(/<\/div>.*$/, '').replace(/\s*<br\/?>\s*/g, '<br>'), line: j + 1 }; };
const ssBox = (ids, t) => { const v = ids.map(ssVerse); return shastra(`Sūrya-Siddhānta ${ids.map((i) => i.replace('-', '.')).join(', ')} · yantra/patha/editions/surya-siddhanta-full-edition.html:${v.map((x) => x.line).join(', ')} · bharat-ephemeris ${H.be.h}`, v.map((x) => x.text).join('<br>'), t); };
const RASHI = ['Meṣa', 'Vṛṣabha', 'Mithuna', 'Karka', 'Siṃha', 'Kanyā', 'Tulā', 'Vṛścika', 'Dhanu', 'Makara', 'Kumbha', 'Mīna'];
const NAK = ['Aśvinī', 'Bharaṇī', 'Kṛttikā', 'Rohiṇī', 'Mṛgaśirā', 'Ārdrā', 'Punarvasu', 'Puṣya', 'Āśleṣā', 'Maghā', 'P. Phalgunī', 'U. Phalgunī', 'Hasta', 'Citrā', 'Svātī', 'Viśākhā', 'Anurādhā', 'Jyeṣṭhā', 'Mūla', 'P. Āṣāḍhā', 'U. Āṣāḍhā', 'Śravaṇa', 'Dhaniṣṭhā', 'Śatabhiṣaj', 'P. Bhādrapadā', 'U. Bhādrapadā', 'Revatī'];
const dms = (x) => { const a = ((x % 360) + 360) % 360, D = Math.floor(a), m = (a - D) * 60, M = Math.floor(m), s = (m - M) * 60; return `${D}°${String(M).padStart(2, '0')}′${s.toFixed(1).padStart(4, '0')}″`; };
const parts = {};

// ── the one fixed instant of this khaṇḍa: 12 November 2026, 06:00 IST (00:30 UT), at Ujjayinī ──
const FIX = { date: '2026-11-12', time: '06:00:00', tzMin: 330 };
const FIX_MS = Date.parse(`${FIX.date}T${FIX.time}Z`) - FIX.tzMin * 60000, JD_FIX = FIX_MS / 86400000 + 2440587.5;
const FIX_LABEL = `${dateEn(FIX.date)}, ${FIX.time.slice(0, 5)} IST (${new Date(FIX_MS).toISOString().slice(11, 16)} UT)`;
const MER = require(BE + 'yantra/meridian.js'), KD = require(BE + 'yantra/patha/kala-dvara.js'), UB = require(BE + 'yantra/udaya-bija.js');
const SA = require(BE + 'yantra/purnanka-siddhanta-advanced.js'), SU = require(BE + 'yantra/patha/ss-udaya.js'), LAT = require(BE + 'yantra/spanda-lattice.js');
const DHRUVA = require(BE + 'yantra/ss8-dhruva.js'), ANKA = require(BE + 'yantra/anka-sarani.js');
const JYAS = require(BE + 'yantra/patha/sphuta.js').JYA.length - 1;               // the jyās of the text's table (its first entry is the zero)
const AY = require(AS + 'ayanamsha-kali0.js');
const T_FIX = MER.daysOfJd(JD_FIX);
const LAT4 = MER.UJJAYINI_LAT_DEG.toFixed(4), LON4 = MER.MERIDIAN_DEG.toFixed(4), REC4 = MER.RECORD_MERIDIAN_DEG.toFixed(4);
const PLACE = `tzMin=${FIX.tzMin}&lat=${LAT4}&lon=${LON4}`;                      // the site, from yantra/meridian.js
const MER_SRC = atHead(BE, 'yantra/meridian.js');                               // what meridian.js itself records beside its numbers
const OLD_LAT = (/([0-9.]+) came with a city geocoder point/.exec(MER_SRC) || [])[1], SITE_OSM = /\(OSM ([0-9.]+)° N, ([0-9.]+)° E\)/.exec(MER_SRC);   // the withdrawn default latitude; the jyotirliṅga's surveyed point
if (!OLD_LAT || !SITE_OSM) throw new Error('gen-sangraha: yantra/meridian.js no longer records the withdrawn latitude or the surveyed point of the site');
const civ = (y) => KD.kaliDayFromCivil({ calendar: y < 1582 ? 'julian' : 'gregorian', year: y, month: 1, day: 1 });
const yearOfKali = (K) => KD.civilFromKaliDay(Math.floor(K * AY.YUGA_DAYS / AY.YUGA_YEARS), 'gregorian').year;   // the civil year a Kali year count falls in

// ── the owner's register, at its commit ──
const DEC = atHead(SG, 'decisions/DECISIONS.md').split('\n');
const dec = (id) => { const l = DEC.find((x) => x.startsWith(`- **${id} `)); if (!l) throw new Error('gen-sangraha: no decision ' + id + ' in the register'); return l.replace(/^- /, ''); };
const need = (m, what) => { if (!m) throw new Error('gen-sangraha: its source no longer states ' + what); return m; };
const D23 = dec('D23'), D23A = dec('D23a');
const [, D23_DATE, D23_WORDS] = need(/\((\d{4}-\d{2}-\d{2}), owner: "([^"]+)"/.exec(D23), 'D23\'s date and words');
const [, D23A_DATE] = need(/(\d{4}-\d{2}-\d{2})\):\*\*/.exec(D23A), 'D23a\'s date');
const [, D23A_1] = need(/\(1\) "([^"]+)"/.exec(D23A), 'D23a(1)'), [, D23A_2] = need(/\(2\) "([^"]+)"/.exec(D23A), 'D23a(2)');
const PHASE_LINE = need(DEC.find((x) => /^\s+\d+\. \*\*udaya-bīja beyond its window/.test(x)), 'the ruling on udaya-bīja beyond its window');
const [, PHASE_WORDS] = need(/— "([^"]+)"\.\*\*/.exec(PHASE_LINE), 'the words of that ruling');
const [, PHASE_DATE] = need(/\((\d{4}-\d{2}-\d{2}) /.exec(need(DEC.slice(0, DEC.indexOf(PHASE_LINE)).reverse().find((x) => x.startsWith('- **Three rulings')), 'the heading of that ruling')), 'the date of that ruling');
const NO_TEST_DATE = require('./edition.json').noTestsSince;   // the day the owner stopped all testing until he asks for it: written once, in edition.json

// ── the measured frame (udaya-bīja): its window from the record, and its old straight-line base from the engine's own functions ──
const UBREC = UB.record();
const [, WIN_FROM, WIN_TO] = need(/(\d{4})–(\d{4})/.exec(UBREC.measuredAgainst), 'the window of udaya-bija.json').map(Number);
const ubSegment = (t) => { const tr_ = MER.recordDays(t), c = UB.design(tr_), b = UBREC.bija.ayanamsha; let s = 0; for (let i = 0; i < c.length; i++) s += b[i] * c[i]; return UB.segmentAyanamsha(tr_) + s - DHRUVA.dhruvaDeg(t); };   // the rising segment carried straight on + the measured bīja: the frame as it was before the libration form
const SPAN_FROM = 500, SPAN_TO = 3000;   // the span every comparison of this khaṇḍa is made over, 1 January of each year
let segFirstOut = null; for (let y = WIN_TO; y <= SPAN_TO && segFirstOut === null; y++) if (Math.abs(ubSegment(civ(y))) > AY.AMPLITUDE_DEG) segFirstOut = y;
let ubMax = -Infinity, ubMaxYear = null, ubFirstOut = null; for (let y = SPAN_FROM; y <= SPAN_TO; y++) { const v = UB.ayanamsha(civ(y)); if (v > ubMax) { ubMax = v; ubMaxYear = y; } if (ubFirstOut === null && Math.abs(v) > AY.AMPLITUDE_DEG) ubFirstOut = y; }
let windowShift = 0; for (let y = WIN_FROM; y <= WIN_TO; y++) windowShift = Math.max(windowShift, Math.abs(ubSegment(civ(y)) - UB.ayanamsha(civ(y))));
const commitOf = (grep) => { const l = git(BE, 'log', '--format=%h %cs', '--fixed-strings', `--grep=${grep}`).trim().split('\n').filter(Boolean).pop(); if (!l) throw new Error('gen-sangraha: no commit says "' + grep + '"'); const [h, d] = l.split(' '); return { h, d, text: `${h} (${d})` }; };   // the first commit whose message says it
const UB_COMMIT = commitOf('the measured ayanāṃśa on the text\'s whole libration (D23)');
const LIB = AY.YEARS_PER_LIBRATION, QTR = LIB / 4, AMP = AY.AMPLITUDE_DEG, RATE = AMP * 3600 / QTR;   // one libration, a quarter of it, the greatest value and the yearly rate (″): all from the D23 module
const KALI_CE = Number(need(/const kaliYear = yearCE \+ (\d+);/.exec(atHead(BE, 'yantra/purnanka-siddhanta-advanced.js')), 'the engine\'s Kali ↔ CE relation')[1]);   // the engine's own relation between its CE year and the Kali year
const dFix = AY.ayanamsha(T_FIX), uFix = UB.ayanamsha(T_FIX);
const engineText = (K) => SA.computeAyanamsha(K - KALI_CE);   // the engine's text formula, asked by Kali years
let d23Worst = 0; for (let y = SPAN_FROM; y <= SPAN_TO; y++) { const t = civ(y); d23Worst = Math.max(d23Worst, Math.abs(AY.ayanamsha(t) - engineText(AY.kaliYears(t)))); }   // degrees: the engine's text formula against D23, 1 January of each year

// ═══════════════════════════════ Khaṇḍa VIII — the opening ═══════════════════════════════
parts['10zo-khanda-8.html'] = `<section class="khanda"><h1 id="k8">Khaṇḍa VIII · Saṅgraha, the one engine served · <span class="sa">सङ्ग्रह</span></h1>
${ssBox(['3-09'], 'The ayanāṃśa\'s six hundred revolutions in a yuga (3.9): the one formula of chapter 48, now fixed at Kali 0 by the owner.')}
<p>Between 30 October and 13 November 2026 the engine became one repository, the ayanāṃśa was fixed for good, the text's counts were read on the nine scales, and the engine was served as a site and an app. This khaṇḍa records all of it.</p>
<ul>
<li>Chapter 47: the one engine, <b>bharat-ephemeris</b> (एक-यन्त्र).</li>
<li>Chapter 48: the ayanāṃśa fixed at Kali 0 (D23), and the owner's rulings on the served frame (D23a, D23b).</li>
<li>Chapter 49: the nine-scale and śeṣa-scale reading of the text's counts.</li>
<li>Chapter 50: the integer pañcāṅga of Ujjayinī.</li>
<li>Chapter 51: the Saṅgraha observatory, the site and app built on the engine.</li>
<li>Chapter 52: the audit of 12 November: what was checked, what was corrected, and what is open.</li>
<li>Chapter 53: the app's v3 (13 November): the prastāra kakṣyās, the Sarvatobhadra ring, the frames, the scanner of the coming days, the day without sunrise, and the two year counts, Meṣādi and Caitrādi.</li>
</ul>
<p>Read at bharat-ephemeris ${H.be.h} (${H.be.d}), sangraha ${H.sg.h} (${H.sg.d}) and bharat-ephemeris-sangraha ${H.app.h} (${H.app.d}). Where an instant is needed it is ${FIX_LABEL} at Ujjayinī (${LAT4}° N, ${LON4}° E: the Mahākāleśvara jyotirliṅga): ahargaṇa ${f(T_FIX, 6)} days on the D13 meridian.</p>
</section>`;

// ═══════════════════════════════ 47. The one engine ═══════════════════════════════
{
  const readme = atHead(BE, 'README.md');
  const layout = (readme.match(/```\n(yantra\/[\s\S]*?)```/) || [])[1].trim().split('\n').map((l) => { const m = l.match(/^(\S+(?: \S+)*)\s{2,}(.*?)(?:\s{2,}(.*))?$/); return m ? tr([`<span class="k">${esc(m[1])}</span>`, esc(m[2]), esc(m[3] || '')]) : ''; }).filter(Boolean);
  // the gates, in the words of tools/gates.js itself: its header lists them, and a later gate is named where it is written
  const gatesSrc = atHead(BE, 'tools/gates.js');
  const gateText = new Map([...gatesSrc.matchAll(/^ \*\s+(\d+)\. (.+)$/gm), ...gatesSrc.matchAll(/^\/\/ gate (\d+) — (.+?);?$/gm)].map((m) => [+m[1], m[2].trim()]));
  const gateNums = [...new Set([...gatesSrc.matchAll(/say\((\d+),/g)].map((m) => +m[1]))].sort((a, b) => a - b);
  for (const n of gateNums) if (!gateText.has(n)) throw new Error('gen-sangraha: tools/gates.js does not describe its gate ' + n);
  const plan = execFileSync(NODE, ['tools/test-all.js', '--list'], { cwd: BE, encoding: 'utf8' }).trim().split('\n');   // the runner's plan only: nothing is run
  const planFiles = plan.reduce((a, l) => a + l.split(' ').filter((x) => /\.js$/.test(x)).length, 0);
  const suites = git(BE, 'ls-files', 'test', 'yantra/patha', 'gurutva').split('\n').filter((x) => /\.test\.js$|\/test-[^/]+\.js$/.test(x)).length;
  if (planFiles !== suites) throw new Error(`gen-sangraha: the test runner plans ${planFiles} files, git tracks ${suites}`);
  let ran;
  if (RUN_SUITES) {
    const gates = execFileSync(NODE, ['tools/gates.js'], { cwd: BE, encoding: 'utf8' }).trim();
    const testOut = execFileSync(NODE, ['tools/test-all.js'], { cwd: BE, encoding: 'utf8', maxBuffer: 1 << 28 });
    const summary = (testOut.match(/✓ (\d+) runs passed/) || [])[1];
    if (!summary) throw new Error('gen-sangraha: the engine test run did not pass');
    const skipped = (testOut.match(/archive-parity suites skip without BEO_ARCHIVE: ([^—)]+)/) || [])[1];
    ran = `Run at this commit, the gates say: <b>${esc(gates)}</b>. The test runner ran ${summary} runs over ${suites} test files, and all passed.${skipped ? ` The archive-parity suites (${esc(skipped.trim())}) skip without <span class="k">BEO_ARCHIVE</span>.` : ''}`;
  } else {
    ran = `The test runner (<span class="k">tools/test-all.js</span>) plans ${plan.length} runs over ${suites} test files. Neither the gates nor the tests were run for this edition: on ${dateEn(NO_TEST_DATE)} the owner stopped all testing until he asks for it${/not tested/.test(git(BE, 'log', '-1', '--format=%s')) ? `, and the commit read here says of itself that it is not tested` : ''}. So this chapter says what the gates and the tests are, not what they report.`;
  }
  const COM = git(BE, 'log', '--since=2026-10-30T00:00:00+05:30', '--format=%h|%cs|%s').trim().split('\n').map((l) => l.split('|'));
  const com = COM.map(([h, d, ...s]) => tr([`<span class="k">${h}</span>`, d, esc(s.join('|').slice(0, 220)) + (s.join('|').length > 220 ? '…' : '')]));
  const N = LAT.SPANDAS_PER_TURN, nText = N === 30n ** 8n ? '30⁸' : grp(N);
  parts['10zp-47-ekayantra.html'] = `<section><h1 id="s47">47. The one engine, bharat-ephemeris · <span class="sa">एक-यन्त्र</span></h1>
<p>On 30 October 2026 the Sūrya-Siddhānta pūrṇāṅka engine and bharat-ephemeris-offline were joined with their histories (git filter-repo) into one repository. The engine is pure integers and exact rationals on the lattice N = ${nText} a turn, with no foreign ephemeris and no modern table. Comparison with NASA lives in <span class="k">tulana/</span> and is never imported by the engine.</p>
${table(`The layout of the repository, as its README states it. ${src('README.md', `bharat-ephemeris ${H.be.h}`)}`, ['Folder', 'What it holds', 'Rule'], layout)}
<h2 id="s47-1">47.1. The gates and the tests</h2>
<p>The ${word(gateNums.length)} gates of <span class="k">tools/gates.js</span> check the following, in the file's own words:</p>
<ol>
${gateNums.map((n) => `<li>${esc(gateText.get(n))}</li>`).join('\n')}
</ol>
<p>${ran}</p>
<h2 id="s47-2">47.2. The owner's decisions served by the engine</h2>
<p>These are the register's own lines. Words the register has struck through are struck through here, with the correction it gives beside them.</p>
<ul>${['D13', 'D22', 'D23', 'D23a', 'D23b'].map((id) => `<li>${md(dec(id))}</li>`).join('')}</ul>
<p>${src('decisions/DECISIONS.md', `sangraha ${H.sg.h}`)}</p>
<h2 id="s47-3">47.3. The commits since the join</h2>
${table(`bharat-ephemeris from 2026-10-30: ${COM.length} commits. ${src('git log', `bharat-ephemeris ${H.be.h}`)}`, ['Commit', 'Date', 'What'], com, 'small keep')}
</section>`;
}

// ═══════════════════════════════ 48. The ayanāṃśa fixed at Kali 0 ═══════════════════════════════
{
  const modSrc = atHead(SG, AS_REL + 'ayanamsha-kali0.js');
  const header = modSrc.split('\n').filter((l) => /^\/\/\s{2,}/.test(l)).map((l) => l.replace(/^\/\/\s+/, ''));
  const kFix = AY.kaliYears(T_FIX);
  const Ks = [0, QTR, 2 * QTR, kFix, 3 * QTR, LIB];
  const krows = Ks.map((K, i) => tr([i === 3 ? `<b>${f(K, 4)}</b> (the instant)` : grp(K), n_(f(((K / LIB) % 1) * 360, 4) + '°'), n_(f(AY.triangle(((K / LIB) % 1) * 360), 6)), n_(f(AY.ayanamshaFromKali(K), 4) + '°'), n_(K >= QTR && K <= 3 * QTR ? f(RATE * (K - 2 * QTR), 1) + '″' : '—')]));
  const text = engineText, worst = d23Worst;
  const years = [yearOfKali(2 * QTR), 1000, 1500, 1900, 2000, 2100, 2500, SPAN_TO];
  const yrows = years.map((y) => { const t = civ(y), K = AY.kaliYears(t), d23 = AY.ayanamsha(t), ss = text(K), ub = UB.ayanamsha(t);
    return tr([n_(y), n_(f(K, 3)), n_(f(d23, 4)), n_(f(ss, 4)), n_(f((d23 - ss) * 3600, 3)), n_(f(ub, 4)), n_(f(ub - d23, 4))]); });
  const sFix = text(kFix);
  const yearDays = AY.YUGA_DAYS / AY.YUGA_YEARS, perDay = RATE / yearDays;
  const edge = civ(WIN_TO), gapEdge = UB.ayanamsha(edge) - AY.ayanamsha(edge);
  parts['10zq-48-ayanamsha.html'] = `<section><h1 id="s48">48. The ayanāṃśa fixed at Kali 0 · <span class="sa">अयनांश, कलि-शून्य</span></h1>
${ssBox(['3-09', '3-10'], 'Six hundred revolutions of the ayana in a yuga; the bhuja of the place × 3 ÷ 10 is the ayanāṃśa, added to the graha for the krānti, the shadow and the cara.')}
<p>On ${dateEn(D23_DATE)} the owner fixed the ayanāṃśa for good (decision D23): "${esc(D23_WORDS)}". The formula is the text's own (3.9–3.12), in counts, anchored at Kali 0. The zero in ${yearOfKali(2 * QTR)} CE is a consequence of it, not an anchor. The module <span class="k">${AS_REL}ayanamsha-kali0.js</span> states it as follows:</p>
<pre class="small">${esc(header.join('\n'))}</pre>
<p>${src('ayanamsha-kali0.js (header)', `sangraha ${H.sg.h}`)}</p>
${table(`The formula at the quarter points and at the instant. ${src('ayanamsha-kali0.js ayanamshaFromKali', `sangraha ${H.sg.h}`)}`, ['#K (Kali years)', `#φ = frac(K/${LIB})·360`, '#T', `#A = −${AMP}°·T`, `#A″ = ${RATE}(K − ${2 * QTR})`], krows)}
<h2 id="s48-1">48.1. The rates</h2>
<p>One libration is ${grp(LIB)} years: ${grp(AY.YUGA_YEARS)} ÷ ${AY.LIBRATIONS_PER_YUGA}. A quarter is ${grp(QTR)} years and moves the ayanāṃśa ${AMP}°. So the rate is ${f(RATE, 0)}″ a year, ${f(RATE * 100 / 3600, 1)}° a century, and ${f(perDay, 4)}″ a day on the text's year of ${f(yearDays, 6)} days. It changes direction every ${grp(2 * QTR)} years. At the instant, K = ${f(kFix, 4)} and A = ${f(dFix, 4)}° = ${f(dFix * 3600, 1)}″.</p>
<h2 id="s48-2">48.2. The engine against D23</h2>
<p>The engine has the same formula as the text tier's <span class="k">computeAyanamsha(yearCE, 'surya_siddhanta')</span> (purnanka-siddhanta-advanced.js), written from ${yearOfKali(2 * QTR)} CE. It agrees with D23 everywhere. On 1 January of every year from ${SPAN_FROM} to ${SPAN_TO} CE the largest difference is ${f(worst * 3600, 4)}″; that is the rounding of the year. At the instant the engine's formula gives ${f(sFix, 4)}°.</p>
<p>The bīja tier is different. Its udaya-bīja frame carries a <i>measured</i> ayanāṃśa: the same libration with its bīja fitted to the sky together with ε and the star-rotation. At the instant it serves ${f(uFix, 4)}°, which is ${f(uFix - dFix, 4)}° from D23.</p>
${table(`D23, the engine's text formula, and the bīja frame on 1 January of each year. ${src('ayanamsha-kali0.js; purnanka-siddhanta-advanced.js computeAyanamsha; udaya-bija.js ayanamsha', `sangraha ${H.sg.h} · bharat-ephemeris ${H.be.h}`)}`, ['#Year CE', '#K', '#D23 (°)', '#Engine text formula (°)', '#Difference (″)', '#Bīja frame (°)', '#Bīja − D23 (°)'], yrows)}
<p><b>The measured frame outside its window.</b> The bīja frame's ayanāṃśa was fitted over ${WIN_FROM}–${WIN_TO}. Its base was once the text's rising segment carried in a straight line, which ${segFirstOut === null ? `stayed within ${AMP}° to ${SPAN_TO} CE` : `passed ${AMP}° in ${segFirstOut} CE`} and reached ${f(ubSegment(civ(SPAN_TO)), 1)}° in ${SPAN_TO} CE. Since bharat-ephemeris ${UB_COMMIT.h} the base is the text's whole libration (D23), and the measured mean bīja is read as a shift of the libration's phase: ${f(gapEdge, 3)}° at ${WIN_TO} CE is ${f(gapEdge / (AMP / QTR), 0)} years of the same triangle. On the rising segment this gives the same number, so the window is unchanged. Past the crest the frame turns with the text. The largest value from ${SPAN_FROM} to ${SPAN_TO} CE is ${f(ubMax, 3)}° (in ${ubMaxYear} CE), and in ${SPAN_TO} CE it is ${f(UB.ayanamsha(civ(SPAN_TO)), 2)}°, where D23 gives ${f(AY.ayanamsha(civ(SPAN_TO)), 2)}°. ${ubFirstOut === null ? `It never passes ${AMP}°.` : `It passes ${AMP}° in ${ubFirstOut} CE.`} On ${dateEn(PHASE_DATE)} the owner ratified the phase shift: "${esc(PHASE_WORDS)}".</p>
<p><b>Where it applies.</b> D23 enters only the krānti, the cara, the sunrise, the shadow and the lagna: sāyana = nirayaṇa + A. The places of the grahas never move by it. The text tier and the integer pañcāṅga (chapter 50) use D23 as written. The bīja tier's lagna and sunrise use the measured frame, ${f(uFix - dFix, 2)}° from D23 at the instant. On ${dateEn(D23A_DATE)} the owner ruled on that gap (D23a, "${esc(D23A_1)}"): the served ayanāṃśa stays the measured one, the D23 number is shown beside it, and no served value changes. The same day he ruled that a frame chooses the ayanāṃśa only (D23a, "${esc(D23A_2)}"; D23b): no graha place moves with it, and in another frame the lagna moves by the difference of the two ayanāṃśas. The register's own lines are in chapter 47.2.</p>
</section>`;
}

// ═══════════════════════════════ 49. The nine scales and the śeṣa scales ═══════════════════════════════
const C = ANKA.COUNTS;                                                            // the text's counts, read by the engine from its own modules (no count is typed here)
const DAY_MS = 86400000n, DEN = C.earthCivilDays * DAY_MS;
const UJJAIN_MS = BigInt(Math.round(MER.MERIDIAN_DEG * 1e4)) * 24n;               // MERIDIAN_DEG/360 of a day, in whole milliseconds
const T_MS = BigInt(FIX_MS) + 2440587n * DAY_MS + DAY_MS / 2n - (BigInt(KD.KALI_JDN) * DAY_MS - DAY_MS / 2n) + UJJAIN_MS;   // the instant in whole milliseconds from Kali 0 (midnight on the D13 meridian): JD(ms) − JD(Kali 0) + the meridian
if (Math.abs(Number(T_MS) / 86400000 - T_FIX) > 1e-8) throw new Error('gen-sangraha: the integer day count disagrees with meridian.js daysOfJd');
{
  const R = [['Candra', C.candra], ['Sūrya', C.surya], ['Maṅgala', C.mangala], ['Budha (śīghrocca)', C.budha], ['Guru', C.guru], ['Śukra (śīghrocca)', C.shukra], ['Śani', C.shani], ['Rāhu', C.rahuUnsigned], ['Candrocca', C.candrocca]];
  const NAVA = [2, 3, 4, 5, 6, 7, 8, 9];
  const chain = (num, ks) => { const d = []; let n = num % DEN; for (const k of ks) { n *= BigInt(k); d.push(Number(n / DEN)); n %= DEN; } return { d, idx: d.reduce((a, v, i) => a * ks[i] + v, 0) }; };
  const CHAINS = { rashi: [2, 2, 3], nakshatra: [3, 3, 3], tithi: [2, 3, 5], karana: [2, 3, 5, 2], pada: [3, 3, 3, 4] };   // the owner's rule: each limb's count taken as its factors in turn
  const count = (ks) => ks.reduce((a, b) => a * b, 1);
  if (count(NAVA) !== ANKA.anka({}).sheshaScale.value.cells9Factorial) throw new Error('gen-sangraha: the nine scales disagree with yantra/anka-sarani.js');
  let checks = 0;
  const rows = R.map(([g, rv]) => { let num = (T_MS * rv) % DEN; const whole = (T_MS * rv) / DEN;
    if (g === 'Rāhu') num = ((DEN / 2n - num) % DEN + DEN) % DEN;
    if (g === 'Candrocca') num = (num + DEN / 4n) % DEN;
    const x = Number(num) / Number(DEN), r12 = chain(num, CHAINS.rashi), n27 = chain(num, CHAINS.nakshatra), p108 = chain(num, CHAINS.pada);
    if (r12.idx !== Math.floor(x * count(CHAINS.rashi)) || n27.idx !== Math.floor(x * count(CHAINS.nakshatra)) || p108.idx !== Math.floor(x * count(CHAINS.pada))) throw new Error('gen-sangraha: a śeṣa chain disagrees with ⌊x·n⌋ for ' + g);
    checks += 3;
    return tr([g, n_(grp(whole)), n_(dms(x * 360)), n_(chain(num, NAVA).d.join(' ')), n_(`[${r12.d.join(' ')}] → ${RASHI[r12.idx]}`), n_(`[${n27.d.join(' ')}] → ${NAK[n27.idx]}`), n_(`${p108.idx + 1}`)]); });
  const dot = (ks) => ks.join(' · ');
  const units = [['rāśi', CHAINS.rashi], ['nakṣatra', CHAINS.nakshatra], ['tithi', CHAINS.tithi], ['karaṇa (half-tithi)', CHAINS.karana], ['nakṣatra-pāda, navāṃśa', CHAINS.pada]].map(([u, ks]) => tr([u, n_(grp(count(ks))), dot(ks)]))
    .concat([tr(['the nine scales', n_(grp(count(NAVA))), `${dot(NAVA)} = ${NAVA[NAVA.length - 1]}!`])]);
  parts['10zr-49-nava-shesha.html'] = `<section><h1 id="s49">49. The nine scales and the śeṣa scales · <span class="sa">नव-स्केल, शेष-स्केल</span></h1>
${ssBox(['1-53'], 'Mean place = days × revolutions ÷ civil days: a whole number of revolutions and a remainder (śeṣa). Every limb below is read off that remainder.')}
<p>On 9–10 November 2026 the owner set out how the text's counts are to be read. Every quantity is a count divided by a count: whole revolutions and a remainder. A change of scale multiplies the remainder by a whole number, which gives a new digit and a new remainder. Nothing else is used: no decimal, no second correction.</p>
<p>The nine scales are the mixed radix ${NAVA[0]}, ${NAVA[1]}, …, ${NAVA[NAVA.length - 1]}, and together they make ${NAVA[NAVA.length - 1]}! = ${grp(count(NAVA))} cells. The śeṣa scales of the limbs are the factors of each limb's count, taken in turn.</p>
${table(`The limbs and their śeṣa chains. ${src('the owner\'s rule (sangraha audits/anka-sarani-2026-11-09); the nine scales\' cell count also in yantra/anka-sarani.js sheshaScale', `sangraha ${H.sg.h} · bharat-ephemeris ${H.be.h}`)}`, ['Limb', '#Count', 'Chain of scales'], units)}
<h2 id="s49-1">49.1. The nine grahas at the instant, by the text's counts</h2>
<p>t = ${grp(T_MS)} ms from Kali 0 (Ujjayinī midnight on the D13 meridian), at ${FIX_LABEL}. Each graha is t × bhagaṇa ÷ (${grp(C.earthCivilDays)} × ${grp(DAY_MS)}), all in BigInt. The text's rules for the two special grahas: Rāhu is counted backward from 180°, and the Candrocca starts at 90°. Budha and Śukra are given by their śīghroccas, because their mean is the Sun's.</p>
${table(`Mean places from the text's integers. The nine-scale digits d₂…d₉ of the remainder; the rāśi chain ×${CHAINS.rashi.join('→×')}; the nakṣatra chain ×${CHAINS.nakshatra.join('→×')}; the pāda (1–${count(CHAINS.pada)}) from ×${CHAINS.pada.join('→×')}. ${checks} chain indices were each checked against ⌊x·n⌋. ${src('computed here in BigInt from the counts of yantra/anka-sarani.js COUNTS (SS 1.29–1.34, read from sphuta.js and ss-graha.js)', `bharat-ephemeris ${H.be.h}`)}`, ['Graha', '#Whole revolutions', '#Remainder as arc', '#d₂ … d₉', '#Rāśi', '#Nakṣatra', '#Pāda'], rows)}
<p>These are the text's <i>mean</i> places (madhyama). The served places are the bīja tier's true places (chapter 51). The difference between the two is the four steps of the text and the bīja.</p>
</section>`;
}

// ═══════════════════════════════ 50. The integer pañcāṅga of Ujjayinī ═══════════════════════════════
{
  const scriptSrc = atHead(SG, AS_REL + 'purnanka-panchanga.js');
  const out = execFileSync(NODE, ['purnanka-panchanga.js', String(FIX_MS)], { cwd: AS, encoding: 'utf8' });   // the script's own door for a fixed instant: unix milliseconds
  const toAscii = (s) => s.replace(/[\u0966-\u096F]/g, (c) => String(c.charCodeAt(0) - 0x0966));
  const lines = toAscii(out).split('\n').filter((l) => !/^\s*$/.test(l));
  const compareFrom = lines.findIndex((l) => /^8 ·/.test(l));
  const shown = (compareFrom > 0 ? lines.slice(0, compareFrom) : lines).join('\n');
  const tScript = (/t = [^=]*= (\d+) ms/.exec(shown) || [])[1];
  if (tScript !== String(T_MS)) throw new Error(`gen-sangraha: the script counts t = ${tScript} ms, this generator ${T_MS} ms (the script reads its own copy of meridian.js)`);
  parts['10zs-50-purnanka-panchanga.html'] = `<section><h1 id="s50">50. The integer pañcāṅga of Ujjayinī · <span class="sa">पूर्णाङ्क पञ्चाङ्ग</span></h1>
${ssBox(['2-61', '2-62'], 'The cara from the krānti and the palabhā (2.61–2.62): the sunrise of the place, and from it every limb of the day.')}
<p>On 10 November the owner asked for the Ujjayinī pañcāṅga worked "without confusion, line by line, in whole numbers". The script <span class="k">purnanka-panchanga.js</span> does that. It takes the clock instant in whole milliseconds and works through the following, in order:</p>
<ul>
<li>the ahargaṇa;</li>
<li>the nine grahas by t × bhagaṇa ÷ (yuga-days × ${grp(DAY_MS)});</li>
<li>the D23 ayanāṃśa;</li>
<li>the sāyana Sun and the krānti from the text's ${JYAS} jyās (R ${SU.R}, paramā-krānti ${SU.PARAMA});</li>
<li>Ujjayinī's palabhā, cara and sunrise (SS 2.61–2.63);</li>
<li>the five limbs, each from its śeṣa chain;</li>
<li>the lagna by the rising times of the signs.</li>
</ul>
<p>Every step is printed. Below is its output at ${FIX_LABEL}, verbatim; the script's numerals are shown in ASCII digits.</p>
<pre class="small">${esc(shown)}</pre>
<p>${src(`purnanka-panchanga.js (sha256 ${sha12(scriptSrc)}) run at the instant, given to it in milliseconds`, `sangraha ${H.sg.h}`)}</p>
<p>The script counts Ujjayinī as ${grp(UJJAIN_MS)} ms after Laṅkā midnight, i.e. ${f(Number(UJJAIN_MS) / 240000, 4)}° E: the D13 meridian through the Mahākāleśvara jyotirliṅga (chapter 52.2), which it reads, with the latitude, from the engine's <span class="k">yantra/meridian.js</span>. Its t equals the t of chapter 49 to the millisecond. ${compareFrom > 0 ? 'The script\'s last section sets these mean places beside the served engine\'s true places; the served places are in chapter 51, and that section is not printed here.' : ''}</p>
</section>`;
}

// ═══════════════════════════════ 51. The Saṅgraha observatory ═══════════════════════════════
const ROUTER = require(APP + 'backend/src/router.js');
const call = (mod, q) => ROUTER.dispatchApi(mod, new URLSearchParams(q));
const Q_FIX = `date=${FIX.date}&time=${FIX.time}&${PLACE}`;
// the chart of chapters 52 and 53: a birth at the khaṇḍa's instant at Ujjayinī, so every table can be made again; and the scanner from that date
const KUNDALI = call('kundali', `${Q_FIX}&birthDate=${FIX.date}&birthTime=${FIX.time}&birthLat=${LAT4}&birthLon=${LON4}&birthTzMin=${FIX.tzMin}&targetDate=${FIX.date}&targetTime=${FIX.time}`);
const SCAN = (() => { try { return call('muhurta-scan', `date=${FIX.date}&${PLACE}`); } catch (e) { return null; } })();
const auditSrc = atHead(APP, 'scripts/adversarial-audit-suite.mjs');
const vendorStamp = (() => { const head = fs.readFileSync(APP + 'backend/vendor/bharat-ephemeris/dist/yantra.web-patha.cjs', 'utf8').slice(0, 400), m = /^\/\* bharat-ephemeris (\S+) · [^*]*?built (\S+) ·/.exec(head); if (!m) throw new Error('gen-sangraha: the app\'s vendored bundle carries no stamp'); return { sha: m[1], built: m[2] }; })();
// the vendored engine files beside this engine, file by file (the bundles carry their own build stamp and are not compared byte for byte)
const vendored = JSON.parse(atHead(APP, 'backend/vendor.manifest.json')).files['bharat-ephemeris'].filter((p) => !p.startsWith('dist/'));
const vendorDiff = vendored.filter((p) => { const a = APP + 'backend/vendor/bharat-ephemeris/' + p, b = BE + p; return !fs.existsSync(b) || !fs.readFileSync(a).equals(fs.readFileSync(b)); });
{
  const reg = atHead(APP, 'frontend/src/index-registry.ts');
  const doors = [...reg.matchAll(/\{ href: "([^"]+)", apiMod: "([^"]+)", sa: "([^"]+)", en: "([^"]+)", khanda: "([^"]+)" \}/g)];
  if (!doors.length) throw new Error('gen-sangraha: no door found in the app\'s registry');
  const EPS = [...atHead(APP, 'backend/src/router.js').matchAll(/^\s*case "([a-z0-9-]+)":/gm)].map((m) => m[1]);   // every endpoint the router answers
  const EXTRA = { gazetteer: '&q=ujjain' };
  const answers = EPS.map((m) => { let r = null, err = null; try { r = call(m, Q_FIX + (EXTRA[m] || '')); } catch (e) { err = e.message; } return { m, r, err }; });
  const erows = answers.map(({ m, r, err }) => { const keys = r && typeof r === 'object' ? Object.keys(r) : [];
    return tr([`<span class="k">/api/v1/${m}</span>`, err ? `<b>error</b>: ${esc(err.slice(0, 120))}` : 'answers', n_(keys.length), esc(keys.slice(0, 7).join(', ') + (keys.length > 7 ? ', …' : ''))]); });
  const withD11 = answers.filter(({ r }) => r && typeof r === 'object' && r.disclaimer).length;
  const sky = answers.find((a) => a.m === 'sky').r;
  const Wd = require(BE + 'yantra/web-patha.js');                              // the engine's own door, in source (dist/ is built from it and is never tracked)
  const gBe = Wd.grahas(JD_FIX);
  const KEYS = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu'];
  const NM = { sun: 'Sūrya', moon: 'Candra', mars: 'Maṅgala', mercury: 'Budha', jupiter: 'Guru', venus: 'Śukra', saturn: 'Śani', rahu: 'Rāhu', ketu: 'Ketu' };
  let maxd = 0;
  const brows = KEYS.map((k) => { const b = sky.bodies.find((x) => x.key === k), lb = ((gBe[k].lon % 360) + 360) % 360, d = Math.abs(((b.lon - lb + 540) % 360) - 180) * 3600; maxd = Math.max(maxd, d);
    return tr([NM[k], n_(dms(b.lon)), RASHI[Math.floor(b.lon / 30)], NAK[Math.floor(b.lon / (360 / 27))] + ' ' + b.pada, n_(dms(lb)), n_(f(d, 6))]); });
  const P = sky.panchangaSummary;
  // the app's own source at its commit: files, what they name, what they print
  const backFiles = git(APP, 'ls-files', 'backend/src').split('\n').filter(Boolean), frontFiles = git(APP, 'ls-files', 'frontend/src').split('\n').filter(Boolean);
  const ownText = [...backFiles, ...frontFiles].filter((p) => /\.(js|cjs|mjs|ts|tsx|css|json|html|md)$/.test(p)).map((p) => atHead(APP, p));
  const CDN_RE = new RegExp(need(/const FORBIDDEN_CDN_RE = \/(.+)\/g;/.exec(auditSrc), 'the audit suite\'s list of outside hosts')[1], 'g');   // the hosts the app's own audit forbids
  const cdnHits = ownText.reduce((a, t) => a + (t.match(CDN_RE) || []).length, 0), devaHits = ownText.reduce((a, t) => a + (t.match(/[\u0966-\u096F]/g) || []).length, 0);
  const none = (n, one, many) => (n === 0 ? `no ${one}` : `${grp(n)} ${n === 1 ? one : many}`);
  const bport = need(/PORT=(\d+)/.exec(JSON.parse(atHead(APP, 'backend/package.json')).scripts.start), 'the backend port')[1];
  const fpkg = JSON.parse(atHead(APP, 'frontend/package.json')), fport = need(/-p (\d+)/.exec(fpkg.scripts.start), 'the frontend port')[1];
  const major = (v) => String(v).replace(/^[^0-9]*/, '').split('.')[0];
  const gateTitles = [...auditSrc.matchAll(/^[ \t]*\/\/ PASS ([0-9]+): (.+)$/gm)].map((m) => ({ n: +m[1], title: m[2].trim() }));
  let auditText;
  if (RUN_SUITES) {
    const audit = execFileSync(NODE, ['scripts/adversarial-audit-suite.mjs'], { cwd: APP, encoding: 'utf8', maxBuffer: 1 << 28 });
    const passes = audit.split('\n').filter((l) => /^\[PASS/.test(l)).map((l) => l.replace(/tcp-loopback-127\.0\.0\.1:\d+/, 'tcp-loopback-127.0.0.1').replace(/\(\d+ ms\)/, ''));
    const fails = audit.split('\n').filter((l) => /^\[FAIL/.test(l));
    auditText = `<p>The app's audit suite ran at this commit: ${passes.length} gates passed and ${fails.length} failed.</p>
<ul class="small">${passes.map((l) => `<li>${esc(l)}</li>`).join('')}${fails.map((l) => `<li><b>${esc(l)}</b></li>`).join('')}</ul>
<p>A passing gate says only what it checks. The places were compared independently above. The open items are in chapter 52.</p>`;
  } else {
    auditText = `<p>The app's audit suite (<span class="k">scripts/adversarial-audit-suite.mjs</span>) holds ${gateTitles.length} gates, each opened by a <span class="k">// PASS n:</span> line of its own source. It was not run for this edition: on ${dateEn(NO_TEST_DATE)} the owner stopped all testing until he asks for it. The gates are listed by the titles the suite gives them; a title says what a gate looks at, not what it found.</p>
<ol class="small">${gateTitles.map((g) => `<li>${esc(g.title)}</li>`).join('')}</ol>
<p>${src('scripts/adversarial-audit-suite.mjs', `bharat-ephemeris-sangraha ${H.app.h}`)}</p>
<p>The places were compared independently above. The open items are in chapter 52.</p>`;
  }
  parts['10zt-51-sangraha.html'] = `<section><h1 id="s51">51. The Saṅgraha observatory · <span class="sa">सङ्ग्रह वेधशाला</span></h1>
<p>On 11–12 November 2026 the engine was served as a site and an app, <b>bharat-ephemeris-sangraha</b>. It has two applications that share no code and talk only through JSON over the loopback:</p>
<ul>
<li><b>Backend:</b> Node, <span class="k">127.0.0.1:${bport}</span>, ${backFiles.length} source files. It answers <span class="k">/api/v1/*</span> from a vendored copy of bharat-ephemeris.</li>
<li><b>Frontend:</b> Next.js ${major(fpkg.dependencies.next)} with React ${major(fpkg.dependencies.react)}, <span class="k">127.0.0.1:${fport}</span>, ${frontFiles.length} source files. It is ${word(doors.length)} doors and draws every instrument as SVG.</li>
</ul>
<p>At this commit its own source (${backFiles.length + frontFiles.length} files under <span class="k">backend/src</span> and <span class="k">frontend/src</span>) names ${none(cdnHits, 'outside font or CDN host', 'outside font or CDN hosts')} and holds ${none(devaHits, 'Devanāgarī numeral', 'Devanāgarī numerals')}. ${withD11 === EPS.length ? `All ${EPS.length}` : `${withD11} of the ${EPS.length}`} endpoints' answers carry the D11 disclaimer: computation, not prediction.</p>
${table(`The ${word(doors.length)} doors. ${src('frontend/src/index-registry.ts NAV_DOORS', `bharat-ephemeris-sangraha ${H.app.h}`)}`, ['Route', 'Door', '', 'Endpoint', 'Khaṇḍa'], doors.map((m) => tr([`<span class="k">${esc(m[1])}</span>`, `<span class="sa">${esc(m[3])}</span>`, esc(m[4]), `<span class="k">/api/v1/${esc(m[2])}</span>`, esc(m[5])])))}
${table(`Every endpoint of the backend's router, called in-process at ${FIX_LABEL}, Ujjayinī. ${src('backend/src/router.js dispatchApi', `bharat-ephemeris-sangraha ${H.app.h}`)}`, ['Endpoint', 'Result', '#Top-level fields', 'First fields'], erows)}
<h2 id="s51-1">51.1. The sky door against the engine</h2>
<p>The app computes nothing of its own here: it serves its vendored copy of the engine, a bundle stamped bharat-ephemeris ${esc(vendorStamp.sha)} (built ${esc(vendorStamp.built.slice(0, 10))}). This book reads bharat-ephemeris ${H.be.h}. Beside that engine's own door, <span class="k">yantra/web-patha.js</span>, the sky door's places ${maxd < 5e-7 ? `are equal to ${f(maxd, 6)}″` : `differ by at most ${f(maxd, 6)}″`} at the instant.</p>
${table(`<span class="k">/api/v1/sky</span> at ${FIX_LABEL} beside <span class="k">grahas(jd)</span> of bharat-ephemeris's own door yantra/web-patha.js. ${src('backend router; bharat-ephemeris yantra/web-patha.js', `bharat-ephemeris-sangraha ${H.app.h} · bharat-ephemeris ${H.be.h}`)}`, ['Graha', '#App', 'Rāśi', 'Nakṣatra, pāda', '#Engine', '#Difference (″)'], brows)}
<p>The sky door's day at that instant: ahargaṇa ${grp(P.ahargana)}, ${esc(P.vara)}; sunrise ${esc(P.sunriseClock)} and sunset ${esc(P.sunsetClock)} IST; tithi ${esc(P.tithi.paksha)} ${esc(P.tithi.name)}, ending ${esc(P.tithi.endClock)}; nakṣatra ${esc(P.nakshatra.name)}.${FIX.time < P.sunriseClock ? ' The instant is before sunrise, so the civil day is still the previous one.' : ''} Its lagna is ${dms(sky.lagna.lon)}. Its D23 ayanāṃśa is ${f(sky.meta.ayanamshaKali0D23, 4)}°, beside the bīja frame's ${f(sky.meta.ayanamshaUdayaBija, 4)}°.</p>
<h2 id="s51-2">51.2. Its own audit</h2>
${auditText}
</section>`;
}

// ═══════════════════════════════ 52. The audit of 12 November ═══════════════════════════════
{
  const fixCommit = commitOf('the text tier\'s istakāla from the instant and the place'), latCommit = commitOf('the default site\'s latitude is the Mahākāleśvara jyotirliṅga'), palCommit = commitOf('the palabhā of the place from its latitude'), siteCommit = commitOf('palabhā: the site\'s default is the owner\'s latitude');
  const mb = call('grantha', 'corpus=mahabhashya&chapter=1').corpusReader.chapters;
  const mbCounts = mb.map((c) => `${c.chapter}: ${grp(c.verseCount)}`).join(', ');
  // the text tier's lagna through the day, now and with the old fixed istakāla
  const OLD_ISTAKALA = 27.5;   // the fixed istakāla the text tier used before the correction (the finding itself)
  const Y = require(BE + 'yantra/omni-cosmic-orchestrator.js'), { Q, turnSpandasOfDays } = LAT;
  const at = (jd, extra) => { const t = MER.daysOfJd(jd), ah = Math.floor(t); return Y.evaluateOmniCosmicSystem({ ahargana: ah, subDaySpanda: turnSpandasOfDays(Q(BigInt(Math.round((t - ah) * 1e9)), 1000000000n)).round(), ...extra }).meta; };
  const JD0 = Math.floor(JD_FIX - 0.5) + 0.5, jdIst = (h) => JD0 + (h - FIX.tzMin / 60) / 24;   // an IST hour of the khaṇḍa's date
  const lrows = [8, 12, 16, 20].map((h) => { const jd = jdIst(h), b = at(jd, {}), p = at(jd, { tier: 'patha' }), old = at(jd, { tier: 'patha', istakalaGhati: OLD_ISTAKALA });
    return tr([`${String(h).padStart(2, '0')}:00 IST`, n_(f(b.ishtakalaGhati, 3)), n_(dms(b.lagnaDeg)), n_(f(p.ishtakalaGhati, 3)), n_(dms(p.lagnaDeg)), n_(dms(old.lagnaDeg))]); });
  const gapNoon = at(jdIst(12), {}).ishtakalaGhati - at(jdIst(12), { tier: 'patha' }).ishtakalaGhati;
  const pal = (x) => { const a = Math.floor(x), v = Math.floor((x - a) * 60), p = Math.round(((x - a) * 60 - v) * 60); return `${a};${String(v).padStart(2, '0')},${String(p).padStart(2, '0')}`; };
  const palSite = SU.palabhaOf(MER.UJJAYINI_LAT_DEG);
  const PAL_BEFORE = [5, 8, 33];   // the palabhā the integer script stated before 13 November (the finding itself)
  const palBefore = PAL_BEFORE[0] + PAL_BEFORE[1] / 60 + PAL_BEFORE[2] / 3600, latOfBefore = SU.latitudeOfPalabha(palBefore), latOfBeforeTan = Math.atan(palBefore / 12) * 180 / Math.PI;   // by the text's jyās (the engine's door), and by the plain tangent
  const OFF = MER.RECORD_OFFSET_Q, offSec = Number(OFF.num * 86400000n / OFF.den) / 1000;
  const N = LAT.SPANDAS_PER_TURN, nText = N === 30n ** 8n ? '30⁸' : grp(N);
  const crestYear = yearOfKali(3 * QTR);
  const K0 = KUNDALI.v3Jyotisha || {}, scanDays = SCAN && SCAN.days ? SCAN.days.length : 0;
  const v3Built = [K0.frames && 'the frames table', K0.sarvatobhadra && 'the Sarvatobhadra\'s outer ring', K0.kakshyaPrastara && 'the prastāra kakṣyās', scanDays && `the ${scanDays}-day muhūrta scanner`].filter(Boolean);
  const row = (what, found, done, st) => tr([what, found, done, `<b>${st}</b>`]);
  const rows = [
    row('The book against D1', 'Chapters 14, 40 and 46, §1, §8.3–8.4 and the glossary printed N = 2⁷·3⁸·5⁹ or 2⁷·3⁸·5⁸.', `Chapters 14–18 and 40–46 regenerated from the engines at their commits (N = ${nText}, paramāṇu ${grp(LAT.PARAMANU_SPANDAS)}, 1″ = ${grp(LAT.SPANDAS_PER_ARCSEC)} spandas); the edition-1 figures corrected in place and said so on Khaṇḍa I's opening page.`, 'corrected'),
    row('The source of Khaṇḍa VII', 'It read the old SSP repository.', 'Re-pointed to bharat-ephemeris at HEAD, with the D13 meridian through yantra/meridian.js and the D21a Citrā zero in chapter 42.', 'corrected'),
    row('The text tier\'s istakāla', `evaluateOmniCosmicSystem({ tier: 'patha' }) without an istakāla used ${OLD_ISTAKALA} ghaṭī at every instant, so its lagna stood still all day; a test (test-shuddhi 13) asserted the ${OLD_ISTAKALA}.`, `The istakāla now comes from the instant and the place: the text's sunrise, local midday less the half-day of SS 2.60–2.63. A caller's istakāla is still honoured, and the source is named in meta.istakalaSource. The polar fallback counts from the mean 15th ghaṭī. Test 8 was added to test-omni-engine, and test-shuddhi 13 was corrected. Commit ${esc(fixCommit.text)}.`, 'corrected'),
    row('The text tier\'s palabhā', 'Given only a latitude, the orchestrator still used Ujjayinī\'s stated palabhā (5;8 aṅgula) for the cara and the lagna.', `The palabhā is now 12 × akṣajyā ÷ lambajyā of the given latitude, and Ujjayinī's only when no place is given. Commit ${esc(palCommit.text)}. Since ${esc(siteCommit.text)} the default is the site's own palabhā by the text's jyās, ${pal(palSite)} aṅgula.`, 'corrected'),
    row('Mahābhāṣya chapter counts', 'The app listed placeholder counts (23 for the Paspaśā, 120 for every adhyāya) for the units not yet opened.', `Each unit is parsed once and its real count served: ${mbCounts}.`, 'corrected'),
    row('The kuṇḍalī request state', 'A failed or aborted request could leave the previous client\'s chart shown as current; switching client kept the previous client\'s life events for rectification.', 'The page tracks which inputs the shown chart belongs to and says so when they differ or a request fails; an aborted request no longer touches the state; loading a profile or a tatkāla praśna clears the life events.', 'corrected on 12 November'),
    row('The app\'s doors in a browser', 'Opened live, the home door and the kuṇḍalī door crashed (React error #31): the turn clock\'s kapāla and the D11 disclaimer, both objects, were put on the page as text.', 'Both were formatted as text. On 12 November all ten doors of that day, loaded in a browser against the production build, rendered their content with no application error.', 'corrected on 12 November'),
    row('The app\'s engine', 'The app serves a vendored copy of bharat-ephemeris.', `Its bundle is stamped bharat-ephemeris ${esc(vendorStamp.sha)}. Of the ${vendored.length} vendored source files and records, ${vendored.length - vendorDiff.length} are byte-identical to bharat-ephemeris ${H.be.h} and ${vendorDiff.length} differ${vendorDiff.length ? ` (${vendorDiff.map((p) => esc(p.replace(/^.*\//, ''))).join(', ')})` : ''}.`, vendorDiff.length ? 'open: the app is to be vendored again' : 'verified'),
    row('D23 in the engine', 'Is the engine\'s text formula the owner\'s?', `Its largest difference from D23 is ${f(d23Worst * 3600, 4)}″, the rounding of the year, ${SPAN_FROM}–${SPAN_TO} CE (chapter 48).`, d23Worst * 3600 < 0.01 ? 'verified' : 'open'),
    row(`The bīja frame's ayanāṃśa beyond ${WIN_FROM}–${WIN_TO}`, `udaya-bīja's ayanāṃśa ran on in a straight line past the libration's crest (${crestYear} CE): it ${segFirstOut === null ? `stayed within ${AMP}°` : `passed ${AMP}° in ${segFirstOut} CE`} and reached ${f(ubSegment(civ(SPAN_TO)), 1)}° in ${SPAN_TO} CE.`, `Its base is now the text's whole libration (D23), and the measured bīja is a shift of phase: the window ${WIN_FROM}–${WIN_TO} is unchanged (${sci(windowShift)}°), the largest value ${SPAN_FROM}–${SPAN_TO} CE is ${f(ubMax, 2)}°, and ${SPAN_TO} CE gives ${f(UB.ayanamsha(civ(SPAN_TO)), 2)}°. test-udaya 6. Commit ${esc(UB_COMMIT.text)}. The owner ratified it on ${dateEn(PHASE_DATE)}: "${esc(PHASE_WORDS)}".`, 'corrected'),
    row('The bīja frame\'s offset from D23', `Inside the window the measured frame stands ${f(uFix - dFix, 4)}° from D23 at the instant: that is the measured sky, carried as a phase of the same libration.`, `Kept: it is a measurement, not a second formula. D23 is served beside it on the app's sky door. The owner ruled so on ${dateEn(D23A_DATE)} (D23a, "${esc(D23A_1)}").`, 'kept: measured, and ruled'),
    row('Ujjayinī\'s meridian', `Two values were in use: ${LON4}° E (D13) and ${REC4}° E (the integer scripts, the app's "engine core" label).`, `Searched: ${LON4}° E is the Mahākāleśvara jyotirliṅga; ${REC4}° E (with ${OLD_LAT}° N) is a point on the Dewas–Ujjain highway in Freeganj, a city geocoder centroid (chapter 52.2). The integer scripts and the app now use ${LON4}° E, and the default latitude moved to Mahākāleśvara's ${LAT4}° N (owner, 13 November); ${REC4}° remains only the day the sealed records keep (D13 rule A).`, 'corrected'),
    row('The app\'s v3 work', 'The D20 frame toggle, Sarvatobhadra 9×9, Aṣṭakavarga kakṣyā, varga-cusp sensitivity, the muhūrta scanner and the redesign were planned on 11–12 November but had not reached the disk (PLAN-2026-11-12.md, Part C).', v3Built.length ? `The app's doors now serve ${list(v3Built)}: chapter 53. The Sarvatobhadra's inner rings are not built (53.2), and the redesign is not checked here.` : 'The app\'s doors do not serve them.', v3Built.length === 4 ? 'built in v3 (chapter 53)' : 'open'),
  ];
  parts['10zu-52-pariksha.html'] = `<section><h1 id="s52">52. The audit of 12 November · <span class="sa">परीक्षा</span></h1>
<p>On 12–13 November 2026, before this khaṇḍa was first written, every engine, record and page it rests on was checked against the owner's decisions then in force (D1, D13, D21a, D22, D23). Each finding was either corrected where it lives or left for the owner. The table keeps that record. Where a later commit or ruling changed a row, the row says so, and every number in it is computed again at the commits named below. The two rows on pages opened in a browser are the record of that day; no page was opened for this edition.</p>
${table(`What was checked, found and done. ${src('this generator; git; the register', `bharat-ephemeris ${H.be.h} · bharat-ephemeris-sangraha ${H.app.h} · sangraha ${H.sg.h}`)}`, ['Check', 'Found', 'Done', 'Status'], rows, 'small keep')}
<h2 id="s52-1">52.1. The text tier's lagna through a day</h2>
${table(`Ujjayinī, ${dateEn(FIX.date)}. The bīja tier, the text tier as served now, and the text tier with the old fixed istakāla of ${OLD_ISTAKALA} ghaṭī. ${src('omni-cosmic-orchestrator.js evaluateOmniCosmicSystem', `bharat-ephemeris ${H.be.h}`)}`, ['IST', '#Bīja istakāla (gh)', '#Bīja lagna', '#Text istakāla (gh)', '#Text lagna', `#Text lagna with ${OLD_ISTAKALA} gh`], lrows)}
<p>At midday the text tier's istakāla runs ${f(gapNoon, 2)} ghaṭī (${f(gapNoon * 24, 1)} minutes) behind the bīja tier's. The text's sunrise is a mean sunrise: it counts from local mean midday with no equation of time, while the bīja tier's sunrise follows the true Sun. Its lagna also differs by the two frames' ayanāṃśas (chapter 48).</p>
<h2 id="s52-2">52.2. Which Ujjayinī: ${LON4}° or ${REC4}°</h2>
${ssBox(['1-62'], 'The line from Laṅkā to the abode of the gods passes through Ujjayinī: the text\'s prime meridian is the meridian of Ujjayinī.')}
<p>The text names the city, not a point in it, so the point has to carry its own reason. Both values were checked against OpenStreetMap on 13 November 2026:</p>
${table(`The two Ujjayinī values. ${src('OpenStreetMap Nominatim (search and reverse geocoding)', '13 November 2026')}`, ['Value', 'What stands there', 'Coordinates'], [
  tr([`<b>${LON4}° E</b> (D13)`, 'श्री महाकालेश्वर ज्योतिर्लिङ्ग: Mahākāla, the lord of time, the traditional zero of the Ujjayinī meridian', n_(`${SITE_OSM[1]}° N, ${SITE_OSM[2]}° E`)]),
  tr([`${REC4}° E (with ${OLD_LAT}° N)`, 'a point on the Dewas–Ujjain highway in Freeganj: the city\'s geocoder centroid; nothing of the text or of an observatory stands there', n_('23.17648° N, 75.78849° E')])])}
<p>So the meridian is ${LON4}° E, the owner's D13: the engine, the integer scripts and the app count on it. ${REC4}° is kept only where it is a fact, as the day on which the sealed records were measured (D13 rule A). They are carried to the engine's day exactly: +${grp(OFF.num)}/${grp(OFF.den)} day = +${f(offSec, 3)} s.</p>
<p>The latitude followed. The default site's ${OLD_LAT}° N had come with the geocoder point. On the owner's word (13 November) the default site is the jyotirliṅga itself, ${LAT4}° N on ${LON4}° E: <span class="k">yantra/meridian.js UJJAYINI_LAT_DEG</span> in the engine (${esc(latCommit.h)}, ${esc(latCommit.d)}), the app's gazetteer and presets, and the integer pañcāṅga's akṣa. There the palabhā is computed from the akṣa by the text's jyās, ${pal(palSite)} aṅgula (<span class="k">ss-udaya.js palabhaOf</span>); the ${PAL_BEFORE[0]};${String(PAL_BEFORE[1]).padStart(2, '0')},${String(PAL_BEFORE[2]).padStart(2, '0')} the script stated before belongs to ${f(latOfBefore, 3)}° N by the same jyās (<span class="k">latitudeOfPalabha</span>), and to ${f(latOfBeforeTan, 3)}° N by the plain tangent, the number the script's own note gives. Since ${esc(siteCommit.text)} this palabhā is the engine's default at the site, and the paramparā's stated 5;8 aṅgula for Ujjayinī is kept as a named reading.</p>
</section>`;
}

// ═══════════════════════════════ 53. The app's v3 ═══════════════════════════════
{
  const GR = { sun: 'Sūrya', moon: 'Candra', mars: 'Maṅgala', mercury: 'Budha', jupiter: 'Guru', venus: 'Śukra', saturn: 'Śani', lagna: 'Lagna', Sun: 'Sūrya', Moon: 'Candra', Mars: 'Maṅgala', Mercury: 'Budha', Jupiter: 'Guru', Venus: 'Śukra', Saturn: 'Śani', Rahu: 'Rāhu', Ketu: 'Ketu', Lagna: 'Lagna' };
  const dm = (x) => { const a = ((x % 360) + 360) % 360, S = Math.floor(a / 30), r = a - S * 30, D = Math.floor(r), M = Math.round((r - D) * 60); return M === 60 ? dm(S * 30 + D + 1) : `${RASHI[S]} ${D}°${String(M).padStart(2, '0')}′`; };
  const V = KUNDALI.v3Jyotisha, KP = V.kakshyaPrastara, SB = V.sarvatobhadra, FR = V.frames;
  const prAll = Object.values(KP.prastara).every((x) => x.agreesWithEngineBav);
  const prRows = Object.entries(KP.prastara).map(([g, x]) => tr([GR[g], n_(x.total), n_(x.canonicalTotal), x.agreesWithEngineBav ? 'every sign equal' : '<b>differs</b>']));
  const goRows = KP.gocara.map((g) => tr([GR[g.graha], n_(dm(g.lon)), n_(g.kakshya), GR[g.lord], g.binduInOwnBav ? 'yes' : 'no', n_(g.signBindusInOwnBav), n_(f(g.degreesToNextKakshya, 4))]));
  const ptRows = SB.points.map((p) => tr([n_(p.count), esc(p.name), esc(p.nakshatra)]));
  const sgRows = SB.grahas.map((g) => tr([GR[g.graha] || esc(g.graha), esc(g.nakshatra), esc(g.side), g.facing ? esc(g.facing.name) : '—', esc(g.diagonals.map((d) => d.name).join(', ')), esc((g.onPoint || []).join(', '))]));
  const frRows = FR.rows.map((r) => tr([GR[r.body] || esc(r.body), r.movesWithFrame ? 'yes' : 'no', n_(dm(r.served)), n_(dm(r.d23Kali0)), n_(dm(r.icrc1956))]));
  const frMoving = FR.rows.filter((r) => r.movesWithFrame).map((r) => GR[r.body] || r.body);
  const SC = need(SCAN, 'the muhūrta scanner');   // the scanner: the days from the khaṇḍa's date
  const scRows = SC.days.map((d) => tr([d.date, esc(d.vara), n_(`${d.sunrise} · ${d.sunset}`), esc(`${d.tithi} · ${d.nakshatra}`), n_(d.abhijit ? `${d.abhijit.startClock}–${d.abhijit.endClock}` : 'not listed'), n_(`${d.rahuKala.slot} · ${d.rahuKala.startClock}–${d.rahuKala.endClock}`), n_(`${d.yamaganda.slot} · ${d.yamaganda.startClock}–${d.yamaganda.endClock}`), n_(d.varjya.length)]));
  // the day without sunrise: Tromsø
  const TROMSO = { lat: '69.65', lon: '18.96', tzMin: 60, solstice: '2026-12-21', month: '2026-11-10' }, tq = (date) => `lat=${TROMSO.lat}&lon=${TROMSO.lon}&tzMin=${TROMSO.tzMin}&date=${date}&time=12:00:00`;
  const PO = call('panchanga', tq(TROMSO.solstice)), PL = PO.polar.limbsAtInstant;
  const polarDays = call('panchanga', tq(TROMSO.month)).monthGrid.days.filter((d) => d.polar).map((d) => d.day);
  // the month grid's flags: December 2026 at Ujjayinī
  const GRID_DATE = '2026-12-09';
  const GD = call('panchanga', `date=${GRID_DATE}&time=09:00:00&${PLACE}`).monthGrid.days;
  const flagRows = GD.filter((d) => d.isAmavasya || d.isPurnima || d.isEkadashi).map((d) => tr([n_(d.day), esc(`${d.paksha} ${d.tithiName}`), n_(d.tithiNumber), n_(d.tithiIndex), [d.isPurnima && 'Pūrṇimā', d.isAmavasya && 'Amāvāsyā', d.isEkadashi && 'Ekādaśī'].filter(Boolean).join(', ')]));
  // the two year counts
  const ERA_DAYS = ['2026-03-18', '2026-03-19', '2026-03-20', '2026-04-15', '2026-04-20', '2023-03-21', '2023-03-22', '2027-04-06', '2027-04-07'];
  const era = (d) => call('panchanga', `date=${d}&time=09:00:00&${PLACE}`);
  const eraRows = ERA_DAYS.map((d) => { const r = era(d), S = r.samvatsara, Cd = S.caitradi, B = Cd.byDay;
    return tr([d, esc(r.masaAudit.amantaName), n_(`${S.shakaSamvat} / ${S.vikramaSamvat}`), n_(`${Cd.shakaSamvat} / ${Cd.vikramaSamvat}`), n_(`${B.shakaSamvat} / ${B.vikramaSamvat}`), `${B.newYearKeptOn}${B.kshayaPratipadaFallback ? ' (kṣaya pratipadā)' : ''}`]); });
  const S26 = era('2026-03-20').samvatsara, E26 = S26.caitradi;
  const cb = E26.caitraBeganJd, cbDays = MER.daysOfJd(cb);
  const cbIso = new Date((cb - 2440587.5) * 864e5).toISOString().replace('T', ' ').slice(0, 16);
  const after = need(/year about (\d+) days after that start/.exec(atHead(APP, 'backend/src/domains/03-panchanga.js')), 'how the app numbers the Caitrādi year')[1];
  const kept = E26.byDay.newYearKeptOn, keptDay = Number(kept.slice(8)), monthAt = (d) => era(d).masaAudit.amantaName;
  parts['10zv-53-sangraha-v3.html'] = `<section><h1 id="s53">53. The app's v3 · <span class="sa">सङ्ग्रह, तृतीय संस्करण</span></h1>
${ssBox(['14-15', '14-16'], 'The months are named from the nakṣatra of the full moon in them (14.15–16): the names the lunar months of this chapter carry, and Caitra, with which the Caitrādi year opens.')}
<p>On 13 November 2026 the app reached its third version. Its new tables are listed here, each read through the app's own router, and so is what was corrected on the way. The chart is a birth at the khaṇḍa's instant, ${FIX_LABEL}, at Ujjayinī, so every table can be made again.</p>
<h2 id="s53-1">53.1. Prastāra-aṣṭakavarga and the transits by kakṣyā</h2>
<p>Each sign is cut into ${word(KP.order.length)} kakṣyās of ${f(KP.kakshyaArcDeg, 4)}°, ruled in turn by ${KP.order.map((o) => GR[o.lord]).join(', ')}. A kakṣyā holds a bindu when its lord gives one to that sign in the graha's BAV. Summed over a sign, the kakṣyās must give the engine's BAV${prAll ? ', and they do for every graha' : '; the table shows where they do not'}.</p>
${table(`The prastāra's totals beside the canonical ones and the engine's BAV. ${src('/api/v1/kundali v3Jyotisha.kakshyaPrastara', `bharat-ephemeris-sangraha ${H.app.h}`)}`, ['Graha', '#Bindus', '#Canonical', 'Against the engine BAV'], prRows)}
${table(`Transits by kakṣyā at ${FIX_LABEL}. ${src('/api/v1/kundali v3Jyotisha.kakshyaPrastara.gocara', `bharat-ephemeris-sangraha ${H.app.h}`)}`, ['Graha', '#Place', '#Kakṣyā', 'Lord', 'Bindu in own BAV', '#Sign Σ', '#To the next (°)'], goRows)}
<p>${esc(KP.pramana)}. ${esc(KP.d11)}</p>
<h2 id="s53-2">53.2. The Sarvatobhadra's outer ring</h2>
<p>The janma nakṣatra of the chart is ${esc(SB.janmaNakshatra)}. Built: ${esc(SB.built)}. Not built: ${esc(SB.notBuilt)}.</p>
${table(`The 28-count points from the janma nakṣatra. ${src('/api/v1/kundali v3Jyotisha.sarvatobhadra.points', `bharat-ephemeris-sangraha ${H.app.h}`)}`, ['#Count', 'Point', 'Nakṣatra'], ptRows)}
${table(`Each graha's cell, the facing cell and the diagonals. ${src('/api/v1/kundali v3Jyotisha.sarvatobhadra.grahas', `bharat-ephemeris-sangraha ${H.app.h}`)}`, ['Graha', 'Nakṣatra', 'Side', 'Facing', 'Diagonals', 'On a point'], sgRows)}
<h2 id="s53-3">53.3. The frames: what moves and what does not</h2>
<p>At the instant the served ayanāṃśa is ${f(FR.ayanamshas.served, 4)}°, D23 from Kali 0 gives ${f(FR.ayanamshas.d23Kali0, 4)}°, and the 1956 almanac frame ${f(FR.ayanamshas.icrc1956, 4)}°. The door states its rule in these words: "${esc(FR.rule)}" Its pramāṇa line: ${esc(FR.pramana)}. So in the D23 column ${frMoving.length ? `only ${list(frMoving.map((x) => (x === 'Lagna' ? 'the lagna' : x)))} moves` : 'nothing moves'}; this is the owner's ruling of ${dateEn(D23A_DATE)} (chapter 48). The table is a comparison only: the served places are not changed.</p>
${table(`The places in three frames. ${src('/api/v1/kundali v3Jyotisha.frames', `bharat-ephemeris-sangraha ${H.app.h}`)}`, ['Body', 'Moves with the frame', '#Served', '#D23 from Kali 0', '#1956'], frRows)}
<h2 id="s53-4">53.4. The ${SC.days.length}-day muhūrta scanner</h2>
<p>${Word(SC.days.length)} days from ${dateEn(SC.meta.fromDate)} at Ujjayinī, each running from its own sunrise. Rāhu-kāla, yamaghaṇṭa and gulika are given by their eighth of the day. The scanner lists; it does not choose.</p>
${table(`${Word(SC.days.length)} days. ${src('/api/v1/muhurta-scan', `bharat-ephemeris-sangraha ${H.app.h}`)}`, ['Date', 'Vāra', '#Sunrise · sunset', 'Tithi · nakṣatra', '#Abhijit', '#Rāhu-kāla', '#Yamaghaṇṭa', '#Varjya'], scRows, 'small')}
<h2 id="s53-5">53.5. The day without sunrise</h2>
<p>At Tromsø (${TROMSO.lat}° N, ${TROMSO.lon}° E) on ${dateEn(TROMSO.solstice)} the Sun does not rise. A pañcāṅga's civil day runs from sunrise to sunrise, so here that day, its vāra and every window measured from sunrise do not exist, and the app says so instead of inventing them. What the Sun and Moon give at the instant is served from the engine: tithi ${esc(PL.tithi.paksha)} ${esc(PL.tithi.name)}, nakṣatra ${esc(PL.nakshatra.name)} pāda ${PL.nakshatra.pada}, yoga ${esc(PL.yoga.name)}, karaṇa ${esc(PL.karana.name)}, and the lunar month ${esc(PO.polar.lunarMonth.name)}. By the full moon's nakṣatra that month is ${esc(PO.polar.lunarMonth.nameByFullMoonNakshatra)} (${esc(PO.polar.lunarMonth.fullMoonNakshatra)}). Before this, the door stayed on its loading line, and the month came from a typed "Kārttika".</p>
<p>The month grid follows the same rule: at Tromsø in ${MONTHS[Number(TROMSO.month.slice(5, 7)) - 1]} ${TROMSO.month.slice(0, 4)}, under the airless-sphere sunrise, ${polarDays.length ? `days ${polarDays[0]}–${polarDays[polarDays.length - 1]} have no sunrise and carry no tithi` : 'every day has a sunrise'}.</p>
<h2 id="s53-6">53.6. The month grid's tithi flags</h2>
<p>The engine numbers a tithi 1–15 within its pakṣa (<span class="k">number</span>) and 1–30 through the month (<span class="k">index</span>). The grid used to read the first as if it were the second. So Amāvāsyā was flagged Pūrṇimā, and no Amāvāsyā, kṛṣṇa Ekādaśī or kṛṣṇa Pradoṣa was ever marked. The flags now read the index.</p>
${table(`${MONTHS[Number(GRID_DATE.slice(5, 7)) - 1]} ${GRID_DATE.slice(0, 4)} at Ujjayinī: the flagged days. ${src('/api/v1/panchanga monthGrid', `bharat-ephemeris-sangraha ${H.app.h}`)}`, ['#Day', 'Tithi at sunrise', '#Number', '#Index', 'Flag'], flagRows)}
<h2 id="s53-7">53.7. The two year counts, Meṣādi and Caitrādi</h2>
<p>The served Śaka and Vikrama come from the Kali year (Śaka = Kali − ${S26.kaliYear - S26.shakaSamvat}, Vikrama = Kali − ${S26.kaliYear - S26.vikramaSamvat}), so they turn with the saura year at Meṣa: Meṣādi. A Caitrādi pañcāṅga turns the year at Caitra śukla pratipadā, up to a month earlier. On the owner's word (13 November: show both, labelled) the app serves both. The served years are unchanged.</p>
<ul>
<li><b>At the instant:</b> the year opens when the lunar year's first Caitra begins; an adhika Caitra comes first and opens it. In ${cbIso.slice(0, 4)} Caitra began at ${cbIso} UT (ahargaṇa ${f(cbDays, 4)}). The number is the Kali year about ${after} days after that start, which is past Meṣa and short of the next year, so mean or true saṅkrānti cannot move it.</li>
<li><b>By the day:</b> the new saṃvat is kept on the day the festival calendar keeps Ugādi at the place. This is the utsava engine's own rule: Caitra śukla pratipadā at the sunrise kāla, and when pratipadā touches no sunrise, the day it begins. So the year, the day and the festival come from one rule. The engine marks that rule: ${esc(E26.byDay.status)}.</li>
</ul>
${table(`The served, instant and day counts around three new years at Ujjayinī (09:00 IST). ${src('/api/v1/panchanga samvatsara.caitradi', `bharat-ephemeris-sangraha ${H.app.h}`)}`, ['Date', 'Month (amānta, at sunrise)', '#Served Śaka / Vikrama', '#Caitrādi at the instant', '#Caitrādi by the day', 'New year kept on'], eraRows)}
<p>In ${kept.slice(0, 4)} the new year is kept on ${keptDay} ${MONTHS[Number(kept.slice(5, 7)) - 1]}${E26.byDay.kshayaPratipadaFallback ? `: pratipadā touches no sunrise there (it is kṣaya), so the festival, and with it the new year, is kept on the day pratipadā begins` : ''}.${monthAt(kept) !== E26.yearOpensWith ? ` On that morning the sunrise month still reads ${esc(monthAt(kept))}, because amāvāsyā held at sunrise.` : ''}</p>
<h2 id="s53-8">53.8. The v3.2 Zero-Gap bundle: read, not run</h2>
<p>A bundle called v3.2 Zero-Gap was prepared outside the repository and placed on Drive: a merge script, two backend modules (06g aṣṭakavarga, 06h Sarvatobhadra), two frontend files and two specification documents. It was read in full on 13 November against the repository and the engine. It was not run, for these reasons:</p>
<ul>
<li><b>It fails its own gates.</b> Gate 22 calls 06g with arguments 06g does not take, and reads a total 06g does not return.</li>
<li><b>Its gate count is overstated.</b> Of the 45 gates it names, 42 exist, and most check strings the script itself writes.</li>
<li><b>Its new functions are never wired in.</b> They are exported but no route calls them.</li>
<li><b>06g departs from the text and the engine.</b> Kanyā's rāśi guṇakāra is 6 where BPHS 69 and the engine have 5. Both ekādhipatya cases depart from BPHS 68.4–68.5. It serves Phaladīpikā as the main Moon BAV, the inverse of D14.</li>
<li><b>06h claims पाठ without a text.</b> It builds the Sarvatobhadra's inner rings and calls them पाठ, but no edition of the Narapati-jayacaryā is held, so the app keeps them unbuilt.</li>
</ul>
<p>One finding was real and was taken: a query with coordinates and no place name was labelled with the Ujjayinī preset, even in its saṅkalpa. Such a place is now "Custom (lat°, lon°)".</p>
</section>`;
}

for (const [k, v] of Object.entries(parts)) { fs.writeFileSync(path.join(OUT, k), v + '\n'); console.log('wrote', k, v.length); }
