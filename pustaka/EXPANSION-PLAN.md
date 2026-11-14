# Bharat Ephemeris documentation: expansion plan (edition 2)

*Plan written 18 October 2026 for an executor (ChatGPT, Antigravity or any coding agent). The executor carries it out; the owner, Pardeep Sehrawat, approves each phase.*

---

## सार (Hinglish, owner के लिए)

पहला edition (56 pages) सिर्फ़ Swiss Ephemeris के ढाँचे पर बना था: ग्रह-स्थान, ayanāṃśa, ग्रहण, ΔT, पञ्चाङ्ग की tables और API। इसमें ये चीज़ें छूट गईं:

- काल-विज्ञान की पूरी सीढ़ी: परमाणु से ब्रह्मा की आयु तक, पुराण/उपनिषद के हवालों समेत।
- Spanda-lattice के सारे modules।
- उत्सव और त्योहार।
- मुहूर्त।
- ग्रह-दृष्टि, भाव, अवस्था, बल और कलाओं के नाप।
- ग्रन्थ-भण्डार: BPHS, Mahābhāṣya, 12 editions, ज्योतिर्मीमांसा।
- शास्त्र का गणित: Āryabhaṭa, Brahmagupta, Bhāskara, Mādhava, Piṅgala, Baudhāyana, कटपयादि।
- वेध-यन्त्र।
- गुरुत्व (SS के अंकों से Newton)।
- बाकी पाँच engines (Pūrṇāṅka, Vedic Ghaḍī, sphuta, BE-web, mangalkaalyantra) के अपने modules।

यह plan हर छूटी चीज़ के लिए बताता है कि वह किस file में है, document में कहाँ जाएगी, कौन-सी table कौन-सा function चलाकर बनेगी, और कौन-से नियम कभी नहीं तोड़ने हैं। Phase 0 में owner से 4 सवाल पूछने हैं (§2), बाकी सब यहाँ लिखा है।

---

## 1. Ground rules (binding on the executor)

1. **No number typed by hand.** Every figure in the document either comes from running a named function, with the generator script kept in `docs/bharat-ephemeris-doc/`, or is quoted from a committed record (JSON, test fixture, README, changelog) with its path. Every table caption names its source: `source: utsava.js festivalsOfYear(...)` or `source: corpus/sources/time-units.json`.
2. **Read-only on the engines.** Change nothing outside `docs/bharat-ephemeris-doc/`. Do not "fix" an engine while documenting it. If a function crashes or gives an impossible value, write it into `docs/bharat-ephemeris-doc/FINDINGS.md` and continue.
3. **Do not run the repositories' test suites.** That is the owner's standing order: tests run only when he asks. Calling library functions from a generator script to produce table values is allowed. Quoting a test's fixed expectation from the test file is allowed.
4. **Python:** never run Python from inside `~/Projects/bharat-ephemeris-offline`, because a local module shadows stdlib imports. Use absolute paths and `python3.12 -I`. Node generators live in `docs/bharat-ephemeris-doc/` and `require()` the engines by absolute path, as `gen-tables.cjs` already does.
5. **Śāstra first.**
   - Every chapter opens with its verse box (`<div class="shastra">`), quoted from the local corpus with its locus.
   - The Indian name is primary; the Western term is in brackets.
   - The comparison with Swiss Ephemeris and JPL comes after the paramparā's own statement, never before it.
6. **Names policy.**
   - Keep all ṛṣi and granthakāra names, scholarly citations and journal references.
   - No modern editors, presses, publishers' places or websites as sources in the running text.
   - MIT/licence notices stay as they are.
7. **Status words are fixed.** Every research statement carries exactly one status, taken from the record and never upgraded:

   | Status | Meaning |
   |---|---|
   | मापित (measured) | |
   | व्युत्पन्न (derived) | |
   | अनुसन्धान-जारी (research in progress) | |
   | प्रत्याहृत (withdrawn) | |
   | खण्डित (refuted) | The council's own word. |

   Sources for the status: `~/Desktop/KAAL-Sacred-Discovery/` ledgers, the Kāla-Yantra council JSON, AUDIT30 and `APEX-AUDIT-2026-10-05.md`. The owner's stated position is that the Sanskrit-coded mathematics is not yet fully decoded and the work continues. Say exactly that, once per research chapter, and do not editorialise beyond it.
8. **No opinions.**
   - No "maintenance", "duplication" or "should be merged" remarks. Every repository is the owner's, and sharing modules between them is by design.
   - Describe what exists, what it computes and what was measured.
9. **Concurrency:** other agents may be editing these repositories. Before quoting a commit or a number, run `git log -1` in that repository and record the hash in the chapter's source line.
10. **Disclosure that must stay:** the dṛk tier's initial states come from DE440s. Quote the repository's own provenance, `siddhanta-tier.js` `mayNotClaim`/`externalInputs`, exactly as edition 1 does in 1.2 and 2.1.2.

---

## 2. Phase 0: four questions for the owner (ask before writing)

