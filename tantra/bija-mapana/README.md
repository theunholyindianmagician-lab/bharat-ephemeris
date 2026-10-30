# बीज-मापन — how bija-patra.json is measured

The record is measured against the owner's own sky (Bharat Ephemeris `siddhanta-tier.js`, its dṛk tier: the series fitted to the
owner's EIH-1PN N-body), 1850–2150, on two interleaved grids: `fit` (every 7.3125 days) and `holdout` (half a step later, never fitted).

| step | script | what it does |
|---|---|---|
| 1 | `gen-sandarbha.js` | samples the owner's sky (civil time) on both grids → `sandarbha-1850-2150.json` |
| 2 | `gen-kala.js` | the civil-day lag (kāla-bīja, seconds) the sky used at each instant → `sandarbha-kala.json` |
| 3 | `KALA=1 SLOTS=slots-kala.json node fit-ssp.js` | stage 1: the paramparā's slots (dhruva, bīja, vṛddhi on every mean, mandocca, pāta; paridhi) by Levenberg–Marquardt, in uniform time |
| 4 | `./run-all.sh terms-final.json` | stage 2: the phala terms, Sun → Rāhu → five → Moon (greedy selection on a mixed train/validation split, Poisson terms, damped Gauss–Newton re-solves, the plane's own terms for latitudes) |
| 5 | `node seal-patra.js terms-final.json` | the kāla-bīja knots, the holdout score through the engine's civil path, sha256 → `../../bija-patra.json` |
| 4b | `gen-ghana.js` ×6 shards, then `DENSE=1 SKIP_LAT=1 MOON_WIDE=1 FROM=… node fit-terms.js moon` | the Moon's longitude on the owner's sky every 2 days (no alias above 4-day periods): the text's even/odd epicycle (paridhi ∝ \|jyā k\|) leaves odd harmonics of the anomaly (7g ≈ 1.5″, 9g, 11g …) that a coarse grid hides |
| 4c | `AUG=1 MOON_WIDE=1 KALA=1 … node fit-terms.js moonlat` | the Moon's latitude with time-proportional terms (the plane's slow turning) |
| – | `gen-pariksha.js` ×6, `eval-pariksha.js ssp anda sarani:<dir>` | the INDEPENDENT test grid (every 5.1 d, uniform time, incommensurate with all fitting grids) and the three-engine score; `mk-fixture.js` cuts the 60-instant gate fixture from it |
| – | `diag2.js`, `bins-p.js`, `pgram-dense.js`, `scan-*.js` | residual by bins, dense periodograms with argument matching |

The scripts were run from `~/Mahakaal/bija-siddhi/` (absolute paths inside point there and at the two sibling engines). Full fit ≈ 10 min
on one core. `test-bija.js` (10 gates) checks the sealed record on 60 holdout instants.

**Lesson recorded (2026-10-21):** the half-offset holdout (fit grid + 3.656 d) shares the fit grid's spacing, so it cannot see even-multiple
aliases — a lunar fit once looked 1.9″ there and was 7″ between. Score on the independent grid, fit fast terms on the dense grid.
Final independent-grid rms (″, lon/lat): Sun 0.24 · Moon 0.47/0.29 · Mars 0.51/0.39 · Mercury 0.74/0.91 · Jupiter 0.14/0.09 · Venus 0.57/0.62 · Saturn 0.39/0.08 · Rāhu 0.00.
