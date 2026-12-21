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

async function buildBrowserCjs() {
  const zlib = require('node:zlib');
  const esbuildPkg = require(require('./sources.cjs').nodePackage('esbuild', 'bharat-ephemeris-web'));
  const { packBijaPatra } = require('./pack-bija.js');
  const bandhaStub = 'const err = () => { throw new Error("bandha-patra.json is served on the server only (the eclipse search, drk-grahana); the browser engine carries the b\\u012Bja tier"); }; module.exports = new Proxy({}, { get: () => err });';
  const res = await esbuildPkg.build({
    entryPoints: ['yantra/web.js'],
    bundle: true,
    minify: true,
    legalComments: 'none',
    format: 'cjs',
    platform: 'node',
    target: 'es2022',
    external: ['node:fs', 'node:path'],
    banner: { js: banner },
    write: false,
    logLevel: 'warning',
    plugins: [{
      name: 'bharat-browser-split',
      setup(build) {
        build.onResolve({
          filter: /(?:bandha-patra\.json|drk-grahana(\.js)?|purnanka-bandha-tantra(\.js)?|anka-sarani(\.js)?|bhugola-tirtha\.json|patha-bandha\.json|bija-vyakhya(\.js)?)$/,
        }, (args) => ({ path: args.path, namespace: 'browser-stub' }));

        build.onLoad({ filter: /.*/, namespace: 'browser-stub' }, (args) => {
          const b = path.basename(args.path);
          if (b.includes('bandha-patra') || b.includes('drk-grahana') || b.includes('purnanka-bandha-tantra')) {
            return { contents: bandhaStub, loader: 'js' };
          }
          if (b.includes('anka-sarani')) {
            return { contents: 'module.exports = { anka() { throw new Error("anka-sarani.js is served on the server only"); } };', loader: 'js' };
          }
          if (b.includes('bhugola-tirtha')) {
            return { contents: 'module.exports = new Proxy([], { get() { throw new Error("bhugola-tirtha.json is served on the server only"); } });', loader: 'js' };
          }
          if (b.includes('bija-vyakhya')) {
            return { contents: 'module.exports = { PATHA: { principle: "vaidika-bija-samskara" }, FAMILIES: {}, SUPPORT: {}, MOON_NAMED: {}, familyOf: () => null, explain: () => [] };', loader: 'js' };
          }
          return { contents: `const err = () => { throw new Error(${JSON.stringify(b + ' is served on the server only')}); }; module.exports = new Proxy({}, { get: () => err });`, loader: 'js' };
        });

        build.onLoad({ filter: /yantra\/bija-patra\.json$/ }, (args) => {
          const orig = JSON.parse(fs.readFileSync(args.path, 'utf8'));
          return { contents: JSON.stringify(packBijaPatra(orig)), loader: 'json' };
        });

        build.onLoad({ filter: /yantra\/purnanka-cosmic-constants\.js$/ }, () => ({
          contents: [
            '"use strict";',
            'const { Q, integerSqrt } = require("./spanda-lattice");',
            'function sq(n, d) { const s = 10n ** BigInt(d); return Q(integerSqrt(BigInt(n) * 10n ** (2n * BigInt(d))), s); }',
            'function pi(t, d) { const s = 10n ** BigInt(d), m = 10n ** (BigInt(d) + 6n); let sum = 0n; for (let k = 0n; k < BigInt(t); k++) { const sg = k % 2n === 0n ? 1n : -1n; sum += (sg * m) / (3n ** k * (2n * k + 1n)); } const r = (sum * integerSqrt(12n * 10n ** (2n * (BigInt(d) + 6n)))) / 10n ** (BigInt(d) + 12n); return Q(r, s); }',
            'module.exports = { PI_RATIONAL: pi(60, 30n), TRI_KARANI_SQRT3_RATIONAL: sq(3, 25n) };',
          ].join('\n'),
          loader: 'js',
        }));

        build.onLoad({ filter: /yantra\/parashara-hora-vargas\.js$/ }, (args) => {
          const src = fs.readFileSync(args.path, 'utf8');
          const cutIdx = src.indexOf('function evaluateAll24Vargas');
          if (cutIdx < 0) return { contents: src, loader: 'js' };
          return { contents: src.slice(0, cutIdx) + '\nmodule.exports = { evaluateShodashavargas };\n', loader: 'js' };
        });

        build.onLoad({ filter: /yantra\/paramparik-ganita\.js$/ }, (args) => {
          const src = fs.readFileSync(args.path, 'utf8');
          const cutIdx = src.indexOf('function generateVedicSankalpa');
          if (cutIdx < 0) return { contents: src, loader: 'js' };
          return {
            contents: src.slice(0, cutIdx) + '\nmodule.exports = { SHANKU_ANGULA, UJJAIN_PALABHA_ANGULA, PALABHA_5_8_ANGULA, ujjainAkshaGanita, computeParamparikAhargana, computeIshtakala };\n',
            loader: 'js',
          };
        });

        build.onLoad({ filter: /yantra\/patha\/ss-chaya\.js$/ }, () => ({
          contents: [
            '"use strict";',
            'const S = require("./sphuta.js"), U = require("./ss-udaya.js");',
            'const R = S.R, SHANKU = 12, QUARTER = 5400;',
            'const arcOf = (x) => S.arcminOfJya(Math.min(R, Math.abs(x)));',
            'const signedArc = (x) => (x < 0 ? -1 : 1) * arcOf(x);',
            'const karna = (chaya, shanku = SHANKU) => Math.sqrt(shanku * shanku + chaya * chaya);',
            'function akshaOfPalabha(palabha) { if (!(palabha >= 0 && Number.isFinite(palabha))) throw new RangeError("ss-chaya: a northern place has a palabha >= 0"); const aksakarna = karna(palabha), lambajya = R * SHANKU / aksakarna, aksajya = R * palabha / aksakarna; return { palabha, aksakarna, aksajya, lambajya, akshaArcmin: arcOf(aksajya), lambaArcmin: arcOf(lambajya), latitude: arcOf(aksajya) / 60 }; }',
            'const dirSign = (dir) => { if (dir !== "N" && dir !== "S") throw new RangeError(\'ss-chaya: a shadow points "N" or "S"\'); return dir === "N" ? 1 : -1; };',
            'function noonShadow(lam, palabha) { const a = akshaOfPalabha(palabha), krantijya = U.krantiJya(lam), krantiArcmin = signedArc(krantijya), nataArcmin = krantiArcmin - a.akshaArcmin, z = Math.abs(nataArcmin); if (z >= QUARTER) throw new RangeError("ss-chaya: the Sun is not above the horizon at noon here"); const bahujya = S.jyaOfArcmin(z), kotijya = S.jyaOfArcmin(QUARTER - z); return { krantijya, krantiArcmin, nataArcmin, bahujya, kotijya, chaya: SHANKU * bahujya / kotijya, karna: SHANKU * R / kotijya, dir: nataArcmin > 0 ? "S" : "N" }; }',
            'function nataOfNoonShadow(chaya, dir, opts) { const k = (opts && opts.karna) || karna(chaya), natajya = R * chaya / k; return { karna: k, natajya, nataArcmin: -dirSign(dir) * arcOf(natajya) }; }',
            'module.exports = Object.freeze({ SHANKU, noonShadow, nataOfNoonShadow });',
          ].join('\n'),
          loader: 'js',
        }));
      },
    }],
  });
  const outBuf = res.outputFiles[0].contents;
  fs.writeFileSync(path.join(ROOT, 'dist', 'yantra.browser.cjs'), outBuf);
  const gzLen = zlib.gzipSync(outBuf).length;
  if (gzLen >= 150 * 1024) {
    console.error(`build: dist/yantra.browser.cjs gzip size ${gzLen} B exceeds 150 KB limit (${150 * 1024} B)`);
    process.exit(1);
  }
  return gzLen;
}

