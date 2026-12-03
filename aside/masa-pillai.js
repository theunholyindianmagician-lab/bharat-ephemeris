'use strict';
/**
 * aside/masa-pillai.js — Sankranti-based lunar & solar month names (amanta, purnimanta, adhika, kshaya)
 * compared against Pillai (1922) inscriptions.
 *
 * Pramana: आधुनिक / ऐतिहासिक (AS-03 — referee & month-naming aside harness; never alters core patha).
 * Reuses Julian/Saka/OCR primitives from ./sewell-table1.js and ./pillai-julian.js.
 */

const fs = require('node:fs');
const path = require('node:path');
const Panchanga = require('../yantra/patha/panchanga.js');
const Sewell = require('./sewell-table1.js');
const PJ = require('./pillai-julian.js');

const PRAMANA = 'आधुनिक / ऐतिहासिक (AS-03: Pillai 1911/1922 masa naming referee harness, never in core)';

const MASA_12 = Object.freeze([
  'Caitra', 'Vaishakha', 'Jyeshtha', 'Ashadha',
  'Shravana', 'Bhadrapada', 'Ashvina', 'Kartika',
  'Margashirsha', 'Pausha', 'Magha', 'Phalguna',
]);
const RASHI_12 = Object.freeze([
  'Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya',
  'Tula', 'Vrischika', 'Dhanus', 'Makara', 'Kumbha', 'Mina',
]);
const TAMIL_12 = Object.freeze([
  'Chittirai', 'Vaikasi', 'Ani', 'Adi', 'Avani', 'Purattasi',
  'Aippasi', 'Karttigai', 'Margali', 'Tai', 'Masi', 'Panguni',
]);

// Map canonical diacritic Panchanga names to ASCII MASA_12 / RASHI_12.
const PANCHANGA_MASA_TO_ASCII = Object.freeze(
  Object.fromEntries(Panchanga.MONTH.map((m, i) => [m, MASA_12[i]]))
);
const PANCHANGA_RASHI_TO_ASCII = Object.freeze(
  Object.fromEntries(Panchanga.RASHI.map((r, i) => [r, RASHI_12[i]]))
);

