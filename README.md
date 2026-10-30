# bharat-ephemeris · एक-यन्त्र

The one engine: the Sūrya-Siddhānta pūrṇāṅka engine on the spanda lattice **N = 30⁸ = 656,100,000,000 spandas per nākṣatra turn** (owner decision D1, 2026-10-29), with its text tier, the bīja tier, the closed system of the text's integers, the Rāhu–Ketu crossing tracks, the udaya-bīja frame, the five limbs of time, the bhāvas, the vargas and the daśās — pure integers and exact rationals, no foreign ephemeris, no modern table.

Born 2026-10-30 from two histories joined with `git filter-repo`: `surya-siddhanta-purnanka-engine` (the engine) and `bharat-ephemeris-offline` (the text tier, the texts, the book). Their old READMEs are kept as `README-ssp.md` and `README-beo.md`; the plan is `~/Projects/sangraha/plans/EKA-YANTRA-2026-10-30.md`.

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
npm test             # every suite: the engine's files, the text tier, gurutva
npm run gates        # the eight gates (--report lists without failing)
node -e "const Y = require('./yantra'); console.log(Y.evaluateOmniCosmicSystem({ ahargana: 1872865 }).planets.Sun)"
```

Accuracy is reported in arcseconds against a named reference (see `tulana/`): the bīja tier against NASA-JPL DE432s in the owner's Citrā-pakṣa frame, 1850–2150. Every served report carries the D11 disclaimer: computation, not prediction.
