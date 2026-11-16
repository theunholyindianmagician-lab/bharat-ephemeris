// gen-sangraha.cjs — Khaṇḍa VIII of edition 2 (chapters 47–52): what came after 29 October 2026 — the one engine bharat-ephemeris,
// the ayanāṃśa fixed at Kali 0 (D23), the nine-scale and śeṣa-scale reading of the text's counts, the integer pañcāṅga of Ujjayinī,
// the Saṅgraha observatory (site and app), and the audit of 12 November. Every number in parts/10zo…10zu is produced here
// (run: node gen-sangraha.cjs). Records and decisions are read at their commits (git show HEAD:); modules are required only after
// git reports them unmodified; the app's doors are called in-process through its own router at one fixed instant.
'use strict';
const path = require('path'), fs = require('fs'), crypto = require('crypto'), os = require('os'), { execFileSync } = require('child_process');
const HOME = '/Users/theunholyindianmagician/';
const BE = [HOME + 'Projects/01_KHAGOLA_CORE_ENGINES/bharat-ephemeris/', HOME + 'Projects/bharat-ephemeris/'].find((d) => fs.existsSync(d)) || (HOME + 'Projects/01_KHAGOLA_CORE_ENGINES/bharat-ephemeris/');
const SG = [HOME + 'Projects/06_GRANTHAS_PATENTS_CINEMA/sangraha/', HOME + 'Projects/sangraha/'].find((d) => fs.existsSync(d)) || (HOME + 'Projects/06_GRANTHAS_PATENTS_CINEMA/sangraha/');
const APP = [HOME + 'Projects/03_BHARAT_EPHEMERIS_WEB_APP/bharat-ephemeris-sangraha/', HOME + 'Projects/bharat-ephemeris-sangraha/'].find((d) => fs.existsSync(d)) || (HOME + 'Projects/03_BHARAT_EPHEMERIS_WEB_APP/bharat-ephemeris-sangraha/');
const AS = SG + 'audits/anka-sarani-2026-11-09/';
const OUT = path.join(__dirname, 'parts');
const NODE = process.execPath;
const git = (repo, ...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1 << 30 });
const headOf = (repo) => { const [h, d] = git(repo, 'log', '-1', '--format=%h %cs').trim().split(' '); return { h, d }; };
const atHead = (repo, f) => git(repo, 'show', `HEAD:${f}`);
const clean = (repo, ...files) => { const d = git(repo, 'status', '--porcelain', '--', ...files).trim(); if (d) throw new Error(`gen-sangraha: ${repo} differs from its commit:\n${d}`); };
const H = { be: headOf(BE), sg: headOf(SG), app: headOf(APP) };
clean(BE, 'yantra', 'tools', 'test');
clean(SG, 'audits/anka-sarani-2026-11-09/ayanamsha-kali0.js', 'audits/anka-sarani-2026-11-09/purnanka-panchanga.js', 'decisions/DECISIONS.md');
clean(APP, 'backend/src', 'scripts', 'frontend/src', ':!frontend/src/app/tailwind-compiled.css');   // the compiled CSS is rewritten by every build

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const grp = (x) => (typeof x === 'bigint' || Number.isInteger(x) ? BigInt(x).toLocaleString('en-US') : String(x));
const src = (what, at) => `<span class="src">source: ${what} · ${at}</span>`;
const table = (cap, head, rows, cls = 'small') => `<table class="${cls}"><caption>${cap}</caption><thead><tr>${head.map((h) => (h.startsWith('#') ? `<th class="n">${h.slice(1)}</th>` : `<th>${h}</th>`)).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
const tr = (cells, cls = '') => `<tr${cls ? ` class="${cls}"` : ''}>${cells.map((c) => (c && typeof c === 'object' ? `<td class="${c.c}">${c.v}</td>` : `<td>${c}</td>`)).join('')}</tr>`;
const n_ = (v) => ({ c: 'n', v });
const f = (x, d) => (x === null || x === undefined || Number.isNaN(x) ? '—' : Number(x).toFixed(d).replace(/^-/, '−'));
const sha12 = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 12);
const shastra = (loc, v, t) => `<div class="shastra"><div class="loc">${loc}</div><div class="v">${v}</div><div class="t">${t}</div></div>`;
const SSED = atHead(BE, 'yantra/patha/editions/surya-siddhanta-full-edition.html').split('\n');
const ssVerse = (id) => { const i = SSED.findIndex((l) => l.includes(`id="v${id}"`)); if (i < 0) throw new Error('no SS verse ' + id); let j = i; while (!SSED[j].includes('<div class="sa">')) j++;
  return { text: SSED[j].replace(/^.*?<div class="sa">/, '').replace(/<\/div>.*$/, '').replace(/\s*<br\/?>\s*/g, '<br>'), line: j + 1 }; };
const ssBox = (ids, t) => { const v = ids.map(ssVerse); return shastra(`Sūrya-Siddhānta ${ids.map((i) => i.replace('-', '.')).join(', ')} · yantra/patha/editions/surya-siddhanta-full-edition.html:${v.map((x) => x.line).join(', ')} · bharat-ephemeris ${H.be.h}`, v.map((x) => x.text).join('<br>'), t); };
const RASHI = ['Meṣa', 'Vṛṣabha', 'Mithuna', 'Karka', 'Siṃha', 'Kanyā', 'Tulā', 'Vṛścika', 'Dhanu', 'Makara', 'Kumbha', 'Mīna'];
const NAK = ['Aśvinī', 'Bharaṇī', 'Kṛttikā', 'Rohiṇī', 'Mṛgaśirā', 'Ārdrā', 'Punarvasu', 'Puṣya', 'Āśleṣā', 'Maghā', 'P. Phalgunī', 'U. Phalgunī', 'Hasta', 'Citrā', 'Svātī', 'Viśākhā', 'Anurādhā', 'Jyeṣṭhā', 'Mūla', 'P. Āṣāḍhā', 'U. Āṣāḍhā', 'Śravaṇa', 'Dhaniṣṭhā', 'Śatabhiṣaj', 'P. Bhādrapadā', 'U. Bhādrapadā', 'Revatī'];
const dms = (x) => { const a = ((x % 360) + 360) % 360, D = Math.floor(a), m = (a - D) * 60, M = Math.floor(m), s = (m - M) * 60; return `${D}°${String(M).padStart(2, '0')}′${s.toFixed(1).padStart(4, '0')}″`; };
const parts = {};

// ── the one fixed instant of this khaṇḍa: 12 November 2026, 06:00 IST (00:30 UT), at Ujjayinī ──
const JD_FIX = 2461356.5 + 0.5 / 24, FIX_LABEL = '12 November 2026, 06:00 IST (00:30 UT)';
const MER = require(BE + 'yantra/meridian.js'), KD = require(BE + 'yantra/patha/kala-dvara.js'), UB = require(BE + 'yantra/udaya-bija.js');
const SA = require(BE + 'yantra/purnanka-siddhanta-advanced.js'), AY = require(AS + 'ayanamsha-kali0.js');
const T_FIX = MER.daysOfJd(JD_FIX);

// ═══════════════════════════════ Khaṇḍa VIII — the opening ═══════════════════════════════
parts['10zo-khanda-8.html'] = `<section class="khanda"><h1 id="k8">Khaṇḍa VIII · Saṅgraha, the one engine served · <span class="sa">सङ्ग्रह</span></h1>
${ssBox(['3-09'], 'The ayanāṃśa\'s six hundred revolutions in a yuga (3.9): the one formula of chapter 48, now fixed at Kali 0 by the owner.')}
<p>Between 30 October and 13 November 2026 the engine became one repository, the ayanāṃśa was fixed for good, the text's counts were read on the nine scales, and the engine was served as a site and an app. This khaṇḍa records all of it.</p>
<ul>
<li>Chapter 47: the one engine, <b>bharat-ephemeris</b> (एक-यन्त्र).</li>
<li>Chapter 48: the ayanāṃśa fixed at Kali 0 (D23).</li>
<li>Chapter 49: the nine-scale and śeṣa-scale reading of the text's counts.</li>
<li>Chapter 50: the integer pañcāṅga of Ujjayinī.</li>
<li>Chapter 51: the Saṅgraha observatory, the site and app built on the engine.</li>
<li>Chapter 52: the audit of 12 November: what was checked, what was corrected, and what is open.</li>
<li>Chapter 53: the app's v3 (13 November): the prastāra kakṣyās, the Sarvatobhadra ring, the frames, the 7-day scanner, the day without sunrise, and the two year counts, Meṣādi and Caitrādi.</li>
</ul>
<p>Read at bharat-ephemeris ${H.be.h} (${H.be.d}), sangraha ${H.sg.h} (${H.sg.d}) and bharat-ephemeris-sangraha ${H.app.h} (${H.app.d}). Where an instant is needed it is ${FIX_LABEL} at Ujjayinī (23.1830° N, 75.7682° E: the Mahākāleśvara jyotirliṅga): ahargaṇa ${f(T_FIX, 6)} days on the D13 meridian.</p>
</section>`;

// ═══════════════════════════════ 47. The one engine ═══════════════════════════════
{
  const readme = atHead(BE, 'README.md');
  const layout = (readme.match(/```\n(yantra\/[\s\S]*?)```/) || [])[1].trim().split('\n').map((l) => { const m = l.match(/^(\S+)\s{2,}(.*?)(?:\s{2,}(.*))?$/); return m ? tr([`<span class="k">${esc(m[1])}</span>`, esc(m[2]), esc(m[3] || '')]) : ''; }).filter(Boolean);
  const gates = execFileSync(NODE, ['tools/gates.js'], { cwd: BE, encoding: 'utf8' }).trim();
  const testOut = execFileSync(NODE, ['tools/test-all.js'], { cwd: BE, encoding: 'utf8', maxBuffer: 1 << 28 });
  const summary = (testOut.match(/✓ (\d+) runs passed/) || [])[1];
  if (!summary) throw new Error('gen-sangraha: the engine test run did not pass');
  const suites = git(BE, 'ls-files', 'test', 'yantra/patha', 'gurutva').split('\n').filter((x) => /\.test\.js$|\/test-[^/]+\.js$/.test(x)).length;
  const COM = git(BE, 'log', '--since=2026-10-30T00:00:00+05:30', '--format=%h|%cs|%s').trim().split('\n').map((l) => l.split('|'));
  const com = COM.map(([h, d, ...s]) => tr([`<span class="k">${h}</span>`, d, esc(s.join('|').slice(0, 220)) + (s.join('|').length > 220 ? '…' : '')]));
  const DEC = atHead(SG, 'decisions/DECISIONS.md').split('\n');
  const dec = (id) => { const l = DEC.find((x) => x.startsWith(`- **${id}`)); if (!l) throw new Error('no decision ' + id); return l.replace(/^- /, '').replace(/\*\*/g, ''); };
  parts['10zp-47-ekayantra.html'] = `<section><h1 id="s47">47. The one engine, bharat-ephemeris · <span class="sa">एक-यन्त्र</span></h1>
