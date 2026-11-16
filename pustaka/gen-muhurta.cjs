// gen-muhurta.cjs — Khaṇḍa III of edition 2, chapters 21 (muhūrta) and 22 (saṅkalpa). Every number in parts/10k, 10l is
// produced here (run: node gen-muhurta.cjs). The text tier (muhurta.js, ss-tier.js, kala-dvara.js, ss-kalpa.js) is the one engine's
// (bharat-ephemeris, yantra/patha: the D13 day; the site from yantra/meridian.js); math-core.js (panchangExtended, rahuKaal, the
// saṅkalpa) has no counterpart there and is bharat-ephemeris-offline's, given the same site. Modules are loaded after git reports them
// unmodified; bharat-ephemeris-web's muhūrta, choghaḍiyā and horā modules run in a child process (its own vite-node) at its commit.
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');

const R = path.resolve(__dirname, '..') + '/yantra/patha/', BEOR = path.resolve(__dirname, '../../bharat-ephemeris-offline') + '/', MER = require('../yantra/meridian.js');
const WEB = [require('os').homedir() + '/Projects/03_BHARAT_EPHEMERIS_WEB_APP/bharat-ephemeris-web/', require('os').homedir() + '/Projects/bharat-ephemeris-web/'].find((d) => fs.existsSync(d)) || (require('os').homedir() + '/Projects/03_BHARAT_EPHEMERIS_WEB_APP/bharat-ephemeris-web/');
const OUT = path.join(__dirname, 'parts');
const git = (repo, ...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 });
const headOf = (repo) => { const [h, d] = git(repo, 'log', '-1', '--format=%h %cs').trim().split(' '); return { h, d }; };
const BEO = headOf(R), BEOH = headOf(BEOR), WEBH = headOf(WEB);
const atHead = (repo, file) => git(repo, 'show', `HEAD:./${file}`);
const clean = (repo, files) => { const d = git(repo, 'status', '--porcelain', '--', ...files).trim(); if (d) throw new Error(`gen-muhurta: ${repo} differs from its commit:\n${d}`); };
clean(R, ['muhurta.js', 'panchanga.js', 'ss-tier.js', 'kala-dvara.js', 'ss-kalpa.js', 'muhurta.test.js', '../meridian.js']);
clean(BEOR, ['math-core.js']);
clean(WEB, ['lib/muhurta.ts', 'lib/choghadiya.ts', 'lib/horacycle.ts', 'lib/sunrise.ts', 'lib/bharat-substrate', 'lib/substrate.ts']);

const ST = require(R + 'ss-tier.js'), K = require(R + 'kala-dvara.js'), M = require(BEOR + 'math-core.js'), SK = require(R + 'ss-kalpa.js');
const SSED = atHead(R, 'editions/surya-siddhanta-full-edition.html').split('\n');
const UJ = { lat: MER.UJJAYINI_LAT_DEG, lon: MER.MERIDIAN_DEG }, SITE = { latitude: UJ.lat, deshantara: 0 }, TZ = 5.5;   // the Mahākāleśvara jyotirliṅga, on the meridian
const TODAY = { calendar: 'gregorian', year: 2026, month: 10, day: 24 };
const SANKALPA_AT = '08:00';                                         // the hour of the morning pūjā the saṅkalpa is spoken at (input)
const OPTS = { samskara: ST.DEFAULT_SAMSKARA }, MU = ST.muhurta(OPTS), LABEL = ST.label(OPTS);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ymd = (c) => `${c.year}-${String(c.month).padStart(2, '0')}-${String(c.day).padStart(2, '0')}`;
const jdOfKali = (t) => MER.jdOfDays(t);                             // the engine's civil day (D13) → JD
const istOf = (jd) => new Date((jd - 2440587.5) * 864e5 + TZ * 36e5).toISOString().replace('T', ' ').slice(0, 19);
const istK = (t) => istOf(jdOfKali(t));
const hmK = (t) => istK(t).slice(11, 16), hmsK = (t) => istK(t).slice(11, 19);
const hmISO = (iso) => istOf(new Date(iso).getTime() / 864e5 + 2440587.5).slice(11, 16);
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
const parts = {};

