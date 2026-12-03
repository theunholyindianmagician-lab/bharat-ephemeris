'use strict';
/**
 * प्रमाण: पाठ BPHS ch. 27 (ṣaḍbala) · गणित
 * parashara-shadbala.js — षड्बल, Bṛhat-Parāśara-Horā-Śāstra adhyāya 27, by the text's own rules
 *
 *   27.1–27.6    sthāna-bala: ucca (graded from the exaltation point, ÷3), saptavargaja (mūlatrikoṇa 45, sva 30, adhimitra 22½,
 *                mitra 15, sama 7½, śatru 3¾, adhiśatru 1⅞ over D1, D2, D3, D7, D9, D12, D30), ojayugma (15 in rāśi, 15 in
 *                navāṃśa: Candra and Śukra in even signs, the rest in odd), kendrādi (60/30/15), drekkāṇa (15: male/female/neuter)
 *   27.7         dig-bala: the planet less the weak bhāva-madhya (4th for Sūrya/Maṅgala, 7th for Guru/Budha, lagna for Śani,
 *                10th for Candra/Śukra), folded past six signs, ÷3
 *   27.8–27.17   kāla-bala: natonnata (Budha always 60; Candra/Maṅgala/Śani by the nata, Sūrya/Guru/Śukra by the unnata),
 *                pakṣa (the Moon's elongation ÷3 for benefics, 60 − that for malefics; the Moon's doubled), tribhāga
 *                (Guru always 60; day Budha/Sūrya/Śani, night Candra/Śukra/Maṅgala), abda 15 / māsa 30 / vāra 45 / horā 60
 *                (the year and month lords by SS 1.51–1.52 from the ahargaṇa), āyana (declination against 24°, the Sun's doubled)
 *   27.18–27.25  ceṣṭā-bala: the Sun's is its āyana-bala, the Moon's its pakṣa-bala; a tārāgraha's from the ceṣṭā-kendra
 *                (śīghrocca − (madhya + mandaspaṣṭa)/2, folded past 180°) ÷3
 *   27.26        naisargika: 60, 51 3/7, 42 6/7, 34 2/7, 25 5/7, 17 1/7, 8 4/7 (Sūrya, Candra, Śukra, Guru, Budha, Maṅgala, Śani)
 *   27.27–27.28  dṛg-bala: (Σ śubha-dṛṣṭi − Σ pāpa-dṛṣṭi) ÷ 4, the dṛṣṭi graded by BPHS 26.2–26.8 with the special aspects
 *   27.29        required rūpas: Sūrya 6½, Candra 6, Maṅgala 5, Budha 7, Guru 6½, Śukra 5½, Śani 5
 *   Yuddha-bala (27.19) is reported as 0 unless a graha-yuddha record is given (SS 7.18–7.23 decides the war; the text's
 *   bala-difference rule then applies); Rāhu and Ketu have no ṣaḍbala in the text.
 *
 * Inputs are the engine's own numbers: nirayaṇa longitudes, the SS mean / mandaspaṣṭa / śīghrocca, the SS obliquity 24°
 * (R-sine 1397/3438, SS 2.28) for the declination, the ahargaṇa for the year/month/weekday lords, and the lagna / bhāva-madhyas.
 * Keys are Sanskrit (surya, chandra, mangala, budha, guru, shukra, shani); an English-keyed map is accepted and translated.
 */

const KEYS = ['surya', 'chandra', 'mangala', 'budha', 'guru', 'shukra', 'shani'];
const EN2SA = { sun: 'surya', moon: 'chandra', mars: 'mangala', mercury: 'budha', jupiter: 'guru', venus: 'shukra', saturn: 'shani',
  Sun: 'surya', Moon: 'chandra', Mars: 'mangala', Mercury: 'budha', Jupiter: 'guru', Venus: 'shukra', Saturn: 'shani' };
const SA2EN_LORD = { surya: 'Sun', chandra: 'Moon', mangala: 'Mars', budha: 'Mercury', guru: 'Jupiter', shukra: 'Venus', shani: 'Saturn' };

const mod360 = (x) => ((x % 360) + 360) % 360;
const DEG = Math.PI / 180;

