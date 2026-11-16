// web-patha.js — पाठ beside the served value, on every door (APEX §3.10). A SEPARATE entry so that web.js and the Spanda door stay light
// (the text tier with its records doubles a bundle: 3.5 → 6.6 MB); a page that wants the text beside the sky requires this instead of web.js.
// The text as written: means from the Kali start (SS 1.29–34), the four steps on the 24 jyās (2.17–45), the ayanāṃśa of 3.9–12, the day
// from midnight at the D13 meridian — no bīja, no measured term (patha/ss-tier.js, samskara null). Served lazily: W.patha.* asks for it
// outright; every door's answer also carries a non-enumerable `.patha` getter (JSON and Object.keys never see it; reading it computes once).
'use strict';
const W = require('./web.js');
const ST = () => require('./patha/ss-tier.js');
const PLAIN = Object.freeze({ samskara: null });
const PATHA_LABEL = Object.freeze({ tier: 'patha', pramana: 'पाठ', rule: 'the Sūrya-Siddhānta as written: means from the Kali start (1.29–34), the four steps on the 24 jyās (2.17–45), the ayanāṃśa of 3.9–12 (the libration), the civil day from midnight at the D13 meridian; no bīja, no measured term' });
const PATHA_BODY = Object.freeze({ sun: 'surya', moon: 'candra', mars: 'mangala', mercury: 'budha', jupiter: 'guru', venus: 'shukra', saturn: 'shani', rahu: 'rahu', ketu: 'ketu' });
const patha = Object.freeze({
  label: PATHA_LABEL,
  grahas: (jd) => { const g = ST().grahas(jd, PLAIN), o = { ...PATHA_LABEL, jd }; for (const [k, sk] of Object.entries(PATHA_BODY)) { const m = g.mean && g.mean[sk]; o[k] = { lon: g[sk], lat: g.latitudeDeg && g.latitudeDeg[sk] !== undefined ? g.latitudeDeg[sk] : 0, meanLon: m === undefined ? undefined : typeof m === 'number' ? m : m.mean }; } return o; },
  ayanamsha: (jd) => ST().ayanamshaDeg(jd, PLAIN),
  lagna: (jd, lat, lonEast) => { const S = ST(), site = { latitude: lat, longitude: lonEast }, L = S.lagna(jd, site, PLAIN), M = S.meridian(jd, site, PLAIN); return { ...PATHA_LABEL, lagna: L.longitude, madhyaLagna: M.madhyaLagna.longitude, ramc: M.ramcDeg, ayanamsha: S.ayanamshaDeg(jd, PLAIN), method: `${L.method}; ${M.method}` }; },
  day: (jd, lat, lonEast) => ({ ...PATHA_LABEL, ...ST().dayOf(jd, { latitude: lat, longitude: lonEast }, PLAIN) }),
  limbs: (jd) => ({ ...PATHA_LABEL, ...ST().limbsAt(jd, PLAIN) }),
  /** the Vedic clock on the text's own civil day (the text's rule on the plain text places, ss-tier dayOf) and the named muhūrtas on
   *  its calendar: the same cut (kala-vibhaga.js) as the served door; apparent solar time is दृक् and is not repeated here */
  ghadi: (jd, lat, lonEast) => { const S = ST(), d = S.dayOf(jd, { latitude: lat, longitude: lonEast }, PLAIN), mu = S.muhurta(PLAIN), site = { latitude: lat, deshantara: lonEast - W.MERIDIAN_DEG };
    return W.ghadi.ofDay(jd, lat, lonEast, { ...d, sunriseRule: 'patha' }, (N) => mu.muhurtas(N, site), PATHA_LABEL, false); },
  /** the graha clocks with the pitr face on the text's elongation (sphuta.js, the plain text tier's Sun and Moon) */
  grahaGhadi: (jd) => W.grahaGhadi.onText(jd, PATHA_LABEL),
  /** Phase B STEP 3b: sankrantis, rtus, saura nakshatras, ayanas and festivals on the plain text's places and SS 3.9-12 ayanamsha */
  sankrantis: (jd1, jd2) => { const S = ST(), U = S.utsava(PLAIN); return W.sankrantis.on(U, S.daysOfJd, S.jdOfDays, PATHA_LABEL)(jd1, jd2); },
  rtus: (jd1, jd2) => { const S = ST(), U = S.utsava(PLAIN); return W.rtus.on(U, S.daysOfJd, S.jdOfDays, PATHA_LABEL)(jd1, jd2); },
  saurNakshatras: (jd1, jd2) => { const S = ST(), U = S.utsava(PLAIN); return W.saurNakshatras.on(U, S.daysOfJd, S.jdOfDays, PATHA_LABEL)(jd1, jd2); },
  ayanas: (jd1, jd2) => { const S = ST(), U = S.utsava(PLAIN); return W.ayanas.on(U, S.daysOfJd, S.jdOfDays, PATHA_LABEL)(jd1, jd2); },
  festivals: (jd1, jd2, lat, lonEast, opts) => {
    const S = ST(), U = S.utsava(PLAIN);
    const list = U.festivals(S.daysOfJd(jd1), S.daysOfJd(jd2), S.siteOf({ latitude: lat, longitude: lonEast }), opts);
    Object.defineProperty(list, 'label', { value: PATHA_LABEL, enumerable: false });
    return list;
  },
});
/** hang a lazy, non-enumerable `.patha` on a door's answer (preserving Array identity when the answer is an array) */
function beside(obj, get) {
  let o = obj;
  if (Array.isArray(obj)) {
    o = Object.isFrozen(obj) || Object.isSealed(obj) ? obj.slice() : obj;
    if (obj.unplaced !== undefined) Object.defineProperty(o, 'unplaced', { value: obj.unplaced, enumerable: false });
  } else if (Object.isFrozen(obj) || Object.isSealed(obj)) {
    o = { ...obj };
  }
  Object.defineProperty(o, 'patha', { enumerable: false, configurable: true, get() { const v = get(); Object.defineProperty(o, 'patha', { value: v, enumerable: false, configurable: false }); return v; } });
  return o;
}

