// gen-tables.cjs — computes the ephemeris tables of chapter 10 with the repository's own engines and writes
// parts/08b-tables.html. Every number in that part comes from this script (run: node gen-tables.cjs).
const path = require('path'), fs = require('fs');
// the dṛk tier (math-core.js, siddhanta-tier.js) has no counterpart in the one engine: it is read from bharat-ephemeris-offline, where it
// lives; the text tiers ('ss', 'ss+parameshvara') come from the one engine's yantra/patha/ss-tier.js (the D13 day); the site from yantra/meridian.js
const BEO = require('../tools/sources.cjs').source('bharat-ephemeris-offline');   // through the one root (BE_SOURCES, default inside the engine)
const M = require(BEO + 'math-core.js');
const S = require(BEO + 'siddhanta-tier.js');
const ST = require('../yantra/patha/ss-tier.js'), MER = require('../yantra/meridian.js');
const TIER = { ss: { samskara: null }, 'ss+parameshvara': { samskara: 'parameshvara' } };   // the text tiers, by math-core's names

const LAT = MER.UJJAYINI_LAT_DEG, LON = MER.MERIDIAN_DEG, TZ = 5.5;
const K = ['surya', 'candra', 'mangala', 'budha', 'guru', 'shukra', 'shani', 'rahu'];
const NAME = { surya: 'Sūrya', candra: 'Candra', mangala: 'Maṅgala', budha: 'Budha', guru: 'Guru', shukra: 'Śukra', shani: 'Śani', rahu: 'Rāhu' };
const RS = ['Meṣa', 'Vṛṣabha', 'Mithuna', 'Karka', 'Siṃha', 'Kanyā', 'Tulā', 'Vṛścika', 'Dhanu', 'Makara', 'Kumbha', 'Mīna'];
const RS3 = ['Meṣ', 'Vṛṣ', 'Mit', 'Kar', 'Siṃ', 'Kan', 'Tul', 'Vṛś', 'Dha', 'Mak', 'Kum', 'Mīn'];
const NAK = ['Aśvinī', 'Bharaṇī', 'Kṛttikā', 'Rohiṇī', 'Mṛgaśiras', 'Ārdrā', 'Punarvasu', 'Puṣya', 'Āśleṣā', 'Maghā', 'P.Phalgunī', 'U.Phalgunī', 'Hasta', 'Citrā', 'Svātī', 'Viśākhā', 'Anurādhā', 'Jyeṣṭhā', 'Mūla', 'P.Āṣāḍhā', 'U.Āṣāḍhā', 'Śravaṇa', 'Dhaniṣṭhā', 'Śatabhiṣaj', 'P.Bhādrapadā', 'U.Bhādrapadā', 'Revatī'];
const TITHI = ['Pratipadā', 'Dvitīyā', 'Tṛtīyā', 'Caturthī', 'Pañcamī', 'Ṣaṣṭhī', 'Saptamī', 'Aṣṭamī', 'Navamī', 'Daśamī', 'Ekādaśī', 'Dvādaśī', 'Trayodaśī', 'Caturdaśī'];
const tithiName = (i) => (i < 15 ? 'Śu ' : 'Kṛ ') + (i === 14 ? 'Pūrṇimā' : i === 29 ? 'Amāvāsyā' : TITHI[i % 15]);
const YOGA = ['Viṣkambha', 'Prīti', 'Āyuṣmān', 'Saubhāgya', 'Śobhana', 'Atigaṇḍa', 'Sukarmā', 'Dhṛti', 'Śūla', 'Gaṇḍa', 'Vṛddhi', 'Dhruva', 'Vyāghāta', 'Harṣaṇa', 'Vajra', 'Siddhi', 'Vyatīpāta', 'Varīyān', 'Parigha', 'Śiva', 'Siddha', 'Sādhya', 'Śubha', 'Śukla', 'Brahmā', 'Indra', 'Vaidhṛti'];
const KAR = ['Bava', 'Bālava', 'Kaulava', 'Taitila', 'Gara', 'Vaṇija', 'Viṣṭi'];
const karanaName = (n) => (n === 0 ? 'Kiṃstughna' : n >= 57 ? ['Śakuni', 'Catuṣpada', 'Nāga'][n - 57] : KAR[(n - 1) % 7]);
const VARA = ['Ravi', 'Soma', 'Maṅgala', 'Budha', 'Guru', 'Śukra', 'Śani'];

