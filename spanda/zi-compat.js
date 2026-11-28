'use strict';
/**
 * spanda/zi-compat.js — Spanda Observatory's door onto the one engine (एक-यन्त्र): the surface of ZI (the observatory's own
 * Sūrya-Siddhānta lattice computer, v0–v9) and of AM (the owner's Āryabhaṭa–SS machine, v6–v9), the ~45 names its 19 page
 * assets call, answered by bharat-ephemeris. The pages are not changed for this; what they show changes, by design:
 *
 *   · the lattice is D1's: N = 30⁸ spanda per nākṣatra turn (SS 1.11-1.12: sixty nāḍīs make the turn, a prāṇa is one kalā
 *     of it), so ZI's identity 1 prāṇa ≡ 1 kalā = N/21600 is exact here, not approximate as on the civil day (ZI had N = 30⁷
 *     per sāvana day). T = fromMs(ms) counts spandas of the turn since the Kali epoch (kala-dvara: the one clock, D1c);
 *     Y = R = 1,582,237,828, the turns in a mahāyuga (SS 1.34) — so T·YV/(Y·N) is still the Kali years gone, and B·N/Y a
 *     body's mean motion per turn. SAVANA (1,577,917,828, SS 1.37) is beside it.
 *   · the day's own quantities (dina, sunrise, noon, sunset, dinamāna, iṣṭa-kāla, the kāla windows, grahaṇa durations)
 *     keep ZI's reading — sixtieths of the civil day (the sāvana nāḍī the pañcāṅgas print), scaled so that N is one civil
 *     day — because every page's arithmetic on them (mod N, ÷ N, kalaRupa) assumes it. The engine's panchanga gives the
 *     turn-nāḍī beside the civil one; this door gives the civil one. ahargana(T) is the civil Kali day.
 *   · places are the engine's served bīja tier (bija-samskara, Rāhu–Ketu on the crossing tracks of rahu-ketu-sandhi), not
 *     ZI's bare text nor AM's machine; the text's four steps (ss-graha, SS 2.43-2.45) are shown beside them, and `bija`
 *     is the difference. Rates are per civil day (SS 2.47 dina-bhukti, what a pañcāṅga prints).
 *   · THE FRAME CHOOSES THE AYANĀṂŚA, NEVER A GRAHA'S PLACE (owner D23, D23a(2), D23b, 2026-11-14): every graha place here
 *     is the served one in every frame. ZI.frame is 'udaya-bija' by default — the served A, one A on every product (D23b(2),
 *     D23a(1)) — or 'patha' (SS 3.9-3.12 as written, the libration: Spanda's frame from v0 until D23b), both the owner's.
 *     The frame's A reaches what is counted from the equinox, through the Sun's sāyana place (served nirayaṇa + A_frame):
 *     krānti, cara, sunrise, noon, sunset, dinamāna and the kāla windows, ayana and ṛtu. Lagna, madhya-lagna and RAMC come
 *     from udaya-bija's sphere (the measured sky) on one path; the nirayaṇa lagna is that sāyana lagna less A_frame
 *     (D23b(1)), so in 'patha' the lagna moves by A_served − A_patha while the grahas stay. The dṛk doors (chaya,
 *     solarTime, riseSet, lambana's shift) show what is seen, on the measured sky. D20's shift of every place by
 *     A_bija − A_patha is withdrawn. No Citrā-pakṣa, no Lahiri on these pages (the owner, 2026-10-31: the star is not
 *     fixed); the D19 civil→turn patch in ZI.lagnaSpec is gone with ZI.
 *   · the names (zi-names.js) and the BPHS / SS-4 arithmetic on the lattice (zi-hora.js: varga, aṣṭakavarga, gocāra,
 *     Viṃśottarī, grahaṇa bimba, the display forms) are ZI's own lines, verbatim.
 *   · D13: the meridian is the engine's (meridian.js MERIDIAN_DEG, the Mahākāleśvara jyotirliṅga; owner 2026-11-01); the records keep their own day (rule A)
 *   · the default observer (ganana, natal) is the site, read from meridian.js (owner D23b(3), 2026-11-14); Rohtak only when the caller gives it
 *
 * pramāṇa: गणित (the lattice arithmetic) · पाठ (SS 1.11-1.12, 1.34, 1.37, 2.43-2.47, 3.9-3.17, 3.42-3.49, 14; BPHS 6, 66, 69;
 * Āryabhaṭīya 1.7) · भारतीय-रूप·पुनर्मापित (the bīja tier's places and frame) · स्वामी-परम्परा (the frame rulings D23a,
 * D23b: the frame chooses A only; udaya-bīja the default). Computation, not prediction (D11): the disclaimer rides on every gaṇanā.
 *
 * Built by tools/build.js into dist/zi-compat.js (IIFE; installs window.ZI and window.AM when a window exists). In node:
 * require('./spanda/zi-compat.js') → { ZI, AM }.
 */
const W = require('../yantra/web.js');
const UB = require('../yantra/udaya-bija.js');
const K = require('../yantra/patha/kala-dvara.js');
const SSG = require('../yantra/patha/ss-graha.js');
const SSU = require('../yantra/patha/ss-udaya.js');
const DL = require('../yantra/drk-lambana.js');
const DU = require('../yantra/drk-udaya.js');
const NM = require('./zi-names.js');
const horaOn = require('./zi-hora.js');

// ── सोपान 1 · the lattice (D1) ───────────────────────────────────────────────────────────────────────────────────────
const N = K.SPANDAS_PER_DAY;                                  // 656,100,000,000 = 30⁸, one turn of the star-wheel
const Y = 1582237828n /* R: turns in a mahāyuga, SS 1.34 */, SAVANA = 1577917828n /* sāvana days, SS 1.37 */, YV = 4320000n /* solar years, SS 1.15 */;
const RASI = N / 12n, HORA = N / 24n, NAK = N / 27n, PADA = N / 108n, AMSA = N / 360n, KALA = N / 21600n, VIKALA = KALA / 60n;
const GHATI = N / 60n, PALA = GHATI / 60n, VIPALA = PALA / 60n, PRANA = KALA;
const TITHI = N / 30n, KARANA = N / 60n, Q1 = N / 4n, Q2 = N / 2n, Q3 = 3n * N / 4n;
const mod = (a, m = N) => ((a % m) + m) % m;
const sdiff = (a, b) => { const d = mod(a - b); return d > Q2 ? d - N : d; };
const idiv = (a, b) => { const q = a / b; return (a % b !== 0n && ((a < 0n) !== (b < 0n))) ? q - 1n : q; };
function isqrt(n) { if (n < 2n) return n; let x = BigInt(Math.floor(Math.sqrt(Number(n)))); while (x * x > n) x -= 1n; while ((x + 1n) * (x + 1n) <= n) x += 1n; return x; }
const R = 3438n, S = 1000000000n;                            // ZI's sine radius (kalā) and integer scale, kept for the names pages read
const Nf = Number(N), AMSAf = Number(AMSA);

