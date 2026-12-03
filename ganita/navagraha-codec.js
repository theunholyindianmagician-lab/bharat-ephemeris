'use strict';
/**
 * ganita/navagraha-codec.js — Reversible 9-graha sidereal chart codec (9 x 40-bit = 360-bit)
 * and katapayadi word packing/unpacking.
 *
 * Pramana: गणित (exact reversible base/bit-packing + katapayadi base-10 cipher).
 */

const crypto = require('node:crypto');

const PRAMANA = 'गणित (reversible 360-bit composite codec + katapayadi word bijection)';

const NAVAGRAHA_TITLES = Object.freeze([
  'Sūrya', 'Candra', 'Maṅgala', 'Budha', 'Guru', 'Śukra', 'Śani', 'Rāhu', 'Ketu',
]);

const KT_DIGIT_TO_WORD = Object.freeze(['न', 'प', 'ख', 'ग', 'भ', 'म', 'च', 'छ', 'ज', 'झ']);
const KT_WORD_TO_DIGIT = Object.freeze(
  Object.fromEntries(KT_DIGIT_TO_WORD.map((w, i) => [w, i]))
);

const LANE_BITS = 40n;
const LANE_MASK = (1n << LANE_BITS) - 1n;
const CHART_BITS = 9 * 40;
const HEX_LENGTH = CHART_BITS / 4;
const MAX_LONGITUDE_LANE = 360n * 10n ** 9n;
const BASE36_DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz';

function degreesToLane(deg) {
  if (typeof deg === 'number' && !Number.isFinite(deg)) {
    throw new Error(`NavagrahaCodec: longitude ${deg} is not finite`);
  }
  const s = typeof deg === 'number' ? deg.toFixed(9) : String(deg).trim();
  if (!/^\d+(?:\.\d*)?$/.test(s)) {
    throw new Error(`NavagrahaCodec: longitude '${deg}' is not a non-negative decimal`);
  }
  const [ip = '0', fp = ''] = s.split('.');
  if (fp.length > 9) {
    throw new Error(`NavagrahaCodec: degree '${deg}' exceeds 9-decimal precision`);
  }
  const digits = (ip + fp.padEnd(9, '0')).replace(/^0+/, '');
  const lane = BigInt(digits || '0');
  if (lane >= MAX_LONGITUDE_LANE) {
    throw new Error(`NavagrahaCodec: longitude ${deg} out of [0,360)`);
  }
  return lane;
}

function laneToDegrees(lane) {
  if (lane < 0n || lane >= MAX_LONGITUDE_LANE) {
    throw new Error(`NavagrahaCodec: lane ${lane} out of longitude range`);
  }
  const s = lane.toString().padStart(10, '0');
  return `${s.slice(0, -9)}.${s.slice(-9)}`;
}

function katapayadiEncodeNumber(n) {
  let x = BigInt(n);
  if (x < 0n) throw new Error('katapayadiEncodeNumber: negative');
  if (x === 0n) return 'न';
  let out = '';
  while (x > 0n) {
    out += KT_DIGIT_TO_WORD[Number(x % 10n)];
    x /= 10n;
  }
  return out;
}

function katapayadiDecodeWord(word) {
  if (!word) throw new Error('katapayadiDecodeWord: empty word');
  let acc = 0n;
  let place = 1n;
  for (const ch of word) {
    const d = KT_WORD_TO_DIGIT[ch];
    if (d === undefined) {
      throw new Error(`katapayadiDecodeWord: unsupported character '${ch}'`);
    }
    acc += BigInt(d) * place;
    place *= 10n;
  }
  return acc;
}

function normalizeHex(hex) {
  const normalized = String(hex).trim().toLowerCase().replace(/^0x/, '');
  if (!normalized || !/^[0-9a-f]+$/.test(normalized)) {
    throw new Error('NavagrahaCodec: invalid hexadecimal key');
  }
  if (normalized.length > HEX_LENGTH) {
    throw new Error('NavagrahaCodec: hexadecimal key exceeds 360 bits');
  }
  return normalized.padStart(HEX_LENGTH, '0');
}

function unpackComposite(composite) {
  const lanes = new Array(9);
  let rest = composite;
  for (let i = lanes.length - 1; i >= 0; i--) {
    lanes[i] = rest & LANE_MASK;
    rest >>= LANE_BITS;
  }
  if (rest !== 0n) throw new Error('NavagrahaCodec: composite exceeds 360 bits');
  return lanes.map(laneToDegrees);
}

function encodeNavagraha(longs) {
  if (!Array.isArray(longs) || longs.length !== 9) {
    throw new Error(`encodeNavagraha needs 9 longitudes, got ${longs && longs.length}`);
  }
  const lanes = longs.map(degreesToLane);
  let composite = 0n;
  for (const l of lanes) composite = (composite << LANE_BITS) | l;
  return {
    longs: [...longs],
    words: lanes.map((l) => katapayadiEncodeNumber(l)),
    hex: composite.toString(16).padStart(HEX_LENGTH, '0'),
    base36: composite.toString(36),
  };
}

function navagrahaSealSync(compositeHex) {
  const hex = normalizeHex(compositeHex);
  return crypto.createHash('sha256').update(Buffer.from(hex, 'hex')).digest('hex');
}

async function navagrahaSeal(compositeHex) {
  return navagrahaSealSync(compositeHex);
}

function decodeNavagraha(words) {
  if (!Array.isArray(words) || words.length !== 9) {
    throw new Error(`decodeNavagraha: need 9 words, got ${words && words.length}`);
  }
  return words.map((w) => laneToDegrees(katapayadiDecodeWord(w)));
}

function decodeNavagrahaHex(hex) {
  return unpackComposite(BigInt(`0x${normalizeHex(hex)}`));
}

function decodeNavagrahaBase36(base36) {
  const normalized = String(base36).trim().toLowerCase();
  if (!normalized || !/^[0-9a-z]+$/.test(normalized)) {
    throw new Error('decodeNavagrahaBase36: invalid base36 key');
  }
  let composite = 0n;
  for (const ch of normalized) {
    composite = composite * 36n + BigInt(BASE36_DIGITS.indexOf(ch));
  }
  if (composite >= (1n << BigInt(CHART_BITS))) {
    throw new Error('decodeNavagrahaBase36: key exceeds 360 bits');
  }
  return unpackComposite(composite);
}

module.exports = Object.freeze({
  PRAMANA,
  NAVAGRAHA_TITLES,
  KT_DIGIT_TO_WORD,
  KT_WORD_TO_DIGIT,
  degreesToLane,
  laneToDegrees,
  katapayadiEncodeNumber,
  katapayadiDecodeWord,
  encodeNavagraha,
  navagrahaSealSync,
  navagrahaSeal,
  decodeNavagraha,
  decodeNavagrahaHex,
  decodeNavagrahaBase36,
});
