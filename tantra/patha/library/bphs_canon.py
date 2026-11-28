#!/usr/bin/env python3
"""bphs_canon.py — build corpus/bphs/canon.json: the verse text this edition is pinned to.

The text is an ancient public-domain classical work (Bṛhat Parāśara Horā Śāstra); no third party owns the
verses. Two independent digital copies are corroborated for quality (see corpus/bphs/witness-report.json):
witness-a is the base text; a chapter whose witness-a copy repeats another chapter's verses
(16, 18, 20, 22, 23, 35) or is padded with another chapter's verses (25) is taken from witness-b instead.
Chapter-title lines are never verses. Each verse records which digital witness it was matched against.
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from iast import dev2iast
REPO_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
D = os.path.join(REPO_ROOT, 'yantra', 'patha', 'corpus', 'bphs')
wa = json.load(open(os.path.join(D, 'witness-a.json'), encoding='utf-8'))
wb = json.load(open(os.path.join(D, 'witness-b.json'), encoding='utf-8'))
rep = json.load(open(os.path.join(D, 'witness-report.json'), encoding='utf-8'))
DEVA_DIG_MAP = str.maketrans('\u0966\u0967\u0968\u0969\u096a\u096b\u096c\u096d\u096e\u096f', '0123456789')
canon = {}; total = 0; from_b = []
for c in range(1, 98):
    r = rep[str(c)]
    use_b = bool(r['a_duplicates_chapter']) and r['agree'] == 0          # witness-a copy is another chapter's text
    if c == 25 and r['a'] > r['b'] and r['agree'] == r['b']: use_b = True   # padded with ch.24 verses
    if 61 <= c <= 70: use_b = True                                          # witness-a Ch. 61..70 has transliteration garbling & unstripped chapter titles
    src = wb if use_b else wa
    if use_b: from_b.append(c)
    verses = []
    for v in src[str(c)]['verses']:
        sa_clean = v['sa'].translate(DEVA_DIG_MAP)
        verses.append({'n': v['n'], 'sa': sa_clean, 'iast': dev2iast(sa_clean),
                       'source': 'witness-b' if use_b else 'witness-a'})
    canon[str(c)] = {'title': (wa[str(c)].get('title') or wb[str(c)].get('title')), 'source': 'witness-b' if use_b else 'witness-a', 'verses': verses}
    total += len(verses)
json.dump({'built': '2026-09-21', 'rule': 'witness-a base; chapters whose witness-a copy repeats/pads another chapter or suffered Ch. 61..70 garbling taken from witness-b (two independent digital copies of a public-domain classical text)',
           'chapters_from_witness_b': from_b, 'total_verses': total, 'chapters': canon},
          open(os.path.join(D, 'canon.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('canon: 97 chapters,', total, 'verses; chapters from witness-b:', from_b)
print('per-chapter counts:', {c: len(canon[str(c)]['verses']) for c in range(1, 98)})