// ── काल · the one clock: ms ↔ T (spandas of the turn since the Kali epoch; kala-dvara D1c) ───────────────────────────
const UNIX_JD0 = 2440587.5, MERIDIAN = W.MERIDIAN_DEG;
const SITE = Object.freeze({ lat: require('../yantra/meridian.js').UJJAYINI_LAT_DEG, lon: require('../yantra/meridian.js').MERIDIAN_DEG });   // the default observer: the Mahākāleśvara jyotirliṅga (D23b(3))
const jdOfMs = (ms) => ms / 86400000 + UNIX_JD0, msOfJd = (jd) => (jd - UNIX_JD0) * 86400000;
/** civil days since the Kali epoch (midnight at Laṅkā–Ujjayinī) ↔ T */
const daysOfT = (T) => { const q = K.daysOfTurnSpandas(typeof T === 'bigint' ? T : BigInt(T)); return Number(q.num) / Number(q.den); };
const tOfDays = (days) => { const t = K.turnSpandasOfDays(days); return t.den === 1n ? t.num : idiv(t.num, t.den); };
const fromMs = (ms) => tOfDays(W.daysOfJd(jdOfMs(ms)));
const toMs = (T) => msOfJd(W.jdOfDays(daysOfT(T)));
const fromDeg = (x) => BigInt(Math.round(x * AMSAf));          // 1° = 1,822,500,000 spanda (edge only)
const toDeg = (sp) => Number(sp) / AMSAf;
const UJJ = fromDeg(MERIDIAN);                                 // the meridian on the lattice (D13: the engine's value)
const D0 = 1811n * SAVANA / 4n, T0 = D0 * N;                   // ZI's kalpa-start constants, kept as names
const UNIX_KALI_MS = msOfJd(W.jdOfDays(0));
/** The civil day holding T at longitude lonDeg: the local Kali day (BigInt) and the fraction of that civil day, as spanda of N
 *  (ZI's `dina`: N ≡ one civil day for the day's own quantities). */
function civilOf(T, lonDeg = MERIDIAN) {
  const d = daysOfT(T), loc = d + (lonDeg - MERIDIAN) / 360, ah = Math.floor(loc);
  return { days: d, local: loc, ahargana: BigInt(ah), dina: BigInt(Math.round((loc - ah) * Nf)) };
}
const ahargana = (T, lonDeg) => civilOf(T, lonDeg).ahargana;
const dinaOf = (T, lonDeg) => civilOf(T, lonDeg).dina;
/** an engine instant (civil days since the epoch) → spanda of local civil day `ah` at longitude lonDeg (may exceed N for the
 *  next day's instants, as ZI's dm.set and nextRise did) */
const daySp = (t, ah, lonDeg) => BigInt(Math.round((t + (lonDeg - MERIDIAN) / 360 - Number(ah)) * Nf));

// ── ज्या · the text's 24 jyā-piṇḍa (SS 2.17-2.22) on the lattice, ×S, as ZI scaled them — display helpers for the formula pages
const KH = N / 96n;
const JT = [0, 225, 449, 671, 890, 1105, 1315, 1520, 1719, 1910, 2093, 2267, 2431, 2585, 2728, 2859, 2978, 3084, 3177, 3256, 3321, 3372, 3409, 3431, 3438].map(BigInt);
function jya(sp) { let s = mod(sp), sg = 1n, b; if (s <= Q1) b = s; else if (s <= Q2) b = Q2 - s; else if (s <= Q3) { b = s - Q2; sg = -1n; } else { b = N - s; sg = -1n; }
  let k = Number(b / KH); if (k > 23) k = 23; const r = b - BigInt(k) * KH; return sg * (JT[k] * S + (JT[k + 1] - JT[k]) * S * r / KH); }
const koti = (sp) => jya(sp + Q1);
function capa(j) { const sg = j < 0n ? -1n : 1n; let a = sg * j; if (a > R * S) a = R * S; let k = 0; while (k < 23 && JT[k + 1] * S <= a) k++; return sg * (BigInt(k) * KH + (a - JT[k] * S) * KH / ((JT[k + 1] - JT[k]) * S)); }
/** SS 2.38: the epicycle at a kendra from its even-end and odd-end values (kalā ×S) */
const paridhi = (p, k) => p[0] * S + (p[1] - p[0]) * (jya(k) < 0n ? -jya(k) : jya(k)) / R;
/** the text's constants the formula pages name (SS 1.29-1.34, 1.41-1.44, 2.34-2.37) — ZI's table, kept */
const GR = Object.freeze({
  surya:   { nama: 'सूर्यः',  B: 4320000n,  uK: 387n,            mo: [840n, 820n],   vik: 0n },
  chandra: { nama: 'चन्द्रः', B: 57753336n,                      mo: [1920n, 1900n], vik: 270n },
  mangala: { nama: 'मङ्गलः',  B: 2296832n,  uK: 204n, pK: 214n,  mo: [4500n, 4320n], so: [14100n, 13920n], vik: 90n },
  budha:   { nama: 'बुधः',    B: 4320000n, sB: 17937060n, uK: 368n, pK: 488n, mo: [1800n, 1680n], so: [7980n, 7920n], vik: 120n },
  guru:    { nama: 'गुरुः',   B: 364220n,   uK: 900n, pK: 174n,  mo: [1980n, 1920n], so: [4200n, 4320n],   vik: 60n },
  shukra:  { nama: 'शुक्रः',  B: 4320000n, sB: 7022376n,  uK: 535n, pK: 903n, mo: [720n, 660n],   so: [15720n, 15600n], vik: 120n },
  shani:   { nama: 'शनिः',    B: 146568n,   uK: 39n,  pK: 662n,  mo: [2940n, 2880n], so: [2340n, 2400n],   vik: 120n } });
const UCCA_B = 488203n, PATA_B = 232238n;
/** SS 2.39: the manda equation (spanda) for mean m and ucca u — the text's formula on the text's table */
function mandaPhala(g, m, u) { const k = mod(m - u); const bp = jya(k) * paridhi(g.mo, k) / (21600n * S); return -capa(bp); }
/** SS 2.40-2.42: the śīghra equation (spanda) and karṇa (×S, R = 3438) */
function sighraPhala(g, m, s) { const k = mod(s - m), p = paridhi(g.so, k); const doh = jya(k) * p / (21600n * S), kot = koti(k) * p / (21600n * S);
  const karna = isqrt((R * S + kot) ** 2n + doh * doh); return { phala: capa(doh * R * S / karna), karna, doh, kot }; }
/** SS 1.53: the mean place of a body with B revolutions a yuga at T (spanda of the turn) — the text's mean, on this lattice */
const madh = (T, B, k = 0n) => mod(k + T * B / Y);
const kalpaB = (T, Bk, neg) => { const v = (T0 + T) * Bk / (SAVANA * 1000n); return mod(neg ? -v : v); };
const BIJA = Object.freeze({});                               // ZI's bīja slot: the engine's bīja is its record (bija-samskara.patra)

