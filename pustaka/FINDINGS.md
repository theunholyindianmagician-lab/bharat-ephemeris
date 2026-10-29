# Edition 2 documentation findings

## Phase T — 18 October 2026

This file contains no personal transcript data. Source pointers and redacted harvest outputs remain outside the repository in `/Users/theunholyindianmagician/BE-doc-work/harvest/`.

### Scope and engine constraints

- No engine code was changed, no test suite was run, and no git write was performed.
- The prompt's specified facts remain pending chapter work: `computeAspects` is a market-regime function; `computeShadbala` has a constant kāla term; Pūrṇāṅka dṛk findings are not certified; offline commit `9b42fdc` is under review. These are prompt-supplied findings, not new engine inspections or re-runs.
- No harvested claim has been re-run in Phase T. Numeric candidates are not validated measurements. A file/function co-occurrence establishes only that named code exists; exact inputs and output correspondence still require review before publishing a result.

### Harvest coverage and processing

- The on-disk source inventory differs from the prompt's historical inventory. Actual counts and source sizes are in `source-manifest.json` and `coverage.json` outside the repository.
- Antigravity protobuf decoding uses wire-level string extraction without a schema. Field paths and step types are retained. Semantic roles and timestamps remain unknown where the data has not established them. File modification times are not represented as session dates.
- Image-only artifacts are inventoried but not OCRed.
- Active JSONL input is bounded by the initial byte snapshot. Changed-source flags are retained; a second source pass uses the same snapshot. New messages in this task are not used as historical measurement evidence.
- Broad topic keywords yield nontechnical matches and copied prompts. They require semantic review. Subagent `user` messages are not the human owner's testimony.
- Redaction withholds whole personal-chart/payment-context blocks and masks credential/contact patterns. Long-digit redaction can suppress legitimate astronomical constants. Original pointers remain available for private review; these withheld values are not reconstructed into the documentation.
- The first export was interrupted to tighten privacy filtering, reduce repeated code-binding payloads, and include the owner's expanded geometry/resonance/lunar scope. Interrupted exports are replaced by the subsequent export, never treated as final outputs.
- The source-text SHA-1 is a deduplication identifier, not a certification of a claim. Duplicate occurrence pointers are retained in SQLite.

### QA baseline: existing edition 1

Source: unchanged document files at offline HEAD `9b42fdc`, dated `2026-10-17 13:24:22 +0530`; generated QA results are in `/Users/theunholyindianmagician/BE-doc-work/qa/summary.json`.

- Existing HTML tables mostly lack the literal required `source:` caption. The QA output gives the count. Existing source-like text elsewhere does not satisfy that check.
- The research chapter and its subsections lack the exact requested research-status vocabulary. Their status must be obtained from the latest records during chapter integration, not invented for this check.
- Contact sheets were inspected across the existing PDF. Section 10.2 begins at the foot of physical page 35 and its table starts on the next page. Physical page 53 contains only the end of a research list before the appendix. Physical page 51 is largely empty after the API list. These existing pagination findings remain for the document build phase.
- The first QA attempt failed because Pillow was absent in isolated Python. It was replaced with a PyMuPDF-only contact-sheet renderer; no package was installed.
- Generator double-run reproducibility is not established for the edition-1 engine generators in Phase T. The harvest export is checked separately against the same snapshot.

### Engine disagreements and failed re-runs

No new engine comparison or numerical re-run has been attempted in Phase T. Consequently, no new agreement, disagreement, or certification is claimed here. The harvested candidate index retains pointers for later evaluation.

### Final Phase T export checks

- Topic exports and the final safe-digest rendering were compared twice against the fixed harvest store; exact results are in `harvest-qa.json` outside the repository.
- Readable digests were further restricted to reviewed owner quotations, numerical candidates and generated record/alias pointers, so personal names embedded in artifact filenames are not reproduced in those digests. Original private provenance remains in structured harvest metadata.
- The Phase T report explicitly remains incomplete: claim-level measurement identification, exact replay mapping, full locus/status reconciliation and semantic privacy review are not certified by mechanical extraction. No Phase 1 chapter has been started.

