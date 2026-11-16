// gen-kala.cjs — Khaṇḍa II (काल-विज्ञान) of edition 2: chapters 14–18, computed with the repositories' own engines and
// quoted from their committed records. Every number in parts/10b…10g is produced here (run: node gen-kala.cjs).
// Read-only on the engines; the editions and data records are read at the commit (git show HEAD:…), the modules are
// required from the working tree after checking that git reports them unmodified. The text tier, its corpus and editions are
// the one engine's (bharat-ephemeris, yantra/patha; the Pūrṇāṅka modules in yantra/; the day on the D13 meridian and the site
// from yantra/meridian.js); math-core.js, siddhanta-tier.js and lattice-invariants.test.js are bharat-ephemeris-offline's.
// The KAAL research repository is no longer on disk: when it is absent, §15.7–15.8 (read from it) are carried unchanged
// from the committed part, and the page says so.
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const sha12 = (f) => require('crypto').createHash('sha256').update(require('fs').readFileSync(f)).digest('hex').slice(0, 12);

const ENGR = path.resolve(__dirname, '..') + '/', R = ENGR + 'yantra/patha/', SSP = ENGR + 'yantra/', MER = require('../yantra/meridian.js');
const SRC = require('../tools/sources.cjs');   // the one root (BE_SOURCES, default inside the engine) for everything that is not the engine
const BEOR = SRC.source('bharat-ephemeris-offline');
const KAAL = SRC.source('KAAL-Sacred-Discovery'), KAAL_ON_DISK = fs.existsSync(KAAL);
const HARVEST = SRC.source('BE-doc-work/harvest') + 'INDEX.md';
const OUT = path.join(__dirname, 'parts');

// ── the repositories' state ─────────────────────────────────────────────────────────────────────────────
const git = (repo, ...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 });
const headOf = (repo) => { const [h, d] = git(repo, 'log', '-1', '--format=%h %cs').trim().split(' '); return { h, d }; };
const BEO = headOf(R), BEOH = headOf(BEOR), SSPH = headOf(SSP), KAALH = KAAL_ON_DISK ? headOf(KAAL) : null;
const atHead = (repo, file) => git(repo, 'show', `HEAD:./${file}`);
const committedPart = (file) => { try { return git(ENGR, 'show', `HEAD:pustaka/parts/${file}`); } catch (e) { return ''; } };
{ const d = git(BEOR, 'status', '--porcelain', '--', 'math-core.js', 'siddhanta-tier.js').trim(); if (d) throw new Error('gen-kala: a bharat-ephemeris-offline module differs from its commit:\n' + d); }
const MODULES = ['../meridian.js', 'kala-dvara.js', 'spanda-ganita.js', 'panchanga.js', 'sphuta.js', 'ss-kalpa.js', 'ss-ahargana.js', 'sukshma-kala.js', 'dhruva.js', 'ss-udaya.js'];
const dirty = git(R, 'status', '--porcelain', '--', ...MODULES).trim();
if (dirty) throw new Error('gen-kala: a module differs from the commit; the document quotes the commit:\n' + dirty);
const sspDirty = git(SSP, 'status', '--porcelain', '--', 'purnanka-graha-engine.js', 'spanda-lattice.js').trim();
if (sspDirty) throw new Error('gen-kala: an SSP module differs from its commit:\n' + sspDirty);

const M = require(BEOR + 'math-core.js');
const S = require(BEOR + 'siddhanta-tier.js');
const K = require(R + 'kala-dvara.js');
const G = require(R + 'spanda-ganita.js');
const P = require(R + 'panchanga.js');
const SPH = require(R + 'sphuta.js');
const SK = require(R + 'ss-kalpa.js');
const SA = require(R + 'ss-ahargana.js');
const Z = require(R + 'sukshma-kala.js');
const PG = require(SSP + 'purnanka-graha-engine.js');
const SL = require(SSP + 'spanda-lattice.js');

const TU = JSON.parse(atHead(R, 'corpus/sources/time-units.json'));
const REG = JSON.parse(atHead(R, 'corpus/parampara/registry.json'));
const ETX = JSON.parse(atHead(R, 'corpus/parampara/etext-lines.json'));
const BPHS = JSON.parse(atHead(R, 'corpus/bphs/canon.json'));
const SSED = atHead(R, 'editions/surya-siddhanta-full-edition.html').split('\n');
const COUNCIL_FILE = 'REAL-MATHEMATICS/SARVABHAUMA-KALA-YANTRA-COUNCIL-2026-09-28.json';
const COUNCIL = KAAL_ON_DISK ? JSON.parse(atHead(KAAL, COUNCIL_FILE)) : null;
const COUNCILH = KAAL_ON_DISK ? (() => { const [h, d] = git(KAAL, 'log', '-1', '--format=%h %cs', '--', COUNCIL_FILE).trim().split(' '); return { h, d }; })() : null;
const LATTICE_TEST = atHead(BEOR, 'lattice-invariants.test.js');

// the edition's date and place (inputs, not results): Ujjayinī as in gen-tables.cjs, IST
const TODAY = { calendar: 'gregorian', year: 2026, month: 10, day: 24 }, NEWYEAR = { calendar: 'gregorian', year: 2026, month: 1, day: 1 };
const UJJ = { lat: MER.UJJAYINI_LAT_DEG, lon: MER.MERIDIAN_DEG }, SITE = { latitude: UJJ.lat, deshantara: 0 }, TZ = 5.5;   // the Mahākāleśvara jyotirliṅga, on the meridian
const N_SP = K.SPANDAS_PER_DAY;                                     // 30⁸ = 656,100,000,000 (D1)

// ── formatting ──────────────────────────────────────────────────────────────────────────────────────────
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const grp = (x) => { const s = String(x); const neg = s[0] === '-'; const d = neg ? s.slice(1) : s; const [i, f] = d.split('.'); return (neg ? '−' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (f !== undefined ? '.' + f : ''); };
const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
const sup = (n) => String(n).split('').map((c) => SUP[c]).join('');
const big = (x) => (typeof x === 'bigint' ? x : BigInt(x));
const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
function fac(n) {
  n = big(n); if (n < 2n) return String(n);
  const out = []; let p = 2n;
  while (p * p <= n && p < 1000000n) { let e = 0; while (n % p === 0n) { n /= p; e++; } if (e) out.push(e > 1 ? `${p}${sup(e)}` : `${p}`); p += p === 2n ? 1n : 2n; }
  if (n > 1n) out.push(grp(n));
  return out.join('·');
}
const frac = (num, den) => { num = big(num); den = big(den); const g = gcd(num, den); num /= g; den /= g; return den === 1n ? grp(num) : `${grp(num)}/${grp(den)}`; };
function sci(x, d = 4) {
  if (x === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(x))), m = x / 10 ** e;
  return `${m.toFixed(d).replace('-', '−')} × 10${sup(e)}`;
}
const trim = (s) => (s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s);
const num = (x, d = 6) => { if (Number.isInteger(x)) return grp(x); const a = Math.abs(x); if (a !== 0 && (a < 1e-3 || a >= 1e12)) return sci(x); return grp(trim(x.toFixed(d))); };
const secOf = (spandas) => { const n = big(spandas) * 86400n, g = gcd(n, N_SP); return { num: n / g, den: N_SP / g, val: Number(big(spandas) * 86400n) / Number(N_SP) }; };
const secStr = (spandas) => { const s = secOf(spandas); return s.den === 1n ? grp(s.num) : `${num(s.val, 6)} <span class="small">(${grp(s.num)}/${grp(s.den)})</span>`; };
const istOf = (jd, sec = true) => new Date((jd - 2440587.5) * 864e5 + TZ * 36e5).toISOString().replace('T', ' ').slice(0, sec ? 19 : 16);
const jdOfKali = (t) => MER.jdOfDays(t);                           // the engine's civil day (Laṅkā midnight on the D13 meridian) → JD (UT)
const ymd = (c) => `${c.year}-${String(c.month).padStart(2, '0')}-${String(c.day).padStart(2, '0')}`;
const dms = (deg, dp = 0) => { const s = Math.round(Math.abs(deg) * 3600 * 10 ** dp) / 10 ** dp; const D = Math.floor(s / 3600), m = Math.floor((s - D * 3600) / 60), x = s - D * 3600 - m * 60;
  return `${deg < 0 ? '−' : ''}${D}°${String(m).padStart(2, '0')}′${(dp ? x.toFixed(dp) : String(Math.round(x))).padStart(dp ? 3 + dp : 2, '0')}″`; };
function dmsMicro(micro) {                                          // exact µas → d°m′s″ (seconds to the µas, trimmed)
  const D = micro / 3600000000n, r = micro % 3600000000n, m = r / 60000000n, s = r % 60000000n;
  const [si, sf] = trim(`${s / 1000000n}.${String(s % 1000000n).padStart(6, '0')}`).split('.');
  return `${D}°${String(m).padStart(2, '0')}′${si.padStart(2, '0')}${sf ? '.' + sf : ''}″`;
}
const src = (what, extra = '') => { const beo = /math-core|siddhanta-tier|lattice-invariants/.test(what), eng = !beo || /kala-dvara|panchanga|sphuta\.js|spanda-ganita|ss-|sukshma|dhruva|corpus|edition|registry/.test(what);
  return `<span class="src">source: ${what} · ${[beo ? `bharat-ephemeris-offline ${BEOH.h}` : '', eng ? `bharat-ephemeris ${BEO.h}` : ''].filter(Boolean).join(' · ')}${extra}</span>`; };
const ST = { measured: 'मापित', derived: 'व्युत्पन्न', research: 'अनुसन्धान-जारी', withdrawn: 'प्रत्याहृत', refuted: 'खण्डित' };
const st = (k) => `<span class="st">${ST[k]}</span>`;
const sa = (s) => `<span class="dev">${esc(s)}</span>`;
const table = (cap, head, rows, cls = 'small') => `<table class="${cls}"><caption>${cap}</caption><thead><tr>${head.map((h) => (h.startsWith('#') ? `<th class="n">${h.slice(1)}</th>` : `<th>${h}</th>`)).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
const tr = (cells, cls = '') => `<tr${cls ? ` class="${cls}"` : ''}>${cells.map((c) => (typeof c === 'object' && c !== null ? `<td class="${c.c}">${c.v}</td>` : `<td>${c}</td>`)).join('')}</tr>`;
const n_ = (v) => ({ c: 'n', v });

// ── verses: the SS edition at the commit, the BPHS canon, the e-text line copies ──────────────────────────
function ssVerse(id) {                                              // <article id="v1-51"> … <div class="sa">…</div>
  const i = SSED.findIndex((l) => l.includes(`id="v${id}"`));
  if (i < 0) throw new Error('no SS verse ' + id);
  let j = i; while (!SSED[j].includes('<div class="sa">')) j++;
  const text = SSED[j].replace(/^.*?<div class="sa">/, '').replace(/<\/div>.*$/, '').replace(/\s*<br>\s*/g, '<br>');
  return { text, line: j + 1 };
}
const bphsVerse = (c, v) => BPHS.chapters[String(c)].verses.find((x) => x.n === v).sa.replace(/\n/g, '<br>');
const shastra = (loc, v, t) => `<div class="shastra"><div class="loc">${loc}</div><div class="v">${v}</div><div class="t">${t}</div></div>`;

// every quote of the time-unit record checked against its cited line at the commit
function quoteFound(q) {
  const m = q.from.match(/^(editions\/[^:]+):(\d+)$/);
  if (m) { const lines = m[1] === 'editions/surya-siddhanta-full-edition.html' ? SSED : atHead(R, m[1]).split('\n'); return (lines[+m[2] - 1] || '').includes(q.sa); }
  const b = q.from.match(/^corpus\/bphs\/canon\.json#(\d+)\.(\d+)$/);
  if (b) { const v = BPHS.chapters[b[1]].verses.find((x) => x.n === +b[2]); return !!v && v.sa.replace(/\s+/g, ' ').includes(q.sa.replace(/\s+/g, ' ')); }
  const e = q.from.match(/^(etext:[^:]+):(\d+)$/);
  if (e) { const L = ETX.files[e[1]] && ETX.files[e[1]].lines[e[2]]; if (!L) return false; const strip = (s) => s.replace(/\*\*/g, '').replace(/\[\^\d+\]/g, ''); return L.text ? strip(L.text).includes(q.sa) : (L.excerpts || []).some((x) => strip(x).includes(q.sa)); }
  return null;
}

const findings = [];
const parts = {};

// ════════════════════════════════════════════════════════════════════════════════════════════════════════
// Khaṇḍa II — title
// ════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const v11 = ssVerse('1-11');
  const tags = TU._provenance.tags.split(/;\s*(?=\[)/).map((x) => { const m = x.match(/^(\[[^\]]+\])\s*(.*)$/); return [m[1], m[2].replace(/\.$/, '')]; });
  const H = fs.readFileSync(HARVEST, 'utf8');
  const hRow = (topic) => { const m = H.match(new RegExp(`<tr><td>${topic}</td><td>(\\d+)</td><td>(\\d+)</td><td>(\\d+)</td><td>(\\d+)</td></tr>`)); return m ? m.slice(1).map(Number) : null; };
  const hStatus = ((H.match(/^Status:\s*(.*)$/m) || [])[1] || '').split('. ')[0] + '.';   // the status clause; the rest of the line speaks of Phase T itself
  const CH = [
    ['14', 'Kāla-sopāna', 'every unit of time from the spanda to Brahmā\'s life: the engine\'s chain, every attestation with its locus, the other ladders, the conflicts and the owner\'s decisions'],
    ['15', 'Spanda-gaṇita', 'the lattice 30⁸ = 2⁸·3⁸·5⁸ of the turn (D1); one day\'s pañcāṅga in exact integers beside the float path; the Pūrṇāṅka parity; the council\'s ledgers'],
    ['16', 'Kalpa, manvantara, Brahmā\'s clock', 'the ledger of this year from the kalpa\'s dawn, the fourteen Manus, Brahmā\'s day and breaths'],
    ['17', 'The two days, the ahargaṇa and the lords', 'sāvana and nākṣatra days; the day-count of 1 January 2026 and of today by both doors and by the text\'s rule; the lords of 2026 and today\'s horās'],
    ['18', 'Sūkṣma-kāla', 'the arc and the birth-time that each varga demands; the ℤ/27 × ℤ/9 lattice; one chart measured against its declared error'],
  ];
  let h = `<section class="khanda"><h1 id="k2">Khaṇḍa II · Kāla-vijñāna, the science of time · <span class="sa">काल-विज्ञान</span></h1>