<p>On 30 October 2026 the Sūrya-Siddhānta pūrṇāṅka engine and bharat-ephemeris-offline were joined with their histories (git filter-repo) into one repository. The engine is pure integers and exact rationals on the lattice N = 30⁸ a turn, with no foreign ephemeris and no modern table. Comparison with NASA lives in <span class="k">tulana/</span> and is never imported by the engine.</p>
${table(`The layout of the repository, as its README states it. ${src('README.md', `bharat-ephemeris ${H.be.h}`)}`, ['Folder', 'What it holds', 'Rule'], layout)}
<h2 id="s47-1">47.1. The gates and the tests</h2>
<p>The eleven gates check the following:</p>
<ul>
<li>the lattice;</li>
<li>the walls of <span class="k">yantra/</span>;</li>
<li>that no foreign kernel is present;</li>
<li>the pinned lines;</li>
<li>the seals;</li>
<li>the pramāṇa headers;</li>
<li>D11;</li>
<li>that nothing generated is tracked;</li>
<li>rule 17;</li>
<li>the test assertions;</li>
<li>the aside boundary.</li>
</ul>
<p>Run at this commit, they say: <b>${esc(gates)}</b>. The test runner ran ${summary} runs over ${suites} test files, and all passed. The four archive-parity suites skip without <span class="k">BEO_ARCHIVE</span>.</p>
<h2 id="s47-2">47.2. The owner's decisions served by the engine</h2>
<ul>${['D13', 'D22', 'D23'].map((id) => `<li>${esc(dec(id))}</li>`).join('')}</ul>
<p>${src('decisions/DECISIONS.md', `sangraha ${H.sg.h}`)}</p>
<h2 id="s47-3">47.3. The commits since the join</h2>
${table(`bharat-ephemeris from 2026-10-30. ${src('git log', `bharat-ephemeris ${H.be.h}`)}`, ['Commit', 'Date', 'What'], com, 'small keep')}
</section>`;
}

// ═══════════════════════════════ 48. The ayanāṃśa fixed at Kali 0 ═══════════════════════════════
{
  const modSrc = atHead(SG, 'audits/anka-sarani-2026-11-09/ayanamsha-kali0.js');
  const header = modSrc.split('\n').filter((l) => /^\/\/\s{2,}/.test(l)).map((l) => l.replace(/^\/\/\s+/, ''));
  const Ks = [0, 1800, 3600, AY.kaliYears(T_FIX), 5400, 7200];
  const krows = Ks.map((K, i) => tr([i === 3 ? `<b>${f(K, 4)}</b> (the instant)` : grp(K), n_(f(((K / 7200) % 1) * 360, 4) + '°'), n_(f(AY.triangle(((K / 7200) % 1) * 360), 6)), n_(f(AY.ayanamshaFromKali(K), 4) + '°'), n_(K >= 1800 && K <= 5400 ? f(54 * (K - 3600), 1) + '″' : '—')]));
  const civ = (y) => KD.kaliDayFromCivil({ calendar: y < 1582 ? 'julian' : 'gregorian', year: y, month: 1, day: 1 });
  const years = [499, 1000, 1500, 1900, 2000, 2100, 2500, 3000];
  const yrows = years.map((y) => { const t = civ(y), K = AY.kaliYears(t), d23 = AY.ayanamsha(t), ss = SA.computeAyanamsha(K - 3101), ub = UB.ayanamsha(t);
    return tr([n_(y), n_(f(K, 3)), n_(f(d23, 4)), n_(f(ss, 4)), n_(f((d23 - ss) * 3600, 3)), n_(f(ub, 4)), n_(f(ub - d23, 4))]); });
  const kFix = AY.kaliYears(T_FIX), dFix = AY.ayanamsha(T_FIX), sFix = SA.computeAyanamsha(kFix - 3101), uFix = UB.ayanamsha(T_FIX);
  let worst = 0; for (let y = 500; y <= 3000; y++) { const t = civ(y); worst = Math.max(worst, Math.abs(AY.ayanamsha(t) - SA.computeAyanamsha(AY.kaliYears(t) - 3101))); }
  // where the measured frame leaves the text's bound of ±27°: scanned year by year from 2150 CE
  let firstOut = null; for (let y = 2150; y <= 3000 && firstOut === null; y++) { if (Math.abs(UB.ayanamsha(civ(y))) > 27) firstOut = y; }
  let maxUb = -1e9, maxUbYear = null; for (let y = 500; y <= 3000; y++) { const v = UB.ayanamsha(civ(y)); if (v > maxUb) { maxUb = v; maxUbYear = y; } }
  const ub3000 = UB.ayanamsha(civ(3000));
  const yearDays = AY.YUGA_DAYS / AY.YUGA_YEARS, perYear = 27 * 3600 / 1800, perDay = perYear / yearDays;
  parts['10zq-48-ayanamsha.html'] = `<section><h1 id="s48">48. The ayanāṃśa fixed at Kali 0 · <span class="sa">अयनांश, कलि-शून्य</span></h1>
