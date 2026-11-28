'use strict';
/**
 * प्रमाण: गणित (the engine's one API; every class is on the module it names)
 * yantra/index.js — the one engine (एक-यन्त्र): the Sūrya-Siddhānta pūrṇāṅka engine on the spanda lattice N = 30⁸ (owner D1/D1a/D1c),
 * its text tier (./patha: the Sūrya-Siddhānta and the ancestors by their own arithmetic), the bīja tier (bija-samskara: the text carried to
 * the sky by the measured bīja), the closed system of the text's integers (bandha-tantra), the Rāhu–Ketu crossing tracks, the udaya-bīja
 * frame, the five limbs of time, the bhāvas, the vargas and the daśās.
 *
 * Every module here is pure: no foreign ephemeris, no modern table, no file system beyond its own records (./*.json). Comparison with
 * NASA lives in ../tulana and never enters here; the owner's force law lives in ../gurutva; the scripts that write the records in ../tantra.
 * Pramāṇa classes are on every module header: पाठ · गणित · भारतीय-रूप·पुनर्मापित · भारतीय-सदृश · दृक् · आधुनिक · स्वामी-परम्परा · दर्शन.
 */
const spandaLattice = require('./spanda-lattice');
const kalaChakra = require('./kala-chakra-cosmic');
const purnankaGraha = require('./purnanka-graha-engine');
const purnankaPanchanga = require('./purnanka-panchanga');
const paramparikGanita = require('./paramparik-ganita');
const vedicSiddhanta = require('./vedic-siddhanta-engine');
const parasharaHoraVargas = require('./parashara-hora-vargas');
const parasharaDashaEngine = require('./parashara-dasha-engine');
const bhriguChakraSamhita = require('./bhrigu-chakra-samhita');
const purnankaGocharTransits = require('./purnanka-gochar-transits');
const purnankaBhavaGuna = require('./purnanka-bhava-guna-engine');
const purnankaCosmicConstants = require('./purnanka-cosmic-constants');
const purnankaSiddhantaAdvanced = require('./purnanka-siddhanta-advanced');
const purnankaParasharaAdvanced = require('./purnanka-parashara-advanced');
const omniCosmicOrchestrator = require('./omni-cosmic-orchestrator');
const shastraPatha = require('./patha');
const udayaBija = require('./udaya-bija');
const bijaSamskara = require('./bija-samskara');
const bandhaTantra = require('./purnanka-bandha-tantra');
const rahuKetuSandhi = require('./rahu-ketu-sandhi');
const drkLambana = require('./drk-lambana.js');
const drkUdaya = require('./drk-udaya.js');
const drkGrahana = require('./drk-grahana.js');
const meridian = require('./meridian');
const parasharaShadbalaBphs27 = require('./parashara-shadbala');

module.exports = {
  // 1. the spanda lattice: N = 30⁸ a turn; the pure turn clock (D1c); exact rationals
  ...spandaLattice,
  // 2. kāla-cakra: the Sūrya-Siddhānta's time ladder, spanda to kalpa (SS 1.11-1.23)
  ...kalaChakra,
  // 3. pūrṇāṅka graha: the text's planets by its own four operations, on the lattice; the patha tier (asakṛt, bandha)
  ...purnankaGraha,
  // 4. pañcāṅga: tithi, nakṣatra, yoga, karaṇa, vāra on the lattice
  ...purnankaPanchanga,
  // 5. paramparik gaṇita: the traditional arithmetic (no foreign coordinates, no Julian days)
  ...paramparikGanita,
  // 6. vedic-siddhanta: tripraśna — śaṅku, palabhā, cara, dinamāna, deśāntara
  ...vedicSiddhanta,
  // 7. the vargas (BPHS ṣoḍaśavarga, D1–D60, D150) — hora
  ...parasharaHoraVargas,
  // 8. the daśās (Viṃśottarī to the spanda, Aṣṭottarī, Yoginī), special lagnas, upagrahas — hora
  ...parasharaDashaEngine,
  // 9. Bhṛgu cakra paddhati — hora
  ...bhriguChakraSamhita,
  // 10. gocāra: transits, vedha, sāḍe-sātī, kakṣyā, navatārā — hora
  ...purnankaGocharTransits,
  // 11. the 12 bhāvas (Śrīpati cusps, sandhis, chalita) and the three guṇas
  ...purnankaBhavaGuna,
  // 12. the exact constants the lattice arithmetic needs (π, √3 as rationals)
  ...purnankaCosmicConstants,
  // 13. advanced Sūrya-Siddhānta: ayanāṃśa, eclipses, pāta, udayāsta, yogatārās, saṅkrānti
  ...purnankaSiddhantaAdvanced,
  // 14. advanced Parāśara and Jaimini: aṣṭakavarga, ārūḍha, cara-kārakas, ṣaḍbala — hora (D11: never a prediction of life or death)
  ...purnankaParasharaAdvanced,
  // 15. the orchestrator: one instant → every served quantity (evaluateOmniCosmicSystem)
  ...omniCosmicOrchestrator,
  // the text tier — Sūrya-Siddhānta chapters 1–14, Āryabhaṭīya, Jyotirmīmāṃsā, candravākyas, the paramparā records, utsava (D16), muhūrta
  shastraPatha,
  // the bīja tier and its frame; the Rāhu–Ketu crossing tracks (served since 2026-10-29); the closed system of the text's integers
  rahuKetuSandhi,
  // the graha from the surface of the Earth (SS 5 lambana/nati; the Moon up to a degree)
  drkLambana,
  // the gnomon's shadow, apparent solar time, rising and setting seen from the place (SS 3, 2.46, 7.8–10)
  drkUdaya,
  // the eclipses as the sky shows them, on the owner's Drk-Siddhanta series (DK-3), with what the place sees
  drkGrahana,
  bijaSamskara,
  udayaBija,
  bandhaTantra,
  meridian,
  daysOfJd: meridian.daysOfJd,
  jdOfDays: meridian.jdOfDays,
  indiaHistoricalTz: meridian.indiaHistoricalTz,
  indiaHistoricalTzInfo: meridian.indiaHistoricalTzInfo,
  katapayadi: shastraPatha.katapayadi,
  parasharaShadbalaBphs27,
};
