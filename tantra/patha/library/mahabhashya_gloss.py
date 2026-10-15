#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""mahabhashya_gloss.py — the resumable English gloss job for the Mahābhāṣya corpus (corpus/mahabhashya/*.json).

For every gloss unit (chunk) that has no English yet, ask the LOCAL model (ollama qwen2.5:14b, temperature 0.1,
plain literal-rendering prompt) for an English rendering, reject meta-commentary, and checkpoint: the chunk's gloss
is written into its corpus JSON (atomic replace) and the edition pages are re-rendered right after every chunk, so
the corpus, the pages and `sync_library.py --check` stay consistent at every moment. Safe to stop and re-run at any
time: it only ever fills chunks that are still empty, and a chunk whose Sanskrit changed (hash mismatch) is skipped.

The gloss is labelled everywhere as "LLM-assisted gloss (qwen2.5) — not a scholarly translation". The Sanskrit is
never touched by this script.

  nohup python3 -I scripts/library/mahabhashya_gloss.py > /tmp/mahabhashya-gloss.log 2>&1 &
  python3 -I scripts/library/mahabhashya_gloss.py --status        # glossed / total, per file
  python3 -I scripts/library/mahabhashya_gloss.py --limit 5       # gloss at most 5 chunks, then stop
Order: paspasa, shivasutra, adhyaya-1 … adhyaya-8. A lock file (/tmp/mahabhashya-gloss.lock, holding the PID)
prevents two jobs from running at once.
"""
import json, os, re, sys, time, argparse, urllib.request, datetime, subprocess, hashlib

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D = os.path.join(ROOT, 'corpus', 'mahabhashya')
LOCK = '/tmp/mahabhashya-gloss.lock'
OLLAMA = 'http://127.0.0.1:11434/api/generate'
MODEL = 'qwen2.5:14b'
ORDER = ['paspasa', 'shivasutra'] + ['adhyaya-%d' % i for i in range(1, 9)]
RENDER = os.path.join(ROOT, 'scripts', 'library', 'mahabhashya_render.py')
sys.path.insert(0, os.path.join(ROOT, 'scripts', 'library'))
from iast import dev2iast                                # deterministic Devanāgarī → IAST, for the prompt only

PROMPT = ("You translate Sanskrit prose into English. Below is a passage of Patañjali's Mahābhāṣya, a commentary on "
          "Pāṇini's grammar, in IAST (dialogue of question and answer; quoted rules and vārttikas appear inline; "
          "structural headings may stand in parentheses). Give a plain, literal English rendering of the WHOLE passage, sentence by sentence, in the same order. "
          "Keep grammatical technical terms and quoted Sanskrit words in IAST where English has no exact word. "
          "Use normal English capitalisation and punctuation. "
          "Output ONLY the English rendering: no introduction, no notes, no explanation, no headings, no Sanskrit "
          "re-quotation of whole sentences.\n\nPassage:\n%s\n\nEnglish:")
META = re.compile(r"^\s*(?:sure|certainly|here(?:'s| is)|below is|the (?:following|passage|text)|this (?:passage|text)|in this passage|"
                  r"translation\s*:|english\s*:|literal (?:english )?(?:rendering|translation)\s*:)", re.I)
BANNED = re.compile(r"\b(?:as an ai|language model|i cannot|i can't|claude|anthropic|chatgpt|openai|antigravity)\b|[ऀ-ॿ]", re.I)

def chash(texts): return hashlib.sha1(' '.join(texts).encode('utf-8')).hexdigest()[:12]

def ask(text, strict=False):
    p = PROMPT % text
    if strict: p = p.replace('Output ONLY', 'Your previous answer added commentary. Output ONLY')
    body = json.dumps({'model': MODEL, 'prompt': p, 'stream': False,
                       'options': {'temperature': 0.1, 'num_ctx': 4096, 'num_predict': 1200}}).encode()
    req = urllib.request.Request(OLLAMA, data=body, headers={'Content-Type': 'application/json'})
    return json.load(urllib.request.urlopen(req, timeout=900))['response'].strip()

def clean(r):
    r = re.sub(r'^\s*(?:english(?: rendering| translation)?|translation)\s*:\s*', '', r, flags=re.I).strip()
    r = re.sub(r'\n{2,}', '\n', r).strip()
    return r

# phrases the edition audit (granthas.test.js INT-1) bans from edition pages as drafting scratch
SCRATCH = re.compile(r"\b(?:let me (?:redo|recompute|output|use)|i need to clean up)\b|\bwait\s*[-—:,]|— er,|\?\s*skip\.|refined examples|"
                     r"better classics|task complete\.|batch complete:|rendered (?:above|per style-prompt)", re.I)

def acceptable(r, src):
    if len(r) < 12: return 'too short'
    if META.match(r): return 'meta-commentary opener'
    if BANNED.search(r): return 'banned content (meta / Devanāgarī / credit)'
    if SCRATCH.search(r): return 'drafting-scratch phrase'
    if re.search(r'(?im)^\s*(?:note|explanation|commentary|summary)\s*:', r): return 'notes appended'
    if len(r) > 4 * len(src) + 400: return 'far longer than the passage'
    return None

def prompt_text(text):
    """A Devanāgarī passage (adhyāya 4) is put to the model in IAST; the stored Sanskrit is never changed."""
    if re.search('[\u0900-\u097F]', text):
        text = dev2iast(re.sub(r'\[\[[0-9.]+\]\]', '', text))
    return text

def gloss(text):
    text = prompt_text(text)
    for strict in (False, True):
        r = clean(ask(text, strict))
        why = acceptable(r, text)
        if not why: return r, None
    return None, why

def load(f): return json.load(open(os.path.join(D, f + '.json'), encoding='utf-8'))

def save(f, obj):
    p = os.path.join(D, f + '.json'); tmp = p + '.gloss.tmp'
    json.dump(obj, open(tmp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    os.replace(tmp, p)

def status():
    tg = tt = 0
    for f in ORDER:
        if not os.path.exists(os.path.join(D, f + '.json')): continue
        C = [c for s in load(f)['sections'] for p in s['parts'] for c in p['chunks']]
        g = sum(1 for c in C if c.get('en')); tg += g; tt += len(C)
        print('%-12s %5d / %5d glossed' % (f, g, len(C)))
    print('%-12s %5d / %5d glossed' % ('TOTAL', tg, tt))
    return tg, tt

def pending():
    for f in ORDER:
        if not os.path.exists(os.path.join(D, f + '.json')): continue
        for si, s in enumerate(load(f)['sections']):
            for pi, p in enumerate(s['parts']):
                for ci, c in enumerate(p['chunks']):
                    if not c.get('en') and not c.get('rejected'): yield f, si, pi, ci

def lock():
    if os.path.exists(LOCK):
        try:
            pid = int(open(LOCK).read().strip()); os.kill(pid, 0)
            sys.exit('another gloss job is running (pid %d, %s)' % (pid, LOCK))
        except (ValueError, ProcessLookupError, PermissionError): pass
    open(LOCK, 'w').write(str(os.getpid()))

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--status', action='store_true')
    ap.add_argument('--limit', type=int, default=0, help='stop after N glossed chunks (0 = until done)')
    ap.add_argument('--no-render', action='store_true', help='do not re-render the edition pages after each chunk')
    a = ap.parse_args()
    if a.status: status(); return
    lock()
    try:
        done = 0; t0 = time.time()
        for f, si, pi, ci in list(pending()):
            obj = load(f)                                  # re-read: a re-build or another writer may have changed it
            try: part = obj['sections'][si]['parts'][pi]; c = part['chunks'][ci]
            except (IndexError, KeyError): continue
            if c.get('en'): continue
            texts = part['segs'][c['s']:c['e']]
            if chash(texts) != c['h']: print('skip %s %s: hash mismatch' % (f, part['id'])); continue
            t1 = time.time()
            try: en, why = gloss(' '.join(texts))
            except Exception as e:                          # ollama down: wait and carry on (the chunk stays pending)
                print('ollama error on %s %s: %s — retry in 60 s' % (f, part['id'], e), flush=True); time.sleep(60); continue
            obj = load(f); part = obj['sections'][si]['parts'][pi]; c = part['chunks'][ci]
            if chash(part['segs'][c['s']:c['e']]) != c['h'] or c.get('en'): continue
            if en:
                c['en'] = en; c['model'] = MODEL; c['date'] = datetime.date.today().isoformat()
            else:
                c['rejected'] = why                         # left pending on the pages; cleared by a re-build
            save(f, obj)
            if not a.no_render:
                subprocess.run([sys.executable, '-I', RENDER, '--quiet', '--only', f], check=False)
            done += 1
            print('%s %-18s chunk %d-%d  %s  (%.0fs; %d done, %.0f min elapsed)' % (
                f, part['id'], c['s'], c['e'], 'ok' if en else 'REJECTED: ' + why, time.time() - t1, done, (time.time() - t0) / 60), flush=True)
            if a.limit and done >= a.limit: break
        status()
    finally:
        try: os.unlink(LOCK)
        except FileNotFoundError: pass

if __name__ == '__main__':
    main()
