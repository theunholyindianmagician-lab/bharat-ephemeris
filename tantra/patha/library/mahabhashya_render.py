#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""mahabhashya_render.py — render the Mahābhāṣya edition from corpus/mahabhashya/*.json (the single source of truth).

Writes
  editions/mahabhashya-full-edition.html            the index: cover, contents, the two digest chapters (kept as they
                                                    stand, between DIGEST markers), the verbatim Paspaśāhnika and
                                                    Śiva-sūtra āhnika, and the table of the sūtra-bhāṣya pages
  editions/mahabhashya/adhyaya-<A>-pada-<P>.html    one page per pāda: the COMPLETE verbatim Sanskrit of every section,
                                                    with the LLM gloss where it exists and "gloss pending" where not
The Sanskrit is rendered exactly as stored (verbatim IAST from the GRETIL e-text of Kielhorn's edition), one e-text
line per line, each part headed by its Kielhorn volume, page.line. Idempotent: re-running on an unchanged corpus
rewrites identical bytes. `render(check=True)` returns the list of pages that differ (used by sync_library --check).

  python3 -I scripts/library/mahabhashya_render.py [--quiet] [--only <corpus file key>] [--check]
"""
import json, os, re, html, sys, argparse

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CORPUS = os.path.join(ROOT, 'corpus', 'mahabhashya')
ED = os.path.join(ROOT, 'editions')
INDEX = os.path.join(ED, 'mahabhashya-full-edition.html')
SUBDIR = os.path.join(ED, 'mahabhashya')
PANINI = os.path.join(ED, 'panini-rahasya-full-edition.html')
DIG_B, DIG_E = '<!-- DIGEST:BEGIN (hand-written digest chapters 1–2, kept as they stand) -->', '<!-- DIGEST:END -->'
GLOSS_LBL = 'LLM-assisted gloss (qwen2.5) — not a scholarly translation'
ADHYAYAS = [1, 2, 3, 4, 5, 6, 7, 8]
CSP = ("default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
       "font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; manifest-src 'self'; media-src 'self'; frame-src 'none'; "
       "object-src 'none'; base-uri 'none'; form-action 'none'")
CSS = """:root{--paper:#faf6ee;--ink:#211c15;--soft:#6b5f4e;--verm:#992d22;--gold:#a8781a;--indigo:#2c3e66;--rule:#d9cdb4;
--dev:"Kohinoor Devanagari","Devanagari MT","Noto Serif Devanagari",serif;--serif:Charter,Georgia,serif}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font-family:var(--serif);font-size:17px;line-height:1.65}
.cover{min-height:70vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:8vh 24px}
.cover h1{font-family:var(--dev);font-size:clamp(2.2rem,6vw,3.8rem);color:var(--verm);margin:0}
.subtitle-en{letter-spacing:.2em;text-transform:uppercase;margin-top:18px}
.tagline{font-family:var(--dev);margin-top:22px;color:var(--soft);max-width:36em;line-height:1.9}
.badge-honest{margin-top:18px;padding:8px 14px;border:1px solid var(--gold);color:var(--gold);font-size:.78rem;letter-spacing:.12em}
.chapter{max-width:760px;margin:0 auto;padding:0 26px 5vh}
.ch-open{text-align:center;padding:8vh 0 3vh}
.ch-num{letter-spacing:.35em;color:var(--gold);font-size:.9rem}
.ch-sa{font-family:var(--dev);font-size:clamp(1.6rem,4vw,2.4rem);color:var(--verm);margin:.3em 0;font-weight:700}
.ch-en{font-style:italic;color:var(--soft)}
.verse{margin:0 0 3vh;padding:1.5em 1.3em;border:1px solid var(--rule);border-radius:4px;background:rgba(255,255,255,.45)}
.vnum{display:inline-block;background:var(--verm);color:#faf3e6;font-size:.75rem;padding:.2em .7em;margin-bottom:.6em}
.sa{font-family:var(--dev);font-size:1.25rem;line-height:2;text-align:center}
.iast{font-style:italic;color:var(--soft);text-align:center;font-size:.92rem;margin:.5em 0 1em}
.treatment p,.treatment li{text-align:justify}
.lbl{display:inline-block;font-size:.72rem;font-weight:700;letter-spacing:.08em;padding:.1em .5em;margin-right:.4em;background:rgba(168,120,26,.14);color:var(--gold)}
pre{background:#1a1610;color:#e8e0d0;padding:12px 14px;overflow:auto;font-size:.82rem;border-radius:4px}
.colophon{text-align:center;padding:6vh 26px;color:var(--soft);font-size:.85rem}
nav.top{position:fixed;top:0;left:0;right:0;z-index:9;background:rgba(11,19,33,.95);padding:10px 18px;display:flex;justify-content:space-between;align-items:center;gap:12px}
nav.top a{color:#eac97b;text-decoration:none;font:700 .82rem system-ui}
.pad{height:52px}
.src-note{border:1px solid var(--gold);padding:.7em 1em;border-radius:4px;font-size:.88rem}
.pid{font:600 .72rem system-ui;color:var(--soft);margin-left:.6em}
.mula{font-size:.98rem;line-height:1.75;margin:.4em 0 .6em;color:var(--ink)}
.kref{display:inline-block;font:600 .7rem system-ui;color:var(--indigo);border:1px solid var(--rule);padding:0 .4em;margin:.2em .3em .2em 0}
.gl{font-size:.9rem;color:#3b3226;background:rgba(44,62,102,.05);border-left:3px solid var(--indigo);padding:.4em .8em;margin:0 0 1em}
.gl.pending{color:var(--soft);font-style:italic;background:none;border-left-color:var(--rule)}
table.map{width:100%;border-collapse:collapse;font-size:.85rem}table.map td,table.map th{border:1px solid var(--rule);padding:.35em .5em;text-align:left}
table.map th{background:rgba(168,120,26,.1)}.gap{color:var(--verm)}
.mula.dev{font-family:var(--dev);font-size:1.12rem;line-height:1.95}
.unc{display:inline-block;font:700 .68rem system-ui;color:#fff;background:var(--verm);padding:0 .45em;margin-left:.4em;border-radius:2px}
.xr{font:600 .72rem system-ui;color:var(--indigo)}
.pnav{display:flex;justify-content:space-between;max-width:760px;margin:2em auto;padding:0 26px;font:600 .85rem system-ui}.pnav a{color:var(--indigo)}"""

def esc(x): return html.escape(x, quote=False)
def attr(x): return html.escape(x, quote=True)

def load(key):
    p = os.path.join(CORPUS, key + '.json')
    return json.load(open(p, encoding='utf-8')) if os.path.exists(p) else None

def is_dev(part): return any(re.search('[\u0900-\u097F]', t) for t in part['segs'][:3])

def seg_html(t, dev):
    t = esc(t)
    return re.sub(r'\[\[([0-9.]+)\]\]', r'<span class="xr">⟨\1⟩</span>', t) if dev else t

def kielhorn_label(ref):
    """'ka_i,1.1-5 ro_i,1-4' -> 'Kielhorn I, 1.1–5'; an irregular e-text ref is shown as it stands."""
    m = re.match(r'\s*(?:ka_|p\.\s*)([ivx]+)\s*[,.]\s*(.+?)\s*(?:\bro_|\br\s|\br[ivx]+\.|$)', ref)
    if ref.startswith(('क्र. ', 'सू. ')): return ref
    if m: return 'Kielhorn %s, %s' % (m.group(1).upper(), re.sub(r'\s+', '', m.group(2)).rstrip('.').replace('-', '–'))
    return 'Kielhorn (e-text ref: %s)' % ref

def rohatak(ref):
    m = re.search(r'\bro_([ivx]+),\s*([0-9.\- ]+)', ref)
    return 'Rohatak %s, %s' % (m.group(1).upper(), re.sub(r'\s+', '', m.group(2)).replace('-', '–')) if m else ''

def gloss_counts(D):
    C = [c for s in D['sections'] for p in s['parts'] for c in p['chunks']]
    return sum(1 for c in C if c.get('en')), len(C)

def panini_anchors():
    try: return set(re.findall(r'id="(k\d-\d-\d+)"', open(PANINI, encoding='utf-8').read()))
    except FileNotFoundError: return set()

def part_html(part, anchor_prefix=''):
    refs = dict((i, r) for i, r in part['refs'])
    first = part['refs'][0][1]; dev = is_dev(part); unc = dict((i, w) for i, w in part.get('uncertain', []))
    head = '<div class="vnum">%s</div><span class="pid">%s · %s</span>' % (esc(kielhorn_label(first)), esc(part['id']), esc(rohatak(first)))
    body = []
    for c in part['chunks']:
        lines = []
        for i in range(c['s'], c['e']):
            pre = '<span class="kref">%s</span>' % esc(kielhorn_label(refs[i])) if i in refs and i > 0 else ''
            post = '<span class="unc" title="%s">पाठ अनिश्चित</span>' % attr(unc[i]) if i in unc else ''
            lines.append(pre + seg_html(part['segs'][i], dev) + post)
        body.append('<div class="mula%s" lang="%s">%s</div>' % (' dev' if dev else '', 'sa' if dev else 'sa-Latn', '<br>\n'.join(lines)))
        if c.get('en'):
            body.append('<p class="gl"><span class="lbl">%s</span> %s</p>' % (GLOSS_LBL, esc(c['en']).replace('\n', '<br>')))
        else:
            body.append('<p class="gl pending"><span class="lbl">gloss pending</span> no English for this passage yet — the Sanskrit above is complete.</p>')
    pid = re.sub(r'[^A-Za-z0-9]+', '-', part['id'].replace('ś', 's')).strip('-')
    return '<article class="verse" id="%s%s">%s\n%s</article>' % (anchor_prefix, pid, head, '\n'.join(body))

def page(title, nav_mid, body, depth):
    up = '../' * depth
    return ('<!DOCTYPE html>\n<html lang="sa">\n<head>\n<meta charset="utf-8"/>\n'
            '<meta http-equiv="Content-Security-Policy" content="%s">\n'
            '<meta name="viewport" content="width=device-width,initial-scale=1"/>\n<title>%s</title>\n'
            '<link rel="icon" href="%sicon.svg" type="image/svg+xml">\n<style>\n%s\n</style>\n</head>\n<body>\n'
            '<nav class="top">\n%s\n</nav>\n<div class="pad"></div>\n%s\n'
            '<script src="%sedition-nav-enhancer.js"></script>\n</body>\n</html>\n') % (CSP, esc(title), up, CSS, nav_mid, body, up)

def pada_pages(adhs):
    """-> {relative path: html} for every pāda present in the corpus."""
    anchors = panini_anchors(); out = {}
    seq = [(A, P) for A in ADHYAYAS if adhs.get(A) for P in (1, 2, 3, 4) if any(s['pada'] == P for s in adhs[A]['sections'])]
    for k, (A, P) in enumerate(seq):
        secs = [s for s in adhs[A]['sections'] if s['pada'] == P]
        parts = [p for s in secs for p in s['parts']]
        g = sum(1 for p in parts for c in p['chunks'] if c.get('en')); m = sum(len(p['chunks']) for p in parts)
        chars = sum(len(t) for p in parts for t in p['segs'])
        nsut = len({x for s in secs for x in s['sutras']})
        prev = 'adhyaya-%d-pada-%d.html' % seq[k - 1] if k > 0 else None
        nxt = 'adhyaya-%d-pada-%d.html' % seq[k + 1] if k + 1 < len(seq) else None
        nav = ('  <a href="../mahabhashya-full-edition.html#bhashya">← Mahābhāṣya index</a>\n'
               '  <span style="color:#f4eedf;font:600 .85rem system-ui">महाभाष्यम् · अध्यायः %d पादः %d · मूल पाठ</span>\n'
               '  <span>%s%s</span>') % (A, P, '<a href="%s">‹ prev</a> ' % prev if prev else '', '<a href="%s">next ›</a>' % nxt if nxt else '')
        sec_html = []
        for s in secs:
            k0 = 'k' + s['sutras'][0].replace('.', '-')
            sut = (' · sūtra text: <a href="../panini-rahasya-full-edition.html#%s">sūtrapāṭha %s</a>' % (k0, s['sutras'][0])) if k0 in anchors else ''
            sid = 's' + s['id'].replace('.', '-')
            sec_html.append('<section class="chapter" id="%s">\n<div class="ch-open"><h2 class="ch-sa">%s</h2>'
                            '<div class="ch-en">%d part%s%s</div></div>\n%s\n</section>' % (
                                sid, esc(s['label']), len(s['parts']), '' if len(s['parts']) == 1 else 's', sut,
                                '\n'.join(part_html(p) for p in s['parts'])))
        if adhs[A]['meta'].get('encodingRepairs'):
            nunc = sum(len(p.get('uncertain', [])) for p in parts)
            intro = ('<section class="cover" style="min-height:auto;padding:5vh 24px 2vh">\n<h1>अध्यायः %d · पादः %d</h1>\n'
                     '<div class="subtitle-en">Mahābhāṣya on Pāṇini %d.%d · मूल संस्कृत पाठ (देवनागरी)</div>\n'
                     '<div class="badge-honest">पूर्ण मूल पाठ · %d खण्ड · %d सूत्र · अंग्रेज़ी टीका %s (%d/%d)</div>\n'
                     '<p class="src-note" style="max-width:760px;text-align:left;margin-top:2em">Every section of the Bhāṣya on this pāda is '
                     'given here in full, in Devanāgarī, in saṃhitā as the source text gives it, with the source\'s own structural headings '
                     '(e.g. <span lang="sa">(आक्षेपभाष्यम्)</span>, the vārttika number) in parentheses and its running section number as the '
                     'locator (क्र.). Two encoding faults of the digital text are repaired by rule and counted in our record '
                     '(corpus/mahabhashya/adhyaya-%d.json, meta.encodingRepairs); a line that still shows a data-entry fault is kept and '
                     'marked <span class="unc">पाठ अनिश्चित</span> (%d on this page) — nothing is guessed. %d sections, %d Pāṇini sūtras, '
                     '%d characters of Sanskrit. The English under each passage is an <strong>%s</strong>; where it is still missing the page '
                     'says "gloss pending".</p>\n</section>') % (
                         A, P, A, P, len(secs), nsut, 'पूर्ण' if g == m else 'आंशिक', g, m, A, nunc, len(secs), nsut, chars, GLOSS_LBL)
        else: intro = ('<section class="cover" style="min-height:auto;padding:5vh 24px 2vh">\n<h1>अध्यायः %d · पादः %d</h1>\n'
                 '<div class="subtitle-en">Mahābhāṣya on Pāṇini %d.%d · verbatim Kielhorn text</div>\n'
                 '<div class="badge-honest">पूर्ण मूल पाठ (Kielhorn, GRETIL) · %d खण्ड · %d सूत्र · अंग्रेज़ी टीका %s (%d/%d)</div>\n'
                 '<p class="src-note" style="max-width:760px;text-align:left;margin-top:2em">Every section of the Bhāṣya on this pāda is '
                 'given here in full: the Sanskrit is quoted <strong>verbatim</strong> (IAST, pausa-segmented, one line of the e-text per '
                 'line) from the GRETIL e-text of the public-domain edition of F. Kielhorn (Bombay 1880–1885, rev. K. V. Abhyankar; data '
                 'entry George Cardona). Each part is headed by its Kielhorn volume, page.line and Rohatak reference as the e-text gives them. '
                 '%d sections, %d Pāṇini sūtras, %d characters of Sanskrit. The English under each passage is an <strong>%s</strong>; '
                 'where it is still missing the page says "gloss pending".</p>\n</section>') % (
                     A, P, A, P, len(secs), nsut, 'पूर्ण' if g == m else 'आंशिक', g, m, len(secs), nsut, chars, GLOSS_LBL)
        pn = '<div class="pnav">%s<a href="../mahabhashya-full-edition.html#bhashya">index</a>%s</div>' % (
            '<a href="%s">‹ %s</a>' % (prev, prev[:-5]) if prev else '<span></span>', '<a href="%s">%s ›</a>' % (nxt, nxt[:-5]) if nxt else '<span></span>')
        out['mahabhashya/adhyaya-%d-pada-%d.html' % (A, P)] = page(
            'Mahābhāṣya %d.%d' % (A, P), nav, intro + '\n' + '\n'.join(sec_html) + '\n' + pn, 2)
    return out

def ahnika_chapter(D, cid, num, title_sa, title_en):
    g, m = gloss_counts(D)
    secs = []
    for s in D['sections']:
        secs.append('<h3 style="font-family:var(--serif);color:var(--verm);margin:2em 0 .6em">%s</h3>\n%s' % (
            esc(s['label']), '\n'.join(part_html(p) for p in s['parts'])))
    return ('<section class="chapter" id="%s">\n<div class="ch-open"><div class="ch-num">CHAPTER %d</div><h2 class="ch-sa">%s — मूल पाठ (Kielhorn)</h2>'
            '<div class="ch-en">%s · verbatim · %d sections · %d characters · gloss %d/%d</div></div>\n'
            '<p class="src-note">The complete text of this āhnika, quoted <strong>verbatim</strong> (IAST) from the GRETIL e-text of the '
            'public-domain Kielhorn edition, each part under its Kielhorn volume, page.line. The English under each passage is an '
            '<strong>%s</strong>.</p>\n%s\n</section>') % (cid, num, esc(title_sa), esc(title_en), D['meta']['sections'], D['meta']['characters'], g, m, GLOSS_LBL, '\n'.join(secs))

def digest_fragment(cur):
    if DIG_B in cur and DIG_E in cur:
        return cur[cur.index(DIG_B) + len(DIG_B):cur.index(DIG_E)].strip('\n')
    a = cur.index('<section class="chapter" id="ch1">'); b = cur.index('<footer class="colophon">')
    return cur[a:b].strip('\n')

DEVA_DIG = str.maketrans('0123456789', '०१२३४५६७८९')

def coverage(adhs):
    """-> (complete, Devanāgarī status phrase, English adhyāya list) from the pādas actually present in the corpus."""
    have = [(A, P) for A in ADHYAYAS if adhs.get(A) for P in (1, 2, 3, 4) if any(s['pada'] == P for s in adhs[A]['sections'])]
    adh = sorted({A for A, _ in have})
    if len(have) == 32: return True, 'सम्पूर्ण भाष्य — अध्याय १–८, सभी ३२ पाद', '1–8'
    missing = ['%d.%d' % (A, P) for A in ADHYAYAS for P in (1, 2, 3, 4) if (A, P) not in have]
    return False, ('उपलब्ध पाद %d/32 (अनुपलब्ध: %s)' % (len(have), ', '.join(missing))).translate(DEVA_DIG), ', '.join(map(str, adh))

def index_page(cur, pas, ss, adhs, man):
    G = M = 0
    for D in [pas, ss] + [adhs[A] for A in ADHYAYAS if adhs.get(A)]:
        g, m = gloss_counts(D); G += g; M += m
    T = man['totals']
    rows = []; cov = coverage(adhs)
    for A in ADHYAYAS:
        if not adhs.get(A):
            rows.append('<tr><td>%d</td><td colspan="5" class="gap">अनुपलब्ध · not in the corpus — nothing is supplied in its place.</td></tr>' % A)
            continue
        for P in (1, 2, 3, 4):
            secs = [s for s in adhs[A]['sections'] if s['pada'] == P]
            if not secs: continue
            parts = [p for s in secs for p in s['parts']]
            g = sum(1 for p in parts for c in p['chunks'] if c.get('en')); m = sum(len(p['chunks']) for p in parts)
            rows.append('<tr><td>%d</td><td><a href="mahabhashya/adhyaya-%d-pada-%d.html">पादः %d · Pāṇini %d.%d</a></td><td>%d</td><td>%d</td><td>%d</td><td>%d/%d</td></tr>' % (
                A, A, P, P, A, P, len(secs), len({x for s in secs for x in s['sutras']}), sum(len(t) for p in parts for t in p['segs']), g, m))
    table = ('<section class="chapter" id="bhashya">\n<div class="ch-open"><div class="ch-num">CHAPTER 5</div><h2 class="ch-sa">सूत्र-भाष्यम् — मूल पाठ (Kielhorn)</h2>'
             '<div class="ch-en">The sūtra-by-sūtra commentary, verbatim · one page per pāda</div></div>\n'
             '<p class="src-note">Every section of the Bhāṣya on the Aṣṭādhyāyī that the source e-text carries, in full, verbatim, keyed to its '
             'Pāṇini sūtra and cited by its locator: <strong>%d sūtra-sections on %d Pāṇini sūtras</strong> across adhyāyas %s (%s). '
             'Each pāda is its own page so that every page stays light enough for offline reading. Gloss = passages with an %s / passages.</p>\n'
             '<table class="map"><tr><th>adhyāya</th><th>pāda (page)</th><th>sections</th><th>sūtras</th><th>Sanskrit chars</th><th>gloss</th></tr>\n%s\n</table>\n</section>') % (
                 sum(adhs[A]['meta']['sections'] for A in ADHYAYAS if adhs.get(A)), sum(adhs[A]['meta']['sutrasCommented'] for A in ADHYAYAS if adhs.get(A)),
                 cov[2], cov[1], GLOSS_LBL, '\n'.join(rows))
    badge = 'पूर्ण मूल पाठ · %s · अंग्रेज़ी टीका %s (%d/%d खण्ड)' % (cov[1], 'पूर्ण' if G == M else 'आंशिक', G, M)
    nav = ('  <a href="../library.html">← Sovereign Library</a>\n'
           '  <span style="color:#f4eedf;font:600 .85rem system-ui">Patañjali Mahābhāṣya · Kielhorn text + digest · %d sections</span>\n'
           '  <button onclick="window.print()" style="background:#eac97b;border:0;padding:6px 12px;font-weight:700;cursor:pointer">Print / PDF</button>') % T['sections']
    cover = ('<section class="cover">\n  <h1>पतञ्जलि-महाभाष्यम्</h1>\n  <div class="subtitle-en">Patañjali Mahābhāṣya · Kielhorn text</div>\n'
             '  <div class="badge-honest">%s</div>\n  <div class="tagline">\n'
             '    The <b>whole Mahābhāṣya as the source e-text carries it</b> — the Paspaśāhnika, the Śiva-sūtra āhnika and the sūtra-bhāṣya of '
             'adhyāyas %s (%d sections, %d Pāṇini sūtras, %d characters) — adhyāyas 1–3 and 5–8 quoted verbatim from the public-domain Kielhorn edition '
             '(digital text: GRETIL), adhyāya 4 from a per-sūtra Devanāgarī text of the bhāṣya. The English is an LLM-assisted gloss (qwen2.5), not a '
             'scholarly translation, and is still in progress. Chapters 1–2 are the earlier hand-written digest (anvaya, Śiva-sūtra engine).\n'
             '  </div>\n  <p style="margin-top:28px;color:var(--soft)">Pardeep Sehrawat · KAAL Publications · MMXXVI</p>\n</section>') % (
                 badge, cov[2], T['sections'], T['sutrasCommented'], T['characters'])
    contents = ('<section class="chapter">\n  <div class="ch-open"><h2 class="ch-sa">विषय-सूची</h2><div class="ch-en">Contents · 5 chapters</div></div>\n'
                '  <p><a href="#ch1">1. Paspaśāhnika — the Introductory Lesson (digest)</a></p>'
                '<p><a href="#ch2">2. The Akṣarasamāmnāya, Pratyāhāras, and the Map of the Mahābhāṣya (digest)</a></p>'
                '<p><a href="#ch3">3. पस्पशाह्निकम् — the complete Paspaśāhnika, verbatim</a></p>'
                '<p><a href="#ch4">4. अक्षरसमाम्नायाह्निकम् — the Śiva-sūtra āhnika, verbatim</a></p>'
                '<p><a href="#bhashya">5. सूत्र-भाष्यम् — the sūtra commentary, verbatim (one page per pāda)</a></p>\n</section>')
    colophon = ('<footer class="colophon">\n  <p><strong>Source.</strong> Sanskrit: F. Kielhorn, <i>The Vyākaraṇa-Mahābhāṣya of Patañjali</i> (Bombay 1880–1885), '
                'rev. K. V. Abhyankar (Poona 1972–1996) — public domain; digital text: GRETIL <i>sa_pataJjali-vyAkaraNamahAbhASya</i> '
                '(data entry George Cardona; GRETIL distributes the transcription under CC BY-NC-SA 4.0 — the owner decided to proceed with it). '
                'Corpus: corpus/mahabhashya/ (manifest.json carries the source checksum). English: %s.</p>\n'
                '  <p>Digest chapters: downloads/Mahabhashya_Full_Dataset.json · Engine: math-core.js</p>\n'
                '  <p>Author &amp; Decoder — Pardeep Sehrawat · theunholyindianmagician</p>\n  <p>KAAL PUBLICATIONS · २०२६</p>\n</footer>') % GLOSS_LBL
    body = '\n'.join([cover, contents, DIG_B, digest_fragment(cur), DIG_E,
                      ahnika_chapter(pas, 'ch3', 3, 'पस्पशाह्निकम्', 'The complete Paspaśāhnika'),
                      ahnika_chapter(ss, 'ch4', 4, 'अक्षरसमाम्नायाह्निकम्', 'The Śiva-sūtra (akṣarasamāmnāya) āhnika'),
                      table, colophon])
    return page('Patañjali Mahābhāṣya · Kielhorn text + digest', nav, body, 1)

def render(check=False, only=None, quiet=False):
    pas, ss = load('paspasa'), load('shivasutra')
    adhs = {A: load('adhyaya-%d' % A) for A in ADHYAYAS}
    man = json.load(open(os.path.join(CORPUS, 'manifest.json'), encoding='utf-8'))
    cur = open(INDEX, encoding='utf-8').read()
    pages = {'mahabhashya-full-edition.html': index_page(cur, pas, ss, adhs, man)}
    if only and only.startswith('adhyaya-'):
        A = int(only.split('-')[1]); pages.update({k: v for k, v in pada_pages(adhs).items() if k.startswith('mahabhashya/adhyaya-%d-' % A)})
    elif not only:
        pages.update(pada_pages(adhs))
    diffs = []
    for rel, txt in pages.items():
        p = os.path.join(ED, rel)
        old = open(p, encoding='utf-8').read() if os.path.exists(p) else None
        if old == txt: continue
        diffs.append(rel)
        if not check:
            os.makedirs(os.path.dirname(p), exist_ok=True)
            tmp = p + '.tmp'; open(tmp, 'w', encoding='utf-8').write(txt); os.replace(tmp, p)
    if check and not only:
        want = {r for r in pages if r.startswith('mahabhashya/')}
        have = {'mahabhashya/' + f for f in os.listdir(SUBDIR) if f.endswith('.html')} if os.path.isdir(SUBDIR) else set()
        diffs += ['%s (stale page, not in the corpus)' % r for r in sorted(have - want)]
    if not quiet:
        print('%s %d page(s)%s' % ('differ:' if check else 'rendered', len(diffs), (': ' + ', '.join(diffs)) if diffs and check else ''))
    return diffs

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true'); ap.add_argument('--quiet', action='store_true'); ap.add_argument('--only')
    a = ap.parse_args()
    d = render(check=a.check, only=a.only, quiet=a.quiet)
    if a.check and d: sys.exit(1)

if __name__ == '__main__':
    main()
