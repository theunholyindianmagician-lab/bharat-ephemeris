'use strict';
/**
 * Surya-Siddhanta Purnanka Cosmic Engine
 * =====================================
 * Pure Integer & Exact Rational Micro-to-Macro Astronomical & Chronometrical Architecture.
 *
 * Spanda Lattice: N = 656,100,000,000 = 30^8 (2^8 * 3^8 * 5^8) spandas to the turn (D1/D1a); time is the turn (D1c)
 * Micro Time: 0.1313 microseconds (Spanda, of the turn) to Mahāyuga (4.32M yr) to Kalpa (4.32B yr) to Mahākalpa (311.04T yr).
 *
 * Fully deterministic, zero floating-point drift, closed-form bounded physical harmonics.
 */

const spandaLattice = require('./spanda-lattice');
const kalaChakra = require('./kala-chakra-cosmic');
const purnankaGraha = require('./purnanka-graha-engine');
const balaPhysics = require('./bala-physics');
const navagrahaMandala = require('./navagraha-mandala');
const purnankaPanchanga = require('./purnanka-panchanga');
const paramparikGanita = require('./paramparik-ganita');
const vedicSiddhanta = require('./vedic-siddhanta-engine');
const parasharaHoraVargas = require('./parashara-hora-vargas');
const parasharaDashaEngine = require('./parashara-dasha-engine');
const bhriguChakraSamhita = require('./bhrigu-chakra-samhita');
const purnankaNBodyEngine = require('./purnanka-nbody-engine');
const purnankaGocharTransits = require('./purnanka-gochar-transits');
const purnankaBhavaGuna = require('./purnanka-bhava-guna-engine');
const purnankaSriyantraResonances = require('./purnanka-sriyantra-resonances');
const purnankaCosmicConstants = require('./purnanka-cosmic-constants');
const purnankaSiddhantaAdvanced = require('./purnanka-siddhanta-advanced');
const purnankaParasharaAdvanced = require('./purnanka-parashara-advanced');
const omniCosmicOrchestrator = require('./omni-cosmic-orchestrator');
const purnankaDrikTier = require('./purnanka-drik-tier');
const purnankaBrahmandaExpansion = require('./purnanka-brahmanda-expansion');
const purnankaBrahmandaEggGeometry = require('./purnanka-brahmanda-egg-geometry');
const shastraPatha = require('./shastra-patha');
const udayaBija = require('./udaya-bija');
const bijaSamskara = require('./bija-samskara');
const bandhaTantra = require('./purnanka-bandha-tantra');
const rahuKetuSandhi = require('./rahu-ketu-sandhi');

module.exports = {
  // 1. Spanda Integer Lattice
  ...spandaLattice,

  // 2. Chronometry: Micro-time to Brahmā's Life
  ...kalaChakra,

  // 3. Pūrṇāṅka Planetary Kinematics & Resonances
  ...purnankaGraha,

  // 4. Astro-Physics: Gravitational Pull on Humans, Tides, Fusion Mass-Loss
  ...balaPhysics,

  // 5. Temple maṇḍala vāstu (śāstra) + the owner's period benchmark (PROVENANCE §3, physics)
  ...navagrahaMandala,

  // 6. Five Limbs of Time (Pañcāṅga) on Discrete Spanda Lattice
  ...purnankaPanchanga,

  // 7. Traditional Indian Siddhāntic Astronomy (No Foreign Lat/Lon or Julian Days)
  ...paramparikGanita,

  // 8. Paripūrṇa Vedic Siddhānta Engine (Tripraśna, Palabhā, Dinamāna, Saṅkalpa)
  ...vedicSiddhanta,

  // 9. Bṛhat Parāśara Horā Ṣoḍaśavargas (D1–D60), Complete 24 Vargas & Candra Kalā Nādī D150
  ...parasharaHoraVargas,

  // 10. Multi-Daśā Engine (Viṃśottarī to Spanda, Aṣṭottarī 108y, Yoginī 36y), Special Lagnas & Upagrahas
  ...parasharaDashaEngine,

  // 11. Bhṛgu Chakra Paddhati (BCP), Bhṛgu Bindu & Prāṇa-Zodiac Equivalence
  ...bhriguChakraSamhita,

  // 12. Integer Symplectic N-Body Gravitational Perturbation Engine
  ...purnankaNBodyEngine,

  // 13. Classical Gocāra (Transit) Engine (Veddha, Sāḍe Sātī, Kakṣyā, Navatārā, Candrabala)
  ...purnankaGocharTransits,

  // 14. 27 Nakṣatras, 12 Bhāvas (Cusps, Sandhis, Chalita) & 3 Guṇas (Sattva/Rajas/Tamas)
  ...purnankaBhavaGuna,

  // 15. Śrī Yantra Navagraha Resonance Geometry (4 Shiva, 5 Shakti, 108 Marmas, 36 Resonances)
  ...purnankaSriyantraResonances,

  // 16. The Sacred Trinity of Cosmic Constants (π, φ, √3, e, √2, 137) & 108x Audit Matrix
  ...purnankaCosmicConstants,

  // 17. Advanced Sūrya-Siddhānta (Ayanāṃśa, Eclipses, Pāta, Udayāsta, Yogotārās, Saṅkrānti)
  ...purnankaSiddhantaAdvanced,

  // 18. Advanced Parāśara & Jaimini (Ashtakavarga 337, Arudha Padas, Chara Karakas, Shadbala)
  ...purnankaParasharaAdvanced,

  // 19. Master Omni-Cosmic Orchestrator
  ...omniCosmicOrchestrator,

  // 20. Saṃskāra (fitted) tier — NOT śāstra: least-squares corrections fitted outside this repository. Referee only; never the default.
  ...purnankaDrikTier,
  purnankaDrikTier,

  // 23. Śāstra-pāṭha tier — Sūrya-Siddhānta chapters 1–14, Āryabhaṭīya, Jyotirmīmāṃsā, candravākyas, by the texts' own arithmetic
  shastraPatha,
  // the bīja tier (Vedic bīja-saṃskāra) and its frame (udaya-bīja: ε, ayanāṃśa, star-rotation; lagna; sunrise)
  rahuKetuSandhi,
  bijaSamskara,
  udayaBija,
  // the closed system of the text's integers: frame, motion, locks, pulse, Abhijit chain, ℤ/9, rings, axis (exact)
  bandhaTantra,

  // 21. Sovereign Brahmāṇḍa Space Expansion & Superluminal Metric Engine (v > c)
  ...purnankaBrahmandaExpansion,
  purnankaBrahmandaExpansion,

  // 22. Sovereign Cosmic Egg Architecture & Planetary Orbital Ovoids (अण्ड-ज्यामिति)
  ...purnankaBrahmandaEggGeometry,
  purnankaBrahmandaEggGeometry,
};
