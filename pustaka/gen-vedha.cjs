// gen-vedha.cjs — Khaṇḍa VI of edition 2 (chapters 35–39: vedha-yantra, the text tier's phenomena, gurutva, the physics modules,
// the other engines' modules) and Appendices H (the module index), I (the app's pages) and J (the session-record index). Every
// number in parts/10za…10zf and 12-, 13-, 14-appendix-*.html, data/session-index.json and img/app-*.png is produced here
// (run: node gen-vedha.cjs). The text tier's modules, editions and corpus are the one engine's (bharat-ephemeris, yantra/patha/: the
// D13 day; the site from yantra/meridian.js); the design note, the physics modules and the app's pages are bharat-ephemeris-offline's,
// where they live. Modules are loaded only after git reports them unmodified; every other file of any codebase is read at its
// commit (git show HEAD:); the app's pages are served from an export of the commit (git archive, into a temporary folder) on
// 127.0.0.1:8790 and photographed with the Playwright build.mjs uses. A codebase or record no longer on disk is not re-read: its
// rows are carried unchanged from the committed part, and the page says so.
const path = require('path'), fs = require('fs'), crypto = require('crypto'), http = require('http'), { execFileSync, execSync } = require('child_process');
const sha12 = (f) => require('crypto').createHash('sha256').update(require('fs').readFileSync(f)).digest('hex').slice(0, 12);

const ENG = path.resolve(__dirname, '..') + '/', R = ENG + 'yantra/patha/';                       // the one engine; its text tier
const SRC = require('../tools/sources.cjs');   // the one root (BE_SOURCES, default inside the engine) for what is not the engine
const BEOR = SRC.source('bharat-ephemeris-offline');                      // the design note, physics modules, app pages
const MER = require('../yantra/meridian.js');
const OUT = path.join(__dirname, 'parts'), DATA = path.join(__dirname, 'data'), IMG = path.join(__dirname, 'img');
const HARV = SRC.source('BE-doc-work/harvest'), HARVL = '~/Documents/04_Research_Datasets_And_Evidence/BE_Documentary_Work/BE-doc-work/harvest/';   // read through the one root; HARVL: where the harvest is kept, as the pages name it
const git = (repo, ...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1 << 30 });
const headOf = (repo) => { const [h, d] = git(repo, 'log', '-1', '--format=%h %cs').trim().split(' '); return { h, d }; };
const atHead = (repo, file) => git(repo, 'show', `HEAD:./${file}`);
const BEO = headOf(ENG), BEOH = headOf(BEOR);
const MODULES = ['ss-drishya.js', 'ss-udaya.js', 'ss-chaya.js', 'ss-parilekha.js', 'ss-graha.js', 'ss-grahana.js', 'ss-tier.js', 'kala-dvara.js', 'dhruva.js', 'yantra.js', 'vedha-lekha.js',
  'parahita-madhyama.js', 'panchanga.js', '../meridian.js'];
{ const d = git(R, 'status', '--porcelain', '--', ...MODULES).trim(); if (d) throw new Error(`gen-vedha: modules differ from their commit:\n${d}`); }
{ const d = git(BEOR, 'status', '--porcelain', '--', 'gurutva.js', 'gurutva-purna.js', 'gurutva-candra.js', 'gurutva-purna-candra.js', 'math-core.js', 'siddhanta-tier.js').trim(); if (d) throw new Error(`gen-vedha: bharat-ephemeris-offline modules differ from their commit:\n${d}`); }
// a part as committed (for a section whose source is no longer on disk)
const committedPart = (file) => { try { return git(ENG, 'show', `HEAD:pustaka/parts/${file}`); } catch (e) { return ''; } };
// a quoted header that carries a withdrawn site value is marked as such (the quote itself is the file's own words, unchanged)
const WITHDRAWN_SITE = /23\.1765|23\.176\b|75\.7885|75\.7686|75\.7849|75\.76833|75\.7685|75\.778889/;
// the owner's rule: no assistant, vendor or model name is printed in the book; a quoted header that carries one shows it withheld
const withhold = (s) => String(s).replace(/\b(c[l]aude|an[t]hropic|o[p]us|f[a]ble)\b/gi, '[name withheld]');
const markWithdrawn0 = (s) => (WITHDRAWN_SITE.test(s) && !/withdrawn/.test(s) ? `${s} [the file's own example site; withdrawn as the default: the default site is the Mahākāleśvara jyotirliṅga, ${MER.UJJAYINI_LAT_DEG.toFixed(4)}° N, ${MER.MERIDIAN_DEG.toFixed(4)}° E]` : s);
const K = require(R + 'kala-dvara.js'), G = require(R + 'ss-graha.js'), Dr = require(R + 'ss-drishya.js'), U = require(R + 'ss-udaya.js'), Gr = require(R + 'ss-grahana.js');
const Pl = require(R + 'ss-parilekha.js'), ST = require(R + 'ss-tier.js'), Y = require(R + 'yantra.js'), VL = require(R + 'vedha-lekha.js'), DH = require(R + 'dhruva.js');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const grp = (x) => (typeof x === 'bigint' || Number.isInteger(x) ? BigInt(x).toLocaleString('en-US') : String(x));
const src = (what, commit = `bharat-ephemeris ${BEO.h}`) => `<span class="src">source: ${what} · ${commit}</span>`;
const table = (cap, head, rows, cls = 'small') => `<table class="${cls}"><caption>${cap}</caption><thead><tr>${head.map((h) => (h.startsWith('#') ? `<th class="n">${h.slice(1)}</th>` : `<th>${h}</th>`)).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
const tr = (cells, cls = '') => `<tr${cls ? ` class="${cls}"` : ''}>${cells.map((c) => (c && typeof c === 'object' ? `<td class="${c.c}">${c.v}</td>` : `<td>${c}</td>`)).join('')}</tr>`;
const n_ = (v) => ({ c: 'n', v });
const shastra = (loc, v, t) => `<div class="shastra"><div class="loc">${loc}</div><div class="v">${v}</div><div class="t">${t}</div></div>`;
const FIND = [], find = (s) => FIND.push(s), parts = {};
const SSED = atHead(R, 'editions/surya-siddhanta-full-edition.html').split('\n');
const ssVerse = (id) => { const i = SSED.findIndex((l) => l.includes(`id="v${id}"`)); if (i < 0) throw new Error('no SS verse ' + id); let j = i; while (!SSED[j].includes('<div class="sa">')) j++;
  return { text: SSED[j].replace(/^.*?<div class="sa">/, '').replace(/<\/div>.*$/, '').replace(/\s*<br\/?>\s*/g, '<br>'), line: j + 1 }; };
const ssBox = (ids, t) => { const v = ids.map(ssVerse); return shastra(`Sūrya-Siddhānta ${ids.map((i) => i.replace('-', '.').replace(/\.0(\d)/, '.$1')).join(', ')} · yantra/patha/editions/surya-siddhanta-full-edition.html:${v.map((x) => x.line).join(', ')} · ${BEO.h}`, v.map((x) => x.text).join('<br>'), t); };
const kali = (y, m, d) => K.kaliDayFromCivil({ calendar: 'gregorian', year: y, month: m, day: d });
const civ = (N) => { const c = K.civilFromKaliDay(Math.floor(N), 'gregorian'); return `${c.year}-${String(c.month).padStart(2, '0')}-${String(c.day).padStart(2, '0')}`; };
const istOfKali = (t) => new Date((MER.jdOfDays(t) - 2440587.5) * 864e5 + 5.5 * 36e5).toISOString().replace('T', ' ').slice(0, 16);   // the engine's day (D13) → IST
const UJ = { latitude: MER.UJJAYINI_LAT_DEG, deshantara: 0 }, T1 = kali(2026, 1, 1), T2 = kali(2027, 1, 1), TODAY = kali(2026, 10, 24);   // the site is on the meridian: deśāntara 0
const NM = { surya: 'Sūrya', candra: 'Candra', mangala: 'Maṅgala', budha: 'Budha', guru: 'Guru', shukra: 'Śukra', shani: 'Śani', mars: 'Maṅgala', mercury: 'Budha', jupiter: 'Guru', venus: 'Śukra', saturn: 'Śani', moon: 'Candra', sun: 'Sūrya' };
const RASHI = ['Meṣa', 'Vṛṣabha', 'Mithuna', 'Karka', 'Siṃha', 'Kanyā', 'Tulā', 'Vṛścika', 'Dhanu', 'Makara', 'Kumbha', 'Mīna'];
const dms = (x) => { const a = ((x % 360) + 360) % 360, r = Math.floor(a / 30), d = a - 30 * r; let D = Math.floor(d), M = Math.round((d - D) * 60); if (M === 60) { D++; M = 0; } return `${RASHI[r]} ${D}°${String(M).padStart(2, '0')}′`; };

// the first line of a source file's own header comment or docstring
function header(text, file) {
  const t = text.replace(/^#!.*\n/, '').replace(/^\s*'use strict';?\s*\n/, '');
  let m = t.match(/^\s*\/\*+([\s\S]*?)\*\//) || t.match(/^\s*((?:\/\/.*\n)+)/) || t.match(/^\s*(?:"""|''')([\s\S]*?)(?:"""|''')/) || t.match(/^\s*((?:#.*\n)+)/);
  if (!m) return '';
  const lines = m[1].split('\n').map((l) => l.replace(/^\s*(\*|\/\/|#)\s?/, '').replace(/^[═─━=*\-\s]+|[═─━=*\-\s]+$/g, '').trim()).filter((l) => l && !/^@/.test(l));
  let s = lines.slice(0, 2).join(' ').replace(/\s+/g, ' ');
  const base = path.basename(file); if (s.startsWith(base)) s = s.slice(base.length).replace(/^[\s:—–-]+/, '');
  return s.slice(0, 150) + (s.length > 150 ? '…' : '');
}

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Khaṇḍa VI — the opening
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
parts['10za-khanda-6.html'] = `<section class="khanda"><h1 id="k6">Khaṇḍa VI · Vedha, gurutva and bhautikī, the observation, gravitation and the physics · <span class="sa">वेध, गुरुत्व और भौतिकी</span></h1>
${ssBox(['13-20'], 'The chapter of the instruments (Jyotiṣopaniṣad) names the gnomon among them; the shadow is the first observation the text asks of its reader.')}
<p>Chapter 35 describes the vedha-yantra engine: the observation the text asks for, the instruments built on the owner's latitude, and the ledger that will hold the owner's own readings. Chapter 36 computes the phenomena of the text tier that edition 1 described but did not tabulate, for 2026 at Ujjayinī. Chapter 37 gives the Moon derived by gravitation from the text's own numbers. Chapter 38 lists the integrators and physics modules with their standing, and chapter 39 the other engines' modules. The appendices index every source file, the app's pages, and the session records.</p>
<p>The one engine, bharat-ephemeris, is read at ${BEO.h} (${BEO.d}) for the text tier (<span class="k">yantra/patha</span>, its civil day on the D13 meridian, ${MER.MERIDIAN_DEG}° E); bharat-ephemeris-offline at ${BEOH.h} (${BEOH.d}) for the design note, the physics modules and the app's pages, which live there; every other codebase at the commit named where it is used. Ujjayinī is the Mahākāleśvara jyotirliṅga, ${MER.UJJAYINI_LAT_DEG.toFixed(4)}° N on the meridian (<span class="k">yantra/meridian.js</span>).</p>
</section>\n`;

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// 35. Vedha-yantra
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const DES = atHead(BEOR, 'VEDHA-YANTRA-DESIGN-2026-10-07.md');
  const sl = (DES.split(/\n## 6\. Slices\n/)[1] || '').split('\n## ')[0], rows = sl.split('\n').filter((l) => /^\| *\d/.test(l)).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
  const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<span class="k">$1</span>');
  let h = `<h1 id="s35">35. Vedha-yantra, the observation engine · <span class="sa">वेध-यन्त्र</span></h1>