const SAURA_INDEX = Object.freeze({
  mesha: 0, vrishabha: 1, rishabha: 1, mithuna: 2, karka: 3, kataka: 3, karkataka: 3,
  simha: 4, kanya: 5, tula: 6, vrischika: 7, vrischikha: 7, dhanus: 8, dhanu: 8,
  makara: 9, kumbha: 10, mina: 11,
});
const TAMIL_INDEX = Object.freeze({
  chittirai: 0, vaikasi: 1, ani: 2, adi: 3, avani: 4, avam: 4,
  purattasi: 5, aippasi: 6, kartigai: 7, karttigai: 7, margali: 8, margazhi: 8,
  tai: 9, masi: 10, panguni: 11, mfitii: 10, mma: 11,
});
const NORM = Object.freeze({
  chaitra: 'Caitra', caitra: 'Caitra',
  vaisakha: 'Vaishakha', vaishakha: 'Vaishakha',
  jyeshtha: 'Jyeshtha', jyaishtha: 'Jyeshtha',
  ashadha: 'Ashadha',
  sravana: 'Shravana', shravana: 'Shravana',
  bhadrapada: 'Bhadrapada',
  asvina: 'Ashvina', ashvina: 'Ashvina', asvayuja: 'Ashvina',
  karttika: 'Kartika', kartika: 'Kartika',
  margasirsha: 'Margashirsha', margashirsha: 'Margashirsha',
  pausha: 'Pausha', pushya: 'Pausha',
  magha: 'Magha', phalguna: 'Phalguna',
});
const SAURA = new Set([
  'mesha', 'vrishabha', 'rishabha', 'mithuna', 'karka', 'kataka',
  'simha', 'kanya', 'tula', 'vrischika', 'vrischikha', 'dhanus',
  'makara', 'kumbha', 'mina', 'dhanu', 'vrishcika',
]);
const ADHIKA_OCR = new Set(['adhika', 'adbika', 'adhila', 'adhilca', 'adhilia']);
const SAURA_EXTRA = new Set([
  'adi', 'avani', 'avam', 'masi', 'mma', 'mfitii',
  'margali', 'margazhi', 'aipasi', 'aippasi', 'aippafii',
]);
const MOONWORDS = new Set([
  'paurmma', 'paurnma', 'pourmma', 'paurnama', 'purnama',
  'paurmi', 'punmma', 'paunma',
]);
const PAKSHALETT = new Set([
  'au', 'su', 'ba', 'an', 'bn', 'gu', 'fu', 'sn', 'df', 'in',
  'u', 'n', 'ha', 'fin', 'flu', '6u', 'uu', '4u', '6a', 'di',
]);
const MARK_PAKSHA = Object.freeze({
  ba: 'Krishna', ha: 'Krishna', bu: 'Krishna', bn: 'Krishna',
  su: 'Shukla', '6u': 'Shukla', uu: 'Shukla', fiu: 'Shukla',
  fin: 'Shukla', flu: 'Shukla', sn: 'Shukla',
});
const NON_MONTH = new Set([
  'ravi', 'soma', 'mangala', 'budha', 'guru', 'shukra', 'shani',
  'somavara', 'mangalavara', 'budhavara', 'gurvara', 'shukravara',
  'shanivara', 'ravivara', 'sunday', 'monday', 'tuesday',
  'wednesday', 'thursday', 'friday', 'saturday',
  'rayana', 'ayana', 'yanam', 'purra', 'purva', 'para', 'apara',
  'sankramana', 'sankramama', 'sankranti', 'kranti',
  'lunai', 'lunar', 'solar', 'eclipse', 'eolipse',
  'fiukla', 'sukla', 'cukla', 'fukla', 'krishna', 'krisna', 'krsna',
  'january', 'february', 'march', 'april', 'june', 'july',
  'august', 'september', 'october', 'november', 'december',
  'shukla', 'paksha', 'saka', 'saku', 'gaka',
  'pratipada', 'dvitiya', 'tritiya', 'caturthi', 'pancami', 'shashthi',
  'saptami', 'ashtami', 'navami', 'dashami', 'ekadashi', 'dvadashi',
  'trayodashi', 'caturdashi', 'purnima', 'amavasya', 'paurnima',
  'prabhava', 'vibhava', 'sukla2', 'pramoda', 'prajapati', 'angirasa',
  'srimukha', 'bhava', 'yuva', 'dhatri', 'isvara', 'bahudhanya',
  'pramathi', 'vikrama', 'vrisha', 'citrabhanu', 'svabhanu', 'tarana',
  'parthiva', 'vyaya', 'sarvajit', 'sarvadhari', 'virodhi', 'vikriti',
  'khara', 'nandana', 'vijaya', 'jaya', 'manmatha', 'durmukha',
  'hevilambi', 'vilambi', 'vikari', 'sarvari', 'plava', 'subhakrit',
  'sobhakrit', 'krodhi', 'visvavasu', 'parabhava', 'plavanga',
  'kilaka', 'saumya', 'sadharana', 'virodhikrit', 'paridhavi',
  'pramadi', 'ananda', 'rakshasa', 'anala', 'pingala', 'kalayukta',
  'siddharthi', 'raudra', 'durmati', 'dundubhi', 'rudhirodgari',
  'raktakshi', 'krodhana', 'kshaya', 'uttarayana', 'dakshinayana',
  'expired', 'current', 'nakshatra', 'tithi', 'yoga', 'karana', 'ghatika', 'nalika',
]);

const PAKSHA_MARK = /(?<![A-Za-z])(?:su|6u|uu|ba|ha|fiu|fin|flu)(?![A-Za-z])|(?<![A-Za-z])(?:an|bn|gu|fu|au|sn|df|bu|in|4u|6a|u|n)[.,:\s]*(?:di|d1|dh|diy)(?![A-Za-z])/gi;
const FULLMOON_TOK = /(?<![A-Za-z])p[A-Za-z]{0,3}n+[A-Za-z]{0,5}(?![A-Za-z])/gi;
const AMAVAS_TOK = /(?<![A-Za-z])(?:amav[A-Za-z]{0,4}|amas[A-Za-z]{0,4})(?![A-Za-z])/gi;
const MONTH_SLOT_NUMBER = /(?<![A-Za-z&\d])(\d{1,2})\s*,\s*(?:su|6u|uu|ba|ha|bu|fiu|fin|flu|sn)[.,:\s]*(?:di|dl|d1)/i;

