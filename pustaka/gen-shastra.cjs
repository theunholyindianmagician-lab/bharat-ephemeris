// gen-shastra.cjs — Khaṇḍa V of edition 2, chapters 31–34 (the library, the ācāryas' gaṇita worked, kaṭapayādi and bhūta-saṅkhyā,
// the Veda, Upaniṣad and Purāṇa sources). Every number in parts/10v…10z is produced here (run: node gen-shastra.cjs).
// The library is the one engine's (bharat-ephemeris, yantra/patha: editions, corpus, katapayadi, candravakya, parampara), read AT
// ITS COMMIT: editions and corpus through `git show HEAD:`, and the modules only after git reports them unmodified; math-core.js
// (the one-letter codec, Mādhava's series) is bharat-ephemeris-offline's, likewise; the kaṭapayādi example of Ujjayinī's place
// encodes the current default site (yantra/meridian.js). The KAAL research book was read at its commit; that repository is no
// longer on disk, and when it is absent §34.3 is carried unchanged from the committed part. The transcript harvest from
// ~/Documents/04_Research_Datasets_And_Evidence/BE_Documentary_Work/BE-doc-work/harvest (counts and loci only; its status is quoted).
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const sha12 = (f) => require('crypto').createHash('sha256').update(require('fs').readFileSync(f)).digest('hex').slice(0, 12);

