#!/usr/bin/env node
'use strict';
/**
 * tools/pack-bija.js — Vak Numeral15 (base-19683 = 3^9) + Float64 (slots/kala) + Float32 (terms/dirgha) packer.
 * Packs yantra/bija-patra.json losslessly for slots/kala and within < 1e-9 deg (< 0.00014") on terms/dirgha.
 * Can be required as { packBijaPatra } or run directly (`node tools/pack-bija.js --verify`) to verify
 * 3,291 instants across 1950-2050 and measure packed byte size.
 */
const B15 = 19683;
const K_OFFSET = 18;
const K_RADIX = 37; // [-18, +18] -> [0..36]
const E_RADIX = 13 * K_RADIX; // 481 states per non-zero entry (< 19683)

function encodeSparseKNumeral15(rows) {
  const uniq = [];
  const map = new Map();
  const idxs = new Uint16Array(rows.length);
  for (let r = 0; r < rows.length; r++) {
    const k = rows[r];
    const key = k.join(',');
    let id = map.get(key);
    if (id === undefined) {
      id = uniq.length;
      map.set(key, id);
      uniq.push(k);
    }
    idxs[r] = id;
  }

  // Nibble-pack lengths (0..13) of unique k vectors
  const lens = new Uint8Array(Math.ceil(uniq.length / 2));
  const entries = [];
  for (let u = 0; u < uniq.length; u++) {
    const k = uniq[u];
    let nc = 0;
    for (let i = 0; i < 13; i++) {
      if (k[i] !== 0) {
        entries.push(i * K_RADIX + (k[i] + K_OFFSET));
        nc++;
      }
    }
    if (u & 1) lens[u >> 1] |= (nc & 0x0f) << 4;
    else lens[u >> 1] |= nc & 0x0f;
  }

  // Pack 3 entries (481^3 = 111,284,641 < 19683^2 = 387,420,489) into 2 Vak Numeral15 words (0..19682)
  const words = [];
  for (let i = 0; i < entries.length; i += 3) {
    const e0 = entries[i];
    const e1 = i + 1 < entries.length ? entries[i + 1] : 0;
    const e2 = i + 2 < entries.length ? entries[i + 2] : 0;
    const v = e0 + E_RADIX * (e1 + E_RADIX * e2);
    const d0 = v % B15;
    const d1 = (v - d0) / B15;
    words.push(d0, d1);
  }

  return {
    uniqCount: uniq.length,
    entryCount: entries.length,
    lensB64: Buffer.from(lens.buffer, lens.byteOffset, lens.byteLength).toString('base64'),
    n15B64: Buffer.from(new Uint16Array(words).buffer).toString('base64'),
    idxsB64: Buffer.from(idxs.buffer, idxs.byteOffset, idxs.byteLength).toString('base64'),
  };
}

