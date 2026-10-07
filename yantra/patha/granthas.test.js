'use strict';
/*
 * granthas.test.js — the small editions must agree with their own mathematics.
 *
 * Āryabhaṭa wrote his yuga revolutions in his own letter-numerals (Gītikā 3): varga consonants k…m = 1…25, avarga
 * y…h = 30…100, each vowel a place of 100 (a 1, i 100, u 100², ṛ 100³, ḷ 100⁴, …). The edition's IAST is decoded word
 * by word here and must give the numbers the same page states in its anvaya, the numbers the dataset records, and the
 * numbers kala-dvara.js computes with. Two misprints (ṇlṛ for ṇḷ, a stray d in ḍhuṅvighva) were found this way on
 * 2026-10-07; this test keeps them from coming back. The other corrected verses must keep the witness readings that
 * make their formulas follow (madhava 1.1 triśarādi, brahmagupta 12.21 bhujona, aryabhata 3.9 nausthaḥ).
 */
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const K = require('./katapayadi.js');
const KD = require('./kala-dvara.js');

const read = (f) => fs.readFileSync(path.join(__dirname, 'editions', f), 'utf8');
const verse = (html, vnum) => {
  const i = html.indexOf(`<div class="vnum">${vnum}`);
  assert.ok(i >= 0, `verse ${vnum} present`);
  return html.slice(i, html.indexOf('</article>', i));
};
const iastOf = (block) => block.match(/<div class="iast">([\s\S]*?)<\/div>/)[1].replace(/<br\/?>/g, ' ');

test('decoder: the place rule on single syllables and a known word', () => {
  assert.equal(K.decodeAryabhata('ka'), 1n);
  assert.equal(K.decodeAryabhata('ki'), 100n);
  assert.equal(K.decodeAryabhata('ya'), 30n);
  assert.equal(K.decodeAryabhata('hḷ'), 100n * 100n ** 4n);
  assert.equal(K.decodeAryabhata('khyughṛ'), 4320000n);                // kh 2 + y 30 → u: 32×100²; gh 4 → ṛ: 4×100³
  assert.equal(K.decodeAryabhata('kṣa'), 81n);                          // a cluster adds: k 1 + ṣ 80, on the vowel's place
  assert.throws(() => K.decodeAryabhata('qa'));                         // a letter outside his code
});

test('Āryabhaṭa Gītikā 3: every revolution word in the edition decodes to the stated number', () => {
  const html = read('aryabhata-full-edition.html');
  const iast = iastOf(verse(html, '१.१'));
  const words = { khyughṛ: 4320000n, cayagiyiṅśuchlṛ: 57753336n, 'ṅiśibuṇḷṣkhṛ': 1582237500n, 'ḍhuṅvighva': 146564n, khricyubha: 364224n, bhadlijhnukhṛ: 2296824n };
  for (const [w, n] of Object.entries(words)) {
    assert.ok(iast.includes(w), `edition IAST carries ${w}`);
    assert.equal(K.decodeAryabhata(w), n, w);
  }
  assert.ok(!iast.includes('ṇlṛ') && !iast.includes('ḍhuṅdvighva'), 'the misprints are gone');
  assert.ok(html.includes('1,582,237,500'), 'the anvaya states the rotations');
});

test('Āryabhaṭa: the engine computes with the decoded numbers; civil days = rotations − solar revolutions', () => {
  const A = KD.CANON.aryabhata;
  assert.equal(A.risings, K.decodeAryabhata('ṅiśibuṇḷṣkhṛ'));
  assert.equal(A.sun, K.decodeAryabhata('khyughṛ'));
  assert.equal(A.moon, K.decodeAryabhata('cayagiyiṅśuchlṛ'));
  assert.equal(K.decodeAryabhata('ṅiśibuṇḷṣkhṛ') - K.decodeAryabhata('khyughṛ'), 1577917500n);
});

test('the dataset copy agrees with the decode (Saturn 146,564, rotations 1,582,237,500)', () => {
  const ds = fs.readFileSync(path.join(__dirname, 'downloads', 'Aryabhata_Full_Dataset.json'), 'utf8');
  assert.match(ds, /'Earth_Rotations': 1582237500, 'Saturn': 146564/);
});

test('witness readings that make the formulas follow are kept', () => {
  assert.ok(iastOf(verse(read('aryabhata-full-edition.html'), '३.९')).includes('anulomagatirnausthaḥ'));
  const m = iastOf(verse(read('madhava-full-edition.html'), '१.१'));
  assert.ok(m.includes('vyāsasāgarābhihate') && m.includes('triśarādiviṣama'));       // 3, 5, … : śara = 5
  const b = iastOf(verse(read('brahmagupta-full-edition.html'), '१२.२१'));
  assert.ok(b.includes('bhujayogārdhacatuṣṭayabhujonaghātāt'));                       // (s−a)(s−b)(s−c)(s−d)
});

test('verses whose Sanskrit does not state the formula shown carry an "unverified" flag', () => {
  const flags = [['madhava-full-edition.html', '१.२'], ['brahmagupta-full-edition.html', '१८.३०-३२'], ['brahmagupta-full-edition.html', '१८.६४-६५'], ['bhaskara-full-edition.html', '१.१'], ['bhaskara-full-edition.html', '२.१']];
  for (const [f, v] of flags) assert.match(verse(read(f), v), /अप्रमाणित: [^<]*Unverified/, `${f} ${v}`);
});

test('[text] Mādhava\'s paridhi verse (bhūtasaṃkhyā, math-core.js): its word values against the Sūrya-Siddhānta\'s own verse words — six attested with these values, two by synonym, three not in the corpus; the circumference integer and π from them', () => {
  const src = fs.readFileSync(path.join(__dirname, 'math-core.js'), 'utf8');
  const block = src.slice(src.indexOf('const MADHAVA_PARIDHI_VERSE'), src.indexOf('diameterWords:', src.indexOf('const MADHAVA_PARIDHI_VERSE')));
  const words = [...block.matchAll(/iast: "([^"]+)", value: (\d+)/g)].map((m) => ({ w: m[1], v: Number(m[2]) }));
  assert.equal(words.length, 11);
  const numbers = JSON.parse(fs.readFileSync(path.join(__dirname, 'corpus', 'surya-siddhanta', 'numbers.json'), 'utf8'));
  const lex = require('./samskara.js').lexiconFromVerses(numbers);                 // digit → the SS's own words for it
  const valueIn = (w) => lex.flatMap((list, d) => (list.includes(w) ? [d] : []));
  const attested = { netra: 2, gaja: 8, hutāśana: 3, guṇa: 3, veda: 4 };
  for (const [w, v] of Object.entries(attested)) assert.ok(valueIn(w).includes(v), `${w} = ${v} in the SS's words`);
  assert.ok(valueIn('nava').includes(9));
  for (const { w, v } of words) if (attested[w] !== undefined) assert.equal(v, attested[w], w);
  for (const syn of ['sarpa', 'bhujaṅga', 'kuñjara']) assert.ok(valueIn(syn).includes(8), `${syn} = 8: ahi and vāraṇa by synonym`);
  for (const w of ['vibudha', 'bha', 'bāhavaḥ']) assert.deepEqual(valueIn(w), [], `${w}: not in the SS corpus`);
  const C = BigInt(words.map((x) => String(x.v)).reverse().join(''));                // aṅkānāṃ vāmato gatiḥ
  assert.equal(C, 2827433388233n);
  const q = C * 10n ** 12n / (9n * 10n ** 11n);                                        // 3.141592653592…
  assert.equal(q, 3141592653592n);
});