// ── BPHS 3 / 27 tables ────────────────────────────────────────────────────────────────────────────────────────
// exaltation point (ucca) and the deep fall 180° away (BPHS 3.49–50)
const UCCA_DEG = { surya: 10, chandra: 33, mangala: 298, budha: 165, guru: 95, shukra: 357, shani: 200 };
// own signs and mūlatrikoṇa spans (BPHS 3.51–54; mūlatrikoṇa degrees per the tradition that follows the text)
const OWN = { surya: [4], chandra: [3], mangala: [0, 7], budha: [2, 5], guru: [8, 11], shukra: [1, 6], shani: [9, 10] };
const MULATRIKONA = { surya: [4, 0, 20], chandra: [1, 3, 30], mangala: [0, 0, 12], budha: [5, 15, 20], guru: [8, 0, 10], shukra: [6, 0, 15], shani: [10, 0, 20] };
// naisargika maitrī (BPHS 3.55–60): friends / enemies; the rest neutral
const FRIENDS = { surya: ['chandra', 'mangala', 'guru'], chandra: ['surya', 'budha'], mangala: ['surya', 'chandra', 'guru'], budha: ['surya', 'shukra'],
  guru: ['surya', 'chandra', 'mangala'], shukra: ['budha', 'shani'], shani: ['budha', 'shukra'] };
const ENEMIES = { surya: ['shukra', 'shani'], chandra: [], mangala: ['budha'], budha: ['chandra'], guru: ['budha', 'shukra'], shukra: ['surya', 'chandra'], shani: ['surya', 'chandra', 'mangala'] };
const RASHI_LORD = ['mangala', 'shukra', 'budha', 'chandra', 'surya', 'budha', 'shukra', 'mangala', 'guru', 'shani', 'shani', 'guru'];
const NAISARGIKA = { surya: 60, chandra: 360 / 7, shukra: 300 / 7, guru: 240 / 7, budha: 180 / 7, mangala: 120 / 7, shani: 60 / 7 };
const REQUIRED_RUPA = { surya: 6.5, chandra: 6, mangala: 5, budha: 7, guru: 6.5, shukra: 5.5, shani: 5 };
const MALE = ['surya', 'mangala', 'guru'], FEMALE = ['chandra', 'shukra'];
const VARA_ORDER = ['surya', 'chandra', 'mangala', 'budha', 'guru', 'shukra', 'shani'];

// ── helpers ───────────────────────────────────────────────────────────────────────────────────────────────────
function toSa(map) {
  const out = {};
  for (const [k, v] of Object.entries(map || {})) { const s = EN2SA[k] || k; if (KEYS.includes(s)) out[s] = v; }
  return out;
}
function tatkalika(a, b, lon) {               // BPHS 3.61: 2,3,4,10,11,12 from each other → temporary friends
  const h = Math.floor(mod360(lon[b] - lon[a]) / 30) + 1;
  return [2, 3, 4, 10, 11, 12].includes(h) ? 'mitra' : 'shatru';
}
function naisargika(a, b) { return FRIENDS[a].includes(b) ? 'mitra' : ENEMIES[a].includes(b) ? 'shatru' : 'sama'; }
function pancadha(a, b, lon) {                // BPHS 3.63–64: the compound relationship
  if (a === b) return 'sva';
  const n = naisargika(a, b), t = tatkalika(a, b, lon);
  if (n === 'mitra' && t === 'mitra') return 'adhimitra';
  if (n === 'shatru' && t === 'shatru') return 'adhishatru';
  if (n === 'sama') return t;
  return 'sama';                               // mitra+śatru or śatru+mitra → sama
}
const SAPTAVARGAJA_VIRUPA = { mulatrikona: 45, sva: 30, adhimitra: 22.5, mitra: 15, sama: 7.5, shatru: 3.75, adhishatru: 1.875 };

/** SS 2.28 / 2.58: declination of a body from its sāyana longitude and latitude, with the text's 24° (R-sine 1397 on 3438). */
function krantiDeg(sayanaLon, vikshepaArcmin) {
  const sinK = Math.sin(sayanaLon * DEG) * 1397 / 3438;
  return Math.asin(Math.max(-1, Math.min(1, sinK))) / DEG + (vikshepaArcmin || 0) / 60;   // 2.58: latitude added by sense
}

