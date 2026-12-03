#!/usr/bin/env node
/*
 * tools/vendor.mjs - clean single-command vendor fan-out from @vakyantra/bharat-ephemeris
 * to all active consumer surfaces:
 *   - bharat-ephemeris-web       (vendor/bharat-ephemeris + public/vendor + public/patha)
 *   - bharat-ephemeris-site      (vendor/bharat-ephemeris + public/patha + kosha/canon/design/yantra)
 *   - bharat-ephemeris-sangraha  (backend/vendor + frontend/src/vendor + frontend/public/editions)
 *   - bharat-ephemeris-app       (sync-www from bharat-ephemeris-web/public)
 *   - spanda-observatory         (src-v10/assets/4f9e3804...js + ENGINE.json + bundle pack; guarded by --unfreeze-spanda when FROZEN_STATUS.md exists)
 *
 * Refuses dirty engine trees by default (no -dirty stamps in release vendoring). Pass --allow-dirty only for scratch work.
 * Heavy vitest suites run only when --with-tests is explicitly passed.
 */
import { execSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUNDLE = 'v10 Spanda Observatory (Offline) (10) ekayantra.html';
const ZI_ASSET = '4f9e3804-aea2-4ed3-8aae-6c01678caf77.js';
const NUMBERS = 'verification/v10-vs-v9-numbers.md';
const MAX_BUFFER = 512 * 1024 * 1024;
const SRC = createRequire(import.meta.url)('./sources.cjs');

const DEFAULTS = {
  spanda: SRC.source('spanda-observatory').replace(/\/$/, ''),
  web: SRC.source('bharat-ephemeris-web').replace(/\/$/, ''),
  site: SRC.source('bharat-ephemeris-site').replace(/\/$/, ''),
  sangraha: SRC.source('bharat-ephemeris-sangraha').replace(/\/$/, ''),
  app: SRC.source('bharat-ephemeris-app').replace(/\/$/, ''),
  canon: SRC.source('sangraha').replace(/\/$/, ''),
};

function parseArgs(argv) {
  const o = {
    ...DEFAULTS,
    dryRun: false,
    allowDirty: false,
    unfreezeSpanda: false,
    skipSmoke: false,
    withTests: false,
    skipSpanda: false,
    skipWeb: false,
    skipSite: false,
    skipSangraha: false,
    skipApp: false,
  };
  const flags = {
    'dry-run': 'dryRun',
    'allow-dirty': 'allowDirty',
    'dev-unsafe': 'allowDirty',
    'unfreeze-spanda': 'unfreezeSpanda',
    'skip-smoke': 'skipSmoke',
    'with-tests': 'withTests',
    'skip-spanda': 'skipSpanda',
    'skip-web': 'skipWeb',
    'skip-site': 'skipSite',
    'skip-sangraha': 'skipSangraha',
    'skip-app': 'skipApp',
  };
  const dirs = new Set(['spanda', 'web', 'site', 'sangraha', 'app', 'canon']);
  for (let i = 0; i < argv.length; i++) {
    const m = /^--([a-z-]+)(?:=(.*))?$/.exec(argv[i]);
    if (!m) throw new Error(`unexpected argument: ${argv[i]}`);
    const key = m[1];
    let val = m[2];
    if (dirs.has(key)) {
      if (val === undefined) val = argv[++i];
      if (!val) throw new Error(`--${key} needs a directory`);
      o[key] = path.resolve(val);
      continue;
    }
    if (val !== undefined) throw new Error(`--${key} takes no value`);
    if (!flags[key]) throw new Error(`unknown flag: ${argv[i]}`);
    o[flags[key]] = true;
  }
  return o;
}

const sha256 = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const hashOrNull = (file) => (fs.existsSync(file) ? sha256(file) : null);
const short = (h) => (h ? h.slice(0, 12) : 'n/a');
const step = (title) => console.log(`\n> ${title}`);
const show = (cmd, cwd, dry) => console.log(`  ${dry ? '[dry-run] would run:' : '$'} ${cmd}    (in ${cwd})`);
function run(cmd, cwd, dry) {
  show(cmd, cwd, dry);
  if (!dry) execSync(cmd, { cwd, stdio: 'inherit' });
}
function query(cmd, cwd) {
  return execSync(cmd, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: MAX_BUFFER }).trim();
}
function must(p, what) {
  if (!fs.existsSync(p)) throw new Error(`${what} not found: ${p}`);
}
function copyFile(src, dst, dry) {
  if (dry) console.log(`  [dry-run] would copy ${src} -> ${dst}`);
  else {
    fs.copyFileSync(src, dst);
    console.log(`  copied ${src} -> ${dst}`);
  }
}
function writeFile(file, text, dry, note) {
  if (dry) console.log(`  [dry-run] would write ${file} (${note})`);
  else {
    fs.writeFileSync(file, text);
    console.log(`  wrote ${file} (${note})`);
  }
}

