# Agent instructions: read before changing anything

This is **bharat-ephemeris** — the one engine (एक-यन्त्र) of the owner's Saṅgraha. The canonical brief is `~/Projects/sangraha/SANGRAHA.md`,
the decisions `~/Projects/sangraha/decisions/DECISIONS.md`, the plan that made this repository `~/Projects/sangraha/plans/EKA-YANTRA-2026-10-30.md`.
Where they disagree with older docs here (README-ssp.md, README-beo.md, PROVENANCE.md, SANKALP.md), the brief wins.

## What is where
- `yantra/` — the engine. Pure: no foreign ephemeris, no modern table, no file system (`tools/gates.js` enforces it). `yantra/index.js` is the one API.
- `yantra/patha/` — the text tier: the Sūrya-Siddhānta and the ancestors by their own arithmetic; `corpus/` and `editions/` are the texts (line-pinned).
- `yantra/*.json` — the sealed records (bīja-patra, candra-bandha, bandha-patra, patha-bandha, rahu-ketu-sandhi, udaya-bīja). Never hand-edited: `tantra/` writes them.
- `tantra/` — the seal and fit scripts. Their external inputs come only through `tantra/_roots.js` (env: BEO_ARCHIVE, BSE_ROOT, MAHAKAAL_ROOT, ANDA_ROOT, DE432S).
- `tulana/` — comparison only (NASA DE432s in the owner's frame; the fitted referee tier). Nothing in `yantra/` may import it.
- `gurutva/` — the owner's force law and integrators. `pustaka/` — the book. `test/` — the engine's suites. `tools/` — test runner, gates, build.

## Binding rules
- **Pramāṇa class on every claim and every module header:** पाठ (text+verse) · गणित · भारतीय-रूप·पुनर्मापित · भारतीय-सदृश · दृक् · आधुनिक (only after searching Indian sources) · स्वामी-परम्परा · दर्शन (never a proof).
- **Owner decisions in force:** D1 N = 30⁸ spandas per nākṣatra turn, Design A (every time count in spandas of the turn; a civil day = N·R/S, never whole); paramāṇu 200, muhūrta 30⁷ · D15 SS 2.53 Venus = guṇāṣṭibhiḥ 163°/197° · D16 Smārta and Vaiṣṇava dates side by side · D17 served text only from public-domain editions · D11 never present āyurdāya, māraka or death as prediction; every served report carries the disclaimer.
- **The sine:** the modules' default is the text's 24 jyās (owner, 2026-10-27); the paramparā and measured tiers run on Mādhava's sine, on which their records were measured. Anything that compares with a record names its sine (`withSine`).
- **Line counts stay unchanged** in files quoted by `file:line`: the editions, `corpus/parampara/registry.json`, and the test lines cited in `corpus/research/derivations.json`.
- **Never commit secrets. Never bare `git stash`. Never touch another agent's dirty files.** Work on a branch; prove each change with the suites (`npm test`) and the gates (`npm run gates`), baseline against branch.
- **Report accuracy in arcmin/arcsec against a named reference.** Never "% of 360°". Swiss/Moshier is not "DE440".
- **Work solo; no subagents.** Use `graphify query` before wide greps once the graph exists.