## Phase 1 — Khaṇḍa II (chapters 14–18), 24 October 2026

Generator: `gen-kala.cjs` (writes `parts/10b…10g`, and `gen-kala.findings.json`). Read at bharat-ephemeris-offline 9b42fdc, surya-siddhanta-purnanka-engine aad7a51, kaal-sacred-discovery f4931ed0. Nothing below was fixed; each is recorded as found.

### Found by the generator

- **math-core.js**: paramanuPerAhoratra() is defined inside the module (beside spandaPerAhoratra) but is not in its exports, so a caller cannot reach it; EXPANSION-PLAN T-A1 names it. The figure 3,280,500,000 is printed from the chain's product and from time-units.json canonical.paramanuPerAhoratra, which agree.
- **kaal-sacred-discovery ATOMIC_LATTICE_10^27.md**: states ~3.48 × 10²⁶ coordinates for ℤ/3^57ℤ; the unit group of ℤ/3^57ℤ has φ(3^57) = 2·3^56 ≈ 1.05 × 10²⁷ elements
- **kaal-sacred-discovery PLANCK_LATTICE_10^100.md**: states ~6.9 × 10⁹⁹ coordinates for ℤ/3^210ℤ; the unit group of ℤ/3^210ℤ has φ(3^210) = 2·3^209 ≈ 1.05 × 10¹⁰⁰ elements
- **kaal-sacred-discovery KALA_LATTICE_10^160.md**: states ~1.2 × 10¹⁶⁰ coordinates for ℤ/3^337ℤ; the unit group of ℤ/3^337ℤ has φ(3^337) = 2·3^336 ≈ 4.11 × 10¹⁶⁰ elements
- **ss-kalpa.js**: kalpaChronology(k).ledger rows 6 and 8 carry fixed expr strings (“Σ = 1,97,29,49,127 yr”, “1,95,58,85,127 yr (कलि आरम्भ: …)”) written for Kali 5127; they are right for that year only, while their num fields are computed for any k
- **ss-kalpa.js**: kalpaChronology(k).breaths counts a year as 7889400 breaths = 365.25 days of 86,400 s, not the text's sidereal year of 394,479,457/1,080,000 days; the per-kalpa and per-life breath counts inherit it

### Checks that passed

- Every quoted line of `corpus/sources/time-units.json` was found verbatim at the line, verse or e-text line it cites, at 9b42fdc.
- Every ratio an attestation reads from the verse words (`expr`) evaluates to the ratio it states.
- The thirteen-step chain multiplies to 328,050,000,000 in `math-core.js`, `kala-dvara.js` and the record; the lattice constants of `kala-dvara.js` and the Pūrṇāṅka engine's `spanda-lattice.js` are equal.
- On 2026-10-24 at Ujjayinī every pañcāṅga limb is the same on the exact lattice path (`spanda-ganita.js`) and the float path (`panchanga.js`); the limb ends differ by under a millisecond.
- The Pūrṇāṅka engine's `meanLongitudeArcmin` equals `spanda-ganita.js meanArcmin` exactly, as rationals, for Sūrya, Candra, the Moon's apogee and the node.
- SS 1.51–1.52 and SS 12.78–12.79 give the same lords on every day of 2026 (365 day changes, 12 month changes, 1 year change).
- `ss-ahargana.js exactDay` returns the true Kali day for 2026-01-01 and 2026-10-24, and the text's own count (1.48–1.50) has offset 0 on both.
- `sukshma-kala.js margin` and `math-core.js vargaMarginArcsec` agree for every graha in D9, D60 and D150.

### For later phases