buildBrowserCjs().then((gzLen) => {
  for (const f of ['dist/yantra.node.cjs', 'dist/yantra.web.cjs', 'dist/yantra.browser.cjs', 'dist/yantra.web-patha.cjs', 'dist/yantra.browser.js', 'dist/zi-compat.js', 'dist/yantra-spanda.browser.js', 'dist/trikona-pack.json']) {
    const extra = f === 'dist/yantra.browser.cjs' ? ` (${(gzLen / 1024).toFixed(1)} KB gzip)` : '';
    console.log(`${f}  ${(fs.statSync(f).size / 1024).toFixed(0)} KB${extra}`);
  }
  // the build must serve the same numbers as the source
  const built = require(path.join(ROOT, 'dist', 'yantra.node.cjs')), src = require(path.join(ROOT, 'yantra'));
  const a = built.evaluateOmniCosmicSystem({ ahargana: 1872865 }), b = src.evaluateOmniCosmicSystem({ ahargana: 1872865 });
  for (const g of Object.keys(b.planets)) if (a.planets[g].trueLongitudeDeg !== b.planets[g].trueLongitudeDeg) { console.error(`build: ${g} differs between the build and the source`); process.exit(1); }
  console.log(`built ${sha}${dirty}: the build serves the source's places`);
}).catch((err) => { console.error(err); process.exit(1); });
