# SANKALP.md — Bharat Ephemeris ka immutabook (append-only sealed decisions)
> Pattern: Body-Mind MACHINE `Sankalp.py`. Sirf user-sealed faisle yahan aate hain;
> koi AI/agent inhe badal nahin sakta — sirf user append/supersede kar sakta hai.
> Seal legend: (KOSH) granth-proven · (SIDDHA) machine-verified · (SHASTRA-SMRIT)
> textual-unverified · (MAAPIT) measured · (VYAKHYA) interpretive choice.

---

## BE-S01 · Honesty rule (सर्वोच्च व्रत)
- **Decision:** Har displayed number runtime par really computed hoga ya explicitly
  "illustrative" labelled. Koi fake verification stamp kabhi nahi.
- **Sealed:** 2026-08-17 (is session ke fix-pass mein enforce; library ke 136
  codeOutputs real-execution se regenerate) · **Seal:** SIDDHA

## BE-S02 · Default sidereal frame
- **Decision:** `effective_49` (Āryabhaṭa-zero 499 CE, effective 49.2001″/yr) —
  engine ka nija frame. Multi-school (spica_lahiri / kp / raman_spica /
  yukteshwar) = optional selector, error-fix NAHI.
- **Why:** Grahas natively nirayana; ayanāṃśa sirf lagna/panchang ke
  tropical↔sidereal bridge ke liye. π-rational parity ≠ sky-accuracy (owner
  correction, 2026-08-17). · **Seal:** SIDDHA + VYAKHYA (default choice)

## BE-S03 · Kernel tiers
- **Decision:** Tier-Pūrṇa-Svatantra (classical Sū.Si.) = default & product
  identity. Tier-Miśra-Kerala (Mādhava/Nīlakaṇṭha terms; Sun+Moon+bīja) =
  opt-in "Drik overlay" — Kerala school Sū.Si. ki apni lineage hai, isliye ye
  completion hai, contamination nahi. Planets ka Kerala tier PENDING declared.
- **Measured boundary (2026-08-17):** classical vs Drik-anchor 1993: lagna exact,
  Sun ≈4.8°, Moon ≈6.5° — envelope Sun<5° Moon<8° test-gated (triveni.test.js).
  Kerala periodic terms arcminute-scale; mean-element frame offsets alag issue.
- **Seal:** SIDDHA (terms) + KOSH (coefficients) + VYAKHYA (tier default)

## BE-S04 · Dual day-path (PathBhang)
- **Decision:** Sāvana (86,400s · 4.000s/श्वास) aur Nākṣatra (86,164.0905s ·
  3.9890783s/श्वास ≡ 1.0000000 kalā) dono hamesha saath report honge; chunaav
  likha jayega, chhupaya nahi. Sū.Si. apna paath 86,164.10120s bhi darj.
- **Seal:** SHASTRA-SMRIT (Sū.Si. 1.11-12) + SIDDHA

## BE-S05 · D=9 Natal-ID lattice
- **Decision:** cell = 729·सूर्य + 27·चन्द्र + लग्न (0-based nakshatra), 27³ =
  19,683; zones BINDU/FACE/EDGE/CORNER/DEEP by active axes; anchor (20,11,17)
  → 14894 DEEP (live-API-verified, Body-Mind MACHINE 2026-08-10).
- **Seal:** KOSH (kaal_complete / APEX v3 mirror)

## BE-S06 · Daśā-श्वास lattice
- **Decision:** 21,600 श्वास/दिन (15/min reference — BMM Sankalp S-02 se
  inherited, CO₂-economics validated) · वर्ष = 7,776,000 = 972×8000 · har
  Vimśottarī daśā ÷972 पूर्ण. 972-laya: 972|N·21600 ⟺ 9|N.
- **Seal:** SIDDHA + SHASTRA-SMRIT (HYP 2.4-5 / GS 5.88-90 ajapa 21,600)

## BE-S07 · Geodesy honesty
- **Decision:** sacredGeospatialBerryPhase ab L'Huilier se live computed
  (legacy 0.040479 rad = us triangle ka real excess tha — ab kabhi freeze
  nahi hoga). Berry-analogue γ=Ω/2 explicitly analogy-labelled.
- **Seal:** SIDDHA (Gauss-Bonnet holonomy)

## BE-S08 · Canonical regression anchors
- **Decision:** canonicalGrahaModel outputs frozen anchors se lock (kernel-
  regression.test.js + triveni.test.js). Sealed engine mein har badlav
  in anchors ko byte-identical chhodkar hi ho sakta hai.
- **Seal:** SIDDHA

