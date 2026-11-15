#!/usr/bin/env node
'use strict';
/**
 * tantra/bija-mapana/mk-udaya-holdout.js — the generator of test/test-udaya-holdout.json, the A-to-Z holdout of the udaya-bīja
 * frame (test/test-udaya.js gates 3-4, yantra/patha/gurutva-sarani.test.js [UDAYA]): the lagna and madhya-lagna at 40 instants
 * and the Sun's rise and set on 40 civil days at five Indian places, from the owner's sky — the archived
 * bharat-ephemeris-offline siddhanta-tier.js (its dṛk tier), pinned to 8175e8b through BEO_ARCHIVE (tantra/_roots.js).
 *
 * The file arrived with no generator (SSP 4920fd5, 2026-10-22). Its columns, by its own `conventions`:
 *   instants[i].site[key] = [asc, mc]   SiddhantaTier.lagna(jd, lat, lon): IAU 2006 GAST at UT1, the true obliquity, minus the true
 *                                       Citrā-pakṣa ayanāṃśa;
 *   days[j].sites[key].riseRef, setRef  SiddhantaTier.riseSet('sun', the day's IST midnight, lat, lon): the upper limb with 34′
 *                                       refraction (the centre at −50′);
 *   days[j].sites[key].riseText, setText  the Sun's centre on the true horizon, no refraction. Not in the archive's public API
 *                                       (riseSet's horizon is fixed at −50′), so computed by riseSetSun() below: riseSet's own
 *                                       transit and horizon iteration (siddhanta-tier.js transitNear, horizonEvent, grazingEvent,
 *                                       the pick of the day's events) with the horizon as a parameter, on the tier's sun() and
 *                                       gast(). --check proves the replica: at −50′ it returns riseSet's numbers bit for bit.
 * Every time in the file is a RECORD day, t = JD − KALI_JD0 + RECORD_MERIDIAN_DEG/360 (yantra/meridian.js: the day the bīja and
 * udaya-bīja records were measured on, D13 rule A); the consumers carry it to the engine's day with meridian.engineDays. That
 * chronology is the record's and stays.
 *
 * usage (BEO_ARCHIVE = an extraction of 8175e8b, never a working tree):
 *   mkdir -p $TMPDIR/beo-8175e8b && git -C ~/Projects/bharat-ephemeris-offline archive 8175e8b | tar -x -C $TMPDIR/beo-8175e8b
 *   BEO_ARCHIVE=$TMPDIR/beo-8175e8b/ node tantra/bija-mapana/mk-udaya-holdout.js --check
 *       recompute every column at every stored place; the worst difference per column family against the tolerances (lagna and
 *       madhya-lagna 1e-6°, the refracted rise and set 1e-4 s, the text rise and set 1e-4 s) and the replica's fidelity at −50′;
 *       exit 1 when any of them fails
 *   BEO_ARCHIVE=… node tantra/bija-mapana/mk-udaya-holdout.js --write
 *       the owner's ruling of 2026-11-15, "Regenerate all 5 exactly": places[0] 'ujjayini' becomes the site — the Mahākāleśvara
 *       jyotirliṅga, yantra/meridian.js UJJAYINI_LAT_DEG and MERIDIAN_DEG (owner 2026-11-14) — and EVERY column of all five places
 *       is recomputed: lagna and madhya-lagna by the archive's lagna(), the refracted rise and set by its riseSet(), the text rise
 *       and set by the replica below with its own root (1e-9 d). The other four places keep their coordinates; the instants and the
 *       days (record days) are unchanged. It writes only when the archive is the one that made the file: lagna, the refracted
 *       columns and the replica pass the check at their tolerances, and the stored text columns are the same events to within the
 *       old root stop (SAME_EVENT_S). A `refrozen` record says when, why and from what (the old place, the old file's sha256, the check).
 *   --text-tolerance-s <s>  the text columns' tolerance for --check (it is written into the record)
 *
 * MEASURED 2026-11-15 on the pinned archive: lagna 4.4e-7°, madhya-lagna 3.7e-7°, the refracted rise and set 4.0e-5 s, the
 * replica at −50′ equal to riseSet (0 d); the stored text columns differ from the true-horizon events by up to 4.08 ms, spread
 * evenly within ±4.08 ms with mean 0 — the generator that wrote them stopped its root search coarser than riseSet's 1e-9 d. With
 * the default tolerance the check failed on the text columns only. After the --write of that day every column is the generator's
 * own, and --check passes at the default tolerances with every difference 0.
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const R = require('../_roots.js');
const MER = require(R.YANTRA + 'meridian.js');

const FIXTURE = path.join(R.REPO, 'test', 'test-udaya-holdout.json');
const argv = process.argv.slice(2), opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
const mode = argv.includes('--write') ? 'write' : argv.includes('--check') ? 'check' : null;
if (!mode) { console.error('usage: BEO_ARCHIVE=<extraction of 8175e8b> node tantra/bija-mapana/mk-udaya-holdout.js (--check | --write) [--text-tolerance-s <s>]'); process.exit(2); }
const TOL = { lagnaDeg: 1e-6, refractedSec: 1e-4, textSec: opt('--text-tolerance-s') !== undefined ? Number(opt('--text-tolerance-s')) : 1e-4 };
if (!(TOL.textSec > 0)) { console.error('--text-tolerance-s must be a positive number of seconds'); process.exit(2); }
// --write: the stored text columns must be the same sunrise and sunset events as the replica's: their measured spread is ±4.08 ms
// (the old generator's coarse root stop), so 5 ms; a larger difference would mean another event or another horizon, not a coarser root
const SAME_EVENT_S = 0.005;

require(R.BEO + 'math-core.js');                                  // the archive's ΔT and UT1 (siddhanta-tier.js needs it first)
const SDT = require(R.BEO + 'siddhanta-tier.js');
if (!SDT.available()) { console.error(`the archive's dṛk series is not loadable from ${R.BEO}`); process.exit(2); }

const jdOfRec = (t) => MER.jdOfRecordDays(t);                                        // the record's day → JD (UT)
const recOfJd = (jd) => jd - MER.KALI_JD0 + MER.RECORD_MERIDIAN_DEG / 360;           // JD (UT) → the record's day
const DEG = Math.PI / 180, n360 = (x) => ((x % 360) + 360) % 360, wrap180 = (x) => { const y = n360(x); return y > 180 ? y - 360 : y; };

// ── riseSet('sun', …) with the horizon as a parameter: siddhanta-tier.js (8175e8b) lines 410-525, the Sun only ──────────────
const OUT = Object.freeze({ outOfSpan: true });
function bodyRaDec(jd) { const s = SDT.sun(jd); if (!s) throw OUT; return { ra: s.ra, dec: s.dec, gast: SDT.gast(jd) }; }
function transitNear(guess, lonEast) {
  let t = guess;
  for (let i = 0; i < 12; i++) { const s = bodyRaDec(t), H = wrap180(s.gast + lonEast - s.ra); const dt = -H / 360.0; t += dt; if (Math.abs(dt) < 1e-9) break; }
  return t;
}
function lowerTransitNear(guess, lonEast) {
  let t = guess;
  for (let i = 0; i < 12; i++) { const s = bodyRaDec(t), H = wrap180(s.gast + lonEast - s.ra - 180); const dt = -H / 360.0; t += dt; if (Math.abs(dt) < 1e-9) break; }
  return t;
}
function grazingEvent(tTr, sign, lat, lonEast, h0, polar) {
  const phi = lat * DEG;
  const f = (t) => { const s = bodyRaDec(t), d = s.dec * DEG, H = (s.gast + lonEast - s.ra) * DEG;
    return Math.asin(Math.max(-1, Math.min(1, Math.sin(phi) * Math.sin(d) + Math.cos(phi) * Math.cos(d) * Math.cos(H)))) / DEG - h0; };
  const tL = lowerTransitNear(tTr + sign * 0.5, lonEast);
  let a = tTr, b = tL, fa = f(a), fb = f(b);
  if (!(fa > 0 && fb < 0)) return { polar };
  for (let k = 0; k < 120 && Math.abs(b - a) > 1e-9; k++) {
    let m = b - fb * (b - a) / (fb - fa);
    if (!(m > Math.min(a, b) && m < Math.max(a, b)) || k % 3 === 2) m = (a + b) / 2;
    const fm = f(m);
    if (fm > 0) { a = m; fa = fm; } else { b = m; fb = fm; }
  }
  return { jd: (a + b) / 2 };
}
function horizonEvent(tTr, sign, lat, lonEast, h0) {
  const rate = 360.0, phi = lat * DEG, sh0 = Math.sin(h0 * DEG);
  const cosH0 = (s) => (sh0 - Math.sin(phi) * Math.sin(s.dec * DEG)) / (Math.cos(phi) * Math.cos(s.dec * DEG));
  let s = bodyRaDec(tTr), c = cosH0(s);
  if (c < -1) return grazingEvent(tTr, sign, lat, lonEast, h0, 'up');
  if (c > 1) return grazingEvent(tTr, sign, lat, lonEast, h0, 'down');
  let t = tTr + sign * Math.acos(c) / DEG / rate;
  for (let i = 0; i < 16; i++) {
    s = bodyRaDec(t); c = cosH0(s);
    if (c < -1) return grazingEvent(tTr, sign, lat, lonEast, h0, 'up');
    if (c > 1) return grazingEvent(tTr, sign, lat, lonEast, h0, 'down');
    const target = sign * Math.acos(c) / DEG, H = wrap180(s.gast + lonEast - s.ra);
    const dt = wrap180(target - H) / rate; t += dt;
    if (Math.abs(dt) < 1e-9) break;
  }
  return { jd: t };
}
/** { riseJd, setJd } of the Sun's centre at altitude h0 (degrees) inside the civil day [dayJdUT, dayJdUT + 1) */
function riseSetSun(dayJdUT, lat, lonEast, h0) {
  const cycle = 1.0, d0 = dayJdUT, d1 = dayJdUT + 1;
  let tr = transitNear(d0 + 0.5, lonEast);
  if (tr < d0) tr = transitNear(tr + cycle, lonEast); else if (tr >= d1) tr = transitNear(tr - cycle, lonEast);
  const transits = new Map([[0, tr]]), evs = new Map();
  const transitK = (k) => { if (!transits.has(k)) transits.set(k, transitNear(tr + k * cycle, lonEast)); return transits.get(k); };
  const eventK = (k, sign) => { const key = `${k}:${sign}`; if (!evs.has(key)) evs.set(key, horizonEvent(transitK(k), sign, lat, lonEast, h0)); return evs.get(key); };
  const pick = (sign) => {
    for (const k of [0, sign < 0 ? 1 : -1, sign < 0 ? -1 : 1]) { const ev = eventK(k, sign); if (ev.polar) continue; if (ev.jd >= d0 && ev.jd < d1) return ev.jd; }
    return null;
  };
  return { riseJd: pick(-1), setJd: pick(+1) };
}