// ── bharat-ephemeris-web: the day of the edition, and every day of 2026, in its own process ─────────────
const days2026 = []; for (let d = new Date(Date.UTC(2026, 0, 1)); d.getUTCFullYear() === 2026; d.setUTCDate(d.getUTCDate() + 1)) days2026.push([d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]);
const tmp = fs.mkdtempSync('/tmp/gen-muhurta-');
fs.writeFileSync(path.join(tmp, 'web.ts'), `import { muhurtasForDay, rahuKalam, yamaganda, gulika, abhijit, MUHURTAS_30 } from ${JSON.stringify(WEB + 'lib/muhurta.ts')}
import { choghadiyaForDay } from ${JSON.stringify(WEB + 'lib/choghadiya.ts')}
import { horasForDay } from ${JSON.stringify(WEB + 'lib/horacycle.ts')}
const [y, m, d] = [${TODAY.year}, ${TODAY.month}, ${TODAY.day}], lat = ${UJ.lat}, lon = ${UJ.lon}, tz = ${TZ}, now = new Date(Date.UTC(y, m - 1, d, 0, 0, 0))
const out: any = { names: MUHURTAS_30, muhurtas: muhurtasForDay(y, m, d, lat, lon, tz), rahu: rahuKalam(y, m, d, lat, lon, tz), yama: yamaganda(y, m, d, lat, lon, tz),
  gulika: gulika(y, m, d, lat, lon, tz), abhijit: abhijit(y, m, d, lat, lon, tz), chogDay: choghadiyaForDay(y, m, d, lat, lon, tz, "day", now),
  chogNight: choghadiyaForDay(y, m, d, lat, lon, tz, "night", now), horas: horasForDay(y, m, d, lat, lon, tz, now), year: [] }
for (const [a, b, c] of ${JSON.stringify(days2026)}) out.year.push([rahuKalam(a, b, c, lat, lon, tz), yamaganda(a, b, c, lat, lon, tz), gulika(a, b, c, lat, lon, tz), abhijit(a, b, c, lat, lon, tz)])
process.stdout.write(JSON.stringify(out))`);
const WB = JSON.parse(execFileSync(path.join(WEB, 'node_modules/.bin/vite-node'), [path.join(tmp, 'web.ts')], { cwd: WEB, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }));
fs.rmSync(tmp, { recursive: true });
const webSrcM = atHead(WEB, 'lib/muhurta.ts');
const partTable = (name) => JSON.parse((webSrcM.match(new RegExp(`const ${name}:\\s*ReadonlyArray<number> = (\\[[^\\]]+\\])`)) || [])[1]);