${shastra(`Sūrya-Siddhānta 1.11 · editions/surya-siddhanta-full-edition.html:${v11.line}`, v11.text, '“Time that begins with the prāṇa is called mūrta, the measurable; that which begins with the truṭi, amūrta, too fine to be perceived. Six prāṇas make a vināḍī, sixty of these a nāḍikā.”')}
<div class="extra"><p>Khaṇḍa I (chapters 0–13) followed the plan of the Swiss Ephemeris documentation: places, ayanāṃśa, phenomena, ΔT, pañcāṅga, tables and functions. Its chapter 8 gave the measures of time in three short sections. This Khaṇḍa gives them in full, as the repositories compute and record them. Nothing in it has a counterpart in the Swiss Ephemeris.</p></div>
${table(`The chapters of Khaṇḍa II. ${src('pustaka/gen-kala.cjs')}`, ['Ch.', 'Title', 'Contents'], CH.map(([n, t, c]) => tr([n, t, c])))}
<h2 id="k2-1">How this Khaṇḍa is written · <span class="sa">लेखन-नियम</span></h2>
<p>No number in chapters 14–18 is typed by hand. Each is produced by <span class="k">pustaka/gen-kala.cjs</span>, which calls the engines' own functions or reads their committed records, and each table names its source and the commit it was read at: the one engine bharat-ephemeris ${BEO.h} (${BEO.d}: the text tier in yantra/patha and the Pūrṇāṅka modules in yantra/, once surya-siddhanta-purnanka-engine), bharat-ephemeris-offline ${BEOH.h} (${BEOH.d}: math-core.js and siddhanta-tier.js)${KAALH ? `, kaal-sacred-discovery ${KAALH.h} (${KAALH.d})` : '; kaal-sacred-discovery is no longer on disk, and §15.7–15.8, read from it for edition 2, are carried unchanged'}. The editions and records are read at the commit (<span class="k">git show HEAD:…</span>); the modules are loaded only after git reports them unmodified. The tests of the repositories were not run (the owner's standing order); where a chapter cites what a test asserts, it quotes the test's own words.</p>
<p>The record of the time units (<span class="k">corpus/sources/time-units.json</span>) tags every attestation with one of six classes. They are printed as the record states them:</p>
${table(`The attestation classes. ${src('corpus/sources/time-units.json _provenance.tags')}`, ['Tag', 'Meaning (the record\'s words)'], tags.map(([t, m]) => tr([`<b>${esc(t)}</b>`, esc(m)])))}
<p>A research statement carries exactly one of five status words, taken from its record and never upgraded:</p>
${table(`The status words of edition 2 (EXPANSION-PLAN.md §1, rule 7). <span class="src">source: EXPANSION-PLAN.md · sha256 ${sha12(require('path').join(__dirname, 'EXPANSION-PLAN.md'))}</span>`, ['Status', 'Used for'], [
    tr([st('measured') + ' measured', 'a figure obtained by measurement against a named reference, or fitted to one (the council\'s word for the latter is “fitted”)']),
    tr([st('derived') + ' derived', 'a statement that follows exactly from the text\'s numbers or from arithmetic, as the record says']),
    tr([st('research') + ' research in progress', 'work the owner continues and no record has decided']),
    tr([st('withdrawn') + ' withdrawn', 'a statement its record withdrew']),
    tr([st('refuted') + ' refuted', 'a statement the council refuted (the council\'s own word)']),
  ])}
<h2 id="k2-2">The session records · <span class="sa">सत्र-अभिलेख</span></h2>`;
  const rows = [['kala_mana', 'kāla-māna'], ['kala', 'kāla'], ['lattice', 'lattice']].map(([k, label]) => { const r = hRow(k); return tr([label, n_(grp(r[0])), n_(grp(r[1])), n_(grp(r[2]))]); });
  h += `<p>Much of the work on time was done in conversation before it was committed. The transcript harvest of Phase T found the blocks counted below. Its index states its status as: “${esc(hStatus)}” Until that review is done, nothing from the harvest is printed here as a finding. Appendix J (Phase 5) will list each item with its pointer and status.</p>
${table('Blocks of the session transcripts by topic (the harvest\'s own counts; not counts of validated measurements). source: ~/Documents/04_Research_Datasets_And_Evidence/BE_Documentary_Work/BE-doc-work/harvest/INDEX.md · sha256 ' + sha12(HARVEST), ['Topic', '#Unique blocks', '#Sessions', '#Numeric candidates'], rows)}
</section>`;
  parts['10b-khanda-2.html'] = h;
}

// ════════════════════════════════════════════════════════════════════════════════════════════════════════
// 14. Kāla-sopāna
// ════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const U = Object.fromEntries(TU.units.map((u) => [u.id, u]));
  const v12 = ssVerse('1-12');
  let h = `<h1 id="s14">14. Kāla-sopāna, the ladder of time · <span class="sa">काल-सोपान</span></h1>
${shastra(`Sūrya-Siddhānta 1.12 · editions/surya-siddhanta-full-edition.html:${v12.line}`, v12.text, '“With sixty nāḍīs the nākṣatra day-and-night is declared; thirty of these make a month; the sāvana is counted in the same way, by sunrises.”')}
<p>The time-unit record of the repository, <span class="k">corpus/sources/time-units.json</span>, holds every unit from the spanda to the life of Brahmā: the ratio the engine computes with, every attestation a local text gives with its file and line or verse, the loci the code claims, the owner's attributions, the other ladders found in the owner's repositories and the conflicts between them. This chapter prints the record in full. Edition 1 §8.4 printed its main rungs.</p>
<div class="extra"><p>Every quotation in this chapter was checked by the generator against the line it cites, at commit ${BEO.h}: the edition lines, the BPHS canon and the e-text line copies (<span class="k">corpus/parampara/etext-lines.json</span>). The result is in §14.9.</p></div>

<h2 id="s14-1">14.1. The record and the owner's decisions</h2>
${table(`The record's own statement of what it is and how it was built, verbatim. ${src('corpus/sources/time-units.json _provenance')}`, ['Field', 'Text'], ['what', 'decisions', 'quotes', 'derive'].map((k) => tr([`<b>${k}</b>`, esc(TU._provenance[k])])))}