// ── the rows of one place ─────────────────────────────────────────────────────────────────────────────────────────────────
function lagnaRow(t, p) { const L = SDT.lagna(jdOfRec(t), p.lat, p.lon); if (!L) throw new Error(`lagna outside the span at t ${t}`); return [L.asc, L.mc]; }
function dayRow(dayStart, p) {
  const day = jdOfRec(dayStart), ref = SDT.riseSet('sun', day, p.lat, p.lon), text = riseSetSun(day, p.lat, p.lon, 0);
  if (!ref || ref.riseJd === null || ref.setJd === null || text.riseJd === null || text.setJd === null) throw new Error(`no rise or set on the day ${dayStart} at ${p.key}`);
  return { riseText: recOfJd(text.riseJd), setText: recOfJd(text.setJd), riseRef: recOfJd(ref.riseJd), setRef: recOfJd(ref.setJd) };
}

function check(fx) {
  const worst = { asc: 0, mc: 0, refractedSec: 0, textSec: 0, replicaDays: 0 };
  for (const ins of fx.instants) for (const p of fx.places) { const [a, m] = lagnaRow(ins.t, p), [a0, m0] = ins.site[p.key];
    worst.asc = Math.max(worst.asc, Math.abs(wrap180(a - a0))); worst.mc = Math.max(worst.mc, Math.abs(wrap180(m - m0))); }
  for (const d of fx.days) for (const p of fx.places) { const s = d.sites[p.key]; if (!s) continue;
    const r = dayRow(d.dayStart, p), day = jdOfRec(d.dayStart), ref = SDT.riseSet('sun', day, p.lat, p.lon), mine = riseSetSun(day, p.lat, p.lon, SDT.CONSTANTS.SUN_HORIZON_DEG);
    worst.replicaDays = Math.max(worst.replicaDays, Math.abs(mine.riseJd - ref.riseJd), Math.abs(mine.setJd - ref.setJd));
    worst.refractedSec = Math.max(worst.refractedSec, Math.abs(r.riseRef - s.riseRef) * 86400, Math.abs(r.setRef - s.setRef) * 86400);
    worst.textSec = Math.max(worst.textSec, Math.abs(r.riseText - s.riseText) * 86400, Math.abs(r.setText - s.setText) * 86400); }
  const pass = { lagna: worst.asc <= TOL.lagnaDeg && worst.mc <= TOL.lagnaDeg, refracted: worst.refractedSec <= TOL.refractedSec, text: worst.textSec <= TOL.textSec, replica: worst.replicaDays === 0 };
  return { worst, tolerance: TOL, pass, ok: Object.values(pass).every(Boolean) };
}

