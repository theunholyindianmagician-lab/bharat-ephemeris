// gen-ekayantra.cjs — Khaṇḍa VII (chapters 40–46): the one engine — the final spanda lattice, the bandha of the
// Sun and Moon and the month to 27 decimals, NASA in one frame, the text tier bound, the cycles and locks, Rāhu and Ketu as the
// Moon's crossings, and the engines ranked. Every number in parts/10zg…10zn is produced here (run: node gen-ekayantra.cjs): the engine
// (bharat-ephemeris: SSP and bharat-ephemeris-offline joined on 2026-10-30) is this repository — its records are read at its commit
// (git show HEAD:), its modules are loaded only after git reports them unmodified; the owner's sky is bharat-ephemeris-offline's dṛk
// tier (math-core.js, siddhanta-tier.js: it has no counterpart in the engine); the day and the site come from yantra/meridian.js (D13).
// The A-to-Z engine run of 2026-10-29 (chapter 46's table) was read from ~/Mahakaal/sarva-pariksha, which is no longer on disk: when
// it is absent the table is carried unchanged from the committed part, and the page says so.
const path = require('path'), fs = require('fs'), crypto = require('crypto'), { execFileSync } = require('child_process');
const SRC = require('../tools/sources.cjs');   // the one root (BE_SOURCES, default inside the engine) for what is not the engine
const SSP = path.resolve(__dirname, '..') + '/', R = SSP + 'yantra/patha/';   // SSP: the one engine's root; R: its text tier
const BEO = SRC.source('bharat-ephemeris-offline');                                       // the dṛk tier only
const MER = require('../yantra/meridian.js');
const OUT = path.join(__dirname, 'parts');
const git = (repo, ...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1 << 30 });
const headOf = (repo) => { const [h, d] = git(repo, 'log', '-1', '--format=%h %cs').trim().split(' '); return { h, d }; };
const atHead = (repo, f) => git(repo, 'show', `HEAD:./${f}`);
const S = headOf(SSP), BEOH = headOf(BEO);
const LIVE = ['yantra/spanda-lattice.js', 'yantra/bija-samskara.js', 'yantra/purnanka-graha-engine.js', 'yantra/rahu-ketu-sandhi.js', 'yantra/purnanka-bandha-tantra.js', 'yantra/madhava-ganita.js',
  'yantra/udaya-bija.js', 'yantra/meridian.js', 'yantra/patha/ss-chakra.js', 'yantra/patha/ss-graha.js', 'yantra/patha/sphuta.js', 'yantra/patha/ss-grahana.js', 'yantra/patha/kala-dvara.js',
  'yantra/bija-patra.json', 'yantra/candra-bandha.json', 'yantra/patha-bandha.json', 'yantra/rahu-ketu-sandhi.json', 'yantra/udaya-bija.json'];
{ const d = git(SSP, 'status', '--porcelain', '--', ...LIVE).trim(); if (d) throw new Error(`gen-ekayantra: engine files differ from their commit:\n${d}`); }
const J = (f) => JSON.parse(atHead(SSP, f));
const sha12f = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 12);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const grp = (x) => (typeof x === 'bigint' || (typeof x === 'string' && /^-?\d+$/.test(x)) || Number.isInteger(x) ? BigInt(x).toLocaleString('en-US') : String(x));
const src = (what, commit = `bharat-ephemeris ${S.h}`) => `<span class="src">source: ${what} · ${commit}</span>`;
const table = (cap, head, rows, cls = 'small') => `<table class="${cls}"><caption>${cap}</caption><thead><tr>${head.map((h) => (h.startsWith('#') ? `<th class="n">${h.slice(1)}</th>` : `<th>${h}</th>`)).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
const tr = (cells, cls = '') => `<tr${cls ? ` class="${cls}"` : ''}>${cells.map((c) => (c && typeof c === 'object' ? `<td class="${c.c}">${c.v}</td>` : `<td>${c}</td>`)).join('')}</tr>`;
const n_ = (v) => ({ c: 'n', v });
const shastra = (loc, v, t) => `<div class="shastra"><div class="loc">${loc}</div><div class="v">${v}</div><div class="t">${t}</div></div>`;
const SSED = atHead(R, 'editions/surya-siddhanta-full-edition.html').split('\n');
const ssVerse = (id) => { const i = SSED.findIndex((l) => l.includes(`id="v${id}"`)); if (i < 0) throw new Error('no SS verse ' + id); let j = i; while (!SSED[j].includes('<div class="sa">')) j++;
  return { text: SSED[j].replace(/^.*?<div class="sa">/, '').replace(/<\/div>.*$/, '').replace(/\s*<br\/?>\s*/g, '<br>'), line: j + 1 }; };
const ssBox = (ids, t) => { const v = ids.map(ssVerse); return shastra(`Sūrya-Siddhānta ${ids.map((i) => i.replace('-', '.')).join(', ')} · yantra/patha/editions/surya-siddhanta-full-edition.html:${v.map((x) => x.line).join(', ')} · ${S.h}`, v.map((x) => x.text).join('<br>'), t); };
const f = (x, d) => (x === null || x === undefined ? '—' : Number(x).toFixed(d));
const parts = {};

// ── the engine, loaded at its commit ──
const SL = require(SSP + 'yantra/spanda-lattice.js'), N = BigInt(SL.N_SPANDAS);                 // D1: the lattice, as the engine states it
const BM = require(SSP + 'yantra/bija-samskara.js'), E = require(SSP + 'yantra/purnanka-graha-engine.js'), { Q } = SL;
const T = require(SSP + 'yantra/purnanka-bandha-tantra.js'), X = require(SSP + 'yantra/patha/ss-chakra.js'), K = require(SSP + 'yantra/patha/kala-dvara.js');
const RKS = require(SSP + 'yantra/rahu-ketu-sandhi.js');
const kali = (y, m, d) => K.kaliDayFromCivil({ calendar: 'gregorian', year: y, month: m, day: d });
const civ = (t) => { const c = K.civilFromKaliDay(Math.floor(t), 'gregorian'); return `${c.year}-${String(c.month).padStart(2, '0')}-${String(c.day).padStart(2, '0')}`; };
const TODAY = kali(2026, 11, 14);
const REC = J('yantra/bija-patra.json'), CB = J('yantra/candra-bandha.json'), PB = J('yantra/patha-bandha.json'), RK = J('yantra/rahu-ketu-sandhi.json');
const CMP = J('tulana/compare-bija-nasa.json'), CPP = J('tulana/compare-patha-nasa.json'), CRK = J('tulana/compare-rahuketu-nasa.json');
const COMMITS = git(SSP, 'log', '--since=2026-10-30', '--format=%h|%cs|%s').trim().split('\n').map((l) => l.split('|'));
// a part as committed (for a section whose source is no longer on disk: carried unchanged, and said so)
const committedPart = (file) => { try { return git(SSP, 'show', `HEAD:pustaka/parts/${file}`); } catch (e) { return ''; } };
const KEYS = ['surya', 'candra', 'mangala', 'budha', 'guru', 'shukra', 'shani'];
const NM = { surya: 'Sūrya', candra: 'Candra', mangala: 'Maṅgala', budha: 'Budha', guru: 'Guru', shukra: 'Śukra', shani: 'Śani' };
const RASHI = ['Meṣa', 'Vṛṣabha', 'Mithuna', 'Karka', 'Siṃha', 'Kanyā', 'Tulā', 'Vṛścika', 'Dhanu', 'Makara', 'Kumbha', 'Mīna'];
const dms = (x) => { const a = ((x % 360) + 360) % 360, r = Math.floor(a / 30), d = a - 30 * r, D = Math.floor(d), m = (d - D) * 60, M = Math.floor(m), s = (m - M) * 60; return `${RASHI[r]} ${D}°${String(M).padStart(2, '0')}′${s.toFixed(1).padStart(4, '0')}″`; };
const wrap = (x) => ((x % 360) + 540) % 360 - 180;

// ═══════════════════════════════ Khaṇḍa VII — the opening ═══════════════════════════════
parts['10zg-khanda-7.html'] = `<section class="khanda"><h1 id="k7">Khaṇḍa VII · Eka-yantra, the one engine · <span class="sa">एक यन्त्र</span></h1>
${ssBox(['1-21'], 'The para, a hundred years of Brahmā: the longest span the text names, and the one that carries the month to its twenty-seventh decimal (chapter 41).')}
<p>Between 26 and 29 October 2026 the owner asked for one engine to be launched, not many. That engine was the Sūrya-Siddhānta pūrṇāṅka engine (SSP). On 30 October SSP and bharat-ephemeris-offline were joined, with their histories, into one repository, <b>bharat-ephemeris</b> (एक-यन्त्र). This khaṇḍa records what was done to the engine and what it now serves; "SSP" names the engine before the join.</p>
<p>Chapter 40 gives the final spanda lattice and the engine's two tiers. Chapter 41 gives the bandha, which binds the Sun's and Moon's means to whole counts of a para, and the month carried to 27 decimals. Chapter 42 sets the engine beside NASA-JPL in one frame. Chapter 43 binds the text tier the same way and shows where the text's formulas stop. Chapter 44 gives the text's cycles and locks. Chapter 45 serves Rāhu and Ketu as the Moon's real crossings of the Sun's path, and gives the two laws that keep them from being opposite. Chapter 46 ranks every engine on one reference and lists what is still open.</p>
<p>bharat-ephemeris is read at ${S.h} (${S.d}), and bharat-ephemeris-offline (the owner's dṛk sky) at ${BEOH.h}. The engine's civil day is counted from Laṅkā midnight on the D13 meridian, ${MER.MERIDIAN_DEG}° E (Mahākāleśvara, owner 2026-11-01); the sealed records keep the day they were measured on, ${MER.RECORD_MERIDIAN_DEG}° E (D13 rule A, 2026-11-02), and each record door carries the engine's day to it (<span class="k">meridian.js recordDays</span>).</p>
</section>`;

// ═══════════════════════════════ 40. The one engine and its lattice ═══════════════════════════════
{
  const lad = T.LADDER.map((l) => tr([l.name, n_(grp(l.spandas)), n_(grp(l.perDay)), esc(l.from)]));
  const com = COMMITS.map(([h, d, s]) => tr([`<span class="k">${h}</span>`, d, esc(s)]));
  parts['10zh-40-ekayantra.html'] = `<section><h1 id="s40">40. The one engine and its lattice · <span class="sa">एक यन्त्र, स्पन्द-जालक</span></h1>
${ssBox(['1-34', '1-37'], 'The civil days of a yuga are the star-days less the Sun\'s revolutions (1.34), counted to 1,577,917,828 (1.37). Every count in this khaṇḍa stands on that day.')}
<p>The owner fixed the lattice at N = 30⁸ = ${grp(N)} spandas in one turn of the star-wheel (decision D1; the earlier 2⁷·3⁸·5⁹ is withdrawn). The clock is the pure turn clock (Design A): every count of time is in spandas of the turn, and a civil day is N·R/S spandas, never whole. Every unit of the Bhāgavata's ladder (3.11) is then a whole number of spandas. One spanda is about ${(1e6 / Number(SL.CIVIL_SECOND_SPANDAS.toNumber ? SL.CIVIL_SECOND_SPANDAS.toNumber() : SL.CIVIL_SECOND_SPANDAS)).toFixed(4)} µs of the civil clock, and as an arc about ${(1296000e6 / Number(N)).toFixed(3)} µas.</p>
<h2 id="s40-1">40.1. The ladder</h2>
${table(`The units of time on the lattice. ${src('purnanka-bandha-tantra.js LADDER')}`, ['Unit', '#Spandas', '#In a day', 'Made of'], lad)}
<h2 id="s40-2">40.2. The two tiers</h2>
${table(`What the engine serves. ${src('omni-cosmic-orchestrator.js, purnanka-graha-engine.js')}`, ['Tier', 'What it is', 'Asked as'], [
    tr(['<b>bīja</b> (the default everywhere)', 'The text\'s integers, carried to the owner\'s sky by the bīja slots, the paramparā\'s equations (Muñjāla\'s dvitīya, Nīlakaṇṭha\'s construction) and the phala terms of the owner\'s physics. Since chapter 41 the Sun–Moon means are whole counts of a para; since chapter 45 Rāhu and Ketu are the Moon\'s crossings.', '<span class="k">evaluateOmniCosmicSystem({…})</span>']),
    tr(['<b>patha</b>, the text', 'The text\'s formulas. By default they run on the text\'s own numbers re-measured and bound to a para (chapter 43); <span class="k">patha: \'shuddha\'</span> gives the text\'s numbers alone.', '<span class="k">{ tier: \'patha\' }</span>']),
  ])}
<p>The orchestrator, the pañcāṅga, bhava-guṇa, the Paripūrṇa vedic engine, the Ujjayinī pañcāṅga script and the festival reports all default to the bīja tier. The text tier is served only when it is asked for.</p>
<h2 id="s40-3">40.3. The commits since edition 2</h2>
${table(`The engine's commits since edition 2 (from the join, 2026-10-30). ${src('git log')}`, ['Commit', 'Date', 'What'], com)}
</section>`;
}

// ═══════════════════════════════ 41. The bandha and the month ═══════════════════════════════
{
  const c = CB.counts, id = CB.identities, para = BigInt(CB.paraMahayugas), days = BigInt(CB.days);
  const per = (v) => (Number(BigInt(v)) / Number(para)).toFixed(4);
  const rows = [['Sūrya (R☉)', c.sun], ['Candra (R☾)', c.moon], ['Candra\'s ucca', c.moonApogee], ['Rāhu (westward, R☊)', String(-BigInt(c.rahu))], ['Sūrya\'s ucca', c.sunApogee]].map(([k, v]) => tr([k, n_(grp(v)), n_(per(v))]));
  const IDN = { civilDays: 'civil days', 'starDays (1.34)': 'star-days (1.34)', lunations: 'lunations (R☾ − R☉)', 'adhika (1.38)': 'adhika months (1.38)', 'kshaya (1.39)': 'kṣaya tithis (1.39)', draconic: 'draconic months (R☾ + R☊)', anomalistic: 'anomalistic months (R☾ − ucca)', eclipseYears: 'eclipse years (R☉ + R☊)', anomalisticYears: 'anomalistic years (R☉ − ucca)' };
  const idr = Object.entries(id).map(([k, v]) => tr([esc(IDN[k] || k), n_(grp(v)), n_(per(v))]));
  // the month's digits and the depth of a span on the lattice
  const L = BigInt(id.lunations), [mn, md] = CB.month.synodic.split('/').map(BigInt);
  const dec = (n, d, k) => { let s = String(n / d) + '.'; n %= d; for (let i = 0; i < k; i++) { n *= 10n; s += String(n / d); n %= d; } return s; };
  const text = { n: 1577917828n, d: 53433336n };
  const depthRows = [['one month', 1], ['mahāyuga', 1], ['kalpa (1000 yugas)', 1000], ['Brahmā\'s day and night (2 kalpas)', 2000], ['Brahmā\'s year (720 kalpas)', 720000], ['para (100 Brahmā years)', 72000000]].map(([name, y], i) => {
    const K = i === 0 ? 1 : 53433336 * y; return tr([name, n_(grp(K)), n_(i === 0 ? '—' : Math.log10(K).toFixed(2)), n_((Math.log10(Number(N)) + Math.log10(K)).toFixed(2))]); });
  // the record's mean month by epoch, and the yuga count it makes (the count as a clock)
  const P = BM.patra().params, C = 1577917828, Lt = 53433336, W = 360 * Lt / C;
  const el = (t) => { const x = BM.correctedMeans(t, P).c; return x.moon - x.sun; };
  const rate = (t, h = 2000) => (wrap(el(t + h) - el(t - h) - W * 2 * h) + W * 2 * h) / (2 * h);
  const tOfY = (y) => BM.BIJA_MADHYA + (y - 2000) * 365.2425;
  const yrs = [1500, 1850, 1925, 2000, 2075, 2150, 2500], Ms = yrs.map((y) => ({ y, M: 360 / rate(tOfY(y)) }));
  const yearOf = (m) => { for (let i = 0; i + 1 < Ms.length; i++) { const a = Ms[i], b = Ms[i + 1]; if ((a.M - m) * (b.M - m) <= 0 && a.M !== b.M) return a.y + (m - a.M) / (b.M - a.M) * (b.y - a.y); } return null; };
  const clock = [Lt, Lt - 1, Lt - 2, Lt - 3].map((l) => tr([n_(grp(l)), n_((C / l).toFixed(10)), n_(Math.round(yearOf(C / l)) + ' CE')]));
  const monthByEpoch = Ms.map((x) => tr([n_(x.y), n_(x.M.toFixed(10)), n_((C / x.M).toFixed(3))]));
  parts['10zi-41-bandha.html'] = `<section><h1 id="s41">41. The bandha, and the month to 27 decimals · <span class="sa">बन्ध और चान्द्र मास</span></h1>
${ssBox(['1-38', '1-39'], 'The adhika months and the kṣaya tithis of a yuga are differences of whole counts. The bandha keeps every such identity whole.')}
<p>The text's month is an exact ratio: ${grp(text.n)} civil days over ${grp(text.d)} lunations, which is 394,479,457 / 13,358,334 days, 29.${dec(394479457n, 13358334n, 27).split('.')[1]}…. Its decimal repeats after 16,320 digits. The owner's sky does not hold one month: the bīja record's mean month moves by about 6.8·10⁻⁷ day a century.</p>
${table(`The record's mean month and the lunations it makes in the text's yuga of C days. ${src('bija-samskara.js correctedMeans (the mean elongation\'s rate)')}`, ['#Year', '#Mean month (d)', '#C / month'], monthByEpoch)}
${table(`One whole lunation in the text's yuga is one step of the month. The sky passes one step every 72–88 years, so the count is a clock. ${src('as above')}`, ['#Lunations a yuga', '#Month (d)', '#The sky holds it at'], clock)}
<h2 id="s41-1">41.1. The counts of a para</h2>
<p>At the epoch, Laṅkā midnight beginning 1 January 2024 (civil ahargaṇa ${CB.epoch.civilAhargana}), the record's own rates are multiplied by the para's civil days and rounded to whole revolutions. The para's civil days are the text's own: ${grp(days)}. The kāla is flat there (${CB.epoch.kalaSeconds} s, ${grp(CB.epoch.kalaSpandas)} spandas), so the civil day is the uniform day. The place at the epoch (dhruva) and the window's running (vṛddhi) are whole arc-spandas.</p>
${table(`The counts in a para of ${grp(para)} mahāyugas. ${src(`candra-bandha.json (the witness for the record ${CB.boundTo.paramsSha256.slice(0, 8)}…)`)}`, ['Body', '#Para', '#A mahāyuga'], rows)}
${table(`The text's identities on these counts, exact. ${src('candra-bandha.json identities')}`, ['Identity', '#Para', '#A mahāyuga'], idr)}
<p>The bound month is ${esc(CB.month.synodic)} days = ${CB.month.decimal.slice(0, 30)}… (27 decimals shown). It equals the sky's month at the epoch to ${CB.month.agreeDecimals} decimals, digit for digit. Every later digit comes from the rule, days ÷ (R☾ − R☉).</p>
<p><b>Permanent.</b> The binding is a rule, not a stored table. <span class="k">bija-samskara.js deriveBandha</span> computes it exactly (BigInt ratios, from the record's written decimals) from whatever record is loaded, so every new seal is bound too. <span class="k">candra-bandha.json</span> is only its witness. Every seal script rewrites the witness, and the engine requires it to agree to the last digit whenever it belongs to the loaded record.</p>
<h2 id="s41-2">41.2. How many decimals a span can fix</h2>
<p>A span of K months known to one spanda fixes the month to 1/(N·K) of a day. On the spanda lattice the para fixes ${(Math.log10(Number(N)) + Math.log10(53433336 * 72000000)).toFixed(2)} decimals. In whole days alone it fixes ${Math.log10(53433336 * 72000000).toFixed(2)}.</p>
${table(`log₁₀ of the months a span holds, and of N times that. ${src('computed from N and the text\'s 53,433,336 lunations a yuga')}`, ['Span', '#Months K', '#Whole days', '#On the lattice'], depthRows)}
</section>`;
}

// ═══════════════════════════════ 42. NASA in one frame ═══════════════════════════════
{
  const D = CMP.direct.stats, Sv = CMP.served.stats;
  const s = (x) => (x ? `${f(x.rms, 3)} / ${f(x.mean, 3)} / ${f(x.max, 2)}` : '—');
  const rows = KEYS.map((k) => tr([NM[k], n_(s(D[k]['engine − NASA λ'])), n_(D[k]['engine − NASA β'] ? f(D[k]['engine − NASA β'].rms, 3) : '—'), n_(f(Sv[k].λ.rms, 3)), n_(f(D[k]['his sky − NASA λ'].rms, 3))]));
  const ci = CMP.direct.citraMinus180Arcsec;
  parts['10zj-42-nasa.html'] = `<section><h1 id="s42">42. NASA-JPL in one frame · <span class="sa">एक फ़्रेम</span></h1>
<p>NASA is moved into the engine's frame, never the other way, and both sides are read at the same instant.</p>
<ul>
<li><b>The frame.</b> Geocentric apparent places on the ecliptic of date, nirayaṇa as the owner's sky defines it (IAE 23°15′00.658″ at JD 2435553.5, moved by IAU 2006 p_A; longitude is the mean equinox less the mean ayanāṃśa), turned by the SS 8 dhruva so that Citrā's yogatārā, at its mean place of date, stands at 180°00′00″ (decisions D21 and D21a, 2026-10-31; <span class="k">yantra/ss8-dhruva.js</span>).</li>
<li><b>The instant.</b> TT on both sides; the engine takes TT as its uniform days.</li>
<li><b>NASA's side.</b> DE432s gets the standard apparent reduction: light-time, the Sun's bending, relativistic aberration. It is then rotated by the owner's own precession–nutation matrix.</li>
<li><b>Bias.</b> Subtracting any other ayanāṃśa from NASA, such as the text's SS 3.9 or a linear one, would put it in another frame and bias the comparison.</li>
</ul>
<p>The method is <span class="k">tulana/nasa-frame.js</span>. Its runs are <span class="k">compare-bija-nasa.js</span>, <span class="k">compare-patha-nasa.js</span> and <span class="k">compare-rahuketu-nasa.js</span>.</p>
${table(`The default tier against NASA, 1950–2050. Direct is ${CMP.direct.instants} instants in TT; served is ${CMP.served.instants} instants, civil time into the orchestrator. Figures are arcseconds, rms / mean / max. ${src('tulana/compare-bija-nasa.json')}`, ['Graha', '#Direct λ', '#Direct β rms', '#Served λ rms', '#The owner\'s sky − NASA λ rms'], rows)}
<p><b>The owner's sky agrees with NASA to 0.01″ or better.</b> Reduced the same way in the same frame, the two match at every instant. So everything the engine differs by is its own fit to that sky, not the frame, the clock or the reduction. The engine's kāla against the owner's ΔT: rms ${f(CMP.served.clockSeconds.rms, 3)} s.</p>
<p><b>Citrā's star in this frame.</b> α Vir (Hipparcos 2007, with proper motion and annual aberration) sits at 180° ${ci.mean < 0 ? '−' : '+'} ${f(Math.abs(ci.mean), 3)}″ on the mean, ranging ${ci.min < 0 ? '−' : '+'}${f(Math.abs(ci.min), 1)}″ … ${ci.max < 0 ? '−' : '+'}${f(Math.abs(ci.max), 1)}″ through the year: the frame's zero is the star's mean place (D21a), and its apparent place swings about it by the annual aberration. The offset is common to both sides, so it never enters a difference.</p>
</section>`;
}

// ═══════════════════════════════ 43. The text tier, bound ═══════════════════════════════
{
  const G0 = require(SSP + 'yantra/patha/ss-graha.js'), S0 = require(SSP + 'yantra/patha/sphuta.js');
  const text = { surya: S0.PARIDHI.sun, candra: S0.PARIDHI.moon }; for (const [k, p] of [['mangala', 'mars'], ['budha', 'mercury'], ['guru', 'jupiter'], ['shukra', 'venus'], ['shani', 'saturn']]) text[k] = { manda: G0.PLANETS[p].manda, sighra: G0.PLANETS[p].sighra, lat: G0.PLANETS[p].lat };
  const ep = (a) => a.map((x) => (+x).toFixed(2)).join(' / ');
  const rows = KEYS.map((k) => { const g = PB.grahas[k], t = text[k];
    return tr([NM[k], n_(t.manda ? ep(t.manda) : ep(t)), n_(ep(g.manda)), n_(g.sighra ? `${ep(t.sighra)} → ${ep(g.sighra)}` : '—'), n_(g.latArcmin ? `${t.lat !== undefined ? t.lat : 270}′ → ${(+g.latArcmin).toFixed(1)}′` : '—'), n_(f(g.judged.lonRms, 1))]); });
  const nasa = KEYS.map((k) => tr([NM[k], n_(f(CPP.bandha[k].rms, 1)), n_(f(CPP.shuddha[k].rms, 0))]));
  // the floor: what the formulas cannot hold — the bound text tier's Sun and Moon against the owner's sky, regressed on the terms the
  // text does not have
  const ST = (() => { require(BEO + 'math-core.js'); return require(BEO + 'siddhanta-tier.js'); })();
  const o = E.pathaOptions({}), Nn = Number(PB.N), Dd = Number(PB.days), EP = PB.epoch.civilAhargana;
  const line = (l, t) => Number(l.dhruva) / Nn * 360 + Number(l.count) * (t - EP) * 360 / Dd;
  const rowsS = [], ysS = [], rowsM = [], ysM = [], rad = Math.PI / 180;
  for (let jd = 2396758.5 + 3.3; jd < 2506332.5; jd += 20.3) {
    // two days at one instant (D13 rule A): the engine's (the patha door takes it and carries it to the record itself) and patha-bandha.json's
    // own (its epoch and counts are on the record's meridian, so its lines are read on that day)
    const te = MER.daysOfJd(jd), t = MER.recordDays(te), tq = Q(BigInt(Math.round(te * 1e9)), 1000000000n), sky = {}; for (const x of ST.grahas(jd, { speed: false })) sky[x.key] = x.longitude;
    const sun = line(PB.grahas.surya.mean, t), su = line(PB.grahas.surya.ucca, t), mo = line(PB.grahas.candra.mean, t), mu = line(PB.grahas.candra.ucca, t), nd = line(PB.grahas.candra.node, t);
    const Ms = sun - su, Mm = mo - mu, Dm = mo - sun, F = mo - nd;
    ysS.push(wrap(sky.surya - E.computeRawSpashtaLongitude('sun', tq, o).toNumber() / 60) * 3600); rowsS.push([Math.sin(2 * Ms * rad), Math.cos(2 * Ms * rad), Math.sin(Dm * rad), Math.cos(Dm * rad)]);
    ysM.push(wrap(sky.candra - E.computeRawSpashtaLongitude('moon', tq, o).toNumber() / 60) * 3600);
    rowsM.push([2 * Dm - Mm, 2 * Dm, Ms, 2 * Mm, 2 * F, Dm].flatMap((a) => [Math.sin(a * rad), Math.cos(a * rad)]));
  }
  const lsq = (X, y) => { const n = X[0].length + 1, Xr = X.map((r) => [1, ...r]), A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => Xr.reduce((s, r) => s + r[i] * r[j], 0))), b = Array.from({ length: n }, (_, i) => Xr.reduce((s, r, t) => s + r[i] * y[t], 0));
    for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) { const q = A[k][i] / A[i][i]; for (let j = i; j < n; j++) A[k][j] -= q * A[i][j]; b[k] -= q * b[i]; }
    const c = Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= A[i][j] * c[j]; c[i] = s / A[i][i]; }
    const rms = (v) => Math.sqrt(v.reduce((s, x) => s + x * x, 0) / v.length);
    return { c, before: rms(y.map((v) => v - y.reduce((s, x) => s + x, 0) / y.length)), after: rms(y.map((v, t) => v - Xr[t].reduce((s, x, i) => s + x * c[i], 0))) }; };
  const fs_ = lsq(rowsS, ysS), fm = lsq(rowsM, ysM), amp = (r, i) => Math.hypot(r.c[1 + 2 * i], r.c[2 + 2 * i]);
  const floor = [tr(['Sūrya', 'the ellipse\'s second harmonic 2M', n_(amp(fs_, 0).toFixed(1) + '″')]), tr(['Sūrya', 'the Moon\'s pull on the Earth (D)', n_(amp(fs_, 1).toFixed(1) + '″')]),
    ...['evection 2D − M', 'variation 2D', 'the annual equation M☉', 'the ellipse\'s 2M', 'the reduction 2F', 'the parallactic inequality D'].map((nm, i) => tr(['Candra', nm, n_((amp(fm, i) / 3600).toFixed(3) + '°')]))];
  parts['10zk-43-patha.html'] = `<section><h1 id="s43">43. The text tier, bound · <span class="sa">पाठ-बन्ध</span></h1>
${ssBox(['1-53', '2-39', '2-43'], 'Mean place = days × revolutions ÷ civil days (1.53); the manda equation as the arc (2.39); the four steps (2.43). The text tier keeps these and the text\'s 24-jyā table unchanged.')}
<p>The text tier's numbers were re-measured against the owner's sky (dṛk-siddhi, as Parameśvara did) and then bound like the Sun and Moon of chapter 41.</p>
<ul>
<li><b>What was re-measured.</b> Every mean, ucca and pāta; both ends of every epicycle; the greatest latitudes. The fit was in civil time, every 8.7 days over 1850–2150.</li>
<li><b>How it is bound.</b> Every rate is whole revolutions in a para on the text's civil days, and every place at the epoch is whole arc-spandas.</li>
<li><b>Asakṛt.</b> The four steps are repeated until they stand (3.20, "asakṛt"), each pass on the lattice.</li>
<li><b>Frame.</b> The tier's ayanāṃśa is the same 3.9–3.12 formula on measured numbers (udaya-bīja), so the places and the ayanāṃśa share one frame.</li>
</ul>
${table(`The text's epicycles and latitudes against the re-measured ones, and the λ rms on the independent grid. ${src('patha-bandha.json')}`, ['Graha', '#Text manda (even / odd)', '#Re-measured manda', '#Śīghra: text → re-measured', '#Greatest latitude', '#λ rms (″)'], rows)}
${table(`The text tier against NASA in our frame, 1950–2050, ${CPP.instants} instants, λ rms in arcseconds. ${src('tulana/compare-patha-nasa.json')}`, ['Graha', '#Bound (the default)', '#The text\'s own numbers'], nasa)}
<h2 id="s43-1">43.1. Where the text's formulas stop</h2>
<p>The bound tier's residual against the owner's sky (1850–2150, every 20.3 days) was regressed on the terms the formulas do not have. The Sun's residual goes from ${fs_.before.toFixed(1)}″ to ${fs_.after.toFixed(1)}″, and the Moon's from ${(fm.before / 60).toFixed(1)}′ to ${(fm.after / 60).toFixed(1)}′.</p>
<ul>
<li><b>The Sun.</b> The text's manda is the arc of r·|sin κ|. It has only odd harmonics, symmetric about the quadrature, so it cannot hold the ellipse's second harmonic.</li>
<li><b>The Moon.</b> The text has one equation for the Moon, so every other lunar inequality is missing.</li>
<li><b>The star-planets.</b> The text takes the śīghra from the mean Sun, so the Earth's own ellipse is never seen.</li>
</ul>
${table(`What the text's formulas cannot hold: the amplitudes of the missing terms. ${src('computed: the bound text tier against the owner\'s sky (BEO dṛk tier)')}`, ['Graha', 'Term', '#Amplitude'], floor)}
<p>Arcseconds need exactly these equations. Muñjāla's dvitīya supplies the evection, and Nīlakaṇṭha's true Sun the śīghrocca; the owner's physics supplies the rest as phala terms in the text's own form. That is the bīja tier (chapter 42).</p>
</section>`;
}

// ═══════════════════════════════ 44. Cycles and locks ═══════════════════════════════
{
  const ec = X.eclipseCycles(), vb = X.transitBeat('venus'), lk = X.locks(3000).filter((l) => l.years >= 8);
  const cyc = ['saros', 'inex', 'metonic', 'tritos'].filter((k) => ec[k]).map((k) => { const c = ec[k]; return tr([esc(c.label || k), n_(c.synodic), n_(c.draconic), n_(c.anomalistic || '—'), n_(f(c.dDraconic, 4))]); });
  const t0 = TODAY, vt = X.transits('venus', t0, t0 + 120 * 365.25).slice(0, 4), mt = X.transits('mercury', t0, t0 + 30 * 365.25).slice(0, 8);
  const trn = (k, a) => a.map((x) => tr([k, civ(x.t), n_(f(x.latitudeArcmin !== undefined ? x.latitudeArcmin : (x.latitude || 0), 2))]));
  parts['10zl-44-chakra.html'] = `<section><h1 id="s44">44. The text's cycles and locks · <span class="sa">चक्र</span></h1>
<p><span class="k">yantra/patha/ss-chakra.js</span> computes the cycles of the text's conjunctions and the gates of its pātas from the text's integers alone.</p>
<p><b>The combined polygon rule.</b> Each element is applied where it decides, in the owner's words: the manda with the Sun, the śīghra with the Moon, both locked for two outer planets, and the elongation torus for an inner planet with an outer one. The Budha–Śukra pair closes only on the Sūrya–Budha–Śukra locks.</p>
${table(`The eclipse cycles in the text's integers: the residual against whole draconic months, in days. ${src('ss-chakra.js eclipseCycles')}`, ['Cycle', '#Synodic', '#Draconic', '#Anomalistic', '#Δ draconic (d)'], cyc)}
<p>The eclipse year is ${f(ec.eclipseYear, 4)} days. Śukra's 13:8 beat is 8·Ś − 13·S = ${grp(vb.beat13_8.revolutionsPerYuga)} revolutions a yuga, ${f(vb.beat13_8.years, 2)} years: Śukra's transits come back after it. The Sūrya–Budha–Śukra locks fall at ${lk.map((l) => l.years).join(', ')} years.</p>
${table(`The next transits in the text's own sky: Śukra's (latitude under the half-sum of the discs) and Budha's. ${src('ss-chakra.js transits')}`, ['Graha', 'Date', '#Latitude (′)'], [...trn('Śukra', vt), ...trn('Budha', mt)])}
</section>`;
}

// ═══════════════════════════════ 45. Rāhu and Ketu ═══════════════════════════════
{
  const all = E.computeAllSpashtaGrahasBija(Q(BigInt(TODAY), 1n)), ra = all.rahu, ke = all.ketu;
  const pl = RK.place.terms.map((q) => tr([esc(q.arg), n_(f(q.amplitude, 4) + '°')]));
  const ml = REC.moonLatVrddhi, lv = REC.params.moon.latVrddhi;
  const ck = (k) => `${f(CRK.instantSeconds[k].rms, 2)} / ${f(CRK.instantSeconds[k].mean, 2)} / ${f(CRK.instantSeconds[k].max, 1)}`, cp = (k) => `${f(CRK.placeArcsec[k].rms, 2)} / ${f(CRK.placeArcsec[k].mean, 2)} / ${f(CRK.placeArcsec[k].max, 1)}`;
  parts['10zm-45-rahu-ketu.html'] = `<section><h1 id="s45">45. Rāhu and Ketu, the line and the crossings · <span class="sa">राहु-केतु सन्धि</span></h1>
${ssBox(['1-33', '2-57'], 'The pāta\'s revolutions (1.33) and the latitude from the planet less its pāta (2.57). Where that latitude is zero the Moon is on the Sun\'s path: that is the crossing.')}
<p>The owner asked why the world makes Rāhu and Ketu exactly 180° apart: Rāhu lies between 1 (the Moon) and 2 (the Sun), Ketu between 0 (the Earth) and 1. As a line, the pāta is exact. Two planes through the Earth meet in a line, and a line has two opposite ends.</p>
<p>The crossings are different: they are events. The Moon on the Sun's path going north is Rāhu, and going south is Ketu, and the two are not opposite. <span class="k">rahu-ketu-sandhi.js</span> finds them from the engine's own Moon and measures two laws on its ${grp(RK.measuredOn.crossings)} crossings over 1850–2150.</p>
<ul>
<li><b>Place (Sūrya against the pāta, 1–2).</b> The next crossing falls short of the last one's opposite by ${f(-RK.pair.sin2, 3)}° × sin²(Sūrya − pāta). They are opposite only when the Sun stands on the pāta line. The mean shortfall is ${f(-RK.observed.nextMinusThisMinus180.mean, 4)}°: the pāta's own regression in half a draconic month, 180°·R☊/(R☾ + R☊) = ${f(RK.meanRegressionHalfDraconicDeg, 5)}° from the bound counts, and 180° × 232,238 / 57,985,574 = ${f(RK.meanRegressionHalfDraconicText, 5)}° in the text's integers.</li>
<li><b>Time (dharti–Candra, 0–1).</b> A half draconic month is ${f(RK.time.T0, 4)} days + ${f(RK.time.amplitude, 3)} days × sin ω, where ω is the Moon's apogee measured from the pāta the half starts at. The halves run ${f(RK.observed.halfMonthDays.min, 2)} … ${f(RK.observed.halfMonthDays.max, 2)} days.</li>
</ul>
${table(`Each crossing against its mean pāta (amplitudes). ${src('rahu-ketu-sandhi.json place')}`, ['Argument', '#Amplitude'], pl)}
<p><b>Served since 2026-10-29.</b> The bīja tier's Rāhu and Ketu are these crossing tracks: each is the line through its own last and next crossing, with the mean pāta beside it. Today, Laṅkā midnight ${civ(TODAY)}:</p>
<ul>
<li>Rāhu ${dms(ra.spashtaDeg)}, ${f(ra.fromMeanPataDeg, 3)}° from the mean pāta.</li>
<li>Ketu ${dms(ke.spashtaDeg)}, ${f(ke.fromMeanPataDeg, 3)}° from it.</li>
<li>Ketu − Rāhu − 180° = ${f(all.rahuKetuSeparationMinus180Deg, 3)}°.</li>
</ul>
<p>At one instant the two tracks stand 180° ± 0.34° apart. Each swings up to ±1.9° about the mean pāta, and about 9% of the time, near the eclipse seasons, a track goes mārgī.</p>
<h2 id="s45-1">45.1. Against NASA's own crossings</h2>
<p>NASA has the same events: DE432s's Moon crossing the ecliptic of date in our frame. Every one of its ${grp(CRK.crossings.nasa)} crossings over 1950–2050 is matched to the engine's.</p>
${table(`Crossing by crossing, rms / mean / max. ${src('tulana/compare-rahuketu-nasa.json')}`, ['', '#Instant (s)', '#Place (″)'], [tr(['Rāhu', n_(ck('rahu')), n_(cp('rahu'))]), tr(['Ketu', n_(ck('ketu')), n_(cp('ketu'))])])}
<p>NASA's own crossings keep both laws: next − this − 180° has mean ${f(CRK.nasaOwn.nextMinusThisMinus180.mean, 4)}° and range ${f(CRK.nasaOwn.nextMinusThisMinus180.min, 3)}° … ${f(CRK.nasaOwn.nextMinusThisMinus180.max, 3)}°; the halves run ${f(CRK.nasaOwn.halfMonthDays.min, 2)} … ${f(CRK.nasaOwn.halfMonthDays.max, 2)} days.</p>
<p><b>What the crossings found.</b> SSP's crossings first came 4.4 s after NASA's on the mean, 2.4″ further on. The Moon's latitude had no term for its own pāta running slowly off the mean pāta over the centuries. That term is koṭijyā(F) times an even polynomial in T, and over the whole window it cancels, so the whole-window fits never saw it. The record now carries <span class="k">moon.latVrddhi</span>: koṭijyā(F) × (${(lv[0] * 3600).toFixed(4)}″ ${lv[2] < 0 ? '−' : '+'} ${Math.abs(lv[2] * 3600).toFixed(4)}″T² ${lv[4] < 0 ? '−' : '+'} ${Math.abs(lv[4] * 3600).toFixed(4)}″T⁴), with T in centuries from the window's middle. It was fitted on the record's own fit grid.</p>
<ul>
<li>The Moon's latitude rms went ${f(ml.before.independent.lat, 3)}″ → ${f(ml.after.independent.lat, 3)}″ on the independent grid and ${f(ml.before.holdout.lat, 3)}″ → ${f(ml.after.holdout.lat, 3)}″ on the holdout.</li>
<li>The crossings' mean lag went to ${f(CRK.instantSeconds.rahu.mean, 2)} s.</li>
</ul>
</section>`;
}

// ═══════════════════════════════ 46. The engines ranked, and what is open ═══════════════════════════════
{
  const MK = SRC.source('Mahakaal'), F1 = MK + 'sarva-pariksha/sarva-tulana-2026-10-29.json', F2 = MK + 'sarva-pariksha/ghadi-eval-2026-10-29.json';
  let rankTable;
  if (fs.existsSync(F1) && fs.existsSync(F2)) {
    const A = JSON.parse(fs.readFileSync(F1, 'utf8')); A['vedic-ghadi'] = JSON.parse(fs.readFileSync(F2, 'utf8'));
    const name = { 'ssp-bija': 'SSP (bīja)', 'shastra-gurutva': 'shastra-patha (gurutva-sāraṇī)', 'anda-drik': 'anda (dṛk-śreṇī)', sphuta: 'sphuta (vendored bīja)', mky: 'mangalkaalyantra (śuddha = gurutva)', 'beo-default': 'bharat-ephemeris-offline (ss+parameshvara)', 'vedic-ghadi': 'vedic-ghadi (bīja, Python)' };
    const meanLon = (r) => KEYS.reduce((s, k) => s + r.grahas[k].lonArcsec, 0) / KEYS.length;
    const meanLat = (r) => { const v = KEYS.filter((k) => k !== 'surya').map((k) => r.grahas[k].latArcsec).filter((x) => x !== null && x !== undefined); return v.reduce((s, x) => s + x, 0) / v.length; };
    const PREF = ['shastra-gurutva', 'mky', 'ssp-bija', 'sphuta', 'vedic-ghadi', 'anda-drik', 'beo-default'];
    const order = Object.keys(A).sort((a, b) => meanLon(A[a]) - meanLon(A[b]) || PREF.indexOf(a) - PREF.indexOf(b));
    const rows = order.map((e, i) => { const r = A[e]; return tr([n_(i + 1), esc(name[e] || e), ...KEYS.map((k) => n_(f(r.grahas[k].lonArcsec, 3))), n_(f(meanLon(r), 3)), n_(f(meanLat(r), 3)), n_(r.newMoon ? f(r.newMoon.rmsSec, 2) : '—'), n_(r.sankranti ? f(r.sankranti.rmsSec, 1) : '—')]); });
    rankTable = table(`Longitude rms (″) per graha, the means of the seven longitudes and of the latitudes, and the event timings. Ranked by the mean longitude. Rāhu is the mean pāta in every engine here. ${src(`sarva-tulana-2026-10-29.json (sha256 ${sha12f(F1)}) and ghadi-eval-2026-10-29.json (sha256 ${sha12f(F2)}), ~/Mahakaal/sarva-pariksha`, '2026-10-29')}`, ['#', 'Engine', ...KEYS.map((k) => '#' + NM[k]), '#Mean λ', '#Mean β', '#New moon (s)', '#Saṅkrānti (s)'], rows, 'small keep');
  } else {
    // the run's output is no longer on disk: the table is carried unchanged from the committed part (its numbers are the run's of 2026-10-29)
    const m = committedPart('10zn-46-tulana.html').match(/<table class="small keep"><caption>Longitude rms[\s\S]*?<\/table>/);
    if (!m) throw new Error('gen-ekayantra: the A-to-Z run is not on disk and the committed part has no ranking table to carry');
    rankTable = m[0].includes('carried unchanged') ? m[0] : m[0].replace('</caption>', ' The run\'s output files are no longer on disk; this table is carried unchanged from edition 2.</caption>');
  }
  const open = [
    'In the ranking of 2026-10-29, sphuta, mangalkaalyantra and vedic-ghadi still carried the bīja record from before the Moon\'s latitude vṛddhi and served Rāhu and Ketu as the mean pāta; the engine serves the crossings.',
    `The engine is on the final lattice N = 30⁸ = ${grp(N)} spandas a turn (D1); the 2⁷·3⁸·5⁹ of edition 2 is withdrawn.`,
    'Inside 1850–2150 the owner\'s gravity (gurutva-sāraṇī) is the most accurate for the Sun, Maṅgala, Budha and Śukra and for every latitude. SSP is the most accurate for Guru and Śani and carries 500–3000.',
    'The text tier\'s lagna uses the text\'s rising times (ε 24°); only its ayanāṃśa was re-measured.',
    git(SSP, 'remote').trim() ? 'bharat-ephemeris has a remote.' : 'bharat-ephemeris has no remote: every commit is on this machine only.',
  ].map((s) => `<li>${esc(s)}</li>`).join('');
  parts['10zn-46-tulana.html'] = `<section><h1 id="s46">46. The engines ranked, and what is open · <span class="sa">तुलना</span></h1>
<p>Every engine is asked as its own user asks it, through its served defaults. The reference is the A-to-Z harness: the owner's sky over 1850–2150, 600 instants at five sites, 530 new and full moons, and 120 saṅkrāntis. It was never fitted by any engine, and it equals NASA in our frame to 0.01″ (chapter 42).</p>
${rankTable}
<p>The ranking holds inside 1850–2150, where every engine is measured. The gurutva-sāraṇī is a table of the owner's N-body over that span only. Outside it shastra-patha falls back to the text and mangalkaalyantra to the bīja tier, while SSP's bīja tier carries 500–3000 against the owner's N-body (dīrgha-bīja).</p>
<p>Engines with the same numbers share one technique. sphuta and vedic-ghadi vendor SSP's bīja tier, and mangalkaalyantra serves shastra-patha's gurutva-sāraṇī inside 1850–2150. On lagna, sunrise and the pañcāṅga every engine on the udaya-bīja frame agrees with the sky: lagna 0.034′, sunrise 0.145 s, and no pañcāṅga index differs at 600 instants.</p>
<h2 id="s46-1">46.1. What is open</h2>
<ul>${open}</ul>
</section>`;
}

for (const [k, v] of Object.entries(parts)) { fs.writeFileSync(path.join(OUT, k), v + '\n'); console.log('wrote', k, v.length); }
