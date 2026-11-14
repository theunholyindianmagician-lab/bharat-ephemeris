'use strict';
// ss-chakra.js: the cycles of the text's yutis and pāta-gates, from its integers — the rule against the text's own events.
const test = require('node:test');
const assert = require('node:assert/strict'), SITE_LAT = require('../meridian.js').UJJAYINI_LAT_DEG;   // the site's latitude: the Mahākāleśvara jyotirliṅga (meridian.js; owner 2026-11-13, 2026-11-14)
const fs = require('fs');
const path = require('path');
const X = require('./ss-chakra.js');
const G = require('./ss-graha.js');
const H = require('./ss-grahana.js');
const S = require('./sphuta.js');
const K = require('./kala-dvara.js');

const KD = (y) => K.kaliDayFromCivil({ calendar: 'gregorian', year: y, month: 1, day: 1 });
const YR = 1577917828 / 4320000;
const w180 = (x) => ((((x + 180) % 360) + 360) % 360) - 180;
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const rms0 = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((x) => (x - m) ** 2))); };
const closureOf = (ev, n) => { const d = []; for (let k = 0; k + n < ev.length; k++) d.push(w180(ev[k + n].longitude - ev[k].longitude)); return { drift: mean(d), scatter: rms0(d) }; };
const median = (a) => { const s = a.map(Math.abs).sort((p, q) => p - q); return s[Math.floor(s.length / 2)]; };

test('[THEOREM] the cycles from the integers: Śukra 8·Ś − 13·S = 19,008 (227.27 yr); the antar polygon 142 in 227.00 yr; the Sūrya–Budha–Śukra locks; the saros', () => {
  const b = X.transitBeat('venus').beat13_8;
  assert.equal(b.revolutionsPerYuga, 8 * 7022376 - 13 * 4320000);
  assert.equal(b.revolutionsPerYuga, 19008);
  assert.ok(Math.abs(b.years - 4320000 / 19008) < 1e-9);
  const p142 = X.polygons('venus', 'sun', 'antar').find((p) => p.n === 142);
  assert.ok(p142 && Math.abs(p142.years - 227.0) < 0.01 && Math.abs(p142.drift) < 0.1, JSON.stringify(p142));
  assert.deepEqual(X.locks(3000).map((l) => l.years).filter((y) => y >= 8), [8, 13, 19, 27, 40, 72, 171, 697, 1808, 2505]);
  const e = X.eclipseCycles();
  assert.ok(Math.abs(e.eclipseYear - 1577917828 / (4320000 + 232238)) < 1e-9);
  assert.ok(Math.abs(e.saros.dDraconic) < 0.05 && Math.abs(e.saros.dEclipseYears + 0.547) < 0.002 && Math.abs(e.saros.dAnomalistic) < 0.25, JSON.stringify(e.saros));
  assert.equal(X.meanCycle('mercury', 'venus'), null, 'Budha–Śukra: both geocentric means are the Sun\'s — no cycle of its own');
});

test('[MEASURED] with the Sūrya the manda decides: the rule against the text\'s own yutis, 1000–3000 CE', (t) => {
  const lines = [];
  for (const [p, kind, ns, lo, hi] of [['venus', 'antar', [5, 142], 0.97, 1.03], ['jupiter', 'pratiyuti', [10, 11, 76], 0.97, 1.03], ['mars', 'pratiyuti', [7, 37], 0.85, 1.0]]) {
    const ev = X.sunYutis(p, KD(1000), KD(3000), kind);
    for (const n of ns) {
      const m = closureOf(ev, n), r = X.closure(p, 'sun', n, kind);
      assert.equal(r.element.startsWith('manda'), true);
      const q = m.scatter / r.rule;
      lines.push(`${p} ${kind} n ${n}: drift ${m.drift.toFixed(2)}°, measured ±${m.scatter.toFixed(3)}°, rule ±${r.rule.toFixed(3)}° (÷ ${q.toFixed(3)})`);
      assert.ok(q >= lo && q <= hi, lines[lines.length - 1]);
    }
  }
  t.diagnostic(lines.join('\n'));
});

