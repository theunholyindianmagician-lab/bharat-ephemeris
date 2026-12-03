'use strict';
/**
 * ganita/mahasutra.js — Mahasutra 1024-bit 4-body (S, M, E, J) cryptographic mix/hash engine.
 * CJS port synced with mahasutra-hash-engine/src/mahasutra.js (includes (length + 1) >>> 0 prefix mix
 * for full JS/Python digest parity against length-extension collisions).
 *
 * Pramana: गणित (deterministic 32-bit ARX/FNV-style 4x8 state sponge).
 */

const PRAMANA = 'गणित (1024-bit 4-body deterministic state sponge)';

function rotl32(x, n) {
  return ((x << n) | (x >>> (32 - n))) >>> 0;
}

class MahasutraHash {
  constructor() {
    this.S = new Uint32Array([0x9E3779B9, 0x12345678, 0x9ABCDEF0, 0x85EBCA6B, 0xC2B2AE35, 0x27D4EB2F, 0x6A09E667, 0xBB67AE85]);
    this.M = new Uint32Array([0x85EBCA6B, 0x3C6EF372, 0xA54FF53A, 0x510E527F, 0x9B05688C, 0x1F83D9AB, 0x5BE0CD19, 0x9E3779B9]);
    this.E = new Uint32Array([0xC2B2AE35, 0x27D4EB2F, 0x6A09E667, 0xBB67AE85, 0x3C6EF372, 0xA54FF53A, 0x510E527F, 0x85EBCA6B]);
    this.J = new Uint32Array([0x27D4EB2F, 0x6A09E667, 0xBB67AE85, 0x3C6EF372, 0xA54FF53A, 0x510E527F, 0x9B05688C, 0xC2B2AE35]);
    this.length = 0;
  }

  _mix(value) {
    this.E[0] = (this.E[0] + value) >>> 0;
    for (let i = 0; i < 8; i++) {
      const nxt = (i + 1) % 8;
      const prv = (i + 7) % 8;
      const perturb = this.M[prv] ^ this.J[nxt];

      this.S[i] = rotl32(this.S[i], 7);
      this.S[nxt] = (this.S[nxt] + perturb) >>> 0;

      this.M[i] = Math.imul(this.M[i], 0x01000193) >>> 0;
      this.M[nxt] ^= this.E[prv];

      this.J[i] = rotl32(this.J[i], 13);
      this.J[nxt] = (this.J[nxt] - this.S[prv]) >>> 0;

      this.E[i] ^= (this.S[nxt] + this.M[i] + this.J[prv]) >>> 0;
      this.E[nxt] = Math.imul(this.E[nxt], 0x1B873593) >>> 0;
    }
  }

  update(data) {
    const bytes = typeof data === 'string'
      ? new TextEncoder().encode(data)
      : (data instanceof Uint8Array ? data : Buffer.from(data));
    for (let i = 0; i < bytes.length; i++) {
      this._mix((this.length + 1) >>> 0);
      this._mix(bytes[i]);
      this.length++;
    }
    return this;
  }

  hexdigest() {
    const savedS = new Uint32Array(this.S);
    const savedM = new Uint32Array(this.M);
    const savedE = new Uint32Array(this.E);
    const savedJ = new Uint32Array(this.J);

    this._mix(this.length >>> 0);

    let out = '';
    for (let i = 0; i < 8; i++) {
      out += this.S[i].toString(16).padStart(8, '0').toUpperCase();
      out += this.M[i].toString(16).padStart(8, '0').toUpperCase();
      out += this.E[i].toString(16).padStart(8, '0').toUpperCase();
      out += this.J[i].toString(16).padStart(8, '0').toUpperCase();
    }

    this.S = savedS;
    this.M = savedM;
    this.E = savedE;
    this.J = savedJ;
    return out;
  }
}

function mahasutra(data) {
  return new MahasutraHash().update(data).hexdigest();
}

module.exports = Object.freeze({
  PRAMANA,
  MahasutraHash,
  mahasutra,
});
