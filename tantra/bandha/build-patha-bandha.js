'use strict';
/**
 * build-patha-bandha.js — the text tier's bandha (patha-bandha.json): the Sūrya-Siddhānta's own formulas with its own numbers
 * re-measured against the owner's sky (dṛk-siddhi, as Parameśvara did) and bound to whole counts of a para.
 *
 *   formulas  unchanged: 1.53 mean = count × days (+ the place at the epoch, a karaṇa's kṣepa); 2.38 the epicycle between its
 *             ends; 2.39 manda as the arc; 2.43–2.45 the four steps, done asakṛt (the first śīghra from the last manda-true place
 *             until it stands); 2.56–2.57 latitudes; the text's 24-jyā table
 *   numbers   re-measured: each mean, ucca and pāta (place at the epoch and rate), both ends of every epicycle, the greatest
 *             latitudes — fitted (Gauss–Newton) on the owner's sky every 8.7 civil days 1850–2150 (civil time, as the text counts),
 *             judged on the independent grid (21,485 instants, never fitted)
 *   bound     every rate → whole revolutions in a para (72,000,000 mahāyugas on the text's civil days); every place at the epoch
 *             (Laṅkā midnight beginning 1 January 2024) → whole arc-spandas (N = 30⁸ to a turn: owner D1/D1a; re-derived, D1b)
 * Run: node scripts/bandha/build-patha-bandha.js   (needs the owner's sky: BEO siddhanta-tier; ~10 min). BEO_ROOT=<dir> reads
 *      the sky from another BEO tree (e.g. a pinned commit), so that a re-derivation sees bit-identical fit inputs. SEED_ROOT=<dir>
 *      takes the fit's starting numbers (bija-samskara.js correctedMeans, whose bandha means are bound on that tree's lattice) from
 *      another SSP tree: the Gauss–Newton fit is not converged in its weak directions (ucca rates, epicycle ends), so a seed moved
 *      by 3e-10° moves them by up to ~1e-5; D1 (30⁸) re-derives with SEED_ROOT = the pre-D1 tree, so that the measurement is the
 *      same and only the binding (bindLine) is re-derived on the new N.
 */
const fs = require('fs'), path = require('path');
const ROOT = require('../_roots.js').YANTRA, BEO = require('../_roots.js').BEO;
require(BEO + 'math-core.js'); const ST = require(BEO + 'siddhanta-tier.js');
const BM = require((process.env.SEED_ROOT ? process.env.SEED_ROOT.replace(/\/?$/, '/') : ROOT) + 'bija-samskara.js'), P = BM.patra().params;
const G = require(ROOT + 'shastra-patha/ss-graha.js'), S = require(ROOT + 'shastra-patha/sphuta.js');
const LANKA = require(require('../_roots.js').YANTRA + 'meridian.js').RECORD_MERIDIAN_DEG / 360, E = 1871845, C = 1577917828n, PARA = 72000000n, N = require(ROOT + 'spanda-lattice.js').N_SPANDAS, DAYS = C * PARA;
const mod = (a, m) => ((a % m) + m) % m, w = (x) => mod(x + 180, 360) - 180;
const KEYS = ['surya', 'candra', 'mangala', 'budha', 'guru', 'shukra', 'shani'], PL = { mangala: 'mars', budha: 'mercury', guru: 'jupiter', shukra: 'venus', shani: 'saturn' };
const civilOfUT = (jd) => jd - require(require('../_roots.js').YANTRA + 'meridian.js').KALI_JD0 + LANKA;   // the record's own day (meridian.js RECORD_MERIDIAN_DEG, D13 rule A)
// the owner's sky: a fit grid in civil time, and the independent judge grid (TT → UT by his own ΔT)
function skyRow(jdUT) { const r = ST.grahas(jdUT, { speed: false }), o = { t: civilOfUT(jdUT), lon: {}, lat: {} }; for (const x of r) { o.lon[x.key] = x.longitude; o.lat[x.key] = x.latitude; } return o; }
const FIT = []; for (let jd = 2396758.5 + 2.71; jd < 2506332.5 - 2; jd += 8.7) FIT.push(skyRow(jd));
const JUDGE = [];
for (let i = 0; i < 6; i++) { const p = JSON.parse(fs.readFileSync(`${require('../_roots.js').MAHAKAAL}bija-siddhi/gurutva/pariksha-${i}.json`, 'utf8'));
  p.jdTT.forEach((jd, j) => JUDGE.push({ t: civilOfUT(ST.utOfTT(jd)), lon: Object.fromEntries(p.keys.map((k, q) => [k, p.lon[j][q]])), lat: Object.fromEntries(p.keys.map((k, q) => [k, p.lat[j][q]])) })); }
