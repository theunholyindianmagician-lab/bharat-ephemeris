'use strict';
/**
 * eval-pariksha.js — परीक्षा: the three engines scored on an independent grid of the owner's sky (uniform time, every 5.1 days from
 * 1850.0 + 1.37 d; incommensurate with both fit grids, never fitted by anyone). Usage: node eval-pariksha.js [ssp:<params.json>] [anda] [sarani:<dir>]
 */
const fs = require('fs');
const path = require('path');
const BEO = require('../_roots.js').BEO;
require(BEO + 'math-core.js');
const ST = require(BEO + 'siddhanta-tier.js');
const LANKA = require(require('../_roots.js').YANTRA + 'meridian.js').RECORD_MERIDIAN_DEG / 360, wrap = (d) => ((d % 360) + 540) % 360 - 180;
const parts = [0, 1, 2, 3, 4, 5].map((i) => require(path.join(__dirname, 'gurutva', `pariksha-${i}.json`)));
const rows = []; for (const p of parts) p.jdTT.forEach((jd, j) => rows.push([jd, p.lon[j], p.lat[j]])); rows.sort((a, b) => a[0] - b[0]);
const KEYS = parts[0].keys;
const stride = +(process.env.STRIDE || 1);
const use = rows.filter((_, i) => i % stride === 0);
const MAP = { surya: 'sun', candra: 'moon', mangala: 'mars', budha: 'mercury', guru: 'jupiter', shukra: 'venus', shani: 'saturn', rahu: 'rahu' };

function score(name, fn) {
  const acc = Object.fromEntries(KEYS.map((k) => [k, { l: 0, b: 0, nb: 0, m: 0 }]));
  for (const [jd, lon, lat] of use) {
    const g = fn(jd); if (!g) continue;
    KEYS.forEach((k, j) => { if (!g[k]) return; const dl = wrap(lon[j] - g[k][0]) * 3600; acc[k].l += dl * dl; acc[k].m = Math.max(acc[k].m, Math.abs(dl));
      if (k !== 'surya' && k !== 'rahu' && g[k][1] !== undefined) { const db = (lat[j] - g[k][1]) * 3600; acc[k].b += db * db; acc[k].nb++; } });
  }
  const n = use.length;
  const out = Object.fromEntries(KEYS.map((k) => [k, { lon: +Math.sqrt(acc[k].l / n).toFixed(3), lat: acc[k].nb ? +Math.sqrt(acc[k].b / acc[k].nb).toFixed(3) : null, max: +acc[k].m.toFixed(2) }]));
  console.log(`\n${name} (${n} instants, ″):`); console.table(out); return out;
}
const results = {};
for (const arg of process.argv.slice(2)) {
  if (arg.startsWith('ssp')) {
    const BM = require(require('../_roots.js').YANTRA + 'bija-samskara.js');
    const file = arg.split(':')[1];
    const P = file ? JSON.parse(fs.readFileSync(path.join(__dirname, file), 'utf8')).params : BM.patra().params;
    results.ssp = score(`SSP bīja (${file || 'sealed'})`, (jd) => { const t = jd - require(require('../_roots.js').YANTRA + 'meridian.js').KALI_JD0 + LANKA, cm = BM.correctedMeans(t, P), sun = BM.sunAt(cm, P), moon = BM.moonAt(cm, P);
      const o = { surya: [sun.lam], candra: [moon.lam, moon.beta], rahu: [BM.mod360(cm.c.rahu + BM.termSum(P.rahu.terms, cm.B, cm.Ts))] };
      for (const k of ['mangala', 'budha', 'guru', 'shukra', 'shani']) { const x = BM.planetAt(MAP[k], cm, P, sun); o[k] = [x.lam, x.beta]; } return o; });
  } else if (arg === 'anda') {
    const DE = require(require('../_roots.js').ANDA + 'src/graha/purnanka-drik-engine.js');
    results.anda = score('anda dṛk-śreṇī', (jd) => { const r = DE.calculateDrikPlaces(ST.utOfTT(jd), { deepTimeBounded: true });
      const o = {}; for (const k of KEYS) o[k] = [r[k].degrees, r.latitudeDeg[k]]; return o; });
  } else if (arg.startsWith('sarani')) {
    const S = require(path.join(arg.split(':')[1] || path.join(__dirname, 'gurutva', 'sarani'), 'gurutva-sarani.js'));
    results.sarani = score('shastra-patha gurutva-sāraṇī', (jd) => { const g = S.atJDTT(jd); if (!g) return null; const o = {}; for (const k of KEYS) o[k] = g[k] ? [g[k].lam, g[k].beta] : undefined; return o; });
  }
}
if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(results, null, 1));
