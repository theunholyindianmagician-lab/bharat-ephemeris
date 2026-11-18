// build.mjs — assembles parts/*.html into one document, writes the HTML, renders the PDF with Playwright Chromium.
// Pass 1 renders with blank page numbers; locate.py finds each heading's page; pass 2 writes the numbers into the contents.
//   node build.mjs            → bharat-ephemeris.html, body.pdf, cover.pdf, headings.json
//   node build.mjs --pages pages.json   → the same with the contents' page numbers filled
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
// Playwright: the engine's own node_modules if it has one, else bharat-ephemeris-offline's, through the one root (tools/sources.cjs, BE_SOURCES)
const { chromium } = require(require('../tools/sources.cjs').nodePackage('playwright', 'bharat-ephemeris-offline'));

const DIR = path.dirname(new URL(import.meta.url).pathname);
const css = fs.readFileSync(path.join(DIR, 'style.css'), 'utf8');
const parts = fs.readdirSync(path.join(DIR, 'parts')).filter((f) => f.endsWith('.html')).sort().map((f) => fs.readFileSync(path.join(DIR, 'parts', f), 'utf8'));
let all = parts.join('\n');
const coverMatch = all.match(/<section class="cover">[\s\S]*?<\/section>/);
const cover = coverMatch[0];
let body = all.replace(cover, '');

const pagesArg = process.argv.indexOf('--pages');
const pages = pagesArg > 0 ? JSON.parse(fs.readFileSync(process.argv[pagesArg + 1], 'utf8')) : {};

const heads = [];
const re = /<h([123])([^>]*?)\bid="([^"]+)"([^>]*)>([\s\S]*?)<\/h\1>/g;
let m;
while ((m = re.exec(body))) {
  const html = m[5];
  const text = html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  heads.push({ level: +m[1], id: m[3], html, text, key: text.split(' · ')[0].slice(0, 34) });
}
const toc = heads.filter((h) => h.id !== 's0' || true).map((h) => {
  const num = (h.text.match(/^([0-9A-F]+(?:\.[0-9]+)*\.?)\s/) || [])[1] || '';
  const ttl = h.html.replace(/^\s*[0-9A-F]+(?:\.[0-9]+)*\.?\s/, '');
  const pg = pages[h.id] != null ? pages[h.id] : '';
  return `<div class="row l${h.level}"><span class="num">${num}</span><a class="ttl" href="#${h.id}">${ttl}</a><span class="dots"></span><span class="pg">${pg}</span></div>`;
}).join('\n');
body = body.replace('<div id="toc"></div>', `<div id="toc">${toc}</div>`);

// an invisible marker in every heading lets locate.py find the heading's page exactly (also for Devanagari titles)
const marked = body.replace(/<h([123])([^>]*?)\bid="([^"]+)"([^>]*)>([\s\S]*?)<\/h\1>/g, (all, l, a, id, b, inner) => `<h${l}${a}id="${id}"${b}>${inner}<span class="mk">@@${id}@@</span></h${l}>`);
const doc = (inner) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Bharat Ephemeris — general documentation</title><style>${css}</style></head><body>${inner}</body></html>`;
fs.writeFileSync(path.join(DIR, 'bharat-ephemeris.html'), doc(cover + body));
fs.writeFileSync(path.join(DIR, 'headings.json'), JSON.stringify(heads.map(({ id, level, key, text }) => ({ id, level, key, text })), null, 1));

// Playwright's own Chromium when installed, else the installed Google Chrome (the same engine; nothing is downloaded)
const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
const page = await browser.newPage();
// the edition and its date: read from edition.json, the one place they are written (gen-front.cjs reads the same file)
const ED = JSON.parse(fs.readFileSync(path.join(DIR, 'edition.json'), 'utf8'));
const edDate = (() => { const [y, m, d] = ED.date.split('-').map(Number); return `${d} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${y}`; })();
const header = `<div style="font-family:Palatino,'Kohinoor Devanagari',serif;font-size:7.4pt;color:#7a6a50;width:100%;padding:0 17mm;display:flex;justify-content:space-between;"><span>Bharat Ephemeris · भारत पञ्चाङ्ग-गणित</span><span>bharat-ephemeris.doc · edition ${ED.edition} · ${edDate}</span></div>`;
const footer = `<div style="font-family:Palatino,serif;font-size:8pt;color:#7a6a50;width:100%;text-align:center;">~ <span class="pageNumber"></span> ~</div>`;
await page.setContent(doc(cover), { waitUntil: 'load' });
await page.pdf({ path: path.join(DIR, 'cover.pdf'), format: 'A4', printBackground: true, margin: { top: '21mm', bottom: '19mm', left: '17mm', right: '17mm' } });
await page.setContent(doc(marked), { waitUntil: 'load' });
await page.pdf({ path: path.join(DIR, 'body.pdf'), format: 'A4', printBackground: true, displayHeaderFooter: true, headerTemplate: header, footerTemplate: footer,
  margin: { top: '21mm', bottom: '19mm', left: '17mm', right: '17mm' } });
await browser.close();
console.log('built', heads.length, 'headings', pagesArg > 0 ? '(with page numbers)' : '(pass 1)');
