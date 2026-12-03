#!/usr/bin/env node
'use strict';
/**
 * tools/build.js — the one engine built for its three doors (plan EKA-YANTRA-2026-10-30 §2):
 *   dist/yantra.node.cjs      the engine as one CommonJS file (the records inlined) for Node consumers (the web's server routes)
 *   dist/yantra.browser.js    the same as an IIFE for a page: window.BharatEphemeris (BigInt: every current browser)
 *   dist/zi-compat.js         Spanda Observatory's door: ZI's and AM's surface on the one engine (spanda/zi-compat.js), IIFE, no corpus
 *   dist/zi-compat.js         the names Spanda Observatory's pages call (ZI.*), served from this engine (written in step 5)
 * esbuild is found in ./node_modules, then $ESBUILD, then the web repository's copy under the one root (tools/sources.cjs); nothing is downloaded here.
 * dist/ is never tracked (gate 8): a build is an artifact of a commit, named by it.
 */
const fs = require('node:fs'), path = require('node:path'), cp = require('node:child_process'), os = require('node:os');
const ROOT = path.resolve(__dirname, '..'); process.chdir(ROOT);
const candidates = [
  path.join(ROOT, 'node_modules', '.bin', 'esbuild'),
  process.env.ESBUILD,
  require('./sources.cjs').nodeBin('esbuild', 'bharat-ephemeris-web'),   // the web's copy, under the one root (BE_SOURCES, default inside the engine)
].filter(Boolean);
const esbuild = candidates.find((p) => fs.existsSync(p));
if (!esbuild) { console.error('build: esbuild not found (npm i -D esbuild, or set ESBUILD)'); process.exit(2); }
const allowDirty = process.argv.includes('--allow-dirty');
const sha = cp.execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
const dirtyList = cp.execSync('git status --porcelain -- yantra spanda gurutva frames aside ganita jyotisha package.json', { encoding: 'utf8' }).trim();
if (dirtyList && !allowDirty) {
  console.error('build: REFUSING dirty release build — uncommitted changes present (commit first or pass --allow-dirty):\n' + dirtyList);
  process.exit(1);
}
const dirty = dirtyList ? '-dirty' : '';
fs.mkdirSync('dist', { recursive: true });
const banner = `/* bharat-ephemeris ${sha}${dirty} · एक-यन्त्र · N = 30⁸ per nākṣatra turn (D1) · built ${new Date().toISOString()} · computation, not prediction (D11) */`;
const common = ['yantra/index.js', '--bundle', '--platform=node', '--target=node22', '--loader:.bin=binary', '--external:node:fs', '--external:node:path', `--banner:js=${banner}`, '--log-level=warning'];   // node:fs/path: only the gravity table's Node fallback names them; the bundles inline the table
const run = (args) => { const r = cp.spawnSync(esbuild, args, { stdio: 'inherit' }); if (r.status !== 0) process.exit(r.status || 1); };
run([...common, '--format=cjs', '--outfile=dist/yantra.node.cjs']);
run([...common.map((a) => a === 'yantra/index.js' ? 'yantra/web.js' : a), '--format=cjs', '--outfile=dist/yantra.web.cjs']);   // the site's door: the bīja tier, the calendar on it, utsava, the frame — no corpus
run([...common.map((a) => a === 'yantra/index.js' ? 'yantra/web-patha.js' : a), '--format=cjs', '--outfile=dist/yantra.web-patha.cjs']);   // web.js + the text beside every door (heavier: the text tier; server-side only)
run([...common.filter((a) => !a.startsWith('--platform') && !a.startsWith('--target')), '--platform=browser', '--target=es2022', '--format=iife', '--global-name=BharatEphemeris', '--outfile=dist/yantra.browser.js']);
run([...common.filter((a) => !a.startsWith('--platform') && !a.startsWith('--target')).map((a) => a === 'yantra/index.js' ? 'spanda/zi-compat.js' : a), '--platform=browser', '--target=es2022', '--format=iife', '--global-name=ZICompat', '--outfile=dist/zi-compat.js']);   // Spanda's door: ZI and AM on the one engine (window.ZI, window.AM), no corpus
run([...common.filter((a) => !a.startsWith('--platform') && !a.startsWith('--target')).map((a) => a === 'yantra/index.js' ? 'spanda/yantra-spanda.js' : a), '--platform=browser', '--target=es2022', '--format=iife', '--global-name=BharatEphemeris', '--outfile=dist/yantra-spanda.browser.js']);   // unified BharatEphemeris + ZI + AM browser bundle
const trikonaBuild = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools', 'build-trikona.mjs')], { stdio: 'inherit' });
if (trikonaBuild.status !== 0) process.exit(trikonaBuild.status || 1);
for (const f of ['dist/yantra.node.cjs', 'dist/yantra.web.cjs', 'dist/yantra.web-patha.cjs', 'dist/yantra.browser.js', 'dist/zi-compat.js', 'dist/yantra-spanda.browser.js', 'dist/trikona-pack.json']) console.log(`${f}  ${(fs.statSync(f).size / 1024).toFixed(0)} KB`);
// the build must serve the same numbers as the source
const built = require(path.join(ROOT, 'dist', 'yantra.node.cjs')), src = require(path.join(ROOT, 'yantra'));
const a = built.evaluateOmniCosmicSystem({ ahargana: 1872865 }), b = src.evaluateOmniCosmicSystem({ ahargana: 1872865 });
for (const g of Object.keys(b.planets)) if (a.planets[g].trueLongitudeDeg !== b.planets[g].trueLongitudeDeg) { console.error(`build: ${g} differs between the build and the source`); process.exit(1); }
console.log(`built ${sha}${dirty}: the build serves the source's places`);