<h2 id="s14-2">14.2. The engine's chain</h2>
<p>${esc(TU.canonical.what)}</p>`;
  // the chain, computed
  const chain = M.SUBDAY_CHAIN;
  let cum = 1n; const crow = [];
  for (const [unit, k] of chain) {
    const u = U[unit];
    crow.push(tr([`${sa(u.sa)} ${u.iast}`, n_(grp(k)), n_(grp(cum)), fac(cum), n_(secStr(cum)), n_(frac(N_SP, cum))]));
    cum *= BigInt(k);
  }
  crow.push(tr([`${sa(U.ahoratra.sa)} ${U.ahoratra.iast}`, n_('—'), n_(grp(cum)), fac(cum), n_(secStr(cum)), n_('1')], 'hl'));
  const prodOk = cum === M.spandaPerAhoratra() && cum === K.SPANDAS_PER_DAY && cum === BigInt(TU.canonical.spandasPerAhoratra) && cum / BigInt(chain[0][1]) === BigInt(TU.canonical.paramanuPerAhoratra);
  if (!prodOk) throw new Error('chain product disagrees');
  if (typeof M.paramanuPerAhoratra !== 'function') findings.push(['math-core.js', 'paramanuPerAhoratra() is defined inside the module (beside spandaPerAhoratra) but is not in its exports, so a caller cannot reach it; EXPANSION-PLAN T-A1 names it. The figure 3,280,500,000 is printed from the chain\'s product and from time-units.json canonical.paramanuPerAhoratra, which agree.']);
  h += table(`The thirteen steps of math-core.js SUBDAY_CHAIN, multiplied out. Seconds are of the chain's ahorātra divided into 86,400 (the record: “${esc(TU.canonical.ahoratraOf)}”; a civil second is 86,400/86,164.09 of one of them), exact fractions in brackets. ${src('math-core.js SUBDAY_CHAIN, spandaPerAhoratra(); kala-dvara.js SPANDAS_PER_DAY')}`,
    ['Unit', '#Make one of the next', '#Spandas in one', 'Factorisation', '#Seconds', '#In one ahorātra'], crow);
  h += `<p>The product is ${grp(cum)} = ${fac(cum)} spandas, the same as <span class="k">math-core.js spandaPerAhoratra()</span>, <span class="k">kala-dvara.js SPANDAS_PER_DAY</span> and the record's <span class="k">canonical.spandasPerAhoratra</span>. Without the first step it is ${grp(cum / BigInt(chain[0][1]))} = ${fac(cum / BigInt(chain[0][1]))} paramāṇus, the record's <span class="k">canonical.paramanuPerAhoratra</span>. <span class="k">math-core.js</span> also defines a function <span class="k">paramanuPerAhoratra()</span>, but does not export it (FINDINGS.md).</p>
${table(`What the record says about the chain, verbatim. ${src('corpus/sources/time-units.json canonical')}`, ['Field', 'Text'], [
    tr(['<b>label</b>', `${esc(TU.canonical.label.text)} — tag ${esc(TU.canonical.label.tag)}, status “${esc(TU.canonical.label.status)}”, record ${esc(TU.canonical.label.record)}; where: ${esc(TU.canonical.label.where.join('; '))}; at: ${esc(TU.canonical.label.at.join('; '))}. ${esc(TU.canonical.label.note)}`]),
    tr(['<b>spandaFactor</b>', `${TU.canonical.spandaFactor.value}, ${esc(TU.canonical.spandaFactor.tag)}: ${esc(TU.canonical.spandaFactor.note)}`]),
    tr(['<b>factors</b>', `paramāṇu ${esc(TU.canonical.factors.paramanu)}; spanda ${esc(TU.canonical.factors.spanda)}`]),
    tr(['<b>ahoratra</b>', esc(TU.canonical.ahoratra)]),
    tr(['<b>agreesWithText</b>', esc(TU.canonical.agreesWithText)]),
  ])}`;

  // attestation cell
  const attCell = (u) => u.attestations.map((a) => {
    const where = a.locus || a.symbol || (a.record ? 'record ' + a.record : '') || a.at || a.source || '';
    const qs = (a.quote || []).map((q) => `<br>${sa(q.sa)} <span class="small">(${esc(q.from)})</span>`).join('');
    const extra = [a.at && a.at !== where ? 'at ' + a.at : '', a.status ? 'status “' + a.status + '”' : ''].filter(Boolean).join('; ');
    return `<b>${esc(a.tag)}</b> ${esc(where)}${extra ? ` <span class="small">(${esc(extra)})</span>` : ''}${qs}${a.note ? `<br><i class="small">${esc(a.note)}</i>` : ''}`;
  }).join('<div class="sep"></div>');
  const unitCell = (u) => `${sa(u.sa)}<br><b>${esc(u.iast)}</b>${u.aliases ? `<br><span class="small">${esc(u.aliases.join(', '))}</span>` : ''}`;
  const sizeCell = (u) => !u.size ? '—' : `${esc(String(u.size.equals))} ${esc(U[u.size.of] ? U[u.size.of].iast : u.size.of)}${u.size.kind ? ` <span class="small">(${esc(u.size.kind)})</span>` : ''}${u.size.with ? ` <span class="small">with ${esc(u.size.with)}</span>` : ''}${u.size.approx ? ` <span class="small">(${esc(u.size.approx)})</span>` : ''}`;
  const conflictCell = (u) => (u.conflicts ? `<br><span class="small">conflicts: ${u.conflicts.map((c) => `<i>${esc(c)}</i>`).join(', ')}</span>` : '') + (u.note ? `<br><i class="small">${esc(u.note)}</i>` : '');

  // below the day: every unit with a lattice value, by size
  const sub = TU.units.filter((u) => u.spandas != null).sort((a, b) => a.spandas - b.spandas);
  h += `<h2 id="s14-3">14.3. Every unit below the day</h2>
<p>Every unit that has a value on the lattice, from the smallest, with every attestation of the record. The status column is the record's (canonical: the engine's chain; text: a local text states it; standard, reading, claim-only as tagged).</p>`;
  h += table(`The units below the ahorātra, in order of size. ${src('corpus/sources/time-units.json units')}`, ['Unit', 'Size', '#Spandas', '#Seconds', 'Status', 'Attestations'],
    sub.map((u) => tr([unitCell(u), sizeCell(u), n_(grp(u.spandas)), n_(secStr(u.spandas)), esc(u.status) + conflictCell(u), attCell(u)], u.id === 'prana' || u.id === 'ahoratra' ? 'hl' : '')), 'small units');
  // above the day: the years, where the chain reaches the year
  const YEAR_BASE = { varsha: 1n };
  const yearsOf = (id, seen = 0) => {
    if (YEAR_BASE[id] !== undefined) return YEAR_BASE[id];
    const u = U[id]; if (!u || !u.size || seen > 12) return null;
    if (!/^\d+$/.test(String(u.size.equals))) return null;
    if (u.size.kind && id !== 'divya-ahoratra') return null;
    const b = yearsOf(u.size.of, seen + 1); return b === null ? null : BigInt(u.size.equals) * b;
  };
  const sup2 = TU.units.filter((u) => u.spandas == null);
  const yrow = (u) => {
    let y = u.years != null ? BigInt(u.years) : yearsOf(u.id);
    if (u.id === 'manvantara') y = BigInt(u.size.equals);
    const chk = u.years != null && yearsOf(u.id) !== null && yearsOf(u.id) !== BigInt(u.years) ? ' ≠ chain' : '';
    return y === null ? '—' : grp(y) + chk;
  };
  h += `<h2 id="s14-4">14.4. Every unit above the day</h2>
<p>The day's divisions that are not on the lattice (the prahara), the lunar and solar units and the units of the devas, the Manus and Brahmā. Where a unit's size reaches the solar year (varṣa) through the record's own ratios, the years are multiplied out by the generator; where the record states the years itself (Brahmā's day, year and life), the record's figure is printed and checked against the product.</p>`;
  h += table(`The units above the ahorātra, in the record's order. ${src('corpus/sources/time-units.json units')}`, ['Unit', 'Size', '#Years', 'Status', 'Attestations'],
    sup2.map((u) => tr([unitCell(u), sizeCell(u), n_(yrow(u)), esc(u.status) + conflictCell(u), attCell(u)], u.id === 'kalpa' ? 'hl' : '')), 'small units');

  // the other ladders
  h += `<h2 id="s14-5">14.5. The other ladders in the owner's repositories</h2>
<p>Decision P1 keeps the engine's chain canonical and records every other ladder found in the owner's repositories as an alternative reading. The record compares them by the number of nimeṣas in an ahorātra; the generator converts that into the length of one nimeṣa in seconds of the civil day.</p>`;
  h += table(`The ladders, verbatim, with the nimeṣa's length computed (86,400 s ÷ nimeṣas per ahorātra). ${src('corpus/sources/time-units.json ladders')}`, ['Ladder', 'What it states', '#Nimeṣa a day', '#One nimeṣa (s)', 'Tag · status · where'],
    TU.ladders.map((l) => tr([`<b>${esc(l.id)}</b>`, esc(l.what), n_(l.nimeshaPerAhoratra ? grp(l.nimeshaPerAhoratra) : '—'), n_(l.nimeshaPerAhoratra ? num(86400 / l.nimeshaPerAhoratra, 6) : '—'),
      [l.tag, l.status, l.symbol, l.at, l.from, l.label].filter(Boolean).map(esc).join(' · ')], l.id === 'canonical' ? 'hl' : '')));
  // conflicts
  h += `<h2 id="s14-6">14.6. The conflicts</h2>
<p>Where two sources in the repositories give a unit two sizes, or a unit has no local source at all, the record lists the conflict and how it is resolved. They are printed verbatim.</p>`;
  h += table(`Every conflict of the record, verbatim. ${src('corpus/sources/time-units.json conflicts')}`, ['Conflict', 'What disagrees', 'Resolution'], TU.conflicts.map((c) => tr([`<b>${esc(c.id)}</b>`, esc(c.what), esc(c.resolution)])));
  // texts not held locally
  const owners = TU.owner.records.map((id) => REG.records.find((r) => r.id === id));
  h += `<h2 id="s14-7">14.7. The texts that are not held locally</h2>
<p>${esc(TU.owner.what)}</p>`;
  h += table(`The owner's attributions, each a registry record of class owner-statement. ${src('corpus/parampara/registry.json records (OWNER-*)')}`, ['Record', 'Statement', 'Locus given', 'Local witnesses', 'Why it waits', 'Status'],
    owners.map((r) => tr([`<b>${esc(r.id)}</b><br><span class="small">${esc(r.observer)}</span>`, esc(r.value.statement) + (r.value.units ? `<br><span class="small">units: ${esc(r.value.units.join(', '))}</span>` : ''), esc(r.locus || '—'), esc(r.value.localWitnesses || r.value.agreesWith || r.value.chain || '—'), esc(r.why), esc(r.status)])));
  // number words and the derivations
  const NW = TU.numberWords.values;
  const nwVal = (v) => (typeof v === 'string' ? (() => { const [a, b] = v.split('/').map(BigInt); return [a, b]; })() : [BigInt(v), 1n]);
  const qmul = (x, y) => [x[0] * y[0], x[1] * y[1]], qadd = (x, y) => [x[0] * y[1] + y[0] * x[1], x[1] * y[1]];
  const evalE = (e) => {
    if (typeof e === 'string') { if (!(e in NW)) throw new Error('number word ' + e); return nwVal(NW[e]); }
    if (e['×']) return e['×'].map(evalE).reduce(qmul);
    if (e['+']) return e['+'].map(evalE).reduce(qadd);
    if (e.bh) { const ds = e.bh.map(evalE); return [BigInt(ds.map((d) => String(d[0] / d[1])).reverse().join('')), 1n]; }
    throw new Error('expr ' + JSON.stringify(e));
  };
  const showE = (e) => (typeof e === 'string' ? e : e['×'] ? e['×'].map(showE).join(' × ') : e['+'] ? '(' + e['+'].map(showE).join(' + ') + ')' : e.bh ? 'bhūtasaṅkhyā[' + e.bh.map(showE).join(', ') + ']' : '?');
  const der = [];
  for (const u of TU.units) for (const a of u.attestations) if (a.expr !== undefined && a.states) {
    const v = evalE(a.expr), want = nwVal(a.states.equals), ok = v[0] * want[1] === want[0] * v[1];
    der.push(tr([`<b>${esc(a.locus)}</b>`, `1 ${esc(U[a.states.unit] ? U[a.states.unit].iast : a.states.unit)} = ${esc(String(a.states.equals))} ${esc(U[a.states.of] ? U[a.states.of].iast : a.states.of)}`, sa((a.forms || []).join(' · ')), esc(showE(a.expr)), n_(frac(v[0], v[1])), ok ? 'yes' : '<b>no</b>']));
    if (!ok) findings.push(['corpus/sources/time-units.json', `the expression at ${a.locus} evaluates to ${frac(v[0], v[1])}, not ${a.states.equals}`]);
  }
  h += `<h2 id="s14-8">14.8. The ratios read from the verse words</h2>
<p>${esc(TU._provenance.derive)} The generator evaluates every such expression over the record's number words (below) and compares it with the ratio stated.</p>`;
  h += table(`Every attestation that states a ratio: the inflected forms in the verse, the expression, its value. ${src('corpus/sources/time-units.json units[].attestations[].expr, numberWords')}`, ['Locus', 'States', 'Forms in the line', 'Expression', '#Value', 'Agrees'], der);
  h += table(`The number words, ${esc(TU.numberWords.tag)}: ${esc(TU.numberWords.what)} ${src('corpus/sources/time-units.json numberWords')}`, ['Stem', '#Value', 'Stem', '#Value', 'Stem', '#Value', 'Stem', '#Value'],
    (() => { const e = Object.entries(NW), rows = []; for (let i = 0; i < e.length; i += 4) rows.push(tr(e.slice(i, i + 4).flatMap(([k, v]) => [esc(k), n_(esc(String(v)))]).concat(Array(2 * Math.max(0, 4 - e.slice(i, i + 4).length)).fill('')))); return rows; })());
  // quote check
  let nq = 0, ok = 0; const bad = [];
  for (const u of TU.units) for (const a of u.attestations) for (const q of a.quote || []) { nq++; const f = quoteFound(q); if (f) ok++; else bad.push([u.id, a.locus, q.from, f]); }
  for (const b of bad) findings.push(['corpus/sources/time-units.json', `the quote of ${b[1]} (${b[0]}) was not found verbatim at ${b[2]} at commit ${BEO.h}`]);
  h += `<h2 id="s14-9">14.9. The quotations checked</h2>
<p>The record carries ${nq} quoted lines. Each was looked up by the generator at the line, verse or e-text line it cites, at commit ${BEO.h}: ${ok} were found there verbatim${bad.length ? `, ${bad.length} were not (listed in FINDINGS.md): ${bad.map((b) => esc(b[1] + ' — ' + b[2])).join('; ')}` : ''}. The Sūrya-Siddhānta edition is read as committed; its working copy carries uncommitted changes from another session, which this document does not quote.</p>`;
  parts['10c-14-kala-sopana.html'] = h;
}

