'use strict';
/**
 * aside/pillai-julian.js — Pillai (1922) Travancore Archaeological Series inscriptions referee
 * scored by printed A.D. Julian dates -> Kali ahargana via Sewell/Julian bridge.
 *
 * Pramana: आधुनिक / ऐतिहासिक (AS-03 — referee harness only; never alters core patha).
 * Anchor derived solely from ./sewell-table1.js (which reads MERIDIAN.KALI_JD0).
 */

const fs = require('node:fs');
const path = require('node:path');
const Panchanga = require('../yantra/patha/panchanga.js');
const Sewell = require('./sewell-table1.js');

const PRAMANA = 'आधुनिक / ऐतिहासिक (AS-03: Pillai 1922 printed Julian date referee harness, never in core)';

const EN_MONTHS = Object.freeze([
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]);
const EN_WEEKDAYS = Sewell.WEEKDAY_EN;

const MONTH_OCR = Object.freeze({
  july: 'July', julv: 'July', jnne: 'June', jun: 'June', maroh: 'March',
  marph: 'March', march: 'March', april: 'April', angust: 'August',
  aujffust: 'August', septem: 'September', septembor: 'September',
  ootober: 'October', october: 'October', novembor: 'November',
  decsnfbet: 'December', jeoember: 'December', deoember: 'December',
  december: 'December', febrnary: 'February', febiuary: 'February',
  february: 'February', january: 'January', may: 'May',
});
const WEEKDAY_OCR = Object.freeze({
  monday: 'Monday', mouday: 'Monday', moncay: 'Monday', tuesday: 'Tuesday',
  wednesday: 'Wednesday', 'wednesday,': 'Wednesday', thursday: 'Thursday',
  friday: 'Friday', saturday: 'Saturday', sunday: 'Sunday',
  bnnday: 'Sunday', satnrdav: 'Saturday',
});

const ROW_MARK = /(?:[A-Za-z&\u00a7$3]{0,3}aka|\u00a7aku|ftaka|Safe)\s*[\[\d]/;
const SAKA_YEAR = /(?:[A-Za-z&\u00a7$3]{0,3}aka|\u00a7aku|Safe)\s*([^,;]{1,16})/;
const AD_MARK = /(?:=+\s*\*?\s*|\b)A[.,\s]{0,2}(?:D|[1I!l]\)?)[.,]?\s*[\s,.]*/g;

