#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""mahabhashya_build.py — build the WHOLE Patañjali Vyākaraṇa-mahābhāṣya into corpus/mahabhashya/*.json, verbatim,
keyed to Pāṇini sūtra numbers and cited by our own neutral locators.

TEXT (anti-fabrication, BE-S01): मूल संस्कृत पाठ (प्राचीन, सार्वजनिक धरोहर) — the ancient text; no third party's
rights are asserted over it. The Sanskrit is kept strictly verbatim from the source file supplied at run time; no
Sanskrit is generated, normalised or corrected (the only change is that runs of whitespace are collapsed to one
space). Variant readings that the source carries in the text — "(r: …)", square brackets — are kept as they stand.
The record is ours (Bharat Ephemeris · Pardeep Sehrawat): the source file's SHA-256 and size in manifest.json, our
locators, the chunk hashes.

TWO SOURCE SHAPES, both given at run time (the repository names no file, site or edition):
  --source <file>      a marker-structured plaintext of the whole bhāṣya: after a "# Text" heading, every line is
                       preceded by a marker  (<id>) <locator 1> <locator 2> {n/N}  with
                       <id> = pas_<N>[.<part>] (Paspaśāhnika), śs_<S>[-<S2>][.<part>] (the Śiva-sūtra āhnika) or
                       p_<adhyāya>,<pāda>.<sūtra>[-<sūtra2>][.<part>] (the sūtra commentary). The parse is
                       deterministic: one regular expression finds every marker; the text between two markers is one
                       segment. The build fails if any "(pas_|śs_|p_" token is not a well-formed marker, or if the
                       segments do not account for every character of the text body. The two locators (volume,
                       page.line and volume, page) keep their numbers and are relabelled neutrally: pr_… (पृ.) and
                       pr2_… (पृ.²) — see neutral_ref().
  --sutra-json <file> --adhyaya N
                       a per-sūtra JSON object {"<a><p><sss>": "<bhāṣya on that sūtra, Devanāgarī>"} for one
                       adhyāya (used for adhyāya 4, which the marker plaintext lacks; see build_sutra_json below).
                       A later full re-build keeps it (manifest "supplements").

OUTPUT (corpus/mahabhashya/ — the single source of truth for the edition pages):
    paspasa.json, shivasutra.json, adhyaya-1.json … adhyaya-8.json, manifest.json (source checksums, counts).
