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
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D = os.path.join(ROOT, 'corpus', 'bphs')
wiki = json.load(open(os.path.join(D, 'witness-a.json'), encoding='utf-8'))
sd = json.load(open(os.path.join(D, 'witness-b.json'), encoding='utf-8'))
rep = json.load(open(os.path.join(D, 'witness-report.json'), encoding='utf-8'))
canon = {}; total = 0; from_sd = []
for c in range(1, 98):
    r = rep[str(c)]
    use_sd = bool(r['wiki_duplicates_chapter']) and r['agree'] == 0          # witness-a copy is another chapter's text
    if c == 25 and r['wiki'] > r['sd'] and r['agree'] == r['sd']: use_sd = True   # padded with ch.24 verses
    src = sd if use_sd else wiki
    if use_sd: from_sd.append(c)
    verses = [{'n': v['n'], 'sa': v['sa'].replace('\n', ' । ') if False else v['sa'], 'iast': dev2iast(v['sa']),
               'source': 'witness-b' if use_sd else 'witness-a'} for v in src[str(c)]['verses']]
    canon[str(c)] = {'title': (wiki[str(c)].get('title') or sd[str(c)].get('title')), 'source': 'witness-b' if use_sd else 'witness-a', 'verses': verses}
    total += len(verses)
json.dump({'built': '2026-09-21', 'rule': 'witness-a base; chapters whose witness-a copy repeats/pads another chapter taken from witness-b (two independent digital copies of a public-domain classical text)',
           'chapters_from_witness_b': from_sd, 'total_verses': total, 'chapters': canon},
          open(os.path.join(D, 'canon.json'), 'w'), ensure_ascii=False, indent=1)
print('canon: 97 chapters,', total, 'verses; chapters from witness-b:', from_sd)
print('per-chapter counts:', {c: len(canon[str(c)]['verses']) for c in range(1, 98)})