${ssBox(['3-01'], 'The tripraśna opens on a levelled slab of stone with a gnomon: direction, place and time are read from the Sun\'s shadow (SS 3.1).')}
<p>The design of 7 October 2026 (<span class="k">VEDHA-YANTRA-DESIGN-2026-10-07.md</span>) builds an engine in the text's own loop: gaṇita, then vedha (observation), then antara (the difference), then saṃskāra (the correction), then parīkṣā (the test). Its files import nothing outside themselves; time is the turn of the star-wheel, counted from the Kali epoch (<span class="k">kala-dvara.js</span>), and space hangs from the dhruva, the fixed point of the turn (<span class="k">dhruva.js</span>).</p>
<div class="extra"><p>The design's slices and their state, the chain of time, the instruments and one built for Ujjayinī, and the ledger.</p></div>`;
  h += `<h2 id="s35-1">35.1. The slices of the design</h2>`;
  h += table(`The slices, their referees and their state, as the design records them. ${src('VEDHA-YANTRA-DESIGN-2026-10-07.md §6', `bharat-ephemeris-offline ${BEOH.h}`)}`, ['#', 'Slice', 'Test referee', 'State'], rows.map((r) => tr([esc(r[0]), md(r[1]), md(r[2]), md(r[3])])), 'small tight');
  h += `<h2 id="s35-2">35.2. The chain of time and the fixed point</h2><p><span class="k">kala-dvara.js</span> counts time as risings of the star-wheel. Its two canons:</p>`;
  h += table(`The canons of the time door: risings (sidereal days), solar years and Moon revolutions in a yuga. ${src('kala-dvara.js CANON')}`, ['Canon', '#Risings', '#Sun', '#Moon', 'Source (the module\'s words)'],
    Object.entries(K.CANON).map(([k, c]) => tr([k, n_(grp(BigInt(c.risings))), n_(grp(BigInt(c.sun))), n_(grp(BigInt(c.moon))), esc(c.source)])), 'small keep');
  h += `<p><span class="k">dhruva.js</span> carries the text's greatest declination as a sine, ${DH.SS_PARAMAPAKRAMA_JYA} on R = ${DH.SS_RADIUS} (ε = ${DH.SS_EPSILON_DEG}°), and finds the dhruva, the north and the latitude from the observer's own culminations, elongations and solstice zenith distances.</p>`;
  // 35.3 the instruments
  h += `<h2 id="s35-3">35.3. The instruments</h2><p><span class="k">yantra.js</span> builds each instrument as a factory: given the place and the instrument's own sizes, it returns the construction for that latitude, its graduation, the reading the text predicts for a given day and time, and the inverse from a reading. Tags are the module's: [text] where a local text names it and gives its geometry, [unverified] where the attribution is not in a local text.</p>`;
  h += table(`The catalogue. ${src('yantra.js CATALOGUE, LEDGER_YANTRAS, NAMED_ONLY')}`, ['Instrument', 'Built', 'Verses', 'Tag', 'What it measures (the module\'s words)', 'Ledger kinds'],
    Y.CATALOGUE.map((c) => tr([`<span class="dev">${esc(c.deva)}</span> ${esc(c.iast)}`, c.built ? 'yes' : 'named only', esc((c.verses || []).join(', ') || '—'), esc(c.tag || ''), esc(c.measures || ''), esc((c.ledger || []).join(', ') || '—')])), 'small tight');
  const sm = Y.instrument('samrat', { site: UJ, ...Y.DEMO.samrat }), sh = Y.instrument('shanku', { site: UJ, ...Y.DEMO.shanku });
  const cn = sm.construction;
  h += `<p class="note">For Ujjayinī, with the module's demonstration sizes (“${esc(Y.DEMO.note)}”): the śaṅku of ${sh.construction.height} aṅgula throws its equinoctial shadow ${sh.construction.palabha.toFixed(4)} aṅgula (the palabhā), with akṣa-karṇa ${sh.construction.aksakarna.toFixed(4)}; the samrāṭ yantra on a hypotenuse of ${cn.hypotenuse} rises ${cn.height.toFixed(3)} over a base of ${cn.base.toFixed(3)} at a gnomon angle of ${cn.gnomonAngleDeg.toFixed(4)}°, its quadrant of radius ${cn.radius} centred ${cn.centreAlongHypotenuse} along the hypotenuse (“${esc(cn.triangle)}”).</p>`;
  // 35.4 the ledger
  const lf = git(R, 'ls-tree', '--name-only', 'HEAD', 'corpus/vedha/').trim().split('\n'), data = lf.filter((f) => !/\.md$/.test(f));
  const LED = atHead(R, 'corpus/vedha/LEDGER.md'), noObs = (LED.match(/There are \*\*no observations here yet\*\*[^\n]*/) || [''])[0].replace(/\*\*/g, '');
  h += `<h2 id="s35-4">35.4. The owner's ledger</h2><p><span class="k">vedha-lekha.js</span> keeps the owner's observations as a ledger that can only grow: each entry carries the hash of the one before, the whole is sealed, and the certifier refuses any record that names a modern source or a modern coordinate (its forbidden fields: ${esc(VL.MODERN_FIELDS.slice(0, 8).join(', '))}…). The record of the commit: “${esc(noObs)}” The folder holds ${lf.length} files (${lf.map((f) => f.replace('corpus/vedha/', '')).join(', ')}), ${data.length} of them a ledger file. N = ${data.length ? 'see the file' : '0'}.</p>`;
  parts['10zb-35-vedha.html'] = h;
}

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// 36. The text tier's phenomena, computed
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const solar = Dr.solarDays(T1, T2, UJ);
  const bodyAt = (name) => (t) => { const b = G.bodyState(t, name); return { lambda: b.longitude, latArcmin: b.latitude, bhukti: b.motion }; };
  let h = `<h1 id="s36">36. The text tier's phenomena, computed for 2026 · <span class="sa">दृश्य, उदय, छाया, परिलेख, युति</span></h1>
${ssBox(['9-06', '9-07'], 'The kālāṃśas of the planets: below them a planet is lost in the Sun\'s light (SS 9.6–9.7).')}
<p>Edition 1 (§5.1–5.4) states the rules of the text tier for heliacal rising and setting, the shadow, the eclipses and the conjunctions. Here they are computed for 2026 at Ujjayinī (${UJ.latitude.toFixed(4)}° N) by the text's own arithmetic: its sine table, its rising-times and its true places (<span class="k">ss-graha.js</span>), with no correction.</p>
<div class="extra"><p>The heliacal events of the five planets, the stars and the Moon; the rising-times; the noon shadow of the worked day; the eclipses drawn; the conjunctions and the wars; the stations.</p></div>`;
  // 36.1 heliacal events
  const pr = []; for (const pl of ['mars', 'mercury', 'jupiter', 'venus', 'saturn']) { const r = Dr.planetPhenomena(bodyAt(pl), T1, T2, UJ, { planet: pl, solar });
    for (const e of r.events) pr.push(tr([`${e.civil.year}-${String(e.civil.month).padStart(2, '0')}-${String(e.civil.day).padStart(2, '0')}`, NM[pl], esc(e.phenomenon), n_(e.kalamsa.toFixed(2)), n_(e.limit), e.retrograde ? 'yes' : '', e.foretold ? 'yes' : 'no'])); }
  h += `<h2 id="s36-1">36.1. Heliacal rising and setting of the planets</h2>`;
  h += table(`Every heliacal event of 2026 at Ujjayinī, by the text tier. ${src('ss-drishya.js planetPhenomena (SS 9.2–9.11) on ss-graha.js bodyState; solarDays')}`, ['First day', 'Graha', 'Phenomenon', '#Kālāṃśa', '#Limit', 'Retrograde', 'Foretold by 9.2–9.3'], pr, 'small keep');
  const cat = JSON.parse(atHead(R, 'corpus/surya-siddhanta/yogatara.json')), stars = Dr.starsOf(cat), sp = Dr.starsPhenomena(stars, T1, T2, UJ, { solar });
  const srows = sp.filter((s) => s.events && s.events.length).map((s) => tr([esc(s.name), n_(s.limit), esc(s.events.map((e) => `${civ(e.N)} ${e.kind === 'asta' ? 'sets (west)' : 'rises (east)'}`).join('; '))]));
  const never = sp.filter((s) => s.limit != null && (!s.events || !s.events.length)).map((s) => s.name), nokal = sp.filter((s) => s.limit == null).map((s) => s.name);
  h += table(`The junction stars' heliacal setting and rising in 2026 (SS 9.12–9.18). ${src('ss-drishya.js starsPhenomena; corpus/surya-siddhanta/yogatara.json')}`, ['Star', '#Kālāṃśa', 'Events'], srows, 'small keep');
  h += `<p class="note">Seen all year (no event in 2026): ${esc(never.join(', ') || 'none')}. Given no kālāṃśa by 9.12–9.15: ${esc(nokal.join(', ') || 'none')}.</p>`;
  const lv = Dr.lunarVisibility(T1, T2, UJ, { solar });
  h += table(`The Moon about each amāvāsyā of 2026: her last morning and first evening (SS 10.1, 10.5). ${src('ss-drishya.js lunarVisibility')}`, ['Amāvāsyā (IST)', 'Last morning', '#h before', '#Kālāṃśa', 'First evening', '#h after', '#Kālāṃśa'],
    lv.map((x) => tr([istOfKali(x.amavasya), x.lastMorning ? civ(x.lastMorning.N) : '—', n_(x.lastMorning ? x.lastMorning.hoursBeforeConjunction.toFixed(1) : '—'), n_(x.lastMorning ? x.lastMorning.kalamsa.toFixed(2) : '—'), x.firstEvening ? civ(x.firstEvening.N) : '—', n_(x.firstEvening ? x.firstEvening.hoursAfterConjunction.toFixed(1) : '—'), n_(x.firstEvening ? x.firstEvening.kalamsa.toFixed(2) : '—')])), 'small keep');
  // 36.2 rising times
  const pb = U.palabhaOf(UJ.latitude), rs = U.risings(pb), lk = U.risings(0, { stated: true });
  h += `<h2 id="s36-2">36.2. The rising-times of the rāśis</h2><p>At Laṅkā the text states them (SS 3.42–3.43); at Ujjayinī, with palabhā ${pb.toFixed(4)} aṅgula, each is corrected by the cara of its end points (3.44–3.45). In asus (prāṇas; 21,600 a day) and in ghaṭīs.</p>`;
  h += table(`Rising-times. ${src('ss-udaya.js risings (palabhaOf ' + UJ.latitude.toFixed(4) + '°); risings(0, stated)')}`, ['Rāśi', '#Laṅkā (asus)', '#Ujjayinī (asus)', '#Ujjayinī (ghaṭī)'], rs.map((a, i) => tr([RASHI[i], n_(lk[i].toFixed(1)), n_(a.toFixed(1)), n_((a / 360).toFixed(3))])), 'small keep');
  h += `<p class="note">The twelve sum to ${rs.reduce((s, x) => s + x, 0).toFixed(1)} asus at Ujjayinī and ${lk.reduce((s, x) => s + x, 0).toFixed(1)} at Laṅkā.</p>`;
  // 36.3 the noon shadow
  const shd = ST.shadow(TODAY + MER.KALI_JD0 + 6.5 / 24, { latitude: UJ.latitude, longitude: MER.MERIDIAN_DEG }), n = shd.noon;
  h += `<h2 id="s36-3">36.3. The noon shadow of ${civ(TODAY)}</h2><p>For a gnomon of 12 aṅgula at Ujjayinī on the worked day of Khaṇḍas II–VI, by the default tier (the text with Parameśvara's saṃskāra): the Sun's declination ${(n.krantiArcmin / 60).toFixed(4)}°, the noon zenith distance ${(Math.abs(n.nataArcmin) / 60).toFixed(4)}°, the shadow ${n.chaya.toFixed(4)} aṅgula pointing ${n.dir === 'N' ? 'north' : 'south'}, its hypotenuse ${n.karna.toFixed(4)} aṅgula (SS 3.17–3.22, 3.35). ${src('ss-tier.js shadow (palabhā ' + shd.palabha.toFixed(4) + ')')}</p>`;
  // 36.4 the eclipses drawn
  const all = Gr.eclipsesBetween(T1, T2, UJ, { all: true });
  h += `<h2 id="s36-4">36.4. The eclipses of 2026, drawn</h2>${ssBox(['6-01'], 'The chedyaka: the eclipse drawn on the ground with cord and compass (SS 6).')}<p>The text tier's candidates of 2026 at Ujjayinī. Those it finds possible are drawn by <span class="k">ss-parilekha.js</span> with ruler and cord, by the text's own steps (SS 6): the disc, the eclipser's path through the contacts, and the fish-figure.</p>`;
  h += table(`Eclipse candidates of 2026, text tier. ${src('ss-grahana.js eclipsesBetween (all)')}`, ['Kind', 'Middle (IST)', 'Possible here', 'Note'], all.map((e) => tr([e.kind, istOfKali(e.middle), e.possible ? 'yes' : 'no', esc(e.note || e.reason || '')])), 'small keep');
  for (const e of all.filter((x) => x.possible)) { const D = Pl.parilekha(e); h += `<figure class="parilekha" style="text-align:center;break-inside:avoid"><div style="width:58%;margin:0 auto">${Pl.svg(D)}</div><figcaption class="note">The ${e.kind} eclipse of ${istOfKali(e.middle)} IST, drawn by ss-parilekha.js parilekha and svg · BEO ${BEO.h}</figcaption></figure>`; }
  // 36.5 conjunctions and wars
  const cj = G.conjunctions(T1, T2);
  h += `<h2 id="s36-5">36.5. Conjunctions and wars of the planets</h2><p>Every conjunction in longitude of two star-planets in 2026 by SS 7.2–7.6; where two meet within the reach of their discs the war (graha-yuddha, 7.18–7.23) names its victor.</p>`;
  h += table(`Conjunctions of 2026, text tier. ${src('ss-graha.js conjunctions, yuddha')}`, ['Day', 'Pair', 'Longitude', '#Separation (′)', 'Verdict'],
    cj.map((c) => { const y = G.yuddha(c); return tr([civ(c.t), `${NM[c.a]} – ${NM[c.b]}`, dms(c.longitude), n_(c.separation.toFixed(1)), esc(y.kind === 'yuddha' ? `war: ${NM[y.victor]} the victor (${y.note.split('—')[0].trim()})` : y.kind)]); }), 'small keep');
  // 36.6 stations
  const rr = []; for (const pl of ['mars', 'mercury', 'jupiter', 'venus', 'saturn']) for (const s of G.retrogradeSpans(pl, T1 - 200, T2)) if (s.end >= T1 && s.start < T2) rr.push(tr([NM[pl], civ(s.start), civ(s.end), n_(Math.round(s.end - s.start))]));
  h += `<h2 id="s36-6">36.6. Retrograde spans</h2>`;
  h += table(`The retrograde spans that touch 2026, by the four-step place's own motion. ${src('ss-graha.js retrogradeSpans')}`, ['Graha', 'From', 'To', '#Days'], rr, 'small keep');
  parts['10zc-36-ss-phenomena.html'] = h;
}

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// 37. Gurutva
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const C = JSON.parse(atHead(R, 'corpus/gurutva/candra.json')), P = JSON.parse(atHead(R, 'corpus/gurutva/purna.json'));
  let h = `<h1 id="s37">37. Gurutva, the Moon by gravitation from the text's numbers · <span class="sa">गुरुत्व</span></h1>
${ssBox(['1-29', '1-30'], 'The revolutions in a yuga (SS 1.29–1.30): the only motions the derivation is given.')}
<p>Two derivations take every input from the Sūrya-Siddhānta and integrate the owner's own force law with the owner's own Gauss–Radau method. The first (<span class="k">gurutva.js</span>, <span class="k">corpus/gurutva/candra.json</span>): “${esc(C._provenance.what)}” The second (<span class="k">gurutva-purna.js</span>, <span class="k">purna.json</span>): “${esc(P._provenance.what)}”</p>
<div class="extra"><p>The rates the integration finds against the text's own, the elements fitted, the periodic terms gravitation adds to the text's mean Moon, and what each block of the force law contributes.</p></div>`;
  h += `<h2 id="s37-1">37.1. The rates</h2>`;
  h += table(`Revolutions in a yuga, from ${C.rates.span_years} years of integration from ${C.epoch.gregorian}, against the text. ${src('corpus/gurutva/candra.json, purna.json rates')}`, ['', '#Text', '#Tidal-limit law', '#Complete law', '#Ratio (complete / text)'], [
    tr(['Moon', n_(grp(C.rates.text.moon)), n_(C.rates.moonPerYuga.toLocaleString('en-US')), n_(P.rates.moonPerYuga.toLocaleString('en-US')), n_((P.rates.moonPerYuga / C.rates.text.moon).toFixed(7))]),
    tr(['Moon\'s apogee', n_(grp(C.rates.text.apogee)), n_(C.rates.apogeePerYuga.toLocaleString('en-US')), n_(P.rates.apogeePerYuga.toLocaleString('en-US')), n_(P.rates.apogeeRatio)]),
    tr(['Node', n_(grp(C.rates.text.node)), n_(C.rates.nodePerYuga.toLocaleString('en-US')), n_(P.rates.nodePerYuga.toLocaleString('en-US')), n_(P.rates.nodeRatio)])], 'small keep');
  h += `<p class="note">With the inclination the text's apogee rate implies (the records' <span class="k">impliedByTheTextsApogeeRate</span>, over ${esc(P.impliedByTheTextsApogeeRate.span)}): mean inclination ${P.impliedByTheTextsApogeeRate.meanInclinationDeg}°, syzygy latitude ${P.impliedByTheTextsApogeeRate.syzygyLatitudeDeg}°, apogee ratio ${P.impliedByTheTextsApogeeRate.apogeeRatio}, node ratio ${P.impliedByTheTextsApogeeRate.nodeRatio}. The tidal check of the complete law: ṅ recovered ${P.tidalCheck.ndotRecoveredArcsecPerCy2}″/cy² against ${P.tidalCheck.ndotInTheLawArcsecPerCy2}″/cy² in the law.</p>`;
  h += `<h2 id="s37-2">37.2. The elements fitted</h2>`;
  const el = (o) => [o.e, o.iDeg, o.nodeDeg, o.perigeeDeg % 360, o.meanLongitudeDeg].map((x) => n_((+x).toFixed(6)));
  h += table(`The initial osculating elements and the mean values. ${src('candra.json, purna.json fitted')}`, ['Law', '#e', '#i (°)', '#Node (°)', '#Perigee (°)', '#Mean longitude (°)', '#Mean e', '#Mean i (°)', '#Syzygy equation (°)', '#Syzygy latitude (°)'],
    [['Tidal limit', C], ['Complete', P]].map(([nm, x]) => tr([nm, ...el(x.fitted.initialOsculating), n_(x.fitted.meanEccentricity), n_(x.fitted.meanInclinationDeg), n_(x.fitted.syzygyEquationDeg), n_(x.fitted.syzygyLatitudeDeg)])), 'small keep');
  h += `<h2 id="s37-3">37.3. The terms gravitation adds to the text's Moon</h2><p>Arguments as the records define them: “${esc(C.series.arguments)}”. Coefficients in degrees.</p>`;
  const lonP = Object.fromEntries(P.series.longitude.map((t) => [t.name, t]));
  h += table(`The longitude series. ${src('candra.json, purna.json series.longitude')}`, ['Term', '#sin (tidal limit)', '#sin (complete)', '#cos (complete)'],
    C.series.longitude.map((t) => tr([esc(t.name), n_(t.sin.toFixed(6)), n_(lonP[t.name] ? lonP[t.name].sin.toFixed(6) : '—'), n_(lonP[t.name] ? lonP[t.name].cos.toFixed(6) : '—')])), 'small keep');
  if (P.series.latitude) h += table(`The latitude series. ${src('purna.json series.latitude')}`, ['Term', '#sin', '#cos'], P.series.latitude.map((t) => tr([esc(t.name), n_(t.sin.toFixed(6)), n_(t.cos.toFixed(6))])), 'small keep');
  h += `<h2 id="s37-4">37.4. What each part of the law contributes</h2>`;
  h += table(`The apogee and node rates with parts of the complete law switched off. ${src('purna.json blocks')}`, ['Law', '#Apogee per yuga', '#Node per yuga', '#Apogee ″/yr', '#Node ″/yr'],
    Object.entries(P.blocks).map(([k, b]) => tr([esc(k), n_(b.apogeePerYuga.toLocaleString('en-US')), n_(b.nodePerYuga.toLocaleString('en-US')), n_(b.apogeeArcsecPerYear), n_(b.nodeArcsecPerYear)])), 'small keep');
  parts['10zd-37-gurutva.html'] = h;
}

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// 38. Integrators and physics modules
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const BEOFILES = git(BEOR, 'ls-tree', '-r', '--name-only', 'HEAD').trim().split('\n');
const PAGES = BEOFILES.filter((f) => f.endsWith('.html') && !/^(editions|docs)\//.test(f));
const PAGESRC = Object.fromEntries(PAGES.map((p) => [p, atHead(BEOR, p)]));
const loadedBy = (f) => { const base = path.basename(f); const pg = PAGES.filter((p) => new RegExp(`<script[^>]+src=["'](?:\\./)?${base.replace('.', '\\.')}`).test(PAGESRC[p]));
  const gg = (...a) => { try { return git(BEOR, ...a); } catch (e) { if (e.status === 1) return ''; throw e; } };   // git grep exits 1 when nothing matches
  const md = gg('grep', '-l', '-E', `require\\(["']\\./${base.replace('.', '\\.')}["']\\)|from ["']\\./${base.replace('.', '\\.')}["']`, 'HEAD', '--', '*.js', '*.cjs', '*.mjs').trim().split('\n').filter(Boolean).map((l) => l.replace(/^HEAD:/, '')).filter((x) => !/\.test\.|^scripts\/|^test/.test(x));
  return { pages: pg, modules: md }; };
{
  const LIST = ['dop853-nbody.js', 'ias15-integrator.js', 'radau.js', 'variational-stm-solver.js', 'lunar-euler-libration.js', 'eop-first-principles.js', 'metric-time-integrator.js', 'sovereign-master-physics.js',
    'elp-moon.js', 'vsop87-full.js', 'precision-ephemeris.js', 'siddhanta-bija.js', 'quantum-bija.js', 'siddhanta-tier.js', 'gurutva.js', 'gurutva-purna.js'];
  let h = `<h1 id="s38">38. Integrators and physics modules · <span class="sa">भौतिकी</span></h1>
<p>bharat-ephemeris-offline carries integrators, force laws and series beside its text tiers. For each: its own header's words, its size, and which served pages or modules load it at ${BEOH.h}, found by reading every page's script tags and every module's imports. A module that nothing loads is research code or a referee in the repository, not on a served path.</p>
<div class="extra"><p>Sixteen modules, each with its purpose in its own words and its place in the served path, computed.</p></div>`;
  h += table(`The modules. ${src('the files at the commit: header comment; script tags of the ' + PAGES.length + ' app pages; require/import of every module (tests and scripts excluded)')}`, ['Module', '#Lines', 'Purpose (its own header)', 'Pages that load it', 'Modules that import it'],
    LIST.map((f) => { const t = atHead(BEOR, f), lb = loadedBy(f); return tr([`<span class="k">${f}</span>`, n_(grp(t.split('\n').length)), esc(header(t, f) || `(no header comment; it begins “${t.split('\n')[0].trim().slice(0, 70)}”)`), esc(lb.pages.join(', ') || '—'), esc(lb.modules.slice(0, 5).join(', ') + (lb.modules.length > 5 ? ` +${lb.modules.length - 5}` : '') || '—')]); }), 'small tight');
  const qb = loadedBy('quantum-bija.js');
  h += `<p class="note">quantum-bija.js's header calls it “${esc(header(atHead(BEOR, 'quantum-bija.js'), 'quantum-bija.js'))}”; ${qb.pages.length ? `it is loaded by ${qb.pages.join(', ')}` : 'no page loads it'}${qb.modules.length ? ` and imported by ${qb.modules.join(', ')}` : ''}. The dṛk tier's starting states come from DE440s (§1.2).</p>`;
  if (qb.pages.length || qb.modules.length) find(`quantum-bija.js (its header: “${header(atHead(BEOR, 'quantum-bija.js'), 'quantum-bija.js')}”) is still loaded at ${BEOH.h}: pages ${qb.pages.join(', ') || '—'}; modules ${qb.modules.join(', ') || '—'}.`);
  parts['10ze-38-bhautiki.html'] = h;
}

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// 39 and Appendix H — the other engines, and every source file
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const findP = (p) => SRC.source(p.replace(/^Projects\//, '').replace(/\/$/, ''));   // a codebase by its folder name, under the one root
const CODEBASES = [
  ['bharat-ephemeris-offline', BEOR], ['Sūrya-Siddhānta Pūrṇāṅka (SSP)', findP('Projects/surya-siddhanta-purnanka-engine/')], ['Vedic Ghaḍī', findP('Projects/vedic-ghadi/')], ['sphuta', findP('Projects/sphuta/')],
  ['bharatephemeris.com (bharat-ephemeris-web)', findP('Projects/bharat-ephemeris-web/')], ['mangalkaalyantra', findP('Projects/mangalkaalyantra/')], ['jyotish-deep-report', findP('Projects/jyotish-deep-report/')],
  ['Bhārat Sovereign Engine', SRC.source('BHARAT-SOVEREIGN-ENGINE')]];
const isSrc = (f) => /\.(js|cjs|mjs|ts|tsx|mts|py)$/.test(f) && !/node_modules|\/dist\/|\.min\.|__tests__|\.test\.|(^|\/)test_|(^|\/)tests?\/|\.d\.ts$|fixtures/.test(f);
const INDEX = CODEBASES.map(([name, repo]) => { if (!fs.existsSync(repo)) return { name, repo, missing: true };
  const hd = headOf(repo), files = git(repo, 'ls-tree', '-r', '--name-only', 'HEAD').trim().split('\n').filter(isSrc);
  const rows = files.map((f) => { const t = atHead(repo, f); return { f, lines: t.split('\n').length, purpose: header(t, f) }; }); return { name, repo, hd, rows, dirty: git(repo, 'status', '--porcelain').trim().split('\n').filter(Boolean).length }; });
{
  let h = `<h1 id="s39">39. The other engines and their modules · <span class="sa">अन्य यन्त्र</span></h1>
<p>Each codebase at its commit: how many source files it holds (tests, fixtures and built files excluded), how many lines, how they divide among its folders, and its uncommitted files (not read). Appendix H gives every file with its own header line.</p>
<div class="extra"><p>${['Eight', 'Nine'][INDEX.length - 8] || INDEX.length} codebases, each by folder, generated from git${INDEX.some((x) => x.missing) ? `; ${INDEX.filter((x) => x.missing).map((x) => esc(x.name)).join(', ')} is no longer on disk, and its rows are carried unchanged from edition 2` : ''}.</p></div>`;
  const C39 = committedPart('10zf-39-anya-yantra.html'), CH = committedPart('12-appendix-h.html');
  const carriedRow = (x) => { const m = C39.match(new RegExp(`<tr><td>${esc(x.name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</td>[\\s\\S]*?</tr>`)); if (!m) throw new Error(`gen-vedha: ${x.name} is not on disk and edition 2 has no row to carry`); return m[0]; };
  h += table(`The codebases. ${src('git ls-tree and git status of each', 'each at its commit')}`, ['Codebase', 'Commit', '#Source files', '#Lines', '#Files with a header', '#Uncommitted files'],
    INDEX.map((x) => (x.missing ? carriedRow(x) : tr([esc(x.name), `${x.hd.h} (${x.hd.d})`, n_(grp(x.rows.length)), n_(grp(x.rows.reduce((s, r) => s + r.lines, 0))), n_(grp(x.rows.filter((r) => r.purpose).length)), n_(x.dirty)]))), 'small keep');
  for (const x of INDEX.slice(1)) { if (x.missing) { const slug = x.name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, ''); const m = C39.match(new RegExp(`<h2 id="s39-${slug}">[\\s\\S]*?</table>`));
      if (m) h += m[0].replace('</caption>', ' Not on disk at this edition: carried unchanged from edition 2.</caption>'); continue; }
    const by = {}; for (const r of x.rows) { const d = r.f.includes('/') ? r.f.split('/').slice(0, r.f.split('/').length > 2 ? 2 : 1).join('/') : '(top level)'; (by[d] = by[d] || { n: 0, l: 0 }); by[d].n++; by[d].l += r.lines; }
    const slug = x.name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
    h += `<h2 id="s39-${slug}">${esc(x.name)} · ${x.hd.h}</h2>`;
    h += table(`${esc(x.name)} by folder. ${src('git ls-tree', x.hd.h)}`, ['Folder', '#Files', '#Lines'], Object.entries(by).sort((a, b) => b[1].l - a[1].l).slice(0, 18).map(([d, v]) => tr([`<span class="k">${esc(d)}</span>`, n_(v.n), n_(grp(v.l))])), 'small keep');
    if (/SSP/.test(x.name)) { const dk = x.rows.find((r) => r.f === 'purnanka-drik-tier.js'); if (dk) h += `<p class="note"><span class="k">purnanka-drik-tier.js</span> (${grp(dk.lines)} lines): as of commit ${x.hd.h}. Three defects in it were found on 18 October 2026 and the owner has not yet decided on them; its numbers are not certified here.</p>`; } }
  parts['10zf-39-anya-yantra.html'] = h;
  // Appendix H
  let a = `<h2 id="sA-h">H. The module index</h2><p>Every source file of the ${INDEX.length === 8 ? 'eight' : INDEX.length} codebases at their commits (tests, fixtures and built files excluded): its path, its length, and the first line of its own header comment or docstring (a dash where it has none). bharat-ephemeris-offline's files also show whether a served page loads them.</p>`;
  for (const x of INDEX) { if (x.missing) { const m = CH.match(new RegExp(`<table class="small tight index"><caption>${esc(x.name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} at [\\s\\S]*?</table>`));
      if (!m) throw new Error(`gen-vedha: ${x.name} is not on disk and edition 2 has no index to carry`); a += m[0].includes('carried unchanged') ? m[0] : m[0].replace('</caption>', ' Not on disk at this edition: carried unchanged from edition 2.</caption>'); continue; }
    a += table(`${esc(x.name)} at ${x.hd.h}: ${grp(x.rows.length)} files. ${src('git ls-tree; each file\'s header', x.hd.h)}`, x.repo === BEOR ? ['File', '#Lines', 'Purpose (its own header)', 'Page'] : ['File', '#Lines', 'Purpose (its own header)'],
    x.rows.map((r) => tr([`<span class="k">${esc(r.f)}</span>`, n_(grp(r.lines)), esc(markWithdrawn0(withhold(r.purpose || '—'))), ...(x.repo === BEOR ? [PAGES.some((p) => new RegExp(`src=["'](?:\\./)?${path.basename(r.f).replace('.', '\\.')}`).test(PAGESRC[p])) ? 'yes' : ''] : [])])), 'small tight index'); }
  parts['12-appendix-h.html'] = a;
}

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Appendix J — the session records
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const py = `import sqlite3, json, sys
c = sqlite3.connect('file:${HARV}harvest.sqlite?mode=ro', uri=True)
tops = {}
for t, s in c.execute('select topic, sha from topics'): tops.setdefault(s, []).append(t)
out = [{'sha': s, 'session': ses, 'role': r, 'stamp': st or None, 'topics': sorted(tops.get(s, []))} for s, ses, r, st in c.execute('select sha, session, role, stamp from records order by session, stamp, sha')]
sys.stdout.write(json.dumps(out))`;
  const tmp = fs.mkdtempSync('/tmp/gen-vedha-'); fs.writeFileSync(path.join(tmp, 'q.py'), py);
  const recs = JSON.parse(execFileSync('python3', ['-I', path.join(tmp, 'q.py')], { cwd: tmp, encoding: 'utf8', maxBuffer: 1 << 30 })); fs.rmSync(tmp, { recursive: true });
  const idx = fs.readFileSync(HARV + 'INDEX.md', 'utf8'), status = ((idx.match(/^Status: (.*)$/m) || [])[1] || '').split('. ')[0] + '.';
  const TOP = [...idx.matchAll(/<tr><td>([a-z_]+)<\/td><td>(\d+)<\/td><td>(\d+)<\/td><td>(\d+)<\/td><td>(\d+)<\/td><\/tr>/g)].map((m) => m.slice(1));
  const data = { name: 'session-index — every block of the Phase T transcript harvest: its record id, session, role, time stamp and topics', status: 'सत्र-अभिलेख (not re-run)', harvestStatus: status,
    pointer: 'sha = the record id in ~/Documents/04_Research_Datasets_And_Evidence/BE_Documentary_Work/BE-doc-work/harvest/harvest.sqlite (kept outside every repository: the blocks, their pointers and the transcripts are private)', records: recs.map((r) => ({ ...r, status: 'सत्र-अभिलेख' })) };
  fs.mkdirSync(DATA, { recursive: true }); const txt = JSON.stringify(data) + '\n', sha = crypto.createHash('sha256').update(txt).digest('hex'); fs.writeFileSync(path.join(DATA, 'session-index.json'), txt);
  const ses = {}; for (const r of recs) { const s = (ses[r.session] = ses[r.session] || { n: 0, t: {}, a: null, b: null }); s.n++; for (const t of r.topics) s.t[t] = (s.t[t] || 0) + 1; if (r.stamp) { if (!s.a || r.stamp < s.a) s.a = r.stamp; if (!s.b || r.stamp > s.b) s.b = r.stamp; } }
  const SS = fs.readFileSync(HARV + 'SUBSTANTIAL-SESSIONS.md', 'utf8'), subst = [...SS.matchAll(/^## (\w+)\n([\s\S]*?)(?=\n## |$)/gm)].map((m) => [m[1], [...m[2].matchAll(/^- `([^`]+)` · score (\d+) · representative date ([^·]+) ·/gm)].map((x) => [x[1], +x[2], x[3].trim()])]);
  let a = `<h2 id="sA-j">J. The session records</h2><p>The Phase T harvest of the session transcripts, as its index states it: “${esc(status)}” Every block keeps the status सत्र-अभिलेख: it was harvested, not re-run, and nothing in it is printed in this document as a finding. The blocks themselves, their pointers into the transcripts and the transcripts stay outside every repository. This appendix gives the harvest's counts by topic, its own list of the sessions it ranks highest, and every session with its blocks by topic. Every block, with its record id, is in <span class="k">data/session-index.json</span> (${grp(recs.length)} records, ${(txt.length / 1048576).toFixed(1)} MiB), SHA-256 <span class="k">${sha}</span>.</p>`;
  a += table(`Blocks by topic (the harvest's own counts). source: ~/Documents/04_Research_Datasets_And_Evidence/BE_Documentary_Work/BE-doc-work/harvest/INDEX.md · sha256 ${sha12(HARV + 'INDEX.md')}`, ['Topic', '#Unique blocks', '#Sessions', '#Numeric candidates', '#Unknown dates'], TOP.map((t) => tr([t[0].replace('_', ' '), ...t.slice(1).map((v) => n_(grp(+v)))])), 'small keep');
  a += table(`The sessions the harvest ranks highest for each topic (its retrieval score, “not a claim that all numbers in the selected session are measurements”). source: ~/Documents/04_Research_Datasets_And_Evidence/BE_Documentary_Work/BE-doc-work/harvest/SUBSTANTIAL-SESSIONS.md · sha256 ${sha12(HARV + 'SUBSTANTIAL-SESSIONS.md')}`, ['Topic', 'Session', '#Score', 'Representative date'],
    subst.flatMap(([t, l]) => l.slice(0, 5).map((x, i) => tr([i ? '' : t.replace('_', ' '), `<span class="k">${esc(x[0])}</span>`, n_(grp(x[1])), esc(x[2])]))), 'small tight');
  const order = Object.entries(ses).sort((p, q) => q[1].n - p[1].n);
  a += table(`Every session of the harvest, with its blocks by topic (a block can carry several topics). source: ~/Documents/04_Research_Datasets_And_Evidence/BE_Documentary_Work/BE-doc-work/harvest/harvest.sqlite (read-only) · sha256 ${sha12(HARV + 'harvest.sqlite')}`, ['Session', '#Blocks', 'First · last stamp', 'Topics (blocks)'],
    order.map(([k, s]) => tr([`<span class="k">${esc(k)}</span>`, n_(grp(s.n)), esc(`${s.a ? s.a.slice(0, 10) : '—'} · ${s.b ? s.b.slice(0, 10) : '—'}`), esc(Object.entries(s.t).sort((p, q) => q[1] - p[1]).map(([t, v]) => `${t.replace('_', ' ')} ${v}`).join(', '))])), 'small tight index ses');
  a = '<style>table.ses{table-layout:fixed;width:100%}table.ses th:nth-child(1){width:34%}table.ses th:nth-child(2){width:7%}table.ses th:nth-child(3){width:15%}table.ses th:nth-child(4){width:44%}table.ses td:nth-child(1) .k{font-size:7.5pt;word-break:break-all;white-space:normal}</style>' + a;
  parts['14-appendix-j.html'] = a;
}

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Appendix I — the app's pages, served from the commit and photographed
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
async function appendixI() {
  const SHOTS = [['index.html', null], ['panchang.html', null], ['siddhanta-panchanga.html', null], ['ganita-shala.html', null], ['panchang.html', 'kalaManaSection'], ['vedha.html', null], ['museum.html', null], ['library.html', null], ['shunyabheda.html', null]];
  const root = fs.mkdtempSync('/tmp/gen-vedha-site-');
  execSync(`git -C ${JSON.stringify(BEOR)} archive HEAD | tar -x -C ${JSON.stringify(root)}`, { maxBuffer: 1 << 30 });
  const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.md': 'text/markdown; charset=utf-8', '.bin': 'application/octet-stream', '.webmanifest': 'application/manifest+json' };
  const srv = http.createServer((q, s) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(p).pipe(s); });
  await new Promise((ok) => srv.listen(8790, '127.0.0.1', ok));
  // Playwright: the engine's own node_modules if it has one, else bharat-ephemeris-offline's (one root); its own Chromium when installed, else the installed Google Chrome
  const { chromium } = require(SRC.nodePackage('playwright', 'bharat-ephemeris-offline'));
  const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' })); fs.mkdirSync(IMG, { recursive: true });
  let a = `<h2 id="sA-i">I. The app's pages</h2><p>Each page of the app at bharat-ephemeris-offline ${BEOH.h}, served from an export of the commit on 127.0.0.1:8790 and photographed in a 1280 × 860 window, the page's clock held at 2026-10-18 12:00 IST and run forward 3.3 seconds, and its random numbers drawn from a fixed seed, so that most runs give the same picture (three pages do not: shunyabheda.html prints the compute time it measures in the reader's browser, and the skies of panchang.html and museum.html move; their pictures differ from run to run, their text does not): its title, the modules it loads (its script tags), and the picture. The pages compute in the reader's browser; the pictures show the commit's code on the day this document was generated, not a stored result.</p>`;
  const SHOT_TIME = '2026-10-18T06:30:00Z';
  for (const [pg, anchor] of SHOTS) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 860 } }); const errors = []; page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 120)));
    await page.clock.install({ time: new Date(SHOT_TIME) });
    await page.addInitScript(() => { let x = 0x9e3779b9; Math.random = () => { x |= 0; x = (x + 0x6d2b79f5) | 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
    await page.goto(`http://127.0.0.1:8790/${pg}`, { waitUntil: 'networkidle', timeout: 60000 }).catch((e) => errors.push('load: ' + e.message.slice(0, 80)));
    await page.clock.runFor(2500);
    if (anchor) await page.evaluate((id) => { const el = document.getElementById(id); if (el) el.scrollIntoView(); }, anchor);
    await page.clock.runFor(800);
    const file = `app-${pg.replace('.html', '')}${anchor ? '-' + anchor : ''}.png`; await page.screenshot({ path: path.join(IMG, file) }); await page.close();
    const unent = (x) => x.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
    const src0 = PAGESRC[pg], title = unent(((src0.match(/<title>([^<]*)/) || [])[1] || '').trim()), desc = unent(((src0.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '').trim());
    const scripts = [...src0.matchAll(/<script[^>]+src=["']([^"']+)["']/g)].map((m) => m[1].replace(/^\.\//, ''));
    a += `<h3 id="sA-i-${pg.replace('.html', '')}${anchor ? '-' + anchor.toLowerCase() : ''}">${esc(pg)}${anchor ? ` · #${esc(anchor)}` : ''}</h3><p><b>${esc(title)}</b>${desc ? ` — “${esc(desc)}”` : ''}</p><p class="note">Loads ${scripts.length} scripts: ${esc(scripts.join(', ') || '—')}.${errors.length ? ` Errors in the page while photographed: ${esc(errors.join('; '))}.` : ' No script error while photographed.'}</p>
<figure style="break-inside:avoid;text-align:center"><img src="data:image/png;base64,${fs.readFileSync(path.join(IMG, file)).toString('base64')}" style="width:100%;border:0.5pt solid #b9a77f"><figcaption class="note">${esc(pg)}${anchor ? '#' + esc(anchor) : ''} at ${BEO.h}, photographed by gen-vedha.cjs</figcaption></figure>`;
    if (errors.length) find(`${pg}${anchor ? '#' + anchor : ''} at ${BEOH.h}: script errors while photographed: ${errors.join('; ')}.`);
  }
  await browser.close(); srv.close(); fs.rmSync(root, { recursive: true, force: true });
  parts['13-appendix-i.html'] = a;
}

module.exports = { parts, FIND };
if (require.main === module) appendixI().then(() => {
  for (const [f, h] of Object.entries(parts)) { fs.writeFileSync(path.join(OUT, f), f === '13-appendix-i.html' ? h : withhold(h)); console.log('wrote', f, h.length); }
  fs.writeFileSync(path.join(__dirname, 'gen-vedha.findings.json'), JSON.stringify({ commits: Object.fromEntries(INDEX.map((x) => [x.name, x.hd ? x.hd.h : "not on disk"])), findings: FIND }, null, 1) + '\n');
}).catch((e) => { console.error(e); process.exit(1); });
