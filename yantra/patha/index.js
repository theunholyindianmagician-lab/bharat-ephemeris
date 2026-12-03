'use strict';
/**
 * shastra-patha/index.js — शास्त्र-पाठ टियर (the text tier)
 * ==========================================================
 * The Sūrya-Siddhānta, chapters 1–14, by the text's own arithmetic: its 24 R-sines on R = 3438 with the text's linear
 * interpolation (2.17-2.33), the greatest declination's R-sine 1397 (2.28), its integers decoded from the verse words
 * (corpus/surya-siddhanta/numbers.json — every bhūtasaṅkhyā word, with the edition's misprints quarantined in `forbidden`),
 * exact BigInt / rational arithmetic on the spanda lattice. No spherical trigonometry on the text path; no modern
 * ephemeris, no ΔT table, no IERS product, no foreign series — kala-dvara.test.js [FRAME] gates this at test time.
 *
 * Vendored 2026-10-20 from the same author's bharat-ephemeris-offline (its pure text tier only — nothing from its
 * dṛk / measured / fitted layers). Tests travel with the files: `node --test shastra-patha/*.test.js`.
 *
 *   sphuta.js            SS 1-3   true Sun and Moon, the sine table, the ayanāṃśa libration (3.9-3.12)
 *   ss-graha.js          SS 1-2,7 the five tārāgrahas: the four-step (2.43-2.45), conjunctions (ch.7)
 *   ss-udaya.js          SS 2-3,9 rising times, lagna, cara, kālāṃśa, dṛkkarma (3.42-3.50, 7.8-7.10, 9.5)
 *   ss-chaya.js          SS 3     tripraśna: the shadow chain (direction, place, time)
 *   ss-grahana.js        SS 4-6   lunar and solar eclipses with the text's lambana / nati (5.1-5.17), valana (4.24-4.25)
 *   ss-parilekha.js      SS 6     the eclipse drawing (parilekha)
 *   ss-drishya.js        SS 9-10  heliacal rising and setting, the Moon's horns (śṛṅgonnati)
 *   ss-chakra.js         SS 1-2,4,7 the cycles of the yutis and the pāta-gates (eclipses, transits), from the integers [discovery 2026-10-28]
 *   ss-ahargana.js       SS 1     ahargaṇa from the verse rule (1.48-1.53), SS 12.78-12.79
 *   ss-kalpa.js          SS 1     cosmic time, kalpa, sṛṣṭi, the Kali day-count (1.11-1.24, 1.45-1.47)
 *   dhruva.js            SS 12-13 the celestial pole and the sphere (12.72-12.73, 13.4), obliquity 1397/3438
 *   panchanga.js         SS 2,14  tithi, nakṣatra, yoga, karaṇa, vāra; sunrise on the turn; lagna by 3.42
 *   utsava.js            SS 14    the parts of the year, festivals (festival rules are marked [unverified])
 *   spanda-ganita.js              the exact lattice, Mādhava's sine on R = 3437′44″48‴ (kaṭapayādi-decoded coefficients)
 *   kala-dvara.js        SS 1     the door between civil count and the star-wheel (1.34, 1.39); the calendar ↔ day number
 *   katapayadi.js                 the kaṭapayādi cipher (Sadratnamālā rule) and Āryabhaṭa's letter-numerals
 *   parahita-madhyama.js          Āryabhaṭīya Gītikā 3 integers, Śakābda-saṃskāra, Parameśvara's fractions (Jyotirmīmāṃsā)
 *   candravakya.js                the 248 candravākyas regenerated from the canon's own integers (Vararuci / Mādhava)
 *   gurutva-sarani.js             the owner's gravity from the text's seeds, bīja on the starting states, tabulated (1850–2150)
 *   udaya-bija.js                 the frame: the text's ε, ayanāṃśa and star-rotation with measured bīja → lagna, sunrise
 */

const Sphuta = require('./sphuta.js');
const SSGraha = require('./ss-graha.js');
const SSUdaya = require('./ss-udaya.js');
const SSChaya = require('./ss-chaya.js');
const SSGrahana = require('./ss-grahana.js');
const SSParilekha = require('./ss-parilekha.js');
const SSDrishya = require('./ss-drishya.js');
const SSChakra = require('./ss-chakra.js');
const SSAhargana = require('./ss-ahargana.js');
const SSKalpa = require('./ss-kalpa.js');
const Dhruva = require('./dhruva.js');
const Panchanga = require('./panchanga.js');
const Utsava = require('./utsava.js');
const SpandaGanita = require('./spanda-ganita.js');
const KalaDvara = require('./kala-dvara.js');
const Katapayadi = require('./katapayadi.js');
const ParahitaMadhyama = require('./parahita-madhyama.js');
const Candravakya = require('./candravakya.js');
const Gurutva = require('./gurutva-sarani.js');
const Udaya = require('../udaya-bija.js');
const num = (x) => (typeof x === 'bigint' ? Number(x) : (x && x.toNumber ? x.toNumber() : Number(x)));
/** The Sun for the frame's sunrise: the gurutva-sāraṇī inside its window, the text outside it. */
const dhruva = (t) => require('../ss8-dhruva.js').dhruvaDeg(t);   // the gurutva-sāraṇī is in the measured frame; served with the SS 8 zero (D21) by this rotation
const sunForUdaya = (t) => { const g = Gurutva.grahasAt(t); return g ? { lam: ((g.surya.lam + dhruva(t)) % 360 + 360) % 360, beta: g.surya.beta } : { lam: Sphuta.sphutaAtDays(t).sun, beta: 0 }; };
/** Lagna and madhya-lagna (nirayaṇa) at a civil ahargaṇa, on the udaya-bīja frame (the text's ε, ayanāṃśa and star-rotation
 *  with measured bīja). The text's own lagna by rising times is SSUdaya.lagna. */
