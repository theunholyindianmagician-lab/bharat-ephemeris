'use strict';
/**
 * प्रमाण: भारतीय-रूप·पुनर्मापित (the frame: ε, ayanāṃśa, the star-rotation, lagna and sunrise — the text's forms re-measured, udaya-bija.json) · दृक् for the measurement
 * udaya-bija.js — उदय-बीज: the frame every lagna, sunrise and sāyana place stands on, as the text's own numbers with measured
 * bīja (the paramparā's way, as for the grahas in bija-samskara.js):
 *   parama-krānti ε  — the text's 24° (SS 2.28; its jyā 1397) + bīja, measured from the Sun's declination;
 *   ayanāṃśa         — the text's libration of the equinox (SS 3.9–3.12: ±27°, 600 turns in a mahāyuga, zero in Kali 3600) + bīja;
 *   star-rotation    — the meridian's place: the text's star-days (SS 1.34: 1,582,237,828 in 1,577,917,828 civil days; at the
 *                      Kali start the mean Sun on Laṅkā's lower meridian) + bīja.
 * Each bīja is a cubic in centuries from the measured window's middle plus the periodic nodding of the equinox (arguments: the
 * Moon's node Ω, twice the Sun, twice the Moon, 2Ω — the text's means with their measured bīja), every amplitude in
 * udaya-bija.json, measured against the owner's sky 1850–2150 (rms: ε 0.03″, ayanāṃśa 0.12″, rotation 2″).
 * On it: lagna and madhya-lagna (the sphere's exact relations in R-sine form), and sunrise/sunset of any Sun the caller gives
 * (two conventions: the text's — the Sun's centre on the true horizon; and the upper limb with 34′ refraction).
 * Outside the measured window the measured rates carry on to ±5 centuries; the curvature and the nodding's drift are held.
 * The ayanāṃśa stands on the text's whole libration (D23): its measured bīja is a shift of the libration's phase, so beyond the
 * rising segment (2299 CE) it turns with the text and stays within ±27° (+ the nodding) at every epoch.
 * Every sine and arc by Mādhava (carried inside this file, identical to madhava-ganita.js). Time: civil ahargaṇa (days since
 * Laṅkā midnight at the Kali start). Self-contained: this file and udaya-bija.json travel together to every engine.
 */

// ── Mādhava's sine and arc, carried inside this file so that every engine can hold the same frame unchanged ────────────────
// (identical to madhava-ganita.js: the Kaṭapayādi sine on R = 3437′44″48‴; the arc series with the tri-karaṇī step)
const SQRT3 = (() => { let x = 1.7; for (let i = 0; i < 8; i++) x = (x + 3 / x) / 2; return x; })();     // tri-karaṇī by the repeated (asakṛt) halving
const PI = (() => { const t = []; let p = 1; for (let k = 0; k < 60; k++) { t.push(p / (2 * k + 1)); p *= -1 / 3; } let s = 0; for (let k = 59; k >= 0; k--) s += t[k]; return 2 * SQRT3 * s; })();   // √12 series, smallest terms first
const TAN15 = 2 - SQRT3, R_MIN = 3437 + 44 / 60 + 48 / 3600, Q = 5400, RAD = PI / 180;
const C1 = 7994380 / 3600, C2 = 986267 / 3600, C3 = 57941 / 3600, C4 = 1986 / 3600, C5 = 44 / 3600;
const rsinQuadrant = (s) => { const x = s / Q, x2 = x * x; return s - x * x2 * (C1 - x2 * (C2 - x2 * (C3 - x2 * (C4 - x2 * C5)))); };
function jya(deg) { let d = deg % 360; if (d < 0) d += 360; let sign = 1; if (d >= 180) { d -= 180; sign = -1; } if (d > 90) d = 180 - d; return sign * rsinQuadrant(d * 60) / R_MIN; }
const kojya = (deg) => jya(deg + 90);
function arcSeries(z) { const z2 = z * z; let term = z, sum = z; for (let k = 1; k < 40; k++) { term *= -z2; const add = term / (2 * k + 1); sum += add; if (Math.abs(add) < 1e-18) break; } return sum; }
function arctan(z) { if (z < 0) return -arctan(-z); if (z > 1) return PI / 2 - arctan(1 / z); if (z > TAN15) return PI / 6 + arcSeries((SQRT3 * z - 1) / (SQRT3 + z)); return arcSeries(z); }
function capa(y, x) { if (x === 0 && y === 0) return 0; let a; if (Math.abs(x) >= Math.abs(y)) { a = arctan(y / x); if (x < 0) a += PI; } else { a = PI / 2 - arctan(x / y); if (y < 0) a += PI; } let d = a / RAD; d %= 360; if (d < 0) d += 360; return d; }
function capaOfJya(s) { const c = Math.sqrt(Math.max(0, 1 - s * s)); const d = capa(s, c); return d > 180 ? d - 360 : d; }
const MG = Object.freeze({ jya, kojya, capa, capaOfJya, PI, SQRT3 });