## BE-S08b · Anchors evolve with the corrected text tier
- **Decision:** BE-S08 ke anchors 2026-10-08 ke text-tier correction ke saath
  naye freeze hue (commit 430dfec): math-core ka classical path ab sovereign
  engine hi hai (Laṅkā-midnight civil days, ΔT nahi, modern three-term Moon
  nahi). Naye anchors sphuta.js / ss-graha.js se derive kiye gaye aur 68905b9
  ke arithmetic (ΔT hata kar, epoch Laṅkā par) se independently cross-check:
  max |Δ| = 1.067e-6°. BE-S08 ka byte-identical niyam is badlav par supersede.
- **Sealed:** 2026-10-09, owner.
- **Seal:** SIDDHA

## BE-S14 · Gyān kā vikās (सर्वोपरि)
- **Decision (owner's words, 2026-10-09):** "SANKALP is to never deny evolution
  of knowledge and never restrict knowledge."
- Har seal knowledge ke saath badal sakta hai: naya entry likh kar, purana mitaye
  bina, aur badlav ka praman (measured cross-check) saath rakh kar.
- **Sealed:** 2026-10-09, owner.

## BE-S08c · Anchors on the text's 24 jyās
- **Decision:** 2026-10-27 owner ka formulary ("align 100% with this Shastra"):
  text tier ('ss') ab text ke apne 24 jyā par chalta hai (SS 2.17-2.22, 2.31-2.32,
  linear interpolation; har arc usi table se), Mādhava's sine ki jagah. BE-S08b
  ke anchors sirf sine ke badlav se hile; Rāhu/Ketu wahi. Naye anchors
  scripts/refreeze-text-tier.cjs se (sovereign modules withSine("table")) derive
  kiye gaye aur formulary ke apne engine (surya-siddhanta-purnanka-engine
  purnanka-graha-engine.js, exact rationals) se independently cross-check:
  max |Δ| = 4.93e-9°. BE-S08b ke (Mādhava's sine) anchors audit ke liye
  kernel-regression.test.js aur test-fixtures/engine-mode-regressions.json
  (classicalMadhava) me rakhe gaye. Paramparā tiers aur measured default
  Mādhava's sine par hi rahe — unke records (samskara.json, parampara-apply.json)
  wahin fit hue. BE-S08b ka text-tier part is badlav par supersede.
- **Sealed:** 2026-10-27, owner.
- **Seal:** SIDDHA

## BE-S08d · Anchors on the 30⁸ lattice (D1)
- **Decision:** 2026-10-29 owner D1/D1a/D1c/D1d (Saṅgraha decisions/DECISIONS.md; D18: "Haan, BE-S08d"):
  spanda-jāla N = 30⁸ = 656,100,000,000 spanda ek nākṣatra ahorātra (star-wheel ka ek turn, SS 1.11-1.12)
  mein; har kāla-gaṇanā turn ke spandoṁ mein (Design A, pure turn clock), aur ek sāvana din exact rational
  N × 1,582,237,828 ÷ 1,577,917,828 = 259,526,559,737,700,000,000/394,479,457 spanda. Positions mein N cancel
  hota hai; anchors sirf lattice ki rounding se hile: max |Δ| = 2.75e-11° (candra; surya 2.05e-12, mangala
  1.42e-12, budha 3.58e-12, guru 5.12e-13, shukra 1.59e-12, shani 2.27e-13, rahu/ketu 1.14e-13), seal ki seema
  |Δ| ≤ 1e-10°. Naye anchors scripts/refreeze-text-tier.cjs --sine table se derive kiye gaye aur formulary ke
  engine (surya-siddhanta-purnanka-engine e8e7c6a, purnanka-graha-engine.js, exact rationals) se independently
  cross-check: max |Δ| = 4.91e-9°. BE-S08c ke anchors audit ke liye kernel-regression.test.js (CANONICAL_ANCHORS
  ki tippaṇī) aur test-fixtures/engine-mode-regressions.json (classicalPreD1; wahan max |Δ| = 2.98e-11°) mein
  rakhe gaye. panchanga.test.js ka 68905b9 bit-identity fixture: Sun, Moon aur lagna longitudes |Δ| ≤ 1e-10°
  (measured max 3.05e-11°), baaki har field bit-for-bit. BE-S08c ka byte-identical niyam is badlav par supersede.
- **Sealed:** 2026-10-29, owner (D18). Branch d1/lattice-30-8; merge owner ki anumati par.
- **Seal:** SIDDHA

---
*Append-only. Supersede karne ke liye naya entry likho, purana kabhi mitao mat.*
*ॐ कालाय नमः*