${ssBox(['3-09', '3-10'], 'Six hundred revolutions of the ayana in a yuga; the bhuja of the place × 3 ÷ 10 is the ayanāṃśa, added to the graha for the krānti, the shadow and the cara.')}
<p>On 10 November 2026 the owner fixed the ayanāṃśa for good (decision D23): "परमानेंट कलि-ज़ीरो से लगाओ". The formula is the text's own (3.9–3.12), in counts, anchored at Kali 0. The 499 CE zero is a consequence of it, not an anchor. The module <span class="k">audits/anka-sarani-2026-11-09/ayanamsha-kali0.js</span> states it as follows:</p>
<pre class="small">${esc(header.join('\n'))}</pre>
<p>${src('ayanamsha-kali0.js (header)', `sangraha ${H.sg.h}`)}</p>
${table(`The formula at the quarter points and at the instant. ${src('ayanamsha-kali0.js ayanamshaFromKali', `sangraha ${H.sg.h}`)}`, ['#K (Kali years)', '#φ = frac(K/7200)·360', '#T', '#A = −27°·T', '#A″ = 54(K − 3600)'], krows)}
<h2 id="s48-1">48.1. The rates</h2>
<p>One libration is 7,200 years: 4,320,000 ÷ 600. A quarter is 1,800 years and moves the ayanāṃśa 27°. So the rate is ${f(perYear, 0)}″ a year, ${f(perYear * 100 / 3600, 1)}° a century, and ${f(perDay, 4)}″ a day on the text's year of ${f(yearDays, 6)} days. It changes direction every 3,600 years. At the instant, K = ${f(kFix, 4)} and A = ${f(dFix, 4)}° = ${f(dFix * 3600, 1)}″.</p>
<h2 id="s48-2">48.2. The engine against D23</h2>
<p>The engine has the same formula as the text tier's <span class="k">computeAyanamsha(yearCE, 'surya_siddhanta')</span> (purnanka-siddhanta-advanced.js), written from 499 CE. It agrees with D23 everywhere. On 1 January of every year from 500 to 3000 CE the largest difference is ${f(worst * 3600, 4)}″; that is the rounding of the year.</p>
<p>The bīja tier is different. Its udaya-bīja frame carries a <i>measured</i> ayanāṃśa: the same libration with its bīja fitted to the sky together with ε and the star-rotation. At the instant it serves ${f(uFix, 4)}°, which is ${f(uFix - dFix, 4)}° from D23.</p>
${table(`D23, the engine's text formula, and the bīja frame on 1 January of each year. ${src('ayanamsha-kali0.js; purnanka-siddhanta-advanced.js computeAyanamsha; udaya-bija.js ayanamsha', `sangraha ${H.sg.h} · bharat-ephemeris ${H.be.h}`)}`, ['#Year CE', '#K', '#D23 (°)', '#Engine text formula (°)', '#Difference (″)', '#Bīja frame (°)', '#Bīja − D23 (°)'], yrows)}
<p><b>The measured frame outside its window.</b> The bīja frame's ayanāṃśa was fitted over 1850–2150. Its base was once the text's rising segment carried in a straight line, which passed 27° in 2227 CE and reached 38.3° in 3000 CE. Since bharat-ephemeris 07e88b3 the base is the text's whole libration (D23), and the measured mean bīja is read as a shift of the libration's phase: ${f(UB.ayanamsha(civ(2150)) - AY.ayanamsha(civ(2150)), 3)}° at 2150 CE is ${f((UB.ayanamsha(civ(2150)) - AY.ayanamsha(civ(2150))) / (27 / 1800), 0)} years of the same triangle. On the rising segment this gives the same number, so the window is unchanged. Past the crest the frame turns with the text. The largest value from 500 to 3000 CE is ${f(maxUb, 3)}° (in ${maxUbYear} CE), and in 3000 CE it is ${f(ub3000, 2)}°, where D23 gives ${f(AY.ayanamsha(civ(3000)), 2)}°. ${firstOut === null ? 'It never passes 27°.' : `It passes 27° in ${firstOut} CE.`}</p>
<p><b>Where it applies.</b> D23 enters only the krānti, the cara, the sunrise, the shadow and the lagna: sāyana = nirayaṇa + A. The places of the grahas never move by it. The text tier and the integer pañcāṅga (chapter 50) use D23 as written. The bīja tier's lagna and sunrise use the measured frame, and the gap of ${f(uFix - dFix, 2)}° at the instant is listed as open in chapter 52; it is not changed here, because a frame is changed only on the owner's word.</p>
</section>`;
}

// ═══════════════════════════════ 49. The nine scales and the śeṣa scales ═══════════════════════════════
{
  const DAYS = 1577917828n, MS = 86400000n, DEN = DAYS * MS;
  const R = [['Candra', 57753336n], ['Sūrya', 4320000n], ['Maṅgala', 2296832n], ['Budha (śīghrocca)', 17937060n], ['Guru', 364220n], ['Śukra (śīghrocca)', 7022376n], ['Śani', 146568n], ['Rāhu', 232238n], ['Candrocca', 488203n]];
  // the instant in whole milliseconds from Kali 0 (Ujjayinī midnight on the D13 meridian)
  const tMs = BigInt(Math.round(T_FIX * 86400000));
  const nava = (num) => { const d = []; let n = num % DEN; for (let k = 2n; k <= 9n; k++) { n *= k; d.push(Number(n / DEN)); n %= DEN; } return d; };
  const chain = (num, ks) => { const d = []; let n = num % DEN; for (const k of ks) { n *= BigInt(k); d.push(Number(n / DEN)); n %= DEN; } return { d, idx: d.reduce((a, v, i) => a * ks[i] + v, 0) }; };
  let checks = 0;
  const rows = R.map(([g, rv]) => { let num = (tMs * rv) % DEN; const whole = (tMs * rv) / DEN;
    if (g === 'Rāhu') num = ((DEN / 2n - num) % DEN + DEN) % DEN;
    if (g === 'Candrocca') num = (num + DEN / 4n) % DEN;
    const x = Number(num) / Number(DEN), r12 = chain(num, [2, 2, 3]), n27 = chain(num, [3, 3, 3]), p108 = chain(num, [3, 3, 3, 4]);
    if (r12.idx !== Math.floor(x * 12) || n27.idx !== Math.floor(x * 27) || p108.idx !== Math.floor(x * 108)) throw new Error('gen-sangraha: a śeṣa chain disagrees with ⌊x·n⌋ for ' + g);
    checks += 3;
    return tr([g, n_(grp(whole)), n_(dms(x * 360)), n_(nava(num).join(' ')), n_(`[${r12.d.join(' ')}] → ${RASHI[r12.idx]}`), n_(`[${n27.d.join(' ')}] → ${NAK[n27.idx]}`), n_(`${p108.idx + 1}`)]); });
  const units = [['rāśi', 12, '2 · 2 · 3'], ['nakṣatra', 27, '3 · 3 · 3'], ['tithi', 30, '2 · 3 · 5'], ['karaṇa (half-tithi)', 60, '2 · 3 · 5 · 2'], ['nakṣatra-pāda, navāṃśa', 108, '3 · 3 · 3 · 4'], ['the nine scales', 362880, '2 · 3 · 4 · 5 · 6 · 7 · 8 · 9 = 9!']].map(([u, n, c]) => tr([u, n_(grp(n)), c]));
  parts['10zr-49-nava-shesha.html'] = `<section><h1 id="s49">49. The nine scales and the śeṣa scales · <span class="sa">नव-स्केल, शेष-स्केल</span></h1>
