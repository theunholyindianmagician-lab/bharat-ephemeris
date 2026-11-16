// gen-eclipses.cjs — section 10.6, the eclipse canon 2025–2050 on the dṛk tier (SiddhantaTier.eclipses: the global
// search with the local circumstances at Ujjayinī). Used by gen-tables.cjs; run alone it splices the section into
// parts/08b-tables.html.
const path = require('path'), fs = require('fs');
const S = require(require('../tools/sources.cjs').source('bharat-ephemeris-offline') + 'siddhanta-tier.js');   // the dṛk tier lives in bharat-ephemeris-offline (through the one root, tools/sources.cjs)
const MER = require('../yantra/meridian.js');                                                          // the site: the Mahākāleśvara jyotirliṅga
const TZ = 5.5, SITE = { latitude: MER.UJJAYINI_LAT_DEG, longitude: MER.MERIDIAN_DEG };
const greg = (y, m, d, h = 0) => { if (m <= 2) { y -= 1; m += 12; } const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + h / 24 + B - 1524.5; };
const ist = (jd) => new Date((jd - 2440587.5) * 864e5 + TZ * 36e5).toISOString().replace('T', ' ').slice(0, 16);

function section() {
  const L = [[2025, 2030], [2030, 2035], [2035, 2040], [2040, 2045], [2045, 2051]].flatMap(([a, b]) => S.eclipses(greg(a, 1, 1), greg(b, 1, 1), SITE))
    .filter((e, i, a) => a.findIndex((x) => Math.abs(x.maxJdUT - e.maxJdUT) < 0.01) === i).sort((a, b) => a.maxJdUT - b.maxJdUT);
  const mag = (e) => (e.kind === 'lunar' && e.type === 'penumbral' ? (e.penumbralMagnitude != null ? 'p ' + e.penumbralMagnitude.toFixed(3) : '—') : (e.magnitude != null ? e.magnitude.toFixed(3) : '—'));
  let h = `<h2 id="s10-6">10.6. Eclipses 2025–2050 (dṛk)</h2><table class="small"><caption>Every lunar and solar eclipse found by the dṛk tier's own search: kind and type at greatest eclipse, the instant of greatest eclipse in IST, magnitude (umbral for lunar, p = penumbral; at greatest for solar), and whether any part is seen at Ujjayinī (the Moon above the +7′ horizon, or the Sun's upper limb above the refracted horizon, between the first and the last contact at the site).</caption><thead><tr><th>Kind</th><th>Type</th><th>Greatest (IST)</th><th class="n">Mag.</th><th>Ujjayinī</th><th>Kind</th><th>Type</th><th>Greatest (IST)</th><th class="n">Mag.</th><th>Ujjayinī</th></tr></thead><tbody>`;
  const c = (e) => (e ? `<td>${e.kind}</td><td>${e.type}</td><td>${ist(e.maxJdUT)}</td><td class="n">${mag(e)}</td><td>${e.local && e.local.visible ? 'seen' : '—'}</td>` : '<td></td><td></td><td></td><td></td><td></td>');
  for (let i = 0; i < L.length; i += 2) h += `<tr>${c(L[i])}${c(L[i + 1])}</tr>`;
  const n = (k, t) => L.filter((e) => e.kind === k && (!t || e.type === t)).length;
  h += `</tbody></table><p class="note">${L.length} eclipses in the twenty-six years 2025–2050: ${n('lunar')} lunar (${n('lunar', 'total')} total, ${n('lunar', 'partial')} partial, ${n('lunar', 'penumbral')} penumbral) and ${n('solar')} solar (${n('solar', 'total')} total, ${n('solar', 'annular')} annular, ${n('solar', 'hybrid')} hybrid, ${n('solar', 'partial')} partial); ${L.filter((e) => e.local && e.local.visible).length} of them are seen, at least in part, from Ujjayinī.</p>`;
  return h;
}
module.exports = { section };
if (require.main === module) {
  const f = path.join(__dirname, 'parts', '08b-tables.html');
  const t = fs.readFileSync(f, 'utf8'), a = t.indexOf('<h2 id="s10-6">'), b = t.indexOf('<h2 id="s10-7">');
  fs.writeFileSync(f, t.slice(0, a) + section() + t.slice(b));
  console.log('spliced 10.6');
}