test('[MEASURED] with the Candra the śīghra decides: Candra–Śukra samāgamas, 1800–2100 CE', (t) => {
  const c = G.conjunctions(KD(1800), KD(2100), { bodies: ['moon', 'venus'] });
  const lines = [];
  for (const n of [12, 99]) {
    const m = closureOf(c, n), r = X.closure('moon', 'venus', n);
    lines.push(`n ${n}: measured ±${m.scatter.toFixed(3)}°, rule ±${r.rule.toFixed(3)}° (śīghra ${r.parts.sighra.toFixed(3)}) ÷ ${(m.scatter / r.rule).toFixed(3)}`);
    assert.ok(Math.abs(m.scatter / r.rule - 1) < 0.05 && r.parts.sighra > 10 * r.parts.manda, lines[lines.length - 1]);
  }
  t.diagnostic(lines.join('\n'));
});

test('[MEASURED] Śukra with Guru: the elongation decides; the yuti of a cycle is the first crossing, 1000–3000 CE', (t) => {
  const c = G.conjunctions(KD(1000), KD(3000), { bodies: ['venus', 'jupiter'] });
  // the lift of (Śukra − Guru) climbs one level a Sūrya–Guru cycle; near retrogression it crosses three times — keep the first
  // the direction of each crossing from the places themselves (the text's 2.50-2.51 motion can turn on other days near a station)
  const rel = (x) => w180(G.truePlace(x, 'venus').longitude - G.truePlace(x, 'jupiter').longitude);
  const ev = []; let level = 0, top = 0;
  for (const x of c) { const up = rel(x.t + 0.01) > rel(x.t - 0.01); level += up ? 1 : -1; if (level > top) { top = level; ev.push(x); } }
  const cycles = (KD(3000) - KD(1000)) / X.meanCycle('venus', 'jupiter').days;
  assert.ok(Math.abs(ev.length - cycles) < 2, `${ev.length} first crossings, ${cycles.toFixed(1)} cycles; ${c.length} crossings in all`);
  const lines = [];
  for (const n of [10, 11, 76]) {
    const m = closureOf(ev, n), r = X.closure('venus', 'jupiter', n);
    lines.push(`n ${n}: measured ±${m.scatter.toFixed(3)}°, rule ±${r.rule.toFixed(3)}° (elongation ${r.parts.elongation.toFixed(3)}, manda ${r.parts.manda.toFixed(3)}) ÷ ${(m.scatter / r.rule).toFixed(3)}`);
    assert.ok(r.element === 'elongation' && Math.abs(m.scatter / r.rule - 1) < 0.05, lines[lines.length - 1]);
  }
  t.diagnostic(`${c.length} crossings → ${ev.length} yutis (one a cycle)\n` + lines.join('\n'));
});

test('[MEASURED] Budha with Śukra closes only on the Sūrya–Budha–Śukra locks: the elongation law at 40 and 697 years', (t) => {
  const c = G.conjunctions(KD(1000), KD(2800), { bodies: ['mercury', 'venus'] }), T = c.map((x) => x.t);
  const near = (x) => { let lo = 0, hi = T.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m] < x) lo = m; else hi = m; } return Math.abs(T[lo] - x) < Math.abs(T[hi] - x) ? lo : hi; };
  const el = (x, p) => w180(G.truePlace(x, p).longitude - S.sphutaAtDays(x).sun);
  const lines = [];
  for (const Y of [40, 697]) {
    const law = [], meas = [];
    for (let k = 0; k < c.length; k += 3) {
      const x = c[k].t + Y * YR; if (x > T[T.length - 1]) break;
      const eB = el(c[k].t + 0.5, 'mercury') - el(c[k].t - 0.5, 'mercury'), eS = el(c[k].t + 0.5, 'venus') - el(c[k].t - 0.5, 'venus');
      law.push(w180(X.lockShift(Y, eB, eS))); meas.push(w180(c[near(x)].longitude - c[k].longitude));
    }
    lines.push(`Y ${Y}: median |closure| measured ${median(meas).toFixed(2)}°, by the law ${median(law).toFixed(2)}°`);
    assert.ok(Math.abs(median(meas) / median(law) - 1) < 0.15, lines[lines.length - 1]);
  }
  t.diagnostic(lines.join('\n'));
});

