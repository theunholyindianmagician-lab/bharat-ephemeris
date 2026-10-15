# corpus/mahabhashya — Patañjali, Vyākaraṇa-mahābhāṣya (Kielhorn text)

## Source

- **Text:** Patañjali, *Vyākaraṇa-mahābhāṣya*, in the edition of **Franz Kielhorn** (Bombay 1880–1885), revised by
  K. V. Abhyankar (Poona 1972–1996). The Kielhorn text is in the **public domain**.
- **Digital text:** the **GRETIL** e-text `sa_pataJjali-vyAkaraNamahAbhASya.txt` (plain transformation, version
  2020-07-31; data entry George Cardona, formatting Masato Kobayashi). GRETIL distributes this transcription under
  CC BY-NC-SA 4.0. **The owner decided (2026-10-15) to proceed with it.** The file's SHA-256 and size are recorded in
  `manifest.json`.
- **Adhyāya 4** (absent from the e-text above) is built from a per-sūtra Devanāgarī text of the bhāṣya
  (`mahabhashya_build.py --sutra-json <file> --adhyaya 4`): verbatim saṃhitā with the source's own structural headings,
  two counted encoding repairs, and every doubtful line marked पाठ अनिश्चित (see `adhyaya-4.json` meta and part `uncertain`).

## What is here

| file | contents |
|---|---|
| `paspasa.json` | the Paspaśāhnika (introductory āhnika) |
| `shivasutra.json` | the Śiva-sūtra (akṣarasamāmnāya) āhnika |
| `adhyaya-1.json` … `adhyaya-8.json` | the sūtra-bhāṣya, one section per Pāṇini sūtra (or sūtra range) commented |
| `manifest.json` | source checksums, per-file and total counts |

The Sanskrit is **verbatim** from the e-text (IAST, pausa-segmented). The only change is that runs of whitespace
are collapsed to one space; nothing is normalised, corrected or generated. Editorial marks that the e-text itself
carries (Rohatak variants "(r: …)", square brackets, "*") are kept as they stand. Each part carries the e-text's own
Kielhorn (`ka_<vol>,<page>.<line>`) and Rohatak (`ro_…`) references, quoted as given (a few are irregular in the
e-text and are shown as they stand). The build checks that the segments account for every character of the text body.

## English

The `en` field of a chunk is an **LLM-assisted gloss (qwen2.5) — not a scholarly translation**, made by a local
model (ollama `qwen2.5:14b`, temperature 0.1, literal-rendering prompt, meta-commentary rejected). Each chunk keeps
the hash of the Sanskrit it glosses, so a gloss can never drift onto other text. Chunks without `en` are shown as
"gloss pending" in the edition.

## Scripts

```sh
D=$(mktemp -d /tmp/mbh-src.XXXXXX)        # untrusted download: own empty dir, never run anything from it
curl -o $D/mbh.txt https://gretil.sub.uni-goettingen.de/gretil/corpustei/transformations/plaintext/sa_pataJjali-vyAkaraNamahAbhASya.txt
python3 -I scripts/library/mahabhashya_build.py --source $D/mbh.txt     # (re)build the corpus; keeps existing glosses
nohup python3 -I scripts/library/mahabhashya_gloss.py > /tmp/mahabhashya-gloss.log 2>&1 &   # resumable gloss job
python3 -I scripts/library/mahabhashya_gloss.py --status                 # glossed / total
python3 scripts/library/sync_library.py [--check]                         # render the edition pages, dataset, card
```
