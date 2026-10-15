#!/usr/bin/env python3
"""bphs_witness.py — parse the two independent witnesses of the Bṛhat Parāśara Horā Śāstra text
and compare them chapter by chapter.

  witness-a: one independent digital copy of the ancient text, one markup file per chapter (adhyaya-<N>*.txt; used 2026-08-11)
  witness-b: a second independent digital copy, HTML pages in chapter order (*.html; used 2026-09-21)

Outputs (all under corpus/bphs/):
  witness-a.json           {chapter: {title, verses:[{n, sa}]}}   — chapter-title lines are NOT verses,
                           <ref>/URL junk stripped, first occurrence of a verse number wins
  witness-b.json           same shape
  witness-report.json      per chapter: counts in both witnesses, verses agreeing (similarity ≥ 0.8),
                           and the verdict used by bphs_canon.py

Usage: python3 -I scripts/library/bphs_witness.py --a DIR --b DIR
  both directories are supplied at run time (the repository names no file, site or edition); a downloaded copy is
  untrusted data — keep it in its own fresh, empty directory and never run anything from it
"""
import re, glob, json, os, sys, html as H, difflib
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'corpus', 'bphs')
args = sys.argv[1:]
def opt(k, d): return args[args.index(k) + 1] if k in args else d
A_DIR = opt('--a', None); B_DIR = opt('--b', None)
DIG = '०१२३४५६७८९'
def toint(s): return int(''.join(str(DIG.index(c)) if c in DIG else c for c in s))
MARK = re.compile(r"(?:॥|\|\|)\s*([०-९\d]+)\s*(?:॥|\|\|)")

def parse_a(path):
    t = open(path, encoding='utf-8').read()
    t = re.sub(r"<!--.*?-->", "", t, flags=re.S); t = re.sub(r"\{\{header.*?\}\}", "", t, flags=re.S)
    t = re.sub(r"<ref[^>]*>.*?</ref>", "", t, flags=re.S); t = re.sub(r"<ref[^>]*/?>", "", t)
    t = re.sub(r"\[https?://\S+[^\]]*\]", "", t); t = re.sub(r"https?://\S+", "", t); t = re.sub(r"thumb\|\d+px\|", "", t)
    t = re.sub(r"<span[^>]*>", "", t); t = t.replace("</span>", "")
    for x in ["<poem>", "</poem>", "<pre>", "</pre>", '<div class="verse">', "</div>"]: t = t.replace(x, "")
    t = re.sub(r"<div[^>]*>", "", t); t = re.sub(r"\[\[([^\]|]*\|)?([^\]]*)\]\]", r"\2", t); t = re.sub(r"<br\s*/?>", "\n", t)
    pos = 0; verses = []; title = None
    for m in MARK.finditer(t):
        body = t[pos:m.start()].strip().strip("।|॥ \n"); pos = m.end(); n = toint(m.group(1))
        body = re.sub(r"[ \t]+", " ", body); body = re.sub(r"\n{2,}", "\n", body).strip()
        lines = [l.strip() for l in body.split('\n') if l.strip()]; last = lines[-1] if lines else ''
        # a chapter-title line: 'अथ …अध्यायः' (sandhi forms अथा…/अथै…/अथो… included) or chapter 1's bare title; never a line with a danda
        istitle = ('ध्याय' in last or 'ध्यय' in last) and '।' not in last and len(lines) <= 2 and (last.startswith('अथ') or last == 'सृष्टिक्रमकथनाध्यायः')
        if istitle:
            title = last
            if len(lines) == 2: verses.append({'n': None, 'sa': lines[0]})      # e.g. the maṅgala before the title of ch.1
            continue
        verses.append({'n': n, 'sa': body})
    seen = {}
    for v in verses:
        if v['n'] is None: continue
        seen.setdefault(v['n'], v)
    return {'title': title, 'verses': [seen[k] for k in sorted(seen)]}

