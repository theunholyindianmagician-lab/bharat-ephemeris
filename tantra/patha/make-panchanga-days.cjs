#!/usr/bin/env node
'use strict';
/**
 * tantra/patha/make-panchanga-days.cjs — writes yantra/patha/test-fixtures/panchanga-days-68905b9.json: what the modules of
 * bharat-ephemeris-offline commit 68905b9 compute at 60 Kali days, frozen so that this tree's panchanga.js, utsava.js and
 * muhurta.js (with Mādhava's sine, that build's default) are held to them: panchanga.test.js (every number within 1e-10, every
 * name, index and count exact), utsava.test.js (moonrise, bit for bit), muhurta.test.js (muhūrtas and lagnas, bit for bit).
 *
 * WHAT IS COMPUTED (the fixture's own provenance, 2026-10-08): 60 Kali days N spread evenly over JDN 0 (Kali day −588,466) ..
 * 8,388,000 (just below 2^23), each N = round(N0 + i·(N1 − N0)/59); for each: panchanga(N), lagnaAt(sunrise) for the lagna rules
 * madhava, text, text-linear and sphere, lunarMonth(sunrise + 0.5), Utsava.moonrise(N); Muhurta.muhurtas(N) and Muhurta.lagnas(N)
 * on every sixth day (10 days). Written as JSON.stringify(object) + '\n' (JSON numbers round-trip doubles exactly).
 * The fixture arrived with no generator (bharat-ephemeris-offline cfe7672, 2026-10-08); this file is its logic, and --check is
 * the proof: at the committed file's own site it rebuilds that file byte for byte.
 *
 * THE SITE (meaning): the Mahākāleśvara jyotirliṅga — yantra/meridian.js UJJAYINI_LAT_DEG, on the D13 meridian (deśāntara 0).
 * Owner, 2026-11-14: "जो अपना एक्चुअल महाकालेश्वर वाला है वो करो हर जगह भाई, कहीं भी मत छोड़ो" — the site is Mahākāleśvara
 * everywhere, test fixtures included, re-frozen on purpose with the reason recorded (the file's `refrozen` record).
 * The day count is untouched: the fixture is indexed by whole Kali days N, and 68905b9's modules count them themselves.
 *
 * usage (the 68905b9 modules come from a git archive, never from a working tree):
 *   D=$TMPDIR/pd68905b9; mkdir -p $D && git -C ~/Projects/bharat-ephemeris-offline archive 68905b9 panchanga.js utsava.js \
 *     muhurta.js kala-dvara.js sphuta.js dhruva.js ss-ahargana.js ss-graha.js ss-udaya.js spanda-ganita.js | tar -x -C $D
 *   node tantra/patha/make-panchanga-days.cjs --modules $D --check   rebuild at the committed file's own site (its text fields carried
 *                                                                     verbatim) and compare the bytes; exit 1 unless identical
 *   node tantra/patha/make-panchanga-days.cjs --modules $D --write   first the --check of the file it replaces (it refuses to
 *                                                                     replace a file it cannot rebuild), then rebuild at the site
 *                                                                     and write, with the refrozen record
 *   --latitude <degrees> sets the latitude for either mode (deśāntara stays 0).
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const MER = require('../../yantra/meridian.js');

const FIXTURE = path.join(__dirname, '..', '..', 'yantra', 'patha', 'test-fixtures', 'panchanga-days-68905b9.json');
const COMMIT = '68905b9';
const MODULES = ['panchanga.js', 'utsava.js', 'muhurta.js', 'kala-dvara.js', 'sphuta.js', 'dhruva.js', 'ss-ahargana.js', 'ss-graha.js', 'ss-udaya.js', 'spanda-ganita.js'];
const N0 = -588466, N1 = 8388000, COUNT = 60;                    // JDN 0 .. just below 2^23
const LAGNA_RULES = ['madhava', 'text', 'text-linear', 'sphere'];
const OWNER_COMMAND = 'जो अपना एक्चुअल महाकालेश्वर वाला है वो करो हर जगह भाई, कहीं भी मत छोड़ो';

const argv = process.argv.slice(2), opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
const mode = argv.includes('--write') ? 'write' : argv.includes('--check') ? 'check' : null;
const modDir = opt('--modules');
if (!mode || !modDir) { console.error('usage: make-panchanga-days.cjs --modules <git archive of ' + COMMIT + '> (--check | --write) [--latitude <deg>]'); process.exit(2); }
for (const m of MODULES) if (!fs.existsSync(path.join(modDir, m))) { console.error(`missing ${m} in ${modDir} (git archive ${COMMIT} ${MODULES.join(' ')})`); process.exit(2); }
const latArg = opt('--latitude');
if (latArg !== undefined && !Number.isFinite(Number(latArg))) { console.error('--latitude must be a number of degrees'); process.exit(2); }

const P = require(path.resolve(modDir, 'panchanga.js')), U = require(path.resolve(modDir, 'utsava.js')), Mu = require(path.resolve(modDir, 'muhurta.js'));
const J = (x) => JSON.parse(JSON.stringify(x));
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

/** the 60 days and their values at one site, in the fixture's key order */
function build(site) {
  const Ns = Array.from({ length: COUNT }, (_, i) => Math.round(N0 + (i * (N1 - N0)) / (COUNT - 1)));
  const days = Ns.map((N, i) => {
    const pan = P.panchanga(N, site);
    const d = { N, panchanga: J(pan), lagnaAt: {}, lunarMonth: null, moonrise: null };
    for (const how of LAGNA_RULES) d.lagnaAt[how] = J(P.lagnaAt(pan.sunrise, site, { lagna: how }));
    d.lunarMonth = J(P.lunarMonth(pan.sunrise + 0.5)); d.moonrise = U.moonrise(N, site);
    if (i % 6 === 0) { d.muhurtas = J(Mu.muhurtas(N, site)); d.lagnas = J(Mu.lagnas(N, site)); }
    return d;
  });
  return { Ns, days };
}
/** the file's text: its non-computed fields (provenance, refrozen) first, then the site, the days and their values */
function text(head, site, body) {
  const o = { provenance: head.provenance };
  if (head.refrozen !== undefined) o.refrozen = head.refrozen;
  o.site = site; o.Ns = body.Ns; o.days = body.days;
  return JSON.stringify(o) + '\n';
}
/** rebuild the committed file at a site (its own unless given), carrying its text fields verbatim; compare the bytes */
function check(latitude) {
  const raw = fs.readFileSync(FIXTURE, 'utf8'), fx = JSON.parse(raw);
  const site = { latitude: latitude === undefined ? fx.site.latitude : latitude, deshantara: fx.site.deshantara };
  const mine = text(fx, site, build(site));
  let at = -1; if (mine !== raw) { at = 0; while (at < mine.length && mine[at] === raw[at]) at++; }
  return { raw, fx, site, identical: mine === raw, firstDifference: at, sha256: sha(raw), bytes: Buffer.byteLength(raw) };
}

