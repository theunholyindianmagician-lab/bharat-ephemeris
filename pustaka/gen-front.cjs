// gen-front.cjs — Phase 6 of edition 2: the front page, the सार, §0.1 (editing history) and §1.4 (the Swiss↔Bharat glance)
// brought up to edition 2. Each of parts/00-front.html, 00b-saar.html, 00c-records.html and 01-intro.html is rebuilt from its
// edition-1 text in ed1-backup/ plus what this script adds, so a re-run gives the same file. The chapters added are read from
// the headings of parts/10b…10zf and 12–14 (written by gen-kala, gen-utsava, gen-muhurta, gen-jyotisha, gen-shastra, gen-vedha);
// the years of the edition's date come from the engine (ss-ahargana.js at sunrise in Ujjayinī); the commits from git.
// Edition 3 (14 November 2026) adds, on top of the edition-2 steps: the date and the codebases read, a row in §0.1, a paragraph in
// the सार, and the edition-1 sentence on the places (§1.6) brought to the owner's rulings on the meridian and the site (D13,
// 2026-11-01; 2026-11-13), all read from yantra/meridian.js. The edition-1 text is read from bharat-ephemeris-offline at its commit
// (docs/bharat-ephemeris-doc/ed1-backup, where it is kept); the text tier is the one engine's (yantra/patha).
// run: node gen-front.cjs
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');

const R = path.resolve(__dirname, '..') + '/yantra/patha/', MER = require('../yantra/meridian.js');
const BEOR = path.resolve(__dirname, '../../bharat-ephemeris-offline') + '/', ENGR = path.resolve(__dirname, '..') + '/';
const HOME = require('os').homedir() + '/';
const OUT = path.join(__dirname, 'parts');
const git = (repo, ...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1 << 30 });
const ed1Text = (file) => git(BEOR, 'show', `HEAD:docs/bharat-ephemeris-doc/ed1-backup/${file}`);   // the edition-1 text, at bharat-ephemeris-offline's commit
const MODULES = ['kala-dvara.js', 'panchanga.js', 'ss-ahargana.js'];
// the modules at their commit: loaded from the working tree when git reports them unmodified, else from an export of HEAD
const MOD = (() => { if (!git(R, 'status', '--porcelain', '--', ...MODULES).trim()) return R;
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'be-head-')), files = git(R, 'ls-tree', '--name-only', 'HEAD').split('\n').filter((f) => /\.(js|json|cjs|mjs)$/.test(f));
  execFileSync('sh', ['-c', `git -C "${R}" archive HEAD -- ${files.map((f) => `"${f}"`).join(' ')} | tar -x -C "${tmp}"`]); return tmp + '/'; })();
const K = require(MOD + 'kala-dvara.js'), P = require(MOD + 'panchanga.js'), SA = require(MOD + 'ss-ahargana.js');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const DATE = { calendar: 'gregorian', year: 2026, month: 10, day: 29 }, DATE_EN = '29 October 2026', DATE_HI = '29 अक्टूबर 2026', DATE_ROW = '29 Oct 2026';   // Khaṇḍa VII added (was 26 October)
const SITE = { latitude: MER.UJJAYINI_LAT_DEG, deshantara: 0 };   // the Mahākāleśvara jyotirliṅga, on the meridian
const Y = SA.lunarYear(P.sunrise(K.kaliDayFromCivil(DATE), SITE), P);
const DATE3 = { calendar: 'gregorian', year: 2026, month: 11, day: 14 }, DATE3_EN = '14 November 2026', DATE3_HI = '14 नवम्बर 2026', DATE3_ROW = '14 Nov 2026';
const Y3 = SA.lunarYear(P.sunrise(K.kaliDayFromCivil(DATE3), SITE), P);
const LAT4 = MER.UJJAYINI_LAT_DEG.toFixed(4), LON4 = MER.MERIDIAN_DEG.toFixed(4), REC4 = MER.RECORD_MERIDIAN_DEG.toFixed(4);

