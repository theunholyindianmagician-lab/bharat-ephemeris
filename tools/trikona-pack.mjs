#!/usr/bin/env node
/**
 * tools/trikona-pack.mjs — lossless Trikona / Vak codec bridge for engine and web JSON payloads (T7).
 *
 * Bridges JSON objects (including BigInt values) to and from the Vak Shastric codec suite:
 *   1. Pingala Uddishta / Nashta exact bit-to-row bijection (vak/ashta.mjs fromBytes / toBytes)
 *   2. 264-syllable (8.04 bits per free syllable) Anushtubh Katapayadi chant (vak/vak2.mjs + ashta.mjs textOf / rowOfText)
 *   3. Base-19,683 (3^9 Sri-Valaya) exact digit decomposition and Z/9 polynomial tables (vak/ashta.mjs sriFunction / sriOfTable)
 *   4. Trikona triangle reading (vak/trikona.mjs clock, melakarta raga, optional nada PCM/WAV)
 *
 * Zero external npm dependencies; ASCII digits 0-9 exclusively; lossless SHA-256 round-trip verification.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function resolveVakDir() {
  // VAK_DIR names the folder outright; else be-opening-film/vak under the one root (tools/sources.cjs: BE_SOURCES, default inside the engine)
  const SRC = createRequire(import.meta.url)('./sources.cjs');
  const candidates = [
    process.env.VAK_DIR,
    SRC.source('be-opening-film/vak'),
  ].filter(Boolean);
  const hit = candidates.find((d) => fs.existsSync(path.join(d, 'trikona.mjs')));
  if (!hit) throw new Error(`trikona-pack: vak directory with trikona.mjs not found (put be-opening-film/vak under ${SRC.ROOT}, set ${SRC.VAR}, or set VAK_DIR)`);
  return hit;
}

let _vakSuite = null;
async function loadVakSuite() {
  if (_vakSuite) return _vakSuite;
  const vakDir = resolveVakDir();
  const imp = (f) => import(pathToFileURL(path.join(vakDir, f)).href);
  const [vak1, ashta, vak2, trikona] = await Promise.all([
    imp('vak.mjs'),
    imp('ashta.mjs'),
    imp('vak2.mjs'),
    imp('trikona.mjs'),
  ]);
  _vakSuite = { vakDir, vak1, ashta, vak2, trikona };
  return _vakSuite;
}

const BIGINT_TAG = '__bigint__';

/** Canonical JSON serializer preserving BigInt values losslessly. */
export function serializePayload(payload) {
  return JSON.stringify(payload, (_k, v) => (typeof v === 'bigint' ? { [BIGINT_TAG]: v.toString() } : v));
}

/** Canonical JSON deserializer restoring tagged BigInt values. */
export function deserializePayload(jsonText) {
  return JSON.parse(jsonText, (_k, v) => {
    if (v && typeof v === 'object' && Object.keys(v).length === 1 && typeof v[BIGINT_TAG] === 'string') {
      return BigInt(v[BIGINT_TAG]);
    }
    return v;
  });
}

function toBase19683Digits(row) {
  let r = BigInt(row);
  const out = [];
  do {
    out.push(Number(r % 19683n));
    r /= 19683n;
  } while (r > 0n);
  return out;
}

function fromBase19683Digits(digits) {
  let r = 0n;
  for (let i = digits.length - 1; i >= 0; i--) {
    const d = digits[i];
    if (!Number.isInteger(d) || d < 0 || d >= 19683) {
      throw new RangeError(`trikona-pack: base-19683 digit out of range at index ${i}: ${d}`);
    }
    r = r * 19683n + BigInt(d);
  }
  return r;
}

const sha256Hex = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

/**
 * Pack any JSON-compatible engine/web payload into a lossless Trikona envelope.
 * @param {unknown} payload
 * @param {{ blockBytes?: number, withAudioPreview?: boolean }} [opts]
 */