const c = check(mode === 'check' && latArg !== undefined ? Number(latArg) : undefined);
console.log(JSON.stringify({ check: { site: c.site, identical: c.identical, sha256: c.sha256, bytes: c.bytes } }));
if (!c.identical) {
  console.log(` first difference at char ${c.firstDifference}`);
  if (mode === 'write') console.error('refused: the generator does not rebuild the committed file at its own site, so it does not replace it');
  process.exit(1);
}
if (mode === 'check') process.exit(0);

// --write: the site (meridian.js), deśāntara 0 on the D13 meridian
const site = { latitude: latArg !== undefined ? Number(latArg) : MER.UJJAYINI_LAT_DEG, deshantara: 0 };
const fromMeridian = latArg === undefined;
const head = {
  provenance: `computed with the modules of commit ${COMMIT} (git archive ${COMMIT} into a temp dir; not the edited files) by tantra/patha/make-panchanga-days.cjs, node ${process.version}; `
    + `site { latitude ${site.latitude.toFixed(4)}, deshantara 0 }${fromMeridian ? ' — the Mahākāleśvara jyotirliṅga, yantra/meridian.js UJJAYINI_LAT_DEG, on the D13 meridian' : ''}; `
    + `${COUNT} Kali days spread over ${N0.toLocaleString('en-US')} (JDN 0) .. ${N1.toLocaleString('en-US')} (just below 2^23); for each: panchanga(N), lagnaAt(sunrise) for lagna ${LAGNA_RULES.slice(0, -1).join(', ')} and ${LAGNA_RULES[LAGNA_RULES.length - 1]}, `
    + 'lunarMonth(sunrise + 0.5), Utsava.moonrise(N); Muhurta.muhurtas(N) and Muhurta.lagnas(N) on every sixth (10 days). JSON numbers round-trip doubles exactly, so deepStrictEqual on the parsed values is bit identity.',
  refrozen: {
    on: new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10) + ' (IST)',
    by: 'node tantra/patha/make-panchanga-days.cjs --modules <git archive ' + COMMIT + '> --write',
    why: { owner: '2026-11-14', command: OWNER_COMMAND, meaning: 'the fixture\'s site is the site: the Mahākāleśvara jyotirliṅga (owner 2026-11-13), read from yantra/meridian.js; the Kali days and the modules are unchanged' },
    site: fromMeridian ? { latitude: 'yantra/meridian.js UJJAYINI_LAT_DEG', deshantara: '0 (the D13 meridian, yantra/meridian.js MERIDIAN_DEG)' } : { latitude: '--latitude ' + site.latitude, deshantara: '0' },
    identity: { replaced: { site: c.site, sha256: c.sha256, bytes: c.bytes }, proof: 'make-panchanga-days.cjs --check rebuilt the replaced file at its own site byte for byte (its provenance text carried verbatim) before this write' },
  },
};
const out = text(head, site, build(site));
fs.writeFileSync(FIXTURE, out);
console.log(JSON.stringify({ wrote: path.relative(path.join(__dirname, '..', '..'), FIXTURE), site, sha256: sha(out), bytes: Buffer.byteLength(out) }));