const raw = fs.readFileSync(FIXTURE, 'utf8'), fx = JSON.parse(raw);
if (JSON.stringify(fx) !== raw) { console.error('the fixture does not round-trip through JSON; refusing to rewrite it'); process.exit(1); }
const c = check(fx);
console.log(JSON.stringify({ check: { places: fx.places.map((p) => p.key), instants: fx.instants.length, days: fx.days.length, ...c } }, null, 1));
// --check: every column at its tolerance. --write: the archive is the one that made the file (lagna, refracted, replica) and the
// stored text columns are the same events (SAME_EVENT_S); the text columns themselves are what the write regenerates exactly
const writeRefusal = [...['lagna', 'refracted', 'replica'].filter((k) => !c.pass[k]), ...(c.worst.textSec > SAME_EVENT_S ? [`text beyond ${SAME_EVENT_S} s`] : [])];
if (mode === 'check' ? !c.ok : writeRefusal.length) {
  const failed = mode === 'check' ? Object.entries(c.pass).filter(([, v]) => !v).map(([k]) => k).join(', ') : writeRefusal.join(', ');
  console.error(`check failed (${failed})${mode === 'write' ? ': refused, the file is not rewritten' : ''}`);
  process.exit(1);
}
if (mode === 'check') process.exit(0);

