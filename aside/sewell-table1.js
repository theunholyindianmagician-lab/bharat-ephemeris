'use strict';
/**
 * aside/sewell-table1.js — Sewell-Dikshit (1896) Table I referee + Julian-calendar <-> Kali ahargana bridge.
 *
 * Pramana: आधुनिक / ऐतिहासिक (AS-03 — conversion & historical referee harness only; never alters core patha).
 * Epoch anchor imported from ../yantra/meridian.js (KALI_JD0; KALI_JDN = Math.ceil(KALI_JD0)).
 * Civil conversions delegated to ../yantra/patha/kala-dvara.js and ../yantra/patha/panchanga.js.
 */

const fs = require('node:fs');
const path = require('node:path');
const MERIDIAN = require('../yantra/meridian.js');
const KalaDvara = require('../yantra/patha/kala-dvara.js');
const Panchanga = require('../yantra/patha/panchanga.js');

const PRAMANA = 'आधुनिक / ऐतिहासिक (AS-03: historical Julian table referee, never in core)';
const KALI_JDN = Math.ceil(MERIDIAN.KALI_JD0);
const UJJAYINI_SITE = Object.freeze({ latitude: MERIDIAN.UJJAYINI_LAT_DEG, deshantara: 0 });

const WEEKDAY_EN = Object.freeze(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']);
const WEEKDAY_VARA = Object.freeze(['Soma', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani', 'Ravi']);
const NAMES = Object.freeze(['Ravi', 'Soma', 'Mangala', 'Budha', 'Guru', 'Shukra', 'Shani']);
const WD = Object.freeze({
  Sunday: 'Ravi',
  Monday: 'Soma',
  Tuesday: 'Mangala',
  Wednesday: 'Budha',
  Thursday: 'Guru',
  Friday: 'Shukra',
  Saturday: 'Shani',
});
const VARA_NORM = Object.freeze({
  'ravivāra': 'Ravi',
  'somavāra': 'Soma',
  'maṅgalavāra': 'Mangala',
  'budhavāra': 'Budha',
  'guruvāra': 'Guru',
  'śukravāra': 'Shukra',
  'śanivāra': 'Shani',
});

const RECORD_ERROR_YEARS = Object.freeze([1011, 1054, 1515]);
const RECORD_ERROR_REASON =
  'printed weekday contradicts the printed date (gaps 13, 13, 3 days); json: Kali anchor out of page sequence, OCR misread likely';

function resolveCorpusFile(relPath, overridePath) {
  if (overridePath && fs.existsSync(overridePath)) return overridePath;
  const candidates = [
    path.join(__dirname, '..', 'corpus', relPath),
    path.join(__dirname, '..', 'yantra', 'patha', 'corpus', relPath),
    path.join(__dirname, '..', '..', 'nava-kala-spanda-yantra', 'corpus', relPath),
  ];
  for (const cand of candidates) {
    if (fs.existsSync(cand)) return cand;
  }
  return null;
}

function jdnJulian(y, m, d) {
  if (m < 1 || m > 12) throw new RangeError(`month out of range: ${m}`);
  if (d < 1 || d > 31) throw new RangeError(`day out of range: ${d}`);
  return KalaDvara.kaliDayFromCivil({ calendar: 'julian', year: y, month: m, day: d }) + KALI_JDN;
}

function julianFromJdn(j) {
  const c = KalaDvara.civilFromKaliDay(j - KALI_JDN, 'julian');
  return [c.year, c.month, c.day];
}

function aharganaOfJulian(y, m, d) {
  return jdnJulian(y, m, d) - KALI_JDN;
}

function julianOfAhargana(A) {
  return julianFromJdn(A + KALI_JDN);
}

function weekdayIndexOfJdn(j) {
  return ((j % 7) + 7) % 7;
}

function weekdayOfAhargana(A) {
  return WEEKDAY_EN[weekdayIndexOfJdn(A + KALI_JDN)];
}

function varaOfAhargana(A) {
  return WEEKDAY_VARA[weekdayIndexOfJdn(A + KALI_JDN)];
}

function formatAstronomical(y) {
  return y > 0 ? `${y} CE` : `${1 - y} BCE`;
}

function chaitraSukla1(year, site = UJJAYINI_SITE) {
  const A0 = aharganaOfJulian(year, 1, 1);
  let prevIdx = null;
  for (let A = A0 - 1; A < A0 + 366; A++) {
    const rise = Panchanga.sunrise(A, site);
    if (rise === null) continue;
    const pa = Panchanga.panchanga(A, site);
    if (!pa || !pa.tithi || !pa.tithi[0]) continue;
    const idx = pa.tithi[0].index - 1;
    const newMonth = prevIdx !== null && idx < prevIdx;
    prevIdx = idx;
    if (!newMonth || A < A0) continue;
    if (pa.month && pa.month.name === 'Caitra') {
      return { A, t: rise, vara: VARA_NORM[pa.vara] || pa.vara };
    }
  }
  return null;
}

function groupSummary(rows) {
  const hist = {};
  let agree = 0;
  for (const r of rows) {
    const key = r.offsetDays === null ? 'null' : String(r.offsetDays);
    hist[key] = (hist[key] || 0) + 1;
    if (r.agree) agree++;
  }
  return { rows: rows.length, agree, offsetHistogram: hist };
}

function run(opts = {}) {
  const filePath = resolveCorpusFile('itihasa/sewell-table1-v2.json', opts.path);
  if (!filePath) {
    return {
      available: false,
      reason: 'sewell-table1-v2.json not found in local corpus paths',
      pramana: PRAMANA,
    };
  }
  const rows = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const site = opts.site || UJJAYINI_SITE;
  const out = [];
  for (const r of rows) {
    const y = Number(r.year);
    const group = RECORD_ERROR_YEARS.includes(y)
      ? 'record_error'
      : (r.ambiguous ? 'ambiguous' : 'clean');
    const res = chaitraSukla1(y, site);
    if (!res) {
      out.push({ year: y, printed: r.weekday, engine: null, agree: false, offsetDays: null, group });
      continue;
    }
    const want = WD[r.weekday];
    const off = ((NAMES.indexOf(res.vara) - NAMES.indexOf(want)) % 7 + 7) % 7;
    out.push({
      year: y,
      printed: r.weekday,
      engine: res.vara,
      A: res.A,
      agree: res.vara === want,
      offsetDays: off,
      pageLine: r['page:line'] || r.line || null,
      group,
    });
  }
  const clean = out.filter((r) => r.group === 'clean');
  const amb = out.filter((r) => r.group === 'ambiguous');
  const scored = clean.concat(amb);
  return {
    available: true,
    sourcePath: filePath,
    pramana: PRAMANA,
    rowsRead: rows.length,
    rows: scored.length,
    agree: scored.filter((r) => r.agree).length,
    clean: groupSummary(clean),
    ambiguous: groupSummary(amb),
    recordErrorExcluded: out.filter((r) => r.group === 'record_error').map((r) => r.year),
    recordErrorReason: RECORD_ERROR_REASON,
    note: 'clean = json ambiguous false; ambiguous = json ambiguous true (OCR-flagged rows), scored apart; record-error rows excluded',
    rowsDetail: out,
  };
}

module.exports = Object.freeze({
  PRAMANA,
  KALI_JDN,
  UJJAYINI_SITE,
  WEEKDAY_EN,
  WEEKDAY_VARA,
  NAMES,
  WD,
  VARA_NORM,
  RECORD_ERROR_YEARS,
  RECORD_ERROR_REASON,
  resolveCorpusFile,
  jdnJulian,
  julianFromJdn,
  aharganaOfJulian,
  julianOfAhargana,
  weekdayIndexOfJdn,
  weekdayOfAhargana,
  varaOfAhargana,
  formatAstronomical,
  chaitraSukla1,
  run,
});