const D = 1577917828, STAR_DAYS = 1582237828;
const REV = Object.freeze({ sun: 4320000, moon: 57753336, node: 232238 });
const mod = (x, m) => ((x % m) + m) % m;
const wrap = (d) => mod(d + 180, 360) - 180;
const frac = (x) => x - Math.floor(x);
const turns = (rev, t) => ((rev * 1811) % 4) / 4 + (rev / D) * t;            // 452¾ yugas gone at the Kali start (SS 1.45–1.47)

let REC = null;
function rec() { if (!REC) REC = require('./_records.js').load('udaya-bija.json'); return REC; }

/** The text's star-rotation: the Greenwich meridian among the stars (degrees) at civil ahargaṇa t — t on this record's own day,
 *  counted from midnight on the meridian it was measured on (meridian.js RECORD_MERIDIAN_DEG, D13 rule A; udaya-bija.json rotationAtKali) */
const RECORD_MERIDIAN_DEG = require('./meridian.js').RECORD_MERIDIAN_DEG;
const textRotation = (t) => mod(180 - RECORD_MERIDIAN_DEG + 360 * frac((STAR_DAYS / D) * t), 360);
/** The text's ayanāṃśa (SS 3.9–3.12): a triangle of ±27° over 7200 years, zero in Kali 3600; years are the text's. */
function textAyanamsha(t) {
  const kaliYears = t * 4320000 / D, ph = mod(kaliYears - 3600, 7200);
  return ph <= 1800 ? ph * 27 / 1800 : ph <= 5400 ? 27 - (ph - 1800) * 54 / 3600 : -27 + (ph - 5400) * 27 / 1800;
}
/** The frame's base: the text's annual motion of the equinox (54″, the libration's rising segment Kali 3600–5400 = 499–2299 CE,
 *  the one the measurement sits on) carried straight on — a frame measured in 1850–2150 cannot follow a turning it never saw.
 *  Identical to textAyanamsha inside 499–2299 CE. */
const segmentAyanamsha = (t) => ((t * 4320000 / D) - 3600) * 27 / 1800;
/** The measured frame's ayanāṃśa on the text's whole libration (D23, owner 2026-11-10: the formula is permanent, from Kali 0).
 *  The measured mean bīja (constant + cubic, degrees) is read as a shift of the libration's PHASE: on the rising segment the
 *  text moves 54″ a year, so a bīja of b degrees is b ÷ (27°/1800 y) years of the same triangle. Inside 499–2299 CE this is
 *  identical to segmentAyanamsha + b (the measured window 1850–2150 is untouched, to the last digit); beyond the segment the
 *  frame turns with the text instead of running on in a straight line, so it never leaves ±27° (it reached 38° in 3000 CE
 *  before). The periodic nodding is added as it is: it is a nodding, not a part of the libration. */
