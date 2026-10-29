// gen-front.cjs — Phase 6 of edition 2: the front page, the सार, §0.1 (editing history) and §1.4 (the Swiss↔Bharat glance)
// brought up to edition 2. Each of parts/00-front.html, 00b-saar.html, 00c-records.html and 01-intro.html is rebuilt from its
// edition-1 text in ed1-backup/ plus what this script adds, so a re-run gives the same file. The chapters added are read from
// the headings of parts/10b…10zf and 12–14 (written by gen-kala, gen-utsava, gen-muhurta, gen-jyotisha, gen-shastra, gen-vedha);
// the years of the edition's date come from the engine (ss-ahargana.js at sunrise in Ujjayinī); the commits from git.
// run: node gen-front.cjs
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');

const R = path.resolve(__dirname, '../..') + '/';
const HOME = '/Users/theunholyindianmagician/';
const OUT = path.join(__dirname, 'parts'), ED1 = path.join(__dirname, 'ed1-backup');
const git = (repo, ...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1 << 30 });
const MODULES = ['kala-dvara.js', 'panchanga.js', 'ss-ahargana.js'];
// the modules at their commit: loaded from the working tree when git reports them unmodified, else from an export of HEAD
const MOD = (() => { if (!git(R, 'status', '--porcelain', '--', ...MODULES).trim()) return R;
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'be-head-')), files = git(R, 'ls-tree', '--name-only', 'HEAD').split('\n').filter((f) => /\.(js|json|cjs|mjs)$/.test(f));
  execFileSync('sh', ['-c', `git -C "${R}" archive HEAD -- ${files.map((f) => `"${f}"`).join(' ')} | tar -x -C "${tmp}"`]); return tmp + '/'; })();
const K = require(MOD + 'kala-dvara.js'), P = require(MOD + 'panchanga.js'), SA = require(MOD + 'ss-ahargana.js');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const DATE = { calendar: 'gregorian', year: 2026, month: 10, day: 29 }, DATE_EN = '29 October 2026', DATE_HI = '29 अक्टूबर 2026', DATE_ROW = '29 Oct 2026';   // Khaṇḍa VII added (was 26 October)
const SITE = { latitude: 23.1765, deshantara: 0 };
const Y = SA.lunarYear(P.sunrise(K.kaliDayFromCivil(DATE), SITE), P);

// ── the codebases edition 2 read (as in gen-vedha.cjs), with the KAAL repository gen-shastra.cjs read ──
const CODEBASES = [['bharat-ephemeris-offline', R], ['Sūrya-Siddhānta Pūrṇāṅka', HOME + 'Projects/surya-siddhanta-purnanka-engine/'], ['vedic-ghadi', HOME + 'Projects/vedic-ghadi/'],
  ['sphuta', HOME + 'Projects/sphuta/'], ['bharatephemeris.com', HOME + 'Projects/bharat-ephemeris-web/'], ['mangalkaalyantra', HOME + 'Projects/mangalkaalyantra/'],
  ['jyotish-deep-report', HOME + 'Projects/jyotish-deep-report/'], ['Bhārat Sovereign Engine', HOME + 'Desktop/BHARAT-SOVEREIGN-ENGINE/'], ['kaal-sacred-discovery', HOME + 'Desktop/KAAL-Sacred-Discovery/']];
const HEADS = CODEBASES.map(([n, r]) => `${n} ${git(r, 'log', '-1', '--format=%h').trim()}`);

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

const put = (file, fn) => { const t0 = fs.readFileSync(path.join(ED1, file), 'utf8'), t1 = fn(t0); if (t1 === t0) throw new Error(`gen-front: nothing changed in ${file}`); fs.writeFileSync(path.join(OUT, file), t1); console.log('wrote', file, t1.length); };
const once = (t, a, b) => { if (t.split(a).length !== 2) throw new Error(`gen-front: anchor not found once: ${a.slice(0, 60)}`); return t.replace(a, b); };

// ── the front page ──
put('00-front.html', (t) => {
  const m = t.match(/<div class="meta">Edition of ([^(]+) \(([^)]+)\)<br>([\s\S]*?)<br>\s*([^<]*)<\/div>/); if (!m) throw new Error('gen-front: front meta not found');
  return once(t, m[0], `<div class="meta">Second edition, ${DATE_EN} (Kali ${Y.k}, Vikrama ${Y.vikramaGone}, Śaka ${Y.shakaGone}) · first edition ${m[1].trim()}<br>
    ${m[3].trim()}<br>
    edition 1 read: ${m[4].trim()}<br>
    Khaṇḍas II–${KH[KH.length - 1].roman} read: ${esc(HEADS.join(' · '))}</div>`);
});