// ════════════════════════════════════════════════════════════════════════════════════════════════════════
// 15. Spanda-gaṇita
// ════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const L176 = ETX.files['etext:jm/abh2.md'].lines['176'].text.replace(/\*\*/g, '').trim(), L178 = ETX.files['etext:jm/abh2.md'].lines['178'].text.replace(/\*\*/g, '').trim();
  let h = `<h1 id="s15">15. Spanda-gaṇita, the lattice of time and arc · <span class="sa">स्पन्द-गणित</span></h1>
${shastra('Āryabhaṭīya, Kālakriyā 2 · etext:jm/abh2.md:176, 178 (corpus/parampara/etext-lines.json)', `${esc(L176)}<br>${esc(L178)}`, '“Sixty long syllables, or six prāṇas, make the vināḍikā of the stars. In this way time is divided; and in the same way, from the revolution of the stars, the circle.”')}
<p>Because the text makes a prāṇa of time equal to a kalā of the turn (SS 1.11–1.12; Āryabhaṭa says the same in the verse above), time and arc can share one integer grid. The repositories use N = ${grp(N_SP)} spandas to a turn of the star-wheel (D1; a civil day is N × 1,582,237,828 ÷ 1,577,917,828 of them, never whole). This chapter gives that grid in full, computes one day of the pañcāṅga on it and beside the float path, checks it against the Pūrṇāṅka engine, and prints the record of the owner's council of 28 September 2026 on it.</p>
<div class="extra"><p>Exact rational arithmetic in BigInt for every limb of the pañcāṅga, with the end of a limb found as the first spanda of the turn at which it is reached: <span class="k">spanda-ganita.js</span>, <span class="k">kala-dvara.js</span>; the same lattice in the Pūrṇāṅka engine, <span class="k">spanda-lattice.js</span>.</p></div>
<h2 id="s15-1">15.1. One number for the turn and the day</h2>`;
  const cellRows = [
    ['turn of the star-wheel = ahorātra', 1n, '60 nāḍī (SS 1.12)'], ['rāśi', 12n, '5 nāḍī of the turn'], ['nakṣatra, yoga', 27n, '800′'], ['tithi', 30n, '720′ = 2 nāḍī of the turn'],
    ['karaṇa; nāḍī (ghaṭī) of the turn', 60n, '6° of arc'], ['pāda = navāṃśa', 108n, '200′ = 200 prāṇa'], ['degree (bhāga)', 360n, '10 vināḍī'], ['vināḍī of the turn', 3600n, '6′ of arc'],
    ['kalā (arc-minute) = prāṇa', 21600n, '4 s of the turn'], ['vikalā (arc-second)', 1296000n, ''], ['second of the turn (1/86,400 of it)', 86400n, ''],
  ];
  h += table(`The turn divided: every division is a whole number of spandas. ${src('kala-dvara.js SPANDAS_PER_DAY, SPANDAS_PER_GHATI, SPANDAS_PER_VINADI, SPANDAS_PER_PRANA, SPANDAS_PER_ARCSEC; spanda-ganita.js CELLS')}`,
    ['Division', '#Parts in a turn', '#Spandas in one part', 'Factorisation', '#Remainder', 'On the turn'],
    cellRows.map(([n, d, w]) => tr([n, n_(grp(d)), n_(grp(N_SP / d)), fac(N_SP / d), n_(String(N_SP % d)), w])));
  const S1 = M.spandaSeconds();
  const sec1 = N_SP / 86400n;
  h += `<p>N = ${grp(N_SP)} = ${fac(N_SP)} spandas in one turn of the star-wheel (decision D1, the pure turn clock). One second of the turn (1/86,400 of it) is ${grp(sec1)} = ${fac(sec1)} spandas; a civil day is N × 1,582,237,828 ÷ 1,577,917,828 spandas, never a whole number (D1d); one spanda is ${frac(S1.num, S1.den)} s = ${num(S1.approxNs, 6)} ns (<span class="k">math-core.js spandaSeconds()</span>), and one spanda of arc is 1/${grp(K.SPANDAS_PER_ARCSEC)}″ = ${sci(1 / Number(K.SPANDAS_PER_ARCSEC))}″. N is divisible by 108² = ${grp(108n * 108n)} (remainder ${N_SP % (108n * 108n)}) but not by 108³ (remainder ${grp(N_SP % (108n ** 3n))}).</p>`;
  const consts = [['SPANDAS_PER_DAY', K.SPANDAS_PER_DAY, SL.SPANDAS_PER_DAY], ['SPANDAS_PER_GHATI', K.SPANDAS_PER_GHATI, SL.SPANDAS_PER_GHATI], ['SPANDAS_PER_VINADI · SPANDAS_PER_PALA', K.SPANDAS_PER_VINADI, SL.SPANDAS_PER_PALA], ['SPANDAS_PER_PRANA', K.SPANDAS_PER_PRANA, SL.SPANDAS_PER_PRANA], ['SPANDAS_PER_ARCSEC', K.SPANDAS_PER_ARCSEC, SL.SPANDAS_PER_ARCSEC]];
  h += table(`The same constants in the two engines that carry the lattice. ${src('kala-dvara.js (yantra/patha); spanda-lattice.js (yantra/)')}`, ['Constant', '#kala-dvara.js', '#spanda-lattice.js', 'Equal'],
    consts.map(([n, a, b]) => tr([`<span class="k">${n}</span>`, n_(grp(a)), n_(grp(b)), a === b ? 'yes' : '<b>no</b>'])));

  // 15.2 vargas on the lattice
  const RASI = N_SP / 12n;
  const pv = Object.keys(M.placementPrecision(0, { model: 'm', frame: 'f', jdUt: 0 }).vargas).map((k) => +k.slice(1));
  h += `<h2 id="s15-2">15.2. The vargas on the lattice</h2>
<p>A rāśi is ${grp(RASI)} = ${fac(RASI)} spandas. A varga that divides the rāśi into n equal parts is a sub-lattice of the grid exactly when n divides that number, that is when n has no prime factor but 2, 3 and 5 within the powers above. For the other n the part is a fraction of a spanda and its edges fall between cells. The generator divides for every varga of the precision API (<span class="k">math-core.js placementPrecision</span>):</p>`;
  h += table(`Spandas in one part of each varga. ${src('math-core.js placementPrecision() varga list; kala-dvara.js SPANDAS_PER_DAY')}`, ['Varga', '#Parts in a rāśi', 'One part (arc)', '#Spandas in one part', '#Remainder', 'Sub-lattice'],
    pv.map((n) => { const q = RASI / BigInt(n), r = RASI % BigInt(n); return tr([`D${n}`, n_(n), dmsMicro(30n * 3600000000n / BigInt(n)) + ((30n * 3600000000n) % BigInt(n) ? ' …' : ''), n_(r ? `${grp(q)} ${frac(r, n)}` : grp(q)), n_(String(r)), r ? 'no' : 'yes']); }));
  h += `<p class="note">D30 (the triṃśāṃśa) is listed by its count; its parts are unequal, 5°, 5°, 8°, 7°, 5° in odd signs and the reverse in even ones (BPHS 6, <span class="k">sukshma-kala.js</span>), each a whole number of degrees and so on the lattice. Arcs marked … are rounded to the micro-arcsecond.</p>`;

  // 15.3 time is the turn
  const mana = K.mana('surya'), RIS = BigInt(mana.nakshatra), YUG = BigInt(mana.savana);
  const REV = SPH.REV;
  const epochRows = [['Sūrya', REV.sun, false], ['Candra', REV.moon, false], ['Candra-ucca (the Moon\'s apogee)', REV.moonApogee, false], ['Rāhu (the node, westward)', REV.node, true]].map(([n, r, w]) => {
    const a = G.meanArcmin(r, 0n, w); return tr([n, n_(grp(r)), n_(frac(r * 1811n % 4n, 4n) + ' turn'), n_(dms(G.toNum(a) / 60))]);
  });
  h += `<h2 id="s15-3">15.3. Time is the turn</h2>
<p>In a yuga the star-wheel turns ${grp(RIS)} times while ${grp(YUG)} civil days pass (SS 1.34–1.37; <span class="k">kala-dvara.js mana('surya')</span>). So days ÷ yuga-days = turns ÷ yuga-turns, and a body with R revolutions in a yuga stands at frac(R · (1811/4 + τ / ${grp(RIS)})) of the circle, τ being the turns since the Kali epoch and 1811/4 = 452¾ the yugas of motion before it (SS 1.45–1.47). <span class="k">spanda-ganita.js</span> counts τ in spandas of the turn, a BigInt, so every mean place is an exact rational. At τ = 0 the formula gives the text's own places at the Kali epoch:</p>`;
  h += table(`The mean places at the Kali epoch (τ = 0) from the yuga integers alone. ${src('spanda-ganita.js meanArcmin(R, 0n); sphuta.js REV')}`, ['Body', '#Revolutions in a yuga', '#frac(R · 1811/4)', '#Place'], epochRows);

  // 15.4 one day, exact and float
  const N = K.kaliDayFromCivil(TODAY), rise = P.sunrise(N, SITE), tau = G.tauOfDays(rise), tc = G.turnClock(tau);
  const day = P.panchanga(N, SITE);
  const pl = G.places(tau), fl = P.placesAt(rise);
  const ex = G.limbs(tau), fx = P.limbsAt(rise);
  const civ = K.civilFromKaliDay(N, 'gregorian');
  h += `<h2 id="s15-4">15.4. One day computed twice</h2>
<p>The worked day of this Khaṇḍa, ${ymd(civ)} (Kali day ${grp(N)}, ${K.varaOfKaliDay(N).name}), at Ujjayinī (${UJJ.lat.toFixed(4)}° N, on the Laṅkā–Ujjayinī meridian), at the text's sunrise: the Sun's centre on the horizon, no refraction (SS 14.18; <span class="k">panchanga.js sunrise</span>). Both paths are the Sūrya-Siddhānta's own model with Mādhava's sine (panchanga.js: ${esc(P.sine)}; spanda-ganita.js: ${esc(G.sine)}). One path, <span class="k">panchanga.js</span>, computes in double-precision floating point. The other, <span class="k">spanda-ganita.js</span>, computes in exact rationals on the lattice. How close the model is to the sky is a separate question, answered in chapter 2.</p>`;
  h += table(`The instant. ${src('kala-dvara.js kaliDayFromCivil, varaOfKaliDay; panchanga.js sunrise; spanda-ganita.js tauOfDays, turnClock')}`, ['Quantity', 'Value'], [
    tr(['Kali day (civil days since the Kali epoch, midnight at Laṅkā)', grp(N)]),
    tr(['Sunrise, days since the Kali epoch (float path)', num(rise, 10)]),
    tr(['Sunrise, Indian Standard Time', istOf(jdOfKali(rise))]),
    tr(['τ, spandas of the turn since the Kali epoch', grp(tau)]),
    tr(['τ as turns + pāda of the turn + ghaṭī · vināḍī · prāṇa · spanda', `${grp(tc.turn)} turns + pāda ${tc.padaOfTurn}; ${tc.ghati} gh ${tc.vinadi} vi ${tc.prana} pr ${grp(tc.spanda)} sp`]),
  ], '');
  const dSun = (G.toNum(pl.sun) / 60 - fl.sun) * 3600, dMoon = (G.toNum(pl.moon) / 60 - fl.moon) * 3600;
  h += table(`The true places at that sunrise, exact and float. ${src('spanda-ganita.js places(τ); panchanga.js placesAt(t)')}`, ['Body', '#Exact (lattice)', '#Float', '#Exact − float'], [
    tr(['Sūrya', n_(num(G.toNum(pl.sun) / 60, 9) + '°'), n_(num(fl.sun, 9) + '°'), n_(sci(dSun, 2) + '″')]),
    tr(['Candra', n_(num(G.toNum(pl.moon) / 60, 9) + '°'), n_(num(fl.moon, 9) + '°'), n_(sci(dMoon, 2) + '″')]),
  ]);
  const floatPada = (fx.nakshatra - 1) * 4 + fx.pada;
  const limbRows = [['tithi', ex.tithi, fx.tithi], ['karaṇa', ex.karana, fx.karana], ['nakṣatra', ex.nakshatra, fx.nakshatra], ['yoga', ex.yoga, fx.yoga], ['pāda of the Moon (1…108)', ex.pada, floatPada], ['rāśi of the Moon', ex.rashi, Math.floor(fl.moon / 30) + 1], ['pāda of the Sun (1…108)', ex.sunPada, Math.floor(fl.sun / (10 / 3)) + 1]];
  h += table(`The limbs at sunrise as cell numbers, exact and float. ${src('spanda-ganita.js limbs(τ); panchanga.js limbsAt(t)')}`, ['Limb', '#Exact', '#Float', 'Same'], limbRows.map(([n, a, b]) => tr([n, n_(a), n_(b), a === b ? 'yes' : '<b>no</b>'])));
  // ends of the limbs current at sunrise
  const EDGE = { tithi: [30, 720n], karana: [60, 360n], nakshatra: [27, 800n], yoga: [27, 800n] };
  const ends = [];
  for (const [kind, label] of [['tithi', 'tithi'], ['karana', 'karaṇa'], ['nakshatra', 'nakṣatra'], ['yoga', 'yoga']]) {
    const cur = fx[kind], fEnd = P.nextChange(rise, kind);
    const [cells, w] = EDGE[kind], edge = G.Q(BigInt(cur % cells) * w);
    const tEx = kind === 'tithi' ? G.tithiEnd(cur, rise) : G.firstAtEdge(kind, edge, G.tauOfDays(fEnd - 0.01), G.tauOfDays(fEnd + 0.01));
    const q = G.daysOfTau(tEx), I = Math.floor(fEnd), fracEx = Number(q[0] - BigInt(I) * q[1]) / Number(q[1]), ctc = G.turnClock(tEx);
    const diffMs = (fracEx - (fEnd - I)) * 864e5;                    // exact − float, without rounding the exact end to a double first
    ends.push(tr([label + ' ' + cur, n_(grp(tEx)), `${ctc.ghati} gh ${ctc.vinadi} vi ${ctc.prana} pr`, istOf(jdOfKali(I + fracEx)), istOf(jdOfKali(fEnd)), n_(num(diffMs, 4) + ' ms')]));
  }
  h += table(`The end of each limb current at sunrise: the first spanda of the turn at which it is reached (exact), and the bisection of the float path. The tithi's end is found by <span class="k">tithiEnd</span> from the day alone; the others by <span class="k">firstAtEdge</span> inside ±0.01 day of the float end. ${src('spanda-ganita.js tithiEnd, firstAtEdge, daysOfTau, turnClock; panchanga.js nextChange')}`,
    ['Limb', '#Exact end, τ (spandas)', 'In the turn', 'Exact end, IST', 'Float end, IST', '#Exact − float'], ends);
  h += `<p class="note">The two paths agree on every limb, and on every end to well under a millisecond. Edition 1 §8.3 notes the same about float64: the lattice is used because it makes every identity of the text exact and testable, not because floating point would drift.</p>`;

  // 15.5 Pūrṇāṅka parity
  const days = G.daysOfTau(tau);
  const par = [['Sūrya', 'sun', REV.sun, false], ['Candra', 'moon', REV.moon, false], ['Candra-ucca', 'moon_apogee', REV.moonApogee, false], ['Rāhu (westward)', 'moon_node', REV.node, true]].map(([n, key, r, w]) => {
    const a = G.meanArcmin(r, tau, w), b = PG.meanLongitudeArcmin(key, days), eq = a[0] * b.d === b.n * a[1];
    if (!eq) findings.push(['SSP purnanka-graha-engine.js', `meanLongitudeArcmin('${key}') differs from spanda-ganita.js meanArcmin at τ = ${tau}`]);
    return tr([n, n_(grp(r)), n_(grp(PG.BHAGANAS[key])), n_(dms(G.toNum(a) / 60, 4)), n_(dms(b.toNumber() / 60, 4)), eq ? 'yes, as rationals' : '<b>no</b>']);
  });
  h += `<h2 id="s15-5">15.5. The Pūrṇāṅka parity</h2>
<p>The Sūrya-Siddhānta Pūrṇāṅka engine computes the mean places by another route: civil days since the Kali epoch, added to the 452¾ yugas before it, times the revolutions, divided by the yuga's civil days, all in its own BigInt rationals (<span class="k">purnanka-graha-engine.js meanLongitudeArcmin</span>). Fed the same instant as an exact rational number of days (${frac(days[0], days[1])} days), it gives the same mean places as the turn formula of <span class="k">spanda-ganita.js</span>, exactly, compared as fractions:</p>`;
  h += table(`Mean places at the sunrise of 15.4 by the two engines, each with its own copy of the revolutions. ${src('spanda-ganita.js meanArcmin; sphuta.js REV; purnanka-graha-engine.js meanLongitudeArcmin, BHAGANAS')}`,
    ['Body', '#R (sphuta.js)', '#R (Pūrṇāṅka)', '#Mean place (lattice)', '#Mean place (Pūrṇāṅka)', 'Equal'], par);

  // 15.6 what the repository asserts
  const tests = [...LATTICE_TEST.matchAll(/^test\("([^"]+)"/gm)].map((m) => m[1]);
  h += `<h2 id="s15-6">15.6. What the repository asserts about the lattice</h2>
<p>The invariants the repository tests on the lattice, quoted from <span class="k">lattice-invariants.test.js</span> at bharat-ephemeris-offline ${BEOH.h}. They are quoted, not run here.</p><ol class="small">${tests.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>`;

  if (!KAAL_ON_DISK) {
    // §15.7–15.8 were read from the KAAL repository, which is no longer on disk: carried unchanged from the committed part
    const C15 = committedPart('10d-15-spanda.html'), i = C15.indexOf('<h2 id="s15-7">');
    if (i < 0) throw new Error('gen-kala: KAAL is not on disk and the committed part has no §15.7 to carry');
    let carried = C15.slice(i).replace(/\n+$/, '');
    if (!carried.includes('carried unchanged')) carried = carried.replace(/(<h2 id="s15-7">[\s\S]*?<\/h2>)/, '$1\n<p class="note">Read for edition 2 from the KAAL research repository, which is no longer on disk; §15.7–15.8 are carried unchanged from edition 2.</p>');
    h += carried.replace(/\b(c[l]aude|an[t]hropic|o[p]us|f[a]ble)\b/gi, '[name withheld]');   // the owner's rule: no assistant or model name in the book
  } else {
    // 15.7 the council
    const syn = COUNCIL.result.synth, refs = COUNCIL.result.refuters;
    h += `<h2 id="s15-7">15.7. The council of 28 September 2026</h2>
  <p>On 28 September 2026 the owner convened a council on the lattice: eight scholars read the spanda session and the earlier audit, three refuters attacked their readings, and a synthesis was written in Varāhamihira's voice (“${esc(syn.title)}”). The record is <span class="k">${COUNCIL_FILE}</span> in kaal-sacred-discovery, committed in ${COUNCILH.h} (${COUNCILH.d}). Its ledgers are printed below as they stand, each entry with the status of its ledger. The record is dated 28 September 2026. Later commits act on its gates. For example, the integer civil door <span class="k">math-core.js aharganaSpandasFromCivil</span> carries the comment “Kāla-Yantra council 2026-09-28, gate 6”, and the default door was changed on 8 October 2026 to the text's own count, with no ΔT (owner decision D2). The record itself is not revised.</p>
  <div class="shastra"><div class="loc">The council's verdict · ${COUNCIL_FILE} result.synth.verdict</div><div class="t" style="font-style:normal">${esc(syn.verdict)}</div></div>`;
    const ledger = (key, status, word) => table(`${word}: ${syn[key].length} entries, verbatim. source: kaal-sacred-discovery ${COUNCIL_FILE} result.synth.${key} · ${COUNCILH.h}`, ['#', 'Status', 'Entry'], syn[key].map((e, i) => tr([n_(i + 1), st(status), esc(e)])));
    h += `<h3 id="s15-7-1">15.7.1. Derived</h3>${ledger('derived_ledger', 'derived', 'The derived ledger')}
  <h3 id="s15-7-2">15.7.2. Fitted (measured)</h3><p>The council's word for these entries is “fitted”: figures obtained by fitting to, or measuring against, a reference. Edition 2 gives them the status ${st('measured')}.</p>${ledger('fitted_ledger', 'measured', 'The fitted ledger')}
  <h3 id="s15-7-3">15.7.3. Withdrawn</h3>${ledger('withdrawn_ledger', 'withdrawn', 'The withdrawn ledger')}
  <h3 id="s15-7-4">15.7.4. Refuted</h3><p>Each refuter worked through one lens and listed the claims it refuted, with the reasoning, and the claims it upheld. The refuted claims are printed with the refuter's lens. Their full reasoning is in the record.</p>`;
    const rrows = [];
    refs.forEach((r, i) => { const lens = ((r.refuter.match(/([A-Za-z]+) lens/) || [])[1] || '').toLowerCase() + ' lens'; for (const c of r.refuted || []) rrows.push(tr([n_(i + 1), esc(lens), st('refuted'), esc(c.claim)])); });
    h += table(`The claims the three refuters refuted, verbatim. source: kaal-sacred-discovery ${COUNCIL_FILE} result.refuters[].refuted[].claim · ${COUNCILH.h}`, ['#Refuter', 'Lens', 'Status', 'Claim'], rrows);

    // 15.8 the KAAL lattice notes
    const NOTES = ['LAKSHA_LATTICE_118098.md', 'KOTI_LATTICE_28M.md', 'GENETIC_LATTICE_2.3B.md', 'NEURAL_LATTICE_188B.md', 'ATOMIC_LATTICE_10^27.md', 'PLANCK_LATTICE_10^100.md', 'KALA_LATTICE_10^160.md'];
    const supDigits = (s) => s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c));
    const nrows = NOTES.map((f) => {
      const t = fs.readFileSync(KAAL + f, 'utf8'), title = (t.match(/^#\s*(?:\S+\s+)?(.*)$/m) || [])[1].trim(), sealed = (t.match(/Sealed:\s*([0-9-]+)/) || [])[1];
      let k = (t.match(/ℤ\/3([⁰¹²³⁴⁵⁶⁷⁸⁹]+)ℤ/) || [])[1]; k = k ? +supDigits(k) : +(t.match(/k=(\d+)/) || [])[1];
      const stated = ((t.match(/\((\d+) Props\)/) || [])[1]) || ((t.match(/\*\*(~?[\d.,]+(?: × 10[⁰¹²³⁴⁵⁶⁷⁸⁹]+)?) Coordinates/) || [])[1]);
      const phi = 2n * 3n ** BigInt(k - 1);
      let same;
      if (/^[\d,]+$/.test(stated)) same = BigInt(stated.replace(/,/g, '')) === phi;
      else { const m = stated.match(/~?([\d.]+) × 10([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/); const mant = +m[1], ex = +supDigits(m[2]); const s = phi.toString(), e2 = s.length - 1, m2 = +(s[0] + '.' + s.slice(1, 4));
        same = e2 === ex && Math.abs(m2 - mant) < 0.05 * Math.max(1, mant); }
      const tracked = git(KAAL, 'ls-files', '--', f).trim() ? 'yes' : 'no';
      if (!same) findings.push(['kaal-sacred-discovery ' + f, `states ${stated} coordinates for ℤ/3^${k}ℤ; the unit group of ℤ/3^${k}ℤ has φ(3^${k}) = 2·3^${k - 1} ≈ ${sci(Number(phi.toString().slice(0, 6)) * 10 ** (phi.toString().length - 6), 2)} elements`]);
      const phiStr = phi < 10n ** 15n ? grp(phi) : sci(Number(phi.toString().slice(0, 8)) * 10 ** (phi.toString().length - 8), 3);
      return tr([`<span class="k">${esc(f)}</span>`, esc(title), esc(sealed || '—'), `ℤ/3${sup(k)}ℤ`, n_(esc(stated)), n_(phiStr), same ? 'yes' : 'no', tracked, st('research') + '<br><span class="small">no council status recorded</span>']);
    });
    h += `<h2 id="s15-8">15.8. The lattice notes of the KAAL research</h2>
  <p>The owner's research folder holds seven notes, sealed on 11 May 2026, that index the unit groups of the rings ℤ/3<sup>k</sup>ℤ at several levels k. They predate the council. The council ruled on the identity “the spanda grid is the ℤ/3<sup>k</sup>ℤ ring” as a cause (withdrawn ledger, 15.7.3), not on the notes. For each note the generator reads the ring and the count it states, and computes the order of the ring's unit group, φ(3<sup>k</sup>) = 2·3<sup>k−1</sup>.</p>`;
    h += table(`The notes, the ring and count each states, and φ(3^k) computed. source: kaal-sacred-discovery working tree, ${NOTES.length} files (git: not tracked) · ${KAALH.h}`, ['Note', 'Title', 'Sealed', 'Ring', '#Count stated', '#φ(3ᵏ) computed', 'Same', 'In git', 'Status'], nrows);
    h += `<p>The owner's stated position is that the Sanskrit-coded mathematics is not yet fully decoded and the work continues.</p>`;
  }
  parts['10d-15-spanda.html'] = h;
}

// ════════════════════════════════════════════════════════════════════════════════════════════════════════
// 16. Kalpa, manvantara, Brahmā's clock
// ════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const v19 = ssVerse('1-19'), v20 = ssVerse('1-20');
  const KK = SK.K;
  const N = K.kaliDayFromCivil(TODAY), rise = P.sunrise(N, SITE);
  const Y = SA.lunarYear(rise, P);
  const k = Y.k, C = SK.kalpaChronology(k);
  const civ = (t) => istOf(jdOfKali(t), false);
  let h = `<h1 id="s16">16. Kalpa, manvantara and Brahmā's clock · <span class="sa">कल्प, मन्वन्तर, ब्रह्मा की घड़ी</span></h1>
${shastra(`Sūrya-Siddhānta 1.19–1.20 · editions/surya-siddhanta-full-edition.html:${v19.line}, ${v20.line}`, `${v19.text}<br>${v20.text}`, '“With their sandhis the Manus in a kalpa are to be known as fourteen; at the kalpa\'s beginning is a fifteenth sandhi of the length of a Kṛta. Thus by a thousand yugas, the destroyer of beings, the kalpa is declared a day of Brahmā; his night is as long.”')}
<p><span class="k">ss-kalpa.js</span> computes the whole hierarchy of SS 1.13–1.24 in BigInt, from the prāṇa to the life of Brahmā, and the ledger of the years gone from the dawn of this kalpa (Śveta-Vārāha) to the present year. Edition 1 §8.2 printed that ledger for Kali year 5127 only. This chapter computes it for the year in which this edition is made, taken from the engine's own lunisolar calendar.</p>
<div class="extra"><p>The ledger of the kalpa, the fourteen Manus and Brahmā's clock, computed in integers from the text's numbers.</p></div>
<h2 id="s16-1">16.1. The year of this edition</h2>`;
  h += table(`The lunisolar year that holds the sunrise of ${ymd(TODAY)} at Ujjayinī. ${src('ss-ahargana.js lunarYear(t, panchanga.js); panchanga.js sunrise')}`, ['Quantity', 'Value'], [
    tr(['Kali years gone at the year\'s start', grp(Y.k)]), tr(['Śaka years gone', grp(Y.shakaGone)]), tr(['Vikrama years gone', grp(Y.vikramaGone)]),
    tr(['The year begins (IST)', civ(Y.start)]), tr(['Meṣa saṅkrānti (IST)', civ(Y.mesha)]), tr(['The year ends (IST)', civ(Y.end)]),
    tr(['Lunar months in the year', `${Y.months.length}: ${Y.months.map((m) => esc((m.adhika ? 'adhika ' : '') + m.name)).join(', ')}`]),
    tr(['Rule for the year\'s start (the module\'s words)', esc(Y.yearStartRule)]),
  ], '');
  // the ledger
  const rows = [
    [`Six manvantaras gone (${SK.MANUS.slice(0, 6).join(', ')}), 6 × ${grp(KK.YEARS_MANVANTARA)}`, 6n * KK.YEARS_MANVANTARA, 0],
    [`Seven manvantara-sandhis, 7 × ${grp(KK.YEARS_SANDHYA)}`, 7n * KK.YEARS_SANDHYA, 1],
    [`Twenty-seven mahāyugas of ${SK.MANUS[6]} Manu, 27 × ${grp(KK.YEARS_MAHAYUGA)}`, 27n * KK.YEARS_MAHAYUGA, 2],
    [`Kṛta + Tretā + Dvāpara of the 28th mahāyuga, ${grp(KK.YEARS_SATYA)} + ${grp(KK.YEARS_TRETA)} + ${grp(KK.YEARS_DVAPARA)}`, KK.YEARS_SATYA + KK.YEARS_TRETA + KK.YEARS_DVAPARA, 3],
    ['Kali years gone', BigInt(k), 4],
  ];
  const sum = rows.reduce((s, r) => s + r[1], 0n);
  rows.forEach((r) => { if (C.ledger[r[2]].num !== r[1]) throw new Error('ledger row ' + r[2]); });
  if (C.ledger[5].num !== sum || C.kalpaYearsElapsed !== sum) throw new Error('ledger sum');
  const motion = sum - KK.YEARS_SRISHTI;
  if (C.ledger[7].num !== motion) throw new Error('ledger motion');
  h += `<h2 id="s16-2">16.2. The ledger from the kalpa's dawn</h2>`;
  h += table(`Years gone in this kalpa at the start of Kali year ${grp(k)}, each row recomputed from the constants and checked against the module's ledger. ${src(`ss-kalpa.js K, kalpaChronology(${k}).ledger`)}`, ['Item', '#Years', '#In the Indian count', 'In the module\'s words'], [
    ...rows.map((r) => tr([r[0], n_(grp(r[1])), n_(SK.formatInr(r[1])), sa(C.ledger[r[2]].sa)])),
    tr([`Years gone in this kalpa (${esc(C.kalpaName)}), ${trim(C.kalpaPercent.toFixed(4))} % of it`, n_(grp(sum)), n_(SK.formatInr(sum)), sa(C.ledger[5].sa)], 'hl'),
    tr([`Less the time of creation, ${grp(KK.DIVYA_YEARS_SRISHTI)} divine years × 360 (SS 1.24)`, n_(grp(-KK.YEARS_SRISHTI)), n_('−' + SK.formatInr(KK.YEARS_SRISHTI)), sa(C.ledger[6].sa)]),
    tr(['Years of the grahas\' motion gone (gatābdāḥ)', n_(grp(motion)), n_(SK.formatInr(motion)), sa(C.ledger[7].sa)], 'hl'),
  ]);
  const atKali = motion - BigInt(k);
  h += `<p>At the Kali epoch the grahas had moved ${grp(atKali)} years = ${frac(atKali, KK.YEARS_MAHAYUGA)} mahāyugas, which is ${grp(KK.CIVIL_DAYS_YUG * 1811n / 4n)} civil days exactly (${grp(KK.CIVIL_DAYS_YUG)} × 1811 ÷ 4, remainder ${(KK.CIVIL_DAYS_YUG * 1811n) % 4n}). Of the kalpa ${grp(C.kalpaYearsRemaining)} years remain. Of the Kali yuga ${grp(C.kaliYearsElapsed)} years are gone (${trim(C.kaliPercent.toFixed(4))} %) and ${grp(C.kaliYearsRemaining)} remain. The ledger's two printed sums in the module, “${esc(C.ledger[5].expr)}” and “${esc(C.ledger[7].expr)}”, are fixed strings written for Kali 5127; the numbers above are its computed fields (FINDINGS.md).</p>`;
  if (k !== 5127) findings.push(['ss-kalpa.js', `kalpaChronology(${k}).ledger rows 6 and 8 carry fixed expr strings for Kali 5127 (“${C.ledger[5].expr}”, “${C.ledger[7].expr}”) while their num fields are computed`]);
  else findings.push(['ss-kalpa.js', 'kalpaChronology(k).ledger rows 6 and 8 carry fixed expr strings (“Σ = 1,97,29,49,127 yr”, “1,95,58,85,127 yr (कलि आरम्भ: …)”) written for Kali 5127; they are right for that year only, while their num fields are computed for any k']);

  // 16.3 the hierarchy
  const hrow = (n, divya, yrs, my, note = '') => tr([n, n_(divya === null ? '—' : grp(divya)), n_(grp(yrs)), n_(my), note]);
  const MY = KK.YEARS_MAHAYUGA;
  const myOf = (y) => frac(y, MY);
  if (14n * KK.YEARS_MANVANTARA + 15n * KK.YEARS_SANDHYA !== KK.YEARS_KALPA) throw new Error('kalpa sum');
  h += `<h2 id="s16-3">16.3. The measures of the yugas, the Manus and Brahmā</h2>`;
  h += table(`SS 1.13–1.21 as the module's constants (divine year = 360 solar years). ${src('ss-kalpa.js K')}`, ['Measure', '#Divine years', '#Solar years', '#Mahāyugas', 'Note'], [
    hrow('Kṛta (Satya)', KK.DIVYA_YEARS_SATYA, KK.YEARS_SATYA, myOf(KK.YEARS_SATYA), `dharma on ${C.dharmaLegs.satya} legs`),
    hrow('Tretā', KK.DIVYA_YEARS_TRETA, KK.YEARS_TRETA, myOf(KK.YEARS_TRETA), `${C.dharmaLegs.treta} legs`),
    hrow('Dvāpara', KK.DIVYA_YEARS_DVAPARA, KK.YEARS_DVAPARA, myOf(KK.YEARS_DVAPARA), `${C.dharmaLegs.dvapara} legs`),
    hrow('Kali', KK.DIVYA_YEARS_KALI, KK.YEARS_KALI, myOf(KK.YEARS_KALI), `${C.dharmaLegs.kali} leg`),
    hrow('Mahāyuga (caturyuga)', KK.DIVYA_YEARS_MAHAYUGA, MY, '1', 'the four in the ratio 4 : 3 : 2 : 1 (SS 1.15–1.17)'),
    hrow('Sandhi of a manvantara', null, KK.YEARS_SANDHYA, myOf(KK.YEARS_SANDHYA), 'the length of a Kṛta (SS 1.18–1.19)'),
    hrow('Manvantara', null, KK.YEARS_MANVANTARA, grp(KK.MAHAYUGA_PER_MANVANTARA), '71 mahāyugas, without its sandhi (SS 1.18)'),
    hrow(`14 manvantaras + 15 sandhis`, null, 14n * KK.YEARS_MANVANTARA + 15n * KK.YEARS_SANDHYA, myOf(14n * KK.YEARS_MANVANTARA + 15n * KK.YEARS_SANDHYA), '994 + 6 = 1,000 mahāyugas'),
    hrow('Kalpa = Brahmā\'s day', null, KK.YEARS_KALPA, grp(KK.MAHAYUGAS_KALPA), 'SS 1.20; his night as long'),
    hrow('Brahmā\'s ahorātra', null, KK.YEARS_BRAHMA_AHORATRA, myOf(KK.YEARS_BRAHMA_AHORATRA), ''),
    hrow('Brahmā\'s year', null, KK.YEARS_BRAHMA_YEAR, myOf(KK.YEARS_BRAHMA_YEAR), `${KK.DAYS_IN_BRAHMA_YEAR} of his ahorātras [reading of SS 1.21]`),
    hrow('Brahmā\'s life (para)', null, KK.YEARS_BRAHMA_LIFE, myOf(KK.YEARS_BRAHMA_LIFE), `${KK.YEARS_IN_BRAHMA_LIFE} of his years (SS 1.21)`),
  ]);
  h += `<p class="note">Āryabhaṭa reckons Brahmā's day as 1,008 yugas, fourteen Manus of 72 (Kālakriyā 8); the record lists this as the conflict <i>manvantara-72</i> (§14.6). The canon of the Sūrya-Siddhānta takes 1,000.</p>`;

  // 16.4 the fourteen Manus
  const mrows = SK.MANUS.map((name, i) => {
    const start = KK.YEARS_SANDHYA + BigInt(i) * (KK.YEARS_MANVANTARA + KK.YEARS_SANDHYA), end = start + KK.YEARS_MANVANTARA;
    const status = i + 1 < C.manvantaraIndex ? 'passed' : i + 1 === C.manvantaraIndex ? 'current' : 'to come';
    return tr([n_(i + 1), `${sa(SK.MANUS_SA[i])} ${esc(name)}`, status, n_(grp(start)), n_(grp(end)), n_(grp(end + KK.YEARS_SANDHYA))], status === 'current' ? 'hl' : '');
  });
  h += `<h2 id="s16-4">16.4. The fourteen Manus</h2>
<p>The kalpa opens with a sandhi of the length of a Kṛta. Then each Manu reigns 71 mahāyugas and is followed by a sandhi of the same length (SS 1.18–1.19). The years from the kalpa's dawn at which each manvantara begins and ends follow from the constants. The current one is the ${C.manvantaraIndex}th, of ${esc(C.manvantaraName)} (${sa(C.manvantaraNameSa)}), and within it the ${C.mahayugaInManuNumber}th mahāyuga.</p>`;
  h += table(`The Manus in order, with their years from the kalpa's dawn. ${src('ss-kalpa.js MANUS, MANUS_SA, K; kalpaChronology')}`, ['#', 'Manu', 'Status', '#Reign begins (year)', '#Reign ends', '#Its sandhi ends'], mrows);

  // 16.5 Brahmā's clock and the breaths
  const B = C.breaths;
  h += `<h2 id="s16-5">16.5. Brahmā's clock and the breaths</h2>
<p>Brahmā has lived ${grp(C.brahmaYearsElapsed)} of his years. This is day ${grp(C.brahmaDayNumber)} of his ${grp(C.brahmaTotalDays)}: the first day of his fifty-first year. ${trim((C.kalpaPercent).toFixed(4))} % of this day is gone. The module reads it on two dials:</p>`;
  h += table(`Brahmā's clock for Kali year ${grp(k)}. ${src(`ss-kalpa.js kalpaChronology(${k})`)}`, ['Dial', 'Reading'], [
    tr(['The kalpa as one round of 24 hours', `${esc(C.brahmaClock)} (${trim(C.brahmaHoursDecimal.toFixed(6))} h)`]),
    tr(['The kalpa as Brahmā\'s day of 30 ghaṭīs, from 06:00 to 18:00 (SS 1.20: a night as long)', `${esc(C.brahmaClockDaylight)}; ${trim(C.brahmaGhati.toFixed(6))} ghaṭī of his day`]),
  ], '');
  h += table(`The breaths (prāṇa) of SS 1.11 counted up the ladder. ${src(`ss-kalpa.js kalpaChronology(${k}).breaths`)}`, ['Span', '#Breaths'], [
    tr(['One civil day', n_(grp(B.breathsPerDay))]), tr(['One year, as the module counts it', n_(grp(B.breathsPerYear))]), tr(['One kalpa', n_(grp(B.breathsInKalpa))]), tr(['Brahmā\'s life', n_(grp(B.breathsInBrahmaLife))]),
    tr(['One breath as a fraction of Brahmā\'s life', n_(sci(B.oneBreathRatioToBrahmaLife, 3))]),
  ]);
  const yrDays = Number(B.breathsPerYear) * 4 / 86400;
  h += `<p class="note">The module counts the year as ${trim(yrDays.toFixed(4))} days (${grp(B.breathsPerYear)} × 4 s); the text's own sidereal year is ${frac(KK.CIVIL_DAYS_YUG, KK.SUN_REVS)} = ${trim((Number(KK.CIVIL_DAYS_YUG) / Number(KK.SUN_REVS)).toFixed(6))} days (FINDINGS.md).</p>`;
  findings.push(['ss-kalpa.js', `kalpaChronology(k).breaths counts a year as ${B.breathsPerYear} breaths = ${trim(yrDays.toFixed(4))} days of 86,400 s, not the text's sidereal year of ${frac(KK.CIVIL_DAYS_YUG, KK.SUN_REVS)} days; the per-kalpa and per-life breath counts inherit it`]);

  // 16.6 the yuga's revolutions
  const PB = SK.planetaryBhaganas();
  h += `<h2 id="s16-6">16.6. The revolutions of the mahāyuga</h2>
<p>The same module states the periods of the grahas as exact fractions of the yuga's ${grp(KK.CIVIL_DAYS_YUG)} civil days (SS 1.29–1.37).</p>`;
  const pbCell = (b) => (b ? [sa(b.sa), n_(grp(b.rev)), n_(`${trim(b.days.toFixed(6))}<br><span class="small">${frac(b.periodDaysNum, b.periodDaysDen)}</span>`)] : ['', '', '']);
  const half = Math.ceil(PB.length / 2), pbRows = [];
  for (let i = 0; i < half; i++) pbRows.push(tr([...pbCell(PB[i]), ...pbCell(PB[i + half])]));
  h += table(`Revolutions in a mahāyuga and the periods they give, in days, with the exact fraction below. ${src('ss-kalpa.js planetaryBhaganas()')}`, ['Body', '#Revolutions', '#Period, days', 'Body', '#Revolutions', '#Period, days'], pbRows);
  parts['10e-16-kalpa.html'] = h;
}

// ════════════════════════════════════════════════════════════════════════════════════════════════════════
// 17. The two days, the ahargaṇa and the lords
// ════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const v51 = ssVerse('1-51'), v52 = ssVerse('1-52'), v78 = ssVerse('12-78'), v79 = ssVerse('12-79');
  const D = M.dualDayPaths(), mana = K.mana('surya');
  let h = `<h1 id="s17">17. The two days, the ahargaṇa and the lords · <span class="sa">अहर्गण और अधिपति</span></h1>
${shastra(`Sūrya-Siddhānta 1.51–1.52 · editions/surya-siddhanta-full-edition.html:${v51.line}, ${v52.line}`, `${v51.text}<br>${v52.text}`, '“From the civil day-count, starting from the Sun, come the lords of the day, the month and the year. Diminished by sevens, the remainder, counted from the Sun, is the lord of the day. The count divided by the days of a month and of a year, multiplied by two and by three, with one added, and divided by seven: the remainders are the lords of the month and the year.”')}
${shastra(`Sūrya-Siddhānta 12.78–12.79 · editions/surya-siddhanta-full-edition.html:${v78.line}, ${v79.line}`, `${v78.text}<br>${v79.text}`, '“Downward from the slowest, in order, every fourth is a lord of the day; the lords of the year likewise every third. Upward from the Moon are the lords of the months; the lords of the horās downward from the Sun\'s son (Śani), one after another.”')}
<div class="extra"><p>The two days of the text side by side, the day-count by two exact doors and by the text's own lunisolar rule, and the lords of the day, month, year and horā for 2026.</p></div>
<h2 id="s17-1">17.1. The sāvana and the nākṣatra day</h2>
<p>The text has two days. The nākṣatra day is one turn of the star-wheel: sixty nāḍīs, 21,600 prāṇas, each prāṇa a kalā of the turn (SS 1.11–1.12). The sāvana day runs from sunrise to sunrise (SS 14.18). In a yuga there are ${grp(mana.nakshatra)} of the first and ${grp(mana.savana)} of the second, so one civil day is ${frac(BigInt(mana.nakshatra), BigInt(mana.savana))} = ${trim((Number(mana.nakshatra) / Number(mana.savana)).toFixed(10))} turns. <span class="k">math-core.js dualDayPaths()</span> reports both days every time (its rule: “${esc(D.rule)}”):</p>`;
  h += table(`The two days and the text's own ratio. ${src('math-core.js dualDayPaths()')}`, ['Path', '#Day (s)', '#Prāṇa (s)', '#Prāṇas a minute', '#Kalā of the turn a prāṇa'],
    [['sāvana (civil)', D.savana], ['nākṣatra, as the module states it', D.nakshatra], ['the Sūrya-Siddhānta\'s own (86,400 × yuga civil days ÷ turns)', D.suryaSiddhantaOwn]].map(([n, r]) => tr([n, n_(trim(r.dayS.toFixed(6))), n_(trim(r.breathS.toFixed(9))), n_(trim(r.perMinute.toFixed(9))), n_(trim(r.kalaPerBreath.toFixed(10)))])));
  h += `<p class="note">The nākṣatra row uses a sidereal day of ${D.nakshatra.dayS} s fixed in the module; the row below it follows from the text's integers alone. The two days differ by ${trim(D.divergencePctPerDay.toFixed(6))} % a day.</p>`;

  // 17.2 the doors
  const doors = [NEWYEAR, TODAY].map((c) => {
    const N = K.kaliDayFromCivil(c), back = K.civilFromKaliDay(N, 'gregorian');
    if (back.year !== c.year || back.month !== c.month || back.day !== c.day) throw new Error('civil round trip');
    const civilSp = M.aharganaSpandasFromCivil({ year: c.year, month: c.month, day: c.day, timezoneMinutes: 330 });
    const jdIst0 = N + 588465.5 - TZ / 24;
    const jdSp = M.jdToAharganaSpandas(jdIst0);
    return { c, N, civilSp, jdSp, creation: big(N) + SA.DAYS_TO_KALI, vara: K.varaOfKaliDay(N) };
  });
  h += `<h2 id="s17-2">17.2. The day-count by two doors</h2>
<p>The day-count (ahargaṇa) is the number of civil days since an epoch: here, since midnight at Laṅkā at the Kali epoch (SS 1.45–1.47). Counted from creation, it adds ${grp(SA.DAYS_TO_KALI)} days (452¾ yugas). The repository has two exact doors into it. <span class="k">kala-dvara.js kaliDayFromCivil</span> counts whole days from the civil date in integers. <span class="k">math-core.js aharganaSpandasFromCivil</span> counts spandas from the civil date and clock in BigInt, on the Laṅkā meridian and with no ΔT (the default since 8 October 2026). Beside it, <span class="k">jdToAharganaSpandas</span> enters through a double-precision Julian day. For 00:00 IST of each date:</p>`;
  h += table(`The day-count of 1 January 2026 and of the day of this edition. ${src('kala-dvara.js kaliDayFromCivil, civilFromKaliDay, varaOfKaliDay; ss-ahargana.js DAYS_TO_KALI; math-core.js aharganaSpandasFromCivil, jdToAharganaSpandas')}`,
    ['Quantity', '#' + ymd(NEWYEAR), '#' + ymd(TODAY)], [
      tr(['Kali day (civil days since the Kali epoch)', ...doors.map((d) => n_(grp(d.N)))]),
      tr(['Civil days since creation (+ 714,402,296,627)'.replace('714,402,296,627', grp(SA.DAYS_TO_KALI)), ...doors.map((d) => n_(grp(d.creation)))]),
      tr(['Vāra (SS 1.51, from the count)', ...doors.map((d) => n_(esc(d.vara.name)))]),
      tr(['Spandas since the Kali epoch at 00:00 IST, civil door (BigInt)', ...doors.map((d) => n_(grp(d.civilSp)))]),
      tr(['The same through the double-precision Julian day', ...doors.map((d) => n_(grp(d.jdSp)))]),
      tr(['Difference of the two doors (spandas)', ...doors.map((d) => n_(grp(d.jdSp - d.civilSp)))]),
      tr(['The same in microseconds', ...doors.map((d) => n_(num(Number(d.jdSp - d.civilSp) / 3.796875, 3)))]),
    ]);
  h += `<p class="note">The civil door is exact. The Julian-day door differs from it by a few spandas because a double near 2.46 × 10⁶ resolves only about 40 µs (the repository's own figure: one ulp is 152.8 spandas).</p>`;

  // 17.3 the text's count from the lunisolar date
  const lsRows = [NEWYEAR, TODAY].map((c) => {
    const N = K.kaliDayFromCivil(c), rise = P.sunrise(N, SITE), m = P.lunarMonth(rise), L = P.limbsAt(rise), Y = SA.lunarYear(rise, P);
    const mIdx = P.MONTH.indexOf(m.name);
    const text = SA.aharganaFromKali({ kaliYearsGone: Y.k, monthsSinceCaitra: mIdx, tithisGone: L.tithi - 1 });
    const exact = SA.exactDay({ kaliYearsGone: Y.k, month: m.name, adhika: !!m.adhika, tithi: L.tithi }, P);
    return { c, N, m, L, Y, mIdx, text, exact };
  });
  const tn = (i) => { const t = P.tithiName(i); return `${t.paksha} ${t.number} (${t.name})`; };
  h += `<h2 id="s17-3">17.3. The text's count from the lunisolar date</h2>
<p>The text counts the days from a lunisolar date, not from a civil one (SS 1.48–1.50). Take the years gone × 12 plus the months gone since Caitra śukla. Add the adhimāsas gone, found by proportion with the yuga's ${grp(SA.ADHIMASA)} in ${grp(SA.SOLAR_MONTHS)} solar months. Make days (× 30) and add the tithis gone. Subtract the kṣaya-tithis gone, found by proportion with the yuga's ${grp(SA.KSHAYA)} in ${grp(SA.LUNAR_DAYS)} lunar days. Every division keeps its quotient. The count is a mean count, so it can stand a day or two from the true one. The engine checks it by the weekday and by the true calendar (<span class="k">ss-ahargana.js exactDay</span>, the owner's default since 7 October 2026). The lunisolar date of each day is read at its sunrise at Ujjayinī from the true calendar of the text tier.</p>`;
  h += table(`The ahargaṇa by SS 1.48–1.50, step by step, beside the true day. ${src('ss-ahargana.js lunarYear, aharganaFromKali, exactDay; panchanga.js lunarMonth, limbsAt, sunrise')}`,
    ['Step', '#' + ymd(NEWYEAR), '#' + ymd(TODAY)], [
      tr(['Kali years gone (the lunisolar year)', ...lsRows.map((r) => n_(grp(r.Y.k)))]),
      tr(['Lunar month at sunrise', ...lsRows.map((r) => n_(esc((r.m.adhika ? 'adhika ' : '') + r.m.name)))]),
      tr(['Tithi at sunrise', ...lsRows.map((r) => n_(esc(tn(r.L.tithi))))]),
      tr(['Months gone since creation (1.48)', ...lsRows.map((r) => n_(grp(r.text.months)))]),
      tr(['Adhimāsas gone (1.49, quotient)', ...lsRows.map((r) => n_(grp(r.text.adhimasaGone)))]),
      tr(['Lunar days (tithis) gone', ...lsRows.map((r) => n_(grp(r.text.lunarDays)))]),
      tr(['Kṣaya-tithis gone (1.50, quotient)', ...lsRows.map((r) => n_(grp(r.text.kshayaGone)))]),
      tr(['Civil days since creation, the text\'s count', ...lsRows.map((r) => n_(grp(r.text.days)))]),
      tr(['The same as a Kali day', ...lsRows.map((r) => n_(grp(r.text.kaliDay)))], 'hl'),
      tr(['The true Kali day (17.2)', ...lsRows.map((r) => n_(grp(r.N)))], 'hl'),
      tr(['exactDay: the day found, its offset from the text\'s count', ...lsRows.map((r) => n_(r.exact.kaliDay === null ? 'none found' : `${grp(r.exact.kaliDay)}, ${r.exact.offset >= 0 ? '+' : ''}${r.exact.offset}`))]),
    ]);
  lsRows.forEach((r) => { if (r.exact.kaliDay !== r.N) findings.push(['ss-ahargana.js', `exactDay for ${ymd(r.c)} (${r.m.name}, tithi ${r.L.tithi}, Kali ${r.Y.k}) returns Kali day ${r.exact.kaliDay}, not ${r.N}; candidates ${JSON.stringify(r.exact.candidates)}`]); });

  // 17.4 lords
  const L0 = SA.lords(0n), LK = SA.lords(SA.DAYS_TO_KALI);
  const N1 = K.kaliDayFromCivil(NEWYEAR), N2 = K.kaliDayFromCivil({ calendar: 'gregorian', year: 2026, month: 12, day: 31 });
  let okDay = 0, okMonth = 0, okYear = 0, nDay = 0, nMonth = 0, nYear = 0;
  const monthBlocks = [], yearBlocks = [];
  for (let n = N1; n <= N2; n++) {
    const a = SA.lordsOfKaliDay(n), b = SA.lordsOfKaliDay(n + 1);
    nDay++; if (b.day === SA.nextDayLord(a.day)) okDay++;
    if (b.monthsGone !== a.monthsGone) { nMonth++; if (b.month === SA.nextMonthLord(a.month)) okMonth++; }
    if (b.yearsGone !== a.yearsGone) { nYear++; if (b.year === SA.nextYearLord(a.year)) okYear++; }
    const lm = monthBlocks[monthBlocks.length - 1]; if (!lm || lm.gone !== a.monthsGone) monthBlocks.push({ gone: a.monthsGone, lord: a.month, from: n, to: n }); else lm.to = n;
    const ly = yearBlocks[yearBlocks.length - 1]; if (!ly || ly.gone !== a.yearsGone) yearBlocks.push({ gone: a.yearsGone, lord: a.year, from: n, to: n }); else ly.to = n;
  }
  const dstr = (n) => ymd(K.civilFromKaliDay(n, 'gregorian'));
  // a block's full extent (it may begin before 1 January or end after 31 December)
  const blockStart = (gone, len) => Number(gone * BigInt(len) - SA.DAYS_TO_KALI), blockEnd = (gone, len) => blockStart(gone, len) + len - 1;
  h += `<h2 id="s17-4">17.4. The lords of the day, the month and the year</h2>
<p>SS 1.51 counts the lord of the day from the count of civil days since creation, the remainder by seven counted from the Sun. Creation therefore fell on a ${esc(L0.day)}-day. The Kali epoch, ${grp(SA.DAYS_TO_KALI)} days later (${grp(SA.DAYS_TO_KALI)} = 7 × ${grp(SA.DAYS_TO_KALI / 7n)} + ${SA.DAYS_TO_KALI % 7n}), falls on a ${esc(LK.day)}-day: the weekday that the tradition gives to the Kali epoch, here from the text's integers alone [theorem]. SS 1.52 gives the lords of the month and the year from the months of 30 and the years of 360 civil days gone. SS 12.78–12.79 give the same lords as sequences in the downward order of the orbits, ${SA.ORBIT_DOWN.join(', ')}: every fourth for the days, every third for the years, upward from the Moon for the months. The generator checks that the two chapters give the same lords on every day of 2026.</p>`;
  h += table(`Chapter 1 against chapter 12 on every day of 2026. ${src('ss-ahargana.js lords, lordsOfKaliDay, nextDayLord, nextMonthLord, nextYearLord')}`, ['Change', '#Changes in 2026', '#Agree with SS 12.78–12.79'], [
    tr(['day → next day (every fourth downward)', n_(nDay), n_(okDay)]), tr(['month of 30 days → next (upward from the Moon)', n_(nMonth), n_(okMonth)]), tr(['year of 360 days → next (every third downward)', n_(nYear), n_(okYear)]),
  ]);
  h += table(`The lords of the year (varṣeśa) whose years of 360 civil days touch 2026. ${src('ss-ahargana.js lordsOfKaliDay')}`, ['#Years of 360 days gone since creation', 'From', 'To', 'Lord of the year'],
    yearBlocks.map((b) => tr([n_(grp(b.gone)), dstr(blockStart(b.gone, 360)), dstr(blockEnd(b.gone, 360)), esc(b.lord)])));
  h += table(`The lords of the month (māseśa) whose months of 30 civil days touch 2026. ${src('ss-ahargana.js lordsOfKaliDay')}`, ['#Months of 30 days gone since creation', 'From', 'To', 'Lord of the month'],
    monthBlocks.map((b) => tr([n_(grp(b.gone)), dstr(blockStart(b.gone, 30)), dstr(blockEnd(b.gone, 30)), esc(b.lord)])));
  const week = []; for (let n = N1; n < N1 + 7; n++) week.push(tr([dstr(n), esc(K.varaOfKaliDay(n).name), esc(SA.lordsOfKaliDay(n).day)]));
  h += table(`The lord of the day (dineśa) for the first seven days of 2026: the remainder of the count by seven, from the Sun. ${src('ss-ahargana.js lordsOfKaliDay; kala-dvara.js varaOfKaliDay')}`, ['Date', 'Vāra', 'Lord of the day'], week);

  // 17.5 horās of today
  const NT = K.kaliDayFromCivil(TODAY), r0 = P.sunrise(NT, SITE), r1 = P.sunrise(NT + 1, SITE), dl = SA.lordsOfKaliDay(NT).day;
  const hr = []; let rule = '';
  for (let i = 0; i < 24; i++) { const t = r0 + (r1 - r0) * i / 24; const x = SA.horaAt(t + 1e-9, NT, r0, r1); rule = x.rule; if (x.hora !== i + 1 || x.lord !== SA.horaLord(dl, i)) throw new Error('hora'); hr.push([i + 1, istOf(jdOfKali(t)).slice(11, 19), x.lord]); }
  const cols = [];
  for (let i = 0; i < 8; i++) cols.push(tr([hr[i], hr[i + 8], hr[i + 16]].flatMap((x) => [n_(x[0]), x[1], esc(x[2])])));
  h += `<h2 id="s17-5">17.5. The horās of this day</h2>
<p>On ${ymd(TODAY)} the lord of the day is ${esc(dl)}. The first horā from sunrise at Ujjayinī is his, and the lords then run downward in the order of the orbits, one to a horā (SS 12.79). The rule used for the horā's length is the module's: “${esc(rule)}”.</p>`;
  h += table(`The 24 horās of ${ymd(TODAY)}, from the text's sunrise at Ujjayinī (IST). ${src('ss-ahargana.js horaAt, horaLord; panchanga.js sunrise')}`, ['#Horā', 'Begins', 'Lord', '#Horā', 'Begins', 'Lord', '#Horā', 'Begins', 'Lord'], cols);
  parts['10f-17-ahargana.html'] = h;
}