// --write (owner 2026-11-15, "Regenerate all 5 exactly"): places[0] → the site; every column of all five places recomputed
const old = fx.places[0];
if (old.key !== 'ujjayini') { console.error(`places[0] is '${old.key}', not 'ujjayini'`); process.exit(1); }
const site = { key: 'ujjayini', lat: MER.UJJAYINI_LAT_DEG, lon: MER.MERIDIAN_DEG }, places = [site, ...fx.places.slice(1)];
const out = { source: fx.source, conventions: fx.conventions,
  refrozen: { on: new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10) + ' (IST)', by: 'BEO_ARCHIVE=<extraction of 8175e8b> node tantra/bija-mapana/mk-udaya-holdout.js --write',
    why: [{ owner: '2026-11-14', command: 'जो अपना एक्चुअल महाकालेश्वर वाला है वो करो हर जगह भाई, कहीं भी मत छोड़ो', meaning: "the place 'ujjayini' is the site: the Mahākāleśvara jyotirliṅga (owner 2026-11-13), read from yantra/meridian.js" },
      { owner: '2026-11-15', ruling: 'Regenerate all 5 exactly', meaning: "every column of all five places recomputed on the archive's dṛk tier: lagna and madhya-lagna by its lagna(), the refracted rise and set by its riseSet(), the text rise and set by this generator's replica with its own root (1e-9 d) in place of the stored columns' coarser root (±4.08 ms); the other four places' coordinates, the instants and the days (record days, D13 rule A) unchanged" }],
    replaced: { key: old.key, lat: old.lat, lon: old.lon, sha256: crypto.createHash('sha256').update(raw).digest('hex') },
    check: { worst: c.worst, tolerance: c.tolerance, sameEventSec: SAME_EVENT_S } },
  places, instants: fx.instants, days: fx.days };
for (const ins of out.instants) for (const p of places) ins.site[p.key] = lagnaRow(ins.t, p);
for (const d of out.days) for (const p of places) if (d.sites[p.key]) d.sites[p.key] = dayRow(d.dayStart, p);
const text = JSON.stringify(out);
fs.writeFileSync(FIXTURE, text);
console.log(JSON.stringify({ wrote: 'test/test-udaya-holdout.json', site, sha256: crypto.createHash('sha256').update(text).digest('hex') }));