| # | Question | Candidates found in the code |
|---|---|---|
| Q1 | "रोज ग्रह के जितने भी भाव नापे थे": does **भाव** mean the 12 houses (bhāva-madhya/sandhi, bhāva-bala), or the **graha's states** (avasthā: bāla-ādi, jāgrat-ādi, dīpta-ādi, lajjita-ādi, śayana-ādi)? | Houses: `math-core.js` `bhavaMadhyasFrom`, `bhavaSandhisDeg`; `vedic-ghadi/backend/*/bhava.py`; `sphuta/engine-src/L3-akasha/lagna-bhava.ts`; `surya-siddhanta-purnanka-engine/purnanka-bhava-guna-engine.js`. States: `vedic-ghadi/.../avastha.py`; `bharat-ephemeris-web/lib/avastha.ts` |
| Q2 | "जितनी कलाएँ होती हैं सब नापी थीं": which **कला**? (a) the Moon's 16 kalās (tithi-wise), (b) kalā as a time unit (the time ladder), (c) kāla-bala, (d) arc-minute kalā (liptā), or (e) a dedicated measurement run somewhere (file/date)? | `surya-siddhanta-purnanka-engine/paramparik-ganita.js`, `vedic-siddhanta-engine.js`, `parashara-hora-vargas.js`; `corpus/sources/time-units.json`; `math-core.js` `computeShadbala` (kāla component); `sphuta/engine-src/L0-kaal/kalamana.ts` |
| Q3 | Where is the **daily dṛṣṭi measurement** stored: a generated JSON, a report, or a run in another session? If none is stored, should the document generate it (see T-C2)? | `sphuta/engine-src/L7-yoga/drishti.ts`; `vedic-ghadi/.../aspects.py` (tests `test_aspects.py`); `math-core.js` `computeShadbala` dṛk-bala term |
| Q4 | Ṛgveda / Upaniṣad / Purāṇa material: which repository or folder holds the extracted passages? Candidates: `~/Desktop/KAAL-Sacred-Discovery/` (MAHAKAAL-GANITA, RTA-SUTRA, research stream), `~/Documents/KAAL-Research-Stream-Archive/`, `~/Desktop/BHARAT-VIGYAN-KOSH-2026-08-17/`, `~/Desktop/KAAL-PURI-RESEARCH-2026-08-11/`, `bharat-ephemeris-offline/corpus/parampara/registry.json`. Note that `corpus/sources/time-units.json` records that the Gītā, Chāndogya, Bhāgavata and Viṣṇu Purāṇa texts are **in no repository**; only loci and claims are. | |

---

**Owner's answer (18 Oct 2026).** The daily dṛṣṭi, bhāva and kalā measurements, and the material taken from the Ṛgveda, Upaniṣads and Purāṇas, live in the **session transcripts** (Claude and Antigravity), not in repository files. Phase T below therefore answers Q2–Q4 from the transcripts. Confirm Q1 from what the harvest finds; ask the owner only if the transcripts leave it open.

---

## 2A. Phase T: harvest from the session transcripts (before any writing)

### T.1 Where the transcripts are (counted 18 Oct 2026)

| Source | Path | Format | Size |
|---|---|---|---|
| Claude Code sessions (all projects) | `~/.claude/projects/<project>/*.jsonl` (38 projects; subagent transcripts in `<session>/subagents/` where present) | JSON Lines: one message per line; `type` user/assistant; `message.content[]` holds `text`, `tool_use` and `tool_result` blocks; also `timestamp`, `cwd`, `gitBranch`, `sessionId`, `uuid` | 1,942 files, 1.4 GB |
| Antigravity: artifacts | `~/.gemini/antigravity/brain/<conversation-id>/*.md` (+ `.metadata.json`) | Markdown, readable | 505 conversations, 822 .md |
| Antigravity: full conversations | `~/.gemini/antigravity/conversations/<id>.db` | SQLite. Table `steps` holds `step_payload` as **protobuf blobs** (not compressed; English text is visible with `strings`). Decode with `protoc --decode_raw` or Python `blackboxprotobuf`, or as a fallback take the printable UTF-8 runs. A plain `grep -E` on the .db files missed Devanagari and IAST terms; use `LC_ALL=C grep -a` or decode first. | 600 files (largest 534 MB); the whole `~/.gemini/antigravity` is 7.2 GB |
| Antigravity: other stores | `~/.gemini/antigravity/knowledge/`, `annotations/`, `implicit/`, `artifacts/`, `html_artifacts/` | Inspect | |
| Codex sessions | `~/.codex/**/*.jsonl` | JSON Lines | 16 files |
| Earlier session artifacts the owner already pointed to | the vedasalive skill index (`~/.gemini/antigravity/brain/<id>/…` paths: GANITA_PURANA_SYNTHESIS, NAKSHATRA series, CHRONOLOGY_CALENDAR research, kaal_64_kala_matrix, etc.) | Markdown | |

Files that contain each topic's keywords (`grep -l`, 18 Oct 2026):

| Topic | Antigravity brain .md | Claude .jsonl |
|---|---|---|
| dṛṣṭi | 27 | 979 |
| kalā | 77 | 480 |
| Ṛgveda | 30 | 148 |
| Upaniṣad | 20 | 83 |
| Purāṇa | 52 | 191 |
| utsava / festival | 11 | 274 |
| spanda | 12 | 601 |
| avasthā | 35 | 853 |

### T.2 Harvest method

1. **Write one harvester** at `~/BE-doc-work/harvest/harvest.py`, outside every git repository, because the transcripts contain personal data and keys.
   - Run it with `~/.local/bin/python3.12 -I`, from outside `bharat-ephemeris-offline`.
   - It streams every source above and never loads a whole file into memory.
   - It never writes anywhere except `~/BE-doc-work/harvest/`. In this plan, `harvest/…` means that folder.
2. **What a hit is.** For every message (user text, assistant text, tool_result text) that matches a topic's keyword set, emit one record:
   ```json
   {"topic": "...", "source": "claude|antigravity-brain|antigravity-db|codex",
    "file": "...", "session": "...", "timestamp": "...", "cwd": "...", "role": "user|assistant|tool",
    "text": "<the matching block, whole>", "numbers": ["<every number with its unit found in the block>"],
    "code_refs": ["<file paths / function names mentioned>"], "sha1": "<of text>"}
   ```
   Write the records to `harvest/<topic>.jsonl`. Deduplicate on `sha1`, because subagent transcripts repeat parent text.