const RATE_DEG_PER_YEAR = 27 / 1800;
const librationAyanamsha = (t, meanBija, nodBija) => textAyanamsha(t + (meanBija / RATE_DEG_PER_YEAR) * D / 4320000) + nodBija;
const splitBija = (b, c) => { let mean = 0, nod = 0; for (let i = 0; i < c.length; i++) { if (i < 4) mean += b[i] * c[i]; else nod += b[i] * c[i]; } return { mean, nod }; };
/** The nodding's arguments: the text's means of the Moon's node, the Sun and the Moon, with their measured bīja (degrees). */
function nodArgs(t) {
  const A = rec().argMeans, T = (t - A.madhya) / 36525, Tl = Math.max(-5, Math.min(5, T)), Ts = Math.max(-1.6, Math.min(1.6, T));
  const lin = (v, b) => mod(v + b[0] + b[1] * Tl + b[2] * Ts * Ts, 360);
  return { Om: lin(360 - 360 * frac(turns(REV.node, t)), A.rahu), Ls: lin(360 * frac(turns(REV.sun, t)), A.sun), Lm: lin(360 * frac(turns(REV.moon, t)), A.moon) };
}
function design(t) {
  // outside the measured window the measured rate carries on (the linear term, to ±holdLinear centuries — precession does not
  // stop) and only the curvature and the drift of the nodding are held at the window's edge (±hold) — as the grahas' bīja holds
  const r = rec(), T = (t - r.madhya) / 36525, HL = r.holdLinear || 5;
  const Tl = Math.max(-HL, Math.min(HL, T)), Tf = Math.max(-r.hold, Math.min(r.hold, T)), a = nodArgs(t);
  const c = [1, Tl, Tf * Tf, Tf * Tf * Tf];
  for (const x of [a.Om, 2 * a.Ls, 2 * a.Lm, 2 * a.Om]) c.push(MG.jya(x), MG.kojya(x));
  c.push(Tf * MG.jya(a.Om), Tf * MG.kojya(a.Om));
  return c;
}
const dot = (x, c) => c.reduce((s, v, i) => s + v * x[i], 0);
/** parama-krānti (degrees) at civil ahargaṇa t. */
const RD = (t) => require('./meridian.js').recordDays(t);   // the engine's civil day → this record's own day (owner rule A, 2026-11-02; D13 aside)
const epsilon = (t) => { t = RD(t); return 24 + dot(rec().bija.eps, design(t)); };
/** ayanāṃśa (degrees) at civil ahargaṇa t. */
const ayanamshaIAE = (t) => { t = RD(t); const b = splitBija(rec().bija.ayanamsha, design(t)); return librationAyanamsha(t, b.mean, b.nod); };   // the measured frame's ayanāṃśa (zero: IAE 1956), kept for the record
const ayanamsha = (t) => ayanamshaIAE(t) - require('./ss8-dhruva.js').dhruvaDeg(t);         // served: the zero is SS 8's Citrā (D21)
/** the Greenwich meridian's sāyana place (degrees; its right ascension) at civil ahargaṇa t. */
const rotation = (t) => { t = RD(t); return mod(textRotation(t) + dot(rec().bija.rotation, design(t)), 360); };
/** the mean parts (the cubic bīja only, without the nodding): { eps, ayan, rot } — the nodding is the difference from frame(t). */
function meanFrame(t) {
  t = RD(t);
  const c = design(t).map((v, i) => (i < 4 ? v : 0)), r = rec();
  return { eps: 24 + dot(r.bija.eps, c), ayan: librationAyanamsha(t, dot(r.bija.ayanamsha, c), 0), rot: mod(textRotation(t) + dot(r.bija.rotation, c), 360) };
}
/** all three at once (one design row). */
function frame(t) { const t0 = t; t = RD(t); const c = design(t), r = rec(); return { eps: 24 + dot(r.bija.eps, c), ayan: (() => { const b = splitBija(r.bija.ayanamsha, c); return librationAyanamsha(t, b.mean, b.nod); })() - require('./ss8-dhruva.js').dhruvaDeg(t0), rot: mod(textRotation(t) + dot(r.bija.rotation, c), 360) }; }