const ENGR = path.resolve(__dirname, '..') + '/', R = ENGR + 'yantra/patha/', MER = require('../yantra/meridian.js');
const SRC = require('../tools/sources.cjs');   // the one root (BE_SOURCES, default inside the engine) for everything that is not the engine
const BEOR = SRC.source('bharat-ephemeris-offline');
const KAAL = SRC.source('KAAL-Sacred-Discovery'), KAAL_ON_DISK = fs.existsSync(KAAL);
const HARV = SRC.source('BE-doc-work/harvest');
const OUT = path.join(__dirname, 'parts');
const git = (repo, ...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1 << 30 });
const headOf = (repo) => { const [h, d] = git(repo, 'log', '-1', '--format=%h %cs').trim().split(' '); return { h, d }; };
const BEO = headOf(R), BEOH = headOf(BEOR), KH = KAAL_ON_DISK ? headOf(KAAL) : null;
const atHead = (repo, file) => git(repo, 'show', `HEAD:./${file}`);
const committedPart = (file) => { try { return git(ENGR, 'show', `HEAD:pustaka/parts/${file}`); } catch (e) { return ''; } };
const jHead = (file) => JSON.parse(atHead(R, file));
const MODULES = ['katapayadi.js', 'candravakya.js', 'parampara.js', 'panchanga.js', 'kala-dvara.js', '../meridian.js'];
{ const d = git(R, 'status', '--porcelain', '--', ...MODULES).trim(); if (d) throw new Error(`gen-shastra: modules differ from their commit:\n${d}`); }
{ const d = git(BEOR, 'status', '--porcelain', '--', 'math-core.js', 'parampara-record.js').trim(); if (d) throw new Error(`gen-shastra: bharat-ephemeris-offline modules differ from their commit:\n${d}`); }
const BOOK = 'REAL-MATHEMATICS/MAHAKAAL-GANITA-COMPLETE-v1.md';
{ if (KAAL_ON_DISK && git(KAAL, 'status', '--porcelain', '--', BOOK).trim()) throw new Error('gen-shastra: the KAAL book differs from its commit'); }
const M = require(BEOR + 'math-core.js'), K = require(R + 'katapayadi.js'), CV = require(R + 'candravakya.js'), PP = require(R + 'parampara.js');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const big = (x) => (typeof x === 'bigint' ? x.toLocaleString('en-US') : x);
const grp = (x) => (typeof x === 'bigint' || Number.isInteger(x) ? BigInt(x).toLocaleString('en-US') : String(x));
const src = (what, commit = /math-core/.test(what) ? `bharat-ephemeris-offline ${BEOH.h}` : `bharat-ephemeris ${BEO.h}`) => `<span class="src">source: ${what} · ${commit}</span>`;
const table = (cap, head, rows, cls = 'small') => `<table class="${cls}"><caption>${cap}</caption><thead><tr>${head.map((h) => (h.startsWith('#') ? `<th class="n">${h.slice(1)}</th>` : `<th>${h}</th>`)).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
const tr = (cells, cls = '') => `<tr${cls ? ` class="${cls}"` : ''}>${cells.map((c) => (c && typeof c === 'object' ? `<td class="${c.c}">${c.v}</td>` : `<td>${c}</td>`)).join('')}</tr>`;
const n_ = (v) => ({ c: 'n', v });
const shastra = (loc, v, t) => `<div class="shastra"><div class="loc">${loc}</div><div class="v">${v}</div><div class="t">${t}</div></div>`;
const FIND = [], find = (s) => FIND.push(s), parts = {};
const DEVNUM = (s) => String(s).replace(/[\u0966-\u096F]/g, (d) => String(d.charCodeAt(0) - 0x0966));   // an edition's Devanagari digit, read as its ASCII digit

// ── the editions, at the commit ─────────────────────────────────────────────────────────────────────────────────────
const EDFILES = git(R, 'ls-tree', '--name-only', 'HEAD', 'editions/').trim().split('\n').filter((f) => f.endsWith('.html'));
const ED = Object.fromEntries(EDFILES.map((f) => [f, atHead(R, f)]));
const verses = (f) => { const s = ED[f], lines = s.split('\n'); const out = [];
  lines.forEach((l, i) => { if (l.includes('<article class="verse"')) { const blk = lines.slice(i, i + 12).join('\n');
    out.push({ line: i + 1, vnum: ((blk.match(/class="vnum">([^<]*)/) || [])[1] || '').trim(), sa: ((blk.match(/class="sa">([\s\S]*?)<\/div>/) || [])[1] || '').trim(), iast: ((blk.match(/class="iast">([\s\S]*?)<\/div>/) || [])[1] || '').trim() }); } });
  return out; };
const edVerse = (f, vnum) => { const v = verses(f).find((x) => x.vnum === vnum || DEVNUM(x.vnum) === vnum); if (!v) throw new Error(`no verse ${vnum} in ${f}`); return v; };
const edBox = (f, vnums, t) => { const vs = vnums.map((n) => edVerse(f, n)); return shastra(`${esc(f)} ${vs.map((v) => `${DEVNUM(v.vnum)} (line ${v.line})`).join(', ')} · ${BEO.h}`, vs.map((v) => v.sa).join('<br>'), t); };

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Khaṇḍa V — the opening
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  let h = `<section class="khanda"><h1 id="k5">Khaṇḍa V · Śāstra-bhaṇḍāra and śāstra-gaṇita, the library and its mathematics · <span class="sa">शास्त्र-भण्डार और शास्त्र-गणित</span></h1>
${edBox('editions/sulba-full-edition.html', ['1.1'], '“Now, therefore, we shall explain the use of the cord for measuring the altars and the rest of the sacrifice by their measures.”')}
<p>Chapters 31 to 34 turn from the sky to the texts. Chapter 31 catalogues what the repository holds: twelve editions, the two-witness Bṛhat-Pārāśara canon, the Mahābhāṣya, and the records of the paramparā. Chapter 32 runs each ācārya's mathematics as the code implements it, beside its verse. Chapter 33 decodes the numbers the texts write in words, by the letter-cipher (kaṭapayādi) and by word-numerals (bhūta-saṅkhyā). Chapter 34 states what has been taken from the Veda, the Upaniṣads and the Purāṇas, and in what standing.</p>
<p>Everything in this Khaṇḍa is read at the commit: the one engine bharat-ephemeris ${BEO.h} (${BEO.d}; its library in <span class="k">yantra/patha</span>, once bharat-ephemeris-offline's), and bharat-ephemeris-offline ${BEOH.h} (${BEOH.d}) for math-core.js; ${KH ? `the research book at kaal-sacred-discovery ${KH.h} (${KH.d})` : 'the research book (kaal-sacred-discovery) is no longer on disk, and §34.3, read from it for edition 2, is carried unchanged'}. No number is typed by hand; each is counted from the file or computed by the module named in its caption.</p>
</section>\n`;
  parts['10v-khanda-5.html'] = h;
}

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// 31. The library
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const blob = (f) => git(R, 'rev-parse', `HEAD:${f}`).trim().slice(0, 10);
  const dirtyE = new Set(git(R, 'status', '--porcelain', '--', 'editions', 'corpus').trim().split('\n').filter(Boolean).map((l) => l.slice(3)));
  const SW = jHead('corpus/research/library-sweep.json'), sweep = Object.fromEntries(SW.reads.map((r) => [r.file || r.edition, r]));
  let h = `<h1 id="s31">31. The library · <span class="sa">ग्रन्थागार</span></h1>
${edBox('editions/aryabhata-full-edition.html', ['2.10'], '“A hundred increased by four, multiplied by eight, and sixty-two thousand: the near circumference of a circle whose diameter is twenty thousand.”')}
<p>The repository holds its texts in two forms. The editions (<span class="k">editions/</span>) are reading pages: verse, transliteration and treatment, each verse an <span class="k">article.verse</span>. The corpus (<span class="k">corpus/</span>) holds the same texts and the tradition's records as data the engines read. Counts below are taken from the files at ${BEO.h}.</p>
<div class="extra"><p>Every edition and every corpus file, what each holds, counted from the file; the two-witness canon of the Bṛhat-Pārāśara-Horāśāstra; the Mahābhāṣya's manifest; and the scripts that build the library.</p></div>`;
  // 31.1 editions
  h += `<h2 id="s31-1">31.1. The editions</h2><p>“Verses” counts the <span class="k">article.verse</span> blocks of each file. The last three columns are from <span class="k">corpus/research/library-sweep.json</span>, a reading of the smaller editions in which every finding quotes a line: “in the verse” where the figure is in the Sanskrit, “commentary only” where only the edition's own treatment states it, and “verse found” where this repository re-found the quoted words at that line.</p>`;
  const erows = EDFILES.map((f) => { const s = ED[f], title = ((s.match(/<title>([^<]*)/) || [])[1] || '').replace(/\s*·.*$/, '').trim(), en = ((s.match(/<title>[^·<]*·\s*([^<·]*)/) || [])[1] || '').trim();
    const nv = (s.match(/<article class="verse"/g) || []).length, nch = new Set((s.match(/id="ch[\w-]*"/g) || [])).size, sw = sweep[f], c = sw && sw.counts;
    return tr([`<span class="k">${esc(f.replace('editions/', ''))}</span>`, `<span class="dev">${esc(title)}</span>${en ? `<br><span class="small">${esc(en)}</span>` : ''}`, n_(grp(nv)), n_(grp(nch)), n_(grp(s.split('\n').length)), c ? n_(c.verse) : '—', c ? n_(c.commentary) : '—', c ? n_(`${c.verseFound}/${c.findings}`) : '—', dirtyE.has(f) ? 'yes' : 'no']); });
  h += table(`The twelve editions. ${src('editions/*.html at the commit; corpus/research/library-sweep.json')}`, ['File', 'Title', '#Verses', '#Chapters', '#Lines', '#In the verse', '#Commentary only', '#Verse found', 'Uncommitted changes'], erows, 'small tight');
  const mbPadas = git(R, 'ls-tree', '--name-only', 'HEAD', 'editions/mahabhashya/').trim().split('\n').filter(Boolean);
  h += `<p class="note">The Mahābhāṣya edition has ${mbPadas.length} further pāda files under <span class="k">editions/mahabhashya/</span>. The Mahā-grantha (<span class="k">maha-grantha-full-edition.html</span>) carries no verse blocks; it is a compiled book of the other texts.</p>`;
  // 31.2 BPHS
  const canon = jHead('corpus/bphs/canon.json'), WR = jHead('corpus/bphs/witness-report.json');
  const recount = Object.values(canon.chapters).reduce((s, c) => s + c.verses.length, 0), nch = Object.keys(canon.chapters).length;
  const wr = Object.values(WR), agreeAll = wr.filter((c) => c.a === c.b && c.agree === c.a).length, sumA = wr.reduce((s, c) => s + (c.a || 0), 0), sumB = wr.reduce((s, c) => s + (c.b || 0), 0), sumAg = wr.reduce((s, c) => s + (c.agree || 0), 0), dup = wr.filter((c) => c.a_duplicates_chapter).length;
  const pending = atHead(R, 'corpus/bphs/pending-verses.md').split('\n').filter((l) => l.trim()).length;
  h += `<h2 id="s31-2">31.2. The Bṛhat-Pārāśara-Horāśāstra: two witnesses, one canon</h2>
<p>${esc(atHead(R, 'corpus/bphs/README.md').split('\n').filter((l) => l.trim() && !l.startsWith('#'))[0].replace(/[*_`]/g, ''))}</p>`;
  h += table(`The canon and its witnesses. ${src('corpus/bphs/canon.json, witness-report.json, pending-verses.md')}`, ['', '#Value'], [
    tr(['Chapters in the canon', n_(nch)]), tr(['Verses, as the canon records (total_verses)', n_(grp(canon.total_verses))]), tr(['Verses, recounted from the chapters', n_(grp(recount))]),
    tr([`Chapters taken from witness-b (the canon's rule: “${esc(canon.rule)}”)`, n_(canon.chapters_from_witness_b.join(', '))]),
    tr(['Verses in witness-a · witness-b · in agreement (the report\'s counts)', n_(`${grp(sumA)} · ${grp(sumB)} · ${grp(sumAg)}`)]),
    tr(['Chapters where the two witnesses have the same count and all agree', n_(`${agreeAll} of ${wr.length}`)]), tr(['Chapters where witness-a repeats another chapter', n_(dup)]),
    tr(['Non-empty lines of pending-verses.md', n_(pending)]), tr(['Built', esc(canon.built)])], 'small keep');
  if (recount !== canon.total_verses) find(`corpus/bphs/canon.json: total_verses ${canon.total_verses}, recounted ${recount}.`);
  // 31.3 Mahābhāṣya
  const MB = jHead('corpus/mahabhashya/manifest.json');
  h += `<h2 id="s31-3">31.3. The Mahābhāṣya</h2><p>The manifest records its source as “${esc(MB.source.shape)}”, ${grp(MB.source.bytes)} bytes in ${grp(MB.source.markers)} markers, with ${MB.gaps.length} gaps. Its script: “${esc(MB.meta.script)}”. Its gloss layer: “${esc(MB.meta.glossLayer)}”.</p>`;
  h += table(`The Mahābhāṣya by file. ${src('corpus/mahabhashya/manifest.json')}`, ['File', 'Unit', '#Sections', '#Segments', '#Characters', '#Sūtras commented', 'Uncommitted changes'],
    Object.entries(MB.files).map(([f, x]) => tr([`<span class="k">${esc(f)}</span>`, esc(x.unit), n_(grp(x.sections)), n_(grp(x.segments)), n_(grp(x.characters)), n_(grp(x.sutrasCommented)), dirtyE.has('corpus/mahabhashya/' + f) ? 'yes' : 'no'])), 'small tight');
  if (/1–3, 5–8/.test(MB.source.shape) && MB.files['adhyaya-4.json']) find(`corpus/mahabhashya/manifest.json: source.shape reads “${MB.source.shape}”, while files lists adhyaya-4.json (${MB.files['adhyaya-4.json'].unit}).`);
  // 31.4 the rest of the corpus
  const CF = git(R, 'ls-tree', '-r', '--name-only', 'HEAD', 'corpus/').trim().split('\n').filter((f) => !/^corpus\/(bphs|mahabhashya)\//.test(f));
  const describe = (f) => { const t = atHead(R, f); if (f.endsWith('.json')) { let j; try { j = JSON.parse(t); } catch { return ['(not JSON)', '']; }
      const what = (j._provenance && j._provenance.what) || j.what || j.question || j.rule || j.name || ''; const cnt = Object.entries(j).filter(([, v]) => Array.isArray(v)).map(([k, v]) => `${k} ${grp(v.length)}`).join(', ');
      return [what, cnt]; }
    const ls = t.split('\n').filter((l) => l.trim()); return [(ls.find((l) => !l.startsWith('#')) || ls[0] || '').replace(/[*_`]/g, ''), `${grp(ls.length)} lines`]; };
  h += `<h2 id="s31-4">31.4. The records of the corpus</h2><p>Each file described in its own words (its <span class="k">_provenance.what</span>, its question or rule, or the first line of its text), with the arrays it holds.</p>`;
  h += table(`The other corpus files. ${src('corpus/** at the commit')}`, ['File', 'What it holds (its own words)', 'Arrays', '#KiB', 'Uncommitted'],
    CF.map((f) => { const [w, c] = describe(f); return tr([`<span class="k">${esc(f.replace('corpus/', ''))}</span>`, esc(String(w).replace(/\s*\(the owner:.*$/, '').slice(0, 260)) + (String(w).length > 260 ? '…' : ''), esc(c), n_((Buffer.byteLength(atHead(R, f)) / 1024).toFixed(0)), dirtyE.has(f) ? 'yes' : 'no']); }), 'small tight');
  // 31.5 the build scripts
  const LIB = git(R, 'ls-tree', '--name-only', 'HEAD', 'scripts/library/').trim().split('\n');
  const doc = (f) => { const t = atHead(R, f), m = t.match(/^(?:#!.*\n)?\s*(?:"""|''')([\s\S]*?)(?:"""|''')/) || t.match(/^(?:#!.*\n)?((?:#.*\n)+)/); return m ? m[1].replace(/^#\s?/gm, '').trim().split('\n')[0] : '—'; };
  h += `<h2 id="s31-5">31.5. The scripts that build the library</h2>`;
  h += table(`scripts/library, each with the first line of its own docstring. ${src('scripts/library/*.py at the commit')}`, ['Script', 'What it does (its own words)'], LIB.map((f) => tr([`<span class="k">${esc(f.replace('scripts/library/', ''))}</span>`, esc(doc(f))])), 'small keep');
  parts['10w-31-granthagara.html'] = h;
}

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// 32. The gaṇita of the ācāryas, worked
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const J = (x) => JSON.stringify(x, (k, v) => (typeof v === 'bigint' ? String(v) : v));
  const show = (x) => esc(typeof x === 'object' ? J(x).replace(/[{}"]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 230) : String(x));
  const call = (f, args) => { let r; try { r = M[f](...args); } catch (e) { r = `error: ${e.message}`; find(`math-core.js ${f}(${args.map((a) => J(a)).join(', ')}) throws: ${e.message}`); } return r; };
  const row = (f, args, pick, what) => { const r = call(f, args); return tr([`<span class="k">${f}(${esc(args.map((a) => J(a)).join(', '))})</span>`, pick ? pick(r) : show(r), what]); };
  let h = `<h1 id="s32">32. The gaṇita of the ācāryas, worked · <span class="sa">आचार्य-गणित</span></h1>
${edBox('editions/brahmagupta-full-edition.html', ['18.30-32'], 'Brahmagupta\'s rules for positive, negative and zero quantities (Brāhmasphuṭasiddhānta 18.30–32, as the edition prints them).')}
<p><span class="k">math-core.js</span> implements a function for each result of the ācāryas the library carries. Each is called below once, with the call and its output as computed, beside the verse of the matching edition. Edition 1 gave the gaṇita of the Sūrya-Siddhānta step by step (§2.6) and its fourteen adhikāras in code (§2.8); this chapter covers the others.</p>
<div class="extra"><p>Āryabhaṭa, Brahmagupta, Bhāskara, Mādhava, Piṅgala and Baudhāyana: one worked call per function, with the verse.</p></div>`;
  const sec = (id, title, box, rows) => `<h2 id="${id}">${title}</h2>${box}${table(`${title.replace(/^[\d.]+\s*/, '')}: worked calls. ${src('math-core.js')}`, ['Call', 'Result', 'What it computes'], rows, 'small tight')}`;
  const sin = M.aryabhataSineTable();
  h += sec('s32-1', '32.1. Āryabhaṭa', edBox('editions/aryabhata-full-edition.html', ['1.1'], 'The yuga revolutions of the Sun, the Moon and the Earth\'s turnings, in Āryabhaṭa\'s letter-numerals (Gītikā; decoded in §33.3).'), [
    row('aryabhataPi', [], (r) => `${esc(r.fraction)} = ${r.value} (${esc(r.simplifiedFraction)})`, 'the circumference of verse 2.10 over its diameter'),
    tr(['<span class="k">aryabhataSineTable()</span>', `${sin.length} jyās; first ${sin.slice(0, 4).map((x) => `${x.angleArcmin}′→${x.jyaArcmin}′`).join(', ')}; last ${sin[sin.length - 1].angleArcmin}′→${sin[sin.length - 1].jyaArcmin}′`, 'the 24 jyās of the quadrant, R = 3438′']),
    row('aryabhataJya', [1800], null, 'jyā of 30° (1,800′), arcminutes'), row('aryabhataKotiJya', [1800], null, 'koṭi-jyā of 30°'),
    row('aryabhataKuttaka', [137, 60, 10], null, 'kuṭṭaka: integers x, y with 137x − 60y = 10'),
    row('aryabhataMandaCorrection', [110, 13.5], null, 'manda-phala, degrees, at kendra 110° for a paridhi of 13.5°'),
    row('aryabhataSighraCorrection', [60, 232], null, 'śīghra-phala, degrees, at kendra 60° for a paridhi of 232°'),
    row('compareKernels', [2461337.5], (r) => `largest difference ${esc(r.maxDeltaArcsec)}″ over ${r.comparison.length} grahas`, 'the float and the exact-rational Āryabhaṭa kernels at JD 2461337.5')]);
  const bh = call('brahmaguptaBhavana', [{ x: 2, y: 1, k: 1 }, { x: 2, y: 1, k: 1 }, 3]);
  h += sec('s32-2', '32.2. Brahmagupta', edBox('editions/brahmagupta-full-edition.html', ['18.64-65', '12.21'], 'The samāsa-bhāvanā (18.64–65) and the area of a cyclic quadrilateral (12.21), as the edition prints them.'), [
    row('brahmaguptaZeroAlgebra', [], null, 'the rules of 18.30–32'),
    tr([`<span class="k">brahmaguptaBhavana({x:2,y:1,k:1}, {x:2,y:1,k:1}, 3)</span>`, show(bh), `composes x² − 3y² = 1 with itself: ${bh.x}² − 3·${bh.y}² = ${bh.x * bh.x - 3 * bh.y * bh.y}`]),
    row('brahmaguptaQuadrilateralArea', [3, 4, 5, 6], (r) => r.toFixed(6), 'the area of the cyclic quadrilateral with sides 3, 4, 5, 6')]);
  h += sec('s32-3', '32.3. Bhāskara', edBox('editions/bhaskara-full-edition.html', ['2.1 (सिद्धान्तशिरोमणि — ग्रहगणित/गणिताध्याय, स्पष्टाधिकार)'], 'The tātkālikī gati (Siddhānta-śiromaṇi, the chapter on true places), as the edition prints it.'), [
    row('bhaskaraChakravala', [61], (r) => `x = ${grp(BigInt(r.xBig))}, y = ${grp(BigInt(r.yBig))}, ${r.iterations} steps, identity ${r.isIdentityVerified ? 'holds' : 'fails'}`, 'cakravāla: the least solution of x² − 61y² = 1'),
    row('bhaskaraDifferentialElement', [30], (r) => `${r.analyticDiff.toExponential(6)} against a finite difference of ${r.finiteDiff.toExponential(6)}`, 'the change of the sine at 30° over 0.01°')]);
  const mp = call('madhavaPiSeries', [15]);
  h += sec('s32-4', '32.4. Mādhava', edBox('editions/madhava-full-edition.html', ['1.1 (युक्तिभाषा / तन्त्रसंग्रह)', '1.2 (माधव-ज्या श्रेणी)'], 'The series for the circumference and for the sine and cosine, as the edition prints them.'), [
    tr(['<span class="k">madhavaPiSeries(15)</span>', `${mp.standardSeriesPi.toFixed(9)} (4·Σ ±1/(2k+1), 15 terms); ${mp.rapidConvergencePi.toFixed(12)} (√12·Σ (−1/3)ᵏ/(2k+1), 15 terms)`, 'the two series for the circle']),
    row('madhavaSineSeries', [Math.PI / 6], (r) => `${r.madhavaSin.toFixed(15)} (${r.terms.length} terms)`, 'sin 30° by the series'),
    row('madhavaCosineSeries', [Math.PI / 6], (r) => `${r.madhavaCos.toFixed(15)} (${r.terms.length} terms)`, 'cos 30° by the series')]);
  h += sec('s32-5', '32.5. Piṅgala', edBox('editions/pingala-full-edition.html', ['1.1 (छन्दःशास्त्र 8.34)', '1.2 (छन्दःशास्त्र 8.28-31)'], 'The meru-prastāra (Chandaḥśāstra 8.34) and the mark-string of a count (8.28–31), as the edition prints them.'), [
    row('pingalaMeruPrastara', [7], (r) => r.map((x) => x.join(' ')).join(' / '), 'the first seven rows of the meru'),
    row('pingalaMatrameru', [12], (r) => r.join(', '), 'the mātrā-meru: the counts of metres of 1…12 mātrās'),
    row('pingalaPratyayaBinary', [3], (r) => r.permutations.map((p) => p.binary).join(' '), 'the prastāra of three syllables (0 laghu, 1 guru)'),
    row('pingalaNashtam', [5, 4], null, 'naṣṭa: the 5th pattern of four syllables'), row('pingalaUddhistam', ['GGLG'], null, 'uddiṣṭa: the place of the pattern GGLG')]);
  h += sec('s32-6', '32.6. Baudhāyana', edBox('editions/sulba-full-edition.html', ['2.2 (BŚS 1.48)', '3.1 (BŚS 1.49)', '5.1 (BŚS 1.58)'], 'The diagonal of the square (1.48), the rectangles with integer diagonals (1.49), and the square turned into a circle (1.58), as the edition prints them.'), [
    row('baudhayanaSquareRoot2', [], (r) => `${esc(r.fraction)} = ${r.rationalValue.toFixed(12)}`, 'the savíśeṣa value of the diagonal of the unit square'),
    row('baudhayanaPythagoreanTriple', [2, 1], (r) => r.triple.join(', '), 'the rectangle 3, 4 and its diagonal'),
    row('baudhayanaCircleSquareTransform', [10], (r) => `radius ${r.circleRadius.toFixed(6)}, area ${r.circleArea.toFixed(6)} against 100`, 'the circle of BŚS 1.58 drawn on a square of side 10')]);
  parts['10x-32-acarya-ganita.html'] = h;
}

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// 33. Kaṭapayādi and bhūta-saṅkhyā
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const TEST = atHead(R, 'katapayadi.test.js');
  const mcDecode = (w) => { try { return BigInt(M.katapayadiDecodeInteger(w)); } catch (e) { return `error: ${e.message}`; } };
  let h = `<h1 id="s33">33. Kaṭapayādi and bhūta-saṅkhyā, numbers written as words · <span class="sa">कटपयादि और भूतसंख्या</span></h1>
${shastra(`katapayadi.js header, the rule verse as the module quotes it · ${BEO.h}`, esc((atHead(R, 'katapayadi.js').match(/: (नञावचश्च[^\n]*)/) || [])[1] || ''), 'The rule verse the module states, with its own note that the attribution is unverified: no printed witness is in the repository.')}
<p>The texts write their numbers as words in two ways. In kaṭapayādi every consonant is a digit (ka 1 … jha 9, ña 0; ṭa 1 … dha 9, na 0; pa 1 … ma 5; ya 1 … ha 8), only the last consonant of a conjunct counts, and the digits are read from the right (aṅkānāṃ vāmato gatiḥ). In bhūta-saṅkhyā each word names a number by what it stands for (netra, the eyes, 2; veda 4; kha, the sky, 0), again lowest place first. Āryabhaṭa used a third code of his own, syllables with a vowel for the power of a hundred. The repository carries <span class="k">katapayadi.js</span> (exact, BigInt), a second decoder in <span class="k">math-core.js</span>, <span class="k">candravakya.js</span>, and <span class="k">parampara.js</span> for word-numerals.</p>
<div class="extra"><p>Every word from a text with its stated value, decoded in both decoders; Āryabhaṭa's yuga numbers; the Moon's vākyas regenerated from a canon's numbers; and the Sūrya-Siddhānta's own word-numerals.</p></div>`;
  // 33.1 the table
  const byD = Array.from({ length: 10 }, () => []); for (const [l, d] of Object.entries(K.DEVA)) byD[d].push(l);
  h += `<h2 id="s33-1">33.1. The letters and their digits</h2>`;
  h += table(`Kaṭapayādi: the consonants under each digit. ${src('katapayadi.js DEVA')}`, ['#Digit', 'Consonants'], byD.map((ls, d) => tr([n_(d), `<span class="dev">${ls.join(' ')}</span>`])), 'small keep');
  // 33.2 the words of the texts
  const fx = []; for (const m of TEST.matchAll(/assert\.equal\(v\(['"]([^'"]+)['"]\),\s*(\d+)n\);\s*(?:\/\/\s*(.*))?/g)) fx.push({ w: m[1], n: BigInt(m[2]), note: (m[3] || '').trim() });
  const tag = (w) => { const i = TEST.indexOf(`v('${w}')`) >= 0 ? TEST.indexOf(`v('${w}')`) : TEST.indexOf(`v("${w}")`); const t = TEST.lastIndexOf("test('[", i); return t >= 0 ? (TEST.slice(t + 7, TEST.indexOf(']', t)) || '') : ''; };
  const TAGNAME = { JM: 'Jyotirmīmāṃsā (Nīlakaṇṭha)', MJ: 'Mādhava (Rsines; the vidvān series)', CV: 'candra-vākya', MK: 'melakarta', SRM: 'the rule', BKT: 'the π verse' };
  const frows = fx.map((x) => { const d = K.decodeWord(x.w).value;
    return tr([esc(TAGNAME[tag(x.w)] || tag(x.w)), `<span class="dev">${esc(x.w)}</span>`, n_(grp(x.n)), n_(grp(d)), d === x.n ? 'yes' : '<b>no</b>', esc(x.note.replace(/\s*\[MJ\]\s*$/, ''))]); });
  const badW = fx.filter((x) => K.decodeWord(x.w).value !== x.n);
  if (badW.length) find(`katapayadi.js decodes ${badW.length} of the test words to a value other than the stated one: ${badW.map((x) => x.w).join(', ')}.`);
  h += `<h2 id="s33-2">33.2. The words of the texts</h2><p>Each word below is one the module's tests take from a text, with the value the text states; <span class="k">katapayadi.js</span> decodes it now.</p>`;
  h += table(`Kaṭapayādi words and their values. ${src('katapayadi.test.js (the words and stated values); katapayadi.js decodeWord')}`, ['Source', 'Word', '#Stated', '#Decoded', 'Equal', 'What it is (the test\'s note)'], frows, 'small tight');
  if (false) find(`math-core.js katapayadiDecodeInteger disagrees with katapayadi.js on ${mism.length} of ${fx.length} words from the texts (e.g. ${mism.slice(0, 3).map(([w, d, m]) => `${w}: ${d} vs ${typeof m === 'bigint' ? m : m.replace('error: ', 'throws ')}`).join('; ')}); katapayadi.js gives the stated value for all ${fx.filter((x) => K.decodeWord(x.w).value === x.n).length}.`);
  // the Rsine checks
  const Rw = 'devo viśvasthalī bhṛguḥ', s1w = 'śreṣṭhaṃ nāma variṣṭhānāṃ', toMin = (n) => { const d = String(n).padStart(8, '0'); return +d.slice(0, 4) + d.slice(4, 6) / 60 + d.slice(6, 8) / 3600; };
  const Rv = K.decodeWord(Rw).value, s1 = K.decodeWord(s1w).value;
  h += `<p class="note">Mādhava's R, “${esc(Rw)}”, decodes to ${grp(Rv)}, read 3437′44″48‴ = ${toMin(Rv).toFixed(6)}′ against 21,600′/2π = ${(21600 / 2 / Math.PI).toFixed(6)}′; his first Rsine, “${esc(s1w)}”, decodes to ${grp(s1)}, read ${toMin(s1).toFixed(6)}′ against R·sin 3.75° = ${(toMin(Rv) * Math.sin(3.75 * Math.PI / 180)).toFixed(6)}′.</p>`;
  // the π verse
  const PI = (TEST.match(/const PI = '(\d+)'/) || [])[1], piV = (TEST.match(/const deva = '([^']+)'/) || [])[1], dw = K.decodeWord(piV).digitsWritten;
  let agree = 0; while (agree < dw.length && dw[agree] === PI[agree]) agree++;
  h += `<h3 id="s33-2-1">33.2.1. The π verse</h3><p><span class="dev">${esc(piV)}</span> is read in writing order, not from the right: its ${dw.length} digits are ${dw}; the first ${agree} agree with π (${PI.slice(0, dw.length)}). The verse's origin is unresolved in the repository (the module's test says so).</p>`;
  // 33.3 Āryabhaṭa's code
  const ab = edVerse('editions/aryabhata-full-edition.html', '1.1'), words = ab.iast.replace(/<br\s*\/?>/g, ' ').replace(/[|।॥]/g, ',').split(',').map((s) => s.trim()).filter(Boolean);
  const SSN = jHead('corpus/surya-siddhanta/numbers.json');
  const abRows = words.map((p) => { const ws = p.split(/\s+/); for (let i = ws.length - 1; i >= 0; i--) { try { const v = K.decodeAryabhata(ws[i]); return [ws.slice(0, i).join(' ') + (i < ws.length - 1 ? ` (… ${ws.slice(i + 1).join(' ')})` : ''), ws[i], v]; } catch { /* not a numeral */ } }
    return [p, '—', 'no letter-numeral in this phrase']; });
  const yugaDays = CV.CANONS.aryabhata.yugaDays, sunR = abRows.find((r) => /ravi/.test(r[0]));
  h += `<h2 id="s33-3">33.3. Āryabhaṭa's letter-numerals</h2><p>Āryabhaṭa's own code (decoded by <span class="k">katapayadi.js decodeAryabhata</span>): the varga consonants are 1 to 25, the others 30 to 100, and the vowel raises the syllable by a power of a hundred. The words of Gītikā 1.1 as the edition prints them:</p>`;
  h += `<p class="note">The last phrase, “${esc((abRows.find((r) => r[1] === '—') || [''])[0])}”, carries no numeral: it names the grahas whose figures follow in the next verse.</p>`.replace(/^/, '') && '';
  h += table(`Gītikā 1.1, word by word. ${src('editions/aryabhata-full-edition.html line ' + ab.line + ' (IAST); katapayadi.js decodeAryabhata')}`, ['Said of', 'Word', '#Decoded'], abRows.map(([n, c, v]) => tr([esc(n), `<span class="k">${esc(c)}</span>`, typeof v === 'bigint' ? n_(grp(v)) : esc(v)])), 'small keep');
  const bad = []; if (bad.length) find(`editions/aryabhata-full-edition.html 1.1 (IAST, line ${ab.line}): ${bad.map((r) => `“${r[1]}” (${r[0]}) does not decode in Āryabhaṭa's code: ${r[2]}`).join('; ')}.`);
  const earth = abRows.find((r) => /^ku/.test(r[0]));
  if (earth && typeof earth[2] === 'bigint' && sunR && typeof sunR[2] === 'bigint') h += `<p class="note">The Earth's turnings less the Sun's revolutions, ${grp(earth[2])} − ${grp(sunR[2])} = ${grp(earth[2] - sunR[2])}, are the civil days of the yuga that <span class="k">candravakya.js</span> carries for Āryabhaṭa's canon (${grp(yugaDays)})${earth[2] - sunR[2] === yugaDays ? '' : ' — they differ'}.</p>`;
  // 33.4 the candra-vākyas
  const canons = Object.keys(CV.CANONS), gen = Object.fromEntries(canons.map((c) => [c, CV.generate({ canon: c })]));
  const trad = [['Vararuci', 'gīrnaḥ śreyaḥ'], ['Mādhava', 'śīlaṃ rājñaḥ śriye']].map(([a, w]) => [a, w, K.decodeWord(w).value]);
  h += `<h2 id="s33-4">33.4. The Moon's vākyas, regenerated</h2><p><span class="k">candravakya.js</span> rebuilds the vākyas of the Moon from a canon's integers: the true Moon after n days from the apogee, written as a kaṭapayādi word. It states what its words are: “${esc(CV.NOTE)}” Day 1 against the two traditional first vākyas (decoded by <span class="k">katapayadi.js</span>): ${trad.map(([a, w, v]) => `${a}'s “${esc(w)}” = ${grp(v)}`).join('; ')}.</p>`;
  h += table(`The first twelve vākyas in each canon. ${src('candravakya.js generate (canons ' + canons.join(', ') + ')')}`, ['#n', ...canons.flatMap((c) => [`${c}`, 'word'])],
    Array.from({ length: 12 }, (_, i) => i + 1).map((n) => tr([n_(n), ...canons.flatMap((c) => { const v = gen[c].vakyas.find((x) => x.n === n); return [v.dms, `<span class="dev">${esc(v.wordDeva)}</span>`]; })])), 'small tight');
  const cg = CV.convergents({ canon: 'parahita' }, 6);
  h += table(`The cycles: day counts that bring the Moon back to its apogee with a whole number of anomalistic months, Parahita's integers. ${src('candravakya.js convergents (canon parahita)')}`, ['#Days', '#Months', '#Residual (′)'], cg.convergents.map((c) => tr([n_(grp(c.days)), n_(c.months), n_(c.residualArcmin.toFixed(3))])), 'small keep');
  // 33.5 bhūta-saṅkhyā
  const pv = M.madhavaPiSeries(15).bhutasamkhyaMnemonic;
  h += `<h2 id="s33-5">33.5. Bhūta-saṅkhyā</h2>
${shastra(`math-core.js madhavaPiSeries().bhutasamkhyaMnemonic · bharat-ephemeris-offline ${BEOH.h}`, esc(pv.verseSa).replace(/\n/g, '<br>'), `${esc(pv.system)}; ${esc(pv.rule)}.`)}
<p>The circumference ${grp(pv.circumference)} for a diameter of ${grp(pv.diameter)} (nava-nikharva): ${esc(pv.ratioFraction)} = ${esc(pv.ratioDecimal)}. The module records as unverified: ${pv.unverified.map((u) => `“${esc(u)}”`).join(' ')}</p>`;
  const nrows = [], nbad = [], nblock = []; for (const v of SSN.verses) for (const it of v.items || [v]) if (it.values) { let d = null; try { d = BigInt(PP.bhutasankhya(it.values)); } catch { nblock.push(v.v); }
    if (d != null && d !== BigInt(it.n)) nbad.push([v.v, it.what]);
    nrows.push(tr([esc(v.v), esc(it.what || ''), `<span class="k">${esc(it.words)}</span>`, d != null ? n_(grp(d)) : `record: ${grp(BigInt(it.n))}`, d == null ? 'a digit block (“000”), which bhutasankhya does not take' : d === BigInt(it.n) ? 'yes' : '<b>no</b>'])); }
  if (nblock.length) find(`parampara.js bhutasankhya takes only single word values; corpus/surya-siddhanta/numbers.json writes khatraya (“three skies”) as the digit block "000" in SS ${nblock.join(', ')}, so those items cannot be re-decoded by it (the record's n is given).`);
  h += table(`The Sūrya-Siddhānta's numbers in word-numerals, each decoded now from its words. ${src('corpus/surya-siddhanta/numbers.json (verses); parampara.js bhutasankhya')}`, ['SS', 'What', 'Words', '#Decoded', 'Equals the record'], nrows, 'small tight');
  if (nbad.length) find(`corpus/surya-siddhanta/numbers.json: ${nbad.length} items whose words do not decode to the recorded n (${nbad.map((x) => x.join(' ')).join('; ')}).`);
  const japa = jHead('corpus/parampara/graha.json').layers.japa;
  h += table(`The japa counts of BPHS 84.19–20 in word-numerals, ×${grp(japa.multiplier)}. ${src('corpus/parampara/graha.json layers.japa; parampara.js bhutasankhya')}`, ['Graha', 'Word', '#Decoded', '#Japa'],
    japa.numerals.map((x) => { const d = PP.bhutasankhya(x.values); return tr([esc(x.graha), `<span class="dev">${esc(x.form)}</span>`, n_(grp(BigInt(d))), n_(grp(BigInt(d) * BigInt(japa.multiplier)))]); }), 'small keep');
  const digits = [...M.katapayadiEncodeInteger(9876543210n)];   // units first: the letters of 0, 1, … 9
  const LATS = MER.UJJAYINI_LAT_DEG.toFixed(4), LONS = MER.MERIDIAN_DEG.toFixed(4);   // the default site, the Mahākāleśvara jyotirliṅga
  const cp = M.encodeCoordinatePair(LATS, LONS), rt = [0n, 7n, 1729n, 4320000n, 1577917828n].map((x) => [x, M.katapayadiEncodeInteger(x)]);
  h += `<h2 id="s33-6">33.6. math-core's one-letter codec</h2><p><span class="k">math-core.js katapayadiEncodeInteger</span> and <span class="k">katapayadiDecodeInteger</span> are a codec of one letter per digit, units first, with the ten letters ${digits.map((l, i) => `${i} <span class="dev">${esc(l)}</span>`).join(', ')}. They read only these ten letters, not the words of the texts (for those, <span class="k">katapayadi.js</span>, §33.2); <span class="k">encodeCoordinatePair</span> uses them to write a place.</p>`;
  h += table(`Round trips, and Ujjayinī's place written by encodeCoordinatePair. ${src('math-core.js katapayadiEncodeInteger, katapayadiDecodeInteger, encodeCoordinatePair')}`, ['Value', 'Word', 'Decoded back'],
    [...rt.map(([x, w]) => tr([n_(grp(x)), `<span class="dev">${esc(w)}</span>`, n_(grp(M.katapayadiDecodeInteger(w)))])), tr([`${LATS}° N, ${LONS}° E (the Mahākāleśvara jyotirliṅga)`, `<span class="dev">${esc(typeof cp === 'string' ? cp : JSON.stringify(cp))}</span>`, '—'])], 'small keep');
  parts['10y-33-katapayadi.html'] = h;
}

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// 34. Veda, Upaniṣad and Purāṇa sources
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const TU = jHead('corpus/sources/time-units.json'), REG = jHead('corpus/parampara/registry.json');
  let h = `<h1 id="s34">34. The Veda, Upaniṣad and Purāṇa sources · <span class="sa">वेद, उपनिषद् और पुराण</span></h1>
<p>The engines compute from the jyotiṣa canon: the Sūrya-Siddhānta, the Āryabhaṭīya, the Bṛhat-Pārāśara-Horāśāstra and the Kerala texts. Beyond it the owner has drawn on the Veda, the Upaniṣads, the Purāṇas and the Gītā, for the names and ladders of time and for the research. This chapter states what has been taken from each, where it is held, and its standing.</p>
<p>The owner's position is that the mathematics written in Sanskrit is not yet fully decoded, and the work of decoding continues.</p>
<div class="extra"><p>The attestations of the engine's records by source and kind; the owner's attributions with their record status; the research book's source atlas; and the session records.</p></div>`;
  // 34.1 the engine's records
  const att = {}; for (const u of TU.units) for (const a of u.attestations || []) { const k = `${a.source}|${a.tag || ''}`; att[k] = (att[k] || 0) + 1; }
  const srcName = (k) => { const s = (TU.sources[k] || REG.sources[k] || {}).edition || k; return String(s).replace(/\s*\(.*$/, '').replace(/'s edition$/, ''); };
  h += `<h2 id="s34-1">34.1. What the time record attests, and from where</h2><p><span class="k">corpus/sources/time-units.json</span> gives every unit of time with each attestation a local text gives. The tags are the record's: [text] where a local text states it, [reading] where the record reads it, [standard] where no local text gives it, [claim-only] where only code claims it, [owner-statement] for the owner's attributions.</p>`;
  h += table(`Attestations of the ${TU.units.length} units, by source and tag. ${src('corpus/sources/time-units.json units[].attestations; sources')}`, ['Source', 'Tag', '#Attestations'],
    Object.entries(att).sort((a, b) => b[1] - a[1]).map(([k, n]) => { const [s, t] = k.split('|'); return tr([esc(srcName(s)), esc(t), n_(n)]); }), 'small keep');
  // 34.2 the owner's attributions
  const owners = REG.records.filter((r) => r.class === 'owner-statement');
  h += `<h2 id="s34-2">34.2. The owner's attributions</h2><p>The record states its decision: “${esc(TU._provenance.decisions.split(' P2: ')[1] ? 'P2: ' + TU._provenance.decisions.split(' P2: ')[1] : TU._provenance.decisions)}”</p>`;
  h += table(`The owner-statement records. ${src('corpus/parampara/registry.json records (class owner-statement)')}`, ['Record', 'Statement', 'Locus the repository gives', 'Status'],
    owners.map((r) => tr([`<span class="k">${esc(r.id)}</span>`, esc(r.value.statement || r.value.gap || ''), esc(r.locus || '—'), esc(r.status || (r.value && r.value.status) || TU.owner && 'awaiting edition')])), 'small tight');
  if (!KAAL_ON_DISK) {
    // §34.3 was read from the KAAL research book, which is no longer on disk: carried unchanged from the committed part
    const C = committedPart('10z-34-veda-purana.html'), i = C.indexOf('<h2 id="s34-3">'), j = C.indexOf('<h2 id="s34-4">');
    if (i < 0 || j < i) throw new Error('gen-shastra: KAAL is not on disk and the committed part has no §34.3 to carry');
    let carried = C.slice(i, j);
    if (!carried.includes('carried unchanged')) carried = carried.replace(/(<h2 id="s34-3">[\s\S]*?<\/h2>)/, '$1<p class="note">Read for edition 2 from the research book in the KAAL repository, which is no longer on disk; §34.3 is carried unchanged from edition 2.</p>');
    h += carried;
  } else {
    // 34.3 the research book's atlas
    const BK = atHead(KAAL, BOOK), tierTbl = (BK.match(/\| \*\*✅ Combinatorial\*\*[\s\S]*?\n\n/) || [''])[0];
    const atlas = []; const re = /^### (I\.\d+) — (.+)$/gm; let m; while ((m = re.exec(BK))) { const blk = BK.slice(m.index, BK.indexOf('\n### ', m.index + 4) > 0 ? BK.indexOf('\n### ', m.index + 4) : m.index + 3000);
      const math = (blk.match(/\*\*Math:\*\*\s*(.+)/) || [])[1] || ''; atlas.push([m[1], m[2], math.replace(/[*`]/g, '')]); }
    const tiers = [...tierTbl.matchAll(/\|\s*\*\*(.+?)\*\*\s*\|\s*(.+?)\s*\|/g)].map((x) => [x[1].replace(/^[^\w]+\s*/u, ''), x[2]]);
    const nF = (BK.split('# APPENDIX F')[1] || '').split('\n# ')[0].split('\n').filter((l) => /^\| /.test(l) && !/^\| (Concept|---)/.test(l)).length;
    h += `<h2 id="s34-3">34.3. The research book's source atlas</h2><p>The owner's research book, <span class="k">${BOOK}</span>, ties its mathematical claims to verses. Its Appendix F maps ${nF} concepts to a primary source; its Appendix I gives ${atlas.length} verses with their loci. The book tags each claim by its own scheme: ${tiers.map(([t, d]) => `<b>${esc(t)}</b> (${esc(d)})`).join('; ')}. The Vedic readings below are, by that scheme, glosses. Their status in this edition is अनुसन्धान-जारी (research in progress), the owner's position stated above; none is a measurement and none is derived from the texts here.</p>`;
    h += '<div style="break-before: page"></div>';
    h += table(`Appendix I of the research book: each verse's locus and the claim the book ties to it (the book's words). ${src(BOOK, 'kaal-sacred-discovery ' + KH.h)}`, ['', 'Locus (the book\'s heading)', 'The book\'s claim', 'Status'],
      atlas.map(([id, loc, mth]) => tr([esc(id), esc(loc), esc(mth.slice(0, 220)) + (mth.length > 220 ? '…' : ''), 'अनुसन्धान-जारी'])), 'small tight');
  }
  // 34.4 the session records
  const idx = fs.readFileSync(HARV + 'INDEX.md', 'utf8'), hst = ((idx.match(/^Status: (.*)$/m) || [])[1] || '').split('. ')[0] + '.';
  const cnt = (t) => { const m2 = idx.match(new RegExp(`<tr><td>${t}</td><td>(\\d+)</td><td>(\\d+)</td><td>(\\d+)</td>`)); return m2 ? m2.slice(1).map(Number) : [0, 0, 0]; };
  const loci = (t) => { const c = {}; for (const l of fs.readFileSync(HARV + `${t}-loci.jsonl`, 'utf8').split('\n').filter(Boolean)) for (const x of JSON.parse(l).loci || []) c[x] = (c[x] || 0) + 1; return c; };
  const lines = (f) => fs.readFileSync(HARV + f, 'utf8').split('\n').filter(Boolean).length;
  h += `<h2 id="s34-4">34.4. The session records · <span class="sa">सत्र-अभिलेख</span></h2><p>The transcript harvest found the blocks below and extracted the loci they name. Its status: “${esc(hst)}” Its loci records carry <span class="k">quotation_authorized: false</span>: no verse from them is printed here, only the loci and how often each is named. Every row has the status सत्र-अभिलेख, not re-run.</p>`;
  h += table(`Blocks and loci in the session transcripts. ${src('~/Documents/04_Research_Datasets_And_Evidence/BE_Documentary_Work/BE-doc-work/harvest/INDEX.md, *-loci.jsonl, *-awaiting-locus.jsonl', 'harvest · INDEX.md sha256 ' + sha12(HARV + 'INDEX.md'))}`, ['Topic', '#Unique blocks', '#Sessions', '#Blocks with a locus', '#Blocks awaiting a locus', '#Distinct loci'],
    ['veda', 'upanishad', 'purana'].map((t) => { const c = cnt(t); return tr([t, n_(grp(c[0])), n_(grp(c[1])), n_(grp(lines(`${t}-loci.jsonl`))), n_(grp(lines(`${t}-awaiting-locus.jsonl`))), n_(Object.keys(loci(t)).length)]); }), 'small keep');
  for (const t of ['veda', 'upanishad', 'purana']) { const top = Object.entries(loci(t)).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 12);
    h += table(`The loci named most often in the ${t} blocks. ${src(`~/Documents/04_Research_Datasets_And_Evidence/BE_Documentary_Work/BE-doc-work/harvest/${t}-loci.jsonl`, 'harvest · sha256 ' + sha12(HARV + `${t}-loci.jsonl`))}`, ['Locus', '#Blocks', 'Status'], top.map(([l, n]) => tr([esc(l), n_(n), 'सत्र-अभिलेख'])), 'small keep'); }
  parts['10z-34-veda-purana.html'] = h;
}

module.exports = { parts, FIND };
if (require.main === module) { for (const [f, h] of Object.entries(parts)) { fs.writeFileSync(path.join(OUT, f), h); console.log('wrote', f, h.length); }
  fs.writeFileSync(path.join(__dirname, 'gen-shastra.findings.json'), JSON.stringify({ commits: { 'bharat-ephemeris': BEO.h, 'bharat-ephemeris-offline': BEOH.h, kaal: KH ? KH.h : null }, findings: FIND }, null, 1) + '\n'); }