3. **Topic keyword sets.** Match Devanagari, IAST and ASCII spellings alike; normalise with NFC and also with diacritics stripped.

   | Topic | Keywords |
   |---|---|
   | drishti | दृष्टि, dṛṣṭi, drishti, drsti, sphuta-drishti, virupa, विरूप, aspect |
   | bhava | भाव, bhāva, bhava, bhava-madhya, sandhi, bhavabala, bhāva-bala, Śrīpati |
   | avastha | अवस्था, avasthā, avastha, dīpta, svastha, bālādi, jāgrat, lajjita, śayana |
   | kala | कला, kalā, kala, ṣoḍaśa, 16 kalā, 64 kalā, candra-kalā, kāla-bala |
   | bala | षड्बल, ṣaḍbala, shadbala, aṣṭakavarga, ashtakavarga, viṃśopaka, iṣṭa, kaṣṭa |
   | veda | ऋग्वेद, Ṛgveda, Rigveda, यजुर्वेद, सामवेद, अथर्ववेद, Vedāṅga-jyotiṣa, Lagadha, ब्राह्मण, Śatapatha, Taittirīya, सूक्त, ऋचा, mantra |
   | upanishad | उपनिषद, Upaniṣad, Chāndogya, Bṛhadāraṇyaka, Māṇḍūkya, Kaṭha, Īśa, Muṇḍaka, Praśna, Śvetāśvatara |
   | purana | पुराण, Purāṇa, Bhāgavata, Viṣṇu Purāṇa, Vāyu, Matsya, Brahmāṇḍa, Liṅga, Kūrma, Mārkaṇḍeya, Śiva Purāṇa, Garuḍa, Skanda, Mahābhārata, Gītā, Manu |
   | utsava | उत्सव, utsava, festival, vrata, ekādaśī, पर्व, Dīpāvalī, Holī, Navarātri, Janmāṣṭamī, Mahāśivarātri, Rāma-navamī, saṅkrānti, Kumbha |
   | kala_mana | काल-मान, kāla-māna, paramāṇu, truṭi, spanda, nimeṣa, kāṣṭhā, ghaṭī, muhūrta, manvantara, kalpa, Brahmā |
   | muhurta | मुहूर्त, muhūrta, rāhu-kāla, choghaḍiyā, horā, abhijit |
   | lattice | lattice, spanda, ℤ/, 3^8, 253125, 328,050,000,000 |

4. **Antigravity databases.** For each `.db`, run `select idx, step_type, step_payload from steps order by idx`, decode each payload, and keep the text fields: the user prompt, model replies, and tool outputs. Record `conversation-id` and `idx` as the provenance. If a payload cannot be decoded, extract its printable UTF-8 runs of 40 characters or more, and mark the record `decode: raw`.
5. **Digest per topic.** Write `harvest/<topic>.md`, grouped by session in time order. For each hit give:
   - a one-line summary of what was measured or derived;
   - the numbers;
   - the code files it names;
   - the source pointer (file and line number in the jsonl, or db id and step index).

   Keep the owner's own words verbatim in a quote line. Summarise assistant text; do not reproduce long passages.
6. **Measurement extraction.**
   - For each topic, list every claimed measurement as a row: what was measured, value, unit, date range, method or engine, and session pointer.
   - Mark each row `re-runnable` if the code it names still exists today (check the path and function name), otherwise `session-only`.
   - Save the rows as `harvest/<topic>-measurements.json`.

### T.3 Verification rule for harvested material (binding)

Session transcripts contain intermediate results, superseded numbers and, per the owner's own records, overclaims by agents (see AUDIT30 and the Antigravity log reviews of 15–18 Oct 2026). Therefore:

| Kind of harvested item | Treatment in the document |
|---|---|
| A measurement whose code still exists (`re-runnable`) | **Re-run it** through a generator in `docs/bharat-ephemeris-doc/` and print the re-run value. If it differs from the session value, print both and the session date, and log the difference in `FINDINGS.md`. |
| A measurement whose code no longer exists (`session-only`) | Print it with the status **सत्र-अभिलेख (session record)**, the session date and pointer, and "not re-run". Never present it as certified. |
| A passage from the Ṛgveda, Upaniṣads or Purāṇas quoted in a session | Print it only with its locus (text, maṇḍala/sūkta/ṛc, adhyāya/khaṇḍa/verse). If the session gives no locus, list it under "awaiting locus" and do not print it as a quotation. Record whether the text itself is held locally; per `corpus/sources/time-units.json` the Gītā, Chāndogya, Bhāgavata and Viṣṇu Purāṇa are not. |
| A derivation or proposition (spanda lattice, the (R, g, k) work, MAHAKAAL-GANITA, Kāla-Yantra council) | Print it with the status the latest record gives: मापित / व्युत्पन्न / अनुसन्धान-जारी / प्रत्याहृत / खण्डित. The latest record wins over an earlier session. |
| Two sessions disagree | Print the later one. Give the earlier one in a footnote with its date. Do not choose by preference. |

### T.4 Output of Phase T (hand to the owner before Phase 1)

1. `harvest/INDEX.md`: per topic, the hit count, the session count, the date range, and the 10 most substantial sessions with pointers.
2. `harvest/<topic>-measurements.json` and `harvest/<topic>.md` for every topic.
3. A short list of what the transcripts answer for Q1–Q4, and what remains open.

The owner reviews this, and only then does Phase 1 start. Every chapter task in §5 then also cites its harvested rows, next to the repository files it already names.

---

## 3. What edition 1 already covers (do not duplicate; extend)

| Area | Edition-1 chapters |
|---|---|
| Front matter | 0 (records), सार |
| Introduction | 1 (service, own computation, mission, Swiss↔Bharat glance, licence, conventions) |
| Ephemerides | 2.1 (four tiers, certification tables A–F, deep time) |
| Nodes and stars | 2.2–2.4 (uccas, pātas, Rāhu, upagrahas, 28 yogatārās) |
| Ayanāṃśa | 2.5 |
| Śāstra mathematics | 2.6 (jyā, epicycles, Kepler distances) |
| Engines | 2.7 (engine profiles) |
| Adhikāras | 2.8 (the 14 adhikāras) |
| Phenomena and eclipses | 3–5 |
| Lagna, bhāva, varga, daśā | 6 (short) |
| ΔT and epoch | 7 |
| Time measures | 8 (kalpa ledger, spanda lattice, time ladder, all short) |
| Pañcāṅga | 9 (incl. 100k calendar) |
| Generated tables | 10 (2026 places, SS places, ingresses, stations, pañcāṅga, eclipses 2025–50, saṅkrāntis, adhika months, ayanāṃśa/ΔT, lunar months) |
| Programming | 11–12 (API) |
| Research | 13 (anusandhāna) |
| Appendices | A–G |