function main() {
  const o = parseArgs(process.argv.slice(2));
  const dry = o.dryRun;
  must(path.join(ROOT, 'tools', 'build.js'), 'engine build script');

  const head = query('git rev-parse --short HEAD', ROOT);
  const dirtyPaths = query('git status --porcelain -- yantra spanda gurutva frames aside ganita jyotisha package.json', ROOT);
  if (dirtyPaths && !o.allowDirty) {
    throw new Error(`Refusing -dirty vendor build (commit engine changes first or pass --allow-dirty):\n${dirtyPaths}`);
  }
  const commit = dirtyPaths ? `${head}-dirty` : head;

  step(`1/6 engine: build clean dist/ (${commit})`);
  run(`node tools/build.js${o.allowDirty ? ' --allow-dirty' : ''}`, ROOT, dry);
  const distZi = path.join(ROOT, 'dist', 'zi-compat.js');
  const distWeb = path.join(ROOT, 'dist', 'yantra.web.cjs');
  const ziSha = hashOrNull(distZi);
  const webSha = hashOrNull(distWeb);

  // 2. Spanda Observatory
  const spandaFrozen = fs.existsSync(path.join(o.spanda, 'FROZEN_STATUS.md'));
  if (o.skipSpanda || (spandaFrozen && !o.unfreezeSpanda)) {
    step(`2/6 spanda: skipped (${o.skipSpanda ? '--skip-spanda' : 'FROZEN_STATUS.md present; pass --unfreeze-spanda to repack'})`);
  } else {
    step('2/6 spanda: vendor clean zi-compat.js and repack bundle');
    const ziDst = path.join(o.spanda, 'src-v10', 'assets', ZI_ASSET);
    const engineJson = path.join(o.spanda, 'src-v10', 'ENGINE.json');
    const sums = path.join(o.spanda, 'bundles', 'SHA256SUMS');
    const bundlePath = path.join(o.spanda, 'bundles', BUNDLE);
    must(ziDst, 'spanda zi-compat asset');
    must(engineJson, 'spanda ENGINE.json');
    copyFile(distZi, ziDst, dry);
    const copied = dry ? ziSha : sha256(ziDst);
    if (!dry && copied !== ziSha) throw new Error('spanda zi-compat sha256 mismatch');
    const prev = JSON.parse(fs.readFileSync(engineJson, 'utf8'));
    writeFile(engineJson, JSON.stringify({ ...prev, commit, sha256: copied, bytes: fs.existsSync(distZi) ? fs.statSync(distZi).size : prev.bytes, built: new Date().toISOString() }, null, 1) + '\n', dry, commit);
    run(`python3 tools/pack.py src-v10 "bundles/${BUNDLE}"`, o.spanda, dry);
    if (!dry && fs.existsSync(sums)) {
      const bSha = sha256(bundlePath);
      const lines = fs.readFileSync(sums, 'utf8').split('\n').map((l) => (l.endsWith(BUNDLE) ? l.replace(/^[0-9a-f]{64}/, bSha) : l));
      writeFile(sums, lines.join('\n'), false, `bundle sha256 ${short(bSha)}`);
    }
    run(`node tools/zi-numbers.mjs src-v9 src-v10 > ${NUMBERS}`, o.spanda, dry);
    if (!o.skipSmoke) run(`node tools/smoke_v10.mjs "bundles/${BUNDLE}" v10 verification/smoke`, o.spanda, dry);
  }

  // 3. bharat-ephemeris-sangraha
  if (o.skipSangraha) {
    step('3/6 sangraha: skipped (--skip-sangraha)');
  } else {
    step('3/6 sangraha: sync-sovereign-engines + verify');
    must(path.join(o.sangraha, 'scripts', 'sync-sovereign-engines.mjs'), 'sangraha sync script');
    run(`node scripts/sync-sovereign-engines.mjs --from-engine "${ROOT}"`, o.sangraha, dry);
    run('node scripts/sync-sovereign-engines.mjs', o.sangraha, dry);
  }

  // 4. bharat-ephemeris-site
  if (o.skipSite) {
    step('4/6 site: skipped (--skip-site)');
  } else {
    step('4/6 site: engine:update');
    must(path.join(o.site, 'scripts', 'engine-update.mjs'), 'site engine-update');
    run(`node scripts/engine-update.mjs "${ROOT}" "${o.canon}"`, o.site, dry);
  }

  // 5. bharat-ephemeris-web
  if (o.skipWeb) {
    step('5/6 web: skipped (--skip-web)');
  } else {
    step('5/6 web: engine:update + check:engine');
    must(path.join(o.web, 'scripts', 'engine-update.mjs'), 'web engine-update');
    run(`node scripts/engine-update.mjs "${ROOT}"`, o.web, dry);
    if (!dry) {
      const wv = path.join(o.web, 'vendor', 'bharat-ephemeris', 'yantra.web.cjs');
      if (sha256(wv) !== webSha) throw new Error('web vendored yantra.web.cjs sha256 mismatch');
    }
    run('npm run -s check:engine', o.web, dry);
    if (o.withTests) run('npx vitest run', o.web, dry);
  }

  // 6. bharat-ephemeris-app
  if (o.skipApp) {
    step('6/6 app: skipped (--skip-app)');
  } else {
    step('6/6 app: sync-www');
    must(path.join(o.app, 'scripts', 'sync-www.mjs'), 'app sync-www');
    run('node scripts/sync-www.mjs', o.app, dry);
  }

  console.log(`\nvendor fan-out complete (${commit}, yantra.web.cjs=${short(webSha)}, zi-compat=${short(ziSha)})`);
}

try {
  main();
} catch (err) {
  console.error(`\nvendor: FAILED - ${err.message}`);
  process.exit(1);
}