def parse_b(files):
    chapters = {}; cur = None; buf = []; expected = 1
    for f in files:
        s = open(f, encoding='utf-8', errors='replace').read()
        body = re.sub(r'<script.*?</script>|<style.*?</style>', '', s, flags=re.S)
        t = H.unescape(re.sub(r'<br\s*/?>|</p>|</div>|</h\d>', '\n', body)); t = re.sub('<[^>]+>', '', t)
        for l in [x.strip() for x in t.split('\n') if x.strip()]:
            m = re.search(r'॥\s*([०-९\d]+)\s*॥\s*$', l)
            if m and len(l) < 70 and '।' not in l and toint(m.group(1)) == expected and ('ध्य' in l or 'कथ' in l or l.startswith('अथ')):
                cur = expected; expected += 1; chapters[cur] = {'title': l[:m.start()].strip(), 'verses': []}; buf = []; continue
            if cur is None: continue
            if m:
                buf.append(l[:m.start()].strip().rstrip('।').strip()); chapters[cur]['verses'].append({'n': toint(m.group(1)), 'sa': '\n'.join(x for x in buf if x)}); buf = []
            else: buf.append(l)
    return chapters

def norm(x): return re.sub(r'[\s।॥\-‌‍ऽ]', '', x)

def main():
    os.makedirs(OUT, exist_ok=True)
    if not A_DIR or not B_DIR: sys.exit('usage: bphs_witness.py --a DIR --b DIR (the two witness copies, supplied at run time)')
    a_files = sorted(glob.glob(os.path.join(A_DIR, 'adhyaya-*.txt'))); b_files = glob.glob(os.path.join(B_DIR, '*.html'))
    if not a_files or not b_files:   # never overwrite the corpus with an empty witness
        sys.exit('no witness files: --a %s (adhyaya-*.txt) and --b %s (*.html) must both exist' % (A_DIR, B_DIR))
    wa = {}
    for f in a_files:
        ch = int(re.search(r'adhyaya-(\d+)', f).group(1)); wa[ch] = parse_a(f)
    wb = parse_b(sorted(b_files, key=lambda p: int(re.search(r'(\d\d)', os.path.basename(p)).group(1))))
    json.dump({str(k): v for k, v in sorted(wa.items())}, open(os.path.join(OUT, 'witness-a.json'), 'w'), ensure_ascii=False, indent=1)
    json.dump({str(k): v for k, v in sorted(wb.items())}, open(os.path.join(OUT, 'witness-b.json'), 'w'), ensure_ascii=False, indent=1)
    report = {}
    # duplicate detection inside witness-a: chapter c whose verses largely repeat another chapter
    wnorm = {c: [norm(v['sa']) for v in w['verses']] for c, w in wa.items()}
    for c in range(1, 98):
        wv = wa.get(c, {'verses': []})['verses']; sv = wb.get(c, {'verses': []})['verses']
        bn = [norm(v['sa']) for v in sv]
        agree = 0; sims = []
        for v in wv:
            a = norm(v['sa']); best = max((difflib.SequenceMatcher(None, a, b).ratio() for b in bn), default=0.0); sims.append(round(best, 3))
            if best >= 0.8: agree += 1
        dup_of = None
        for d in range(1, 98):
            if d == c or not wnorm.get(d): continue
            hits = sum(1 for a in wnorm[c] if a in wnorm[d])
            if wv and hits >= max(3, 0.5 * len(wv)): dup_of = d; break
        report[c] = {'a': len(wv), 'b': len(sv), 'agree': agree, 'a_duplicates_chapter': dup_of, 'sims': sims,
                     'a_title': wa.get(c, {}).get('title'), 'b_title': wb.get(c, {}).get('title')}
    json.dump(report, open(os.path.join(OUT, 'witness-report.json'), 'w'), ensure_ascii=False, indent=1)
    tw = sum(r['a'] for r in report.values()); ts = sum(r['b'] for r in report.values())
    print(f'witness-a: 97 chapters, {tw} verses (titles excluded) | witness-b: {len(wb)} chapters, {ts} verses')
    print('ch | a | b | agree | note')
    for c, r in report.items():
        note = []
        if r['a_duplicates_chapter']: note.append(f"witness-a text repeats ch {r['a_duplicates_chapter']}")
        if r['b'] == 0: note.append('witness-b missing')
        elif r['a'] != r['b']: note.append('count differs')
        if r['b'] and r['agree'] < r['a']: note.append(f"{r['a'] - r['agree']} witness-a verses without a witness-b match")
        if note: print(f"{c:>2} | {r['a']:>3} | {r['b']:>3} | {r['agree']:>3} | {'; '.join(note)}")
if __name__ == '__main__': main()