function normMonth(s) {
  if (!s) return null;
  const k = String(s).trim().toLowerCase();
  return NORM[k] || PANCHANGA_MASA_TO_ASCII[s] || null;
}

function isSaura(s) {
  return Boolean(s) && SAURA.has(String(s).trim().toLowerCase());
}

function ownPrint(text) {
  const m = PJ.AD_MARK.exec(text);
  PJ.AD_MARK.lastIndex = 0;
  if (m && m.index > 30) return text.slice(0, m.index);
  return text;
}

function purnimantaNameOfPaksha(amantaIdx, shukla) {
  return shukla ? amantaIdx : (amantaIdx + 1) % 12;
}

function signedDiff(engineIdx, printedIdx) {
  const d = ((engineIdx - printedIdx) % 12 + 12) % 12;
  return d > 6 ? d - 12 : d;
}

function matchVocab(key, cutoff = 0.5) {
  if (NORM[key]) return NORM[key];
  if (SAURA.has(key) || SAURA_EXTRA.has(key)) return `saura:${key}`;
  let bestS = null;
  let scoreS = 0.6;
  for (const cand of new Set([...SAURA, ...SAURA_EXTRA])) {
    const r = PJ.sequenceMatcherRatio(key, cand);
    if (r >= scoreS) {
      bestS = cand;
      scoreS = r;
    }
  }
  const scored = Object.keys(NORM)
    .map((cand) => [PJ.sequenceMatcherRatio(key, cand), cand])
    .sort((a, b) => b[0] - a[0]);
  const [r1, c1] = scored[0];
  const [r2, c2] = scored[1];
  const n1 = NORM[c1];
  const n2 = NORM[c2];
  if (r1 > cutoff && n1 !== n2 && (r1 - r2) < 0.08) return `ambig:${c1}/${c2}`;
  if (bestS !== null && (r1 <= cutoff || scoreS >= r1)) return `saura:${bestS}`;
  if (r1 > cutoff) return n1;
  return null;
}

function ocrMonth(rawText) {
  const text = ownPrint(rawText);
  const toks = text.match(/[A-Za-z&]{2,14}/g) || [];
  const adhika = toks.some((t) => ADHIKA_OCR.has(PJ.letters(t)));
  const moonword = toks.some((t) => MOONWORDS.has(PJ.letters(t)));
  const marks = [];
  let anchor = moonword ? 'full' : null;
  for (const mm of text.matchAll(PAKSHA_MARK)) marks.push(mm.index);
  for (const mm of text.matchAll(/[Pp][Aa][A-Za-z]{0,3}k[Ss][A-Za-z]{0,3}/g)) marks.push(mm.index);
  for (const mm of text.matchAll(/(?<![A-Za-z])(?:amavasy?[a-z]*|paurnami|purnima)/gi)) {
    marks.push(mm.index);
    if (!anchor) anchor = mm[0].toLowerCase().startsWith('am') ? 'new' : 'full';
  }
  for (const mm of text.matchAll(FULLMOON_TOK)) {
    const k = PJ.letters(mm[0]);
    if (NON_MONTH.has(k) || k in TAMIL_INDEX) continue;
    if (!mm[0].toLowerCase().includes('vasu') && mm[0].length <= 9) {
      marks.push(mm.index);
      if (!anchor) anchor = 'full';
    }
  }
  for (const mm of text.matchAll(AMAVAS_TOK)) {
    marks.push(mm.index);
    if (!anchor) anchor = 'new';
  }
  for (const mm of text.matchAll(/(?<![A-Za-z])(?:full|fall)[\s-]+moon(?![A-Za-z])/gi)) {
    marks.push(mm.index);
    if (!anchor) anchor = 'full';
  }
  for (const mm of text.matchAll(/(?<![A-Za-z])(?:eclipse|eolipse)(?![A-Za-z])/gi)) {
    marks.push(mm.index);
  }
  marks.sort((a, b) => a - b);
  const cands = [];
  for (const pos of marks) {
    const before = text.slice(0, pos).match(/[A-Za-z&]{2,14}/g) || [];
    for (const t of before.slice(-8).reverse()) {
      const k = PJ.letters(t);
      if (!k || NON_MONTH.has(k) || PAKSHALETT.has(k)) continue;
      if (k.includes('sankr') || k.includes('nkrt') || k.includes('kranti') || k.includes('kramana')) continue;
      if (new RegExp(`^${FULLMOON_TOK.source}$`, 'i').test(t) || new RegExp(`^${AMAVAS_TOK.source}$`, 'i').test(t)) continue;
      if (MOONWORDS.has(k)) continue;
      if (t.includes('-')) cands.push(...t.split('-').filter(Boolean));
      else cands.push(t);
      break;
    }
  }
  for (const tok of cands) {
    const hit = matchVocab(PJ.letters(tok));
    if (hit !== null) {
      if (hit.startsWith('saura:')) return { printed: tok, lunar: null, rule: 'saura', printed_adhika: adhika, anchor };
      if (hit.startsWith('ambig:')) {
        return { printed: tok, lunar: null, rule: 'ocr_ambiguous', printed_adhika: adhika, anchor, ambiguous: hit.slice(6) };
      }
      return { printed: tok, lunar: hit, rule: 'positional', printed_adhika: adhika, anchor };
    }
  }
  for (const tok of toks) {
    const key = PJ.letters(tok);
    if (key in NORM && key !== 'pushya') return { printed: tok, lunar: NORM[key], rule: 'alias', printed_adhika: adhika };
    if (SAURA.has(key) || SAURA_EXTRA.has(key)) return { printed: tok, lunar: null, rule: 'saura', printed_adhika: adhika };
  }
  return null;
}

