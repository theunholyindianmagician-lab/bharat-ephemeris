'use strict';
// spk.js — a minimal reader of NASA-JPL SPK kernels (DAF, segment type 2: Chebyshev position), for comparisons only.
// spk.open(path) → { pos(target, center, jdTDB) → [x, y, z] km (ICRF), segments }. Chains are summed by the caller.
const fs = require('fs');
function open(file) {
  const buf = fs.readFileSync(file), le = buf.toString('latin1', 88, 96).startsWith('LTL');
  const i32 = (o) => (le ? buf.readInt32LE(o) : buf.readInt32BE(o)), f64 = (o) => (le ? buf.readDoubleLE(o) : buf.readDoubleBE(o));
  const ND = i32(8), NI = i32(12), FWARD = i32(76), SS = ND + Math.floor((NI + 1) / 2), segs = [];
  for (let rec = FWARD; rec; ) {
    const base = (rec - 1) * 1024, next = f64(base), n = f64(base + 16);
    for (let k = 0; k < n; k++) {
      const o = base + 24 + k * SS * 8, et0 = f64(o), et1 = f64(o + 8), io = o + ND * 8;
      const ints = Array.from({ length: NI }, (_, j) => i32(io + 4 * j));
      segs.push({ et0, et1, target: ints[0], center: ints[1], frame: ints[2], type: ints[3], a0: ints[4], a1: ints[5] });
    }
    rec = next;
  }
  const word = (addr) => f64((addr - 1) * 8);
  for (const s of segs) if (s.type === 2) { s.init = word(s.a1 - 3); s.intlen = word(s.a1 - 2); s.rsize = word(s.a1 - 1); s.n = word(s.a1); }
  function pos(target, center, jdTDB) {
    const et = (jdTDB - 2451545.0) * 86400, s = segs.find((x) => x.target === target && x.center === center && x.type === 2 && et >= x.et0 && et <= x.et1);
    if (!s) throw new RangeError(`spk: no segment ${target}/${center} at JD ${jdTDB}`);
    let i = Math.floor((et - s.init) / s.intlen); if (i >= s.n) i = s.n - 1;
    const r0 = s.a0 + i * s.rsize, mid = word(r0), rad = word(r0 + 1), deg = (s.rsize - 2) / 3 - 1, x = (et - mid) / rad;
    const T = [1, x]; for (let k = 2; k <= deg; k++) T.push(2 * x * T[k - 1] - T[k - 2]);
    return [0, 1, 2].map((c) => { let v = 0; for (let k = 0; k <= deg; k++) v += word(r0 + 2 + c * (deg + 1) + k) * T[k]; return v; });
  }
  return { pos, segments: segs };
}
module.exports = { open };
