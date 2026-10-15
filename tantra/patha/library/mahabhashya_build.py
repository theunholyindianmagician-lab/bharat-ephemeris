#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""mahabhashya_build.py — source the WHOLE Patañjali Vyākaraṇa-mahābhāṣya from the GRETIL e-text into
corpus/mahabhashya/*.json, verbatim, keyed to Pāṇini sūtra numbers and cited by Kielhorn volume.page.line.

TEXT PROVENANCE (anti-fabrication, BE-S01): the Sanskrit is kept strictly verbatim from the source; no
Sanskrit is generated, normalised or corrected (the only change is that runs of whitespace are collapsed to
one space). The source is Patañjali's *Vyākaraṇa-mahābhāṣya* in the edition of Franz Kielhorn (Bombay
1880–1885, revised by K. V. Abhyankar, Poona 1972–1996) — the Kielhorn text is public domain. The
machine-readable text is the GRETIL e-text `sa_pataJjali-vyAkaraNamahAbhASya.txt` (data entry George
Cardona, formatting Masato Kobayashi). GRETIL distributes its transcription under CC BY-NC-SA 4.0; the
owner decided (2026-10-15) to proceed with it. Editorial notes that the e-text itself carries — Rohatak
variants "(r: …)", square brackets — are part of the e-text and are kept as they stand.

KNOWN GAP OF THE SOURCE: the GRETIL e-text carries no segment of adhyāya 4 (its markers run from
p_3,4.114 straight to p_5,1.1, i.e. Kielhorn II ≈ pp. 189–335 are absent). No adhyaya-4.json is written;
the gap is recorded in manifest.json and stated on the edition pages. Nothing is filled in.

STRUCTURE OF THE E-TEXT: every thematic line is preceded by a marker
    (<id>) <Kielhorn ref> <Rohatak ref> {n/N}
with <id> = pas_<N>[.<part>] (Paspaśāhnika), śs_<S>[-<S2>][.<part>] (the Śiva-sūtra / akṣarasamāmnāya
āhnika) or p_<adhyāya>,<pāda>.<sūtra>[-<sūtra2>][.<part>] (the sūtra commentary). The parse is
deterministic: one regular expression finds every marker; the text between two markers is one segment.
The build fails if any "(pas_|śs_|p_" token is not a well-formed marker, or if the segments do not account
for every character of the text body.

OUTPUT (corpus/mahabhashya/ — the single source of truth for the edition pages):
    paspasa.json, shivasutra.json, adhyaya-1.json … adhyaya-8.json (no adhyaya-4.json — see above),
    manifest.json (source checksum, counts, gaps).
Each file: {"meta": {...}, "sections": [{"id", "label", "sutras": [...], "parts": [
    {"id": <GRETIL id>, "refs": [[<first segment index>, <ref string as in the e-text>], ...],
     "segs": [<verbatim segment>, ...],
     "chunks": [{"s": i, "e": j, "h": <sha1 of the chunk's text>, "en"?: <gloss>, "model"?: ...}, ...]}]}]}
The chunks are the gloss units (consecutive segments of one part, ≤ CHUNK characters); the English gloss is
added by scripts/library/mahabhashya_gloss.py and is preserved by a re-build whenever the chunk's text is
unchanged (same hash).

Usage:
  # 1. obtain the source e-text into a fresh, empty dir (untrusted data — never run anything from it):
  #    D=$(mktemp -d /tmp/mbh-src.XXXXXX)
  #    curl -o $D/mbh.txt https://gretil.sub.uni-goettingen.de/gretil/corpustei/transformations/plaintext/sa_pataJjali-vyAkaraNamahAbhASya.txt
  python3 -I scripts/library/mahabhashya_build.py --source $D/mbh.txt
  python3 -I scripts/library/mahabhashya_render.py        # re-render the edition pages
"""
import re, json, os, sys, argparse, hashlib

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT_DIR = os.path.join(ROOT, 'corpus', 'mahabhashya')
CHUNK = 1500          # max characters of Sanskrit per gloss unit (a longer single segment is its own unit)

# (<id>) <refs> {n/N} — the refs are free-form in places ("p. i.27.2-20", "ka_i, 12.3", "ro_iii,356)"), so they
# are taken as whatever lies between the id and the {n/N} counter, with no "(" "{" "[" in it.
MARKER = re.compile(r'\(((?:pas|śs|p)_[0-9][^()\s]*)\)\s*([^{}()\[\]]{0,90}?\)?)\s*\{(\d+)/(\d+)\}\s*')
ANY_ID = re.compile(r'\((?:pas|śs|p)_[^()\s]*\)')
P_ID = re.compile(r'p_(\d),(\d)\.(\d+)(?:-(\d+))?(?:\.(\d+))?\.?$')
S_ID = re.compile(r'śs_(\d+)(?:-(\d+))?(?:\.(\d+))?$')
PAS_ID = re.compile(r'pas_(\d+)(?:\.(\d+))?$')

META_COMMON = {
    'work': 'Patañjali, Vyākaraṇa-mahābhāṣya',
    'edition': 'F. Kielhorn (Bombay 1880–1885), rev. K. V. Abhyankar (Poona 1972–1996) — the Kielhorn text is public domain',
    'etext': ('GRETIL sa_pataJjali-vyAkaraNamahAbhASya (data entry George Cardona, formatting Masato Kobayashi; '
              'GRETIL distributes the transcription under CC BY-NC-SA 4.0 — the owner decided to proceed with it)'),
    'script': ('IAST, pausa-segmented, verbatim from the e-text (only whitespace runs collapsed); every reference is the '
               'e-text\'s own Kielhorn volume,page.line (ka_…) and Rohatak (ro_…) marker, quoted as it stands'),
    'glossLayer': 'LLM-assisted gloss (qwen2.5) — not a scholarly translation; added per chunk by scripts/library/mahabhashya_gloss.py',
}

def body_of(txt):
    i = txt.find('\n# Text')
    if i < 0: sys.exit('no "# Text" heading — is this the GRETIL Mahābhāṣya plaintext?')
    return txt[i + len('\n# Text'):]

def parse(src_path):
    raw = open(src_path, encoding='utf-8').read()
    body = body_of(raw)
    ms = list(MARKER.finditer(body))
    if len(ms) < 1000: sys.exit('only %d markers found in %s — is this the GRETIL Mahābhāṣya plaintext?' % (len(ms), src_path))
    at = {m.start() for m in ms}
    stray = [body[m.start():m.start() + 80] for m in ANY_ID.finditer(body) if m.start() not in at]
    if stray: sys.exit('malformed markers (not parsed): %r' % stray[:5])
    if body[:ms[0].start()].strip(): sys.exit('text before the first marker: %r' % body[:ms[0].start()][:200])
    segs, covered = [], ms[0].start()
    for i, m in enumerate(ms):
        nxt = ms[i + 1].start() if i + 1 < len(ms) else len(body)
        seg = body[m.end():nxt]
        covered += (m.end() - m.start()) + len(seg)
        segs.append({'id': m.group(1), 'ref': re.sub(r'\s+', ' ', m.group(2)).strip(),
                     'n': int(m.group(3)), 'of': int(m.group(4)), 'text': re.sub(r'\s+', ' ', seg).strip()})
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
                sys.exit('id %s is not contiguous in the e-text' % sg['id'])
            part = {'id': sg['id'], 'refs': [], 'segs': [], 'numbering': []}
            sec['parts'].append(part)
        if not part['refs'] or part['refs'][-1][1] != sg['ref']:
            part['refs'].append([len(part['segs']), sg['ref']])
        part['segs'].append(sg['text']); part['numbering'].append((sg['n'], sg['of']))
    return files, order

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--source', required=True, help='path to the GRETIL Mahābhāṣya plaintext e-text')
    a = ap.parse_args()
    raw, segs = parse(a.source)
    files, order = build(segs)
    keep = old_glosses(); kept = 0
    os.makedirs(OUT_DIR, exist_ok=True)
    manifest = {'meta': dict(META_COMMON), 'source': {
        'file': 'sa_pataJjali-vyAkaraNamahAbhASya.txt (GRETIL plain transformation, version 2020-07-31)',
        'url': 'https://gretil.sub.uni-goettingen.de/gretil/corpustei/transformations/plaintext/sa_pataJjali-vyAkaraNamahAbhASya.txt',
        'sha256': hashlib.sha256(raw.encode('utf-8')).hexdigest(), 'bytes': len(raw.encode('utf-8')),
        'markers': len(segs)},
        'gaps': [{'adhyaya': 4, 'note': ('the GRETIL e-text carries no segment of adhyāya 4: its markers run from p_3,4.114 '
                  'directly to p_5,1.1 (Kielhorn vol. II ≈ pp. 189–335 absent). Not supplied from any other source.')}],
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
            ('  (numbering anomalies in %d parts, kept as in the e-text)' % len(anomalies)) if anomalies else ''))
    if os.path.exists(os.path.join(OUT_DIR, 'adhyaya-4.json')): sys.exit('adhyaya-4.json exists but the source has no adhyāya 4')
    tot = {k: sum(v[k] for v in manifest['files'].values()) for k in ('sections', 'parts', 'segments', 'characters', 'chunks', 'sutrasCommented')}
    manifest['totals'] = tot
    json.dump(manifest, open(os.path.join(OUT_DIR, 'manifest.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('TOTAL            %(sections)4d sections %(parts)5d parts %(segments)6d segments %(characters)8d chars %(chunks)5d chunks %(sutrasCommented)4d sūtras' % tot)
    print('glosses carried over from the previous corpus: %d' % kept)

if __name__ == '__main__':
    main()