function pakshaFromMark(text) {
  const mm = PAKSHA_MARK.exec(ownPrint(text));
  PAKSHA_MARK.lastIndex = 0;
  if (!mm) return null;
  const key = mm[0].toLowerCase().split(/[.,:\s]/)[0];
  return MARK_PAKSHA[key] || null;
}

function solarIndexOf(token) {
  if (!token) return null;
  const key = PJ.letters(token);
  if (key in SAURA_INDEX) return SAURA_INDEX[key];
  if (key in TAMIL_INDEX) return TAMIL_INDEX[key];
  let best = null;
  let score = 0.55;
  for (const [cand, idx] of [...Object.entries(SAURA_INDEX), ...Object.entries(TAMIL_INDEX)]) {
    if (cand.length < 4) continue;
    const r = PJ.sequenceMatcherRatio(key, cand);
    if (r > score) {
      best = idx;
      score = r;
    }
  }
  return best;
}

function sauraMasa(tDays) {
  const p = Panchanga.placesAt(tDays);
  const idx = Math.floor((((p.sun % 360) + 360) % 360) / 30);
  return {
    index: idx,
    rashi: RASHI_12[idx],
    tamil: TAMIL_12[idx],
    pramana: 'patha SS 14.3 + Pillai 1911 Table II (source rule)',
  };
}

function engineMonth(A, site = Sewell.UJJAYINI_SITE) {
  const pa = Panchanga.panchanga(A, site);
  const mAscii = PANCHANGA_MASA_TO_ASCII[pa.month.name] || pa.month.name;
  const t0 = pa.tithi[0];
  const paksha = t0.paksha === 'śukla' ? 'Shukla' : 'Krishna';
  const sank = Panchanga.sankrantisBetween(pa.month.start - 45, pa.month.end + 45);
  const prev = sank.filter((s) => s.at <= pa.sunrise);
  const foll = sank.filter((s) => s.at > pa.sunrise);
  return {
    A,
    t: pa.sunrise,
    masa: mAscii,
    masa_index: MASA_12.indexOf(mAscii),
    paksha,
    adhika: Boolean(pa.month.adhika),
    kshaya: Boolean(pa.month.kshaya),
    vara_ss: Sewell.VARA_NORM[pa.vara] || pa.vara,
    vara_en: PJ.EN_WEEKDAYS[(Sewell.WEEKDAY_VARA.indexOf(Sewell.VARA_NORM[pa.vara]) + 7) % 7] || null,
    tithi_index: t0.index - 1,
    tithi_name: t0.name,
    amanta_start: pa.month.start,
    amanta_end: pa.month.end,
    sank_prev: prev.length ? prev[prev.length - 1] : null,
    sank_next: foll.length ? foll[0] : null,
    sank_all: sank,
    sank_in_month: pa.month.sankrantis || [],
  };
}

