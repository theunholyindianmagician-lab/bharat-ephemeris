# tantra · the scripts that write the records

Every record in `yantra/*.json` (and `yantra/patha/corpus/gurutva/sarani.*`, `yantra/patha/corpus/parampara/samskara.json`, the calendar manifests) is written only here, never by hand. Each script names its inputs; `_roots.js` is the one place they are found:

| root | what | default |
|---|---|---|
| `YANTRA`, `PATHA`, `TULANA` | this repository | — |
| `BEO_ARCHIVE` | the archived `bharat-ephemeris-offline` checkout (math-core, siddhanta-tier: the owner's dṛk series the measured records were fitted against; the library and its downloads) | `~/Projects/bharat-ephemeris-offline` (tag `raksha/2026-10-30-pre-ekayantra`, main 8175e8b) |
| `BSE_ROOT` | Bhārat Sovereign Engine data: the owner's n-body series, the DE440 reference set | `~/Desktop/BHARAT-SOVEREIGN-ENGINE` |
| `MAHAKAAL_ROOT` | the research runs (sarva-parīkṣā grids, bīja-siddhi fits) | `~/Mahakaal` |
| `ANDA_ROOT` | the archived anda engine (fixtures) | `~/Projects/anda-purnanka-engine` |
| `DE432S` | NASA-JPL DE432s kernel (comparison only) | `~/de432s.bsp` |

Generated inputs (`sandarbha-*.json`, `*.bin`) are not tracked; their generators are here. `bandha/` builds the bandha records and the NASA compares' frames; `bija-mapana/` seals the bīja record; `bija-tantra/` the owner's n-body series fits; `gurutva/`, `gurutva-bija/` the gravity tier; `patha/` the text tier's records (paramparā, measured forms, the 100,000-year calendar manifests).