// ── §0.1 editing history ──
put('00c-records.html', (t) => once(t, '  </tbody>\n</table>\n\n<h2 id="s0-2">',
  `    <tr><td>${DATE_ROW}</td><td>Second edition. Chapters 1–${FIRST - 1} stand as Khaṇḍa I (gaṇita, the ephemeris), with an opening page of their own; Khaṇḍas ${KH.map((k) => k.roman).join(', ')} are added (chapters ${FIRST}–${LAST}: ${KH.map((k) => esc(k.en.split(',')[0])).join('; ')}), with Appendices ${APP.map((a) => `${a.letter} (${esc(a.en.replace(/^The /, 'the '))})`).join(', ')}. Every number in the new chapters is produced by a generator (gen-kala, gen-utsava, gen-muhurta, gen-jyotisha, gen-shastra, gen-vedha) that calls the engines at the commits named in each table's caption; nothing in the engines was changed for this edition, and what did not agree or did not run is printed where it was found. All of it is <b>अतिरिक्त</b>.</td></tr>
  </tbody>
</table>

<h2 id="s0-2">`));

// ── §1.4 the glance ──
put('01-intro.html', (t) => {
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

<p><b>अनुसन्धान जारी है।</b>`;
  return once(t, '<p><b>अनुसन्धान जारी है।</b>', block);
});
// ── the opening page of Khaṇḍa I (chapters 1–13 of edition 1, unchanged) ──
{
  const SSED = git(R, 'show', 'HEAD:editions/surya-siddhanta-full-edition.html').split('\n'), BEO = git(R, 'log', '-1', '--format=%h').trim();
  const i = SSED.findIndex((l) => l.includes('id="v1-05"')); if (i < 0) throw new Error('gen-front: no SS verse 1-05');
  let j = i; while (!SSED[j].includes('<div class="sa">')) j++;
  const verse = SSED[j].replace(/^.*?<div class="sa">/, '').replace(/<\/div>.*$/, '').replace(/\s*<br\/?>\s*/g, '<br>');
  const meta = fs.readFileSync(path.join(ED1, '00-front.html'), 'utf8').match(/<div class="meta">Edition of ([^(]+) \([^)]+\)<br>[\s\S]*?<br>\s*([^<]*)<\/div>/);
  const ed1 = fs.readdirSync(OUT).filter((f) => /^(0[1-9]|10-)/.test(f)).sort().flatMap((f) => [...fs.readFileSync(path.join(OUT, f), 'utf8').matchAll(/<h1 id="s(\d+)"[^>]*>([\s\S]*?)<\/h1>/g)])
    .map((m) => ({ num: +m[1], en: strip(m[2].replace(/ · <span class="sa">[\s\S]*?<\/span>/, '')).replace(/^\d+\. /, '') })).sort((a, b) => a.num - b.num);
  const extra1 = [...fs.readFileSync(path.join(ED1, '01-intro.html'), 'utf8').matchAll(/<tr><td>—<\/td><td><b>अतिरिक्त<\/b>[^]*?<\/td><td>([^<]+)<\/td><\/tr>/g)].flatMap((m) => m[1].split(',').map((x) => x.trim())).sort((x, y) => parseFloat(x) - parseFloat(y));
  if (!extra1.length) throw new Error('gen-front: no अतिरिक्त rows in edition 1 §1.4');
  if (ed1.some((c, k) => c.num !== k + 1) || ed1.length !== FIRST - 1) throw new Error('gen-front: edition-1 chapters are not 1…' + (FIRST - 1));
  const h = `<section class="khanda"><h1 id="k1">Khaṇḍa I · Gaṇita, the ephemeris · <span class="sa">गणित</span></h1>
<div class="shastra"><div class="loc">Sūrya-Siddhānta 1.5 · editions/surya-siddhanta-full-edition.html:${j + 1} · ${BEO}</div><div class="v">${verse}</div><div class="t">“Your wish is known to me, and your austerity has pleased me: I shall give the knowledge that rests on time, the great course of the grahas.” Sūrya to Maya, the text's own account of what it teaches.</div></div>
<p>Chapters 1–${FIRST - 1} are the first edition of ${esc(meta[1].trim())}, kept as it was: ${ed1.map((c) => `${c.num} ${esc(c.en)}`).join('; ')}. They answer the general documentation of the Swiss Ephemeris chapter for chapter (§1.4): the places of the grahas and how each tier computes them; and they add what it does not have, marked <b>अतिरिक्त</b> (${extra1.join(', ')}). Their numbers are those of the repositories' certifications and measurement records at edition 1; they were not measured again for the second edition, and Khaṇḍas ${KH[0].roman}–${KH[KH.length - 1].roman} (chapters ${FIRST}–${LAST}) leave them as they are.</p>
<p>Edition 1 read: ${esc(meta[2].trim())}.</p>
</section>
`;
  fs.writeFileSync(path.join(OUT, '00d-khanda-1.html'), h); console.log('wrote 00d-khanda-1.html', h.length);
}
console.log(`chapters ${FIRST}–${LAST} (${CH.length}) in ${KH.length} khaṇḍas; appendices ${appRange}; Kali ${Y.k} Vikrama ${Y.vikramaGone} Śaka ${Y.shakaGone}`);
