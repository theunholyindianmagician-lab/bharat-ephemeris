'use strict';
/**
 * spanda/zi-hora.js — copied verbatim from Spanda Observatory v9, ZI (the owner's own code, asset 4f9e3804, lines 201-248, 250-253),
 * so that the pages' BPHS/SS-4 arithmetic stay byte-identical on the one engine. Pure functions of the lattice context passed in.
 * pramāṇa: पाठ — BPHS 6 (ṣoḍaśavarga), 66 (aṣṭakavarga), 69 (gocāra-vedha), Viṃśottarī; SS 4 (grahaṇa bimba); display forms. Computation, not prediction (D11).
 */
module.exports = function horaOn({ N, RASI, NAK, PADA, AMSA, KALA, VIKALA, GHATI, PALA, VIPALA, PRANA, Y, YV, NM, mod, sdiff, isqrt, grahaGati, MEAN_GATI }) {
const VARGA_N = [1, 2, 3, 4, 7, 9, 10, 12, 16, 20, 24, 27, 30, 40, 45, 60];
function varga(sp, n) { const r = Number(sp / RASI), f = sp % RASI, odd = r % 2 === 0, mov = r % 3, ele = r % 4, w = (x) => ((x % 12) + 12) % 12;
  if (n === 30) { const a = Number(f / AMSA); const o = [[5, 0], [10, 10], [18, 8], [25, 2], [30, 6]], e = [[5, 1], [12, 5], [20, 11], [25, 9], [30, 7]]; for (const [lim, sg] of (odd ? o : e)) if (a < lim) return sg; }
  const p = Number(f * BigInt(n) / RASI);
  switch (n) { case 1: return r; case 2: return (odd ? p === 0 : p === 1) ? 4 : 3; case 3: return w(r + p * 4); case 4: return w(r + p * 3);
    case 7: return w(r + p + (odd ? 0 : 6)); case 9: return w([0, 9, 6, 3][ele] + p); case 10: return w(r + p + (odd ? 0 : 8)); case 12: return w(r + p);
    case 16: return w([0, 4, 8][mov] + p); case 20: return w([0, 8, 4][mov] + p); case 24: return w((odd ? 4 : 3) + p); case 27: return w([0, 3, 6, 9][ele] + p);
    case 40: return w((odd ? 0 : 6) + p); case 45: return w([0, 4, 8][mov] + p); case 60: return w(r + p); } return r; }

/* ── सोपान ८ · विंशोत्तरी (BPHS 46) — 5 levels, SS sidereal year = Y/YV days ─────────── */
const DASHA = [['ketu', 7n], ['shukra', 20n], ['surya', 6n], ['chandra', 10n], ['mangala', 7n], ['rahu', 18n], ['guru', 16n], ['shani', 19n], ['budha', 17n]];
const K4 = 120n ** 4n; // all five levels are integers in units of yr/120⁴
function vimshottari(Tb, moonB, T) {
  const nk = Number(moonB / NAK), start = nk % 9, rem = NAK - moonB % NAK, levels = [], lead = DASHA[start][1] * K4 * rem / NAK;
  let elapsed = (T - Tb) * YV * K4 / (Y * N), cursor = 0n, L = null; const out = { nakshatra: NM.nak[nk], balance: lead, levels };
  // level 1 with balance
  let i = start, span = lead, first = true;
  while (cursor + span <= elapsed) { cursor += span; i = (i + 1) % 9; span = DASHA[i][1] * K4; first = false; }
  L = { lord: DASHA[i][0], from: cursor, span, idx: i }; levels.push(L);
  for (let lv = 1; lv < 5; lv++) { const sub = L.span; let j = L.idx, c = L.from, sp2 = sub * DASHA[j][1] / 120n;
    while (c + sp2 <= elapsed) { c += sp2; j = (j + 1) % 9; sp2 = sub * DASHA[j][1] / 120n; } L = { lord: DASHA[j][0], from: c, span: sp2, idx: j }; levels.push(L); }
  out.elapsed = elapsed; out.toT = k4 => Tb + k4 * Y * N / (YV * K4); return out; }

/* ── सोपान ९ · अष्टकवर्ग (BPHS 66: 337 bindu) & गोचर-वेध (BPHS 69) ─────────────────── */
const AV = { surya: [[1, 2, 4, 7, 8, 9, 10, 11], [3, 6, 10, 11], [1, 2, 4, 7, 8, 9, 10, 11], [3, 5, 6, 9, 10, 11, 12], [5, 6, 9, 11], [6, 7, 12], [1, 2, 4, 7, 8, 9, 10, 11], [3, 4, 6, 10, 11, 12]],
  chandra: [[3, 6, 7, 8, 10, 11], [1, 3, 6, 7, 10, 11], [2, 3, 5, 6, 9, 10, 11], [1, 3, 4, 5, 7, 8, 10, 11], [1, 4, 7, 8, 10, 11, 12], [3, 4, 5, 7, 9, 10, 11], [3, 5, 6, 11], [3, 6, 10, 11]],
  mangala: [[3, 5, 6, 10, 11], [3, 6, 11], [1, 2, 4, 7, 8, 10, 11], [3, 5, 6, 11], [6, 10, 11, 12], [6, 8, 11, 12], [1, 4, 7, 8, 9, 10, 11], [1, 3, 6, 10, 11]],
  budha: [[5, 6, 9, 11, 12], [2, 4, 6, 8, 10, 11], [1, 2, 4, 7, 8, 9, 10, 11], [1, 3, 5, 6, 9, 10, 11, 12], [6, 8, 11, 12], [1, 2, 3, 4, 5, 8, 9, 11], [1, 2, 4, 7, 8, 9, 10, 11], [1, 2, 4, 6, 8, 10, 11]],
  guru: [[1, 2, 3, 4, 7, 8, 9, 10, 11], [2, 5, 7, 9, 11], [1, 2, 4, 7, 8, 10, 11], [1, 2, 4, 5, 6, 9, 10, 11], [1, 2, 3, 4, 7, 8, 10, 11], [2, 5, 6, 9, 10, 11], [3, 5, 6, 12], [1, 2, 4, 5, 6, 7, 9, 10, 11]],
  shukra: [[8, 11, 12], [1, 2, 3, 4, 5, 8, 9, 11, 12], [3, 5, 6, 9, 11, 12], [3, 5, 6, 9, 11], [5, 8, 9, 10, 11], [1, 2, 3, 4, 5, 8, 9, 10, 11], [3, 4, 5, 8, 9, 10, 11], [1, 2, 3, 4, 5, 8, 9, 11]],
  shani: [[1, 2, 4, 7, 8, 10, 11], [3, 6, 11], [3, 5, 6, 10, 11, 12], [6, 8, 9, 10, 11, 12], [5, 6, 11, 12], [6, 11, 12], [3, 5, 6, 11], [1, 3, 4, 6, 10, 11]] };
const SEVEN = ['surya', 'chandra', 'mangala', 'budha', 'guru', 'shukra', 'shani'];
function ashtakavarga(rasiOf, lagnaR) { const refs = SEVEN.map(k => rasiOf[k]).concat([lagnaR]), bav = {}, sav = new Array(12).fill(0);
  for (const g of SEVEN) { const row = new Array(12).fill(0); AV[g].forEach((hs, ri) => hs.forEach(h => row[(refs[ri] + h - 1) % 12]++)); bav[g] = row; row.forEach((v, i) => sav[i] += v); }
  return { bav, sav, total: sav.reduce((a, b) => a + b, 0) }; }
const GOCH = { surya: { 3: 9, 6: 12, 10: 4, 11: 5 }, chandra: { 1: 5, 3: 9, 6: 12, 7: 2, 10: 4, 11: 8 }, mangala: { 3: 12, 6: 9, 11: 5 }, budha: { 2: 5, 4: 3, 6: 9, 8: 1, 10: 8, 11: 12 },
  guru: { 2: 12, 5: 4, 7: 3, 9: 10, 11: 8 }, shukra: { 1: 8, 2: 7, 3: 1, 4: 10, 5: 9, 8: 5, 9: 11, 11: 6, 12: 3 }, shani: { 3: 12, 6: 9, 11: 5 } };
function gochara(natalMoonR, rasiOf) { const out = {}; for (const g of SEVEN) { const h = ((rasiOf[g] - natalMoonR + 12) % 12) + 1, v = GOCH[g][h];
  let vedha = null; if (v) for (const o of SEVEN) { if (o === g) continue; if ((g === 'surya' && o === 'shani') || (g === 'shani' && o === 'surya') || (g === 'chandra' && o === 'budha') || (g === 'budha' && o === 'chandra')) continue;
    if (((rasiOf[o] - natalMoonR + 12) % 12) + 1 === v) { vedha = o; break; } } out[g] = { bhava: h, shubha: !!v, vedha }; }
  for (const g of ['rahu', 'ketu']) out[g] = { bhava: ((rasiOf[g] - natalMoonR + 12) % 12) + 1, shubha: null, vedha: null }; return out; }

/* ── सोपान १० · ग्रहण-सम्भावना (SS 4.2–11 bimba from gati; lunar exact, solar without lambana) ── */
function grahana(Tp, lunar) { const g = grahaGati(Tp), gS = g.surya.gati, gM = g.chandra.gati, mS = MEAN_GATI.surya, mM = MEAN_GATI.chandra;
  const moon = 480n * gM * KALA / (15n * mM), sun = 6500n * gS * KALA / (15n * mM), tamo = (1600n * gM - 4900n * mS) * KALA / (15n * mM); // yojana ÷ 15 → kalā at the Moon's orbit
  const sara = g.chandra.sara < 0n ? -g.chandra.sara : g.chandra.sara, chadaka = lunar ? tamo : sun, grasa = (chadaka + moon) / 2n - sara;
  return { T: Tp, moonBimba: moon, sunBimba: sun, tamoBimba: tamo, sara: g.chandra.sara, grasa, sambhava: grasa > 0n, purna: grasa >= moon, sthiti: grasa > 0n ? 2n * isqrt(((chadaka + moon) / 2n) ** 2n - sara * sara) * N / (gM - gS) : 0n }; }

function bhoga(sp) { const s = mod(sp), r = Number(s / RASI), a = Number((s % RASI) / AMSA), k = Number((s % AMSA) / KALA), v = Number((s % KALA) / VIKALA), t = Number((s % VIKALA) * 60n / VIKALA);
  return { spanda: s, rasi: r, rasiNama: NM.rasi[r], amsa: a, kala: k, vikala: v, tatpara: t, nak: Number(s / NAK), nakNama: NM.nak[Number(s / NAK)], pada: Number((s % NAK) / PADA) + 1, text: `${NM.rasi[r]} ${a}°${String(k).padStart(2, '0')}′${String(v).padStart(2, '0')}″` }; }
function kalaRupa(sp) { let s = mod(sp); const g = Number(s / GHATI), p = Number((s % GHATI) / PALA), v = Number((s % PALA) / VIPALA), pr = Number((s % PALA) / PRANA); return { ghati: g, pala: p, vipala: v, prana: pr, text: `${g} घटी ${p} पल ${v} विपल` }; }
const arcText = sp => { const a = sp < 0n ? -sp : sp; return (sp < 0n ? '−' : '+') + `${Number(a / AMSA)}°${String(Number((a % AMSA) / KALA)).padStart(2, '0')}′${String(Number((a % KALA) / VIKALA)).padStart(2, '0')}″`; };
return { VARGA_N, varga, DASHA, K4, vimshottari, ashtakavarga, gochara, grahana, bhoga, kalaRupa, arcText, SEVEN };
};