export async function packPayload(payload, opts = {}) {
  const { vak1, ashta, vak2, trikona } = await loadVakSuite();
  const blockBytes = Math.max(256, Number(opts.blockBytes ?? 4096));
  const jsonText = serializePayload(payload);
  const rawBytes = Buffer.from(jsonText, 'utf8');
  const sha256 = sha256Hex(rawBytes);

  const blocks = [];
  let totalSyllables = 0;
  let totalSriCells = 0;
  let totalBeats = 0;

  for (let offset = 0; offset < rawBytes.length || (offset === 0 && rawBytes.length === 0); offset += blockBytes) {
    const slice = rawBytes.subarray(offset, Math.min(rawBytes.length, offset + blockBytes));
    const row = slice.length === 0 ? 1n : ashta.fromBytes(slice);
    const chant = ashta.textOf(row);
    const syls264 = vak2.split(chant);
    const sriDigits = toBase19683Digits(row);
    // Trikona reading on the block's canonical 10-consonant Anushtubh projection (first 32 syllables for header rhythm + raga)
    const trikonaSyls = vak1.toText(row % (60n ** 16n)).slice(0, 32);
    const { beats } = trikona.clock(trikonaSyls);
    const raga = Number(row % 72n) + 1;
    const scale = trikona.melakarta(raga);

    totalSyllables += syls264.length;
    totalSriCells += sriDigits.length;
    totalBeats += beats;

    const entry = {
      index: blocks.length,
      byteLength: slice.length,
      sha256: sha256Hex(slice),
      chant,
      syllableCount: syls264.length,
      sri19683Digits: sriDigits,
      trikona: {
        raga,
        melakartaSemitones: scale,
        previewBeats: beats,
      },
    };
    if (opts.withAudioPreview && blocks.length === 0) {
      const audio = trikona.nada(trikonaSyls, { row, beat: 0.14 });
      entry.trikona.wavBytesLength = trikona.wav(audio.samples, audio.sr).byteLength;
    }
    blocks.push(entry);
    if (rawBytes.length === 0) break;
  }

  return {
    protocol: 'vak-trikona-pack/1',
    codec: '264-syllable-8.04bit + 19683-sri-valaya',
    byteLength: rawBytes.length,
    sha256,
    blockBytes,
    blockCount: blocks.length,
    totalSyllables,
    totalSriCells,
    totalPreviewBeats: totalBeats,
    bitsPerFreeSyllable: Number(Math.log2(264).toFixed(2)),
    sriBase: 19683,
    blocks,
  };
}

/**
 * Unpack a lossless Trikona envelope back to the exact original payload (verifying SHA-256).
 * @param {Record<string, any>} envelope
 * @param {{ carrier?: 'chant' | 'sri19683' }} [opts]
 */
export async function unpackPayload(envelope, opts = {}) {
  if (!envelope || envelope.protocol !== 'vak-trikona-pack/1' || !Array.isArray(envelope.blocks)) {
    throw new TypeError('trikona-pack: invalid envelope');
  }
  const { ashta } = await loadVakSuite();
  const carrier = opts.carrier === 'sri19683' ? 'sri19683' : 'chant';
  const chunks = [];

  for (const blk of envelope.blocks) {
    if (blk.byteLength === 0) continue;
    const row = carrier === 'sri19683'
      ? fromBase19683Digits(blk.sri19683Digits)
      : ashta.rowOfText(blk.chant);
    const bytes = ashta.toBytes(row);
    const blkSha = sha256Hex(bytes);
    if (blk.sha256 && blkSha !== blk.sha256) {
      throw new Error(`trikona-pack: block ${blk.index} SHA-256 mismatch (${blkSha} != ${blk.sha256})`);
    }
    chunks.push(bytes);
  }

  const full = Buffer.concat(chunks);
  const fullSha = sha256Hex(full);
  if (fullSha !== envelope.sha256) {
    throw new Error(`trikona-pack: payload SHA-256 mismatch (${fullSha} != ${envelope.sha256})`);
  }
  return deserializePayload(full.toString('utf8'));
}

async function cli() {
  const [cmd, inputPath, outputPath] = process.argv.slice(2);
  if (!cmd || !['pack', 'unpack', 'roundtrip'].includes(cmd) || !inputPath) {
    console.log('Usage: node tools/trikona-pack.mjs <pack|unpack|roundtrip> <input.json> [output.json]');
    process.exit(1);
  }
  const raw = fs.readFileSync(inputPath, 'utf8');
  if (cmd === 'pack') {
    const packed = await packPayload(deserializePayload(raw));
    const out = outputPath || `${inputPath}.trikona.json`;
    fs.writeFileSync(out, JSON.stringify(packed, null, 2) + '\n', 'utf8');
    console.log(JSON.stringify({ ok: true, action: 'pack', out, byteLength: packed.byteLength, syllables: packed.totalSyllables, sriCells: packed.totalSriCells, sha256: packed.sha256 }));
    return;
  }
  if (cmd === 'unpack') {
    const env = JSON.parse(raw);
    const unpacked = await unpackPayload(env);
    const out = outputPath || `${inputPath}.restored.json`;
    fs.writeFileSync(out, serializePayload(unpacked) + '\n', 'utf8');
    console.log(JSON.stringify({ ok: true, action: 'unpack', out, sha256: env.sha256 }));
    return;
  }
  const parsed = deserializePayload(raw);
  const packed = await packPayload(parsed);
  const fromChant = await unpackPayload(packed, { carrier: 'chant' });
  const fromSri = await unpackPayload(packed, { carrier: 'sri19683' });
  const ok = serializePayload(fromChant) === serializePayload(parsed) && serializePayload(fromSri) === serializePayload(parsed);
  if (!ok) {
    console.error('trikona-pack: roundtrip mismatch');
    process.exit(1);
  }
  console.log(JSON.stringify({ ok: true, action: 'roundtrip', byteLength: packed.byteLength, syllables: packed.totalSyllables, sriCells: packed.totalSriCells, sha256: packed.sha256 }));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  cli().catch((err) => {
    console.error(err.message || err);
    process.exit(1);
  });
}