// ── ग्रह · the served places (bīja tier) with the text's steps beside them ────────────────────────────────────────────
const BODY = Object.freeze({ surya: 'sun', chandra: 'moon', mangala: 'mars', budha: 'mercury', guru: 'jupiter', shukra: 'venus', shani: 'saturn', rahu: 'rahu', ketu: 'ketu' });
const TARA = Object.freeze({ mangala: 'mars', budha: 'mercury', guru: 'jupiter', shukra: 'venus', shani: 'saturn' });
const lazy = (o, k, f) => Object.defineProperty(o, k, { get() { const v = f(); Object.defineProperty(o, k, { value: v, enumerable: true, configurable: true }); return v; }, enumerable: true, configurable: true });
const degS = (x) => BigInt(Math.round(x * Number(S)));       // a sine-radius quantity (R = 3438 units) → ZI's ×S integer
function grahaAt(T, withGati = false) {
  const t = daysOfT(T), g = W.grahasAtDays(t), bp = W.bijaPlaces(t);
  let TP = null, MP = null; const tp = () => TP || (TP = SSG.truePlaces(t)), mp = () => MP || (MP = SSG.meanPlaces(t));
  const out = {};
  for (const z of Object.keys(BODY)) {
    const e = g[BODY[z]], sp = onLattice(e.lon), madhya = e.meanLon === undefined ? sp : onLattice(e.meanLon), sara = fromDeg(e.lat || 0);
    const o = { madhya, sp, sara };
    if (z === 'surya') { o.ucca = onLattice(bp.mean.sunApogee); o.mp = sdiff(sp, madhya); }
    else if (z === 'chandra') { o.ucca = onLattice(bp.mean.moonApogee); o.mp = sdiff(sp, madhya); }
    else if (TARA[z]) {
      const n = TARA[z];
      lazy(o, 'ucca', () => fromDeg(mp()[n].mandocca)); lazy(o, 'sighrocca', () => fromDeg(mp()[n].sighrocca)); lazy(o, 'pata', () => fromDeg(mp()[n].node));
      lazy(o, 'textMadhya', () => fromDeg(mp()[n].mean));
      lazy(o, 'mp', () => fromDeg(tp()[n].equations.manda3.degrees)); lazy(o, 'sph', () => fromDeg(tp()[n].equations.sighra4.degrees));
      lazy(o, 'karna', () => degS(tp()[n].karna)); lazy(o, 'manda', () => fromDeg(tp()[n].mandaTrue)); lazy(o, 'textSp', () => fromDeg(tp()[n].longitude));
      lazy(o, 'bija', () => sdiff(sp, o.textSp));
    } else { o.pata = madhya; }                                // the node is its own pāta
    if (withGati) { o.gati = fromDeg(e.speed); o.vakri = e.speed < 0; }
    out[z] = o;
  }
  return out;
}
grahaAt.lite = (T) => { const t = daysOfT(T), p = W.bijaPlaces(t); return { S: onLattice(p.sun), M: onLattice(p.moon) }; };
/** every body with its daily motion (spanda per civil day, SS 2.47) and vakrī flag */
const grahaGati = (T) => grahaAt(T, true);
const MEAN_GATI = Object.freeze({ surya: 4320000n * N / SAVANA, chandra: 57753336n * N / SAVANA });   // per civil day, like gati
let sunMeanHook = null;                                       // ZI's hook (JYE set it to AM's mean Sun): kept as a name; the engine's mean Sun is served
const sunMean = (T) => { const t = daysOfT(T), g = W.grahasAtDays(t).sun; return onLattice(g.meanLon === undefined ? g.lon : g.meanLon); };

// ── अयनांश · two Sūrya-Siddhānta frames, both the owner's (2026-10-31: keep both); a frame chooses A, never a graha's place ──
//   udaya-bija — SS 3.9-3.12's libration + the owner's measured bīja (udaya-bija.json): the served A on every product
//                (D23a(1)); the default here (owner D23b(2), 2026-11-14)
//   patha      — SS 3.9-3.12 as written (the libration); Spanda's frame from v0 until D23b; selectable
// A reaches krānti, cara, sunrise, noon, sunset (dinamana), ayana and ṛtu through the Sun's sāyana place (served + A_frame), and the
// lagna (lagnaOf: the measured sky's sāyana lagna − A_frame, D23b(1)); every graha place is the served one (D23a(2)).
const FRAMES = Object.freeze({ patha: { name: 'सूर्यसिद्धान्त-पाठ', note: 'SS 3.9-3.12 as written', A: (t) => UB.textAyanamsha(t) }, 'udaya-bija': { name: 'उदय-बीज', note: 'SS 3.9-3.12 + the measured bīja', A: (t) => UB.ayanamsha(t) } });
const SERVED_FRAME = 'udaya-bija';
let FRAME = SERVED_FRAME;
const frameA = (t, frame = FRAME) => FRAMES[frame].A(t);
const ayanamsa = (T) => fromDeg(frameA(daysOfT(T)));
/** each frame's calendar for the day's own quantities: the served frame's is the web door's own (W.calendar); another frame's is
 *  the same calendar on the same bīja places with that frame's A at every instant (built once, when the frame is first used) */
const FRAME_CALENDAR = {};
const calendarOf = (frame) => (frame === SERVED_FRAME ? W.calendar : FRAME_CALENDAR[frame] || (FRAME_CALENDAR[frame] = W.calendar.withPlaces(W.bijaPlaces, `bīja places, the ${frame} frame's ayanāṃśa`, FRAMES[frame].A)));
/** a served place (degrees, nirayaṇa) on the lattice — the same in every frame (D23a(2)) */
const onLattice = (lonDeg) => mod(fromDeg(lonDeg));

// ── देश · palabhā, cara, udaya, deśāntara (SS 3.13-3.17, 3.42-3.45, 1.60-1.61) ────────────────────────────────────────
const LU = [1670n, 1795n, 1935n, 1935n, 1795n, 1670n, 1670n, 1795n, 1935n, 1935n, 1795n, 1670n];   // laṅkodaya prāṇa (SS 3.42-45)
const BHU_PARIDHI_S = isqrt(25600000n * S * S);                 // SS 1.59 sphuṭa bhū-paridhi: sqrt(1600^2 * 10) * S = 5059644256269n
const BHU_PARIDHI = Number(BHU_PARIDHI_S) / Number(S);          // 5059.644256269 yojana
const roundS = (x) => (x >= 0n ? (x + S / 2n) / S : -((-x + S / 2n) / S));
function desa(latSp, lonSp) {
  const lat = toDeg(latSp), p = SSU.palabhaOf(lat), pS = BigInt(Math.round(p * Number(S)));   // palabhā on SS 3.13-3.14 24-jyā lattice (aṅgula ×S)
  const caraPala = [roundS(pS * 10n), roundS(pS * 8n), roundS(pS * 10n / 3n)];                // carakhaṇḍa vināḍī (pala), SS 3.42-44
  const c = [roundS(pS * 60n), roundS(pS * 48n), roundS(pS * 20n)];                           // carakhaṇḍa prāṇa (= 6 × vināḍī), SS 3.42-44
  const ud = [LU[0] - c[0], LU[1] - c[1], LU[2] - c[2], LU[2] + c[2], LU[1] + c[1], LU[0] + c[0], LU[0] + c[0], LU[1] + c[1], LU[2] + c[2], LU[2] - c[2], LU[1] - c[1], LU[0] - c[0]];
  const karnaS = isqrt(pS * pS + 144n * S * S), aksajya = R * pS / karnaS, lambajya = R * 12n * S / karnaS;   // SS 3.13-14
  const off = lonSp - UJJ, dPala = off / PALA, paridhiS = BHU_PARIDHI_S * 12n * S / karnaS;   // SS 1.60-61 (scaled by S)
  const paridhi_ = Number(paridhiS) / Number(S);
  const dYoj = Number(off * paridhiS) / (Number(N) * Number(S));
  const pA = pS < 0n ? -pS : pS;
  return { latSp, lonSp, lat, lon: toDeg(lonSp), pS, cara: c, caraPala, caraPrana: c, ud, off,
    palabha: { angula: Number(pA / S), vyangula: Number((pA % S) * 60n / S), dakshina: pS < 0n, text: `${pA / S} अङ्गुल ${(pA % S) * 60n / S} व्यङ्गुल${pS < 0n ? ' दक्षिण' : ' उत्तर'}` },
    aksakarna: Number(karnaS) / Number(S), aksajya: Number(aksajya), lambajya: Number(lambajya),
    desantara: { pala: Number(dPala), ghati: Number(dPala) / 60, yojana: dYoj, paridhi: paridhi_, disha: off > 0n ? 'पूर्व' : off < 0n ? 'पश्चिम' : 'मध्यरेखा' } };
}
const siteOf = (D) => ({ latitude: D.lat, deshantara: D.lon - MERIDIAN });
/** sunrise, noon, sunset of the local civil day aharLoc at D, as spanda of that day (N ≡ the civil day) — the engine's
 *  calendar on the bīja Sun (text rule: the Sun's centre on the horizon, no refraction), its sāyana place = served + the frame's
 *  A (D23, D23b(1)); in the served frame the web door's own instants */
