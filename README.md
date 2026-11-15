# bharat-ephemeris · एक-यन्त्र

The one engine: the Sūrya-Siddhānta pūrṇāṅka engine on the spanda lattice **N = 30⁸ = 656,100,000,000 spandas per nākṣatra turn** (owner decision D1, 2026-10-29), with its text tier, the bīja tier, the closed system of the text's integers, the Rāhu–Ketu crossing tracks, the udaya-bīja frame, the five limbs of time, the bhāvas, the vargas and the daśās — pure integers and exact rationals, no foreign ephemeris, no modern table.

Born 2026-10-30 from two histories joined with `git filter-repo`: `surya-siddhanta-purnanka-engine` (the engine) and `bharat-ephemeris-offline` (the text tier, the texts, the book). Their old READMEs are kept as history in `pustaka/history/README-ssp.md` and `pustaka/history/README-beo.md`.

```
yantra/            the engine (yantra/index.js is the API)        pure; gate 2 keeps it so
yantra/patha/      the text tier, corpus, editions                 line-pinned texts
yantra/*.json      the sealed records                              written only by tantra/
tantra/            seal and fit scripts                            external inputs via tantra/_roots.js
tulana/            comparison only (NASA DE432s in our frame)      never imported by yantra/
gurutva/           the owner's force law and integrators
pustaka/           the book generator (edition 2 sources)
test/ tools/       suites; test runner, gates, build
```

Run it:

```bash
npm test             # 13 runs: the 10 legacy test/test-*.js files, the door tests test/*.test.js, the text tier yantra/patha/*.test.js, gurutva/*.test.js
npm run gates        # the eleven gates: lattice, walls of yantra/, no foreign kernel, pinned lines, seals, pramāṇa headers, D11, nothing generated tracked, rule 17, test assertions, the aside boundary (--report lists without failing)
node -e "const Y = require('./yantra'); console.log(Y.evaluateOmniCosmicSystem({ ahargana: 1872865 }).planets.Sun)"
```

Four archive-parity suites (tier-unity, engine-mode, granthas, measured-samskara) skip their archive tests without `BEO_ARCHIVE`.

Accuracy is reported in arcseconds against a named reference (see `tulana/`): the bīja tier against NASA-JPL DE432s in the owner's Citrā-pakṣa frame, 1850–2150. Every served report carries the D11 disclaimer: computation, not prediction.

## The aside boundary

The core counts civil days and spandas. A Julian day, a wall clock or a place's longitude is read only at the aside doors: `yantra/meridian.js`
(JD ↔ civil day, the D13 meridian, deśāntara, the records' own day) and `yantra/patha/kala-dvara.js` (civil dates, the turn clock). Gate 11
refuses the epoch literal anywhere else under `yantra/`, `spanda/`, `gurutva/`. `W.CHANNELS` names the channel (star, graha, calendar, kalpa,
dṛk, aside) of every served name on the web door.

The meaning gate (`test/meaning-gate.test.js`, part of `npm test`) refuses a bare literal of the site (the Mahākāleśvara jyotirliṅga), a
meridian or a number derived from them in any tracked code or data file outside `yantra/meridian.js`; each legitimate occurrence (a sealed
record's own day, quoted history, another engine's own value, a frozen fixture waiting for its re-seal) is named in its allowlist with
its meaning. A day count belongs to the engine that consumes it: this engine's civil day is D13's, a sealed record keeps its own (rule A).

## Doors

The served doors, one row each. A frame chooses the ayanāṃśa only: what is counted from the equinox follows it (krānti, cara,
sunrise, shadow, lagna), and no graha place moves with it (owner D23, D23a(2), D23b). A tier chooses whose places are served.

| Door | Input | Output | Frame or tier |
|---|---|---|---|
| `yantra/web.js` | JD (UT) + site (latitude, east longitude) | grahas, panchanga, lagna, ayanāṃśa | frame udaya-bīja; SS 8 Citrā mean-place zero |
| `yantra/web-patha.js` | the same calls as web.js | web.js's answers with a lazy `.patha` sibling (the text as written) + `patha.*` | served beside the पाठ tier (SS 3.9–12 ayanāṃśa, 24 jyās) — a separate entry so web.js stays 3.5 MB |
| `spanda/zi-compat.js` | ms, or turn-spandas T | ZI and AM surfaces (~45 names) | frame `udaya-bija` (default, D23b(2)) or `patha` (SS 3.9–12 as written): A for krānti, cara, sunrise, noon, sunset and the lagna; graha places the served ones in both (D23a(2)) |
| `yantra/omni-cosmic-orchestrator.js` | ahargaṇa + iṣṭakāla (ghaṭī) + palabhā | full report: nine grahas, lagna, bhāvas, vargas, daśās, eclipses | tier `bija` (default) or `patha` (the text's places; A udaya-bīja, or the SS libration with `patha: 'shuddha'`) |
| `yantra/patha/ss-tier.js` | JD (UT) | the text tier; paramparā tiers `parameshvara` (default), `kerala`, plain (`null`) | SS 3.9–3.10 ayanāṃśa; measured default on Citrā |
| `yantra/index.js` | one function call per module | the engine's API: every module spread | per module |