- Edition 1 §2.7 (the engine profiles) and the engine rows of §1.4 describe sphuta, mangalkaalyantra and vedic-ghadi as they were before 21–23 October 2026. Since then their defaults changed and the foreign ephemeris code was removed (sphuta 4f73fa4, mangalkaalyantra fc31c05, vedic-ghadi 2fec2b7); the profiles are to be rewritten from those commits in Phase 5/6.
- The Sūrya-Siddhānta edition (`editions/surya-siddhanta-full-edition.html`) has uncommitted changes in the working tree from another session; edition 2 quotes it at the commit.
- The KAAL lattice notes (`*_LATTICE_*.md`) are not tracked in git; they are quoted from the working tree.
- Section 16.6 places a two-column table; pagination of the whole book is to be rechecked after every phase.

## Phase 2 — Khaṇḍa III (chapters 19–22), 24 October 2026

Generators: `gen-utsava.cjs` (parts 10h–10j), `gen-muhurta.cjs` (10k–10l). Read at bharat-ephemeris-offline 9b42fdc, sphuta b6bcfe1, bharat-ephemeris-web 2309ac0 (its festival and muhūrta files clean; its other uncommitted files untouched). Each generator ran twice with identical output.

- bharat-ephemeris-offline binds `utsava.js` and `muhurta.js` to its paramparā tiers (`ss-tier.js utsava/muhurta`); its dṛk tier has no festival or muhūrta binding, so Khaṇḍa III prints the default tier (ss+parameshvara + the joint measurement) and the plain text tier.
- The three engines decide a festival day by different rules: bharat-ephemeris-offline by the festival's own kāla window and a tie-break; sphuta by an anchor (sunrise, pradoṣa, niśītha) or an offset from Dīpāvalī; bharat-ephemeris-web by the first civil day whose noon (IST) holds the tithi. Over 2026–2030 at Ujjayinī, of 175 festival days by the default tier, the text tier differs on 28, sphuta on 34, bharatephemeris.com on 36. Seven festival days differ between Ujjayinī, Dillī, Vārāṇasī, Cennai and Kolkātā.
- `muhurta.js` gives the thirty muhūrtas without names; the names are bharat-ephemeris-web's (`MUHURTAS_30`). bharat-ephemeris-offline computes Rāhu-kāla and Abhijit only; yamagaṇḍa and gulika come from bharat-ephemeris-web. Neither engine cites a text for the part numbers of Rāhu-kāla, yamagaṇḍa and gulika.
- The two engines' sunrises differ by 223 s on 2026-10-24 at Ujjayinī (the text's sunrise: the Sun's centre, no refraction), so their Rāhu-kāla differ by at least a minute on 361 of the 365 days of 2026.
- No engine exposes pradoṣa-vrata or saṅkaṣṭī lists; bharat-ephemeris-offline exposes no ekādaśī list (sphuta's is printed).
- `lib/utsavas.test.ts` (bharat-ephemeris-web) states its expected dates against an external almanac website; the document prints the expectations without naming the site.
- SSP's `all-34-festivals-comparison.json` (2026-10-17) holds 2025 only, predates the purification and carries a foreign column; it is not used. The festival dates of the other engines are computed from their own functions instead.
- `math-core.js panchangExtended` gives the iṣṭakāla two ways that can differ by a pala (`ishtaGhati/ishtaVighati` 3/41 against `ishta` 3/42 at 08:00 IST on 2026-10-24); the saṅkalpa uses the first.

## Phase 3 — Khaṇḍa IV (chapters 23–30), 26 October 2026

Generator: `gen-jyotisha.cjs` (parts 10m–10u, `data/drishti-2026.json`, `gen-jyotisha.findings.json`), with its harvesters in `harvest-jyotisha/` (sphuta, vedic-ghadi and bharat-ephemeris-web each run in their own process). Read at bharat-ephemeris-offline 9b42fdc, surya-siddhanta-purnanka-engine dd035c9, sphuta 516bf54, vedic-ghadi cbb6a4b, bharat-ephemeris-web 2309ac0. bharat-ephemeris-web's `vitest.config.ts` has uncommitted changes from another session, so the generator runs the site under a config of its own that only maps the `@/` alias. The generator ran twice with identical output. Nothing below was fixed; each is recorded as found.

### Found by the generator

- sphuta (sphutaDrishti) and SSP (parashara-shadbala.js drishtiVirupa) read the special glances of BPHS 26.7–8 differently: Śani 104 whole degrees between 31° and 299°, by up to 43.50 virūpas; Guru 80 whole degrees between 109° and 269°, by up to 30.00 virūpas; Maṅgala 77 whole degrees between 76° and 239°, by up to 15.00 virūpas.
- vedic-ghadi avastha.py: śayanādi (BPHS 45.30 onward) is deliberately unimplemented; the module raises and says so (its twelve names are kept).
- bharat-ephemeris-offline math-core.js computeShadbala: Kāla constant 45, Ceṣṭā constant 40, Dṛk constant 30 virūpas for every graha; sthāna is 120 (+60 in the exaltation rāśi) and dig 30 or 60 by whole-sign house (EXPANSION-PLAN T-C5 named the kāla constant).
- sphuta computeShadbala: by default it takes its longitudes from its own siddhānta-frame geometry, not from the chart's kernel (options.lonDeg passes the chart's); graha-yuddha is omitted (the module says so). In the worked chart Sūrya's ceṣṭā is 15.05 in sphuta, 15.40 in vedic-ghadi and 30.16 in SSP.
- Aṣṭakavarga of Candra in the worked chart: ghadi gives 5 6 2 6 7 2 2 3 5 5 4 2 where sphuta gives 5 6 3 6 6 2 2 2 5 5 4 3 (same rāśis in both).
- Varga cells of the worked chart where an engine differs from sphuta: ssp 30, beo 8 (vargas D5, D11, D81, D108, D144); listed in §27.3.
- corpus/bphs/canon.json (witness-a) 46.15 reads “नृपाला नवचन्द्राश्च नवचन्द्रा नगा नखाः”: Budha's years read as 19 (नवचन्द्रा) where the usual text has 17 (नगचन्द्राः); the engines carry: sphuta (L4-vibhaga/nakshatra.ts) 17; vedic-ghadi (vimshottari.py) 17; bharat-ephemeris-offline (dasha.js YEARS) 17; bharat-ephemeris-offline (math-core.js VIMSHOTTARI_YEARS) 17; SSP (parashara-dasha-engine.js) 17; bharat-ephemeris-web (lib/dasha.ts VIMSHOTTARI_YEARS) 17.
- Ārūḍha padas of the worked chart that differ from sphuta's: beo A1, beo A3, beo A4, beo A5, beo A6, beo A7, web A8, beo A8, beo A9, beo A10, beo A11, beo A12 (the engines read the exceptions of BPHS 29 / JS 1.1.29–30 differently).
- sphuta computeVisheshaLagna without a SunriseContext falls back to “sunrise ≈ local noon − 6h” and the instantaneous Sun; for the worked chart (05:30 IST, before sunrise) it gives 11.053 hours since sunrise, against 22.984 from its own trueDayAt.
- SSP omni-cosmic-orchestrator.js evaluateOmniCosmicSystem: its gochara and its current daśā hierarchy use default natal values (Moon in Dhanu, lagna Vṛṣabha) and a default elapsedYears of 32.5, not the instant passed in; only the janma balance follows the instant.