function dinamana(D, aharLoc) {
  const site = siteOf(D), ah = Number(aharLoc), cal = calendarOf(FRAME);
  const rise = cal.sunrise(ah, site), set = cal.sunset(ah, site);
  if (rise === null || set === null) {
    const atNoon = ah + 0.5 - site.deshantara / 360, dec = UB.equatorial(atNoon, W.bijaPlaces(atNoon).sun, 0, { ...UB.frame(atNoon), ayan: frameA(atNoon) }).dec;   // krānti on the frame's A
    const polar = (D.lat >= 0) === (dec >= 0) ? 'दिवा' : 'रात्रि';
    return { noon: Q2, rise: null, set: null, cara: null, delta: fromDeg(dec), dina: polar === 'दिवा' ? N : 0n, ratri: polar === 'दिवा' ? 0n : N, ay: ayanamsa(tOfDays(atNoon)), ls: null, sunS: null, polar };
  }
  let noon = (rise + set) / 2;                                 // the Sun on the meridian: hour angle 0 (secant on the engine's hour angle)
  for (let i = 0; i < 4; i++) { const h = cal.sunHourAngle(noon, site).H; if (!Number.isFinite(h)) break; noon -= h / 360.985647; if (Math.abs(h) < 1e-7) break; }
  const Tr = tOfDays(rise), ay = ayanamsa(Tr), sunS = grahaAt.lite(Tr).S, ls = mod(sunS + ay);
  const r = daySp(rise, aharLoc, D.lon), s = daySp(set, aharLoc, D.lon), n = daySp(noon, aharLoc, D.lon), half = (s - r) / 2n;
  return { noon: n, rise: r, set: s, cara: half - Q1, delta: fromDeg(SSU.kranti(toDeg(ls))), dina: s - r, ratri: N - (s - r), ay, ls, sunS, polar: null };
}
// ── लग्न · one path: udaya-bija (the measured sky's rotation, ε and sāyana lagna), nirayaṇa by the frame's A ──────────────
/** the sāyana lagna of the measured sky less A of `frame` (D23b(1)): in 'patha' the lagna moves by A_served − A_patha, the
 *  grahas do not. A gaṇanā passes its own frame, so a lagna read later is still in the gaṇanā's frame. */
function lagnaOf(T, D, frame) { const t = daysOfT(T), L = UB.lagna(t, D.lat, D.lon), A = frameA(t, frame); return { lagna: mod(fromDeg(L.sayanaLagna - A)), mc: mod(fromDeg(L.madhyaLagna + L.ayanamsha - A)), ramc: fromDeg(L.ramc) }; }
/** ZI's name: the lagna in the frame in force (ZI's older pages pass a Sun and an ayanāṃśa after D: both ignored, as before) */
const lagnaSpec = (T, D) => lagnaOf(T, D, FRAME);
const lagnaDrk = (T, lat, lon) => lagnaSpec(T, { lat, lon });
/** दृक्-लम्बन: the Moon (or a graha) from the place, on the measured sky; its place is the served one in every frame (D23a(2))
 *  — { sp, sara, lambana, nati, hp (spanda), alt (deg), r (Earth-radii) } */
function lambana(T, D, body = 'moon', opts) { const t = daysOfT(T), r = DL.topocentric(t, D.lat, D.lon, body, opts);
  return { sp: onLattice(r.lon), sara: fromDeg(r.lat), geo: { sp: onLattice(r.geocentric.lon), sara: fromDeg(r.geocentric.lat) }, lambana: fromDeg(r.lambanaArcmin / 60), nati: fromDeg(r.natiArcmin / 60), hp: fromDeg(r.horizontalParallaxArcmin / 60), alt: r.altitudeDeg, r: r.distanceEarthRadii, law: r.distanceLaw }; }
const lagnaAt = (T, D) => lagnaSpec(T, D).lagna;
/** Śrīpati's bhāvas from lagna and madhya-lagna (BPHS/Śrīpati; ZI's arithmetic) */
function bhava(L, X) { const b = new Array(12); b[0] = L; b[9] = X; const d1 = mod(L - X), d2 = mod(mod(X + Q2) - L);
  b[10] = mod(X + d1 / 3n); b[11] = mod(X + 2n * d1 / 3n); b[1] = mod(L + d2 / 3n); b[2] = mod(L + 2n * d2 / 3n);
  for (const i of [0, 1, 2, 9, 10, 11]) b[(i + 6) % 12] = mod(b[i] + Q2); const sandhi = b.map((v, i) => mod(v + mod(b[(i + 1) % 12] - v) / 2n)); return { madhya: b, sandhi }; }

// ── होरा · ZI's own BPHS / SS-4 arithmetic on this lattice (zi-hora.js, verbatim) ───────────────────────────────────
const H = horaOn({ N, RASI, NAK, PADA, AMSA, KALA, VIKALA, GHATI, PALA, VIPALA, PRANA, Y, YV, NM, mod, sdiff, isqrt, grahaGati, MEAN_GATI });
const { VARGA_N, varga, DASHA, K4, vimshottari, ashtakavarga, gochara, grahana, bhoga, kalaRupa, arcText, SEVEN } = H;