Files: `parts/*.html`, `style.css`, `build.mjs`, `locate.py`, `gen-tables.cjs`, `gen-eclipses.cjs`.

---

## 4. New structure (edition 2)

Keep chapters 0–13 as **Khaṇḍa I: Gaṇita (ephemeris)** and add Khaṇḍas II–VI. Target: about 250–350 pages.

| Khaṇḍa | Title | New chapters |
|---|---|---|
| II | काल-विज्ञान: time science | 14 Kāla-sopāna (the full time ladder) · 15 Spanda-gaṇita and the lattice · 16 Kalpa, manvantara, Brahmā's clock · 17 Dual day paths, ahargaṇa and the lords · 18 Sūkṣma-kāla and varga time-resolution |
| III | उत्सव और मुहूर्त: festivals and muhūrta | 19 Utsava-nirṇaya (rules) · 20 The festival calendar 2026–2030 (tables) · 21 Muhūrta, the day's divisions and the avoided windows · 22 Saṅkalpa |
| IV | ज्योतिष-मापन: measured jyotiṣa | 23 Dṛṣṭi · 24 Bhāva and bhāva-bala · 25 Avasthā · 26 Bala (ṣaḍbala, aṣṭakavarga + śodhana, viṃśopaka, iṣṭa-kaṣṭa) · 27 Vargas (D1–D150, 24 vargas) · 28 Daśā systems · 29 Jaimini, Tājika, special lagnas, upagrahas, yogas, sahams · 30 Gocara |
| V | शास्त्र-भण्डार और शास्त्र-गणित: corpus and śāstra mathematics | 31 The library (editions, BPHS canon, Mahābhāṣya, Jyotirmīmāṃsā, Tantrasaṅgraha, paramparā registry) · 32 Gaṇita of the ācāryas, worked · 33 Kaṭapayādi and bhūta-saṅkhyā · 34 Veda, Upaniṣad and Purāṇa sources of the time ladder and names |
| VI | वेध, गुरुत्व और भौतिकी: observation, gravitation and physics | 35 Vedha-yantra (dhruva, kāla-dvāra, yantra, vedha-lekha, candra-vākya, parahita-madhyama) · 36 Text-tier phenomena not yet in edition 1 (ss-drishya, ss-udaya, ss-chaya, ss-parilekha, ss-graha yuti) · 37 Gurutva (the Moon by gravitation from SS numbers) · 38 Integrators and physics modules · 39 The other engines' own modules (Pūrṇāṅka, Vedic Ghaḍī, sphuta, BE-web, mangalkaalyantra, jyotish-deep-report) |
| — | — | Appendix H: complete module index (every file, one line, status) · Appendix I: the pages of the offline app |

Update §1.4 (the Swiss↔Bharat glance table) and the सार so that every new chapter appears there, all marked अतिरिक्त (nothing in Khaṇḍas II–VI exists in Swiss Ephemeris).

---

## 5. Task list, by chapter

Format of each task: **source files**, what to extract or run, and the output part file.

### Khaṇḍa II: काल-विज्ञान

**T-A1. Ch. 14 Kāla-sopāna, the full time ladder**
- Sources:
  - `corpus/sources/time-units.json`: the canonical chain, the alternative ladders, every attestation with file/line/verse, the conflicts, and the owner's decisions P1/P2 of 2026-10-08.
  - `kala-mana.js`, `kala-mana-data.js` (generated by `scripts/build-kala-mana.cjs`).
  - `math-core.js` `spandaPerAhoratra`, `paramanuPerAhoratra`, `spandaSeconds`.
- Output:
  1. A table of every unit from paramāṇu to Brahmā's life, with columns: unit (देवनागरी + IAST), ratio to the next unit, exact value in spandas, seconds, attestations with locus, and status (canonical / alternative ladder / claim-only, awaiting edition).
  2. The conflicts table, verbatim from the JSON.
  3. A note copied from the JSON's provenance that names which texts are not held locally.
- Part: `parts/14-kala-sopana.html`.

**T-A2. Ch. 15 Spanda-gaṇita and the lattice**
- Sources:
  - `spanda-ganita.js`: Sun, Moon and every pañcāṅga limb exact on the lattice.
  - `kala-dvara.js`: SPANDAS_PER_DAY = 328,050,000,000 and the integer civil door.
  - `math-core.js` `jdToAharganaSpandas`, `aharganaSpandasFromCivil`.
  - `lattice-invariants.test.js`: quote its asserted invariants as text; do not run it.
  - `surya-siddhanta-purnanka-engine/spanda-lattice.js`.
  - The KAAL lattice notes in `~/Desktop/KAAL-Sacred-Discovery/` (`LAKSHA_LATTICE_118098.md` etc.), presented as research, with status from the council record.
- Output:
  1. The factorisation 2⁷·3⁸·5⁸ and 1″ = 253,125 spandas.
  2. One worked day: today's pañcāṅga limbs in exact integers next to the float path, with their difference.
  3. A Pūrṇāṅka parity line.
- Part: `parts/15-spanda.html`.

**T-A3. Ch. 16 Kalpa, manvantara, Brahmā's clock**
- Sources: `ss-kalpa.js` (the full hierarchy; the 14 Manus, past sandhyās, mahāyugas), `kala-mana-page.js` (what the page shows).
- Output:
  1. The ledger for "today": years elapsed in Śveta-Vārāha and in the current Manu (Vaivasvata), the mahāyuga index, Kali years, and Brahmā's clock.
  2. A table of all 14 Manus with their status (passed / current / future), names from the module.
