#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""mahabhashya_build.py — source and stage the Patañjali Mahābhāṣya Paspaśāhnika from a
public-domain e-text, for the Mahābhāṣya edition (editions/mahabhashya-full-edition.html).

TEXT PROVENANCE (anti-fabrication, BE-S01): the Sanskrit is kept strictly verbatim from the
source; no Sanskrit is generated. The source is Patañjali's *Vyākaraṇa-mahābhāṣya* in the
edition of Franz Kielhorn (Bombay 1880–1885, revised by K. V. Abhyankar) — an old
public-domain edition. The machine-readable text is the GRETIL e-text
`sa_pataJjali-vyAkaraNamahAbhASya.txt` (data entry George Cardona; GRETIL distributes its
transcription under CC BY-NC-SA 4.0 — that licence is the transcriber's, over the digital
file; the underlying Kielhorn text is public domain). Only the public-domain Sanskrit of the
Paspaśāhnika is extracted here, cited by Kielhorn volume.page.line.

TRANSLATION/GLOSS LAYER: the per-section English gloss is produced by a LOCAL language model
(ollama `qwen2.5:14b`, literal-rendering prompt, temperature 0.1). It is labelled in the
edition as "LLM-assisted gloss — not a scholarly translation" and must be read as such.

Usage:
  # 1. obtain the source e-text into an isolated dir (untrusted data):
  #    curl -o /tmp/mbh-src/mbh.txt \
  #      https://gretil.sub.uni-goettingen.de/gretil/corpustei/transformations/plaintext/sa_pataJjali-vyAkaraNamahAbhASya.txt
  python3 scripts/library/mahabhashya_build.py --source /tmp/mbh-src/mbh.txt [--no-gloss]
  #    writes corpus/mahabhashya/paspasa.json (verbatim IAST + Kielhorn refs + LLM gloss)

The emitted JSON is the single source of truth for the sourced Paspaśāhnika sections that
the edition renders. Re-run to refresh or to extend to further āhnikas (see ADHYAYA notes).
"""
import re, json, os, sys, argparse, urllib.request, time

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT_DIR = os.path.join(ROOT, 'corpus', 'mahabhashya')
OUT = os.path.join(OUT_DIR, 'paspasa.json')
OLLAMA = 'http://127.0.0.1:11434/api/generate'
MODEL = 'qwen2.5:14b'

# A GRETIL Paspaśāhnika segment marker: (pas_N) or (pas_N.M), then the Kielhorn/Rohatak refs and {k/m}.
# The Paspaśāhnika ends where the sūtra commentary begins — the first (p_<adh>,<p>.<p>.<s>) marker.
MARKER = re.compile(r'\((pas_\d+(?:\.\d+)?)\)\s+(ka_[ivxlcdm]+,[0-9.\-]+)\s+(ro_[ivxlcdm]+,[0-9.\-]+)\s+\{(\d+)/(\d+)\}\s*')
# The Paspaśāhnika ends at the first section marker that is NOT a (pas_…): the Akṣarasamāmnāya
# āhnika (śs_… Śiva-sūtras) or the first sūtra commentary (p_<adh>,…).
PADA_MARKER = re.compile(r'\((?:śs|p)_[0-9ivx]')

def parse_paspasa(src_path):
    txt = open(src_path, encoding='utf-8').read()
    end = PADA_MARKER.search(txt)
    if end:                                   # cut the file at the start of the A1.1.1 commentary
        txt = txt[:end.start()]
    marks = [(m.start(), m.end(), m.group(1), m.group(2)) for m in MARKER.finditer(txt)]
    if not marks:
        sys.exit('no (pas_N) markers found in %s — is this the GRETIL Mahābhāṣya plaintext?' % src_path)
    # group segments by integer section number (pas_4.1..4.13 → section 4), in document order
    groups = {}
    for i, (st, en, pas, ka) in enumerate(marks):
        nxt = marks[i + 1][0] if i + 1 < len(marks) else len(txt)
        seg = re.sub(r'\s+', ' ', txt[en:nxt].strip())
        n = int(pas.split('_')[1].split('.')[0])
        g = groups.setdefault(n, {'kielhorn': ka, 'segs': []})
        g['segs'].append(seg)
    out = []
    for n in sorted(groups):
        out.append({'id': 'pas_%d' % n, 'kielhorn': groups[n]['kielhorn'],
                    'iast': ' '.join(groups[n]['segs']).strip()})
    return out

def gloss(text):
    prompt = ("Give a plain, literal English rendering of ONLY what this passage of Patañjali's "
              "Mahābhāṣya (Sanskrit grammatical prose, IAST, dialogue style) says. Add nothing not in "
              "the text: no commentary, no citations, no invented facts, no section numbers. Render the "
              "dialogue faithfully. 3-6 sentences.\n\nPassage:\n" + text)
    body = json.dumps({'model': MODEL, 'prompt': prompt, 'stream': False,
                       'options': {'temperature': 0.1, 'num_predict': 400}}).encode()
    req = urllib.request.Request(OLLAMA, data=body, headers={'Content-Type': 'application/json'})
    return json.load(urllib.request.urlopen(req, timeout=600))['response'].strip()

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--source', required=True, help='path to the GRETIL Mahābhāṣya plaintext e-text')
    ap.add_argument('--no-gloss', action='store_true', help='skip the local-LLM gloss step (Sanskrit only)')
    a = ap.parse_args()
    secs = parse_paspasa(a.source)
    if not a.no_gloss:
        t0 = time.time()
        for s in secs:
            s['gloss'] = gloss(s['iast'])
            s['glossModel'] = MODEL
            print('%s  (%.0fs)' % (s['id'], time.time() - t0))
    os.makedirs(OUT_DIR, exist_ok=True)
    meta = {'work': 'Patañjali Vyākaraṇa-mahābhāṣya, Paspaśāhnika (introductory āhnika)',
            'edition': 'Kielhorn (Bombay 1880–1885), rev. Abhyankar — public domain',
            'etext': 'GRETIL sa_pataJjali-vyAkaraNamahAbhASya (data entry George Cardona)',
            'script': 'IAST, pausa-segmented, verbatim; references are Kielhorn volume.page.line',
            'glossLayer': 'per-section English gloss by local LLM %s — not a scholarly translation' % MODEL,
            'sections': len(secs)}
    json.dump({'meta': meta, 'sections': secs}, open(OUT, 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)
    print('wrote %s (%d Paspaśāhnika sections)' % (OUT, len(secs)))

if __name__ == '__main__':
    main()