function packBijaPatra(bija) {
  const params = bija.params;
  const f32List = [];
  const ovIdx = [];
  const ovVal = [];
  const kRows = [];

  const pushFloat = (x) => {
    const idx = f32List.length;
    const f32 = Math.fround(x);
    f32List.push(f32);
    if (Math.abs(x - f32) > 3e-12) {
      ovIdx.push(idx);
      ovVal.push(x);
    }
  };

  const skel = {};
  for (const key of Object.keys(params)) {
    if (key === 'dirgha') {
      const d = {};
      for (const dk of Object.keys(params.dirgha)) {
        if (dk === 'geo') {
          const g = {};
          for (const body of Object.keys(params.dirgha.geo)) {
            const bg = params.dirgha.geo[body];
            if (!bg || !Array.isArray(bg.terms)) { g[body] = bg; continue; }
            g[body] = {
              ...bg,
              terms: bg.terms.map((t) => {
                kRows.push(t.k);
                for (const x of t.a0) pushFloat(x);
                for (const pair of t.past) { pushFloat(pair[0]); pushFloat(pair[1]); }
                for (const pair of t.future) { pushFloat(pair[0]); pushFloat(pair[1]); }
                return [t.fam, t.a0.length, t.past.length, t.future.length];
              }),
            };
          }
          d.geo = g;
        } else {
          d[dk] = params.dirgha[dk];
        }
      }
      skel.dirgha = d;
    } else if (key === 'kala') {
      skel.kala = {
        t0: params.kala.t0,
        step: params.kala.step,
        secB64: Buffer.from(new Float64Array(params.kala.sec).buffer).toString('base64'),
      };
    } else if (params[key] && typeof params[key] === 'object' && !Array.isArray(params[key]) && key !== 'bahya') {
      const b = {};
      for (const fk of Object.keys(params[key])) {
        if (fk.toLowerCase().includes('terms') && Array.isArray(params[key][fk])) {
          b[fk] = params[key][fk].length;
          for (const t of params[key][fk]) {
            kRows.push(t.k);
            pushFloat(t.s || 0);
            pushFloat(t.c || 0);
            pushFloat(t.sT || 0);
            pushFloat(t.cT || 0);
          }
        } else {
          b[fk] = params[key][fk];
        }
      }
      skel[key] = b;
    } else {
      skel[key] = params[key];
    }
  }

  return {
    __vakNumeral15: 1,
    name: bija.name,
    technique: bija.technique,
    frame: bija.frame,
    sha256: bija.sha256,
    sealedOn: bija.sealedOn,
    f32B64: Buffer.from(new Float32Array(f32List).buffer).toString('base64'),
    ovIdxB64: Buffer.from(new Uint16Array(ovIdx).buffer).toString('base64'),
    ovValB64: Buffer.from(new Float64Array(ovVal).buffer).toString('base64'),
    kPack: encodeSparseKNumeral15(kRows),
    skel,
  };
}

module.exports = { packBijaPatra };

if (require.main === module) {
  const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
  const root = path.resolve(__dirname, '..');
  const orig = JSON.parse(fs.readFileSync(path.join(root, 'yantra', 'bija-patra.json'), 'utf8'));
  const packed = packBijaPatra(orig);
  const packedStr = JSON.stringify(packed);
  const gz = zlib.gzipSync(packedStr).length;
  console.log(`pack-bija: raw ${packedStr.length} B, gzip ${gz} B (from ${fs.statSync(path.join(root, 'yantra', 'bija-patra.json')).size} B JSON)`);

  if (process.argv.includes('--verify')) {
    const { unpackBija } = require(path.join(root, 'yantra', '_records.js'));
    const BM = require(path.join(root, 'yantra', 'bija-samskara.js'));
    const unpacked = unpackBija(packed);
    // Test 3,291 instants across 1950-2050
    const MER = require(path.join(root, 'yantra', 'meridian.js'));
    const t0 = 2433282.5 - MER.KALI_JD0 + MER.MERIDIAN_DEG / 360;
    const t1 = 2469807.5 - MER.KALI_JD0 + MER.MERIDIAN_DEG / 360;
    const step = (t1 - t0) / 3290;
    let maxDeg = 0;
    for (let i = 0; i <= 3290; i++) {
      const t = t0 + i * step;
      const g1 = BM.grahasAt(t, orig.params);
      const g2 = BM.grahasAt(t, unpacked.params);
      for (const k of Object.keys(g1)) {
        let d = Math.abs(g1[k].lam - g2[k].lam);
        if (d > 180) d = 360 - d;
        if (d > maxDeg) maxDeg = d;
      }
    }
    console.log(`pack-bija verify (3291 instants 1950-2050): maxDiff = ${maxDeg.toExponential(3)} deg (${(maxDeg * 3600).toExponential(3)}")`);
    if (maxDeg >= 1e-9) {
      console.error('pack-bija verify FAILED: diff >= 1e-9 deg');
      process.exit(1);
    }
  }
}
