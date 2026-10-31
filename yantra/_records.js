'use strict';
/**
 * प्रमाण: गणित (the sealed records; each file states its own class)
 * _records.js — the sealed records the engine serves, each loaded by a static require: a bundler inlines them, and nothing in
 * yantra/ touches the file system. Every record is written only by its script in ../tantra and carries its own witness (sha,
 * lattice, epoch); the loaders that read them (bija-samskara, purnanka-bandha-tantra, purnanka-graha-engine, rahu-ketu-sandhi,
 * udaya-bija) refuse a record made on another lattice. A test may serve a tampered record through `override(name, fn)` to see it
 * refused, and `override(name, null)` to stop. [गणित: records are the engine's own derivations; their classes are in each file]
 */
const LOADERS = Object.freeze({
  'bija-patra.json': () => require('./bija-patra.json'),
  'candra-bandha.json': () => require('./candra-bandha.json'),
  'bandha-patra.json': () => require('./bandha-patra.json'),
  'patha-bandha.json': () => require('./patha-bandha.json'),
  'rahu-ketu-sandhi.json': () => require('./rahu-ketu-sandhi.json'),
  'udaya-bija.json': () => require('./udaya-bija.json'),
  'ss8-dhruva.json': () => require('./ss8-dhruva.json'),
});
const over = new Map();
// each load is a fresh copy: the loaders annotate what they get (BigInt fields, caches), and the cached JSON must stay the record as written
function load(name) { const f = over.get(name) || LOADERS[name]; if (!f) throw new RangeError(`records: no such record "${name}"`); return structuredClone(f()); }
function override(name, fn) { if (!(name in LOADERS)) throw new RangeError(`records: no such record "${name}"`); if (fn) over.set(name, fn); else over.delete(name); }
module.exports = Object.freeze({ load, override, names: Object.freeze(Object.keys(LOADERS)) });
