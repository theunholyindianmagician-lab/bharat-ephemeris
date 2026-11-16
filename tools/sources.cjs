'use strict';
/**
 * tools/sources.cjs — the one root through which the engine's tools (tools/) and the book's generators (pustaka/) reach anything
 * that is not this engine: the codebases the book sets beside the engine, the records it quotes, the two consumers the engine is
 * vendored into, and the build helpers (esbuild, playwright) when the engine has no node_modules of its own.
 *
 *   BE_SOURCES   the one environment variable. A folder holding each source under its own folder name (a copy or a link).
 *                Default: this engine's own tools/sources/ when it exists — inside the engine; until it is filled, the folder of hubs
 *                two levels above the engine (found from the engine's own place). No path outside the engine is written anywhere.
 *
 * A name is looked for at the root, then one folder below it, so BE_SOURCES may also be a folder of hubs (each source inside
 * one hub folder). A source that is not there resolves to <root>/<name>/, and the tool that needs it says so when it reads.
 *
 * The names (each the folder name of the source itself):
 *   bharat-ephemeris-offline      the archived dṛk tier (math-core.js, siddhanta-tier.js, parampara-record.js) and its node_modules
 *   sphuta, vedic-ghadi, bharat-ephemeris-web, surya-siddhanta-purnanka-engine, mangalkaalyantra, jyotish-deep-report
 *                                 the codebases the comparison chapters run at their own commits
 *   spanda-observatory            the consumer tools/vendor.mjs writes into (with bharat-ephemeris-web)
 *   sangraha                      the canon (audits/, decisions/)
 *   bharat-ephemeris-sangraha     the app
 *   BHARAT-SOVEREIGN-ENGINE, KAAL-Sacred-Discovery, Mahakaal
 *                                 the owner's earlier work the front matter and the comparison chapters name
 *   BE-doc-work/harvest           the harvest of the session transcripts (INDEX.md, SUBSTANTIAL-SESSIONS.md, harvest.sqlite)
 *   be-opening-film/vak           the Vak codec suite tools/trikona-pack.mjs bridges to
 */
const fs = require('node:fs'), path = require('node:path');

const ENGINE = path.resolve(__dirname, '..') + '/';
const OWN = path.join(ENGINE, 'tools', 'sources');
const ROOT = (process.env.BE_SOURCES ? path.resolve(process.env.BE_SOURCES) : fs.existsSync(OWN) ? OWN : path.resolve(ENGINE, '..', '..')) + '/';

/** The folder of a named source under the one root (with a trailing slash). */
function source(name) {
  const direct = path.join(ROOT, name);
  if (fs.existsSync(direct)) return direct + '/';
  let hubs = [];
  try { hubs = fs.readdirSync(ROOT, { withFileTypes: true }).filter((d) => d.isDirectory() || d.isSymbolicLink()).map((d) => d.name).sort(); } catch { /* no root yet */ }
  for (const h of hubs) { const p = path.join(ROOT, h, name); if (fs.existsSync(p)) return p + '/'; }
  return direct + '/';
}

/** Whether a named source is present under the root. */
const has = (name) => fs.existsSync(source(name));

/** A node package: the engine's own node_modules first, then the named source's node_modules. */
function nodePackage(pkg, from = 'bharat-ephemeris-offline') {
  const own = path.join(ENGINE, 'node_modules', pkg);
  return fs.existsSync(own) ? own : path.join(source(from), 'node_modules', pkg);
}

/** A node binary (node_modules/.bin): the engine's own first, then the named source's. */
function nodeBin(bin, from = 'bharat-ephemeris-web') {
  const own = path.join(ENGINE, 'node_modules', '.bin', bin);
  return fs.existsSync(own) ? own : path.join(source(from), 'node_modules', '.bin', bin);
}

module.exports = Object.freeze({ ENGINE, ROOT, VAR: 'BE_SOURCES', source, has, nodePackage, nodeBin });
