'use strict';
/**
 * प्रमाण: गणित (the sealed records; each file states its own class)
 * _records.js — the sealed records the engine serves, each loaded by a static require: a bundler inlines them, and nothing in
 * yantra/ touches the file system. Every record is written only by its script in ../tantra and carries its own witness (sha,
 * lattice, epoch); the loaders that read them (bija-samskara, purnanka-bandha-tantra, purnanka-graha-engine, rahu-ketu-sandhi,
 * udaya-bija) refuse a record made on another lattice. A test may serve a tampered record through `override(name, fn)` to see it
 * refused, and `override(name, null)` to stop. [गणित: records are the engine's own derivations; their classes are in each file]
 * Also decodes Vak Numeral15 (base-19683 = 3^9) packed bija-patra records when loaded in browser builds.
 */
const b64Bytes = (s) => {
  if (typeof Buffer !== 'undefined') {
    const b = Buffer.from(s, 'base64');
    return new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
  }
  const raw = atob(s), out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
};

function unpackBija(packed) {
  const fb = b64Bytes(packed.f32B64), dv = new DataView(fb.buffer, fb.byteOffset, fb.byteLength);
  const fArr = new Float64Array(fb.byteLength >> 2);
  for (let i = 0; i < fArr.length; i++) fArr[i] = dv.getFloat32(i * 4, true);
  if (packed.ovIdxB64 && packed.ovValB64) {
    const oib = b64Bytes(packed.ovIdxB64), ovb = b64Bytes(packed.ovValB64);
    const oidv = new DataView(oib.buffer, oib.byteOffset, oib.byteLength);
    const ovdv = new DataView(ovb.buffer, ovb.byteOffset, ovb.byteLength);
    for (let i = 0; i < (oib.byteLength >> 1); i++) fArr[oidv.getUint16(i * 2, true)] = ovdv.getFloat64(i * 8, true);
  }

  const kp = packed.kPack;
  const n15b = b64Bytes(kp.n15B64), n15dv = new DataView(n15b.buffer, n15b.byteOffset, n15b.byteLength);
  const entries = new Array(kp.entryCount);
  for (let i = 0, p = 0; i < kp.entryCount; i += 3, p += 2) {
    let v = n15dv.getUint16(p * 2, true) + 19683 * n15dv.getUint16((p + 1) * 2, true);
    entries[i] = v % 481; v = (v - entries[i]) / 481;
    if (i + 1 < kp.entryCount) { entries[i + 1] = v % 481; v = (v - entries[i + 1]) / 481; }
    if (i + 2 < kp.entryCount) entries[i + 2] = v;
  }

  const lens = b64Bytes(kp.lensB64);
  const uniq = new Array(kp.uniqCount);
  for (let u = 0, ep = 0; u < kp.uniqCount; u++) {
    const vec = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const nc = (u & 1) ? (lens[u >> 1] >> 4) & 0x0f : lens[u >> 1] & 0x0f;
    for (let j = 0; j < nc; j++) {
      const e = entries[ep++], idx = (e / 37) | 0;
      vec[idx] = (e % 37) - 18;
    }
    uniq[u] = vec;
  }

  const ib = b64Bytes(kp.idxsB64), idv = new DataView(ib.buffer, ib.byteOffset, ib.byteLength);
  let fi = 0, ki = 0;
  const rf = () => fArr[fi++], rk = () => uniq[idv.getUint16(ki++ * 2, true)];
  const P = structuredClone(packed.skel);
  if (P.kala && P.kala.secB64) {
    const kb = b64Bytes(P.kala.secB64), kdv = new DataView(kb.buffer, kb.byteOffset, kb.byteLength);
    const sec = new Array(kb.byteLength >> 3);
    for (let i = 0; i < sec.length; i++) sec[i] = kdv.getFloat64(i * 8, true);
    P.kala = { t0: P.kala.t0, step: P.kala.step, sec };
  }
  for (const key of Object.keys(P)) {
    if (key === 'dirgha') {
      for (const body of Object.keys(P.dirgha.geo || {})) {
        const bg = P.dirgha.geo[body];
        if (!bg || !Array.isArray(bg.terms)) continue;
        bg.terms = bg.terms.map(([fam, a0Len, pLen, fLen]) => {
          const k = rk(), a0 = [], past = [], future = [];
          for (let i = 0; i < a0Len; i++) a0.push(rf());
          for (let i = 0; i < pLen; i++) past.push([rf(), rf()]);
          for (let i = 0; i < fLen; i++) future.push([rf(), rf()]);
          return { k, fam, a0, past, future };
        });
      }
    } else if (P[key] && typeof P[key] === 'object' && key !== 'bahya' && key !== 'kala') {
      for (const fk of Object.keys(P[key])) {
        if (fk.toLowerCase().includes('terms') && typeof P[key][fk] === 'number') {
          const n = P[key][fk], arr = new Array(n);
          for (let i = 0; i < n; i++) arr[i] = { k: rk(), s: rf(), c: rf(), sT: rf(), cT: rf() };
          P[key][fk] = arr;
        }
      }
    }
  }
  return { name: packed.name, technique: packed.technique, frame: packed.frame, sha256: packed.sha256, sealedOn: packed.sealedOn, params: P };
}

const LOADERS = Object.freeze({
  'bija-patra.json': () => require('./bija-patra.json'),
  'candra-bandha.json': () => require('./candra-bandha.json'),
  'bandha-patra.json': () => require('./bandha-patra.json'),
  'patha-bandha.json': () => require('./patha-bandha.json'),
  'rahu-ketu-sandhi.json': () => require('./rahu-ketu-sandhi.json'),
  'udaya-bija.json': () => require('./udaya-bija.json'),
  'ss8-dhruva.json': () => require('./ss8-dhruva.json'),
});
const over = new Map();
// each load is a fresh copy: the loaders annotate what they get (BigInt fields, caches), and the cached JSON must stay the record as written
function load(name) {
  const f = over.get(name) || LOADERS[name];
  if (!f) throw new RangeError(`records: no such record "${name}"`);
  const val = f();
  if (name === 'bija-patra.json' && val && val.__vakNumeral15 === 1) return unpackBija(val);
  return structuredClone(val);
}
function override(name, fn) { if (!(name in LOADERS)) throw new RangeError(`records: no such record "${name}"`); if (fn) over.set(name, fn); else over.delete(name); }
module.exports = Object.freeze({ load, override, unpackBija, names: Object.freeze(Object.keys(LOADERS)) });