const mod = (x, m) => ((x % m) + m) % m;
const w180 = (x) => mod(x + 180, 360) - 180;
const greg = (y, m, d, h = 0) => { if (m <= 2) { y -= 1; m += 12; } const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + h / 24 + B - 1524.5; };
const ist = (jd, sec = false) => new Date((jd - 2440587.5) * 864e5 + TZ * 36e5).toISOString().replace('T', ' ').slice(0, sec ? 19 : 16);
const hm = (jd) => ist(jd).slice(11, 16);
const dm = (d) => { const s = mod(d, 30), D = Math.floor(s), m = Math.round((s - D) * 60); return m === 60 ? `${String(D + 1).padStart(2, '0')}°00′` : `${String(D).padStart(2, '0')}°${String(m).padStart(2, '0')}′`; };
const lonStr = (d) => `${RS3[Math.floor(mod(d, 360) / 30)]} ${dm(d)}`;

const rows = (jd, tier = 'drik') => { if (tier === 'drik') return Object.fromEntries(M.tierGrahaRows(jd, tier).map((r) => [r.key, r]));
  const g = ST.grahas(jd, TIER[tier]); return Object.fromEntries(['surya', 'candra', 'mangala', 'budha', 'guru', 'shukra', 'shani', 'rahu'].map((k) => [k, { key: k, longitude: g[k] }])); };
const masaOf = (jd, tier) => (tier === 'drik' ? M.panchangAtJd(jd, TZ, 'drik').masa : ST.lunarMonth(jd, TIER[tier]));
const EDITION = require('./edition.json');   // the one place the edition and its date are written: the day these tables are computed for
const COMPUTED_ON = (() => { const [y, m, d] = EDITION.date.split('-').map(Number); return `${d} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${y}`; })();
const BEOH = require('child_process').execFileSync('git', ['-C', BEO, 'log', '-1', '--format=%h'], { encoding: 'utf8' }).trim();
const ENGH = require('child_process').execFileSync('git', ['-C', path.resolve(__dirname, '..'), 'log', '-1', '--format=%h'], { encoding: 'utf8' }).trim();
const bisect = (f, a, b, n = 40) => { let fa = f(a); for (let i = 0; i < n; i++) { const m = (a + b) / 2, fm = f(m); if ((fa < 0) === (fm < 0)) { a = m; fa = fm; } else b = m; } return (a + b) / 2; };

let html = `<h1 id="s10">10. Ephemerides computed by Bharat Ephemeris · <span class="sa">पञ्चाङ्ग-सारणी</span></h1>
<div class="extra"><p>These tables are not copied from any almanac. Every value was computed on ${COMPUTED_ON} by the engines described in this document (<span class="k">pustaka/gen-tables.cjs</span>): the dṛk tier (math-core.js, siddhanta-tier.js of bharat-ephemeris-offline ${BEOH}) unless a table says otherwise, the text tiers by the one engine's <span class="k">yantra/patha/ss-tier.js</span> (bharat-ephemeris ${ENGH}) on the civil day of the D13 meridian; Ujjayinī where a place is needed, the Mahākāleśvara jyotirliṅga (${LAT.toFixed(4)}° N, ${LON.toFixed(4)}° E: <span class="k">yantra/meridian.js</span> UJJAYINI_LAT_DEG, MERIDIAN_DEG), IST. Longitudes are sidereal (Citrā-pakṣa for the dṛk tier), sign and degrees; (v) marks a vakrī graha.</p></div>`;

// 10.1 daily places, Oct–Dec 2026, 05:30 IST
function dailyTable(id, title, tier, y, mFrom, mTo, caption) {
  let t = `<h2 id="${id}">${title}</h2><table class="small"><caption>${caption}</caption><thead><tr><th>Date</th>${K.map((k) => `<th class="n">${NAME[k]}</th>`).join('')}</tr></thead><tbody>`;
  for (let m = mFrom; m <= mTo; m++) {
    const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    for (let d = 1; d <= days; d++) {
      const jd = greg(y, m, d, 0), r = rows(jd, tier);
      t += `<tr><td>${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}</td>${K.map((k) => `<td class="n">${lonStr(r[k].longitude)}${k !== 'rahu' && r[k].speedDegDay < 0 ? ' (v)' : ''}</td>`).join('')}</tr>`;
    }
  }
  return t + '</tbody></table>';
}
html += dailyTable('s10-1', '10.1. Daily places of the grahas, 2026 (dṛk)', 'drik', 2026, 1, 12, 'At 05:30 IST (00:00 UT), every day of 2026. Rāhu is the mean node; Ketu = Rāhu + 180°.');