/** Lagna and madhya-lagna (nirayaṇa, degrees) at civil ahargaṇa t for latitude φ and longitude east λ (degrees). */
function lagna(t, lat, lonEast) {
  const f = frame(t), ramc = mod(f.rot + lonEast, 360);
  const tanPhi = MG.jya(lat) / MG.kojya(lat);
  const ascT = MG.capa(MG.kojya(ramc), -(MG.jya(ramc) * MG.kojya(f.eps) + tanPhi * MG.jya(f.eps)));
  const mcT = MG.capa(MG.jya(ramc), MG.kojya(ramc) * MG.kojya(f.eps));
  return { lagna: mod(ascT - f.ayan, 360), madhyaLagna: mod(mcT - f.ayan, 360), sayanaLagna: ascT, ramc, eps: f.eps, ayanamsha: f.ayan };
}

/** Right ascension and declination (degrees) of a nirayaṇa place (λ, β) at civil ahargaṇa t. */
function equatorial(t, lam, beta, f = frame(t)) {
  const L = lam + f.ayan, se = MG.jya(f.eps), ce = MG.kojya(f.eps), sb = MG.jya(beta), cb = MG.kojya(beta), sl = MG.jya(L), cl = MG.kojya(L);
  const sd = sb * ce + cb * se * sl;
  return { ra: MG.capa(cb * sl * ce - sb * se, cb * cl), dec: MG.capaOfJya(Math.max(-1, Math.min(1, sd))) };
}
const SIDEREAL_RATE = 360 * STAR_DAYS / D;               // the meridian's turn per civil day among the stars (SS 1.34)
const HORIZON = Object.freeze({ text: 0, refracted: -50 / 60 });   // the Sun's centre: on the true horizon / 50′ below (34′ refraction + 16′ limb)
/**
 * Sunrise and sunset (civil ahargaṇa) of the civil day that starts at local midnight `dayStart`, at (lat, lonEast), for the Sun
 * the caller gives: sunAt(t) → { lam, beta } nirayaṇa degrees. convention 'text' (default: the centre on the true horizon) or
 * 'refracted'. Iterates the hour-angle relation (the asakṛt way) until the instant stops moving. null at polar day/night.
 */
function sunRiseSet(dayStart, lat, lonEast, sunAt, convention = 'text') {
  const h0 = HORIZON[convention]; if (h0 === undefined) throw new RangeError("udaya-bija: convention must be 'text' or 'refracted'");
  const sphi = MG.jya(lat), cphi = MG.kojya(lat), sh0 = MG.jya(h0);
  const solve = (sign) => {
    let t = dayStart + 0.5 - sign * 0.25;
    for (let it = 0; it < 12; it++) {
      const f = frame(t), s = sunAt(t), q = equatorial(t, s.lam, s.beta || 0, f);
      const cH = (sh0 - sphi * MG.jya(q.dec)) / (cphi * MG.kojya(q.dec));
      if (cH < -1 || cH > 1) return null;
      const H = MG.capa(Math.sqrt(1 - cH * cH), cH);                  // 0…180°
      const target = q.ra - sign * H, lst = f.rot + lonEast;
      const dt = wrap(target - lst) / SIDEREAL_RATE;
      t += dt; if (Math.abs(dt) < 1e-7) break;
    }
    return t;
  };
  return { rise: solve(+1), set: solve(-1), convention };
}

module.exports = Object.freeze({ epsilon, ayanamsha, ayanamshaIAE, librationAyanamsha, rotation, frame, meanFrame, lagna, equatorial, sunRiseSet, textAyanamsha, segmentAyanamsha, textRotation, nodArgs, design, SIDEREAL_RATE, HORIZON, record: rec });