// ── पञ्चाङ्ग · the engine's limbs in ZI's shape ─────────────────────────────────────────────────────────────────────
const kaliYears = (T) => T * YV / (Y * N);                   // gata (elapsed) years: turns × YV / R
function panchanga(T, G, D, dm, aharLoc, Tloc) {
  const cal = W.calendar, t = daysOfT(T), lim = cal.limbsAt(t), S0 = G.surya.sp, M0 = G.chandra.sp, el = mod(M0 - S0);
  const endT = (key) => { const e = cal.nextChange(t, key); return e === null ? null : tOfDays(e); };
  const ti = lim.tithi - 1, ni = Number(M0 / NAK), yi = Number(mod(S0 + M0) / NAK), ki = lim.karana - 1;   // nakṣatra and yoga from the served places: the same in every frame (D23a(2))
  const kNama = ki === 0 ? NM.karanaSthira[0] : ki >= 57 ? NM.karanaSthira[ki - 56] : NM.karana[(ki - 1) % 7];
  const dinaLoc = Tloc, beforeRise = dm.rise !== null && dinaLoc < dm.rise, vDay = aharLoc - (beforeRise ? 1n : 0n), vi = Number(mod(vDay + 5n, 7n));   // Kali day 0 = Friday (SS 1.51-52)
  const kaliYr = kaliYears(T), sauraR = Number(S0 / RASI), ls = mod(S0 + dm.ay), sayR = Number(ls / RASI);
  const rise = dm.rise === null ? 0n : dm.rise, dina = dm.dina > 0n ? dm.dina : N, ratri = dm.ratri > 0n ? dm.ratri : N;
  const dinaSince = mod(dinaLoc - rise, N), inDay = dinaSince < dina, part = inDay ? dinaSince * 30n / dina : (dinaSince - dina) * 30n / ratri;
  const mu = inDay ? Number(part / 2n) : 15 + Number(part / 2n);
  const horaIdx = Number(dinaSince * 24n / N);                                  // equal 1/24 sunrise-to-sunrise hora (aligned with K4 / web.js:203)
  const seasonalHoraIdx = inDay ? Number(dinaSince * 12n / dina) : 12 + Number((dinaSince - dina) * 12n / ratri);
  const HSEQ = ['surya', 'shukra', 'budha', 'chandra', 'shani', 'guru', 'mangala'], hStart = HSEQ.indexOf(NM.varaLord[vi]), hora = HSEQ[(hStart + horaIdx) % 7], seasonalHora = HSEQ[(hStart + seasonalHoraIdx) % 7];
  const seg8 = dina / 8n, RK = [8, 2, 7, 5, 6, 4, 3][vi], YG = [5, 4, 3, 2, 1, 7, 6][vi], GK = [7, 6, 5, 4, 3, 2, 1][vi], span = (k) => [rise + BigInt(k - 1) * seg8, rise + BigInt(k) * seg8];
  const out = {
    tithi: { kr: ti + 1, nama: ti === 14 ? NM.tithi[14] : ti === 29 ? NM.tithi[15] : NM.tithi[ti % 15], paksha: ti < 15 ? 'शुक्लः' : 'कृष्णः', gata: el % TITHI },
    vara: { kr: vi, nama: NM.vara[vi], svami: NM.varaLord[vi] },
    nakshatra: { kr: ni + 1, nama: NM.nak[ni], pada: Number((M0 % NAK) / PADA) + 1, pada108: Number(M0 / PADA) + 1, gata: M0 % NAK },
    yoga: { kr: yi + 1, nama: NM.yoga[yi], gata: mod(S0 + M0) % NAK },
    karana: { kr: ki + 1, nama: kNama },
    varsha: { kali: kaliYr, vikrama: kaliYr - 3044n, shaka: kaliYr - 3179n, samvatsara: NM.samvatsara[Number((T * 364220n * 12n / (Y * N) + 26n) % 60n)] },   // SS 1.55: mean Jupiter's rāśi
    ayana: sayR < 3 || sayR >= 9 ? 'उत्तरायणम्' : 'दक्षिणायनम्', rtu: NM.rtu[Math.floor(((sayR + 1) % 12) / 2)], ayanamsa: dm.ay,
    muhurta: { kr: mu + 1, nama: NM.muhurta[mu], ratri: !inDay }, hora: { kr: horaIdx + 1, svami: hora, seasonalKr: seasonalHoraIdx + 1, seasonalSvami: seasonalHora },
    kala: { rahu: span(RK), yama: span(YG), gulika: span(GK), abhijit: [dm.noon - dina / 30n, dm.noon + dina / 30n] } };
  lazy(out.tithi, 'anta', () => endT('tithi')); lazy(out.karana, 'anta', () => endT('karana'));   // elongation: frame-free, the engine's bisection
  lazy(out.nakshatra, 'anta', () => kshana(T, (x) => toTarget(grahaAt.lite(x).M, (BigInt(ni) + 1n) * NAK), MEAN_GATI.chandra));   // ZI's kṣaṇa on the served Moon
  lazy(out.yoga, 'anta', () => kshana(T, (x) => { const s = grahaAt.lite(x); return toTarget(mod(s.S + s.M), (BigInt(yi) + 1n) * NAK); }, MEAN_GATI.chandra + MEAN_GATI.surya));
  lazy(out, 'masa', () => {   // ZI's month: the new moons by elongation, the saṅkrāntis between them by the served Sun (both frame-free)
    const rMS = MEAN_GATI.chandra - MEAN_GATI.surya, amaPrev = prevCross(T, elong, 0n, rMS), amaNext = nextCross(T, elong, 0n, rMS), purNext = nextCross(T, elong, Q2, rMS);
    const rA = Number(grahaAt.lite(amaPrev).S / RASI), rB = Number(grahaAt.lite(amaNext).S / RASI), nSank = (rB - rA + 12) % 12;
    const amanta = nSank === 0 ? (rB + 1) % 12 : rB === 0 && rA === 11 ? 0 : rB, adhika = nSank === 0, purnimanta = ti >= 15 ? (amanta + 1) % 12 : amanta;
    return { amanta: NM.masa[amanta], purnimanta: NM.masa[purnimanta], adhika, kshaya: nSank === 2, saura: NM.sauraMasa[sauraR], sauraRasi: NM.rasi[sauraR], amaPrev, amaNext, purNext }; });
  return out;
}
/** Newton on the lattice toward a target of f (ZI's kṣaṇa), kept for callers; rates are per civil day */
function kshana(T, f, rate) { let t = T; for (let i = 0; i < 10; i++) { const rem = f(t); const dt = rem * N / rate; t += dt; if (dt < VIPALA && dt > -VIPALA) break; } return t; }
const elong = (T) => { const s = grahaAt.lite(T); return mod(s.M - s.S); };
const toTarget = (cur, target) => { let r = mod(target - cur); if (r > Q2) r -= N; return r; };
const nextCross = (T, get, target, rate) => kshana(T + mod(target - get(T)) * N / rate, (t) => toTarget(get(t), target), rate);
const prevCross = (T, get, target, rate) => kshana(T - mod(get(T) - target) * N / rate, (t) => toTarget(get(t), target), rate);