// 10.2 the text's own ephemeris for the same October
{
  let t = `<h2 id="s10-2">10.2. The Sūrya-Siddhānta's own places, October 2026</h2><table class="small"><caption>The pure Sūrya-Siddhānta tier (the text's numbers only, no correction), at 05:30 IST — the text's ephemeris as an ācārya of the tradition would compute it; compare 10.1.</caption><thead><tr><th>Date</th>${K.map((k) => `<th class="n">${NAME[k]}</th>`).join('')}</tr></thead><tbody>`;
  for (let d = 1; d <= 31; d++) {
    const jd = greg(2026, 10, d, 0), r = rows(jd, 'ss');
    const sp = (k) => { const a = rows(jd - 0.5, 'ss')[k].longitude, b = rows(jd + 0.5, 'ss')[k].longitude; return w180(b - a); };
    t += `<tr><td>2026-10-${String(d).padStart(2, '0')}</td>${K.map((k) => `<td class="n">${lonStr(r[k].longitude)}${k !== 'rahu' && k !== 'surya' && k !== 'candra' && sp(k) < 0 ? ' (v)' : ''}</td>`).join('')}</tr>`;
  }
  html += t + '</tbody></table>';
}

// 10.3 sign ingresses 2026
{
  const ev = [];
  const sign = (jd, k) => Math.floor(mod(rows(jd)[k].longitude, 360) / 30);
  for (const k of ['surya', 'mangala', 'budha', 'guru', 'shukra', 'shani', 'rahu']) {
    let jd = greg(2026, 1, 1, 0), s0 = sign(jd, k);
    for (; jd < greg(2027, 1, 1, 0); jd += 1) {
      const s1 = sign(jd + 1, k);
      if (s1 !== s0) {
        const target = mod(s1 - s0, 12) === 1 ? s1 * 30 : s0 * 30;   // forward into s1, or backward across s0's start
        const t = bisect((x) => w180(rows(x)[k].longitude - target), jd, jd + 1, 34);
        const retro = mod(s1 - s0, 12) !== 1;
        ev.push({ k, jd: t, from: s0, to: s1, retro });
      }
      s0 = s1;
    }
  }
  ev.sort((a, b) => a.jd - b.jd);
  html += `<h2 id="s10-3">10.3. Sign ingresses (rāśi-praveśa), 2026</h2><table class="small"><caption>The instant each graha enters a new sign (Candra, every 2¼ days, is omitted). A backward ingress is marked (v).</caption><thead><tr><th>Graha</th><th>Enters</th><th>From</th><th>IST</th><th>Graha</th><th>Enters</th><th>From</th><th>IST</th></tr></thead><tbody>`;
  for (let i = 0; i < ev.length; i += 2) {
    const c = (e) => e ? `<td>${NAME[e.k]}${e.retro ? ' (v)' : ''}</td><td>${RS[e.to]}</td><td>${RS[e.from]}</td><td>${ist(e.jd)}</td>` : '<td></td><td></td><td></td><td></td>';
    html += `<tr>${c(ev[i])}${c(ev[i + 1])}</tr>`;
  }
  html += '</tbody></table>';
}

