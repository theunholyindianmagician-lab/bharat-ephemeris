# corpus/bphs — the verse text the Parāśara edition is pinned to

The text is an ancient **public-domain** classical work (*Bṛhat Parāśara Horā Śāstra*); no third party owns the verses. For textual quality we corroborate two independent digital copies of it, labelled **witness-a** and **witness-b**.

Built by `scripts/library/bphs_witness.py` → `bphs_canon.py` → `rebuild_bphs_edition.py` (audit of 2026-09-21).

| file | content |
|---|---|
| `witness-a.json` | **witness-a** — one independent digital copy of *बृहत्पाराशरहोराशास्त्रम्* (one markup file per chapter, used 2026-08-11), parsed with chapter-title lines excluded and notes/URLs stripped |
| `witness-b.json` | **witness-b** — a second independent digital copy (HTML pages in chapter order, used 2026-09-21) used for corroboration |
| `witness-report.json` | per chapter: verse counts in both witnesses, verses agreeing (similarity ≥ 0.8), and which witness-a pages repeat another chapter |
| `treatments/*.md` | the commentaries supplied on 2026-09-21 for the 218 verses whose text was restored or replaced ("#### VERSE c.n" sections in the pipeline's markdown format: पदच्छेद-अन्वय · हिन्दी भावार्थ · English rendering · गणित/तकनीक · उदाहरण · हमारा डिकोड), written under `tribev2/bphs-book/style-prompt.md` + `dossier.md` rules; injected by `scripts/library/bphs_fill_pending.py --inject` |
| `canon.json` | the pinned text: witness-a base; chapters **16, 18, 20, 22, 23, 35** (witness-a copy repeats another chapter) and **25** (padded with 34 verses of chapter 24) taken from witness-b. 97 chapters, **3,943 verses**, witness recorded per verse |

Findings that drove this: the earlier build (3,985 "verses") counted 80 chapter-title lines as verses, and in 39 chapters the title line had displaced the real verse of the same number; seven chapters carried another chapter's text because witness-a does. The rebuilt edition keeps every commentary whose verse text is unchanged (3,725) and the 218 verses whose text was restored or replaced received new commentary on 2026-09-21 (`treatments/`). To regenerate those with the book's Grok pipeline instead: `grok login --device-code`, then `BPHS_PIPELINE_DIR=<the pipeline directory> python3 scripts/library/bphs_fill_pending.py --grok` (it writes into `treatments/`), then `--inject`.

## Provenance and terms

- The *Bṛhat Parāśara Horā Śāstra* is an ancient classical work in the **public domain**; the verses are not owned by any third party. The two digital copies used here (**witness-a**, **witness-b**) are faithful copies of that ancient text (मूल संस्कृत पाठ, प्राचीन, सार्वजनिक धरोहर), retained only as independent witnesses for textual corroboration; no usage restriction or other third-party licence is asserted over the verse text.
- Changes made to the witnesses before pinning: `<ref>` notes and URLs stripped, chapter-title lines removed from the verse sequence, and the two copies merged chapter by chapter into `canon.json` (witness recorded per verse).
