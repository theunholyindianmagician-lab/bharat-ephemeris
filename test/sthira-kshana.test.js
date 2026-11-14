'use strict';
/**
 * test/sthira-kshana.test.js — स्थिर-क्षण मुहर: the engine's served numbers at 30 fixed instants, sealed in
 * test/sthira-kshana.json (sha256 of the canonical text beside them). Any change in the engine that moves a served number shows
 * here first — which instant, which body, by how much — before any referee is consulted. Deliberate changes re-seal with
 *   node test/sthira-kshana.test.js --write
 * Owner, 2026-10-31 (from the standalone's "canonical output seal"). pramāṇa: गणित (a regression, not a truth claim).
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const W = require('../yantra/web.js');
const DU = require('../yantra/drk-udaya.js');
const DL = require('../yantra/drk-lambana.js');

const FILE = path.join(__dirname, 'sthira-kshana.json');
const SITES = [{ name: 'Ujjayinī', lat: require('../yantra/meridian.js').UJJAYINI_LAT_DEG, lon: require('../yantra/meridian.js').MERIDIAN_DEG }, { name: 'Rohtak', lat: 28.8955, lon: 76.6066 }, { name: 'Kanyākumārī', lat: 8.0883, lon: 77.5385 }];   // Ujjayinī: the site, the Mahākāleśvara jyotirliṅga (meridian.js; owner 2026-11-14)
const J2000 = 2451545;
const r6 = (x) => (typeof x === 'number' ? Number(x.toFixed(6)) : x);
function snapshot() {
  const out = []; let seed = 108; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < 30; i++) {
    const jd = J2000 + (rnd() * 150 - 75) * 365.25, site = SITES[i % 3], t = W.daysOfJd(jd), g = W.grahas(jd), p = W.panchanga(jd, site.lat, site.lon), L = W.lagna(jd, site.lat, site.lon);
    const row = { i, jd: r6(jd), site: site.name, ayanamsha: r6(W.ayanamsha(jd)), ayanamshaText: r6(W.ayanamshaText(jd)), grahas: {}, lagna: r6(L.lagna), mc: r6(L.madhyaLagna),
      tithi: p.polar ? null : p.tithi[0].index, nakshatra: p.polar ? null : p.nakshatra[0].index, sunrise: p.polar ? null : r6(p.sunrise), sunset: p.polar ? null : r6(p.sunset),
      solarTime: r6(DU.solarTime(t, site.lon).apparentHours), moonLambana: r6(DL.topocentric(t, site.lat, site.lon).lambanaArcmin) };
    for (const b of ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu']) row.grahas[b] = { lon: r6(g[b].lon), lat: r6(g[b].lat), speed: r6(g[b].speed) };
    out.push(row);
  }
  const text = JSON.stringify(out); return { rows: out, sha256: crypto.createHash('sha256').update(text).digest('hex') };
}

if (process.argv.includes('--write')) { const s = snapshot(); fs.writeFileSync(FILE, JSON.stringify({ sealedOn: new Date().toISOString().slice(0, 10), sha256: s.sha256, rows: s.rows }, null, 1) + '\n'); console.log('sealed', s.sha256); process.exit(0); }

test('the 30 fixed instants give the sealed numbers (re-seal deliberately with --write)', () => {
  assert.ok(fs.existsSync(FILE), 'test/sthira-kshana.json exists (node test/sthira-kshana.test.js --write)');
  const sealed = JSON.parse(fs.readFileSync(FILE, 'utf8')), now = snapshot();
  const diffs = [];
  for (let i = 0; i < sealed.rows.length; i++) { const a = sealed.rows[i], b = now.rows[i];
    for (const k of ['ayanamsha', 'ayanamshaText', 'lagna', 'mc', 'sunrise', 'sunset', 'solarTime', 'moonLambana', 'tithi', 'nakshatra']) if (a[k] !== b[k]) diffs.push(`#${i} ${a.site} ${k}: ${a[k]} → ${b[k]}`);
    for (const g of Object.keys(a.grahas)) for (const k of ['lon', 'lat', 'speed']) if (a.grahas[g][k] !== b.grahas[g][k]) diffs.push(`#${i} ${a.site} ${g}.${k}: ${a.grahas[g][k]} → ${b.grahas[g][k]} (${((b.grahas[g][k] - a.grahas[g][k]) * 3600).toFixed(3)}″)`); }
  assert.equal(diffs.length, 0, `served numbers moved (${diffs.length}):\n` + diffs.slice(0, 20).join('\n'));
  assert.equal(now.sha256, sealed.sha256);
});