// ── गणना · one instant → everything a page shows (ZI's shape) ──────────────────────────────────────────────────────
const ENGINE = Object.freeze({ name: 'bharat-ephemeris', door: 'spanda/zi-compat.js', lattice: 'N = 30⁸ per nākṣatra turn (D1)', meridian: MERIDIAN, disclaimer: W.DISCLAIMER });
const MEMO = new Map(), SPANDAS_PER_SECOND = N / 86164n;
function setFrame(name) { if (!FRAMES[name]) throw new RangeError(`ZI.frame: ${Object.keys(FRAMES).join(' | ')}`); FRAME = name; MEMO.clear(); return FRAME; }   // one second of the turn
function ganana(p = {}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const T = p.T !== undefined ? BigInt(p.T) : fromMs(p.ms !== undefined ? p.ms : Date.now());
  const lat = p.lat ?? SITE.lat, lon = p.lon ?? SITE.lon;
  const key = p.natal ? null : `${FRAME}|${T / SPANDAS_PER_SECOND}|${lat}|${lon}`;   // the same second at the same place: one gaṇanā (live panels ask many times a frame)
  if (key && MEMO.has(key)) return MEMO.get(key);
  const D = desa(fromDeg(lat), fromDeg(lon));
  const cU = civilOf(T), cL = civilOf(T, lon), aharLoc = cL.ahargana, Tloc = cL.dina;
  const dm = dinamana(D, aharLoc);
  const G = grahaGati(T), ay = ayanamsa(T), pan = panchanga(T, G, D, dm, aharLoc, Tloc);
  const frame = FRAME; let LD = null; const ld = () => LD || (LD = lagnaOf(T, D, frame));   // the lagna in this gaṇanā's frame, whenever it is read
  const rise = dm.rise === null ? 0n : dm.rise, dina = dm.dina > 0n ? dm.dina : N, ratri = dm.ratri > 0n ? dm.ratri : N;
  const ishta = mod(Tloc - rise, N), inDay = ishta < dina;
  const horaLen = HORA, horaK = Number(ishta * 24n / N) + 1;                   // equal 1/24 horā (N / 24n = HORA = 900n prāṇas)
  const inHora = ishta - BigInt(horaK - 1) * horaLen;
  const sukshma = Math.min(7, Number(inHora * 7n / horaLen) + 1);
  const seasonalKr = inDay ? Number(ishta * 12n / dina) + 1 : 13 + Number((ishta - dina) * 12n / ratri);
  const rasiOf = {}; for (const k in G) rasiOf[k] = Number(G[k].sp / RASI);
  const res = { T, ahargana: cU.ahargana, dina: cU.dina, ujjainKala: kalaRupa(cU.dina), desa: D, get ramc() { return ld().ramc; },
    ishta: { spanda: ishta, kala: kalaRupa(ishta), hora: horaK, horaSvami: pan.hora.svami, seasonalHora: seasonalKr, seasonalSvami: pan.hora.seasonalSvami, sukshmaHora: sukshma, muhurta: pan.muhurta.kr, nadi: Number(ishta / GHATI) + 1, ratri: !inDay },
    get faces() { return this._faces || (this._faces = W.facesOfTurnSpandas(T, D.lon)); },   // D1a: the instant on both the nākṣatra and the sāvana face
    local: { ahargana: aharLoc, dina: Tloc, kala: kalaRupa(Tloc), polar: dm.polar, sunrise: dm.rise, noon: dm.noon, sunset: dm.set, dinamana: dm.dina, ratrimana: dm.ratri, cara: dm.cara, kranti: dm.delta, palabha: D.pS, carakhanda: D.cara, udaya: D.ud },
    ayanamsa: ay, frame: { id: FRAME, ...FRAMES[FRAME], A: undefined }, graha: G, panchanga: pan, rasiOf,
    get lagna() { return ld().lagna; }, get lagnaBhoga() { return bhoga(ld().lagna); }, get mc() { return ld().mc; }, get bhava() { return this._bh || (this._bh = bhava(ld().lagna, ld().mc)); },
    get vargas() { if (!this._vg) { const v = {}; for (const k in G) v[k] = Object.fromEntries(VARGA_N.map((n) => [n, varga(G[k].sp, n)])); v.lagna = Object.fromEntries(VARGA_N.map((n) => [n, varga(ld().lagna, n)])); this._vg = v; } return this._vg; },
    get ashtakavarga() { return this._av || (this._av = ashtakavarga(rasiOf, Number(ld().lagna / RASI))); },
    get grahana() { return this._gr || (this._gr = { candra: grahana(pan.masa.purNext, true), surya: grahana(pan.masa.amaNext, false) }); },
    engine: ENGINE, disclaimer: W.DISCLAIMER };
  if (p.natal) { const nb = ganana.natal(p.natal); res.natal = nb; res.dasha = vimshottari(nb.T, nb.graha.chandra.sp, T); res.gochara = gochara(nb.rasiOf.chandra, rasiOf); res.gocharaAshtaka = ashtakavarga(nb.rasiOf, Number(nb.lagna / RASI)); }
  res.ms = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
  if (key) { if (MEMO.size > 256) MEMO.clear(); MEMO.set(key, res); }
  return res;
}
ganana.natal = (n) => { const T = n.T !== undefined ? BigInt(n.T) : fromMs(n.ms), lat = n.lat ?? SITE.lat, lon = n.lon ?? SITE.lon, D = desa(fromDeg(lat), fromDeg(lon)), G = grahaAt(T), ay = ayanamsa(T);
  const lagna = lagnaSpec(T, D).lagna, rasiOf = {}; for (const k in G) rasiOf[k] = Number(G[k].sp / RASI); return { T, graha: G, lagna, rasiOf, ay }; };

const ZI = {
  // the lattice and its names
  N, Y, YV, SAVANA, RASI, HORA, NAK, PADA, AMSA, KALA, VIKALA, GHATI, PALA, VIPALA, PRANA, TITHI, KARANA, Q1, Q2, R, S, JT, GR, NM, UJJ, D0, UNIX_KALI_MS, UCCA_B, PATA_B, BIJA, BHU_PARIDHI, BHU_PARIDHI_S,
  mod, sdiff, idiv, isqrt, fromMs, toMs, fromDeg, toDeg, daysOfT, tOfDays, civilOf, ahargana, dina: dinaOf, kaliYears,
  // the text's formulas (display) and the served places
  jya, koti, capa, paridhi, mandaPhala, sighraPhala, madh, kalpaB, ayanamsa, grahaAt, grahaGati, MEAN_GATI,
  get sunMean() { return sunMeanHook || sunMean; }, set sunMean(f) { sunMeanHook = typeof f === 'function' ? f : null; },
  desa, dinamana, lagnaSpec, lagnaDrk, lagnaAt, bhava, lambana, palabhaOf: SSU.palabhaOf, latitudeOfPalabha: SSU.latitudeOfPalabha,
  /** pratyakṣa: the gnomon's shadow, the sundial's hour, rising/setting from the place (drk-udaya.js); T in, the engine's civil days inside */
  chaya: (T, D, shanku) => DU.shadow(daysOfT(T), D.lat, D.lon, shanku), solarTime: (T, D) => DU.solarTime(daysOfT(T), D.lon),
  riseSet: (T, D, body, kind, opts) => { const r = DU.riseSet(Number(civilOf(T, D.lon).ahargana), D.lat, D.lon, body, kind, opts); return r && { ...r, T: tOfDays(r.t) }; }, panchanga, kshana, nextCross, prevCross, elong,
  varga, VARGA_N, vimshottari, DASHA, K4, ashtakavarga, gochara, grahana, bhoga, kalaRupa, arcText, ganana, SEVEN,
  ENGINE, DISCLAIMER: W.DISCLAIMER,
  FRAMES, get frame() { return FRAME; }, set frame(name) { setFrame(name); }, setFrame,
};