Each file: {"meta": {...}, "sections": [{"id", "label", "sutras": [...], "parts": [
    {"id": <marker id>, "refs": [[<first segment index>, <our locator string>], ...],
     "segs": [<verbatim segment>, ...], "uncertain"?: [[<segment index>, <why>], ...],
     "chunks": [{"s": i, "e": j, "h": <sha1 of the chunk's text>, "en"?: <gloss>, "model"?: ...}, ...]}]}]}
The chunks are the gloss units (consecutive segments of one part, ≤ CHUNK characters); the English gloss is
added by scripts/library/mahabhashya_gloss.py and is preserved by a re-build whenever the chunk's text is
unchanged (same hash).

Usage (a downloaded source is untrusted data: keep it in a fresh, empty directory and never run anything from it):
  python3 -I scripts/library/mahabhashya_build.py --source <marker plaintext>
  python3 -I scripts/library/mahabhashya_build.py --sutra-json <per-sūtra json> --adhyaya 4 [--sutra-list <sūtra list json>]
  python3 scripts/library/sync_library.py                  # re-render the edition pages, dataset and card
"""
import re, json, os, sys, argparse, hashlib

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT_DIR = os.path.join(ROOT, 'corpus', 'mahabhashya')
CHUNK = 1500          # max characters of Sanskrit per gloss unit (a longer single segment is its own unit)

# (<id>) <refs> {n/N} — the refs are free-form in places (an abbreviated or unprefixed page, a stray ")"), so they
# are taken as whatever lies between the id and the {n/N} counter, with no "(" "{" "[" in it.
MARKER = re.compile(r'\(((?:pas|śs|p)_[0-9][^()\s]*)\)\s*([^{}()\[\]]{0,90}?\)?)\s*\{(\d+)/(\d+)\}\s*')
ANY_ID = re.compile(r'\((?:pas|śs|p)_[^()\s]*\)')
P_ID = re.compile(r'p_(\d),(\d)\.(\d+)(?:-(\d+))?(?:\.(\d+))?\.?$')
S_ID = re.compile(r'śs_(\d+)(?:-(\d+))?(?:\.(\d+))?$')
PAS_ID = re.compile(r'pas_(\d+)(?:\.(\d+))?$')

META_COMMON = {
    'work': 'Patañjali, Vyākaraṇa-mahābhāṣya',
    'text': 'मूल संस्कृत पाठ (प्राचीन, सार्वजनिक धरोहर) — the ancient text; no third party\'s rights are asserted over it',
    'record': ('Bharat Ephemeris · Pardeep Sehrawat — our record: the source file\'s SHA-256 and size (manifest.json), '
               'our locators, the chunk hashes'),
    'script': ('IAST, pausa-segmented, verbatim from the source file (only whitespace runs collapsed); every locator keeps the '
               'numbers the source gives under our neutral labels pr_<vol>,<page>.<line> (पृ.) and pr2_<vol>,<page> (पृ.²)'),
    'glossLayer': 'LLM-assisted gloss (qwen2.5) — not a scholarly translation; added per chunk by scripts/library/mahabhashya_gloss.py',
}

def neutral_ref(r):
    """The source's two locator series keep their numbers under our neutral prefixes: pr_ (पृ.) and pr2_ (पृ.²)."""
    r = re.sub(r'\bka_', 'pr_', r); r = re.sub(r'\bro_', 'pr2_', r)
    r = re.sub(r'^p\.\s*', 'pr_', r)                        # an abbreviated first locator
    r = re.sub(r'\br\s', 'pr2_ ', r); r = re.sub(r'\br([ivx]+)\.', r'pr2_\1.', r)   # abbreviated second locators
    return r

def neutral_embedded(t):
    """A few malformed markers survive inside the text as data; their locator prefixes are relabelled the same way."""
    return re.sub(r'\bro_(?=[ivx0-9])', 'pr2_', re.sub(r'\bka_(?=[ivx0-9])', 'pr_', t))

def body_of(txt):
    i = txt.find('\n# Text')
    if i < 0: sys.exit('no "# Text" heading — is this the marker-structured Mahābhāṣya plaintext?')
    return txt[i + len('\n# Text'):]

def parse(src_path):
    raw = open(src_path, encoding='utf-8').read()
    body = body_of(raw)
    ms = list(MARKER.finditer(body))
    if len(ms) < 1000: sys.exit('only %d markers found in %s — is this the marker-structured Mahābhāṣya plaintext?' % (len(ms), src_path))
    at = {m.start() for m in ms}
    stray = [body[m.start():m.start() + 80] for m in ANY_ID.finditer(body) if m.start() not in at]
    if stray: sys.exit('malformed markers (not parsed): %r' % stray[:5])
    if body[:ms[0].start()].strip(): sys.exit('text before the first marker: %r' % body[:ms[0].start()][:200])
    segs, covered = [], ms[0].start()
    for i, m in enumerate(ms):
        nxt = ms[i + 1].start() if i + 1 < len(ms) else len(body)
        seg = body[m.end():nxt]
        covered += (m.end() - m.start()) + len(seg)
        segs.append({'id': m.group(1), 'ref': neutral_ref(re.sub(r'\s+', ' ', m.group(2)).strip()),
                     'n': int(m.group(3)), 'of': int(m.group(4)), 'text': neutral_embedded(re.sub(r'\s+', ' ', seg).strip())})
    if covered != len(body): sys.exit('segments do not cover the text body (%d of %d chars)' % (covered, len(body)))
    return raw, segs

def chunks_of(texts):
    out, s, size = [], 0, 0
    for i, t in enumerate(texts):
        if i > s and size + len(t) + 1 > CHUNK:
            out.append((s, i)); s, size = i, 0
        size += len(t) + 1
    out.append((s, len(texts)))
    return [{'s': a, 'e': b, 'h': chash(texts[a:b])} for a, b in out]

def chash(texts):
    return hashlib.sha1(' '.join(texts).encode('utf-8')).hexdigest()[:12]

def classify(pid):
    """-> (file key, section id, section label, sūtra numbers [(a,p,s)] or None)"""
    m = PAS_ID.match(pid)
    if m: return 'paspasa', 'pas_%s' % m.group(1), 'Paspaśāhnika %s' % m.group(1), None
    m = S_ID.match(pid)
    if m:
        a, b = int(m.group(1)), int(m.group(2) or m.group(1))
        lab = 'Śiva-sūtra %d' % a if a == b else 'Śiva-sūtras %d–%d' % (a, b)
        return 'shivasutra', 'ss_%d' % a if a == b else 'ss_%d-%d' % (a, b), lab, None
    m = P_ID.match(pid)
    if m:
        A, P, s1 = int(m.group(1)), int(m.group(2)), int(m.group(3)); s2 = int(m.group(4) or s1)
        sid = '%d.%d.%d' % (A, P, s1) + ('-%d' % s2 if s2 != s1 else '')
        return 'adhyaya-%d' % A, sid, 'Pāṇini ' + sid.replace('-', '–'), [(A, P, s) for s in range(s1, s2 + 1)]
    sys.exit('unclassifiable id %r' % pid)

def old_glosses():
    """chunk hash -> gloss record, from the corpus already on disk (so a re-build never drops a gloss)."""
    keep = {}
    if not os.path.isdir(OUT_DIR): return keep
    for f in os.listdir(OUT_DIR):
        if not f.endswith('.json') or f == 'manifest.json': continue
        try: D = json.load(open(os.path.join(OUT_DIR, f), encoding='utf-8'))
        except Exception: continue
        for sec in D.get('sections', []):
            for part in sec.get('parts', []):
                for c in part.get('chunks', []):
                    if c.get('en'): keep[(part['id'], c['h'])] = {k: c[k] for k in ('en', 'model', 'date') if k in c}
    return keep

def build(segs):
    files, order = {}, []
    for sg in segs:
        fkey, sid, lab, sutras = classify(sg['id'])
        F = files.get(fkey)
        if F is None:
            F = files[fkey] = {'sections': [], 'idx': {}}; order.append(fkey)
        sec = F['idx'].get(sid)
        if sec is None:
            sec = F['idx'][sid] = {'id': sid, 'label': lab, 'parts': []}
            if sutras: sec['sutras'] = ['%d.%d.%d' % t for t in sutras]; sec['pada'] = sutras[0][1]
            F['sections'].append(sec)
        part = sec['parts'][-1] if sec['parts'] and sec['parts'][-1]['id'] == sg['id'] else None
        if part is None:
            if any(p['id'] == sg['id'] for s2 in F['sections'] for p in s2['parts']):
                sys.exit('id %s is not contiguous in the source' % sg['id'])
            part = {'id': sg['id'], 'refs': [], 'segs': [], 'numbering': []}
            sec['parts'].append(part)
        if not part['refs'] or part['refs'][-1][1] != sg['ref']:
            part['refs'].append([len(part['segs']), sg['ref']])
        part['segs'].append(sg['text']); part['numbering'].append((sg['n'], sg['of']))
    return files, order

# ── a per-sūtra source (JSON object {"<a><p><sss>": "<bhāṣya on that sūtra, Devanāgarī>", ...}) for one adhyāya ──────────
# Used for an adhyāya the main source lacks. The text is kept as the source gives it (Devanāgarī, saṃhitā, with the
# source's own structural headings in parentheses — "(आक्षेपभाष्यम्)", "(5094 प्रयोजनवार्तिकम्॥ 1 ॥)" — and its running
# section number "(1275)"), with exactly two deterministic, counted encoding repairs that are validated against the
# adhyāyas both sources share: "ञ्ञ" → "ञ" (the source doubles every ñ) and the legacy i-mātrā order "Cि्C…" → "C्C…ि".
# Nothing else is changed. A segment that still carries a visible data-entry fault is flagged "पाठ अनिश्चित" in our
# record (part["uncertain"]) and on the page — it is kept, never guessed at.
DEVC = '[क-हक़-य़]'
I_REORDER = re.compile('(%s)ि्((?:%s्)*%s)' % (DEVC, DEVC, DEVC))
MATRA = '\u093E-\u094C\u0962\u0963'
MALFORMED = re.compile('[%s]्|्[%s]|[%s][%s]|््' % (MATRA, MATRA, MATRA, MATRA))
SEG_MAX = 1200

def repair(t):
    n1 = t.count('ञ्ञ'); t = t.replace('ञ्ञ', 'ञ')
    t, n2 = I_REORDER.subn(lambda m: m.group(1) + '्' + m.group(2) + 'ि', t)
    return t, n1, n2

def uncertain_why(seg):
    why = []
    if re.search(r'[A-Za-z]', seg): why.append('Latin letters in the Sanskrit')
    if '?B' in seg or 'ढ़द्य;' in seg: why.append('garbled characters')
    if '(ः' in seg: why.append('a heading begins with a stray visarga')
    if seg.count('(') != seg.count(')'): why.append('unbalanced parentheses — a heading may run into the text')
    if MALFORMED.search(seg): why.append('malformed Devanāgarī sequence')
    return '; '.join(why)

def segment_dev(t):
    """Split at the source's own headings: a new segment starts at a "(" once the current one holds text beyond headings;
    a segment longer than SEG_MAX is further cut after a daṇḍa. Every non-space character is kept, in order."""
    cuts = [0]
    for m in re.finditer(r'\(', t):
        cur = t[cuts[-1]:m.start()]
        if re.sub(r'\[\[[^\]]*\]\]|\([^()]*\)|[\s\-–—]', '', cur): cuts.append(m.start())
    pieces = [t[a:b].strip() for a, b in zip(cuts, cuts[1:] + [len(t)])]
    out = []
    for p in pieces:
        while len(p) > SEG_MAX:
            k = max(p.rfind('॥ ', 0, SEG_MAX), p.rfind('। ', 0, SEG_MAX))
            if k < SEG_MAX // 3: k = p.rfind(' ', 0, SEG_MAX)
            out.append(p[:k + 1].strip()); p = p[k + 1:].strip()
        if p: out.append(p)
    return out

def build_sutra_json(path, A, sutra_list=None):
    raw = open(path, encoding='utf-8').read()
    try: src = json.loads(raw)
    except ValueError: sys.exit('%s is not a JSON object of per-sūtra texts' % path)
    if not isinstance(src, dict): sys.exit('%s is not a JSON object of per-sūtra texts' % path)
    sut_text = {}
    if sutra_list:
        L = json.load(open(sutra_list, encoding='utf-8')); L = L.get('data', L) if isinstance(L, dict) else L
        sut_text = {r['i']: r['s'] for r in L if isinstance(r, dict) and 'i' in r and 's' in r}
    keys = sorted(k for k in src if re.fullmatch(r'%d[1-4]\d{3}' % A, k) and isinstance(src[k], str) and src[k].strip())
    if len(keys) < 100: sys.exit('only %d non-empty adhyāya-%d entries in %s' % (len(keys), A, path))
    keep = old_glosses(); kept = 0
    sections = []; R1 = R2 = 0; unc = []; pratika_bad = []
    for k in keys:
        P, S = int(k[1]), int(k[2:])
        t = re.sub(r'\s+', ' ', src[k]).strip()
        t, n1, n2 = repair(t); R1 += n1; R2 += n2
        if k in sut_text:
            st, _, _ = repair(re.sub(r'\s+', '', sut_text[k]))
            if not re.sub(r'\s+', '', t).startswith(st): pratika_bad.append('%d.%d.%d' % (A, P, S))
        segs = segment_dev(t)
        if re.sub(r'\s', '', ''.join(segs)) != re.sub(r'\s', '', t): sys.exit('segmentation lost text in %s' % k)
        num = re.match(r'[^()]*\((\d+)\)', t) or re.match(r'(\d+)\s', t)
        ref = ('क्र. %s' % num.group(1)) if num else 'सू. %d.%d.%d' % (A, P, S)
        pid = 'p_%d,%d.%d' % (A, P, S)
        part = {'id': pid, 'refs': [[0, ref]], 'segs': segs}
        u = [[i, w] for i, s in enumerate(segs) for w in [uncertain_why(s)] if w]
        if u: part['uncertain'] = u; unc += [(pid, i, w) for i, w in u]
        part['chunks'] = chunks_of(segs)
        for c in part['chunks']:
            g = keep.get((pid, c['h']))
            if g: c.update(g); kept += 1
        sid = '%d.%d.%d' % (A, P, S)
        sections.append({'id': sid, 'label': 'Pāṇini ' + sid, 'parts': [part], 'sutras': [sid], 'pada': P})
    parts = [p for s in sections for p in s['parts']]
    meta = dict(META_COMMON)
    meta.update({'script': A4_SCRIPT, 'unit': 'Adhyāya %d — the bhāṣya on Pāṇini %d.1–%d.4' % (A, A, A), 'unitSa': 'अध्यायः %d' % A,
                 'sections': len(sections), 'parts': len(parts), 'segments': sum(len(p['segs']) for p in parts),
                 'characters': sum(len(x) for p in parts for x in p['segs']), 'chunks': sum(len(p['chunks']) for p in parts),
                 'sutrasCommented': len(sections), 'numberingAnomalies': [],
                 'source': {'sha256': hashlib.sha256(raw.encode('utf-8')).hexdigest(), 'bytes': len(raw.encode('utf-8')),
                            'entries': len(keys)},
                 'encodingRepairs': {'ञ्ञ → ञ': R1, 'Cि्C… → C्C…ि': R2},
                 'uncertainSegments': len(unc), 'pratikaDiffersFromSutrapatha': pratika_bad,
                 'padas': {str(p): sum(1 for s in sections if s['pada'] == p) for p in (1, 2, 3, 4)}})
    out = {'meta': meta, 'sections': sections}
    fkey = 'adhyaya-%d' % A; p = os.path.join(OUT_DIR, fkey + '.json'); tmp = p + '.tmp'
    json.dump(out, open(tmp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); os.replace(tmp, p)
    mp = os.path.join(OUT_DIR, 'manifest.json'); man = json.load(open(mp, encoding='utf-8'))
    man['files'][fkey + '.json'] = {k: meta[k] for k in ('unit', 'sections', 'parts', 'segments', 'characters', 'chunks', 'sutrasCommented')}
    man['files'] = dict(sorted(man['files'].items(), key=lambda kv: FILE_ORDER.index(kv[0][:-5])))
    man.setdefault('supplements', {})[fkey + '.json'] = {'sha256': meta['source']['sha256'], 'bytes': meta['source']['bytes'],
        'entries': len(keys), 'encodingRepairs': meta['encodingRepairs'], 'uncertainSegments': len(unc)}
    man['gaps'] = [g for g in man.get('gaps', []) if g.get('adhyaya') != A]
    man['totals'] = {k: sum(v[k] for v in man['files'].values()) for k in ('sections', 'parts', 'segments', 'characters', 'chunks', 'sutrasCommented')}
    json.dump(man, open(mp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('%s: %d sections (%s), %d segments, %d chars, %d chunks; repairs ञ्ञ→ञ %d, i-mātrā %d; uncertain segments %d; '
          'pratīka mismatches %d; glosses kept %d' % (fkey, len(sections), meta['padas'], meta['segments'], meta['characters'],
                                                       meta['chunks'], R1, R2, len(unc), len(pratika_bad), kept))
    for pid, i, w in unc: print('  पाठ अनिश्चित %s seg %d: %s' % (pid, i, w))
    if pratika_bad: print('  the bhāṣya\'s pratīka differs from the sūtrapāṭha (kept as the bhāṣya reads it):', ', '.join(pratika_bad))

FILE_ORDER = ['paspasa', 'shivasutra'] + ['adhyaya-%d' % i for i in range(1, 9)]
A4_SCRIPT = ('Devanāgarī, saṃhitā as the source gives it (with its own structural headings in parentheses and its running section '
             'number), whitespace runs collapsed and two counted encoding repairs (see meta.encodingRepairs); segments flagged in '
             'part.uncertain are kept and marked पाठ अनिश्चित')

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--source', help='path to the marker-structured plaintext (adhyāyas 1–3, 5–8 + the two āhnikas)')
    ap.add_argument('--sutra-json', help='path to a per-sūtra JSON source for one adhyāya (with --adhyaya)')
    ap.add_argument('--adhyaya', type=int, default=4)
    ap.add_argument('--sutra-list', help='optional per-sūtra list ({"data":[{"i","s"}]}) to check each pratīka')
    a = ap.parse_args()
    if a.sutra_json: build_sutra_json(a.sutra_json, a.adhyaya, a.sutra_list); return
    if not a.source: ap.error('--source or --sutra-json is required')
    raw, segs = parse(a.source)
    files, order = build(segs)
    keep = old_glosses(); kept = 0
    os.makedirs(OUT_DIR, exist_ok=True)
    manifest = {'meta': dict(META_COMMON), 'source': {
        'shape': 'marker-structured plaintext (adhyāyas 1–3, 5–8 and the two āhnikas)',
        'sha256': hashlib.sha256(raw.encode('utf-8')).hexdigest(), 'bytes': len(raw.encode('utf-8')),
        'markers': len(segs)},
        'gaps': [{'adhyaya': 4, 'note': ('the marker plaintext carries no segment of adhyāya 4 (its markers run from p_3,4.114 '
                  'directly to p_5,1.1); it is built from the per-sūtra source (--sutra-json) when supplied.')}],
        'files': {}}
    TITLES = {'paspasa': ('पस्पशाह्निकम्', 'Paspaśāhnika — the introductory āhnika'),
              'shivasutra': ('अक्षरसमाम्नायाह्निकम्', 'The Śiva-sūtra (akṣarasamāmnāya) āhnika')}
    for fkey in order:
        F = files[fkey]
        nseg = nchar = nchunk = 0; anomalies = []
        for sec in F['sections']:
            for part in sec['parts']:
                num = part.pop('numbering')
                if [n for n, _ in num] != list(range(1, len(num) + 1)) or any(of != len(num) for _, of in num):
                    anomalies.append(part['id'])
                part['chunks'] = chunks_of(part['segs'])
                for c in part['chunks']:
                    g = keep.get((part['id'], c['h']))
                    if g: c.update(g); kept += 1
                nseg += len(part['segs']); nchar += sum(len(t) for t in part['segs']); nchunk += len(part['chunks'])
        sutras = sorted({s for sec in F['sections'] for s in sec.get('sutras', [])}, key=lambda x: tuple(map(int, x.split('.'))))
        if fkey.startswith('adhyaya-'):
            A = int(fkey.split('-')[1]); title = ('अध्यायः %d' % A, 'Adhyāya %d — the bhāṣya on Pāṇini %d.1–%d.4' % (A, A, A))
        else: title = TITLES[fkey]
        meta = dict(META_COMMON)
        meta.update({'unit': title[1], 'unitSa': title[0], 'sections': len(F['sections']),
                     'parts': sum(len(s['parts']) for s in F['sections']), 'segments': nseg, 'characters': nchar,
                     'chunks': nchunk, 'sutrasCommented': len(sutras),
                     'numberingAnomalies': anomalies})
        if fkey.startswith('adhyaya-'):
            meta['padas'] = {str(p): sum(1 for s in F['sections'] if s['pada'] == p) for p in (1, 2, 3, 4)}
        out = {'meta': meta, 'sections': F['sections']}
        path = os.path.join(OUT_DIR, fkey + '.json')
        tmp = path + '.tmp'
        json.dump(out, open(tmp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        os.replace(tmp, path)
        manifest['files'][fkey + '.json'] = {k: meta[k] for k in ('unit', 'sections', 'parts', 'segments', 'characters', 'chunks', 'sutrasCommented')}
        print('%-16s %4d sections %5d parts %6d segments %8d chars %5d chunks %4d sūtras%s' % (
            fkey, meta['sections'], meta['parts'], nseg, nchar, nchunk, len(sutras),
            ('  (numbering anomalies in %d parts, kept as in the source)' % len(anomalies)) if anomalies else ''))
    old_man = {}
    try: old_man = json.load(open(os.path.join(OUT_DIR, 'manifest.json'), encoding='utf-8'))
    except (OSError, ValueError): pass
    for f, sup in (old_man.get('supplements') or {}).items():     # an adhyāya built from a per-sūtra source is kept as it is
        if f[:-5] in files or not os.path.exists(os.path.join(OUT_DIR, f)): continue
        manifest['files'][f] = old_man['files'][f]; manifest.setdefault('supplements', {})[f] = sup
        manifest['gaps'] = [g for g in manifest['gaps'] if 'adhyaya-%d.json' % g.get('adhyaya') != f]
    manifest['files'] = dict(sorted(manifest['files'].items(), key=lambda kv: FILE_ORDER.index(kv[0][:-5])))
    tot = {k: sum(v[k] for v in manifest['files'].values()) for k in ('sections', 'parts', 'segments', 'characters', 'chunks', 'sutrasCommented')}
    manifest['totals'] = tot
    json.dump(manifest, open(os.path.join(OUT_DIR, 'manifest.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('TOTAL            %(sections)4d sections %(parts)5d parts %(segments)6d segments %(characters)8d chars %(chunks)5d chunks %(sutrasCommented)4d sūtras' % tot)
    print('glosses carried over from the previous corpus: %d' % kept)

if __name__ == '__main__':
    main()