for (const g of [FIT, JUDGE]) for (const r of g) r.T = (r.t - E) / 36525;
// ── the text's formulas on given numbers: q = { mean:[D,n], ucca:[D,n], node:[D,n], pair | manda, sighra, lat }, degrees and °/century
const lin = (a, T) => a[0] + a[1] * T;
function place(k, r, q, sun) {
  const T = r.T;
  if (k === 'surya') { const mean = lin(q.mean, T); return { lon: mod(mean + S.mandaPhala(mean, lin(q.ucca, T), q.pair).degrees, 360), lat: 0 }; }
  if (k === 'candra') { const mean = lin(q.mean, T), lon = mod(mean + S.mandaPhala(mean, lin(q.ucca, T), q.pair).degrees, 360); return { lon, lat: S.jya(lon - lin(q.node, T)) * q.lat / S.R / 60 }; }
  const inner = G.PLANETS[PL[k]].inner, own = lin(q.mean, T), sm = lin(sun.mean, T);
  const m = { mean: inner ? sm : own, sighrocca: inner ? own : sm, mandocca: lin(q.ucca, T), node: lin(q.node, T) };
  let s1, p1, m2, p2, m3, p3 = m.mean;
  for (let it = 0; it < 60; it++) {            // asakṛt
    s1 = G.sighra(m.sighrocca - (it === 0 ? m.mean : p3), q.sighra); p1 = mod(m.mean + s1.degrees / 2, 360); m2 = G.manda(m.mandocca - p1, q.manda); p2 = mod(p1 + m2.degrees / 2, 360);
    m3 = G.manda(m.mandocca - p2, q.manda); const nx = mod(m.mean + m3.degrees, 360), mv = Math.abs(w(nx - p3)); p3 = nx; if (it > 0 && mv < 1e-11) break;
  }
  const s4 = G.sighra(m.sighrocca - p3, q.sighra), lon = mod(p3 + s4.degrees, 360);
  const node = mod(m.node + (inner ? -m3.degrees : s4.degrees), 360), arg = mod((inner ? m.sighrocca : lon) - node, 360);
  return { lon, lat: S.jya(arg) * q.lat / s4.karna / 60 };
}
// starting numbers: the bound record's means at the epoch with their rates; the text's epicycles and latitudes
function start(k) {
  const cm = (t) => BM.correctedMeans(t, P).c, a = cm(E), b = cm(E + 1);
  const L = (key, textPerDay) => [a[key], (w(b[key] - a[key] - textPerDay) + textPerDay) * 36525];   // place at the epoch, rate a century
  const perDay = (rev, kalpa) => 360 * rev / (1577917828 * (kalpa ? 1000 : 1));
  if (k === 'surya') return { mean: L('sun', perDay(4320000)), ucca: L('sunApogee', perDay(387, true)), pair: S.PARIDHI.sun.slice() };
  if (k === 'candra') return { mean: L('moon', perDay(57753336)), ucca: L('moonApogee', perDay(488203)), node: L('rahu', -perDay(232238)), pair: S.PARIDHI.moon.slice(), lat: 270 };
  const p = PL[k], tp = G.PLANETS[p];
  return { mean: L(p, perDay(Number(tp.rev))), ucca: L(p + 'Apogee', perDay(Number(tp.mandocca), true)), node: L(p + 'Node', -perDay(Number(tp.node), true)), manda: tp.manda.slice(), sighra: tp.sighra.slice(), lat: tp.lat };
}
const LONP = (k) => (k === 'surya' || k === 'candra' ? [['mean', 0], ['mean', 1], ['ucca', 0], ['ucca', 1], ['pair', 0], ['pair', 1]] : [['mean', 0], ['mean', 1], ['ucca', 0], ['ucca', 1], ['manda', 0], ['manda', 1], ['sighra', 0], ['sighra', 1]]);
const LATP = [['node', 0], ['node', 1], ['lat', null]];
const get = (q, [a, i]) => (i === null ? q[a] : q[a][i]), set = (q, [a, i], v) => { if (i === null) q[a] = v; else q[a][i] = v; };
function solve(A, b) { const n = b.length; for (let i = 0; i < n; i++) { let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j; [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]]; for (let j = i + 1; j < n; j++) { const f = A[j][i] / A[i][i]; for (let c = i; c < n; c++) A[j][c] -= f * A[i][c]; b[j] -= f * b[i]; } } const x = Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c]; x[i] = s / A[i][i]; } return x; }
function gn(k, q, sun, ps, which) {
  const res = (qq) => FIT.map((r) => { const x = place(k, r, qq, sun); return which === 'lon' ? w(x.lon - r.lon[k]) : x.lat - r.lat[k]; });
  for (let it = 0; it < 25; it++) {
    const r0 = res(q), J = ps.map((p) => { const h = 1e-6 * Math.max(1, Math.abs(get(q, p))), qq = JSON.parse(JSON.stringify(q)); set(qq, p, get(q, p) + h); const r1 = res(qq); return r1.map((v, i) => (v - r0[i]) / h); });
    const n = ps.length, A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => J[i].reduce((s, v, t) => s + v * J[j][t], 0))), b = Array.from({ length: n }, (_, i) => -J[i].reduce((s, v, t) => s + v * r0[t], 0));
    const d = solve(A, b); ps.forEach((p, i) => set(q, p, get(q, p) + d[i]));
    if (Math.max(...d.map(Math.abs)) < 1e-11) break;
  }
  return q;
}
const score = (k, q, sun, grid) => { let l2 = 0, lm = 0, b2 = 0, bm = 0; for (const r of grid) { const x = place(k, r, q, sun), dl = w(x.lon - r.lon[k]) * 3600, db = (x.lat - r.lat[k]) * 3600; l2 += dl * dl; lm = Math.max(lm, Math.abs(dl)); b2 += db * db; bm = Math.max(bm, Math.abs(db)); } return { lonRms: +Math.sqrt(l2 / grid.length).toFixed(2), lonMax: +lm.toFixed(1), latRms: k === 'surya' ? null : +Math.sqrt(b2 / grid.length).toFixed(2), latMax: k === 'surya' ? null : +bm.toFixed(1) }; };
// ── fit: the Sun first (its mean is the star-planets' too), then each graha ──
const Q = {};
Q.surya = gn('surya', start('surya'), null, LONP('surya'), 'lon');
for (const k of KEYS.slice(1)) { let q = gn(k, start(k), Q.surya, LONP(k), 'lon'); Q[k] = gn(k, q, Q.surya, LATP, 'lat'); }
// ── bind: rates → whole revolutions in the para; places at the epoch → whole arc-spandas ──
function bindLine([D, n]) {              // degrees at the epoch, degrees a century → whole revolutions in the para, whole arc-spandas
  const count = BigInt(Math.round(n / 36525 / 360 * Number(DAYS)));
  const dhruva = BigInt(Math.round(mod(D, 360) / 360 * Number(N))) % N;
  return { count: String(count), dhruva: Number(dhruva) };
}
const rec = { name: 'पाठ-बन्ध — the Sūrya-Siddhānta\'s own formulas with its numbers re-measured against the owner\'s sky and bound to a para',
  technique: 'dṛk-siddhi (Parameśvara\'s way): the text\'s formulas unchanged (1.53, 2.38, 2.39, 2.43–2.45 asakṛt, 2.56–2.57, the 24-jyā table); its numbers — mean, ucca, pāta (place at the epoch and rate), both ends of every epicycle, the greatest latitudes — fitted on the owner\'s sky (civil time, every 8.7 d, 1850–2150); rates bound to whole revolutions in a para on the text\'s civil days, places at the epoch to whole arc-spandas. Built by scripts/bandha/build-patha-bandha.js.',
  epoch: { civilAhargana: E, note: 'Laṅkā (Ujjain) midnight beginning 1 January 2024; civil days, as the text counts' }, N: String(N), paraMahayugas: Number(PARA), days: String(DAYS), sine: 'table (SS 2.17–2.22)', asakrt: true,
  law: 'place (turns) = dhruva/N + count·(t − epoch)/days, t the civil ahargaṇa', grahas: {} };