// ── AM · the machine's surface (window.AM), served by the engine ─────────────────────────────────────────────────────
const SPD = AMSAf;
/** AM's instant is the same turn-spanda ZI reads (fromMs → daysOfT), so ZI.grahaAt and AM.at agree to the spanda by construction */
function amAt(ms) { const t = daysOfT(fromMs(ms)), g = W.grahasAtDays(t), sp = {}, lat = {}; for (const z of Object.keys(BODY)) { const e = g[BODY[z]]; sp[z] = onLattice(e.lon); lat[z] = e.lat || 0; } return { sp, lat }; }
function sunPair(ms) { const t = daysOfT(fromMs(ms)), g = W.grahasAtDays(t).sun; return [Number(onLattice(g.lon)), Number(onLattice(g.meanLon === undefined ? g.lon : g.meanLon))]; }
function drikShape(ms) { const t = daysOfT(fromMs(ms)), g = W.grahasAtDays(t), dg = (k) => ({ degrees: toDeg(onLattice(g[k].lon)) }); const lat = {};
  for (const z of ['chandra', 'mangala', 'budha', 'guru', 'shukra', 'shani']) lat[z] = g[BODY[z]].lat || 0; lat.candra = lat.chandra;
  return { surya: dg('sun'), candra: dg('moon'), chandra: dg('moon'), mangala: dg('mars'), budha: dg('mercury'), guru: dg('jupiter'), shukra: dg('venus'), shani: dg('saturn'),
    rahu: dg('rahu'), ketu: dg('ketu'), rahuTrue: dg('rahu'), ketuTrue: dg('ketu'), rahuMean: { degrees: toDeg(onLattice(g.rahu.meanLon)) }, ketuMean: { degrees: toDeg(onLattice(g.ketu.meanLon)) },   // the served node is the crossing track (rahu-ketu-sandhi); the machine's 'true' and 'mean' names both answer
    latitudeDeg: lat, deltaTSec: 0, engine: ENGINE }; }
/** SS 4: the eclipse geometry on the given rates (kalā/day) and the Moon's latitude (kalā) — ZI/AM's lines */
function lunarEclipse(vs, vm, betaK) {
  const Ds = vs / 59.136 * 32.5, Dm = vm / 790.58 * 31.5, Dsh = (80 * (vm / 790.58) - (Ds - 32.5)), M0 = (Dsh + Dm) / 2, M1 = (Dsh - Dm) / 2, b = Math.abs(betaK), g = M0 - b, ang = 12 * g / Dm, dv = vm - vs;
  const st = b < M0 ? 60 / dv * Math.sqrt(M0 * M0 - b * b) : 0, mr = M1 > b ? 60 / dv * Math.sqrt(M1 * M1 - b * b) : 0;
  return { isEclipse: b < M0, type: ang >= 12 ? 'खग्रास' : 'खण्डग्रास', magnitude: Math.max(0, g / Dm), grasaAngula: Math.max(0, ang), sthiti: st, marda: mr, Ds, Dm, Dsh, M0, M1 }; }