// 10.4 stations 2026–2030
{
  const ev = [];
  for (const k of ['budha', 'shukra', 'mangala', 'guru', 'shani']) {
    let jd = greg(2026, 1, 1, 0), v0 = rows(jd)[k].speedDegDay;
    for (; jd < greg(2031, 1, 1, 0); jd += 1) {
      const v1 = rows(jd + 1)[k].speedDegDay;
      if ((v0 < 0) !== (v1 < 0)) { const t = bisect((x) => rows(x)[k].speedDegDay, jd, jd + 1, 30); ev.push({ k, jd: t, kind: v1 < 0 ? 'vakrī (turns retrograde)' : 'mārgī (turns direct)', lon: rows(t)[k].longitude }); }
      v0 = v1;
    }
  }
  ev.sort((a, b) => a.jd - b.jd);
  html += `<h2 id="s10-4">10.4. Stations — vakrī and mārgī, 2026–2030</h2><table class="small"><caption>The instant the geocentric daily motion changes sign, and the sidereal place there.</caption><thead><tr><th>Graha</th><th>Station</th><th>IST</th><th class="n">Place</th><th>Graha</th><th>Station</th><th>IST</th><th class="n">Place</th></tr></thead><tbody>`;
  for (let i = 0; i < ev.length; i += 2) {
    const c = (e) => e ? `<td>${NAME[e.k]}</td><td>${e.kind.split(' ')[0]}</td><td>${ist(e.jd)}</td><td class="n">${lonStr(e.lon)}</td>` : '<td></td><td></td><td></td><td></td>';
    html += `<tr>${c(ev[i])}${c(ev[i + 1])}</tr>`;
  }
  html += '</tbody></table>';
}

// 10.5 pañcāṅga, October 2026 at Ujjayinī
{
  const sm = (jd) => { const r = rows(jd); return { s: r.surya.longitude, m: r.candra.longitude }; };
  const endOf = (jd, f, unit) => { const v0 = f(jd), k = Math.floor(v0 / unit); const target = (k + 1) * unit; let a = jd, b = jd + 0.05; while (f(b) < target && f(b) >= v0 - 1) b += 0.05; return bisect((x) => { let v = f(x); if (v < v0 - 180) v += 360; return v - target; }, a, b, 34); };
  const elong = (x) => mod(sm(x).m - sm(x).s, 360), moonL = (x) => mod(sm(x).m, 360), yogaL = (x) => mod(sm(x).m + sm(x).s, 360);
  let t = `<h2 id="s10-5">10.5. Pañcāṅga at Ujjayinī, every day of 2026 (dṛk)</h2><table class="small"><caption>Sunrise (upper limb, 34′ refraction) and sunset; the vāra from sunrise; the tithi, nakṣatra and yoga current at sunrise with the IST at which each ends; the karaṇa at sunrise.</caption><thead><tr><th>Date</th><th>Sunrise</th><th>Sunset</th><th>Vāra</th><th>Tithi · ends</th><th>Nakṣatra · ends</th><th>Yoga · ends</th><th>Karaṇa</th></tr></thead><tbody>`;
  for (let mo = 1; mo <= 12; mo++) for (let d = 1; d <= new Date(Date.UTC(2026, mo, 0)).getUTCDate(); d++) {
    const day = M.tierDay(greg(2026, mo, d, 12 - TZ), LAT, LON, TZ, 'drik'), sr = day.sunriseJd + 1 / 1440;
    const e = elong(sr), ti = Math.floor(e / 12), te = endOf(sr, elong, 12);
    const ml = moonL(sr), ni = Math.floor(ml / (40 / 3)), ne = endOf(sr, moonL, 40 / 3);
    const yl = yogaL(sr), yi = Math.floor(yl / (40 / 3)), ye = endOf(sr, yogaL, 40 / 3);
    const ka = karanaName(Math.floor(e / 6));
    const short = (jd) => { const dd = Math.round((Date.parse(ist(jd).slice(0, 10)) - Date.UTC(2026, mo - 1, d)) / 864e5); return (dd ? '+' + dd + 'd ' : '') + hm(jd); };
    t += `<tr><td>2026-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}</td><td>${hm(day.sunriseJd)}</td><td>${hm(day.sunsetJd)}</td><td>${VARA[day.varaIndex]}</td><td>${tithiName(ti)} · ${short(te)}</td><td>${NAK[ni]} · ${short(ne)}</td><td>${YOGA[yi]} · ${short(ye)}</td><td>${ka}</td></tr>`;
  }
  html += t + '</tbody></table>';
}

// 10.6 eclipses 2025–2050 (gen-eclipses.cjs)
html += require('./gen-eclipses.cjs').section();