${ssBox(['1-53'], 'Mean place = days × revolutions ÷ civil days: a whole number of revolutions and a remainder (śeṣa). Every limb below is read off that remainder.')}
<p>On 9–10 November 2026 the owner set out how the text's counts are to be read. Every quantity is a count divided by a count: whole revolutions and a remainder. A change of scale multiplies the remainder by a whole number, which gives a new digit and a new remainder. Nothing else is used: no decimal, no second correction.</p>
<p>The nine scales are the mixed radix 2, 3, …, 9, and together they make 9! = 362,880 cells. The śeṣa scales of the limbs are the factors of each limb's count, taken in turn.</p>
${table(`The limbs and their śeṣa chains. ${src('the owner\'s rule (sangraha audits/anka-sarani-2026-11-09, gen-shesha-scale.js, gen-nava-scale.js)', `sangraha ${H.sg.h}`)}`, ['Limb', '#Count', 'Chain of scales'], units)}
<h2 id="s49-1">49.1. The nine grahas at the instant, by the text's counts</h2>
<p>t = ${grp(tMs)} ms from Kali 0 (Ujjayinī midnight on the D13 meridian), at ${FIX_LABEL}. Each graha is t × bhagaṇa ÷ (1,577,917,828 × 86,400,000), all in BigInt. The text's rules for the two special grahas: Rāhu is counted backward from 180°, and the Candrocca starts at 90°. Budha and Śukra are given by their śīghroccas, because their mean is the Sun's.</p>
${table(`Mean places from the text's integers. The nine-scale digits d₂…d₉ of the remainder; the rāśi chain ×2→×2→×3; the nakṣatra chain ×3→×3→×3; the pāda (1–108) from ×3→×3→×3→×4. ${checks} chain indices were each checked against ⌊x·n⌋. ${src('computed here, BigInt, from SS 1.29–1.34 bhagaṇas', 'gen-sangraha.cjs')}`, ['Graha', '#Whole revolutions', '#Remainder as arc', '#d₂ … d₉', '#Rāśi', '#Nakṣatra', '#Pāda'], rows)}
<p>These are the text's <i>mean</i> places (madhyama). The served places are the bīja tier's true places (chapter 51). The difference between the two is the four steps of the text and the bīja.</p>
</section>`;
}

// ═══════════════════════════════ 50. The integer pañcāṅga of Ujjayinī ═══════════════════════════════
{
  const FIXMS = Math.round((JD_FIX - 2440587.5) * 86400000);
  const pre = path.join(os.tmpdir(), `gen-sangraha-clock-${FIXMS}.cjs`);
  fs.writeFileSync(pre, `const FIX = ${FIXMS}; const RD = Date; class D extends RD { constructor(...a) { if (a.length) super(...a); else super(FIX); } static now() { return FIX; } } global.Date = D;\n`);
  const out = execFileSync(NODE, ['-r', pre, 'purnanka-panchanga.js'], { cwd: AS, encoding: 'utf8' });
  const lines = out.split('\n').filter((l) => !/^\s*$/.test(l));
  const compareFrom = lines.findIndex((l) => /^\u096E ·|^8 ·|served engine|पुराना/.test(l));
  const shown = (compareFrom > 0 ? lines.slice(0, compareFrom) : lines).join('\n');
  const toAscii = (s) => s.replace(/[\u0966-\u096F]/g, (c) => '0123456789'['\u0966\u0967\u0968\u0969\u096A\u096B\u096C\u096D\u096E\u096F'.indexOf(c)]);
  parts['10zs-50-purnanka-panchanga.html'] = `<section><h1 id="s50">50. The integer pañcāṅga of Ujjayinī · <span class="sa">पूर्णाङ्क पञ्चाङ्ग</span></h1>
${ssBox(['2-61', '2-62'], 'The cara from the krānti and the palabhā (2.61–2.62): the sunrise of the place, and from it every limb of the day.')}
<p>On 10 November the owner asked for the Ujjayinī pañcāṅga worked "without confusion, line by line, in whole numbers". The script <span class="k">purnanka-panchanga.js</span> does that. It takes the clock instant in whole milliseconds and works through the following, in order:</p>
<ul>
<li>the ahargaṇa;</li>
<li>the nine grahas by t × bhagaṇa ÷ (yuga-days × 86,400,000);</li>
<li>the D23 ayanāṃśa;</li>
<li>the sāyana Sun and the krānti from the text's 24 jyās (R 3438, paramā-krānti 1397);</li>
<li>Ujjayinī's palabhā, cara and sunrise (SS 2.61–2.63);</li>
<li>the five limbs, each from its śeṣa chain.</li>
</ul>
<p>Every step is printed. Below is its output at ${FIX_LABEL}, verbatim; the script's numerals are shown in ASCII digits.</p>
<pre class="small">${esc(toAscii(shown))}</pre>
<p>${src(`purnanka-panchanga.js (sha256 ${sha12(atHead(SG, 'audits/anka-sarani-2026-11-09/purnanka-panchanga.js'))}) run with the clock fixed at the instant`, `sangraha ${H.sg.h}`)}</p>
<p>The script counts Ujjayinī as ${/UJJAIN_MS = (\d+)n/.exec(atHead(SG, 'audits/anka-sarani-2026-11-09/purnanka-panchanga.js'))[1].replace(/\B(?=(\d{3})+(?!\d))/g, ',')} ms after Laṅkā midnight, i.e. ${f(Number(/UJJAIN_MS = (\d+)n/.exec(atHead(SG, 'audits/anka-sarani-2026-11-09/purnanka-panchanga.js'))[1]) / 240000, 4)}° E: the D13 meridian through the Mahākāleśvara jyotirliṅga (chapter 52.2). ${compareFrom > 0 ? 'The script\'s last section compares with an older served engine and is not printed here.' : ''}</p>
</section>`;
}

// ═══════════════════════════════ 51. The Saṅgraha observatory ═══════════════════════════════
{
  const ROUTER = require(APP + 'backend/src/router.js');
  const reg = atHead(APP, 'frontend/src/index-registry.ts');
  const doors = [...reg.matchAll(/\{ href: "([^"]+)", apiMod: "([^"]+)", sa: "([^"]+)", en: "([^"]+)", khanda: "([^"]+)" \}/g)];
  const Q = 'date=2026-11-12&time=06:00:00&tzMin=330&lat=23.1830&lon=75.7682';
  const call = (mod, extra = '') => { const r = ROUTER.dispatchApi(mod, new URLSearchParams(Q + extra)); return r; };
  const EPS = [['sky', ''], ['shunyabheda', ''], ['panchanga', ''], ['grahana', ''], ['kala', ''], ['kundali', ''], ['vedha', ''], ['grantha', ''], ['sarani', ''], ['tulana', ''], ['gazetteer', '&q=ujjain'], ['health', '']];
  const erows = EPS.map(([m, x]) => { let r, err = null; try { r = call(m, x); } catch (e) { err = e.message; }
    const keys = r && typeof r === 'object' ? Object.keys(r) : [];
    return tr([`<span class="k">/api/v1/${m}</span>`, err ? `<b>error</b>: ${esc(err.slice(0, 120))}` : 'answers', n_(keys.length), esc(keys.slice(0, 7).join(', ') + (keys.length > 7 ? ', …' : ''))]); });
  const sky = call('sky');
  const W = require(APP + 'backend/vendor/bharat-ephemeris/dist/yantra.web-patha.cjs'), Wd = require(BE + 'dist/yantra.web-patha.cjs');
  const gApp = W.grahas(JD_FIX), gBe = Wd.grahas(JD_FIX);
  const KEYS = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu'];
  const NM = { sun: 'Sūrya', moon: 'Candra', mars: 'Maṅgala', mercury: 'Budha', jupiter: 'Guru', venus: 'Śukra', saturn: 'Śani', rahu: 'Rāhu', ketu: 'Ketu' };
  let maxd = 0;
  const brows = KEYS.map((k) => { const b = sky.bodies.find((x) => x.key === k), lb = ((gBe[k].lon % 360) + 360) % 360, d = Math.abs(((b.lon - lb + 540) % 360) - 180) * 3600; maxd = Math.max(maxd, d);
    return tr([NM[k], n_(dms(b.lon)), RASHI[Math.floor(b.lon / 30)], NAK[Math.floor(b.lon / (360 / 27))] + ' ' + b.pada, n_(dms(lb)), n_(f(d, 6))]); });
  const P = sky.panchangaSummary;
  const audit = execFileSync(NODE, ['scripts/adversarial-audit-suite.mjs'], { cwd: APP, encoding: 'utf8', maxBuffer: 1 << 28 });
  const passes = audit.split('\n').filter((l) => /^\[PASS/.test(l)).map((l) => l.replace(/tcp-loopback-127\.0\.0\.1:\d+/, 'tcp-loopback-127.0.0.1').replace(/\(\d+ ms\)/, ''));
  const fails = audit.split('\n').filter((l) => /^\[FAIL/.test(l));
  const nBack = git(APP, 'ls-files', 'backend/src').split('\n').filter(Boolean).length, nFront = git(APP, 'ls-files', 'frontend/src').split('\n').filter(Boolean).length;
  parts['10zt-51-sangraha.html'] = `<section><h1 id="s51">51. The Saṅgraha observatory · <span class="sa">सङ्ग्रह वेधशाला</span></h1>
