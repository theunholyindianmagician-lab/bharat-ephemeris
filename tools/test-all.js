#!/usr/bin/env node
'use strict';
// tools/test-all.js — every suite of the one engine: the engine's own files (test/), the text tier's (yantra/patha), the owner's
// physics (gurutva/). Each is run as its own process; the first failure stops the run (exit 1). `node tools/test-all.js --list` prints the plan.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const own = fs.readdirSync(path.join(ROOT, 'test')).filter((f) => /^test-.*\.js$/.test(f)).sort().map((f) => ['node', [path.join('test', f)]]);
const patha = [['node', ['--test', ...fs.readdirSync(path.join(ROOT, 'yantra', 'patha')).filter((f) => f.endsWith('.test.js')).sort().map((f) => path.join('yantra', 'patha', f))]]];
const gurutva = [['node', ['--test', ...fs.readdirSync(path.join(ROOT, 'gurutva')).filter((f) => f.endsWith('.test.js')).sort().map((f) => path.join('gurutva', f))]]];
const doors = fs.readdirSync(path.join(ROOT, 'test')).filter((f) => f.endsWith('.test.js')).sort(); // node:test files of the doors (spanda/zi-compat …) and the meaning gate (test/meaning-gate.test.js: the site, the meridians and their derived numbers only from yantra/meridian.js)
const plan = [...own, ...(doors.length ? [['node', ['--test', ...doors.map((f) => path.join('test', f))]]] : []), ...patha, ...gurutva];
if (process.argv.includes('--list')) { for (const [cmd, args] of plan) console.log(cmd, args.join(' ')); process.exit(0); }
const t0 = Date.now();
for (const [cmd, args] of plan) {
  console.log(`\n▶ ${cmd} ${args.length > 6 ? args.slice(0, 1).join(' ') + ` … (${args.length - 1} files)` : args.join(' ')}`);
  const r = spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit' });
  if (r.status !== 0) { console.error(`\n✗ failed: ${cmd} ${args[0]} (exit ${r.status})`); process.exit(r.status || 1); }
}
console.log(`\n✓ ${plan.length} runs passed in ${((Date.now() - t0) / 1000).toFixed(0)} s (archive-parity suites skip without BEO_ARCHIVE: tier-unity, engine-mode, granthas, measured-samskara — see the "# skipped" lines above)`);
