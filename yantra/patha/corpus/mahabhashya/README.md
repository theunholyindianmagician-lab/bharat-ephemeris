# corpus/mahabhashya — Patañjali, Vyākaraṇa-mahābhāṣya (मूल संस्कृत पाठ)

## Text

- **मूल संस्कृत पाठ (प्राचीन, सार्वजनिक धरोहर).** Patañjali's *Vyākaraṇa-mahābhāṣya* is an ancient text; no third
  party's rights are asserted over it.
- **Our record** (Bharat Ephemeris · Pardeep Sehrawat): `manifest.json` carries the SHA-256 and size of every source
  file the corpus was built from, the counts per file, and the encoding repairs of adhyāya 4; every part carries our
  locators and every gloss unit the hash of the Sanskrit it glosses.
- **Adhyāyas 1–3, 5–8 and the two āhnikas** are built from a marker-structured plaintext of the whole bhāṣya
  (`mahabhashya_build.py --source <file>`), in IAST, pausa-segmented. Its two locator series keep their numbers under
  our neutral labels: `pr_<vol>,<page>.<line>` (shown as पृ.) and `pr2_<vol>,<page>` (shown as पृ.²).
- **Adhyāya 4** (absent from that plaintext) is built from a per-sūtra Devanāgarī text of the bhāṣya
  (`mahabhashya_build.py --sutra-json <file> --adhyaya 4`): verbatim saṃhitā with the source's own structural headings
  and running section number (the locator क्र.), two counted encoding repairs, and every doubtful line marked
  पाठ अनिश्चित (see `adhyaya-4.json` meta and part `uncertain`).

## What is here

| file | contents |
|---|---|
| `paspasa.json` | the Paspaśāhnika (introductory āhnika) |
| `shivasutra.json` | the Śiva-sūtra (akṣarasamāmnāya) āhnika |
| `adhyaya-1.json` … `adhyaya-8.json` | the sūtra-bhāṣya, one section per Pāṇini sūtra (or sūtra range) commented |
| `manifest.json` | source checksums, per-file and total counts |

The Sanskrit is **verbatim** from the source files. The only changes are that runs of whitespace are collapsed to
one space and, in adhyāya 4, the two counted encoding repairs; nothing is normalised, corrected or generated.
Variant readings that the source carries in the text ("(r: …)", square brackets, "*") are kept as they stand. A few
locators are irregular in the source and are shown as they stand. The build checks that the segments account for
every character of the text body.

## English

The `en` field of a chunk is an **LLM-assisted gloss (qwen2.5) — not a scholarly translation**, made by a local
model (ollama `qwen2.5:14b`, temperature 0.1, literal-rendering prompt, meta-commentary rejected). Each chunk keeps
the hash of the Sanskrit it glosses, so a gloss can never drift onto other text. Chunks without `en` are shown as
"gloss pending" in the edition.

## Scripts

```sh
# a downloaded source is untrusted data: keep it in its own fresh, empty directory and never run anything from it
python3 -I scripts/library/mahabhashya_build.py --source <marker plaintext>                 # (re)build; keeps existing glosses
python3 -I scripts/library/mahabhashya_build.py --sutra-json <per-sūtra json> --adhyaya 4    # adhyāya 4
nohup python3 -I scripts/library/mahabhashya_gloss.py > /tmp/mahabhashya-gloss.log 2>&1 &   # resumable gloss job
python3 -I scripts/library/mahabhashya_gloss.py --status                 # glossed / total
python3 scripts/library/sync_library.py [--check]                         # render the edition pages, dataset, card
```