const TITHI_NAMES = Object.freeze([
  'Pratipada', 'Dvitiya', 'Tritiya', 'Caturthi', 'Pancami', 'Shashthi',
  'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dvadashi',
  'Trayodashi', 'Caturdashi', 'Purnima', 'Amavasya',
]);
const TITHI_OCR = Object.freeze({
  prathama: 'Pratipada', pratipada: 'Pratipada', prathamn: 'Pratipada',
  dvitlya: 'Dvitiya', dvittya: 'Dvitiya',
  tntiys: 'Tritiya', tritlya: 'Tritiya', trtiiya: 'Tritiya',
  cbaturthi: 'Caturthi', caturthi: 'Caturthi', chaturthi: 'Caturthi',
  panohami: 'Pancami', pafiohami: 'Pancami', pafioha: 'Pancami', pancami: 'Pancami',
  shashti: 'Shashthi', sasthi: 'Shashthi', shashthi: 'Shashthi',
  saptami: 'Saptami', ashtami: 'Ashtami', astami: 'Ashtami',
  navami: 'Navami', dafiami: 'Dashami', dasami: 'Dashami', dashami: 'Dashami',
  ekadasi: 'Ekadashi', ekadashi: 'Ekadashi', skadaii: 'Ekadashi', eksdafil: 'Ekadashi',
  dvadasi: 'Dvadashi', dvftdasi: 'Dvadashi', dvftdafii: 'Dvadashi', dvftdaai: 'Dvadashi', dvadashi: 'Dvadashi',
  trayodasi: 'Trayodashi', trayodafii: 'Trayodashi', traycdafii: 'Trayodashi',
  trayodashi: 'Trayodashi', trayodagi: 'Trayodashi', trayoda: 'Trayodashi',
  caturdasi: 'Caturdashi', caturdashi: 'Caturdashi', chaturdnfii: 'Caturdashi',
  tntlya: 'Tritiya', navaml: 'Navami', saptaml: 'Saptami', dasarnl: 'Dashami', ash: 'Ashtami',
  purnima: 'Purnima', paurnami: 'Purnima', paurnima: 'Purnima', poornima: 'Purnima',
  amavasya: 'Amavasya', amavasyaa: 'Amavasya',
});
const TITHI_MARK = /(?<![A-Za-z])(su|6u|fiu|fin|uu|ba|ha)[.,:\s]*(?:di|dl|d1)?[.,:\s]*(\d{1,2}|[A-Za-z]{1,14})(?![A-Za-z])/gi;
const PAKSHA_MAP = Object.freeze({
  su: 'Shukla', '6u': 'Shukla', fiu: 'Shukla', fin: 'Shukla', uu: 'Shukla',
  ba: 'Krishna', ha: 'Krishna',
});
const VARA_EN = Object.freeze({
  Soma: 'Monday', Mangala: 'Tuesday', Budha: 'Wednesday', Guru: 'Thursday',
  Shukra: 'Friday', Shani: 'Saturday', Ravi: 'Sunday',
});
const VARA_SS = Object.freeze({
  Sunday: 'Ravi', Monday: 'Soma', Tuesday: 'Mangala', Wednesday: 'Budha',
  Thursday: 'Guru', Friday: 'Shukra', Saturday: 'Shani',
});

function letters(tok) {
  return String(tok || '').replace(/[^A-Za-z]/g, '').toLowerCase();
}

/** Gestalt pattern-matching ratio matching Python difflib.SequenceMatcher(None, a, b).ratio(). */
function sequenceMatcherRatio(a, b) {
  if (!a && !b) return 1.0;
  if (!a || !b) return 0.0;
  function lcsLen(s1Lo, s1Hi, s2Lo, s2Hi) {
    let bestI = s1Lo;
    let bestJ = s2Lo;
    let bestSize = 0;
    const prev = new Map();
    for (let i = s1Lo; i < s1Hi; i++) {
      const next = new Map();
      for (let j = s2Lo; j < s2Hi; j++) {
        if (a[i] === b[j]) {
          const k = (prev.get(j - 1) || 0) + 1;
          next.set(j, k);
          if (k > bestSize) {
            bestSize = k;
            bestI = i - k + 1;
            bestJ = j - k + 1;
          }
        }
      }
      prev.clear();
      for (const [k, v] of next) prev.set(k, v);
    }
    if (bestSize === 0) return 0;
    return bestSize +
      lcsLen(s1Lo, bestI, s2Lo, bestJ) +
      lcsLen(bestI + bestSize, s1Hi, bestJ + bestSize, s2Hi);
  }
  return (2 * lcsLen(0, a.length, 0, b.length)) / (a.length + b.length);
}

function bestMatch(tok, table, names, cutoff = 0.7) {
  const key = letters(tok);
  if (!key) return null;
  if (table[key]) return table[key];
  for (const name of names) {
    if (key.length >= 3 && name.toLowerCase().startsWith(key.slice(0, 3))) return name;
  }
  let best = null;
  let score = cutoff;
  for (const name of names) {
    const r = sequenceMatcherRatio(key, name.toLowerCase());
    if (r > score) {
      best = name;
      score = r;
    }
  }
  return best;
}

