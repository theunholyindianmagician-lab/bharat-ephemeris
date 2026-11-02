'use strict';
/**
 * tulana/kula-pariksha.js — कुल-परीक्षा: the multi-centric reading tested the only way it can be — against the referee, family by family.
 *
 * The owner's reading (bija-vyakhya.js, SS 12.73–80): every phala family is one centre's swing. The test of a family is not that its
 * own formula cancels at its own centre (an identity), but that REMOVING its terms from the served place makes the place worse against
 * the sky by the family's amplitude. So, for each body and each family present in the record: evaluate the bīja tier with that
 * family's terms taken out, against NASA DE432s in the engine's own frame (nasa-frame.js, TT on both sides, 1950–2050), and print
 * rms(with) → rms(without) and the family's share. A family whose removal changes nothing is a family the sky does not see.
 * Usage: node tulana/kula-pariksha.js [stepDays=36.5]   (writes tulana/kula-pariksha.json beside it)
 * प्रमाण: दृक् (DE432s, named) · गणित · the families' classes are bija-vyakhya.js's (स्वामी-परम्परा where it says so).
 */
const fs = require('fs'), path = require('path');
const F = require('./nasa-frame.js'), { wrap } = F;
const BM = require('../yantra/bija-samskara.js'), V = require('../yantra/bija-vyakhya.js');
const BODIES = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];
const ARRAYS = ['terms', 'geoTerms', 'helioTerms', 'radialTerms', 'latTerms', 'incTerms', 'nodeTerms', 'sunRadTerms'];
const step = Number(process.argv[2]) || 36.5;
const P0 = JSON.parse(JSON.stringify(BM.patra().params)); P0.kala = null;        // TT is uniform time: no kāla-bīja on this path
const families = {};                                                               // body → { familyId → { n, max″, sa, keys } }
for (const b of BODIES) { families[b] = {}; for (const key of ARRAYS) { const ts = P0[b][key]; if (!Array.isArray(ts)) continue;
  for (const t of ts) { const f = V.familyOf(t.k, b), id = f ? f.id : 'avyakhyata'; const g = families[b][id] || (families[b][id] = { n: 0, max: 0, sa: f ? f.sa : 'अव्याख्यात', keys: new Set() });
    g.n++; g.max = Math.max(g.max, Math.hypot(t.s || 0, t.c || 0) * 3600); g.keys.add(key); } } }
const without = (b, id) => { const P = JSON.parse(JSON.stringify(P0)); for (const key of ARRAYS) { const ts = P[b][key]; if (!Array.isArray(ts)) continue; P[b][key] = ts.filter((t) => { const f = V.familyOf(t.k, b); return (f ? f.id : 'avyakhyata') !== id; }); } return P; };
const grid = []; for (let jd = F.SPAN_TT[0] + 1.13; jd < F.SPAN_TT[1] - 2; jd += step) grid.push(jd);
const sky = grid.map((jd) => { const o = {}; for (const b of BODIES) o[b] = F.nasa(b, jd); return o; });
const rmsOf = (P) => { const acc = {}; for (const b of BODIES) acc[b] = { l: 0, b: 0 }; for (let i = 0; i < grid.length; i++) { const g = BM.grahasAt(F.engineDayOfTT(grid[i]), P);
  for (const b of BODIES) { acc[b].l += (wrap(g[b].lam - sky[i][b].lon) * 3600) ** 2; acc[b].b += (((g[b].beta || 0) - sky[i][b].lat) * 3600) ** 2; } }
  for (const b of BODIES) { acc[b].l = Math.sqrt(acc[b].l / grid.length); acc[b].b = Math.sqrt(acc[b].b / grid.length); } return acc; };
const full = rmsOf(P0), out = { instants: grid.length, span: '1950–2050 TT', referee: 'NASA DE432s in the engine frame (nasa-frame.js)', full: {}, families: {} };
for (const b of BODIES) out.full[b] = { lonArcsec: +full[b].l.toFixed(3), latArcsec: +full[b].b.toFixed(3) };
console.log(`कुल-परीक्षा: ${grid.length} instants, every ${step} d, 1950–2050 TT, NASA DE432s in our frame. rms ″ with → without the family (λ; β)`);
for (const b of BODIES) { out.families[b] = []; const rows = [];
  for (const [id, g] of Object.entries(families[b]).sort((x, y) => y[1].max - x[1].max)) { const r = rmsOf(without(b, id))[b];
    const row = { family: id, sa: g.sa, terms: g.n, maxArcsec: +g.max.toFixed(2), arrays: [...g.keys].join('+'), lonWith: +full[b].l.toFixed(3), lonWithout: +r.l.toFixed(3), latWith: +full[b].b.toFixed(3), latWithout: +r.b.toFixed(3) };
    out.families[b].push(row); rows.push(`  ${id.padEnd(28)} n=${String(g.n).padStart(3)} max ${g.max.toFixed(1).padStart(8)}″  λ ${full[b].l.toFixed(2)} → ${r.l.toFixed(2).padStart(8)}   β ${full[b].b.toFixed(2)} → ${r.b.toFixed(2).padStart(8)}`); }
  console.log(`\n## ${b}  (λ ${full[b].l.toFixed(3)}″, β ${full[b].b.toFixed(3)}″ with every family)`); console.log(rows.join('\n')); }
fs.writeFileSync(path.join(__dirname, 'kula-pariksha.json'), JSON.stringify(out, null, 1) + '\n');