for (const k of KEYS) {
  const q = Q[k], g = { mean: bindLine(q.mean), ucca: bindLine(q.ucca) };
  if (q.node) g.node = bindLine(q.node);
  if (q.pair) g.manda = q.pair.map((x) => x.toFixed(12)); else { g.manda = q.manda.map((x) => x.toFixed(12)); g.sighra = q.sighra.map((x) => x.toFixed(12)); }
  if (q.lat !== undefined) g.latArcmin = q.lat.toFixed(12);
  g.judged = score(k, q, Q.surya, JUDGE); g.fitted = score(k, q, Q.surya, FIT);
  rec.grahas[k] = g;
  console.log(k.padEnd(8), 'judged λ rms', g.judged.lonRms + '″ max', g.judged.lonMax + '″', g.judged.latRms === null ? '' : `β rms ${g.judged.latRms}″`, '| manda', g.manda.map((x) => (+x).toFixed(4)).join('/'), g.sighra ? '| śīghra ' + g.sighra.map((x) => (+x).toFixed(4)).join('/') : '', g.latArcmin ? '| lat ' + (+g.latArcmin).toFixed(3) + '′' : '');
}
fs.writeFileSync(ROOT + 'patha-bandha.json', JSON.stringify(rec, null, 1) + '\n');
console.log('wrote patha-bandha.json');