function resolvePillaiSource(overridePath) {
  if (overridePath && fs.existsSync(overridePath)) return overridePath;
  const candidates = [
    path.join(__dirname, '..', 'sources', 'pillai-1922', 'wg432_djvu.txt'),
    path.join(__dirname, '..', '..', 'nava-kala-spanda-yantra', 'sources', 'pillai-1922', 'wg432_djvu.txt'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function resolveItihasaDir(overrideDir) {
  if (overrideDir && fs.existsSync(overrideDir)) return overrideDir;
  const candidates = [
    path.join(__dirname, '..', 'corpus', 'itihasa'),
    path.join(__dirname, '..', 'yantra', 'patha', 'corpus', 'itihasa'),
    path.join(__dirname, '..', '..', 'nava-kala-spanda-yantra', 'corpus', 'itihasa'),
  ];
  for (const d of candidates) {
    if (fs.existsSync(d)) return d;
  }
  return null;
}

function parseSaka(line) {
  const m = SAKA_YEAR.exec(line);
  if (!m) return [null, ''];
  const raw = m[1];
  const digits = raw.replace(/[^0-9]/g, '');
  if (digits.length !== 3 && digits.length !== 4) return [null, raw.trim()];
  const y = Number(digits);
  if (y < 500 || y > 1799) return [null, raw.trim()];
  return [y, raw.trim()];
}

function ocrDigits(tok) {
  const t = tok.trim();
  if (/^\d+$/.test(t)) return Number(t);
  const norm = t.replace(/[lI]/g, '1').replace(/[Ss]/g, '5');
  if (/^\d{1,2}$/.test(norm)) return Number(norm);
  return null;
}

function firstAdIndex(text) {
  AD_MARK.lastIndex = 0;
  const m = AD_MARK.exec(text);
  return m ? m.index : -1;
}

function printedTithiFromText(text) {
  let t = text;
  const adAt = firstAdIndex(t);
  if (adAt > 30) t = t.slice(0, adAt);
  t = t.replace(/(\d)\[(\d)\]/g, '$1$2');
  TITHI_MARK.lastIndex = 0;
  let mm;
  while ((mm = TITHI_MARK.exec(t)) !== null) {
    const pak = PAKSHA_MAP[mm[1].toLowerCase()];
    if (!pak) continue;
    const tok = mm[2];
    let name = null;
    let n = ocrDigits(tok);
    if (n !== null) {
      if (n < 1 || n > 30) continue;
      if (pak === 'Shukla' && n > 15) continue;
      if (pak === 'Krishna' && n > 15 && n !== 30) continue;
    } else {
      name = bestMatch(tok, TITHI_OCR, TITHI_NAMES, 0.72);
      if (!name) {
        const tail = t.slice(mm.index + mm[0].length, mm.index + mm[0].length + 20);
        const words = tail.match(/[A-Za-z]{5,14}/g) || [];
        for (const w of words) {
          const cand = bestMatch(w, TITHI_OCR, TITHI_NAMES, 0.72);
          if (cand) {
            name = cand;
            break;
          }
        }
        if (!name) continue;
      }
    }
    if (!name) {
      if (pak === 'Krishna' && (n === 15 || n === 30)) name = 'Amavasya';
      else if (pak === 'Shukla' && n === 15) name = 'Purnima';
      else name = TITHI_NAMES[n - 1];
    }
    let index;
    if (name === 'Amavasya') {
      n = 15;
      index = 29;
    } else if (name === 'Purnima') {
      n = 15;
      index = 14;
    } else {
      n = TITHI_NAMES.indexOf(name) + 1;
      index = pak === 'Shukla' ? n - 1 : 15 + n - 1;
    }
    return { paksha: pak, tithi: name, n, index, token: mm[0].trim() };
  }
  return null;
}

function dateCandidates(text) {
  const out = [];
  AD_MARK.lastIndex = 0;
  let m;
  while ((m = AD_MARK.exec(text)) !== null) {
    const lo = Math.max(0, m.index - 60);
    const windowStr = text.slice(lo, m.index + 80);
    const after = text.slice(m.index + m[0].length, m.index + m[0].length + 45);
    const tokens = [...windowStr.matchAll(/[A-Za-z\u00c2\u00ac]+|\d{1,4}/g)].map((x) => x[0]);
    let month = null;
    let monthAt = null;
    let weekday = null;
    let weekdayAt = null;
    const ym = /\d{3,4}/.exec(after);
    const yVal = ym ? Number(ym[0]) : null;
    const year = yVal !== null && yVal >= 700 && yVal <= 1799 ? yVal : null;
    for (let i = 0; i < tokens.length; i++) {
      const s = tokens[i];
      if (/^\d+$/.test(s)) continue;
      const w = bestMatch(s, WEEKDAY_OCR, EN_WEEKDAYS);
      if (w && letters(s).length >= 4) {
        if (weekday === null) {
          weekday = w;
          weekdayAt = i;
        }
        continue;
      }
      if (month === null) {
        const mo = bestMatch(s, MONTH_OCR, EN_MONTHS);
        if (mo && letters(s).length >= 3) {
          month = mo;
          monthAt = i;
        }
      }
    }
    if (month === null) continue;
    let bestDay = null;
    let bestGap = 99;
    for (let i = 0; i < tokens.length; i++) {
      const s = tokens[i];
      if (!/^\d+$/.test(s)) continue;
      const v = Number(s);
      if (v < 1 || v > 31) continue;
      const gap = i > monthAt ? i - monthAt : 3 * (monthAt - i);
      if (gap < bestGap) {
        bestDay = v;
        bestGap = gap;
      }
    }
    if (bestDay === null || bestGap > 3) continue;
    out.push({
      ad_year_printed: year,
      weekday,
      month,
      day: bestDay,
      day_gap: bestGap,
      weekday_before_month: weekdayAt !== null && weekdayAt < monthAt,
      offset_chars: m.index,
    });
  }
  return out;
}

function parseDate(text) {
  const c = dateCandidates(text);
  return c.length ? c[0] : null;
}

function rowLines(sourcePath) {
  const resolved = resolvePillaiSource(sourcePath);
  if (!resolved) return [];
  const lines = fs.readFileSync(resolved, 'utf8').split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (ROW_MARK.test(line) && /\d/.test(line)) {
      let joined = line;
      let used = 1;
      let j = i + 1;
      while (j < lines.length && used < 4) {
        const nxt = lines[j];
        if (ROW_MARK.test(nxt) && /\d{3}/.test(nxt)) break;
        if (!nxt.trim()) {
          j++;
          continue;
        }
        joined += ' ' + nxt;
        used++;
        j++;
      }
      out.push([i + 1, joined, used]);
      i = j;
    } else {
      i++;
    }
  }
  return out;
}

function extractRows(sourcePath) {
  const rows = [];
  for (const [lineNo, text, used] of rowLines(sourcePath)) {
    const [saka, sakaRaw] = parseSaka(text);
    const candsAll = dateCandidates(text);
    const rec = {
      page_line: lineNo,
      joined_lines: used,
      saka_year: saka,
      saka_raw: sakaRaw,
      julian: null,
      tithi_print: printedTithiFromText(text),
    };
    if (saka === null) {
      rec.note = 'saka year unreadable in OCR';
      rec.ad = candsAll[0] || null;
      rows.push(rec);
      continue;
    }
    if (!candsAll.length) {
      rec.note = 'no readable A.D. date';
      rec.ad = null;
      rows.push(rec);
      continue;
    }
    let chosen = null;
    for (const d of candsAll) {
      if (!d.weekday) continue;
      const mNo = EN_MONTHS.indexOf(d.month) + 1;
      const py = d.ad_year_printed;
      const close = py === null || Math.abs(py - (saka + 78)) <= 1;
      const years = close ? [saka + 78, saka + 79] : [saka + 78];
      const fits = [];
      for (const y of years) {
        if (y < 700 || y > 1799) continue;
        const A = Sewell.aharganaOfJulian(y, mNo, d.day);
        if (Sewell.weekdayOfAhargana(A) === d.weekday) fits.push([y, A]);
      }
      if (fits.length === 1) {
        chosen = [d, fits[0][0], fits[0][1]];
        break;
      }
    }
    if (!chosen) {
      rec.ad = candsAll[0];
      rec.note = 'ocr_suspect: weekday does not fit Saka+78/79';
      rows.push(rec);
      continue;
    }
    const [d, y, A] = chosen;
    rec.ad = {
      ...d,
      year_from_saka_78: saka + 78,
      printed_year_delta: d.ad_year_printed === null ? null : d.ad_year_printed - (saka + 78),
    };
    rec.julian = { y, m: EN_MONTHS.indexOf(d.month) + 1, d: d.day };
    rec.ahargana = A;
    rec.year_source = y === saka + 78 ? 'saka+78' : 'saka+79';
    rec.note = 'ok';
    rows.push(rec);
  }
  return rows;
}

function engineDay(A, site = Sewell.UJJAYINI_SITE) {
  const pa = Panchanga.panchanga(A, site);
  const t0 = pa.tithi[0];
  const paksha = t0.paksha === 'śukla' ? 'Shukla' : 'Krishna';
  return {
    A,
    vara: Sewell.VARA_NORM[pa.vara] || pa.vara,
    tithi_index: t0.index - 1,
    tithi_name: t0.name,
    paksha,
  };
}

function printedTithi(row) {
  if (typeof row.tithi_index_printed === 'number' && Number.isInteger(row.tithi_index_printed)) {
    return row.tithi_index_printed;
  }
  const n = Number(row.tithi);
  if (!Number.isInteger(n)) return null;
  return row.paksha === 'Shukla' ? n - 1 : 15 + (n - 1);
}

function scoreRow(row, site = Sewell.UJJAYINI_SITE) {
  const out = {
    page_line: row.page_line,
    saka_year: row.saka_year,
    printed_vara: row.vara,
    printed_tithi_index: printedTithi(row),
  };
  const tp = row.tithi_print || {};
  if (typeof tp.index === 'number') {
    out.printed_tithi_index = tp.index;
    out.printed_tithi = `${tp.paksha} ${tp.tithi}`;
    out.tithi_token = tp.token;
  }
  out.corpus_tithi_index = printedTithi(row);
  const jb = row.julian;
  if (!jb) {
    const note = row.date_note || 'no readable A.D. date';
    out.class = note.startsWith('ocr_suspect') ? 'ocr_suspect' : 'no_date';
    out.note = note;
    return out;
  }
  const A = Sewell.aharganaOfJulian(jb.y, jb.m, jb.d);
  out.julian = { ...jb };
  out.ahargana = A;
  const pv = VARA_SS[out.printed_vara] || out.printed_vara || null;
  const ad = row.ad || {};
  const wd = ad.weekday || null;
  const jdnWd = Sewell.weekdayOfAhargana(A);
  out.print_weekday = wd;
  out.jdn_weekday = jdnWd;
  if (wd !== null && jdnWd !== wd) {
    out.class = 'ocr_suspect';
    out.note = `julian weekday ${jdnWd} != A.D. printed weekday ${wd}`;
    return out;
  }
  if (pv !== null && jdnWd !== (VARA_EN[pv] || pv)) {
    out.class = 'ocr_suspect';
    out.note = `julian weekday ${jdnWd} != row printed vara ${pv} (date digits or vara damaged)`;
    return out;
  }
  out.year_flag = ad.printed_year_delta !== null && ad.printed_year_delta !== undefined && Math.abs(ad.printed_year_delta) > 1;
  const e0 = engineDay(A, site);
  out.engine = e0;
  const neigh = { '-1': engineDay(A - 1, site), '1': engineDay(A + 1, site) };
  out.neighbours = neigh;
  const tiP = out.printed_tithi_index;
  const vMatch = pv !== null && e0.vara === pv;
  const tMatch = tiP !== null && tiP !== undefined && e0.tithi_index === tiP;
  const tDiff = tiP === null || tiP === undefined ? null : e0.tithi_index - tiP;
  out.vara_match = vMatch;
  out.tithi_match = tMatch;
  out.tithi_index_diff = tDiff;
  if (tiP === null || tiP === undefined) out.class = 'vara_only';
  else if (vMatch && tMatch) out.class = 'exact';
  else if (vMatch && tDiff !== null && Math.abs(tDiff) === 1) out.class = 'tithi_one_off';
  else if (!vMatch && tMatch && (neigh['-1'].vara === pv || neigh['1'].vara === pv)) out.class = 'vara_one_off';
  else out.class = 'both_off';
  out.note = 'ok';
  return out;
}

function loadCorpus(corpusDir) {
  const dir = resolveItihasaDir(corpusDir);
  if (!dir) return [];
  const rows = [];
  for (const name of fs.readdirSync(dir).sort()) {
    if (name.startsWith('rows-') && name.endsWith('.json')) {
      rows.push(...JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8')));
    }
  }
  return rows;
}

const COLUMNS = Object.freeze([
  'rows', 'dated', 'scored', 'exact', 'vara_exact', 'tithi_scored',
  'tithi_exact', 'tithi_pm1', 'tithi_pm1_only', 'vara_one_off', 'both_off',
  'vara_only', 'ocr_suspect', 'no_date', 'engine_error', 'year_flag',
  'tithi_field_diff',
]);

function byCentury(scores) {
  const out = {};
  for (const s of scores) {
    let ad = s.julian ? s.julian.y : (typeof s.saka_year === 'number' ? s.saka_year + 78 : 0);
    if (!s.julian && (ad < 700 || ad > 1799)) ad = 0;
    const cent = Math.floor(ad / 100) * 100;
    if (!out[cent]) {
      out[cent] = Object.fromEntries(COLUMNS.map((k) => [k, 0]));
    }
    const c = out[cent];
    c.rows++;
    if (s.julian) c.dated++;
    if (s.year_flag) c.year_flag++;
    const k = s.class;
    if (['exact', 'tithi_one_off', 'vara_one_off', 'both_off', 'vara_only'].includes(k)) {
      c.scored++;
      if (s.printed_tithi_index != null && s.corpus_tithi_index != null && s.printed_tithi_index !== s.corpus_tithi_index) {
        c.tithi_field_diff++;
      }
      if (s.vara_match) c.vara_exact++;
      if (k === 'vara_only') c.vara_only++;
      if (s.printed_tithi_index != null) {
        c.tithi_scored++;
        if (s.tithi_match) {
          c.tithi_exact++;
          c.tithi_pm1++;
        } else if (s.tithi_index_diff !== null && Math.abs(s.tithi_index_diff) === 1) {
          c.tithi_pm1++;
          c.tithi_pm1_only++;
        }
      }
      if (k === 'vara_one_off') c.vara_one_off++;
      if (k === 'both_off') c.both_off++;
      if (k === 'exact') c.exact++;
    } else if (k === 'ocr_suspect') c.ocr_suspect++;
    else if (k === 'engine_arithmetic_error') c.engine_error++;
    else c.no_date++;
  }
  return out;
}

function scoreAll(opts = {}) {
  const rows = opts.rows || loadCorpus(opts.corpusDir);
  return rows.map((r) => scoreRow(r, opts.site || Sewell.UJJAYINI_SITE));
}

module.exports = Object.freeze({
  PRAMANA,
  EN_MONTHS,
  EN_WEEKDAYS,
  MONTH_OCR,
  WEEKDAY_OCR,
  ROW_MARK,
  SAKA_YEAR,
  AD_MARK,
  TITHI_NAMES,
  TITHI_OCR,
  TITHI_MARK,
  COLUMNS,
  letters,
  sequenceMatcherRatio,
  bestMatch,
  resolvePillaiSource,
  resolveItihasaDir,
  parseSaka,
  printedTithiFromText,
  dateCandidates,
  parseDate,
  rowLines,
  extractRows,
  engineDay,
  printedTithi,
  scoreRow,
  loadCorpus,
  byCentury,
  scoreAll,
});