/** BPHS 26.2–26.8: the dṛṣṭi (in virūpas) of graha `from` on a point `d` degrees ahead of it. */
function drishtiVirupa(from, d) {
  d = mod360(d);
  let v = 0;
  if (d >= 30 && d < 60) v = (d - 30) / 2;
  else if (d >= 60 && d < 90) v = (d - 60) + 15;
  else if (d >= 90 && d < 120) v = (120 - d) / 2 + 30;
  else if (d >= 120 && d < 150) v = 150 - d;
  else if (d >= 150 && d < 180) v = (d - 150) * 2;
  else if (d >= 180 && d < 300) v = (300 - d) / 2;
  // 26.7–26.8: Śani full at 3rd/10th, Maṅgala at 4th/8th, Guru at 5th/9th
  if (from === 'shani' && ((d >= 60 && d < 90) || (d >= 270 && d < 300))) v += 45;
  if (from === 'mangala' && ((d >= 90 && d < 120) || (d >= 210 && d < 240))) v += 15;
  if (from === 'guru' && ((d >= 120 && d < 150) || (d >= 240 && d < 270))) v += 30;
  return Math.min(60, Math.max(0, v));
}

/**
 * computeShadbalaBPHS27(input)
 * input: {
 *   grahas: { surya|sun: { lon (nirayaṇa deg), mean (deg), mandaspashta (deg), sighrocca (deg), vikshepaArcmin, isRetrograde }, … },
 *   lagnaDeg, bhavaMadhya: { 1: deg, 4: deg, 7: deg, 10: deg }   (defaults: 7 = lagna+180, 4 = madhyaLagna+180),
 *   madhyaLagnaDeg, ayanamshaDeg, ahargana (BigInt|number), ishtakalaGhati, dinamanaGhati (default 30), isDay,
 *   vargas: { surya: { d1:{rashiIndex}, d2, d3, d7, d9, d12, d30 }, … }  (from parashara-hora-vargas evaluateShodashavargas),
 *   yuddha: [ { graha1, graha2, victor } ]  (optional, SS 7.18–7.23)
 * }
 */