// ════════════════════════════════════════════════════════════════════════════════════════════════════════
// 21. Muhūrta
// ════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const v21 = ssVerse('11-21'), v22 = ssVerse('11-22');
  const N = K.kaliDayFromCivil(TODAY), mu = MU.muhurtas(N, SITE);
  let h = `<h1 id="s21">21. Muhūrta, the parts of the day and the windows to avoid · <span class="sa">मुहूर्त</span></h1>
${shastra(`Sūrya-Siddhānta 11.21–11.22 · yantra/patha/editions/surya-siddhanta-full-edition.html:${v21.line}, ${v22.line}`, `${v21.text}<br>${v22.text}`, '“The last pādas of Āśleṣā, Jyeṣṭhā and Revatī are the junctions of the asterisms; with the first pāda of the asterisms after them it is called gaṇḍānta. The three Vyatīpātas are terrible, and so are the three gaṇḍāntas: these junctions one should avoid in all works.”')}
<p>The local texts name the windows to avoid: the gaṇḍānta junctions and the pātas of equal declination (SS 11), the junctions of tithi, nakṣatra and lagna, the riktā tithis and Viṣṭi (BPHS 89, 92). <span class="k">muhurta.js</span> computes each with its source. The division of the day into thirty muhūrtas, Abhijit, the Brāhma muhūrta, Rāhu-kāla and the choghaḍiyā are not in a local text, and the code says so. This chapter computes all of them for the day of this edition at Ujjayinī, by the default tier of bharat-ephemeris (“${esc(LABEL.label)}”), beside bharatephemeris.com.</p>
<div class="extra"><p>Each window of the day with the verse or the convention it rests on, computed in two engines, and a daily table for the whole of 2026.</p></div>
<h2 id="s21-1">21.1. The thirty muhūrtas</h2>
<p>Fifteen equal parts of the day, from sunrise to sunset, and fifteen of the night, to the next sunrise. bharat-ephemeris gives the parts without names and marks the division “${esc(mu.division)}”. bharat-ephemeris-web names them (<span class="k">lib/muhurta.ts MUHURTAS_30</span>, which cites the Brahma-vaivarta Purāṇa) and computes them on its own sunrise.</p>`;
  const W = WB.muhurtas;
  h += table(`The thirty muhūrtas of ${ymd(TODAY)} at Ujjayinī (IST). ${src('muhurta.js muhurtas', `bharat-ephemeris ${BEO.h} · bharat-ephemeris-web ${WEBH.h} lib/muhurta.ts muhurtasForDay, MUHURTAS_30`)}`,
    ['#', 'Part', 'offline: from', 'to', 'Name (web)', 'Nature (web)', 'web: from', 'to'],
    mu.list.map((x, i) => { const nm = WB.names[i] || {}, w = W[i] || {}; return tr([n_(x.index), x.part, hmsK(x.start), hmsK(x.end), `<span class="dev">${esc(nm.sa || '')}</span> ${esc(nm.iast || '')}`, esc(nm.nature || ''), w.start_iso ? hmISO(w.start_iso) : '—', w.end_iso ? hmISO(w.end_iso) : '—'], i === 7 || i === 28 ? 'hl' : ''); }));
  h += `<p class="note">The 8th muhūrta of the day is Abhijit and the 14th of the night the Brāhma muhūrta (<span class="k">muhurta.js</span>: “${esc(mu.abhijit.source)}”). The two engines' sunrises differ by ${((jdOfKali(mu.list[0].start) - (new Date(W[0].start_iso).getTime() / 864e5 + 2440587.5)) * 86400).toFixed(0)} s: bharat-ephemeris takes the text's sunrise (the Sun's centre, no refraction).</p>`;

  // 21.2 the windows to avoid
  const vj = MU.varjya(N, SITE);
  h += `<h2 id="s21-2">21.2. The windows to avoid, with their sources</h2>
<p>Every exclusion window touching the civil day (sunrise to the next sunrise) of ${ymd(TODAY)} at Ujjayinī, from <span class="k">muhurta.js varjya</span>, with the verse each rests on and the module's reading where the verse leaves a choice.</p>`;
  h += table(`The windows of ${ymd(TODAY)} (IST). ${src('muhurta.js varjya')}`, ['Window', 'From', 'To', 'Source (the module\'s words)'],
    vj.map((w) => tr([esc(w.kind), istK(w.start).slice(5, 16), istK(w.end).slice(5, 16), esc(w.source)])));
  // the pātas of 2026
  const t26 = K.kaliDayFromCivil({ calendar: 'gregorian', year: 2026, month: 1, day: 1 }), t27 = K.kaliDayFromCivil({ calendar: 'gregorian', year: 2027, month: 1, day: 1 });
  const pt = MU.patas(t26, t27);
  h += `<h3 id="s21-2-1">21.2.1. The pātas of 2026 (SS 11.1–11.19)</h3>
<p>A pāta falls when the Sun's and the Moon's declinations are equal while their sāyana longitudes sum to half a circle (Vyatīpāta) or a whole circle (Vaidhṛta). The module finds the middle instant (11.12). Where the equality happens twice, or not at all (SS 11.19), it says so.</p>`;
  h += table(`Every pāta of 2026 by the default tier (IST). ${src('muhurta.js patas')}`, ['Pāta', 'Middle (IST)', 'Longitude condition (IST)', '#Equalities', 'Note'],
    pt.map((p) => tr([esc(p.kind), p.middle != null ? istK(p.middle).slice(0, 16) : '—', p.longitudeCondition != null ? istK(p.longitudeCondition).slice(0, 16) : '—', n_(p.count != null ? p.count : '—'), esc(p.note || '')])));
  // tārā
  h += `<h3 id="s21-2-2">21.2.2. The nine tārās</h3>
<p>Counted in nines from the birth nakṣatra (<span class="k">muhurta.js tara</span>). The 3rd, 5th and 7th are named in BPHS 44.17 and are adverse; the full names of the nine are not in a local text. In order: ${MU.TARA.map((t, i) => `${i + 1} ${esc(t)}${[3, 5, 7].includes(i + 1) ? ' (adverse)' : ''}`).join(', ')}.</p>`;

  // 21.3 Rāhu-kāla and the others
  const day = (jd) => M.panchangExtended(jd, UJ.lat, UJ.lon, TZ, 'ss+parameshvara');
  const e0 = day(K.kaliDayFromCivil(TODAY) + MER.KALI_JD0 + 12 / 24 - TZ / 24);
  const rk = partTable('RAHU_PART_BY_VARA'), ym = partTable('YAMA_PART_BY_VARA'), gk = partTable('GULIKA_PART_BY_VARA');
  const beoRahu = (M.rahuKaal.toString().match(/const slots = (\[[^\]]+\])/) || [])[1];
  const VARA = ['Ravi', 'Soma', 'Maṅgala', 'Budha', 'Guru', 'Śukra', 'Śani'];
  h += `<h2 id="s21-3">21.3. Rāhu-kāla, yamagaṇḍa, gulika and abhijit</h2>
<p>Each divides the day, from sunrise to sunset, into eight parts and takes one, by the weekday. Abhijit is the 8th of fifteen. bharat-ephemeris-offline computes Rāhu-kāla and Abhijit (<span class="k">math-core.js rahuKaal, abhijitMuhurta</span>, served in <span class="k">panchangExtended</span>). bharat-ephemeris-web computes all four (<span class="k">lib/muhurta.ts</span>). Neither cites a text for the part numbers.</p>`;
  h += table(`The part of the day (1…8, from sunrise) each takes, by weekday. ${src('math-core.js rahuKaal', `bharat-ephemeris-offline ${BEOH.h} · bharat-ephemeris-web ${WEBH.h} lib/muhurta.ts RAHU_PART_BY_VARA, YAMA_PART_BY_VARA, GULIKA_PART_BY_VARA`)}`,
    ['Vāra', '#Rāhu-kāla (offline)', '#Rāhu-kāla (web)', '#Yamagaṇḍa (web)', '#Gulika (web)'],
    VARA.map((v, i) => tr([v, n_(JSON.parse(beoRahu)[i]), n_(rk[i]), n_(ym[i]), n_(gk[i])])), 'small keep');
  h += table(`The four windows of ${ymd(TODAY)} at Ujjayinī (IST). ${src('math-core.js panchangExtended (ss+parameshvara)', `bharat-ephemeris-offline ${BEOH.h} · bharat-ephemeris-web ${WEBH.h} lib/muhurta.ts`)}`, ['Window', 'bharat-ephemeris-offline', 'bharat-ephemeris-web'], [
    tr(['Sunrise · sunset', `${e0.solar.riseTime} · ${e0.solar.setTime}`, '—']),
    tr(['Rāhu-kāla', e0.rahu.windowText, `${hmISO(WB.rahu.start_iso)} – ${hmISO(WB.rahu.end_iso)}`]),
    tr(['Yamagaṇḍa', '—', `${hmISO(WB.yama.start_iso)} – ${hmISO(WB.yama.end_iso)}`]),
    tr(['Gulika', '—', `${hmISO(WB.gulika.start_iso)} – ${hmISO(WB.gulika.end_iso)}`]),
    tr(['Abhijit', e0.abhijit.windowText, `${hmISO(WB.abhijit.start_iso)} – ${hmISO(WB.abhijit.end_iso)}`]),
  ], 'small keep');

  // 21.4 choghaḍiyā and horā
  const cell = (x) => `${esc(x.name || x.lord || '')}${x.sa ? ` <span class="dev">${esc(x.sa)}</span>` : ''}`;
  h += `<h2 id="s21-4">21.4. Choghaḍiyā and horā</h2>
<p>The choghaḍiyā divides the day and the night each into eight parts, named by a table for each weekday (<span class="k">lib/choghadiya.ts</span>, which names its tradition as Gujarātī and Vāsiṣṭha). The horās are the twenty-four parts of the ahorātra, their lords running downward in the order of the orbits from the lord of the day (SS 12.79; §17.5 gives them by the text's equal division). bharat-ephemeris-web divides the day and the night into twelve parts each (<span class="k">lib/horacycle.ts</span>).</p>`;
  const chRows = []; for (let i = 0; i < 8; i++) { const a = WB.chogDay[i], b = WB.chogNight[i]; chRows.push(tr([n_(i + 1), `${hmISO(a.start_iso)}–${hmISO(a.end_iso)}`, cell(a), esc(a.nature || ''), `${hmISO(b.start_iso)}–${hmISO(b.end_iso)}`, cell(b), esc(b.nature || '')])); }
  h += table(`The choghaḍiyā of ${ymd(TODAY)} at Ujjayinī (IST). source: bharat-ephemeris-web ${WEBH.h} lib/choghadiya.ts choghadiyaForDay`, ['#', 'Day', 'Name', 'Nature', 'Night', 'Name', 'Nature'], chRows);
  const hr = WB.horas, hrRows = []; for (let i = 0; i < 12; i++) { const a = hr[i], b = hr[i + 12]; hrRows.push(tr([n_(i + 1), `${hmISO(a.start_iso)}–${hmISO(a.end_iso)}`, cell(a), n_(i + 13), `${hmISO(b.start_iso)}–${hmISO(b.end_iso)}`, cell(b)])); }
  h += table(`The horās of ${ymd(TODAY)} at Ujjayinī, by bharat-ephemeris-web (IST). source: bharat-ephemeris-web ${WEBH.h} lib/horacycle.ts horasForDay`, ['#', 'Day', 'Lord', '#', 'Night', 'Lord'], hrRows);

  // 21.5 what the module's tests assert
  const mt = [...atHead(R, 'muhurta.test.js').matchAll(/^test\('([^']+)'/gm)].map((m) => m[1].replace(/\\'/g, "'"));
  h += `<h2 id="s21-5">21.5. What muhurta.test.js asserts</h2><p>Quoted at ${BEO.h}; not run here.</p><ol class="small">${mt.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>`;

  // 21.6 the daily table of 2026
  const rows = []; let mism = 0;
  days2026.forEach(([y, m, d], i) => {
    const Nd = K.kaliDayFromCivil({ calendar: 'gregorian', year: y, month: m, day: d }), e = day(Nd + MER.KALI_JD0 + 12 / 24 - TZ / 24), md = MU.muhurtas(Nd, SITE), w = WB.year[i];
    const wr = `${hmISO(w[0].start_iso)}–${hmISO(w[0].end_iso)}`, br = e.rahu.windowText.replace(' – ', '–'); if (wr !== br) mism++;
    rows.push(tr([`${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, VARA[new Date(Date.UTC(y, m - 1, d)).getUTCDay()].slice(0, 3), e.solar.riseTime.slice(0, 5), e.solar.setTime.slice(0, 5), `${hmK(md.brahma.start)}–${hmK(md.brahma.end)}`, e.abhijit.windowText.replace(' – ', '–'), br, wr === br ? '' : `<b>${wr}</b>`, `${hmISO(w[1].start_iso)}–${hmISO(w[1].end_iso)}`, `${hmISO(w[2].start_iso)}–${hmISO(w[2].end_iso)}`]));
  });
  h += `<h2 id="s21-6">21.6. Every day of 2026 at Ujjayinī</h2>
<p>Sunrise and sunset, the Brāhma muhūrta, Abhijit and Rāhu-kāla by the default tier: the sunrise, sunset, Abhijit and Rāhu-kāla of bharat-ephemeris-offline's math-core.js, the Brāhma muhūrta of the one engine's muhurta.js. Beside them, yamagaṇḍa and gulika by bharat-ephemeris-web, and its Rāhu-kāla where it differs. All times IST. The two engines' Rāhu-kāla differ by at least a minute on ${mism} of the ${days2026.length} days, because their sunrises differ (§21.1).</p>`;
  h += table(`Every day of 2026 at Ujjayinī (IST). ${src('math-core.js panchangExtended (ss+parameshvara); muhurta.js muhurtas', `bharat-ephemeris-offline ${BEOH.h} · bharat-ephemeris ${BEO.h} · bharat-ephemeris-web ${WEBH.h} lib/muhurta.ts rahuKalam, yamaganda, gulika`)}`,
    ['Date', 'Vāra', 'Rise', 'Set', 'Brāhma', 'Abhijit', 'Rāhu-kāla', 'Rāhu (web)', 'Yamagaṇḍa (web)', 'Gulika (web)'], rows, 'small tight');
  parts['10k-21-muhurta.html'] = h;
}

// ════════════════════════════════════════════════════════════════════════════════════════════════════════
// 22. Saṅkalpa
// ════════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const v = ssVerse('1-21');
  const [hh, mm] = SANKALPA_AT.split(':').map(Number);
  const jd = K.kaliDayFromCivil(TODAY) + MER.KALI_JD0 + (hh + mm / 60 - TZ) / 24;
  const e = M.panchangExtended(jd, UJ.lat, UJ.lon, TZ, 'ss+parameshvara'), ed = M.panchangExtended(jd, UJ.lat, UJ.lon, TZ, 'drik');
  const temple = M.TEMPLE_PRESETS[0], text = M.generateSankalpaText(e, temple);
  const C = SK.kalpaChronology(e.kaliYear);
  const fixed = [
    ['श्रीब्रह्मणो द्वितीये परार्धे', 'in the second half of Brahmā\'s life', `ss-kalpa.js: ${C.brahmaYearsElapsed} of his 100 years gone`, C.brahmaYearsElapsed >= 50],
    ['श्रीश्वेतवाराहकल्पे', 'in the Śveta-Vārāha kalpa', `ss-kalpa.js kalpaName: ${C.kalpaName}`, C.kalpaName === 'Śveta Vārāha'],
    ['वैवस्वतमन्वन्तरे', 'in the manvantara of Vaivasvata', `ss-kalpa.js: manvantara ${C.manvantaraIndex}, ${C.manvantaraName}`, C.manvantaraName === 'Vaivasvata'],
    ['अष्टाविंशतितमे कलियुगे', 'in the Kali of the 28th mahāyuga', `ss-kalpa.js: mahāyuga ${C.mahayugaInManuNumber} of the Manu`, C.mahayugaInManuNumber === 28],
    ['कलिप्रथमचरणे', 'in the first quarter of Kali', `ss-kalpa.js: ${C.kaliYearsElapsed} of ${C.kaliYearsElapsed + C.kaliYearsRemaining} Kali years gone (${C.kaliPercent.toFixed(3)} %)`, C.kaliPercent < 25],
  ];
  const fieldRows = [
    ['श्रीविक्रम संवत्', String(e.vikramYear), 'vikramYear', e.yearStartRule], ['संवत्सर', e.samvatsaraName, 'samvatsaraName', `${e.samvatsara.source}: ${e.samvatsara.rule}`],
    ['शालिवाहन शके', String(e.shakaYear), 'shakaYear', ''], ['अयन', e.ayanaSa, 'ayanaSa', e.ayanaRule], ['ऋतु', e.rituName, 'rituName', ''],
    ['मास', e.masaName, 'masaName', e.masa.rule], ['पक्ष', e.paksha, 'paksha', ''], ['तिथि', e.tithiName, 'tithiName', ''], ['वासर', e.varaName, 'varaName', e.varaRule],
    ['नक्षत्र', e.nakshatraName, 'nakshatraName', ''], ['योग', e.yogaName, 'yogaName', ''], ['करण', e.karanaName, 'karanaName', e.rules.karanaOrder], ['लग्न', e.lagnaRashiSa || '—', 'lagnaRashiSa', ''],
    ['इष्टकाल', `${e.ishtaGhati} घटी ${e.ishtaVighati} पल`, 'ishtaGhati, ishtaVighati', e.ishta.unit],
  ];
  let h = `<h1 id="s22">22. Saṅkalpa · <span class="sa">सङ्कल्प</span></h1>
${shastra(`Sūrya-Siddhānta 1.21 · yantra/patha/editions/surya-siddhanta-full-edition.html:${v.line}`, v.text, '“His highest life is a hundred years by that count of days and nights; half of it is gone, and of the rest this kalpa is the first.”')}
<p>The saṅkalpa places the rite in time, from Brahmā's life down to the iṣṭakāla. <span class="k">math-core.js generateSankalpaText</span> builds it from a pañcāṅga (<span class="k">panchangExtended</span>) and a temple, and names any missing field rather than supplying one. Its ${M.TEMPLE_PRESETS.length} temple presets each supply the kṣetra words and the deity. Below is the saṅkalpa of ${ymd(TODAY)} at ${SANKALPA_AT} IST at the ${esc(temple.name)} temple (${esc(temple.nameSa)}), by the default tier, and every word of it traced to where it comes from.</p>
<div class="extra"><p>A saṅkalpa assembled entirely by computation, each of its elements traceable to a function and a rule.</p></div>
<h2 id="s22-1">22.1. The text</h2>
<div class="shastra sankalpa"><div class="loc">${ymd(TODAY)} · ${SANKALPA_AT} IST · ${esc(temple.nameSa)} · ${src('math-core.js generateSankalpaText(panchangExtended(…, ss+parameshvara), TEMPLE_PRESETS[0])')}</div><div class="v">${esc(text).replace(/\n\n/g, '<br><br>')}</div></div>
<h2 id="s22-2">22.2. Where each word comes from</h2>
<p>The template fixes the frame of the saṅkalpa: Brahmā's second half, the kalpa, the manvantara, the 28th mahāyuga and the first quarter of Kali. The generator checks each fixed phrase against the kalpa ledger of <span class="k">ss-kalpa.js</span> (chapter 16) for the year of the rite. The rest are fields of the pañcāṅga, each with the rule the module states for it.</p>`;
  h += table(`The template's fixed phrases, checked against the kalpa ledger of Kali year ${e.kaliYear}. ${src('math-core.js generateSankalpaText; ss-kalpa.js kalpaChronology')}`, ['In the text', 'Meaning', 'The ledger', 'Agrees'],
    fixed.map(([sa, en, led, ok]) => tr([`<span class="dev">${sa}</span>`, en, esc(led), ok ? 'yes' : '<b>no</b>'])));
  h += table(`The fields, by the default tier and by the dṛk tier (the same instant). ${src('math-core.js panchangExtended (ss+parameshvara, drik)')}`, ['Word', 'Default tier', 'dṛk tier', 'Field', 'Rule, where the module states one (its words)'],
    fieldRows.map(([w, val, f, rule]) => { const dv = f === 'ishtaGhati, ishtaVighati' ? `${ed.ishtaGhati} घटी ${ed.ishtaVighati} पल` : String(ed[f] != null ? ed[f] : '—'); return tr([`<span class="dev">${w}</span>`, `<span class="dev">${esc(val)}</span>`, dv === val ? '=' : `<span class="dev"><b>${esc(dv)}</b></span>`, `<span class="k">${f}</span>`, esc(rule || '')]); }));
  parts['10l-22-sankalpa.html'] = h;
}

for (const [f, html] of Object.entries(parts)) fs.writeFileSync(path.join(OUT, f), html + '\n');
console.log('wrote', Object.keys(parts).join(', '));