// ── the codebases edition 2 read (as in gen-vedha.cjs), with the KAAL repository gen-shastra.cjs read ──
const findP = (p) => [HOME + p, HOME + 'Projects/01_KHAGOLA_CORE_ENGINES/' + p.replace(/^Projects\//, ''), HOME + 'Projects/03_BHARAT_EPHEMERIS_WEB_APP/' + p.replace(/^Projects\//, '')].find((d) => fs.existsSync(d)) || (HOME + p);
const CODEBASES = [['bharat-ephemeris', ENGR], ['bharat-ephemeris-offline', BEOR], ['Sūrya-Siddhānta Pūrṇāṅka', findP('Projects/surya-siddhanta-purnanka-engine/')], ['vedic-ghadi', findP('Projects/vedic-ghadi/')],
  ['sphuta', findP('Projects/sphuta/')], ['bharatephemeris.com', findP('Projects/bharat-ephemeris-web/')], ['mangalkaalyantra', findP('Projects/mangalkaalyantra/')],
  ['jyotish-deep-report', findP('Projects/jyotish-deep-report/')], ['Bhārat Sovereign Engine', HOME + 'Desktop/BHARAT-SOVEREIGN-ENGINE/'], ['kaal-sacred-discovery', HOME + 'Desktop/KAAL-Sacred-Discovery/']];
const HEADS = CODEBASES.filter(([, r]) => fs.existsSync(r)).map(([n, r]) => `${n} ${git(r, 'log', '-1', '--format=%h').trim()}`);
const GONE = CODEBASES.filter(([, r]) => !fs.existsSync(r)).map(([n]) => n);

// ── the chapters of Khaṇḍas II–VI and the appendices, from their parts ──
const NEW = fs.readdirSync(OUT).filter((f) => /^(10[b-z]|1[234]-)/.test(f)).sort();
const strip = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();
const KH = [];
for (const f of NEW) {
  const t = fs.readFileSync(path.join(OUT, f), 'utf8');
  const m = t.match(/<h([12]) id="([^"]+)">([\s\S]*?)<\/h\1>/); if (!m) throw new Error(`gen-front: no heading in ${f}`);
  const sa = (m[3].match(/<span class="sa">([\s\S]*?)<\/span>/) || [])[1];
  const en = strip(m[3].replace(/ · <span class="sa">[\s\S]*?<\/span>/, ''));
  if (/^k\d$/.test(m[2])) KH.push({ id: m[2], en: en.replace(/^Khaṇḍa [IVX]+ · /, ''), roman: en.match(/^Khaṇḍa ([IVX]+)/)[1], sa: strip(sa || ''), ch: [] });
  else if (/^s\d+$/.test(m[2])) { const [, num, title] = en.match(/^(\d+)\. (.*)$/); KH[KH.length - 1].ch.push({ num: +num, en: title, sa: sa ? strip(sa) : null }); }
  else if (/^sA-[a-z]$/.test(m[2])) (KH.app = KH.app || []).push({ letter: en[0], en: en.replace(/^[A-Z]\. /, '') });
}
const CH = KH.flatMap((k) => k.ch), FIRST = CH[0].num, LAST = CH[CH.length - 1].num, APP = KH.app;
if (CH.some((c, i) => i && c.num !== CH[i - 1].num + 1)) throw new Error('gen-front: the chapter numbers are not consecutive');
const appRange = `${APP[0].letter}–${APP[APP.length - 1].letter}`;

const put = (file, fn) => { const t0 = ed1Text(file), t1 = fn(t0); if (t1 === t0) throw new Error(`gen-front: nothing changed in ${file}`); fs.writeFileSync(path.join(OUT, file), t1); console.log('wrote', file, t1.length); };
const once = (t, a, b) => { if (t.split(a).length !== 2) throw new Error(`gen-front: anchor not found once: ${a.slice(0, 60)}`); return t.replace(a, b); };

// ── the front page ──
put('00-front.html', (t) => {
  const m = t.match(/<div class="meta">Edition of ([^(]+) \(([^)]+)\)<br>([\s\S]*?)<br>\s*([^<]*)<\/div>/); if (!m) throw new Error('gen-front: front meta not found');
  return once(t, m[0], `<div class="meta">Third edition, ${DATE3_EN} (Kali ${Y3.k}, Vikrama ${Y3.vikramaGone}, Śaka ${Y3.shakaGone}) · second edition ${DATE_EN} · first edition ${m[1].trim()}<br>
    ${m[3].trim()}<br>
    edition 1 read: ${m[4].trim()}<br>
    edition 3 read: ${esc(HEADS.join(' · '))}${GONE.length ? ` (not on disk: ${esc(GONE.join(', '))})` : ''}</div>`);
});

// ── §0.1 editing history ──
put('00c-records.html', (t) => once(t, '  </tbody>\n</table>\n\n<h2 id="s0-2">',
  `    <tr><td>${DATE_ROW}</td><td>Second edition. Chapters 1–${FIRST - 1} stand as Khaṇḍa I (gaṇita, the ephemeris), with an opening page of their own; Khaṇḍas ${KH.map((k) => k.roman).join(', ')} are added (chapters ${FIRST}–${LAST}: ${KH.map((k) => esc(k.en.split(',')[0])).join('; ')}), with Appendices ${APP.map((a) => `${a.letter} (${esc(a.en.replace(/^The /, 'the '))})`).join(', ')}. Every number in the new chapters is produced by a generator (gen-kala, gen-utsava, gen-muhurta, gen-jyotisha, gen-shastra, gen-vedha) that calls the engines at the commits named in each table's caption; nothing in the engines was changed for this edition, and what did not agree or did not run is printed where it was found. All of it is <b>अतिरिक्त</b>.</td></tr>
    <tr><td>${DATE3_ROW}</td><td>Third edition. The default site and the meridian follow the owner's rulings: the meridian is ${LON4}° E, the Mahākāleśvara jyotirliṅga (D13, 1 November 2026), and the default site is the jyotirliṅga itself, ${LAT4}° N, ${LON4}° E (13 November 2026), both read from <span class="k">yantra/meridian.js</span>; the sealed measurement records keep the day they were measured on, ${REC4}° E (D13 rule A), and 23.1765° N, 75.7885° E is withdrawn as the default. The text tier and the Pūrṇāṅka modules are read from the one engine, bharat-ephemeris (SSP and bharat-ephemeris-offline joined on 30 October 2026), so the lattice is N = 30⁸ (D1) and the served frame is Citrā's mean place (D21, D21a). Every generated chapter is regenerated; what was read from sources no longer on disk is carried unchanged and marked so.</td></tr>
  </tbody>
</table>

<h2 id="s0-2">`));

// ── §1.4 the glance ──
put('01-intro.html', (t) => {
  t = once(t, '<li><b>Places.</b> The prime meridian of the text is Laṅkā–Ujjayinī, 75.7885° east of Greenwich in our code; the default observing site is Ujjayinī (23.1765° N, 75.7885° E).</li>',
    `<li><b>Places.</b> The prime meridian of the text is Laṅkā–Ujjayinī. The engine places it at ${LON4}° east of Greenwich, the Mahākāleśvara jyotirliṅga (owner's ruling D13, 1 November 2026), and the default observing site is the jyotirliṅga itself, ${LAT4}° N, ${LON4}° E (owner, 13 November 2026): <span class="k">yantra/meridian.js</span> MERIDIAN_DEG and UJJAYINI_LAT_DEG. The sealed measurement records keep the day count they were measured on, ${REC4}° E (D13 rule A). Edition 1 printed 75.7885° E as the meridian and 23.1765° N, 75.7885° E (a city geocoder point) as the site; both are withdrawn as defaults.</li>`);
  t = once(t, 'marks what Bharat Ephemeris has and the Swiss Ephemeris does not.</p>',
    `marks what Bharat Ephemeris has and the Swiss Ephemeris does not. Chapters 1–${FIRST - 1} are Khaṇḍa I; chapters ${FIRST}–${LAST} (Khaṇḍas ${KH[0].roman}–${KH[KH.length - 1].roman}) and Appendices ${appRange} are new in the second edition, and the Swiss Ephemeris has none of them.</p>`);
  const rows = KH.map((k) => `    <tr><td colspan="3"><b>Khaṇḍa ${k.roman} · ${esc(k.en)}</b>${k.sa ? ` · <span class="sa">${esc(k.sa)}</span>` : ''}</td></tr>\n` + k.ch.map((c) => `    <tr><td>—</td><td><b>अतिरिक्त</b>: ${esc(c.en)}${c.sa ? ` · <span class="sa">${esc(c.sa)}</span>` : ''}</td><td>${c.num}</td></tr>\n`).join('')).join('')
    + `    <tr><td>—</td><td><b>अतिरिक्त</b>: ${APP.map((a) => esc(a.en.replace(/^The /, 'the '))).join('; ')}</td><td>App. ${appRange}</td></tr>\n`;
  const m = t.match(/<h2 id="s1-4">[\s\S]*?(  <\/tbody>\n<\/table>)/); if (!m) throw new Error('gen-front: §1.4 table end not found');
  return t.replace(m[0], m[0].slice(0, -m[1].length) + rows + m[1]);
});

// ── the सार ──
put('00b-saar.html', (t) => {
  const li = KH.map((k) => `<li><b>खण्ड ${k.roman} · ${esc(k.sa)}</b> (अध्याय ${k.ch[0].num}–${k.ch[k.ch.length - 1].num}): ${k.ch.map((c) => esc(c.sa || c.en)).join('; ')}।</li>`).join('\n');
  const block = `<p><b>दूसरा संस्करण (${DATE_HI})।</b> अध्याय 1–${FIRST - 1} अब खण्ड I (गणित) हैं। उनके बाद ${KH.length} नए खण्ड जुड़े हैं: अध्याय ${FIRST}–${LAST}, यानी ${CH.length} अध्याय, और परिशिष्ट ${appRange}। इनमें से कुछ भी Swiss Ephemeris में नहीं है, इसलिए सब <b>अतिरिक्त</b> है:</p>
<ul>
${li}
<li><b>परिशिष्ट ${appRange}</b>: हर स्रोत-फ़ाइल की एक पंक्ति (H); कमिट से चलाकर खींचे गए ऐप के पृष्ठ (I); सत्रों के अभिलेख, जैसे काटे गए वैसे ही, बिना फिर से चलाए (J)।</li>
</ul>
<p>नए अध्यायों की हर संख्या इंजनों को उनके कमिट पर बुलाकर निकाली गई है, और हर तालिका के नीचे उसका स्रोत और कमिट लिखा है। इस संस्करण के लिए इंजनों में कुछ नहीं बदला गया। जहाँ इंजन आपस में असहमत थे, या कोई गणना नहीं चली, वह जहाँ मिला वहीं लिखा है, सुधारा नहीं गया।</p>

<p><b>तीसरा संस्करण (${DATE3_HI})।</b> स्थान और याम्योत्तर स्वामी के निर्णयों के अनुसार किए गए हैं: याम्योत्तर ${LON4}° पूर्व, महाकालेश्वर ज्योतिर्लिङ्ग (D13, 1 नवम्बर 2026), और मूल स्थान स्वयं ज्योतिर्लिङ्ग, ${LAT4}° उत्तर, ${LON4}° पूर्व (13 नवम्बर 2026)। मुहरबन्द मापन-अभिलेख अपना ${REC4}° वाला दिन रखते हैं (D13 नियम A)। पुराना 23.1765° उत्तर, 75.7885° पूर्व अब मूल स्थान नहीं है। पाठ-स्तर एक-यन्त्र bharat-ephemeris से पढ़ा गया है, इसलिए जालक N = 30⁸ (D1) है। हर निर्मित अध्याय फिर से चलाकर बनाया गया है; जो स्रोत अब डिस्क पर नहीं हैं, उनसे पढ़ा भाग जैसा था वैसा रखा गया है और यह लिखा गया है।</p>

<p><b>अनुसन्धान जारी है।</b>`;
  return once(t, '<p><b>अनुसन्धान जारी है।</b>', block);
});
// ── the opening page of Khaṇḍa I (chapters 1–13 of edition 1, unchanged) ──
{
  const SSED = git(R, 'show', 'HEAD:./editions/surya-siddhanta-full-edition.html').split('\n'), BEO = git(R, 'log', '-1', '--format=%h').trim();
  const i = SSED.findIndex((l) => l.includes('id="v1-05"')); if (i < 0) throw new Error('gen-front: no SS verse 1-05');
  let j = i; while (!SSED[j].includes('<div class="sa">')) j++;
  const verse = SSED[j].replace(/^.*?<div class="sa">/, '').replace(/<\/div>.*$/, '').replace(/\s*<br\/?>\s*/g, '<br>');
  const meta = ed1Text('00-front.html').match(/<div class="meta">Edition of ([^(]+) \([^)]+\)<br>[\s\S]*?<br>\s*([^<]*)<\/div>/);
  const ed1 = fs.readdirSync(OUT).filter((f) => /^(0[1-9]|10-)/.test(f)).sort().flatMap((f) => [...fs.readFileSync(path.join(OUT, f), 'utf8').matchAll(/<h1 id="s(\d+)"[^>]*>([\s\S]*?)<\/h1>/g)])
    .map((m) => ({ num: +m[1], en: strip(m[2].replace(/ · <span class="sa">[\s\S]*?<\/span>/, '')).replace(/^\d+\. /, '') })).sort((a, b) => a.num - b.num);
  const extra1 = [...ed1Text('01-intro.html').matchAll(/<tr><td>—<\/td><td><b>अतिरिक्त<\/b>[^]*?<\/td><td>([^<]+)<\/td><\/tr>/g)].flatMap((m) => m[1].split(',').map((x) => x.trim())).sort((x, y) => parseFloat(x) - parseFloat(y));
  if (!extra1.length) throw new Error('gen-front: no अतिरिक्त rows in edition 1 §1.4');
  if (ed1.some((c, k) => c.num !== k + 1) || ed1.length !== FIRST - 1) throw new Error('gen-front: edition-1 chapters are not 1…' + (FIRST - 1));
  const h = `<section class="khanda"><h1 id="k1">Khaṇḍa I · Gaṇita, the ephemeris · <span class="sa">गणित</span></h1>
<div class="shastra"><div class="loc">Sūrya-Siddhānta 1.5 · yantra/patha/editions/surya-siddhanta-full-edition.html:${j + 1} · ${BEO}</div><div class="v">${verse}</div><div class="t">“Your wish is known to me, and your austerity has pleased me: I shall give the knowledge that rests on time, the great course of the grahas.” Sūrya to Maya, the text's own account of what it teaches.</div></div>
<p>Chapters 1–${FIRST - 1} are the first edition of ${esc(meta[1].trim())}, kept as it was except where the owner's later rulings changed a stated value (edition 3: the meridian and the default site, §1.6 and the chapters that print them): ${ed1.map((c) => `${c.num} ${esc(c.en)}`).join('; ')}. They answer the general documentation of the Swiss Ephemeris chapter for chapter (§1.4): the places of the grahas and how each tier computes them; and they add what it does not have, marked <b>अतिरिक्त</b> (${extra1.join(', ')}). Their numbers are those of the repositories' certifications and measurement records at edition 1; they were not measured again for the second edition, and Khaṇḍas ${KH[0].roman}–${KH[KH.length - 1].roman} (chapters ${FIRST}–${LAST}) leave them as they are.</p>
<p>Edition 1 read: ${esc(meta[2].trim())}.</p>
</section>
`;
  fs.writeFileSync(path.join(OUT, '00d-khanda-1.html'), h); console.log('wrote 00d-khanda-1.html', h.length);
}
console.log(`chapters ${FIRST}–${LAST} (${CH.length}) in ${KH.length} khaṇḍas; appendices ${appRange}; Kali ${Y.k} Vikrama ${Y.vikramaGone} Śaka ${Y.shakaGone}`);