function computeShadbalaBPHS27(input) {
  const G = toSa(input.grahas);
  const lon = {}; for (const k of KEYS) lon[k] = mod360(G[k] ? Number(G[k].lon) : 0);
  const lagna = mod360(Number(input.lagnaDeg || 0));
  const madhyaLagna = input.madhyaLagnaDeg !== undefined ? mod360(Number(input.madhyaLagnaDeg)) : mod360(lagna + 270);
  const bm = Object.assign({ 1: lagna, 10: madhyaLagna, 7: mod360(lagna + 180), 4: mod360(madhyaLagna + 180) }, input.bhavaMadhya || {});
  const ayan = Number(input.ayanamshaDeg || 0);
  const A = BigInt(Math.floor(Number(input.ahargana !== undefined ? input.ahargana : 0)));
  const ghati = Number(input.ishtakalaGhati !== undefined ? input.ishtakalaGhati : 15);
  const dinamana = Number(input.dinamanaGhati !== undefined ? input.dinamanaGhati : 30);
  const isDay = input.isDay !== undefined ? !!input.isDay : ghati < dinamana;
  const V = toSa(input.vargas || {});
  const elong = mod360(lon.chandra - lon.surya);                      // the Moon's elongation
  const pakshaArc = elong > 180 ? 360 - elong : elong;                // 27.10
  const waxing = elong < 180;
  const benefic = { guru: true, shukra: true, budha: true, chandra: waxing, surya: false, mangala: false, shani: false };

  // year, month, weekday, horā lords — SS 1.51–1.52 (a year of 360 civil days carries the lord 3 steps, a month of 30 two), Kali day 0 = Friday
  const varshaLord = VARA_ORDER[Number((5n + 3n * (A / 360n)) % 7n)];
  const masaLord = VARA_ORDER[Number((5n + 3n * (A / 360n) + 2n * ((A % 360n) / 30n)) % 7n)];
  const varaLord = VARA_ORDER[Number((A + 5n) % 7n)];
  const horaIndex = Math.floor(ghati / 2.5);                          // 2½ ghaṭī a horā from sunrise
  const horaLord = VARA_ORDER[(VARA_ORDER.indexOf(varaLord) + 5 * horaIndex) % 7];   // each horā the sixth lord on (Sūrya→Śukra→Budha→Candra→Śani→Guru→Maṅgala)
  // nata: ghaṭīs from the nearer of midday and midnight (midday = half the dinamāna after sunrise)
  const noon = dinamana / 2, midnight = dinamana + (60 - dinamana) / 2;
  const natNoon = Math.min(Math.abs(ghati - noon), 60 - Math.abs(ghati - noon));
  const natMid = Math.min(Math.abs(ghati - midnight), 60 - Math.abs(ghati - midnight));
  const nata = Math.min(natNoon, natMid);                             // 0 … 30
  const nearNoon = natNoon <= natMid;

  const out = {};
  for (const k of KEYS) {
    const g = G[k] || {};
    const L = lon[k];
    const house = (Math.floor(L / 30) - Math.floor(lagna / 30) + 12) % 12 + 1;
    // ── 27.1–27.6 sthāna ──
    let d = Math.abs(L - UCCA_DEG[k]); if (d > 180) d = 360 - d;
    const ucca = (180 - d) / 3;                                        // 60 at the ucca point, 0 at the nīca point
    let saptavargaja = 0; const sv = V[k] || {};
    for (const dv of ['d1', 'd2', 'd3', 'd7', 'd9', 'd12', 'd30']) {
      const r = sv[dv] && sv[dv].rashiIndex !== undefined ? sv[dv].rashiIndex : (dv === 'd1' ? Math.floor(L / 30) : null);
      if (r === null) continue;
      const lord = RASHI_LORD[r];
      let rel;
      if (lord === k) {
        const mt = MULATRIKONA[k];
        rel = (dv === 'd1' && r === mt[0] && (L % 30) >= mt[1] && (L % 30) < mt[2]) ? 'mulatrikona' : 'sva';
      } else rel = pancadha(k, lord, lon);
      saptavargaja += SAPTAVARGAJA_VIRUPA[rel];
    }
    const rasiOdd = Math.floor(L / 30) % 2 === 0;
    const navIdx = sv.d9 && sv.d9.rashiIndex !== undefined ? sv.d9.rashiIndex : (Math.floor(L / 30) * 9 + Math.floor((L % 30) * 9 / 30)) % 12;
    const navOdd = navIdx % 2 === 0;
    const wantsEven = (k === 'chandra' || k === 'shukra');
    const ojayugma = ((wantsEven ? !rasiOdd : rasiOdd) ? 15 : 0) + ((wantsEven ? !navOdd : navOdd) ? 15 : 0);   // 27.5
    const kendradi = [1, 4, 7, 10].includes(house) ? 60 : [2, 5, 8, 11].includes(house) ? 30 : 15;
    const drek = Math.floor((L % 30) / 10);                            // 0,1,2
    const drekkana = (MALE.includes(k) && drek === 0) || (FEMALE.includes(k) && drek === 1) || (!MALE.includes(k) && !FEMALE.includes(k) && drek === 2) ? 15 : 0;
    const sthana = ucca + saptavargaja + ojayugma + kendradi + drekkana;
    // ── 27.7 dig ──
    const weak = (k === 'surya' || k === 'mangala') ? bm[4] : (k === 'guru' || k === 'budha') ? bm[7] : k === 'shani' ? bm[1] : bm[10];
    let dd = mod360(L - weak); if (dd > 180) dd = 360 - dd;
    const dig = dd / 3;
    // ── 27.8–27.17 kāla ──
    const natonnata = k === 'budha' ? 60 : (['chandra', 'mangala', 'shani'].includes(k) ? (nearNoon ? 2 * nata : 2 * (30 - nata)) : (nearNoon ? 2 * (30 - nata) : 2 * nata));
    let paksha = (k === 'chandra' || benefic[k]) ? pakshaArc / 3 : 60 - pakshaArc / 3; if (k === 'chandra') paksha *= 2;
    const third = Math.floor((isDay ? ghati : ghati - dinamana) / ((isDay ? dinamana : 60 - dinamana) / 3));
    const tribhaga = k === 'guru' ? 60 : (isDay ? ['budha', 'surya', 'shani'][Math.min(2, Math.max(0, third))] === k : ['chandra', 'shukra', 'mangala'][Math.min(2, Math.max(0, third))] === k) ? 60 : 0;
    const abdadi = (varshaLord === k ? 15 : 0) + (masaLord === k ? 30 : 0) + (varaLord === k ? 45 : 0) + (horaLord === k ? 60 : 0);
    const kr = krantiDeg(L + ayan, g.vikshepaArcmin);
    let ayana;
    if (k === 'budha') ayana = 30 + Math.abs(kr) / 24 * 30;
    else if (['chandra', 'shani'].includes(k)) ayana = 30 - kr / 24 * 30;
    else ayana = 30 + kr / 24 * 30;
    if (k === 'surya') ayana *= 2;
    ayana = Math.max(0, Math.min(60, ayana));
    const kala = natonnata + paksha + tribhaga + abdadi + ayana;
    // ── 27.18–27.25 ceṣṭā ──
    let cheshta;
    if (k === 'surya') cheshta = ayana;
    else if (k === 'chandra') cheshta = paksha;
    else {
      const mean = g.mean !== undefined ? Number(g.mean) : L, ms = g.mandaspashta !== undefined ? Number(g.mandaspashta) : L, su = g.sighrocca !== undefined ? Number(g.sighrocca) : lon.surya;
      let ck = mod360(su - mod360((mean + ms) / 2 + (Math.abs(mean - ms) > 180 ? 180 : 0)));
      if (ck > 180) ck = 360 - ck;
      cheshta = ck / 3;
    }
    // ── 27.26 naisargika, 27.27–27.28 dṛg ──
    const nais = NAISARGIKA[k];
    let drg = 0;
    for (const o of KEYS) { if (o === k) continue; const v = drishtiVirupa(o, L - lon[o]); drg += benefic[o] ? v : -v; }
    drg = drg / 4;
    // ── 27.19 yuddha (only when a war is given) ──
    let yuddha = 0;
    if (Array.isArray(input.yuddha)) for (const w of input.yuddha) { const a = EN2SA[w.graha1] || w.graha1, b = EN2SA[w.graha2] || w.graha2; if (a === k || b === k) yuddha = (EN2SA[w.victor] || w.victor) === k ? +15 : -15; }
    const total = sthana + dig + kala + cheshta + nais + drg + yuddha;
    const rupa = total / 60;
    out[k] = {
      graha: k, grahaEn: SA2EN_LORD[k],
      sthanaBalaVirupas: r2(sthana), sthana: { ucca: r2(ucca), saptavargaja: r2(saptavargaja), ojayugma, kendradi, drekkana },
      digBalaVirupas: r2(dig),
      kalaBalaVirupas: r2(kala), kala: { natonnata: r2(natonnata), paksha: r2(paksha), tribhaga, abdadi, ayana: r2(ayana), lords: { varsha: varshaLord, masa: masaLord, vara: varaLord, hora: horaLord } },
      chestaBalaVirupas: r2(cheshta),
      naisargikaBalaVirupas: r2(nais),
      drigBalaVirupas: r2(drg),
      yuddhaBalaVirupas: yuddha,
      totalVirupas: r2(total), totalRupas: r2(rupa),
      requiredRupas: REQUIRED_RUPA[k], isStrong: rupa >= REQUIRED_RUPA[k], strengthRatio: r2(rupa / REQUIRED_RUPA[k]),
      model: 'BPHS 27.1–27.29',
    };
  }
  return out;
}
function r2(x) { return Number(x.toFixed(2)); }

module.exports = { computeShadbalaBPHS27, drishtiVirupa, krantiDeg, UCCA_DEG, MULATRIKONA, NAISARGIKA, REQUIRED_RUPA, FRIENDS, ENEMIES, RASHI_LORD, VARA_ORDER, pancadha };
