'use strict';
/**
 * test/meaning-gate.test.js — अर्थ-द्वार, the meaning gate. Owner, 2026-11-14: "अर्थ परफेक्ट होगा तो अंक की गलती पकड़ी जा सकती है,
 * अंक परफेक्ट होगा तो अर्थ की गलती नहीं पकड़ी जाएगी" — meaning before number.
 *
 * The site (the Mahākāleśvara jyotirliṅga), the meridian (D13), the record meridian (D13 rule A) and every number derived from
 * them are written in ONE place: yantra/meridian.js. Anywhere else a bare literal of them is either a meaning error (the line
 * must read meridian.js) or a legitimate occurrence that this file names one by one, with what it means: a sealed record's own
 * "time" field, quoted history, a ledger, a frozen fixture that moves only with its re-seal. pramāṇा: गणित (a guard, no claim).
 *
 * The gate fails on
 *   (1) an occurrence of a guarded number on a line no allowlist entry names (or a value the entry does not list);
 *   (2) an allowlist entry whose fragment matches no line, or more than one line, of its file, or whose values are no longer on
 *       that line (a stale entry: the line was fixed, so the entry goes too).
 * Scope: every tracked code and data file (git ls-files; .js .cjs .mjs .ts .tsx .py .sh .json .html .csv .tsv .txt); not dist/,
 * node_modules/, .git, graphify-out/, pustaka/parts/ and the assembled book pustaka/bharat-ephemeris.html (history prose);
 * not yantra/meridian.js (the one place) and not this file (it must name what it guards).
 * MEANING_GATE_ROOT=<a tree> scans another tree (e.g. a git archive of an earlier commit) with the same rules.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');

const ROOT = process.env.MEANING_GATE_ROOT ? path.resolve(process.env.MEANING_GATE_ROOT) : path.resolve(__dirname, '..');
const SELF = 'test/meaning-gate.test.js';
const ONE_PLACE = 'yantra/meridian.js';
const EXCLUDED = /^(dist\/|node_modules\/|graphify-out\/|pustaka\/parts\/|pustaka\/bharat-ephemeris\.html$)/;
const CODE_OR_DATA = /\.(js|cjs|mjs|ts|tsx|py|sh|json|html|csv|tsv|txt)$/;

// ── what is guarded: the site, the meridians, the withdrawn values, and the numbers derived from them (census-derived) ──
const B = '(?<![\\d.])', E = '(?!\\d)';
// [name, pattern, scope]: 'all' = every scanned file; 'code' = code only (.js .cjs .mjs .ts .tsx .py .sh) — a short derived number
// (four or five significant digits) also occurs by chance among the thousands of measured numbers of a data file
const GUARDED = Object.freeze([
  // the site and the meridians (meridian.js MERIDIAN_DEG, UJJAYINI_LAT_DEG, RECORD_MERIDIAN_DEG) and the withdrawn values
  ['75.7682', B + '75\\.7682' + E], ['23.1830', B + '23\\.1830' + E], ['23.183', B + '23\\.183' + E], ['75.7885', B + '75\\.7885' + E],
  ['23.1765', B + '23\\.1765' + E], ['23.176', B + '23\\.176' + E], ['75.7849', B + '75\\.7849' + E], ['75.7685', B + '75\\.7685' + E],
  ['75.76833', B + '75\\.76833' + E], ['75.778889', B + '75\\.778889' + E], ['75.7686', B + '75\\.7686' + E],
  ['23.18297', B + '23\\.18297' + E], ['75.76819', B + '75\\.76819' + E],
  // the same places at two decimals, as tests and labels typed them
  ['23.18', B + '23\\.18' + E], ['75.78', B + '75\\.78' + E], ['75.77', B + '75\\.77' + E], ['75.79', B + '75\\.79' + E],
  // in sexagesimal: the latitude 23°10′48″ (23.18) or 23°10′59″ (the site in whole vikalā); in whole vikalā (arcseconds)
  ['23°10′', '23°\\s?10′\\s?\\d'], ['83448', B + '83,?448' + E, 'code'], ['83459', B + '83,?459' + E, 'code'],
  // Laṅkā midnight at the Kali start, JD (588465.5 − meridian/360), and the meridian as a part of a day (meridian/360, 0.5 − meridian/360)
  ['588465.289…', B + '588465\\.289[45]\\d*'], ['0.2105236…', B + '0\\.2105236\\d*'], ['0.2104672…', B + '0\\.2104672\\d*'],
  ['0.2894763…', B + '0\\.2894763\\d*'], ['0.2895327…', B + '0\\.2895327\\d*'],
  // the meridian as a clock: milliseconds and seconds after Greenwich midnight, minutes, hours
  ['18189240', '18[,_]?189[,_]?240' + E], ['18184368', '18[,_]?184[,_]?368' + E], ['18189.24', B + '18189\\.24' + E, 'code'], ['18184.368', B + '18184\\.368', 'code'],
  ['303.154', B + '303\\.154' + E, 'code'], ['303.0728', B + '303\\.0728', 'code'], ['5.05256…', B + '5\\.05256\\d*', 'code'], ['5.05121…', B + '5\\.05121\\d*', 'code'],
  // IST − the place's mean time, minutes ((82.5 − meridian)·4), and the off value 26.89 that matched no meridian
  ['26.846', B + '26\\.846' + E, 'code'], ['26.9272', B + '26\\.9272' + E, 'code'], ['26.89', B + '26\\.89' + E, 'code'],
  // the meridian on the turn clock (meridian/360 of N and of N·R/S)
  ['138502696568', '138[,_]?502[,_]?696[,_]?568'], ['138124541250', '138[,_]?124[,_]?541[,_]?250'],
  ['138087544500', '138[,_]?087[,_]?544[,_]?500'], ['138465598528', '138[,_]?465[,_]?598[,_]?528'],
  // the Pūrṇāṅka page instant and its day remainder on each meridian (sangraha R11)
  ['161817621817463', '161[,_]?817[,_]?621[,_]?817[,_]?463'], ['161817621812591', '161[,_]?817[,_]?621[,_]?812[,_]?591'],
  ['12217463', B + '12[,_]?217[,_]?463' + E], ['12212591', B + '12[,_]?212[,_]?591' + E],
  // the place's palabhā and akṣa-karṇa as typed numbers (the site's palabhā is meridian.js φ by the text's 24 jyās: paramparik-ganita.js,
  // ss-udaya palabhaOf, D-TIER; neither it nor the sphere's 12·tan φ of the site is typed in code)
  ['5.1407', B + '5\\.1407' + E, 'code'], ['5.1374', B + '5\\.1374' + E, 'code'], ['5.13375', B + '5\\.13375' + E, 'code'], ['13.053', B + '13\\.053' + E, 'code'],
  ['5.13536…', B + '5\\.13536\\d*', 'code'], ['5.13899…', B + '5\\.13899\\d*', 'code'],
  // the record offset (RECORD_MERIDIAN_DEG − MERIDIAN_DEG): 4.872 s = 203/3,600,000 d
  ['4.872', B + '4\\.872' + E, 'code'], ['203/3600000', '203\\s*\\/\\s*3[,_]?600[,_]?000' + E],
].map(([name, re, scope]) => [name, new RegExp(re), scope || 'all']));
const CODE = /\.(js|cjs|mjs|ts|tsx|py|sh)$/;

// ── the allowlist: one entry per legitimate occurrence — the file, a fragment of the line (it must name exactly one line), the
//    guarded values on that line, and what they mean there. No wildcards. equalsMeridian: the line names the site and must show
//    meridian.js's own values (to 4 decimals or as JSON prints them); waits: an occurrence that is FALSE as the site and moves only
//    with a re-seal or re-freeze of its record (the seal step), listed so that it is not forgotten — it is never a reason to keep it. ──
const ALLOW = Object.freeze([
  {"file": "pustaka/data/drishti-2026.json", "fragment": "{\"lat\":23.183,\"lon\":75.7682,\"tz\":5.5,\"name\":\"Uj", "values": ["75.7682", "23.183"], "meaning": "the site the book's generated data was computed at, written by pustaka/gen-jyotisha.cjs from yantra/meridian.js (JSON prints 23.183)", "equalsMeridian": ["UJJAYINI_LAT_DEG", "MERIDIAN_DEG"]},
  {"file": "pustaka/gen-front.cjs", "fragment": "A), and 23.1765° N, 75.7885° E is withdrawn as ", "values": ["75.7885", "23.1765"], "meaning": "edition history in the book's front matter: edition 1/2 printed this site and meridian, now named withdrawn (line 81 is once()'s verbatim find-pattern of the edition-1 sentence)"},
  {"file": "pustaka/gen-front.cjs", "fragment": " is Laṅkā–Ujjayinī, 75.7885° east of Greenwich ", "values": ["75.7885", "23.1765"], "meaning": "edition history in the book's front matter: edition 1/2 printed this site and meridian, now named withdrawn (line 81 is once()'s verbatim find-pattern of the edition-1 sentence)"},
  {"file": "pustaka/gen-front.cjs", "fragment": ". Edition 1 printed 75.7885° E as the meridian ", "values": ["75.7885", "23.1765"], "meaning": "edition history in the book's front matter: edition 1/2 printed this site and meridian, now named withdrawn (line 81 is once()'s verbatim find-pattern of the edition-1 sentence)"},
  {"file": "pustaka/gen-front.cjs", "fragment": "ाना 23.1765° उत्तर, 75.7885° पूर्व अब मूल स्थान", "values": ["75.7885", "23.1765"], "meaning": "edition history in the book's front matter: edition 1/2 printed this site and meridian, now named withdrawn (line 81 is once()'s verbatim find-pattern of the edition-1 sentence)"},
  {"file": "pustaka/gen-sangraha.cjs", "fragment": "--grep=Mahākāleśvara jyotirliṅga, 23.1830", "values": ["23.1830"], "meaning": "git log grep pattern locating the 2026-11-13 commit that moved Ujjayinī's default latitude to Mahākāleśvara (chapter 52 history)", "equalsMeridian": ["UJJAYINI_LAT_DEG"]},
  {"file": "pustaka/gen-sangraha.cjs", "fragment": "row('Ujjayinī\\'s meridian', 'Two values were in use: 75.7682° E (D13) and 75.7885° E", "values": ["75.7682", "23.1830", "75.7885", "23.1765"], "meaning": "chapter 52 audit summary row recording the historical transition from withdrawn 23.1765° N, 75.7885° E (D13 rule A record day) to Mahākāleśvara 23.1830° N, 75.7682° E (D13)", "equalsMeridian": ["UJJAYINI_LAT_DEG", "MERIDIAN_DEG"]},
  {"file": "pustaka/gen-sangraha.cjs", "fragment": "<h2 id=\"s52-2\">52.2. Which Ujjayinī: 75.7682° or 75.7885°</h2>", "values": ["75.7682", "75.7885"], "meaning": "chapter 52.2 section heading contrasting the D13 Mahākāleśvara meridian (75.7682° E) with the withdrawn Freeganj centroid (75.7885° E)", "equalsMeridian": ["MERIDIAN_DEG"]},
  {"file": "pustaka/gen-sangraha.cjs", "fragment": "tr(['<b>75.7682° E</b> (D13)', 'श्री महाकालेश्वर ज्योतिर्लिङ्ग", "values": ["75.7682", "23.18297", "75.76819"], "meaning": "chapter 52.2 OpenStreetMap survey row for the Mahākāleśvara jyotirliṅga (23.18297° N, 75.76819° E) establishing D13 75.7682° E", "equalsMeridian": ["MERIDIAN_DEG"]},
  {"file": "pustaka/gen-sangraha.cjs", "fragment": "tr(['75.7885° E (with 23.1765° N)', 'a point on the Dewas–Ujjain highway", "values": ["75.7885", "23.1765"], "meaning": "chapter 52.2 OpenStreetMap survey row identifying the withdrawn 23.1765° N, 75.7885° E point as the Freeganj highway geocoder centroid"},
  {"file": "pustaka/gen-sangraha.cjs", "fragment": "So the meridian is 75.7682° E, the owner's D13: the engine, the integer scripts and the app count on it. 75.7885°", "values": ["75.7682", "75.7885", "4.872", "203/3600000"], "meaning": "chapter 52.2 prose stating D13 (75.7682° E) and D13 rule A (+203/3,600,000 day = +4.872 s offset from sealed 75.7885° E records)", "equalsMeridian": ["MERIDIAN_DEG"]},
  {"file": "pustaka/gen-sangraha.cjs", "fragment": "The default site's 23.1765° N had come with the geocoder point. On the owner's word (13 November) the default site is the jyotirliṅga itself, 23.1830° N on 75.7682° E", "values": ["75.7682", "23.1830", "23.1765"], "meaning": "chapter 52.2 prose recording the 2026-11-13 replacement of withdrawn 23.1765° N with Mahākāleśvara 23.1830° N on 75.7682° E", "equalsMeridian": ["UJJAYINI_LAT_DEG", "MERIDIAN_DEG"]},
  {"file": "tantra/patha/refreeze-text-tier.cjs", "fragment": "(J2000_UT, 23.1765, 75.7885, 'ss');   // the co", "values": ["75.7885", "23.1765"], "meaning": "the coordinate BEO's frozen BE-S09 REF lagna (triveni.test.js) was computed at: the referee's, not the site; it moves only with that referee (R5)"},
  {"file": "test/drk-lambana.test.js", "fragment": " lat: 23.1765, lon: 75.7885 }, UJJ = { lat: req", "values": ["75.7885", "23.1765"], "meaning": "REFEREE: the coordinate the owner's standalone audit computed HP 59.80′ and lambana +55.26′ at; not recomputable here, so input and referee stay together (R5)"},
  {"file": "test/test-omni-engine.js", "fragment": "ual(M.MERIDIAN_DEG, 75.7682);", "values": ["75.7682", "23.1830"], "meaning": "the owner's ruled values pinned on the one place: a guard that meridian.js says D13 (2026-11-01) and the latitude of 2026-11-13", "equalsMeridian": ["UJJAYINI_LAT_DEG", "MERIDIAN_DEG"]},
  {"file": "test/test-udaya-holdout.json", "fragment": "\"places\":[{\"key\":\"ujjayini\",\"lat\":23.183,\"lon\":75.7682}", "values": ["75.7682", "23.183", "75.7885", "23.1765"], "meaning": "the one-line udaya-bīja holdout. 75.7682, 23.183: its place 'ujjayini' IS the site, written by its generator (tantra/bija-mapana/mk-udaya-holdout.js --write) from yantra/meridian.js when all five places were regenerated exactly (owner 2026-11-14 the site, 2026-11-15 'Regenerate all 5 exactly'; JSON prints 23.183). 75.7885, 23.1765: its refrozen record's 'replaced', the point 'ujjayini' had before (the archive's dṛk-tier fixture, SSP 4920fd5) beside that file's sha256 — history, FALSE as the site and read by no consumer", "equalsMeridian": ["UJJAYINI_LAT_DEG", "MERIDIAN_DEG"]},
  {"file": "tools/compare-all-engines-festivals.js", "fragment": "+ owner 2026-11-13 (75.76833 is withdrawn)", "values": ["75.76833"], "meaning": "a withdrawn value named as withdrawn (history; meridian.js WITHDRAWN)"},
  {"file": "tools/compute-ujjain-panchanga.js", "fragment": "f owner 2026-11-13 (75.76833 is withdrawn)", "values": ["75.76833"], "meaning": "a withdrawn value named as withdrawn (history; meridian.js WITHDRAWN)"},
  {"file": "tools/generate-full-past-year-report.js", "fragment": "+ owner 2026-11-13 (75.76833 is withdrawn)", "values": ["75.76833"], "meaning": "a withdrawn value named as withdrawn (history; meridian.js WITHDRAWN)"},
  {"file": "yantra/bija-patra.json", "fragment": "t = JD - 588465.5 + 75.7885/360); moved to unif", "values": ["75.7885"], "meaning": "the sealed bīja record's own 'time' field: the day count it was measured on (D13 rule A)"},
  {"file": "yantra/patha/corpus/research/derivations.json", "fragment": " at 23.1765° on the 75.7885 day)\",", "values": ["75.7885", "23.1765"], "meaning": "a dated history clause in a live claim: what the test read at the withdrawn point on the archive's day before 2026-11-15"},
  {"file": "yantra/patha/corpus/research/derivations.json", "fragment": "he nearest; exactly 75.7885/360 × N·R/S ≈ 138,5", "values": ["75.7885", "138502696568"], "meaning": "a quoted claim of the archived engine's test (bharat-ephemeris-offline 8175e8b lattice-invariants.test.js:117): its own day (R1)"},
  {"file": "yantra/patha/corpus/research/derivations.json", "fragment": "ht of Kali day 0 is 75.7885/360 day after Laṅkā", "values": ["75.7885", "138502696568"], "meaning": "the verbatim quote of that archived test line (8175e8b): its own day (R1)"},
  {"file": "yantra/patha/corpus/research/derivations.json", "fragment": "t = jd − 588465.5 + 75.7885/360, civil days fro", "values": ["75.7885"], "meaning": "the day count the three calendar manifests were sealed on (pre-D13); the entry's caveat carries the dated correction"},
  {"file": "yantra/patha/corpus/research/derivations.json", "fragment": "t = jd − 588465.5 + 75.7885/360), no ΔT, no mod", "values": ["75.7885"], "meaning": "BE-S08 anchors frozen on the archived engine's own day (history of BEO's kernel-regression, R1)"},
  {"file": "yantra/patha/corpus/research/derivations.json", "fragment": "t = jd − 588465.5 + 75.7885/360 — kernel-regres", "values": ["75.7885"], "meaning": "quoted from BEO kernel-regression.test.js:73: the archived engine's own day (R1)"},
  {"file": "yantra/patha/corpus/research/derivations.json", "fragment": "t = jd − 588465.5 + 75.7885/360, no ΔT) to the ", "values": ["75.7885"], "meaning": "a dated record of the adapter as built in bharat-ephemeris-offline: that engine's own day (history)"},
  {"file": "yantra/patha/corpus/research/library-sweep.json", "fragment": " for example Ujjain 23.18°N 75.78°E, Kurukṣet", "values": ["23.18", "75.78"], "meaning": "a dated sweep (2026-10-09) quoting what the maha-grantha edition then said (history, R3)"},
  {"file": "yantra/patha/corpus/research/ssea-audit.json", "fragment": " \"quote\": \"−motion×(75.7686°/360) so the valida", "values": ["75.7686"], "meaning": "an audit of another engine (SSEA, kaal-sacred-discovery 03ab60b) quoting that engine's own Ujjayinī longitude (other engine, history)"},
  {"file": "yantra/patha/corpus/research/ssea-audit.json", "fragment": "eśāntara, longitude 75.7686°)\",", "values": ["75.7686"], "meaning": "an audit of another engine (SSEA, kaal-sacred-discovery 03ab60b) quoting that engine's own Ujjayinī longitude (other engine, history)"},
  {"file": "yantra/patha/corpus/research/ssea-audit.json", "fragment": "ch to Ujjayinī. The 75.7686° value is an explic", "values": ["75.7686"], "meaning": "an audit of another engine (SSEA, kaal-sacred-discovery 03ab60b) quoting that engine's own Ujjayinī longitude (other engine, history)"},
  {"file": "yantra/patha/corpus/research/ssea-audit.json", "fragment": "ase_old - motion * (75.7686/360)\",", "values": ["75.7686"], "meaning": "an audit of another engine (SSEA, kaal-sacred-discovery 03ab60b) quoting that engine's own Ujjayinī longitude (other engine, history)"},
  {"file": "yantra/patha/corpus/research/ssea-audit.json", "fragment": "nts.ts L33-36 gives 75.7686/360 days and 75.768", "values": ["75.7686"], "meaning": "an audit of another engine (SSEA, kaal-sacred-discovery 03ab60b) quoting that engine's own Ujjayinī longitude (other engine, history)"},
  {"file": "yantra/patha/corpus/research/ssea-audit.json", "fragment": "ary\": \"Ujjain shift 75.7686°/15 = 5.0512 h time", "values": ["75.7686"], "meaning": "an audit of another engine (SSEA, kaal-sacred-discovery 03ab60b) quoting that engine's own Ujjayinī longitude (other engine, history)"},
  {"file": "yantra/patha/corpus/research/ssea-audit.json", "fragment": "equation\": \"Δλ = 13.176°/d × (75.7686°/15)/24 d = 2.773° ≈ 166.4′\",", "values": ["75.7686"], "meaning": "an audit of another engine (SSEA, kaal-sacred-discovery 03ab60b) quoting that engine's own Ujjayinī longitude (other engine, history)"},
  {"file": "yantra/patha/corpus/research/ssea-audit.json", "fragment": "    \"equation\": \"0.98560°/d × 75.7686°/360 d = 0.2074° = 12.45′\",", "values": ["75.7686"], "meaning": "an audit of another engine (SSEA, kaal-sacred-discovery 03ab60b) quoting that engine's own Ujjayinī longitude (other engine, history)"},
  {"file": "yantra/patha/corpus/research/ssea-audit.json", "fragment": ".1764°/d × (λ_obs − 75.7686)/360 ≈ 2.20′ per de", "values": ["75.7686"], "meaning": "an audit of another engine (SSEA, kaal-sacred-discovery 03ab60b) quoting that engine's own Ujjayinī longitude (other engine, history)"},
  {"file": "yantra/patha/corpus/research/ssea-audit.json", "fragment": "ana_surya = JD_UT + 75.7686/360 − 588465.5\",", "values": ["75.7686"], "meaning": "an audit of another engine (SSEA, kaal-sacred-discovery 03ab60b) quoting that engine's own Ujjayinī longitude (other engine, history)"},
  {"file": "yantra/patha/corpus/research/ssea-audit.json", "fragment": "equation\": \"Δλ = 13.176°/d × (75.7686°/15)/24 d = 2.773° ≈ 166.4′ (", "values": ["75.7686"], "meaning": "an audit of another engine (SSEA, kaal-sacred-discovery 03ab60b) quoting that engine's own Ujjayinī longitude (other engine, history)"},
  {"file": "yantra/patha/corpus/research/ssea-audit.json", "fragment": "    \"equation\": \"0.98560°/d × 75.7686°/360 d = 0.2074° = 12.45′ (ch", "values": ["75.7686"], "meaning": "an audit of another engine (SSEA, kaal-sacred-discovery 03ab60b) quoting that engine's own Ujjayinī longitude (other engine, history)"},
  {"file": "yantra/patha/corpus/research/ssea-audit.json", "fragment": "\"λ₀ = 75°46'06\\\"E = 75.7686°E.\",", "values": ["75.7686"], "meaning": "an audit of another engine (SSEA, kaal-sacred-discovery 03ab60b) quoting that engine's own Ujjayinī longitude (other engine, history)"},
  {"file": "yantra/patha/corpus/research/ssea-audit.json", "fragment": "e 75°46'06\\\" equals 75.76833°, not 75.7686°. The", "values": ["75.76833", "75.7686"], "meaning": "an audit of another engine (SSEA, kaal-sacred-discovery 03ab60b) quoting that engine's own Ujjayinī longitude (other engine, history)"},
  {"file": "yantra/patha/corpus/research/ssea-audit.json", "fragment": " + 46/60 + 6/3600 = 75.76833°\",", "values": ["75.76833"], "meaning": "an audit of another engine (SSEA, kaal-sacred-discovery 03ab60b) quoting that engine's own Ujjayinī longitude (other engine, history)"},
  {"file": "yantra/patha/corpus/research/ssea-audit.json", "fragment": "ft = lambda_0/360 = 75.7686/360 = 0.21047 day\",", "values": ["75.7686"], "meaning": "an audit of another engine (SSEA, kaal-sacred-discovery 03ab60b) quoting that engine's own Ujjayinī longitude (other engine, history)"},
  {"file": "yantra/patha/corpus/research/ssea-audit.json", "fragment": " − 0.052976 × (jd + 75.7686/360 − 588465.5) + d", "values": ["75.7686"], "meaning": "an audit of another engine (SSEA, kaal-sacred-discovery 03ab60b) quoting that engine's own Ujjayinī longitude (other engine, history)"},
  {"file": "yantra/patha/corpus/research/ssea-audit.json", "fragment": "jayinī deśāntara of 75.7686° appears as a day s", "values": ["75.7686"], "meaning": "an audit of another engine (SSEA, kaal-sacred-discovery 03ab60b) quoting that engine's own Ujjayinī longitude (other engine, history)"},
  {"file": "yantra/patha/editions/maha-grantha-full-edition.html", "fragment": " Pradesh, 23.1830°N 75.7682°E।</p>", "values": ["75.7682", "23.1830"], "meaning": "the edition names Ujjayinī / the Mahākāla meridian: the site at the ruled precision (a static text cannot read meridian.js; the gate checks it equals meridian.js)", "equalsMeridian": ["UJJAYINI_LAT_DEG", "MERIDIAN_DEG"]},
  {"file": "yantra/patha/editions/maha-grantha-full-edition.html", "fragment": "23.1830°N 75.7682°E is the jyotirliṅga itself (the owner's meridian, D13), not the Vedh Shala", "values": ["75.7682", "23.1830"], "meaning": "the edition's Ujjayinī observatory: the text's meridian (SS 1.62) is the jyotirliṅga's, and this point is the jyotirliṅga itself, not the Vedh Shala; the site at the ruled precision (a static text cannot read meridian.js; the gate checks it equals meridian.js)", "equalsMeridian": ["UJJAYINI_LAT_DEG", "MERIDIAN_DEG"]},
  {"file": "yantra/patha/editions/maha-grantha-full-edition.html", "fragment": "g>lat/lon:</strong> 23.1830°N 75.7682°E — the Mahākāleśvara jyotirliṅga itself", "values": ["75.7682", "23.1830"], "meaning": "the edition's Ujjain tīrtha locator: the jyotirliṅga itself, the meridian's own point (its next lines no longer put the jyotirliṅga ~3 km away); the site at the ruled precision (the gate checks it equals meridian.js)", "equalsMeridian": ["UJJAYINI_LAT_DEG", "MERIDIAN_DEG"]},
  {"file": "yantra/patha/editions/maha-grantha-full-edition.html", "fragment": "       : 23.1830°N, 75.7682°E  | Madhya Pradesh", "values": ["75.7682", "23.1830"], "meaning": "the edition names Ujjayinī / the Mahākāla meridian: the site at the ruled precision (a static text cannot read meridian.js; the gate checks it equals meridian.js)", "equalsMeridian": ["UJJAYINI_LAT_DEG", "MERIDIAN_DEG"]},
  {"file": "yantra/patha/test-fixtures/panchanga-days-68905b9.json", "fragment": "site { latitude 23.1830, deshantara 0 } — the Mahākāleśvara jyotirliṅga", "values": ["23.1830", "23.183", "23.1765"], "meaning": "the 68905b9 fixture re-frozen at the site by tantra/patha/make-panchanga-days.cjs (2026-11-15): its site written from yantra/meridian.js (the provenance label 23.1830, the JSON site 23.183); and, in its refrozen.identity record, the site of the file it replaced (23.1765), where the generator rebuilt that file byte for byte first (history)", "equalsMeridian": ["UJJAYINI_LAT_DEG"]},
  {"file": "yantra/patha/tier-unity.test.js", "fragment": "23.1765, longitude: 75.7885 });   // the ARCHIV", "values": ["75.7885", "23.1765"], "meaning": "the ARCHIVED engine's own default site (8175e8b, pre-D13): what its panchangAtJd returns without a site (another engine's own, R1)"},
  {"file": "yantra/purnanka-siddhanta-advanced.js", "fragment": "er (the old default 23.176", "values": ["23.176"], "meaning": "history: the old default, named as the withdrawn city point"},
  {"file": "yantra/udaya-bija.json", "fragment": "ionAtKali\": \"180° − 75.7885°\"", "values": ["75.7885"], "meaning": "the sealed udaya-bīja record's rotationAtKali: its own day's meridian (D13 rule A)"},
  {"file": "yantra/bhugola-tirtha.json", "fragment": "\"महाकालेश्वर (उज्जयिनी)\", \"anga\": \"\", \"lat\": 23.183, \"lon\": 75.7682", "values": ["75.7682", "23.183"], "meaning": "the Mahakalesvara jyotirlinga row in the 67-tirtha coordinate table (Phase B step 2b), equal to meridian.js (JSON prints 23.183)", "equalsMeridian": ["UJJAYINI_LAT_DEG", "MERIDIAN_DEG"]},
  {"file": "yantra/bhugola-tirtha.json", "fragment": "\"अवन्ती (भैरवपर्वत, उज्जयिनी)\", \"anga\": \"ऊर्ध्व ओष्ठ\", \"lat\": 23.183, \"lon\": 75.766", "values": ["23.183"], "meaning": "the Avanti (Bhairavaparvata, Ujjayini) shaktipitha coordinate from gen-tirtha.js:71 (distinct from Mahakalesvara, lon 75.766 E)"}
]);

function trackedFiles() {
  let list;
  try { list = cp.execSync('git ls-files', { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter(Boolean); }
  catch (e) {                                                    // a tree without .git (a git archive): walk it
    list = []; const walk = (d) => { for (const x of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) { const p = d ? `${d}/${x.name}` : x.name;
      if (x.isDirectory()) { if (!/^(\.git|node_modules)$/.test(x.name)) walk(p); } else list.push(p); } };
    walk('');
  }
  return list.filter((f) => !EXCLUDED.test(f) && CODE_OR_DATA.test(f) && f !== SELF && f !== ONE_PLACE && fs.existsSync(path.join(ROOT, f)));
}

function scan() {
  const hits = [];                                              // { file, line, text, values }
  for (const f of trackedFiles()) {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const guards = GUARDED.filter(([, , scope]) => scope === 'all' || CODE.test(f));
    if (!guards.some(([, re]) => re.test(src))) continue;
    src.split('\n').forEach((text, i) => {
      const values = guards.filter(([, re]) => re.test(text)).map(([name]) => name);
      if (values.length) hits.push({ file: f, line: i + 1, text, values });
    });
  }
  return hits;
}

function judge() {
  const hits = scan(), byFile = new Map();
  for (const h of hits) { if (!byFile.has(h.file)) byFile.set(h.file, []); byFile.get(h.file).push(h); }
  const covered = new Set(), stale = [], bad = [];
  for (const [k, e] of ALLOW.entries()) {
    const where = `allowlist #${k} ${e.file} «${e.fragment}»`;
    if (!e.file || !e.fragment || !Array.isArray(e.values) || !e.values.length || !e.meaning) { bad.push(`${where}: an entry needs file, fragment, values and meaning`); continue; }
    if (!fs.existsSync(path.join(ROOT, e.file))) { stale.push(`${where}: the file is gone`); continue; }
    const lines = fs.readFileSync(path.join(ROOT, e.file), 'utf8').split('\n'), at = [];
    lines.forEach((l, i) => { if (l.includes(e.fragment)) at.push(i + 1); });
    if (at.length !== 1) { (at.length ? bad : stale).push(`${where}: the fragment names ${at.length} lines (it must name exactly one)`); continue; }
    const h = (byFile.get(e.file) || []).find((x) => x.line === at[0]);
    const missing = e.values.filter((v) => !h || !h.values.includes(v));
    if (missing.length) { stale.push(`${where}: line ${at[0]} no longer carries ${missing.join(', ')}`); continue; }
    if (e.equalsMeridian) { const M = require(path.join(ROOT, ONE_PLACE)), line = lines[at[0] - 1];
      const off = e.equalsMeridian.filter((k) => !line.includes(M[k].toFixed(4)) && !line.includes(String(M[k])));
      if (off.length) { bad.push(`${where}: line ${at[0]} names the site but does not show meridian.js ${off.join(', ')}`); continue; } }
    for (const v of e.values) covered.add(`${e.file}:${at[0]}:${v}`);
  }
  const loose = [];
  for (const h of hits) for (const v of h.values) if (!covered.has(`${h.file}:${h.line}:${v}`)) loose.push({ ...h, value: v });
  return { hits, loose, stale, bad };
}

if (require.main === module && process.argv.includes('--list')) {
  const { loose, stale, bad } = judge();
  for (const x of loose) console.log(`${x.file}:${x.line}\t${x.value}\t${x.text.trim().slice(0, 200)}`);
  for (const s of [...stale, ...bad]) console.log(s);
  console.log(`${loose.length} unnamed occurrences, ${stale.length} stale and ${bad.length} malformed allowlist entries`);
  process.exit(0);
}

test('the site, the meridians and their derived numbers are read from yantra/meridian.js; every other occurrence is named with its meaning', (t) => {
  const { hits, loose, stale, bad } = judge();
  const show = (a) => a.slice(0, 60).map((x) => (typeof x === 'string' ? x : `${x.file}:${x.line} ${x.value} — ${x.text.trim().slice(0, 140)}`)).join('\n');
  assert.equal(bad.length, 0, `malformed allowlist entries:\n${show(bad)}`);
  assert.equal(stale.length, 0, `stale allowlist entries (the line changed: remove or correct the entry):\n${show(stale)}`);
  assert.equal(loose.length, 0, `${loose.length} bare literal(s) of the site, a meridian or a derived number outside ${ONE_PLACE} — read meridian.js, or name the occurrence in the allowlist with its meaning:\n${show(loose)}`);
  assert.ok(hits.length >= ALLOW.length, 'every allowlist entry covers a scanned line');
  const waiting = ALLOW.filter((e) => e.waits);
  if (waiting.length) t.diagnostic(`${waiting.length} occurrence(s) wait for ${[...new Set(waiting.map((e) => e.waits))].join(', ')}: ${waiting.map((e) => e.file).join(', ')}`);
});

test('the gate catches what it guards: a bare site literal planted in a scanned line is reported', () => {
  const planted = 'const SITE = { latitude: 23.1765, longitude: 75.7885 };';
  const caught = GUARDED.filter(([, re]) => re.test(planted)).map(([n]) => n);
  assert.deepEqual(caught, ['75.7885', '23.1765']);
  assert.equal(GUARDED.filter(([, re]) => re.test('const x = 23.17654, y = 175.7885, z = 123.1830;')).length, 0, 'digit boundaries: no partial matches');
  assert.ok(GUARDED.some(([n, re]) => n === '588465.289…' && re.test('jd0 = 588465.2895327778')));
});