/** the same door as web.js, every answer of grahas, panchanga, civilDay, lagna, ghadi, grahaGhadi, sankrantis, rtus, saurNakshatras, ayanas, festivals carrying its `.patha` sibling, plus `patha.*` outright */
module.exports = Object.freeze({
  ...W, patha,
  ghadi: (jd, lat, lonEast, opts) => beside(W.ghadi(jd, lat, lonEast, opts), () => patha.ghadi(jd, lat, lonEast)),
  grahaGhadi: (jd) => beside(W.grahaGhadi(jd), () => patha.grahaGhadi(jd)),
  grahas: (jd) => beside(W.grahas(jd), () => patha.grahas(jd)),
  civilDay: (jd, lat, lonEast, opts) => beside(W.civilDay(jd, lat, lonEast, opts), () => patha.day(jd, lat, lonEast)),
  panchanga: (jd, lat, lonEast, opts) => beside(W.panchanga(jd, lat, lonEast, opts), () => ({ ...patha.day(jd, lat, lonEast), limbs: patha.limbs(jd) })),
  lagna: (jd, lat, lonEast) => beside(W.lagna(jd, lat, lonEast), () => patha.lagna(jd, lat, lonEast)),
  sankrantis: (jd1, jd2) => beside(W.sankrantis(jd1, jd2), () => patha.sankrantis(jd1, jd2)),
  rtus: (jd1, jd2) => beside(W.rtus(jd1, jd2), () => patha.rtus(jd1, jd2)),
  saurNakshatras: (jd1, jd2) => beside(W.saurNakshatras(jd1, jd2), () => patha.saurNakshatras(jd1, jd2)),
  ayanas: (jd1, jd2) => beside(W.ayanas(jd1, jd2), () => patha.ayanas(jd1, jd2)),
  festivals: (jd1, jd2, lat, lonEast, opts) => beside(W.festivals(jd1, jd2, lat, lonEast, opts), () => patha.festivals(jd1, jd2, lat, lonEast, opts)),
});