<p>On 11–12 November 2026 the engine was served as a site and an app, <b>bharat-ephemeris-sangraha</b>. It has two applications that share no code and talk only through JSON over the loopback:</p>
<ul>
<li><b>Backend:</b> Node, <span class="k">127.0.0.1:3946</span>, ${nBack} source files. It answers <span class="k">/api/v1/*</span> from a vendored copy of bharat-ephemeris.</li>
<li><b>Frontend:</b> Next.js 16 with React 19, <span class="k">127.0.0.1:3945</span>, ${nFront} source files. It is ten doors and draws every instrument as SVG.</li>
</ul>
<p>It uses no external CDN, its fonts are self-hosted, and it prints no Devanāgarī numerals. Every page carries the D11 disclaimer: computation, not prediction.</p>
${table(`The ten doors. ${src('frontend/src/index-registry.ts NAV_DOORS', `bharat-ephemeris-sangraha ${H.app.h}`)}`, ['Route', 'Door', '', 'Endpoint', 'Khaṇḍa'], doors.map((m) => tr([`<span class="k">${esc(m[1])}</span>`, `<span class="sa">${esc(m[3])}</span>`, esc(m[4]), `<span class="k">/api/v1/${esc(m[2])}</span>`, esc(m[5])])))}
${table(`Every endpoint called in-process through the backend's own router at ${FIX_LABEL}, Ujjayinī. ${src('backend/src/router.js dispatchApi', `bharat-ephemeris-sangraha ${H.app.h}`)}`, ['Endpoint', 'Result', '#Top-level fields', 'First fields'], erows)}
<h2 id="s51-1">51.1. The sky door against the engine</h2>
<p>The app computes nothing of its own here: it serves the vendored engine. The sky door's places equal bharat-ephemeris's own build to ${f(maxd, 6)}″ at the instant.</p>
${table(`<span class="k">/api/v1/sky</span> at ${FIX_LABEL} beside <span class="k">grahas(jd)</span> of bharat-ephemeris's own dist/yantra.web-patha.cjs. ${src('backend router; bharat-ephemeris dist', `bharat-ephemeris-sangraha ${H.app.h} · bharat-ephemeris ${H.be.h}`)}`, ['Graha', '#App', 'Rāśi', 'Nakṣatra, pāda', '#Engine', '#Difference (″)'], brows)}
<p>The sky door's day at that instant: ahargaṇa ${grp(P.ahargana)}, ${esc(P.vara)}; sunrise ${esc(P.sunriseClock)} and sunset ${esc(P.sunsetClock)} IST; tithi ${esc(P.tithi.paksha)} ${esc(P.tithi.name)}, ending ${esc(P.tithi.endClock)}; nakṣatra ${esc(P.nakshatra.name)}. The instant is before sunrise, so the civil day is still the previous one. Its lagna is ${dms(sky.lagna.lon)}. Its D23 ayanāṃśa is ${f(sky.meta.ayanamshaKali0D23, 4)}°, beside the bīja frame's ${f(sky.meta.ayanamshaUdayaBija, 4)}°.</p>
<h2 id="s51-2">51.2. Its own audit</h2>
<p>The app's audit suite ran at this commit: ${passes.length} gates passed and ${fails.length} failed.</p>
<ul class="small">${passes.map((l) => `<li>${esc(l)}</li>`).join('')}${fails.map((l) => `<li><b>${esc(l)}</b></li>`).join('')}</ul>
<p>A passing gate says only what it checks. The places were checked independently above. The open items are in chapter 52.</p>
</section>`;
}

// ═══════════════════════════════ 52. The audit of 12 November ═══════════════════════════════
{
  const vendorSame = (() => { try { execFileSync('diff', ['-rq', BE + 'yantra', APP + 'backend/vendor/bharat-ephemeris/yantra']); execFileSync('diff', ['-q', BE + 'dist/yantra.web-patha.cjs', APP + 'backend/vendor/bharat-ephemeris/dist/yantra.web-patha.cjs']); return true; } catch (e) { return false; } })();
  const fixCommit = git(BE, 'log', '-1', '--format=%h %cs', '--grep=istakāla').trim() || '(not yet committed)';
  const ubCommit = git(BE, 'log', '-1', '--format=%h %cs', '--grep=libration (D23)').trim() || '(not yet committed)';
  let maxUbAll = -1e9; for (let y = 500; y <= 3000; y++) maxUbAll = Math.max(maxUbAll, UB.ayanamsha(KD.kaliDayFromCivil({ calendar: y < 1582 ? 'julian' : 'gregorian', year: y, month: 1, day: 1 })));
  const latCommit = git(BE, 'log', '-1', '--format=%h %cs', '--grep=Mahākāleśvara jyotirliṅga, 23.1830').trim() || '(not yet committed)';
  const palCommit = git(BE, 'log', '-1', '--format=%h %cs', '--grep=palabhā of the place').trim() || '(not yet committed)';
  const mb = require(APP + 'backend/src/router.js').dispatchApi('grantha', new URLSearchParams('corpus=mahabhashya&chapter=1')).corpusReader.chapters;
  const mbCounts = mb.map((c) => `${c.chapter}: ${grp(c.verseCount)}`).join(', ');
  // the text tier's lagna through the day, now and with the old fixed istakāla
  const Y = require(BE + 'yantra/omni-cosmic-orchestrator.js'), { Q, turnSpandasOfDays } = require(BE + 'yantra/spanda-lattice.js');
  const at = (jd, extra) => { const t = MER.daysOfJd(jd), ah = Math.floor(t); return Y.evaluateOmniCosmicSystem({ ahargana: ah, subDaySpanda: turnSpandasOfDays(Q(BigInt(Math.round((t - ah) * 1e9)), 1000000000n)).round(), ...extra }).meta; };
  const lrows = [['08:00', 2.5], ['12:00', 6.5], ['16:00', 10.5], ['20:00', 14.5]].map(([lbl, h]) => { const jd = 2461356.5 + h / 24, b = at(jd, {}), p = at(jd, { tier: 'patha' }), old = at(jd, { tier: 'patha', istakalaGhati: 27.5 });
    return tr([lbl + ' IST', n_(f(b.ishtakalaGhati, 3)), n_(dms(b.lagnaDeg)), n_(f(p.ishtakalaGhati, 3)), n_(dms(p.lagnaDeg)), n_(dms(old.lagnaDeg))]); });
  const row = (what, found, done, st) => tr([what, found, done, `<b>${st}</b>`]);
  const rows = [
    row('The book against D1', 'Chapters 14, 40 and 46, §1, §8.3–8.4 and the glossary printed N = 2⁷·3⁸·5⁹ or 2⁷·3⁸·5⁸.', 'Chapters 14–18 and 40–46 regenerated from the engines at their commits (N = 30⁸, paramāṇu 200, 1″ = 506,250 spandas); the edition-1 figures corrected in place and said so on Khaṇḍa I\'s opening page.', 'corrected'),
    row('The source of Khaṇḍa VII', 'It read the old SSP repository.', 'Re-pointed to bharat-ephemeris at HEAD, with the D13 meridian through yantra/meridian.js and the D21a Citrā zero in chapter 42.', 'corrected'),
    row('The text tier\'s istakāla', 'evaluateOmniCosmicSystem({ tier: \'patha\' }) without an istakāla used 27.5 ghaṭī at every instant, so its lagna stood still all day; a test (test-shuddhi 13) asserted the 27.5.', `The istakāla now comes from the instant and the place: the text's sunrise, local midday less the half-day of SS 2.60–2.63. A caller's istakāla is still honoured, and the source is named in meta.istakalaSource. The polar fallback counts from the mean 15th ghaṭī. Test 8 was added to test-omni-engine, and test-shuddhi 13 was corrected. Commit ${esc(fixCommit)}.`, 'corrected'),
    row('The text tier\'s palabhā', 'Given only a latitude, the orchestrator still used Ujjayinī\'s palabhā (5·08 aṅgula) for the cara and the lagna.', `The palabhā is now 12 × akṣajyā ÷ lambajyā of the given latitude, and Ujjayinī\'s only when no place is given. Commit ${esc(palCommit)}.`, 'corrected'),
    row('Mahābhāṣya chapter counts', 'The app listed placeholder counts (23 for the Paspaśā, 120 for every adhyāya) for the units not yet opened.', `Each unit is parsed once and its real count served: ${mbCounts}.`, 'corrected'),
    row('The kuṇḍalī request state', 'A failed or aborted request could leave the previous client\'s chart shown as current; switching client kept the previous client\'s life events for rectification.', 'The page tracks which inputs the shown chart belongs to and says so when they differ or a request fails; an aborted request no longer touches the state; loading a profile or a tatkāla praśna clears the life events.', 'corrected'),
    row('The app\'s doors in a browser', 'Opened live, the home door and the kuṇḍalī door crashed (React error #31): the turn clock\'s kapāla and the D11 disclaimer, both objects, were put on the page as text.', 'Both are now formatted as text. All ten doors, loaded in a browser against the production build, render their content with no application error.', 'corrected'),
    row('The app\'s engine', 'The app serves a vendored copy of bharat-ephemeris.', vendorSame ? 'yantra/ and the web bundle are byte-identical to bharat-ephemeris HEAD.' : 'The vendored copy differs from bharat-ephemeris HEAD.', vendorSame ? 'verified' : 'open'),
    row('D23 in the engine', 'Is the engine\'s text formula the owner\'s?', 'It agrees with D23 to the rounding of the year, 500–3000 CE (chapter 48).', 'verified'),
    row('The bīja frame\'s ayanāṃśa beyond 1850–2150', 'udaya-bīja\'s ayanāṃśa ran on in a straight line past the libration\'s crest (2299 CE): it passed 27° in 2227 CE and reached 38.3° in 3000 CE.', `Its base is now the text\'s whole libration (D23), and the measured bīja is a shift of phase: the window 1850–2150 is unchanged (2.8·10⁻¹⁴°), the largest value 500–3000 CE is ${f(maxUbAll, 2)}°, and 3000 CE gives ${f(UB.ayanamsha(KD.kaliDayFromCivil({ calendar: 'gregorian', year: 3000, month: 1, day: 1 })), 2)}°. test-udaya 6. Commit ${esc(ubCommit)}.`, 'corrected'),
    row('The bīja frame\'s offset from D23', `Inside the window the measured frame stands ${f(UB.ayanamsha(T_FIX) - AY.ayanamsha(T_FIX), 4)}° from D23 at the instant: that is the measured sky, carried as a phase of the same libration.`, 'Kept: it is a measurement, not a second formula. D23 is served beside it on the app\'s sky door.', 'kept — measured'),
    row('Ujjayinī\'s meridian', 'Two values were in use: 75.7682° E (D13) and 75.7885° E (the integer scripts, the app\'s "engine core" label).', 'Searched: 75.7682° E is the Mahākāleśvara jyotirliṅga; 75.7885° E (with 23.1765° N) is a point on the Dewas–Ujjain highway in Freeganj, a city geocoder centroid (chapter 52.2). The integer scripts and the app now use 75.7682° E, and the default latitude moved to Mahākāleśvara\'s 23.1830° N (owner, 13 November); 75.7885° remains only the day the sealed records keep (D13 rule A).', 'corrected'),
    row('The app\'s v3 work', 'The D20 frame toggle, Sarvatobhadra 9×9, Aṣṭakavarga kakṣyā, varga-cusp sensitivity, the muhūrta scanner and the redesign were planned in the 11–12 November chat but never reached the disk.', 'Planned after this edition (PLAN-2026-11-12.md, Part C).', 'open'),
  ];
  parts['10zu-52-pariksha.html'] = `<section><h1 id="s52">52. The audit of 12 November · <span class="sa">परीक्षा</span></h1>
<p>Before this edition was built, every engine, record and page it rests on was checked against the owner's decisions in force (D1, D13, D21a, D22, D23). Each finding was then either corrected where it lives or left for the owner.</p>
${table(`What was checked, found and done. ${src('this generator; git', `bharat-ephemeris ${H.be.h} · bharat-ephemeris-sangraha ${H.app.h}`)}`, ['Check', 'Found', 'Done', 'Status'], rows, 'small keep')}
<h2 id="s52-1">52.1. The text tier's lagna through a day</h2>
${table(`Ujjayinī, 12 November 2026. The bīja tier, the text tier as served now, and the text tier with the old fixed istakāla of 27.5 ghaṭī. ${src('omni-cosmic-orchestrator.js evaluateOmniCosmicSystem', `bharat-ephemeris ${H.be.h}`)}`, ['IST', '#Bīja istakāla (gh)', '#Bīja lagna', '#Text istakāla (gh)', '#Text lagna', '#Text lagna with 27.5 gh'], lrows)}
<p>The text tier's istakāla runs about ${f(at(2461356.5 + 6.5 / 24, {}).ishtakalaGhati - at(2461356.5 + 6.5 / 24, { tier: 'patha' }).ishtakalaGhati, 2)} ghaṭī behind the bīja tier's. The text's sunrise is a mean sunrise, from local mean midday with no equation of time, and in mid-November the true Sun runs about a quarter of an hour ahead of the mean. Its lagna also differs by the two frames' ayanāṃśas (chapter 48).</p>
<h2 id="s52-2">52.2. Which Ujjayinī: 75.7682° or 75.7885°</h2>
${ssBox(['1-62'], 'The line from Laṅkā to the abode of the gods passes through Ujjayinī: the text\'s prime meridian is the meridian of Ujjayinī.')}
<p>The text names the city, not a point in it, so the point has to carry its own reason. Both values were checked against OpenStreetMap on 13 November 2026:</p>
${table(`The two Ujjayinī values. ${src('OpenStreetMap Nominatim (search and reverse geocoding)', '13 November 2026')}`, ['Value', 'What stands there', 'Coordinates'], [
  tr(['<b>75.7682° E</b> (D13)', 'श्री महाकालेश्वर ज्योतिर्लिङ्ग: Mahākāla, the lord of time, the traditional zero of the Ujjayinī meridian', n_('23.18297° N, 75.76819° E')]),
  tr(['75.7885° E (with 23.1765° N)', 'a point on the Dewas–Ujjain highway in Freeganj: the city\'s geocoder centroid; nothing of the text or of an observatory stands there', n_('23.17648° N, 75.78849° E')])])}
<p>So the meridian is 75.7682° E, the owner's D13: the engine, the integer scripts and the app count on it. 75.7885° is kept only where it is a fact, as the day on which the sealed records were measured (D13 rule A). They are carried to the engine's day exactly: +203/3,600,000 day = +4.872 s.</p>
<p>The latitude followed. The default site's 23.1765° N had come with the geocoder point. On the owner's word (13 November) the default site is the jyotirliṅga itself, 23.1830° N on 75.7682° E: <span class="k">yantra/meridian.js UJJAYINI_LAT_DEG</span> in the engine (${esc(latCommit)}), the app's gazetteer and presets, and the integer pañcāṅga's akṣa. There the palabhā is computed from the akṣa by the text's 24 jyās, 5·08·07 aṅgula; the 5·08·33 it stated before belongs to 23.197° N. The text tier's stated palabhā of Ujjayinī, 5;8 aṅgula, is the paramparā's number and is kept as stated.</p>
</section>`;
}


// ═══════════════════════════════ 53. The app's v3 ═══════════════════════════════
{
  const ROUTER = require(APP + 'backend/src/router.js');
  const PLACE = 'tzMin=330&lat=23.1830&lon=75.7682';
  const call = (mod, q) => ROUTER.dispatchApi(mod, new URLSearchParams(q));
  const GR = { sun: 'Sūrya', moon: 'Candra', mars: 'Maṅgala', mercury: 'Budha', jupiter: 'Guru', venus: 'Śukra', saturn: 'Śani', lagna: 'Lagna', Sun: 'Sūrya', Moon: 'Candra', Mars: 'Maṅgala', Mercury: 'Budha', Jupiter: 'Guru', Venus: 'Śukra', Saturn: 'Śani', Rahu: 'Rāhu', Ketu: 'Ketu' };
  const dm = (x) => { const a = ((x % 360) + 360) % 360, S = Math.floor(a / 30), r = a - S * 30, D = Math.floor(r), M = Math.round((r - D) * 60); return `${RASHI[S]} ${D}°${String(M).padStart(2, '0')}′`; };
  // the chart: birth = the khaṇḍa's instant at Ujjayinī, so every table below is reproducible
  const K = call('kundali', `date=2026-11-12&time=06:00:00&${PLACE}&birthDate=2026-11-12&birthTime=06:00:00&birthLat=23.1830&birthLon=75.7682&birthTzMin=330&targetDate=2026-11-12&targetTime=06:00:00`);
  const V = K.v3Jyotisha, KP = V.kakshyaPrastara, SB = V.sarvatobhadra, FR = V.frames;
  const prRows = Object.entries(KP.prastara).map(([g, x]) => tr([GR[g], n_(x.total), n_(x.canonicalTotal), x.agreesWithEngineBav ? 'every sign equal' : '<b>differs</b>']));
  const goRows = KP.gocara.map((g) => tr([GR[g.graha], n_(dm(g.lon)), n_(g.kakshya), GR[g.lord], g.binduInOwnBav ? 'yes' : 'no', n_(g.signBindusInOwnBav), n_(f(g.degreesToNextKakshya, 4))]));
  const ptRows = SB.points.map((p) => tr([n_(p.count), esc(p.name), esc(p.nakshatra)]));
  const sgRows = SB.grahas.map((g) => tr([GR[g.graha] || esc(g.graha), esc(g.nakshatra), esc(g.side), g.facing ? esc(g.facing.name) : '—', esc(g.diagonals.map((d) => d.name).join(', ')), esc((g.onPoint || []).join(', '))]));
  const frRows = FR.rows.map((r) => tr([esc(r.body), n_(dm(r.served)), n_(dm(r.d23Kali0)), n_(dm(r.icrc1956))]));
  // the scanner: seven days from the khaṇḍa's date
  const SC = call('muhurta-scan', `date=2026-11-12&${PLACE}`);
  const scRows = SC.days.map((d) => tr([d.date, esc(d.vara), n_(`${d.sunrise} · ${d.sunset}`), esc(`${d.tithi} · ${d.nakshatra}`), n_(d.abhijit ? `${d.abhijit.startClock}–${d.abhijit.endClock}` : 'not listed'), n_(`${d.rahuKala.slot} · ${d.rahuKala.startClock}–${d.rahuKala.endClock}`), n_(`${d.yamaganda.slot} · ${d.yamaganda.startClock}–${d.yamaganda.endClock}`), n_(d.varjya.length)]));
  // the day without sunrise: Tromsø
  const PO = call('panchanga', 'lat=69.65&lon=18.96&tzMin=60&date=2026-12-21&time=12:00:00'), PL = PO.polar.limbsAtInstant;
  const TG = call('panchanga', 'lat=69.65&lon=18.96&tzMin=60&date=2026-11-10&time=12:00:00').monthGrid.days;
  const polarDays = TG.filter((d) => d.polar).map((d) => d.day);
  // the month grid's flags: December 2026 at Ujjayinī
  const GD = Object.fromEntries(call('panchanga', `date=2026-12-09&time=09:00:00&${PLACE}`).monthGrid.days.map((d) => [d.day, d]));
  const flagRows = Object.values(GD).filter((d) => d.isAmavasya || d.isPurnima || d.isEkadashi).map((d) => tr([n_(d.day), esc(`${d.paksha} ${d.tithiName}`), n_(d.tithiNumber), n_(d.tithiIndex), [d.isPurnima && 'Pūrṇimā', d.isAmavasya && 'Amāvāsyā', d.isEkadashi && 'Ekādaśī'].filter(Boolean).join(', ')]));
  // the two year counts
  const ERA_DAYS = ['2026-03-18', '2026-03-19', '2026-03-20', '2026-04-15', '2026-04-20', '2023-03-21', '2023-03-22', '2027-04-06', '2027-04-07'];
  const eraRows = ERA_DAYS.map((d) => { const r = call('panchanga', `date=${d}&time=09:00:00&${PLACE}`), S = r.samvatsara, C = S.caitradi, B = C.byDay;
    return tr([d, esc(r.masaAudit.amantaName), n_(`${S.shakaSamvat} / ${S.vikramaSamvat}`), n_(`${C.shakaSamvat} / ${C.vikramaSamvat}`), n_(`${B.shakaSamvat} / ${B.vikramaSamvat}`), `${B.newYearKeptOn}${B.kshayaPratipadaFallback ? ' (kṣaya pratipadā)' : ''}`]); });
  const E26 = call('panchanga', `date=2026-03-20&time=09:00:00&${PLACE}`).samvatsara.caitradi;
  const cb = E26.caitraBeganJd, cbDays = MER.daysOfJd(cb);
  const cbIso = new Date((cb - 2440587.5) * 864e5).toISOString().replace('T', ' ').slice(0, 16);
  parts['10zv-53-sangraha-v3.html'] = `<section><h1 id="s53">53. The app's v3 · <span class="sa">सङ्ग्रह, तृतीय संस्करण</span></h1>
${ssBox(['14-15', '14-16'], 'The months are named from the nakṣatra of the full moon in them (14.15–16): the names the lunar months of this chapter carry, and Caitra, with which the Caitrādi year opens.')}
<p>On 13 November 2026 the app reached its third version. Its new tables are listed here, each read through the app's own router, and so is what was corrected on the way. The chart is a birth at the khaṇḍa's instant, ${FIX_LABEL}, at Ujjayinī, so every table can be made again.</p>
<h2 id="s53-1">53.1. Prastāra-aṣṭakavarga and the transits by kakṣyā</h2>
<p>Each sign is cut into eight kakṣyās of ${f(KP.kakshyaArcDeg, 4)}°, ruled in turn by ${KP.order.map((o) => GR[o.lord]).join(', ')}. A kakṣyā holds a bindu when its lord gives one to that sign in the graha's BAV. Summed over a sign, the kakṣyās must give the engine's BAV, and they do for every graha.</p>
${table(`The prastāra's totals beside the canonical ones and the engine's BAV. ${src('/api/v1/kundali v3Jyotisha.kakshyaPrastara', `bharat-ephemeris-sangraha ${H.app.h}`)}`, ['Graha', '#Bindus', '#Canonical', 'Against the engine BAV'], prRows)}
${table(`Transits by kakṣyā at ${FIX_LABEL}. ${src('/api/v1/kundali v3Jyotisha.kakshyaPrastara.gocara', `bharat-ephemeris-sangraha ${H.app.h}`)}`, ['Graha', '#Place', '#Kakṣyā', 'Lord', 'Bindu in own BAV', '#Sign Σ', '#To the next (°)'], goRows)}
<p>${esc(KP.pramana)}. ${esc(KP.d11)}</p>
<h2 id="s53-2">53.2. The Sarvatobhadra's outer ring</h2>
<p>The janma nakṣatra of the chart is ${esc(SB.janmaNakshatra)}. Built: ${esc(SB.built)}. Not built: ${esc(SB.notBuilt)}.</p>
${table(`The 28-count points from the janma nakṣatra. ${src('/api/v1/kundali v3Jyotisha.sarvatobhadra.points', `bharat-ephemeris-sangraha ${H.app.h}`)}`, ['#Count', 'Point', 'Nakṣatra'], ptRows)}
${table(`Each graha's cell, the facing cell and the diagonals. ${src('/api/v1/kundali v3Jyotisha.sarvatobhadra.grahas', `bharat-ephemeris-sangraha ${H.app.h}`)}`, ['Graha', 'Nakṣatra', 'Side', 'Facing', 'Diagonals', 'On a point'], sgRows)}
<h2 id="s53-3">53.3. The served places in other frames</h2>
<p>The sāyana place is one, so a place in another frame is the served place plus the served ayanāṃśa minus that frame's. At the instant the served ayanāṃśa is ${f(FR.ayanamshas.served, 4)}°, D23 Kali-0 ${f(FR.ayanamshas.d23Kali0, 4)}°, and Lahiri (ICRC 1956) ${f(FR.ayanamshas.icrc1956, 4)}°. This is a comparison only; the served places are not changed.</p>
${table(`The places in three frames. ${src('/api/v1/kundali v3Jyotisha.frames', `bharat-ephemeris-sangraha ${H.app.h}`)}`, ['Body', '#Served', '#D23 Kali-0', '#1956'], frRows)}
<h2 id="s53-4">53.4. The 7-day muhūrta scanner</h2>
<p>Seven days from 12 November 2026 at Ujjayinī, each running from its own sunrise. Rāhu-kāla, yamaghaṇṭa and gulika are given by their eighth of the day. The scanner lists; it does not choose.</p>
${table(`Seven days. ${src('/api/v1/muhurta-scan', `bharat-ephemeris-sangraha ${H.app.h}`)}`, ['Date', 'Vāra', '#Sunrise · sunset', 'Tithi · nakṣatra', '#Abhijit', '#Rāhu-kāla', '#Yamaghaṇṭa', '#Varjya'], scRows, 'small')}
<h2 id="s53-5">53.5. The day without sunrise</h2>
<p>At Tromsø (69.65° N, 18.96° E) on 21 December 2026 the Sun does not rise. A pañcāṅga's civil day runs from sunrise to sunrise, so here that day, its vāra and every window measured from sunrise do not exist, and the app says so instead of inventing them. What the Sun and Moon give at the instant is served from the engine: tithi ${esc(PL.tithi.paksha)} ${esc(PL.tithi.name)}, nakṣatra ${esc(PL.nakshatra.name)} pāda ${PL.nakshatra.pada}, yoga ${esc(PL.yoga.name)}, karaṇa ${esc(PL.karana.name)}, and the lunar month ${esc(PO.polar.lunarMonth.name)}. By the full moon's nakṣatra that month is ${esc(PO.polar.lunarMonth.nameByFullMoonNakshatra)} (${esc(PO.polar.lunarMonth.fullMoonNakshatra)}). Before this, the door stayed on its loading line, and the month came from a typed "Kārttika".</p>
<p>The month grid follows the same rule: at Tromsø in November 2026, under the airless-sphere sunrise, days ${polarDays[0]}–${polarDays[polarDays.length - 1]} have no sunrise and carry no tithi.</p>
<h2 id="s53-6">53.6. The month grid's tithi flags</h2>
<p>The engine numbers a tithi 1–15 within its pakṣa (<span class="k">number</span>) and 1–30 through the month (<span class="k">index</span>). The grid used to read the first as if it were the second. So Amāvāsyā was flagged Pūrṇimā, and no Amāvāsyā, kṛṣṇa Ekādaśī or kṛṣṇa Pradoṣa was ever marked. The flags now read the index.</p>
${table(`December 2026 at Ujjayinī: the flagged days. ${src('/api/v1/panchanga monthGrid', `bharat-ephemeris-sangraha ${H.app.h}`)}`, ['#Day', 'Tithi at sunrise', '#Number', '#Index', 'Flag'], flagRows)}
<h2 id="s53-7">53.7. The two year counts, Meṣādi and Caitrādi</h2>
<p>The served Śaka and Vikrama come from the Kali year (Śaka = Kali − 3179, Vikrama = Kali − 3044), so they turn with the saura year at Meṣa: Meṣādi. A Caitrādi pañcāṅga turns the year at Caitra śukla pratipadā, up to a month earlier. On the owner's word (13 November: show both, labelled) the app serves both. The served years are unchanged.</p>
<ul>
<li><b>At the instant:</b> the year opens when the lunar year's first Caitra begins; an adhika Caitra comes first and opens it. In 2026 Caitra began at ${cbIso} UT (ahargaṇa ${f(cbDays, 4)}). The number is the Kali year 60 days after that start, which is past Meṣa and short of the next year, so mean or true saṅkrānti cannot move it.</li>
<li><b>By the day:</b> the new saṃvat is kept on the day the festival calendar keeps Ugādi at the place. This is the utsava engine's own rule: Caitra śukla pratipadā at the sunrise kāla, and when pratipadā touches no sunrise, the day it begins. So the year, the day and the festival come from one rule. The engine marks that rule: ${esc(E26.byDay.status)}.</li>
</ul>
${table(`The served, instant and day counts around three new years at Ujjayinī (09:00 IST). ${src('/api/v1/panchanga samvatsara.caitradi', `bharat-ephemeris-sangraha ${H.app.h}`)}`, ['Date', 'Month (amānta, at sunrise)', '#Served Śaka / Vikrama', '#Caitrādi at the instant', '#Caitrādi by the day', 'New year kept on'], eraRows)}
<p>In 2026 pratipadā begins after sunrise on 19 March and ends before sunrise on 20 March, so it is kṣaya: the festival, and with it the new year, is kept on the 19th. On that morning the sunrise month still reads Phālguna, because amāvāsyā held at sunrise.</p>
<h2 id="s53-8">53.8. The v3.2 bundle of the Gemini chat, read</h2>
<p>A bundle called v3.2 Zero-Gap was prepared in the Gemini app and placed on Drive: a merge script, two backend modules (06g aṣṭakavarga, 06h Sarvatobhadra), two frontend files and two specification documents. It was read in full on 13 November against the repository and the engine. It was not run, for these reasons:</p>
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
