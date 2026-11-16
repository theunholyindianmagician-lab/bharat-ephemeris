#!/usr/bin/env node
/*
 * tools/vendor.mjs - vendor this engine into its two consumers (Spanda Observatory, the web). Node ESM, no dependencies.
 *
 * The five steps (each printed with a ▶ line; the first failure stops the run with exit 1):
 *   1. engine   git rev-parse --short HEAD (plus "-dirty" when yantra/ or spanda/ has uncommitted changes); node tools/build.js
 *   2. spanda   copy dist/zi-compat.js over src-v10/assets/4f9e3804-aea2-4ed3-8aae-6c01678caf77.js and rewrite
 *               src-v10/ENGINE.json (commit, sha256, bytes, built; every other key kept)
 *   3. spanda   python3 tools/pack.py src-v10 "bundles/v10 ... ekayantra.html"; set that bundle's line in
 *               bundles/SHA256SUMS; node tools/zi-numbers.mjs > verification/v10-vs-v9-numbers.md;
 *               node tools/smoke_v10.mjs (unless --skip-smoke)
 *   4. web      node scripts/engine-update.mjs <engine root>; npm run -s utsava:tables; npm run -s check:engine; npx vitest run
 *   5. summary  engine commit, sha256 prefixes, git status --short of each consumer
 *
 * Flags: --spanda <dir>  --web <dir>  --dry-run  --skip-smoke  --skip-web  --skip-spanda
 * --dry-run runs only read-only commands (git queries, hashing, git status). Every copy, write, build, pack,
 * test and smoke run is printed as "[dry-run] would ..." and not performed.
 * This script never commits, never stashes, never pushes. Its changes stay uncommitted in both consumers.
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
// the two consumers, by folder name under the one root (tools/sources.cjs: BE_SOURCES, default inside the engine); --spanda / --web override
const SRC = createRequire(import.meta.url)('./sources.cjs');
const DEFAULTS = {
  spanda: SRC.source('spanda-observatory').replace(/\/$/, ''),
  web: SRC.source('bharat-ephemeris-web').replace(/\/$/, ''),
};

function parseArgs(argv) {
  const o = { spanda: DEFAULTS.spanda, web: DEFAULTS.web, dryRun: false, skipSmoke: false, skipWeb: false, skipSpanda: false };
  const flags = { 'dry-run': 'dryRun', 'skip-smoke': 'skipSmoke', 'skip-web': 'skipWeb', 'skip-spanda': 'skipSpanda' };
  for (let i = 0; i < argv.length; i++) {
    const m = /^--([a-z-]+)(?:=(.*))?$/.exec(argv[i]);
    if (!m) throw new Error(`unexpected argument: ${argv[i]}`);
    const key = m[1];
    let val = m[2];
    if (key === 'spanda' || key === 'web') {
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
function must(p, what) {
  if (!fs.existsSync(p)) throw new Error(`${what} not found: ${p}`);
}
function step(title) {
  console.log(`\n▶ ${title}`);
}
function show(cmd, cwd, dry) {
  console.log(`  ${dry ? '[dry-run] would run:' : '$'} ${cmd}    (in ${cwd})`);
}
function run(cmd, cwd, dry) {
  show(cmd, cwd, dry);
  if (!dry) execSync(cmd, { cwd, stdio: 'inherit' });
}
// read-only query: always runs, even in dry-run; returns trimmed stdout
function query(cmd, cwd) {
  return execSync(cmd, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: MAX_BUFFER }).trim();
}
function writeFile(file, text, dry, note) {
  if (dry) {
    console.log(`  [dry-run] would write ${file}  (${note})`);
    return;
  }
  fs.writeFileSync(file, text);
  console.log(`  wrote ${file}  (${note})`);
}
function copyFile(src, dst, dry) {
  if (dry) {
    console.log(`  [dry-run] would copy ${src}\n                -> ${dst}`);
    return;
  }
  fs.copyFileSync(src, dst);
  console.log(`  copied ${src}\n      -> ${dst}`);
}
function runVitest(cwd, dry) {
  const cmd = 'npx vitest run 2>&1';
  show(cmd, cwd, dry);
  if (dry) return;
  let out = '';
  let code = 0;
  try {
    out = execSync(cmd, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: MAX_BUFFER });
  } catch (err) {
    out = String(err.stdout || '');
    code = err.status || 1;
  }
  const lines = out.replace(/\x1b\[[0-9;]*m/g, '').split('\n').filter((l) => l.trim());
  console.log(lines.slice(-8).map((l) => `  | ${l}`).join('\n'));
  const counts = lines.filter((l) => /^\s*(Test Files|Tests)\s/.test(l)).map((l) => l.trim());
  console.log(`  vitest counts: ${counts.join(' / ') || 'no summary line found'}`);
  if (code !== 0) throw new Error(`vitest failed (exit ${code})`);
  console.log('  vitest: exit 0');
}

function main() {
  const o = parseArgs(process.argv.slice(2));
  const dry = o.dryRun;
  const distZi = path.join(ROOT, 'dist', 'zi-compat.js');
  const distWeb = path.join(ROOT, 'dist', 'yantra.web.cjs');
  const ziDst = path.join(o.spanda, 'src-v10', 'assets', ZI_ASSET);
  const engineJson = path.join(o.spanda, 'src-v10', 'ENGINE.json');
  const sums = path.join(o.spanda, 'bundles', 'SHA256SUMS');
  const bundlePath = path.join(o.spanda, 'bundles', BUNDLE);
  const webVendor = path.join(o.web, 'vendor', 'bharat-ephemeris', 'yantra.web.cjs');
  let bundleSha = null;

  if (dry) console.log('DRY RUN: read-only commands run; every copy, write, build, pack, smoke and test is printed, not run.');
  must(path.join(ROOT, 'tools', 'build.js'), 'engine build script');
  if (!o.skipSpanda) {
    must(path.join(o.spanda, 'src-v10'), 'spanda src-v10');
    must(ziDst, 'spanda zi-compat asset');
    must(engineJson, 'spanda ENGINE.json');
    must(sums, 'spanda SHA256SUMS');
    must(path.join(o.spanda, 'tools', 'pack.py'), 'spanda pack.py');
  }
  if (!o.skipWeb) must(path.join(o.web, 'scripts', 'engine-update.mjs'), 'web engine-update script');

  // 1. engine: stamp the commit, build dist/
  step('1/5 engine: stamp the commit and build dist/');
  const head = query('git rev-parse --short HEAD', ROOT);
  const dirtyPaths = query('git status --porcelain -- yantra spanda', ROOT);
  const commit = dirtyPaths ? `${head}-dirty` : head;
  if (dirtyPaths) {
    console.warn(`  WARNING: uncommitted changes under yantra/ or spanda/, stamped as ${commit}:\n${dirtyPaths.split('\n').map((l) => `    ${l}`).join('\n')}`);
  }
  console.log(`  engine commit: ${commit}`);
  run('node tools/build.js', ROOT, dry);
  const ziSha = hashOrNull(distZi);
  const webSha = hashOrNull(distWeb);
  const ziBytes = fs.existsSync(distZi) ? fs.statSync(distZi).size : null;
  if (!dry && (!ziSha || !webSha)) throw new Error('build finished but dist/zi-compat.js or dist/yantra.web.cjs is missing');
  if (dry) console.log('  (dry-run: the hashes in the summary come from the current dist/ files; nothing was rebuilt)');

  // 2. spanda: zi-compat into the v10 source, ENGINE.json stamp
  if (o.skipSpanda) {
    console.log('\n(spanda steps 2-3 skipped: --skip-spanda)');
  } else {
    step('2/5 spanda: vendor zi-compat into src-v10 and stamp ENGINE.json');
    copyFile(distZi, ziDst, dry);
    const copied = dry ? ziSha : sha256(ziDst);
    if (copied !== ziSha) throw new Error('copied zi-compat does not match dist/zi-compat.js');
    const engine = JSON.parse(fs.readFileSync(engineJson, 'utf8'));
    const next = { ...engine, commit, sha256: copied, bytes: ziBytes, built: new Date().toISOString() };
    writeFile(engineJson, `${JSON.stringify(next, null, 1)}\n`, dry, `commit ${commit}, sha256 ${short(copied)}, bytes ${ziBytes ?? 'n/a'}`);

    // 3. spanda: pack the bundle, SHA256SUMS line, numbers, smoke
    step('3/5 spanda: pack the v10 bundle, refresh SHA256SUMS, numbers, smoke');
    run(`python3 tools/pack.py src-v10 "bundles/${BUNDLE}"`, o.spanda, dry);
    bundleSha = dry ? null : sha256(bundlePath);
    const lines = fs.readFileSync(sums, 'utf8').split('\n');
    const hits = lines.flatMap((l, i) => (l.endsWith(BUNDLE) ? [i] : []));
    if (hits.length !== 1) throw new Error(`SHA256SUMS: expected one line ending with "${BUNDLE}", found ${hits.length}`);
    const idx = hits[0];
    if (!/^[0-9a-f]{64}\s/.test(lines[idx])) throw new Error(`SHA256SUMS line is not "<sha256>  <name>": ${lines[idx]}`);
    if (dry) {
      console.log(`  [dry-run] would replace the hash on SHA256SUMS line ${idx + 1}: ${lines[idx]}`);
    } else {
      lines[idx] = lines[idx].replace(/^[0-9a-f]{64}/, bundleSha);
      writeFile(sums, lines.join('\n'), false, `bundle sha256 ${short(bundleSha)}`);
    }
    run(`node tools/zi-numbers.mjs src-v9 src-v10 > ${NUMBERS}`, o.spanda, dry);
    if (o.skipSmoke) console.log('  (smoke skipped: --skip-smoke)');
    else run(`node tools/smoke_v10.mjs "bundles/${BUNDLE}" v10 verification/smoke`, o.spanda, dry);
  }

  // 4. web: engine-update, tables, engine check, vitest
  if (o.skipWeb) {
    console.log('\n(web step 4 skipped: --skip-web)');
  } else {
    step('4/5 web: vendor yantra.web.cjs and run the checks');
    run(`node scripts/engine-update.mjs "${ROOT}"`, o.web, dry);
    if (!dry) {
      if (sha256(webVendor) !== webSha) throw new Error('vendored yantra.web.cjs does not match dist/yantra.web.cjs');
      console.log(`  vendored yantra.web.cjs matches dist (${short(webSha)})`);
    }
    run('npm run -s utsava:tables', o.web, dry);
    run('npm run -s check:engine', o.web, dry);
    runVitest(o.web, dry);
  }

  // 5. summary
  step('5/5 summary');
  console.log(`  engine commit:          ${commit}`);
  console.log(`  zi-compat sha256:       ${short(ziSha)}`);
  console.log(`  yantra.web.cjs sha256:  ${short(webSha)}`);
  console.log(`  bundle sha256:          ${o.skipSpanda ? 'n/a (spanda skipped)' : dry ? 'n/a (dry-run: bundle not packed)' : short(bundleSha)}`);
  for (const [name, dir, skipped] of [['spanda', o.spanda, o.skipSpanda], ['web', o.web, o.skipWeb]]) {
    console.log(`  git status --short (${name}, ${dir}):`);
    if (skipped) {
      console.log('    (skipped)');
      continue;
    }
    const st = query(`git -C "${dir}" status --short`, ROOT);
    console.log(st ? st.split('\n').map((l) => `    ${l}`).join('\n') : '    (clean)');
  }
  console.log('\nNothing was committed by this script. The changes are left uncommitted in the spanda and web worktrees for review.');
}

try {
  main();
} catch (err) {
  console.error(`\nvendor: FAILED - ${err.message}`);
  process.exit(1);
}
