#!/usr/bin/env node
'use strict';
/**
 * tools/build-trikona.mjs — emits dist/trikona-pack.json (Ledger 53 lossless Vak Trikona bundle).
 * Reads ONLY canonical yantra/meridian.js, spanda-lattice.js, and yantra/web.js metadata, packs with
 * tools/trikona-pack.mjs when be-opening-film/vak is present under tools/sources.cjs, and verifies
 * full SHA-256 lossless round-trip through both 264-syllable Anushtubh chant and base-19,683 Sri-Valaya.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const req = createRequire(import.meta.url);
const SRC = req('./sources.cjs');
const MERIDIAN = req('../yantra/meridian.js');
const LATTICE = req('../yantra/spanda-lattice.js');
const WEB = req('../yantra/web.js');

const payload = {
  schema: 'vakyantra-trikona-bundle/1',
  lattice: {
    N_SPANDAS: String(LATTICE.N_SPANDAS),
    YUGA_CIVIL_DAYS: String(LATTICE.YUGA_CIVIL_DAYS),
    YUGA_STAR_TURNS: String(LATTICE.YUGA_STAR_TURNS),
    YUGA_SOLAR_YEARS: String(LATTICE.YUGA_SOLAR_YEARS),
  },
  meridian: {
    MERIDIAN_DEG: MERIDIAN.MERIDIAN_DEG,
    UJJAYINI_LAT_DEG: MERIDIAN.UJJAYINI_LAT_DEG,
    RECORD_MERIDIAN_DEG: MERIDIAN.RECORD_MERIDIAN_DEG,
    KALI_JD0: MERIDIAN.KALI_JD0,
  },
  channels: WEB.CHANNELS,
  sunriseRules: WEB.SUNRISE_RULES,
  disclaimer: WEB.DISCLAIMER,
};

async function main() {
  fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
  const outFile = path.join(ROOT, 'dist', 'trikona-pack.json');
  const hasVak = Boolean(process.env.VAK_DIR || SRC.has('be-opening-film/vak'));

  if (!hasVak) {
    const rawJson = JSON.stringify(payload);
    const sha256 = crypto.createHash('sha256').update(rawJson).digest('hex');
    const fallback = { protocol: 'vak-trikona-pack/1-meta', codecAvailable: false, sha256, payload };
    fs.writeFileSync(outFile, JSON.stringify(fallback, null, 2) + '\n', 'utf8');
    console.log(`trikona-pack: wrote metadata bundle (vak absent) sha256=${sha256.slice(0, 12)}`);
    return;
  }

  const { packPayload, unpackPayload, serializePayload } = await import('./trikona-pack.mjs');
  const envelope = await packPayload(payload, { blockBytes: 4096 });
  const fromChant = await unpackPayload(envelope, { carrier: 'chant' });
  const fromSri = await unpackPayload(envelope, { carrier: 'sri19683' });
  const ok = serializePayload(fromChant) === serializePayload(payload) && serializePayload(fromSri) === serializePayload(payload);
  if (!ok) throw new Error('build-trikona: lossless roundtrip verification failed');

  const bundle = {
    ...envelope,
    codecAvailable: true,
    payloadSummary: {
      meridianDeg: MERIDIAN.MERIDIAN_DEG,
      ujjayiniLatDeg: MERIDIAN.UJJAYINI_LAT_DEG,
      nSpandas: String(LATTICE.N_SPANDAS),
    },
    payload,
  };
  fs.writeFileSync(outFile, JSON.stringify(bundle, null, 2) + '\n', 'utf8');
  console.log(`dist/trikona-pack.json  ${(fs.statSync(outFile).size / 1024).toFixed(0)} KB  syllables=${envelope.totalSyllables} sriCells=${envelope.totalSriCells} sha256=${envelope.sha256.slice(0, 12)}`);
}

main().catch((err) => {
  console.error(`build-trikona: ${err.message || err}`);
  process.exit(1);
});