function loadUniverse(opts = {}) {
  const dir = PJ.resolveItihasaDir(opts.corpusDir);
  if (!dir) return [];
  const datedPath = path.join(dir, 'pillai-dated-rows.json');
  const dated = fs.existsSync(datedPath) ? JSON.parse(fs.readFileSync(datedPath, 'utf8')).rows : [];
  const corp = new Map();
  for (const r of PJ.loadCorpus(dir)) {
    if (r.julian) corp.set(r.page_line, r);
  }
  const out = [];
  for (const d of dated) {
    const c = corp.get(d.page_line);
    if (c) corp.delete(d.page_line);
    out.push({
      page_line: d.page_line,
      julian: d.julian,
      ahargana: d.ahargana,
      saka_year: d.saka_year,
      ad: d.ad,
      tithi_print: d.tithi_print,
      month: c ? c.month : null,
      paksha: c ? c.paksha : null,
      tithi: c ? c.tithi : null,
      vara: c ? c.vara : null,
      scheme: c ? c.scheme : null,
      source_file: c ? 'corpus+dated' : 'dated-only',
    });
  }
  for (const [pl, c] of corp) {
    out.push({
      page_line: pl,
      julian: c.julian,
      ahargana: c.ad ? c.ad.ahargana : null,
      saka_year: c.saka_year,
      month: c.month,
      paksha: c.paksha,
      tithi: c.tithi,
      vara: c.vara,
      scheme: c.scheme,
      source_file: 'corpus-only',
    });
  }
  out.sort((a, b) => (a.julian.y - b.julian.y) || (a.julian.m - b.julian.m) || (a.julian.d - b.julian.d) || (a.page_line - b.page_line));
  return out;
}

function scoreRow(rec, opts = {}) {
  const jb = rec.julian;
  const A = Sewell.aharganaOfJulian(jb.y, jb.m, jb.d);
  const out = {
    page_line: rec.page_line,
    julian: jb,
    A,
    saka_year: rec.saka_year,
    printed_raw: rec.month,
    printed_paksha: rec.paksha,
    printed_tithi: rec.tithi,
    scheme: rec.scheme,
    source_file: rec.source_file,
  };
  let printed = normMonth(rec.month);
  if (printed === null && !isSaura(rec.month)) {
    const rowText = opts.rowText || '';
    const m = rowText ? ocrMonth(rowText) : null;
    if (!m) {
      out.class = rec.month === null || rec.month === 'unknown' ? 'month_unknown' : 'month_not_found';
      return out;
    }
    if (m.rule === 'ocr_ambiguous') {
      out.class = 'ocr_ambiguous';
      return out;
    }
    if (m.lunar === null) {
      out.class = 'saura_print';
      return out;
    }
    printed = m.lunar;
  } else if (printed === null && isSaura(rec.month)) {
    out.class = 'saura_print';
    return out;
  }
  out.printed = printed;
  out.printed_index = MASA_12.indexOf(printed);
  const e = engineMonth(A, opts.site || Sewell.UJJAYINI_SITE);
  out.engine = e.masa;
  out.engine_index = e.masa_index;
  out.engine_adhika = e.adhika;
  out.engine_kshaya = e.kshaya;
  out.engine_paksha = e.paksha;
  const d = signedDiff(e.masa_index, out.printed_index);
  out.month_diff = d;
  const purnIdx = purnimantaNameOfPaksha(e.masa_index, e.paksha === 'Shukla');
  out.purnimanta_name = MASA_12[purnIdx];
  const purn = e.paksha === 'Krishna' && rec.paksha === 'Krishna' && out.printed_index === purnIdx;
  out.purnimanta_explains = Boolean(purn);
  out.class = d === 0 ? 'exact' : (Math.abs(d) === 1 ? (purn ? 'off_by_one_purnimanta' : 'off_by_one') : 'other');
  return out;
}

function scoreAll(opts = {}) {
  return loadUniverse(opts).map((r) => scoreRow(r, opts));
}

module.exports = Object.freeze({
  PRAMANA,
  MASA_12,
  RASHI_12,
  TAMIL_12,
  PANCHANGA_MASA_TO_ASCII,
  PANCHANGA_RASHI_TO_ASCII,
  SAURA_INDEX,
  TAMIL_INDEX,
  NORM,
  SAURA,
  normMonth,
  isSaura,
  purnimantaNameOfPaksha,
  signedDiff,
  ocrMonth,
  pakshaFromMark,
  solarIndexOf,
  sauraMasa,
  engineMonth,
  loadUniverse,
  scoreRow,
  scoreAll,
});