### For later phases

- The daily dṛṣṭi of §23.5 is a new run made for this document; the owner's historical daily run is still to be identified in the session records (Appendix J, Phase 5).

## Phase 4 — Khaṇḍa V (chapters 31–34), 26 October 2026

Generator: `gen-shastra.cjs` (parts 10v–10z, `gen-shastra.findings.json`). Read at bharat-ephemeris-offline 9b42fdc (editions and corpus through `git show HEAD:`, since several carry uncommitted changes from another session; the modules only after git reports them unmodified) and kaal-sacred-discovery f4931ed0. The generator ran twice with identical output. Nothing below was fixed; each is recorded as found.

### Found by the generator

- corpus/mahabhashya/manifest.json: source.shape reads “marker-structured plaintext (adhyāyas 1–3, 5–8 and the two āhnikas)”, while files lists adhyaya-4.json (Adhyāya 4 — the bhāṣya on Pāṇini 4.1–4.4).
- parampara.js bhutasankhya takes only single word values; corpus/surya-siddhanta/numbers.json writes khatraya (“three skies”) as the digit block "000" in SS 12.85, 12.90, so those items cannot be re-decoded by it (the record's n is given).

### Noted while writing

- EXPANSION-PLAN T-D2/T-D3 name `madhavaParidhiVerseDecode` and `bhutasamkhyaPlaceValue`: both exist in math-core.js but are not exported; the decode is reached through `madhavaPiSeries().bhutasamkhyaMnemonic`, which calls the verse bhūtasaṃkhyā, not kaṭapayādi (chapter 33 follows the code).
- math-core.js `katapayadiEncodeInteger`/`katapayadiDecodeInteger` are a one-letter-per-digit codec for `encodeCoordinatePair`, not a decoder of the texts' kaṭapayādi words (that is katapayadi.js).
- The plan's "230 propositions" book is `MAHAKAAL-GANITA-COMPLETE-v1.md`; the AUDIT30 `verification-ledger.json` is an empty array, so no per-claim status could be taken from it.

## Phase 5 — Khaṇḍa VI (chapters 35–39) and Appendices H–J, 26 October 2026

Generator: `gen-vedha.cjs` (parts 10za–10zf, 12–14, `data/session-index.json`, `img/app-*.png`, `gen-vedha.findings.json`). Read at bharat-ephemeris-offline 9b42fdc (through `git show HEAD:` and a `git archive` export of the commit; the modules only after git reports them unmodified), SSP dd035c9, Vedic Ghaḍī cbb6a4b, sphuta 516bf54, bharat-ephemeris-web 2309ac0, mangalkaalyantra e950b74, jyotish-deep-report 16aa573, Bhārat Sovereign Engine d45dfdf; the session harvest read-only. The generator ran repeatedly: every part, the data file and the findings file came out byte-identical; of the nine page pictures, six are identical and three differ (below). Nothing below was fixed; each is recorded as found.

### Found by the generator

- None (the findings list of `gen-vedha.findings.json` is empty: no page threw a script error while photographed, and every module read was clean at its commit).

### Noted while writing

- `quantum-bija.js` (1,838 lines) heads itself “Quantum Bīja (NASA JPL DE440 Harmonic Corrections)”; no page and no module of the commit loads it (chapter 38).
- `precision-ephemeris.js` has no header comment; it begins as a bundle, so chapter 38 prints its first code instead of a purpose.
- `corpus/vedha` holds only README and LEDGER: the owner's observation ledger has no observations yet (N = 0), so chapter 35 builds the instruments with the design's demonstration sizes, not with measurements.
- SSP `purnanka-drik-tier.js` is not certified at dd035c9 (chapter 39, as its repository states).
- The heliacal search for 2026 at Ujjayinī gives Budha a western setting on 25 February, a western rising on 26 February and a western setting again on 27 February: the elongation sits at the visibility limit (kālāṃśa 14) for those days and the test crosses it back and forth (chapter 36.1 prints all three).
- Appendix I: shunyabheda.html prints the compute time it measures in the browser, and the skies of panchang.html and museum.html move, so those three pictures differ from run to run even with the page clock held at 2026-10-18 12:00 IST and a seeded `Math.random`; their text does not differ.

## Phase 6 — the सार, §0.1, §1.4, full QA and the build, 26 October 2026

Generator: `gen-front.cjs` (rebuilds parts/00-front.html, 00b-saar.html, 00c-records.html and 01-intro.html from their edition-1 text, kept in `ed1-backup/`, plus the edition-2 additions: the chapters from the headings of parts 10b…10zf and 12–14, the year counts from ss-ahargana.js at sunrise in Ujjayinī on 26 October 2026, the commits from git). Every generator (gen-tables with gen-eclipses, gen-kala, gen-utsava, gen-muhurta, gen-jyotisha, gen-shastra, gen-vedha, gen-front) ran twice in a row: identical output, apart from the three Appendix I pictures recorded in Phase 5. The final PDF has 196 pages; 289 headings located, none missing; no `NaN`, `undefined`, `Infinity`, `[object` or `${` in its text; every outline entry on the page of its heading; every page looked at on contact sheets. Nothing below was fixed in an engine.

### Found while checking

- Re-running the Phase 1–2 generators changed only commit labels: sphuta b6bcfe1 → 516bf54 and Sūrya-Siddhānta Pūrṇāṅka 454c5d6 → dd035c9 (the Guru/Śani refits of 24 October, made after those phases were built). No number in parts 10b, 10d, 10h, 10i, 10j changed.
- Edition 1's tables (chapters 0–13 and Appendices A–G) carry no caption with a source and commit; edition 1 named its sources in the running text. They were left as they are. Every table of chapters 14–39 and Appendices H–J carries one; the tables drawn from the session harvest, which is not under git, carry the SHA-256 (first 12 digits) of the harvest file they read, and the status-word table that of EXPANSION-PLAN.md.
- The §1.4 row for the appendices of edition 1 reads “App. A–F” while edition 1 also has Appendix G (examples); left as it is.
- The सार of edition 1 keeps its accuracy statements (for example the dṛk tier λ ≤ 0.002″ against DE440s, from 16 October); they were not re-measured for edition 2.
- Khaṇḍa I now has an opening page (parts/00d-khanda-1.html, written by gen-front.cjs at the owner's request): the verse SS 1.5, the list of chapters 1–13 read from their headings, the अतिरिक्त chapters taken from edition 1's §1.4, and edition 1's commits from its front page. Khaṇḍa I is chapters 1–13; chapter 0 (the records) stays front matter, and the सार, §0.1 and §1.4 say so.

### Layout changes made

- The table of §2.1.6 (edition 1, parts/02-ephemerides.html) is marked `keep` so that its heading no longer stands alone at the foot of a page (ed1-backup holds the edition-1 file).
- Appendix J: the session column wraps long session names.

## Khaṇḍa VII (gen-ekayantra.cjs, 2026-10-29) — SSP, the one engine

**Not fixed in engines here (owner's decision):**
- sphuta, mangalkaalyantra and vedic-ghadi vendor the bīja record from before `moon.latVrddhi` (Moon β 0.386″ against SSP's 0.365″ on the A-to-Z harness), and serve Rāhu/Ketu as the mean pāta. SSP serves the crossing tracks.
- Only SSP is on N = 2⁷·3⁸·5⁹.
- Inside 1850–2150 the gurutva-sāraṇī (shastra-patha; MKY śuddha) beats SSP's bīja tier for the Sun, Maṅgala, Budha, Śukra and all latitudes. SSP leads for Guru, Śani and deep time (500–3000).
- The text tier's lagna still uses the text's rising times (ε 24°); only its ayanāṃśa is re-measured.
- The record's `moonLatVrddhi.why` text said "≈ 4″ − 5.4″T²", the first quadratic estimate. It is corrected to the sealed even polynomial to T⁴ (outside `params`; the sha is unchanged), uncommitted.

**Fixed in SSP during the review (uncommitted when this was written):**
- Every seal now also rebuilds `rahu-ketu-sandhi.json`, through `scripts/bandha/build-candra-bandha.js`.

**Doc build:**
- gen-front loads its modules from a git-archive of HEAD when bharat-ephemeris-offline's working tree differs (panchanga.js is modified there).
- The running header is dated 29 October 2026; the 26 October PDF is kept as `Bharat-Ephemeris-Documentation-ed2-2026-10-26.pdf`.