function lagna(ahargana, lat, lonEast) { return Udaya.lagna(num(ahargana), lat, lonEast); }
/** Sunrise and sunset (civil ahargaṇa) of the civil day starting at local midnight `dayStart`; convention 'text' (the Sun's
 *  centre on the true horizon) or 'refracted' (upper limb, 34′ refraction). */
function sunRiseSet(dayStart, lat, lonEast, convention = 'text') { return Udaya.sunRiseSet(num(dayStart), lat, lonEast, sunForUdaya, convention); }

/**
 * The nine grahas at a civil ahargaṇa (days since Laṅkā midnight at the Kali start).
 * tier 'gurutva' (default): the owner's gravity integrated from the text's seeds with the bīja of the starting states (the
 *   gurutva-sāraṇī, 1850–2150); outside that window the text answers, marked `tier: 'text'`.
 * tier 'text': the Sūrya-Siddhānta as written (Sphuta, SSGraha).
 * Each graha: { lam, beta } in degrees (nirayaṇa, Citrā-pakṣa; β null where the text tier gives none).
 */
function grahas(ahargana, opts = {}) {
  const t = typeof ahargana === 'bigint' ? Number(ahargana) : (ahargana && ahargana.toNumber ? ahargana.toNumber() : Number(ahargana));
  if (opts.tier !== 'text') { const g = Gurutva.grahasAt(t); if (g) { const dh = dhruva(t), out = {}; for (const k of Object.keys(g)) out[k] = g[k] && typeof g[k].lam === 'number' ? { ...g[k], lam: ((g[k].lam + dh) % 360 + 360) % 360 } : g[k]; return { tier: 'gurutva', grahas: out, servedZero: 'SS 8 Citrā (D21)' }; } }
  const s = Sphuta.sphutaAtDays(t), p = SSGraha.truePlaces(t), m = { mangala: 'mars', budha: 'mercury', guru: 'jupiter', shukra: 'venus', shani: 'saturn' };
  const g = { surya: { lam: s.sun, beta: 0 }, candra: { lam: s.moon, beta: null }, rahu: { lam: s.rahu, beta: 0 }, ketu: { lam: s.ketu, beta: 0 } };
  for (const [k, e] of Object.entries(m)) g[k] = { lam: p[e].longitude, beta: null };
  return { tier: 'text', grahas: g };
}

module.exports = Object.freeze({
  Sphuta,
  SSGraha,
  SSUdaya,
  SSChaya,
  SSGrahana,
  SSParilekha,
  SSDrishya,
  SSChakra,
  SSAhargana,
  SSKalpa,
  Dhruva,
  Panchanga,
  Utsava,
  utsava: Utsava,
  SpandaGanita,
  KalaDvara,
  Katapayadi,
  katapayadi: Katapayadi,
  ParahitaMadhyama,
  Candravakya,
  Gurutva,
  Tiers: require('./tiers.js'),
  tiers: require('./tiers.js'),
  Aryabhatiya: require('./aryabhatiya.js'),
  aryabhatiya: require('./aryabhatiya.js'),
  JyaSukshma: require('./jya-sukshma.js'),
  jyaSukshma: require('./jya-sukshma.js'),
  SSYuti: require('./ss-yuti.js'),
  ssYuti: require('./ss-yuti.js'),
  SSPata: require('./ss-pata.js'),
  ssPata: require('./ss-pata.js'),
  VaidikaPanchanga: require('./vaidika-panchanga.js'),
  vaidikaPanchanga: require('./vaidika-panchanga.js'),
  Samvatsara: require('./samvatsara.js'),
  samvatsara: require('./samvatsara.js'),
  grahas,
  Udaya,
  lagna,
  sunRiseSet,
  PROVENANCE: Object.freeze({
    tier: 'śāstra-pāṭha (text) for every module above; grahas() serves the gurutva-sāraṇī by default (the owner\'s gravity from the text\'s seeds, 1850–2150)',
    source: 'Sūrya-Siddhānta (verse words → corpus/surya-siddhanta/numbers.json), Āryabhaṭīya Gītikā 3, Jyotirmīmāṃsā, Tantrasaṅgraha (Mādhava sine)',
    foreignInputs: 'text modules: none — gated by kala-dvara.test.js [FRAME]; gurutva-sāraṇī: the owner\'s force law and its borrowed constants, the civil-day lag record (see gurutva-sarani.js PROVENANCE)',
    vendoredFrom: 'bharat-ephemeris-offline text tier, 2026-10-20',
  }),
});