// 10.7 saṅkrāntis 2026–2028
{
  const sun = (jd, t) => rows(jd, t).surya.longitude;
  const out = [];
  for (const tier of ['drik', 'ss+parameshvara', 'ss']) {
    let jd = greg(2026, 1, 1), s0 = sun(jd, tier);
    for (; jd < greg(2036, 1, 1); jd += 1) { const s1 = sun(jd + 1, tier); const k = Math.floor(s1 / 30); if (Math.floor(s0 / 30) !== k) { const t = bisect((x) => w180(sun(x, tier) - k * 30), jd, jd + 1, 36); out.push({ tier, k, jd: t }); } s0 = s1; }
  }
  const D = out.filter((e) => e.tier === 'drik');
  html += `<h2 id="s10-7">10.7. Saṅkrāntis 2026–2035</h2><table class="small"><caption>The dṛk instant in IST, and the default text tier's and the pure Sūrya-Siddhānta's difference from it.</caption><thead><tr><th>Saṅkrānti</th><th>dṛk (IST)</th><th class="n">SS + Parameśvara</th><th class="n">pure SS</th><th>Saṅkrānti</th><th>dṛk (IST)</th><th class="n">SS + Parameśvara</th><th class="n">pure SS</th></tr></thead><tbody>`;
  const diff = (d, tier, unit) => { const x = out.filter((e) => e.tier === tier && e.k === d.k).sort((a, b) => Math.abs(a.jd - d.jd) - Math.abs(b.jd - d.jd))[0]; return x ? (unit === 'min' ? ((x.jd - d.jd) * 1440).toFixed(2) + ' min' : ((x.jd - d.jd) * 24).toFixed(2) + ' h') : '—'; };
  const c = (d) => d ? `<td>${RS[d.k]}</td><td>${ist(d.jd)}</td><td class="n">${diff(d, 'ss+parameshvara', 'min')}</td><td class="n">${diff(d, 'ss', 'h')}</td>` : '<td></td><td></td><td></td><td></td>';
  for (let i = 0; i < D.length; i += 2) html += `<tr>${c(D[i])}${c(D[i + 1])}</tr>`;
  html += '</tbody></table>';
}

// 10.8 lunar months with adhika and kṣaya, 2000–2100 (dṛk)
{
  const seen = new Map();
  for (let jd = greg(2000, 1, 1); jd < greg(2100, 12, 31); jd += 9) {
    const m = masaOf(jd, 'drik'); if (!m) continue;
    const key = Math.round(m.startJd * 100);
    if (!seen.has(key)) seen.set(key, m);
  }
  const months = [...seen.values()].sort((a, b) => a.startJd - b.startJd);
  const adh = months.filter((m) => m.adhika), ksh = months.filter((m) => m.kshaya || m.kshayaDropped);
  html += `<h2 id="s10-8">10.8. Adhika and kṣaya months, 2000–2100 (dṛk)</h2><p>Amānta months named by the text's rule on the dṛk tier's new moons and saṅkrāntis: ${months.length} months, ${adh.length} adhika, ${ksh.length} kṣaya.</p><table class="small"><thead><tr><th>Adhika month</th><th>Begins (IST)</th><th>Ends (IST)</th><th>Adhika month</th><th>Begins (IST)</th><th>Ends (IST)</th></tr></thead><tbody>`;
  for (let i = 0; i < adh.length; i += 2) { const c = (m) => m ? `<td>Adhika ${m.name}</td><td>${ist(m.startJd)}</td><td>${ist(m.endJd)}</td>` : '<td></td><td></td><td></td>'; html += `<tr>${c(adh[i])}${c(adh[i + 1])}</tr>`; }
  html += '</tbody></table>';
  if (ksh.length) html += `<p>Kṣaya months: ${ksh.map((m) => `${m.kshayaDropped || m.name} (${ist(m.startJd).slice(0, 10)})`).join('; ')}.</p>`;
}