// Signature 1 (3 args, SS 4 geocentric): solarEclipse(vs, vm, betaK)
// Signature 2 (7/8 args, Surya Siddhanta Ch. 5 topocentric):
//   (a) solarEclipse(sun, moon, lagnaNirayanaDeg, moonLatDeg, palabha, vs, vm, opts)  [KL.ecl / v8-v10]
//   (b) solarEclipse(sun, moon, lagnaNirayanaDeg, latDeg, pObj, vs, vm, opts)         [structured state object]
function solarEclipse(a, b, c, d, e, vsIn, vmIn, opts = {}) {
  if (arguments.length <= 3) {
    const vs = a, vm = b, betaK = c;
    const Ds = vs / 59.136 * 32.5, Dm = vm / 790.58 * 31.5, M0 = (Ds + Dm) / 2, M1 = Math.abs(Ds - Dm) / 2, bk = Math.abs(betaK), g = M0 - bk, ang = 12 * g / Ds, dv = vm - vs;
    const st = bk < M0 ? 60 / dv * Math.sqrt(M0 * M0 - bk * bk) : 0, mr = M1 > bk ? 60 / dv * Math.sqrt(M1 * M1 - bk * bk) : 0;
    return { isEclipse: bk < M0, isGlobalEclipse: bk < M0, visibleLocally: undefined, type: ang >= 12 ? 'खग्रास' : 'खण्डग्रास', magnitude: Math.max(0, g / Ds), grasaAngula: Math.max(0, ang), sthiti: st, marda: mr, Ds, Dm, M0, M1 };
  }

  const md = (x) => ((x % 360) + 360) % 360;
  const sdiffDeg = (x, y) => { const df = md(x - y); return df > 180 ? df - 360 : df; };
  const d2r = Math.PI / 180;
  const epsDeg = 23.4392911;

  const sunObj = typeof a === 'object' && a !== null ? a : {};
  const moonObj = typeof b === 'object' && b !== null ? b : {};
  const hasPalabhaArg = typeof e === 'number' && Number.isFinite(e);
  const pObj = !hasPalabhaArg && e && typeof e === 'object' ? e : {};
  const optObj = opts && typeof opts === 'object' ? opts : {};

  const ms0 = optObj.ms ?? pObj.ms;
  const lonDeg = optObj.lonDeg ?? pObj.lonDeg ?? pObj.lon;
  const phiDeg = hasPalabhaArg
    ? (typeof optObj.latDeg === 'number' ? optObj.latDeg : SSU.latitudeOfPalabha(e))
    : (typeof d === 'number' && Number.isFinite(d) ? d : (optObj.latDeg ?? SITE.lat));

  const ayanFallback = typeof ms0 === 'number' && Number.isFinite(ms0) ? frameA(daysOfT(fromMs(ms0))) : frameA(daysOfT(fromMs(Date.now())));
  const ayan = optObj.ayanamsha ?? pObj.ayanamsha ?? sunObj.ayanamsha ?? moonObj.ayanamsha ??
    (typeof sunObj.tropical === 'number' && typeof sunObj.sidereal === 'number' ? md(sunObj.tropical - sunObj.sidereal) : ayanFallback);

  const sunNir0 = typeof a === 'number' ? a : (sunObj.sidereal ?? (typeof sunObj.sp === 'bigint' ? toDeg(sunObj.sp) : md((sunObj.tropical ?? 0) - ayan)));
  const moonNir0 = typeof b === 'number' ? b : (moonObj.sidereal ?? (typeof moonObj.sp === 'bigint' ? toDeg(moonObj.sp) : md((moonObj.tropical ?? 0) - ayan)));
  const sunSay0 = typeof sunObj.tropical === 'number' ? sunObj.tropical : md(sunNir0 + ayan);
  const moonSay0 = typeof moonObj.tropical === 'number' ? moonObj.tropical : md(moonNir0 + ayan);
  const moonLat0 = hasPalabhaArg
    ? (typeof d === 'number' && Number.isFinite(d) ? d : 0)
    : (typeof moonObj.latitude === 'number' ? moonObj.latitude
      : (typeof moonObj.sara === 'bigint' ? toDeg(moonObj.sara)
        : (typeof pObj.chandraBeta === 'number' ? pObj.chandraBeta : (typeof optObj.moonLat === 'number' ? optObj.moonLat : 0))));

  const vs = typeof vsIn === 'number' && Number.isFinite(vsIn) ? vsIn : (typeof sunObj.speedDeg === 'number' ? Math.abs(sunObj.speedDeg) * 60 : 59.136);
  const vm = typeof vmIn === 'number' && Number.isFinite(vmIn) ? vmIn : (typeof moonObj.speedDeg === 'number' ? Math.abs(moonObj.speedDeg) * 60 : 790.58);

  const lagnaNir0 = typeof c === 'number' ? c : (typeof pObj.lagna === 'bigint' ? toDeg(pObj.lagna) : (pObj.lagna ?? 0));
  const lagnaSay0 = optObj.sayanaLagna ?? md(lagnaNir0 + ayan);

  // Horizon guard at initial instant (DU.altAz(t, lat, lon, nirayanaLam, beta) when ms + lon provided, else ecliptic ascendant identity dL in (0, 180))
  let sunAltDeg = null;
  let sunAboveHorizon;
  if (typeof ms0 === 'number' && Number.isFinite(ms0) && typeof lonDeg === 'number' && Number.isFinite(lonDeg) && DU && typeof DU.altAz === 'function') {
    const t0 = daysOfT(fromMs(ms0));
    const hz = DU.altAz(t0, phiDeg, lonDeg, md(sunSay0 - ayan), 0);
    sunAltDeg = hz.altitude;
    sunAboveHorizon = hz.altitude > 0;
  } else {
    const dL0 = md(lagnaSay0 - sunSay0);
    sunAboveHorizon = dL0 > 0 && dL0 < 180;
  }

  // Geocentric baseline
  const Ds = vs / 59.136 * 32.5, Dm = vm / 790.58 * 31.5;
  const M0 = (Ds + Dm) / 2, M1 = Math.abs(Ds - Dm) / 2, dv = Math.max(1e-6, vm - vs);
  const bGeoK = Math.abs(moonLat0) * 60;
  const isGlobalEclipse = bGeoK < M0;

  // 2x asakrt Surya Siddhanta Ch. 5 lambana/nati iteration
  let dtDays = 0;
  let curSunSay = sunSay0, curMoonSay = moonSay0, curMoonLat = moonLat0, curLagnaSay = lagnaSay0, curAyan = ayan;
  let vit = md(curLagnaSay - 90), drkSigned = 0, drg = 0, lamG = 0, natiK = 0;
  for (let iter = 0; iter < 2; iter++) {
    if (iter > 0) {
      if (typeof ms0 === 'number' && Number.isFinite(ms0) && typeof lonDeg === 'number' && Number.isFinite(lonDeg)) {
        const tCur = daysOfT(fromMs(ms0 + dtDays * 86400000));
        const gCur = W.grahasAtDays(tCur);
        const lCur = UB.lagna(tCur, phiDeg, lonDeg);
        curAyan = optObj.ayanamsha ?? frameA(tCur);
        curSunSay = md(gCur.sun.lon + curAyan);
        curMoonSay = md(gCur.moon.lon + curAyan);
        curMoonLat = gCur.moon.lat || 0;
        curLagnaSay = lCur.sayanaLagna;
      } else {
        curSunSay = md(sunSay0 + (vs / 60) * dtDays);
        curMoonSay = md(moonSay0 + (vm / 60) * dtDays);
        curMoonLat = moonLat0;
        curLagnaSay = md(lagnaSay0 + 360.9856 * dtDays);
      }
    }
    vit = md(curLagnaSay - 90);
    const decV = Math.asin(Math.sin(vit * d2r) * Math.sin(epsDeg * d2r)) / d2r;
    drkSigned = phiDeg - decV;                                  // signed! preserves North/South nati direction
    drg = sdiffDeg(curSunSay, vit);                             // horizontal parallax arc along ecliptic
    lamG = 4 * Math.sin(drg * d2r) * Math.cos(drkSigned * d2r); // ghatis of lambana (SS 5.7)
    natiK = 49 * Math.sin(drkSigned * d2r);                     // arcmin of latitudinal parallax (SS 5.10-11)
    dtDays += -lamG / 60;
  }

  // Check horizon at madhya-grahana (mid-eclipse) as well if dtDays shifted
  if (typeof ms0 === 'number' && Number.isFinite(ms0) && typeof lonDeg === 'number' && Number.isFinite(lonDeg) && DU && typeof DU.altAz === 'function') {
    const tMid = daysOfT(fromMs(ms0 + dtDays * 86400000));
    const hz = DU.altAz(tMid, phiDeg, lonDeg, md(curSunSay - curAyan), 0);
    sunAltDeg = hz.altitude;
    sunAboveHorizon = sunAboveHorizon || hz.altitude > 0;
  } else {
    const dL = md(curLagnaSay - curSunSay);
    sunAboveHorizon = sunAboveHorizon || (dL > 0 && dL < 180);
  }

  const amBdeg = curMoonLat - natiK / 60;
  const amBK = Math.abs(amBdeg) * 60;
  const sepLonK = Math.abs(sdiffDeg(curMoonSay, curSunSay)) * 60;
  const g = M0 - amBK;
  const ang = 12 * g / Ds;
  const overlapLocally = amBK < M0 && sepLonK < 60;
  const visibleLocally = Boolean(sunAboveHorizon && overlapLocally);
  const st = visibleLocally ? 60 / dv * Math.sqrt(M0 * M0 - amBK * amBK) : 0;
  const mr = visibleLocally && M1 > amBK ? 60 / dv * Math.sqrt(M1 * M1 - amBK * amBK) : 0;

  return {
    isEclipse: visibleLocally,
    visibleLocally,
    isGlobalEclipse,
    sunAboveHorizon,
    sunAltDeg,
    type: visibleLocally ? (ang >= 12 ? 'खग्रास' : 'खण्डग्रास') : 'न दृश्यते',
    magnitude: visibleLocally ? Math.max(0, g / Ds) : 0,
    grasaAngula: visibleLocally ? Math.max(0, ang) : 0,
    sthiti: st,
    marda: mr,
    lambanaGhati: lamG,
    natiArcmin: natiK,
    natiKala: natiK,
    amBdeg,
    apparentLat: amBdeg,
    apparentMoon: md(curMoonSay - curAyan),
    vit,
    drkSigned,
    Ds, Dm, M0, M1,
  };
}
const AM = {
  at: amAt, sunPair, drikShape, lunarEclipse, solarEclipse,
  get bija() { return ENGINE; },   // the machine's bīja numbers are the engine's record now (bija-samskara.patra)
  allT: (T) => amAt(toMs(T)), Tdyn: (ms) => fromMs(ms), dT: () => 0, dTms: () => 0,
  jya: (sp) => Number(jya(BigInt(Math.round(sp)))) / Number(S), mean: (T, k) => Number(madh(BigInt(Math.round(T)), GR[k] ? GR[k].B : 0n)),
  engine: ENGINE, N: Number(N), NB: N,
};

module.exports = { ZI, AM, ENGINE };
if (typeof window !== 'undefined') { window.ZI = ZI; window.AM = AM; window.ZICompat = module.exports; }