test('[MEASURED] the pāta\'s gate: Śukra\'s transits (its latitude under the half-sum of the discs, 4.2-4.3 and 7.13-7.14) come in 8-year pairs 89.5 and 121.5 years apart, and come back after the 227-year 13:8 beat; Budha\'s after 46 years', (t) => {
  const v = X.transits('venus', KD(1000), KD(3000)), gaps = v.slice(1).map((x, i) => Math.round((x.t - v[i].t) / YR * 2) / 2);
  assert.ok([...new Set(gaps)].every((g) => [8, 89.5, 97.5, 121.5].includes(g)), gaps.join(','));
  const vb = v.filter((x) => x.t + 227.5 * YR < KD(3000)), vr = vb.filter((x) => v.some((y) => Math.abs((y.t - x.t) / YR - 227) < 0.3));
  assert.ok(vr.length / vb.length > 0.8, `${vr.length}/${vb.length}`);
  const m = X.transits('mercury', KD(1800), KD(2100)), back = m.filter((x) => x.t + 46 * YR < KD(2100));
  const again = back.filter((x) => m.some((y) => Math.abs(y.t - x.t - 46.0 * YR) < 0.2 * YR));
  assert.ok(again.length / back.length > 0.8, `${again.length}/${back.length}`);
  t.diagnostic(`Śukra 1000–3000: ${v.length} transits, gaps ${gaps.join(', ')}; ${vr.length}/${vb.length} come back after 227 years; Budha 1800–2100: ${m.length} transits, ${again.length}/${back.length} come back after 46 years`);
});

test('[MEASURED] the eclipses of the text keep the saros: a lunar eclipse 223 amāvāsyās later, 1950–2050', (t) => {
  const site = { latitude: SITE_LAT, deshantara: 0 }, all = H.eclipsesBetween(KD(1950), KD(2069), site), syn = X.eclipseCycles().synodic;
  const lunar = all.filter((e) => e.kind === 'lunar' || e.lunar || /lunar|candra/i.test(String(e.kind || e.type || '')));
  const tOf = (e) => (typeof e.middle === 'number' ? e.middle : e.t), base = lunar.filter((e) => tOf(e) < KD(2051));
  const again = base.filter((e) => lunar.some((f) => Math.abs(tOf(f) - tOf(e) - 223 * syn) < 1));
  assert.ok(base.length > 100 && again.length / base.length > 0.85, `${again.length}/${base.length}`);
  t.diagnostic(`${again.length} of ${base.length} lunar eclipses recur 223 amāvāsyās later (the saros, −0.043 d from 242 nodal months)`);
});

test('[FRAME] ss-chakra.js is sovereign: it requires only sphuta, ss-graha and ss-grahana, names no modern source, and has no trigonometry of its own', () => {
  const src = fs.readFileSync(path.join(__dirname, 'ss-chakra.js'), 'utf8');
  const reqs = [...src.matchAll(/\brequire\s*\(\s*["']([^"']+)["']\s*\)/g)].map((m) => m[1]);
  assert.deepEqual(reqs, ['./sphuta.js', './ss-graha.js', './ss-grahana.js']);
  assert.equal(/\b(?:DE4\d\d|VSOP\d*|ELP\d*|Swiss|swisseph|Gaia|IERS|DrikTier)\b|finals\.all|DeltaT|astronomy-engine/.test(src), false);
  assert.equal(/Math\.(?:sin|cos|tan|asin|acos|atan2?|hypot|PI)\b/.test(src), false, 'only the text\'s own curves (2.39, 2.40-2.42)');
});