// 10.9 ayanāṃśa and ΔT every decade
{
  const dms = (d) => { const s = d < 0 ? '−' : ''; d = Math.abs(d); const D = Math.floor(d), m = Math.floor((d - D) * 60), sec = ((d - D) * 60 - m) * 60; return `${s}${D}°${String(m).padStart(2, '0')}′${sec.toFixed(2).padStart(5, '0')}″`; };
  // the two text columns are headed and captioned in the engine's own words (ss-tier.js label, ayanamshaRule): the default text tier's
  // ayanāṃśa is the sky's measured precession, not the text's libration; only the plain text's column is SS 3.9–3.10
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const stack = (label) => esc(label).split(' + ').join('<br>+ ');   // a tier's name on as many lines as it has parts: a numeric column's head does not wrap by itself
  const P_LABEL = ST.label(TIER['ss+parameshvara']).label, S_LABEL = ST.label(TIER.ss).label;
  const P_RULE = ST.ayanamshaRule(TIER['ss+parameshvara']).split('; the bare tier keeps')[0], S_RULE = ST.ayanamshaRule(TIER.ss);
  if (!/^measured/.test(P_RULE)) throw new Error('gen-tables: the default text tier no longer serves a measured ayanāṃśa; table 10.9 must be headed again');
  html += `<h2 id="s10-9">10.9. Ayanāṃśa and ΔT, every ten years</h2><table class="small"><caption>1 January, 0h UT. dṛk: Citrā-pakṣa, true (mean + Δψ). ${esc(P_LABEL)} (the default text tier): ${esc(P_RULE)}. ${esc(S_LABEL)}: ${esc(S_RULE)}. ΔT: math-core observedDeltaTSeconds.</caption><thead><tr><th>Year</th><th class="n">dṛk true</th><th class="n">dṛk mean</th><th class="n">${stack(P_LABEL)}:<br>measured precession</th><th class="n">${stack(S_LABEL)}:<br>SS 3.9–3.10</th><th class="n">ΔT (s)</th></tr></thead><tbody>`;
  for (let y = 1850; y <= 2150; y += 10) {
    const jd = greg(y, 1, 1, 0.01); let a = null; try { a = S.ayanamsha(jd); } catch (e) {}
    const p = ST.ayanamshaDeg(jd, TIER['ss+parameshvara']), s = ST.ayanamshaDeg(jd, TIER.ss), dt = M.observedDeltaTSeconds(jd - 2451545);
    html += `<tr><td>${y}</td><td class="n">${a ? dms(a.trueDeg) : '—'}</td><td class="n">${a ? dms(a.meanDeg) : '—'}</td><td class="n">${dms(p)}</td><td class="n">${dms(s)}</td><td class="n">${dt.toFixed(1)}</td></tr>`;
  }
  html += '</tbody></table>';
}


// 10.10 the lunar months of 2026–27 on three tiers
{
  const monthsOf = (tier) => { const seen = new Map(); for (let jd = greg(2026, 3, 1); jd < greg(2027, 5, 15); jd += 4) { const m = masaOf(jd, tier); if (!m) continue; const key = Math.round(m.startJd * 24); if (![...seen.keys()].some((k) => Math.abs(k - key) < 24)) seen.set(key, m); } return [...seen.values()].sort((a, b) => a.startJd - b.startJd); };
  const D = monthsOf('drik'), P = monthsOf('ss+parameshvara'), T = monthsOf('ss');
  const near = (L, m) => L.filter((x) => Math.abs(x.startJd - m.startJd) < 3).sort((a, b) => Math.abs(a.startJd - m.startJd) - Math.abs(b.startJd - m.startJd))[0];
  html += `<h2 id="s10-10">10.10. The lunar months of 2026–27 on three tiers</h2><table class="small"><caption>Amānta months: the new moon that opens each (IST) on the dṛk tier, and the same month on the default text tier and on the pure Sūrya-Siddhānta (difference of the opening new moon; the month's name where it differs).</caption><thead><tr><th>Month (dṛk)</th><th>Opens (IST)</th><th class="n">SS + Parameśvara</th><th class="n">pure SS</th></tr></thead><tbody>`;
  for (const m of D) {
    const p = near(P, m), t = near(T, m);
    const lab = (x) => (x.adhika ? 'Adhika ' : '') + x.name;
    const cell = (x, unit) => x ? `${unit === 'min' ? ((x.startJd - m.startJd) * 1440).toFixed(1) + ' min' : ((x.startJd - m.startJd) * 24).toFixed(2) + ' h'}${lab(x) !== lab(m) ? ' · ' + lab(x) : ''}` : '—';
    html += `<tr><td>${lab(m)}</td><td>${ist(m.startJd)}</td><td class="n">${cell(p, 'min')}</td><td class="n">${cell(t, 'h')}</td></tr>`;
  }
  html += '</tbody></table>';
}

fs.writeFileSync(path.join(__dirname, 'parts', '08b-tables.html'), html);
console.log('wrote parts/08b-tables.html', html.length, 'chars');