- Edition 1 §8.2 has a summary only; move it here in full and leave a pointer in §8.2.
- Part: `parts/16-kalpa.html`.

**T-A4. Ch. 17 Dual day paths, ahargaṇa and the lords**
- Sources: `math-core.js` `dualDayPaths` (sāvana/nākṣatra), `ss-ahargana.js` (ahargaṇa from a lunisolar date; lords of the day, month, year and horā by the text's integers).
- Output: the ahargaṇa of 1 Jan 2026 and of today, and the lords table for 2026 (varṣeśa, māseśa list, dineśa rule, horā sequence).
- Part: `parts/17-ahargana.html`.

**T-A5. Ch. 18 Sūkṣma-kāla**
- Source: `sukshma-kala.js` (the time resolution the vargas demand; the ℤ/27 × ℤ/9 lattice).
- Output: for each varga D1…D150, the arc and time width of one division, and the birth-time precision needed. Also `math-core.js` `placementPrecision`, `chartPrecision`, `vargaMarginArcsec`.
- Part: `parts/18-sukshma-kala.html`.

### Khaṇḍa III: उत्सव और मुहूर्त

**T-B1. Ch. 19 Utsava-nirṇaya, the rules**
- Sources:
  - `utsava.js` (saṅkrānti, ayana, festival days): list every festival it defines, its rule (which tithi, and in which kāla: sunrise, madhyāhna, pradoṣa, niśītha or aruṇodaya; the tie-breaks), and the source it cites.
  - `bharat-ephemeris-web/lib/utsavas.ts` and `lib/utsavas.test.ts` (quote the expectations).
  - `sphuta/engine-src/L4-vibhaga/utsava.ts`.
  - `surya-siddhanta-purnanka-engine/all-34-festivals-comparison.json` (34 festivals across engines, plus `compute-swiss-festivals.py` for the Swiss column).
- Output: one rule table, festival × engine, showing where the engines' rules differ (difference stated, not judged).
- Part: `parts/19-utsava-rules.html`.

**T-B2. Ch. 20 Festival calendar 2026–2030 (generated)**
- Write the generator `gen-utsava.cjs`, using `utsava.js` on the default tier and the dṛk tier.
- Sites: Ujjayinī, the Mahākāleśvara jyotirliṅga (23.1830, 75.7682: yantra/meridian.js, owner's rulings D13 2026-11-01 and 2026-11-13; the 23.1765, 75.7885 of edition 2 is withdrawn), plus Delhi, Vārāṇasī, Chennai and Kolkata. Ask the owner if he wants other cities.
- Columns: festival, date, the governing instant (tithi start/end, saṅkrānti instant), the rule satisfied, the tier, and the date per the other engines (from the 34-festival comparison) where available.
- Add the Ekādaśī, Pūrṇimā, Amāvāsyā, Pradoṣa and Saṅkaṣṭī lists for 2026–2027, if `utsava.js`/`panchanga.js` expose them.
- Part: `parts/20-utsava-tables.html`.

**T-B3. Ch. 21 Muhūrta**
- Sources:
  - `muhurta.js` (the day's divisions and the avoided windows, each with its source).
  - `math-core.js` `rahuKaal`, `abhijitMuhurta`, `tierAbhijit`, `scanAuspiciousMuhurtas`, `computeTithiDagdha`.
  - `bharat-ephemeris-web/lib/choghadiya.ts`, `horacycle.ts`, `muhurta.ts`.
  - `sphuta/engine-src/L4-vibhaga/`.
- Output:
  1. The 30 muhūrtas of day and night with their names and deities as the module gives them.
  2. Rāhu-kāla, yamagaṇḍa, gulika, abhijit, durmuhūrta, varjyam and amṛta-kāla, if present.
  3. A daily table for the 12 months of 2026 at Ujjayinī (one row a day, generated).
- Part: `parts/21-muhurta.html`.

**T-B4. Ch. 22 Saṅkalpa**
- Source: `math-core.js` `generateSankalpaText`.
- Output: today's saṅkalpa at Ujjayinī, with each element (kalpa, manvantara, yuga, saṃvatsara, ayana, ṛtu, māsa, pakṣa, tithi, vāsara, nakṣatra…) traced to the function that supplied it.
- Part: `parts/22-sankalpa.html`.

### Khaṇḍa IV: ज्योतिष-मापन (answer Q1–Q3 first)

**T-C1. Ch. 23 Dṛṣṭi**
- Sources:
  - `sphuta/engine-src/L7-yoga/drishti.ts`.
  - `vedic-ghadi` `aspects.py` (sphuṭa-dṛṣṭi in virūpas; the tests `test_aspects.py` give fixed values to quote).
  - `math-core.js` `computeShadbala`: its dṛk-bala term, and whether it is a placeholder. Check the code and say what it does.
  - `bharat-ephemeris-web/lib/` (grep `drishti`).
- Not dṛṣṭi: `math-core.js` `computeAspects` is a market-regime aspect function (`marketRegime`). Document it under Ch. 39 as what it is, not as Parāśarī dṛṣṭi.
- Output:
  1. The Parāśarī rule table: the full aspect for all; the special aspects of Maṅgala 4/8, Guru 5/9 and Śani 3/10.
  2. The sphuṭa-dṛṣṭi formula as each engine implements it.
  3. The cross-engine parity on 3 sample dates.
- Part: `parts/23-drishti.html`.

**T-C2. Daily dṛṣṭi and bhāva tables (generated, only if Q3 says so)**
- Write `gen-drishti.cjs` (or a Python generator outside the repo directory) producing, for every day of 2026 at 05:30 IST:
  - the graha→graha sphuṭa-dṛṣṭi matrix (virūpas);
  - the graha→bhāva aspects for the Ujjayinī chart of that moment.
- Print monthly summary pages; put the full daily data in `data/drishti-2026.json` next to the document and give its SHA-256.

**T-C3. Ch. 24 Bhāva**
- Sources:
  - `math-core.js` `bhavaModel`, `bhavaMadhyasFrom`, `bhavaSandhisDeg`, `bhavaIndexForLongitude` (Śrīpati).
  - `vedic-ghadi` `bhava.py` (+ `test_bhava.py`, `test_bhava_digbala.py`).
  - `sphuta` `L3-akasha/lagna-bhava.ts`.
  - `purnanka-bhava-guna-engine.js`.
- Output: the definitions, a worked chart, the bhāva-bala components, and a parity table.
- Part: `parts/24-bhava.html`.

**T-C4. Ch. 25 Avasthā**
- Sources: `vedic-ghadi` `avastha.py` (+ `test_avastha.py`), `bharat-ephemeris-web/lib/avastha.ts`.
- Output:
  1. Every avasthā family the code implements, with its BPHS locus from `corpus/bphs/canon.json`.
  2. A worked chart.
  3. If Q1 says "daily", a 2026 daily table via a generator.
- Part: `parts/25-avastha.html`.

**T-C5. Ch. 26 Bala**
- Sources:
  - `vedic-ghadi` `shadbala.py` (the full contract; see memory note *vedic-ghadi client-report API*), `ashtakavarga.py` (+ śodhana tests), `vimshopaka.py`, `maitri.py`.
  - `math-core.js` `computeShadbala`, `computeAshtakavarga`, `computeAshtakavargaShodhana`.
  - `sphuta` `L6-bala/*` (amsha-bala, ashtakavarga, av-pravesha, ishta-kashta, shadbala).
  - `bharat-ephemeris-web/lib/shadbala.ts`, `ashtakavarga.ts`, `ashtakavarga-prastara.ts`.
  - `purnanka bala-physics.js`.
- The kāla term: `math-core.js` `computeShadbala` sets `const kala = 45` (a constant). State that as fact. The full kāla-bala lives in `vedic-ghadi` and `sphuta`, so document those.
- Output:
  1. A component table (sthāna, dig, kāla, ceṣṭā, naisargika, dṛk) per engine: implemented / constant / absent.
  2. A worked chart.
  3. The required rūpas.
- Part: `parts/26-bala.html`.

**T-C6. Ch. 27 Vargas**
- Sources:
  - `math-core.js` `computeVarga`, `computeNadiAmsha`.
  - `vedic-ghadi` `vargas.py`.
  - `bharat-ephemeris-web/lib/varga.ts`, `varga-d144.ts`, `varga-d150.ts`.
  - `surya-siddhanta-purnanka-engine/parashara-hora-vargas.js` (24 vargas).
  - BSE (16 vargas + D81).
  - `sphuta` `L4-vibhaga/varga.ts`, `amsha-format.ts`.
- Output: a table of each varga, its rule, its BPHS locus and which engines carry it; plus a worked chart in all vargas.
- Part: `parts/27-varga.html`.

**T-C7. Ch. 28 Daśā**
- Sources:
  - `dasha.js` (Viṃśottarī, 5 levels).
  - `kalachakra.js` (BPHS 46.52–46.100 on the 108-cell lattice).
  - `math-core.js` Yoginī, `vimshottariTier`, `dashaBreathCount`, `vimshottariBreathTable`.
  - `sphuta` `L5-kalacakra/*` (dwi-saptati, shoola, other-dashas).
  - `bharat-ephemeris-web/lib/dasha-*.ts` (Kālacakra, Nārāyaṇa, Śūla, the catalogue).
  - `surya-siddhanta-purnanka-engine/parashara-dasha-engine.js`.
- Output: the catalogue of every daśā system with its source and engine, and a worked chart's current periods in each.
- Part: `parts/28-dasha.html`.

**T-C8. Ch. 29 Jaimini, Tājika, special lagnas, upagrahas, yogas, sahams**
- Sources:
  - `math-core.js` `computeJaiminiCharaKarakas`, `computeArudhaPadas`, `computeArgala`, `computeSpecialLagnas`, `computeUpagrahas`, `kalaUpagrahaParts`, `computeBhriguBindu`, `computeInduLagna`, `computePushkaraAndMrityuBhaga`, `computeClassicalYogas`, `computeBirthDoshasAndShanti`.
  - `vedic-ghadi` `jaimini.py`, `varshaphala.py`, `upagraha.py`, `yogas.py`, `zones.py`.
  - `bharat-ephemeris-web/lib/` (tajika, jaimini-*, arudha, graha-yuddha, prashna, chakra-sarvatobhadra, chakra-kota, kp, karakas, dosha, yogas).
  - `sphuta` `L7-yoga/*`, `L4-vibhaga/sahama.ts`, `pushkara.ts`, `mrityu-bhaga.ts`, `kakshya.ts`, `tithi-pravesha.ts`.
- Output: an inventory table (feature × engine × source locus) and worked outputs.
- Part: `parts/29-jaimini-tajika-yoga.html`.

**T-C9. Ch. 30 Gocara**
- Sources: `surya-siddhanta-purnanka-engine/purnanka-gochar-transits.js`; the transit overlay in `e2e-transit-regression.mjs` (quote it, do not run it).
- Output: the 2026 gocara of Śani, Guru and Rāhu through the rāśis and nakṣatras (generated); the vedha rules if implemented.
- Part: `parts/30-gocara.html`.

### Khaṇḍa V: शास्त्र-भण्डार और शास्त्र-गणित

**T-D1. Ch. 31 The library**
- Sources and what to report:

  | Source | Report |
  |---|---|
  | `editions/*.html` (12) | Each edition: what it holds and its verse/sūtra count, counted from the file |
  | `corpus/bphs/` (README, canon.json, witness-a/b, witness-report.json, pending-verses.md, treatments/) | The two-witness canon (3,943 verses per the record; re-count from canon.json) |
  | `corpus/mahabhashya/` (8 adhyāya files, manifest, paspaśā, śivasūtra) | Which adhyāyas are present or absent per the manifest |
  | `corpus/jyotirmimamsa/eclipses.json`, `readings.json` | The ancestors' eclipse readings |
  | `corpus/sources/tantrasangraha-transcriptions.md` | |
  | `corpus/surya-siddhanta/numbers.json`, `yogatara.json` | |
  | `corpus/parampara/registry.json`, `graha.json`, `samskara.json`, `etext-lines.json` | |
  | `corpus/research/*.json` | |
  | `scripts/library/`, `sync_library.py` | The build-enforced library |

- Output: a catalogue table with text, ācārya, period (as the record gives it), extent held locally, what the engine takes from it, and file.
- Part: `parts/31-granthagara.html`.

**T-D2. Ch. 32 Gaṇita of the ācāryas, worked**
- Source: `math-core.js` (one worked call and output each):

  | Ācārya | Functions |
  |---|---|
  | Āryabhaṭa | `aryabhataSineTable`, `aryabhataKuttaka`, `aryabhataPi`, `aryabhataJya`, `aryabhataKotiJya`, `aryabhataMandaCorrection`, `aryabhataSighraCorrection`, `aryabhataRationalKernel`, `compareKernels` |
  | Brahmagupta | `brahmaguptaBhavana`, `brahmaguptaQuadrilateralArea`, `brahmaguptaZeroAlgebra` |
  | Bhāskara | `bhaskaraChakravala`, `bhaskaraDifferentialElement` |
  | Mādhava | `madhavaSineSeries`, `madhavaCosineSeries`, `madhavaPiSeries`, `madhavaParidhiVerseDecode` |
  | Bhūta-saṅkhyā | `bhutasamkhyaPlaceValue` |
  | Piṅgala | `pingalaMeruPrastara`, `pingalaMatrameru`, `pingalaPratyayaBinary`, `pingalaNashtam`, `pingalaUddhistam` |
  | Baudhāyana | `baudhayanaSquareRoot2`, `baudhayanaPythagoreanTriple`, `baudhayanaCircleSquareTransform` |

  Also `computeSuryaSiddhanta14Adhikaras`.
- Pair each with its verse from the matching edition in `editions/`.
- Edition 1 §2.6 covers only jyā and epicycles; extend it here.
- Part: `parts/32-acarya-ganita.html`.

**T-D3. Ch. 33 Kaṭapayādi and bhūta-saṅkhyā**
- Sources: `katapayadi.js` (exact, BigInt), `math-core.js` `katapayadiEncodeInteger`/`Decode`, `encodeCoordinatePair`, `paniniHash`; `candravakya.js` (the Moon's vākyas regenerated from a canon's numbers).
- Output: decoding tables of the known verses (Mādhava's paridhi verse; the candra-vākyas), each with the decoded number and its check.
- Part: `parts/33-katapayadi.html`.

**T-D4. Ch. 34 Veda, Upaniṣad and Purāṇa sources (answer Q4 first)**
- Sources: `corpus/sources/time-units.json` attestations; `corpus/parampara/registry.json`; `corpus/research/library-sweep.json` and `generator-2-search.json`; the KAAL research stream and MAHAKAAL-GANITA (230 propositions), each with its status from the ledger; and the owner's folder named in Q4.
- Output:
  1. Text-by-text: what was taken (unit, name, constant or rule), with locus, held-locally or claim-only, and status.
  2. One paragraph, once: the decoding of the Sanskrit-coded mathematics is ongoing.
- Part: `parts/34-veda-purana.html`.

### Khaṇḍa VI: वेध, गुरुत्व और भौतिकी

**T-E1. Ch. 35 Vedha-yantra**
- Sources:
  - `VEDHA-YANTRA-DESIGN-2026-10-07.md` (the slices).
  - `dhruva.js`, `kala-dvara.js`, `yantra.js` (instruments on the owner's latitude), `vedha-lekha.js` (the ledger, its seal and its certifier).
  - `candravakya.js`, `parahita-madhyama.js` (Āryabhaṭa integers, Śakābda-saṃskāra, Parameśvara's two fractions).
  - `panchanga.js` (the sovereign engine's pañcāṅga).
  - `corpus/vedha/README.md` and `LEDGER.md` (the owner's own śaṅku and kapāla record; report its N and dates exactly).
  - The `vedha.html` page.
- Part: `parts/35-vedha.html`.

**T-E2. Ch. 36 Text-tier phenomena missing from edition 1**
- Check edition 1, chapters 3–5, first, then add what is missing:
  - `ss-drishya.js`: heliacal rising and setting of planets and junction stars (SS ch. 9), the Moon's last morning and its first evening (10.1, 10.5), with a 2026 table.
  - `ss-udaya.js`: rising-times, kālāṃśa, candra-darśana.
  - `ss-chaya.js`: the tripraśna shadow chain, with today's noon shadow at Ujjayinī.
  - `ss-parilekha.js`: the eclipse drawn, with a figure for the 2026 eclipses.
  - `ss-graha.js`: the chapter-7 yuti (conjunctions) and graha-yuddha.
- Part: `parts/36-ss-phenomena.html`.

**T-E3. Ch. 37 Gurutva**
- Sources: `gurutva.js`, `gurutva-purna.js` (the owner's complete force law from SS starting states), `gurutva-candra.js`, `gurutva-purna-candra.js` (generated), `corpus/gurutva/*.json`, `scripts/derive-gurutva*.cjs`.
- Output: the derived periodic terms against the text's mean Moon and the dṛk Moon, as recorded in the JSON.
- Part: `parts/37-gurutva.html`.

**T-E4. Ch. 38 Integrators and physics modules**
- Sources: `dop853-nbody.js`, `ias15-integrator.js`, `radau.js`, `variational-stm-solver.js`, `lunar-euler-libration.js`, `eop-first-principles.js`, `metric-time-integrator.js`, `sovereign-master-physics.js`, `elp-moon.js` (ELP/MPP02, 35,901 terms), `vsop87-full.js`, `precision-ephemeris.js`, `siddhanta-bija.js`, `quantum-bija.js`.
- Per module: purpose, method and status (in production path / research). Take `quantum-bija.js` status from the memory record: it is a DE440 residual copy and is not used in the dṛk claim.
- Part: `parts/38-bhautiki.html`.

**T-E5. Ch. 39 The other engines' own modules**
- For each repository: its `git log -1`, then one table of modules (file, purpose, one worked output where cheap).

  | Engine | Path | Modules |
  |---|---|---|
  | Sūrya-Siddhānta Pūrṇāṅka | `~/Projects/surya-siddhanta-purnanka-engine` | paramparik-ganita, bhrigu-chakra-samhita, kala-chakra-cosmic, navagraha-mandala, sriyantra-resonances, brahmanda-expansion, cosmic-constants, spanda-lattice, nbody-engine, drik-tier, gochar, panchanga, siddhanta-advanced, parashara-advanced |
  | Vedic Ghaḍī | `~/Projects/vedic-ghadi/backend` | 25 modules |
  | sphuta | `~/Projects/sphuta/engine-src` | layers L0–L10 |
  | bharatephemeris.com | `~/Projects/bharat-ephemeris-web/lib` | about 100 modules |
  | mangalkaalyantra | `~/Projects/mangalkaalyantra` | |
  | jyotish-deep-report | `~/Projects/jyotish-deep-report` | the report pipeline and its release checks |
  | Bhārat Sovereign Engine | `~/Desktop/BHARAT-SOVEREIGN-ENGINE` | src/scripts/harnesses |

- Pūrṇāṅka dṛk tier: three defects were found on 18 Oct 2026 and the owner has not yet decided on them. Report its numbers with "as of commit X" and do not certify them.
- Part: `parts/39-anya-yantra.html`.

**T-E6. Appendix H, the module index**
- One row per source file in all 7 codebases (path, lines, one-line purpose from its header comment, tier/status).
- Generate it with a script that reads headers; do not hand-write it.
- Part: `parts/12-appendix-h.html`, placed after `11-appendix.html` in the sort order.

**T-E7. Appendix I, the app's pages**
- For each page: `index.html`, `panchang.html`, `siddhanta-panchanga.html`, `ganita-shala.html`, the kāla-māna section, `vedha.html`, `museum.html`, `library.html`, `shunyabheda.html`.
- Give its purpose, the modules it loads and one screenshot. Serve on port 8790 (`serve.py`), not 8765, which is the hermes API.

---

## 6. Build and file naming

- Parts are concatenated in sorted filename order. Edition 1 uses `00…11`. New parts must sort after `10-research.html` and before `11-appendix.html`, so use the prefix `10b-`, `10c-`, …, or rename the appendix to `90-appendix.html`.
- Chapter `<h1>`s need `id="s14"` and so on; `<h2>` `id="s14-1"`; `<h3>` `id="s14-1-1"`. The TOC and PDF outline are built from these ids.
- Use the existing classes in `style.css`: `.shastra` (verse box), `.extra` (अतिरिक्त box), `.limit` (मर्यादा box), `table.small`, `td.n`, `.note`, `pre`, `.k`.
- Build. Run from `docs/bharat-ephemeris-doc/`, with Python by absolute path and `-I`:
  ```
  node build.mjs
  ~/.local/bin/python3.12 -I locate.py
  node build.mjs --pages pages.json
  ~/.local/bin/python3.12 -I locate.py --merge
  ```
- `locate.py --merge` removes the heading markers and writes the PDF outline. Check that it prints `missing []` and `markers removed N left 0`.

---

## 7. QA before handing back

1. Scan the PDF text for `NaN`, `undefined`, `Infinity`, `[object` and `${`. A `null` inside API signatures is allowed.
2. Every TOC number equals the page its heading is on. Reuse the check from the edition-1 session: compare `get_toc()` against page text.
3. Every table has a caption with its source and the date or commit.
4. Render every page at 50 dpi into contact sheets and look at all of them: no overflow, no empty half-pages before a table, no orphan headings.
5. Re-run each generator twice: identical output, so it is deterministic.
6. Update the सार, §1.4 and §0.1 (editing history: "Edition 2, <date>, Khaṇḍas II–VI added").
7. List in `FINDINGS.md` everything that crashed, disagreed between engines, or was a constant or placeholder. Do not hide it and do not fix it.
8. No commit. Hand the PDF to the owner; he decides.

---

## 8. Order of work

1. **Phase T:** the transcript harvest (§2A). Hand `harvest/INDEX.md` to the owner. This replaces Phase 0, because the transcripts answer Q2–Q4. Ask about Q1 only if it is still open.
2. **Phase 1, Khaṇḍa II (time):** T-A1…A5.
3. **Phase 2, Khaṇḍa III (utsava, muhūrta):** T-B1…B4.
4. **Phase 3, Khaṇḍa IV (jyotiṣa measurements):** T-C1…C9, together with the harvested dṛṣṭi, bhāva, avasthā, kalā and bala rows.
5. **Phase 4, Khaṇḍa V (corpus, ācārya gaṇita, Veda/Upaniṣad/Purāṇa):** T-D1…D4, together with the harvested veda, upanishad and purana rows.
6. **Phase 5, Khaṇḍa VI + appendices:** T-E1…E7, plus Appendix J: the session-record index (every harvested item printed in the document, with its pointer and status).
7. **Phase 6:** the सार/§1.4/§0 update, full QA, and the build.

Show the owner the PDF after each phase.