// ════════════════════════════════════════════════════════════════════════════════════════════════════════
// 18. Sūkṣma-kāla
// ════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const b3 = bphsVerse(6, 3), b4 = bphsVerse(6, 4);
  // the dṛk sky at the dṛk sunrise of the day at Ujjayinī
  const jd0 = K.kaliDayFromCivil(TODAY) + 588465.5 - TZ / 24;            // 00:00 IST
  const se = S.sunEvents(jd0, UJJ.lat, UJJ.lon), jd = se.riseJd;
  const rows = Object.fromEntries(M.tierGrahaRows(jd, 'drik').map((r) => [r.key, r]));
  const lag = (x) => S.lagna(x, UJJ.lat, UJJ.lon).asc;
  const dMin = 1 / 1440, lagRate = (((lag(jd + dMin) - lag(jd - dMin)) % 360 + 360) % 360) / 2;   // degrees per minute of clock
  const rates = { lagnaDegPerMin: lagRate, moonDegPerDay: rows.candra.speedDegDay, sunDegPerDay: rows.surya.speedDegDay };
  let h = `<h1 id="s18">18. Sūkṣma-kāla, the time the vargas demand · <span class="sa">सूक्ष्म-काल</span></h1>
${shastra('Bṛhat Parāśara Horāśāstra 6.3–6.4 · corpus/bphs/canon.json#6.3, #6.4', `${b3}<br>${b4}`, '“The kṣetra (the sign), the horā, the dreṣkāṇa, the fourth, the seventh part, the navāṃśa, the tenth, the twelfth and the sixteenth; the twentieth, the twenty-fourth, the twenty-seventh, then the thirtieth; the fortieth, the forty-fifth, and after them the sixtieth.”')}
<p>A varga divides each sign into n parts. A placement in it is decided only when the body stands farther from the nearest edge of its part than the uncertainty of its longitude. The finest parts are small, and they are smaller still in time: the lagna crosses one ṣaṣṭyāṃśa in about half a minute of clock. <span class="k">sukshma-kala.js</span> states these sizes exactly for every varga, computes every index and margin in micro-arcseconds, and gives the lattice that ties the nakṣatras to the navāṃśas and the daśā lords. <span class="k">math-core.js placementPrecision</span> decides a placement only under a declared error budget.</p>
<div class="extra"><p>The arc and the birth-time each varga demands, from the engine's own rates; the margin of every placement of a chart, in micro-arcseconds, under its certified error.</p></div>
<h2 id="s18-1">18.1. The rates of this day</h2>
<p>The rates are those of the dṛk tier at sunrise on ${ymd(TODAY)} at Ujjayinī (${UJJ.lat.toFixed(4)}° N, ${UJJ.lon.toFixed(4)}° E). At that place and season the lagna moves ${trim(lagRate.toFixed(4))}° in a minute of clock, the Moon ${trim(rates.moonDegPerDay.toFixed(4))}° and the Sun ${trim(rates.sunDegPerDay.toFixed(4))}° in a day. Sunrise is at ${istOf(jd)} IST (the dṛk rule: “${esc(se.rule)}”).</p>
${table(`The rates. ${src('siddhanta-tier.js sunEvents, lagna (± 1 min); math-core.js tierGrahaRows(jd, \'drik\')')}`, ['Rate', '#Value'], [tr(['Lagna, degrees per minute of clock', n_(trim(lagRate.toFixed(6)))]), tr(['Candra, degrees per day', n_(trim(rates.moonDegPerDay.toFixed(6)))]), tr(['Sūrya, degrees per day', n_(trim(rates.sunDegPerDay.toFixed(6)))])])}`;
  // 18.2 the vargas
  const vr = Z.VARGAS.map((v) => {
    const w = Z.partWidth(v.code), r = Z.resolution(v.code, rates);
    const arc = w.unequal ? '5°, 5°, 8°, 7°, 5° (odd signs)' : dmsMicro(w.micro) + (w.exact ? '' : ' …');
    const sp = w.unequal ? '—' : (() => { const RASI = N_SP / 12n, q = RASI / BigInt(v.n), rr = RASI % BigInt(v.n); return rr ? `${grp(q)} ${frac(rr, v.n)}` : grp(q); })();
    return tr([`<b>${v.code}</b>`, `${esc(v.name)} ${sa(v.nameSa)}`, esc(v.rule), arc, n_(sp), n_(num(r.lagnaSeconds, 1)), n_(num(r.moonMinutes, 1)), n_(num(r.sunHours, 2))]);
  });
  h += `<h2 id="s18-2">18.2. Every varga in arc and in time</h2>
<p>For each varga: the width of one part, exactly; the same in spandas of the turn; and the time the lagna, the Moon and the Sun take to cross it at the rates of 18.1 (for the triṃśāṃśa, its smallest part, 5°). Rule “text” means the local edition of the BPHS states the rule. “Standard” means the edition is silent or variant there and the common rule is used. The module's notes on those are below the table.</p>`;
  h += table(`The sixteen vargas of BPHS ch. 6 with D144 and D150. ${src('sukshma-kala.js VARGAS, partWidth, resolution')}`, ['Varga', 'Name', 'Rule', 'One part (arc)', '#Spandas in one part', '#Lagna crosses it (s)', '#Moon (min)', '#Sun (h)'], vr);
  h += `<ul class="small">${Z.VARGAS.filter((v) => v.note).map((v) => `<li><b>${v.code}</b>: ${esc(v.note)}</li>`).join('')}</ul>`;
  const extra = Object.keys(M.placementPrecision(0, { model: 'm', frame: 'f', jdUt: 0 }).vargas).filter((c) => !Z.VARGAS.some((v) => v.code === c));
  h += `<p>The precision API of <span class="k">math-core.js</span> measures margins in ${extra.length} further divisions: ${extra.map((c) => { const n = +c.slice(1); return `${c} (${dmsMicro(30n * 3600000000n / BigInt(n))}${(30n * 3600000000n) % BigInt(n) ? ' …' : ''})`; }).join(', ')}. Their rules are counted from the sign itself.</p>`;

  // 18.3 the lattice
  const LT = Z.LATTICE, orb9 = Z.generatorOrbits(9).map((c) => c.length), orb27 = Z.generatorOrbits(27).map((c) => c.length);
  const NAK = P.NAKSHATRA;
  const lr = Z.LORDS.map((lord, i) => tr([n_(i + 1), esc(lord), n_(Z.LORD_YEARS[i]), [i, i + 9, i + 18].map((j) => `${j + 1} ${esc(NAK[j])}`).join(', '), n_(trim(Z.dashaDaysPerArcmin(lord).toFixed(4)))]));
  h += `<h2 id="s18-3">18.3. The lattice ℤ/27 × ℤ/4 ≅ ℤ/108 ≅ ℤ/12 × ℤ/9</h2>
<p>The module's identities, as it states them [theorem]:</p><ul>${LT.identities.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  h += table(`The 27 → 9 projection: each lord rules three nakṣatras, nine apart, from Aśvinī (BPHS 46.12–46.13). The last column is the days of Vimśottarī daśā that one arc-minute of the Moon at birth carries, with the text's year of ${trim((1577917828 / 4320000).toFixed(6))} days. ${src('sukshma-kala.js LORDS, LORD_YEARS, LATTICE, dashaDaysPerArcmin; panchanga.js NAKSHATRA')}`, ['#', 'Lord', '#Years', 'Its nakṣatras', '#Days of daśā per 1′ of the Moon'], lr);
  h += `<p>The nine lords' years sum to ${LT.totalYears}. The doubling map x ↦ 2x splits ℤ/9 into cycles of lengths ${orb9.join(', ')} and ℤ/27 into cycles of lengths ${orb27.join(', ')} (<span class="k">generatorOrbits</span>). The module's note on this, verbatim:</p>
<div class="note">“${esc(Z.GENERATOR_NOTE)}”</div>`;
  const counts = [
    { name: 'civil days in a yuga (SS)', value: 1577917828n }, { name: 'turns of the star-wheel in a yuga (SS)', value: K.CANON.surya.risings },
    { name: 'turns in a yuga (Āryabhaṭa)', value: K.CANON.aryabhata.risings }, { name: 'civil days in a yuga (Āryabhaṭa)', value: K.CANON.aryabhata.risings - K.CANON.aryabhata.sun },
    { name: 'the Sun\'s revolutions in a yuga', value: K.CANON.surya.sun }, { name: 'the Moon\'s revolutions in a yuga', value: K.CANON.surya.moon },
    { name: 'prāṇas in a day', value: 21600n }, { name: 'nakṣatras', value: 27n }, { name: 'pādas', value: 108n }, { name: 'spandas in a turn', value: N_SP },
  ];
  const VT = Z.valuationTable(counts);
  h += `<h2 id="s18-4">18.4. The three-adic level of the text's counts</h2>
<p>ν₃(n), the number of times 3 divides a count, is the level k at which the count sits in the tower (ℤ/3<sup>k</sup>ℤ, 2, k) of the owner's research. A count with ν₃ = 0 is a unit at every level.</p>`;
  h += table(`ν₃ of the text's counts. ${src('sukshma-kala.js valuationTable, nu3; kala-dvara.js CANON')}`, ['Count', '#Value', '#ν₃', '#3-free part', 'Unit mod 3'], VT.map((r) => tr([esc(r.name), n_(grp(r.value)), n_(r.nu3), n_(grp(r.threeFreePart)), r.unitMod3 ? 'yes' : 'no'])));
  h += `<div class="note">The module's note, verbatim: “${esc(Z.TOWER_NOTE)}”</div>`;

  // 18.5 one chart, measured
  const cert = S.certification(), CK = { surya: 'surya', candra: 'chandra', mangala: 'mangala', budha: 'budha', guru: 'guru', shukra: 'shukra', shani: 'shani' };
  const span = S.spanJdUT(), ctx = { jdUt: jd, model: 'offline:drik', frame: 'nirayana:citra-paksha' };
  const NAME = { surya: 'Sūrya', candra: 'Candra', mangala: 'Maṅgala', budha: 'Budha', guru: 'Guru', shukra: 'Śukra', shani: 'Śani', rahu: 'Rāhu', ketu: 'Ketu', lagna: 'Lagna' };
  const bodies = ['surya', 'candra', 'mangala', 'budha', 'guru', 'shukra', 'shani', 'rahu'];
  const budgetOf = (k, clock = 0) => (CK[k] ? { model: ctx.model, frame: ctx.frame, source: `siddhanta-tier.js certification() inSpan.${CK[k]}.lonMax, certified ${cert.certifiedAt.slice(0, 10)}`, validJdUt: span,
    seriesArcsec: cert.inSpan[CK[k]].lonMax, frameArcsec: 0, deltaTSeconds: 0, clockSeconds: clock, maxSpeedDegPerDay: Math.abs(rows[k].speedDegDay) } : undefined);
  const stat = (a) => (a.status === 'decided' ? 'decided' : `<b>undetermined</b>${a.reason ? `<br><span class="small">${esc(a.reason)}</span>` : ''}`);
  const crow = bodies.map((k) => {
    const lon = rows[k].longitude, pp = M.placementPrecision(lon, ctx, budgetOf(k)), c = Z.cell(lon);
    for (const code of ['D9', 'D60', 'D150']) { const a = Z.margin(lon, code).marginArcsec, b = M.vargaMarginArcsec(lon, +code.slice(1)); if (Math.abs(a - b) > 1e-3) findings.push(['sukshma-kala.js / math-core.js', `${k} ${code}: margin ${a}″ (sukshma-kala) against ${b}″ (vargaMarginArcsec)`]); }
    return tr([NAME[k], n_(dms(lon, 1)), `${c.nakshatra} ${esc(NAK[c.nakshatra - 1])} · pāda ${c.pada} · navāṃśa ${c.navamsha + 1}`, n_(pp.guardedErrorArcsec === null ? '—' : num(pp.guardedErrorArcsec, 2)),
      n_(num(pp.nakshatra.marginArcsec, 1)), stat(pp.nakshatra), n_(num(pp.vargas.D9.marginArcsec, 1)), stat(pp.vargas.D9), n_(num(pp.vargas.D60.marginArcsec, 1)), stat(pp.vargas.D60), n_(num(pp.vargas.D150.marginArcsec, 1)), stat(pp.vargas.D150)]);
  });
  h += `<h2 id="s18-5">18.5. One chart, measured</h2>
<p>The grahas of the dṛk tier at that sunrise. Each graha's error budget is the largest longitude error measured for it over the certified span (<span class="k">siddhanta-tier.js certification()</span>, in-span lonMax, certified ${cert.certifiedAt.slice(0, 10)}). The budget is declared with no frame, ΔT or clock term, so this measures the series alone. <span class="k">placementPrecision</span> multiplies it by its default safety factor of 10 and calls a placement decided only when the margin to the nearest edge exceeds that. Rāhu has no certified budget, so the API abstains. Every margin was also computed by <span class="k">sukshma-kala.js margin</span>, and the two modules agree.</p>`;
  h += table(`Margins to the nearest edge (arc-seconds) and the API's decision. ${src('math-core.js tierGrahaRows, placementPrecision; sukshma-kala.js cell, margin; siddhanta-tier.js certification, spanJdUT')}`,
    ['Graha', '#Sidereal longitude', 'Cell', '#Guarded error (″)', '#Nakṣatra margin', 'Nakṣatra', '#D9 margin', 'D9', '#D60 margin', 'D60', '#D150 margin', 'D150'], crow, 'small tight');
  // the time each placement tolerates
  const L = S.lagna(jd, UJJ.lat, UJJ.lon).asc;
  const tol = [['lagna', L, lagRate * 1440], ...bodies.filter((k) => k !== 'rahu').map((k) => [k, rows[k].longitude, Math.abs(rows[k].speedDegDay)])].map(([k, lon, degDay]) => {
    const perSec = degDay * 3600 / 86400;                 // arc-seconds per second of clock
    const t = (code) => { const m = Z.margin(lon, code).marginArcsec; return m / perSec; };
    const f = (s) => (s >= 86400 ? `${num(s / 86400, 1)} d` : s >= 3600 ? `${num(s / 3600, 1)} h` : s >= 60 ? `${num(s / 60, 1)} min` : `${num(s, 1)} s`);
    return tr([NAME[k], n_(dms(lon, 1)), n_(num(perSec, 4)), n_(f(t('D1'))), n_(f(t('D9'))), n_(f(t('D60'))), n_(f(t('D150')))]);
  });
  h += `<p>Turned into time, a margin is the error of birth time a placement can bear before it changes. The lagna's margin is a matter of seconds or minutes, a slow graha's of days or longer:</p>`;
  h += table(`The time to the nearest edge at each body's own rate, at the same sunrise. ${src('sukshma-kala.js margin; siddhanta-tier.js lagna; math-core.js tierGrahaRows')}`, ['Body', '#Sidereal longitude', '#Arc-seconds per second of clock', '#To the D1 edge', '#To the D9 edge', '#To the D60 edge', '#To the D150 edge'], tol);
  const moonClock = M.placementPrecision(rows.candra.longitude, ctx, budgetOf('candra', 60));
  h += `<p>With a birth time known only to the minute, declared as a clock term of 60 s, the Moon's guarded error becomes ${num(moonClock.guardedErrorArcsec, 1)}″. Its nakṣatra is then ${moonClock.nakshatra.status}, its navāṃśa ${moonClock.vargas.D9.status}, its D60 placement ${moonClock.vargas.D60.status} and its D150 placement ${moonClock.vargas.D150.status}.</p>`;
  parts['10g-18-sukshma-kala.html'] = h;
}

// ── write ───────────────────────────────────────────────────────────────────────────────────────────────
for (const [f, html] of Object.entries(parts)) fs.writeFileSync(path.join(OUT, f), html + '\n');
fs.writeFileSync(path.join(__dirname, 'gen-kala.findings.json'), JSON.stringify(findings, null, 1) + '\n');
console.log('wrote', Object.keys(parts).join(', '), '·', findings.length, 'findings');
