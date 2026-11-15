'use strict';
/**
 * test/editions-scheme.test.js — an edition that turns dark under @media (prefers-color-scheme: dark) tells the browser so:
 * <meta name="color-scheme" content="light dark"/> and :root{color-scheme:light dark}, so scrollbars, form controls and the
 * canvas follow the reader's preference (no white flash). The editions are line-pinned (tools/pinned-lines.json): the two
 * declarations sit on existing lines (the viewport line and the <style> line), never on lines of their own.
 * 2026-11-15: the five research digests below declare it, byte-identical in the app's frontend/public/editions.
 * PENDING: editions with the same dark rule and no declaration yet, outside that step; each must still lack it (no stale entry).
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path');

const DIR = path.join(__dirname, '..', 'yantra', 'patha', 'editions');
const PINS = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'tools', 'pinned-lines.json'), 'utf8'));
const DECLARED = ['bhaskara', 'brahmagupta', 'madhava', 'pingala', 'sulba'].map((n) => `${n}-full-edition.html`);
const PENDING = ['aryabhata', 'maha-grantha', 'panini-rahasya', 'parashara-rahasya', 'surya-siddhanta'].map((n) => `${n}-full-edition.html`);
const DARK = /prefers-color-scheme:\s*dark/, META = /<meta name="color-scheme" content="light dark"\/>/, ROOT = /:root\{color-scheme:light dark\}/;

test('the five research digests declare light and dark to the browser, on their pinned line counts', () => {
  for (const f of DECLARED) {
    const src = fs.readFileSync(path.join(DIR, f), 'utf8'), lines = src.split('\n');
    assert.match(src, DARK, `${f} has a dark rule`);
    assert.match(lines.find((l) => l.includes('name="viewport"')) || '', META, `${f}: the declaration rides the viewport line`);
    assert.match(lines.find((l) => l.startsWith('<style>')) || '', ROOT, `${f}: :root{color-scheme} opens the style`);
    assert.strictEqual(lines.length, PINS[`yantra/patha/editions/${f}`], `${f} keeps its pinned line count`);
  }
});

test('every other edition with a dark rule is either declared or named PENDING, and every PENDING entry is still pending', () => {
  for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.html'))) {
    const src = fs.readFileSync(path.join(DIR, f), 'utf8'); if (!DARK.test(src)) continue;
    const declared = META.test(src) && ROOT.test(src);
    if (PENDING.includes(f)) assert.ok(!declared, `${f} now declares color-scheme: remove it from PENDING`);
    else assert.ok(declared, `${f} turns dark but does not declare color-scheme`);
  }
});
