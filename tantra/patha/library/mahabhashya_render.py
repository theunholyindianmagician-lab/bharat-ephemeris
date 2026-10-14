#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""mahabhashya_render.py — inject the sourced Paspaśāhnika (corpus/mahabhashya/paspasa.json)
into editions/mahabhashya-full-edition.html as chapter 3, and update the cover badge and the
contents count. Idempotent: an existing sourced-text chapter is replaced.

The Sanskrit is rendered verbatim (IAST, from the public-domain Kielhorn edition, cited by
Kielhorn volume.page.line); each section carries its local-LLM gloss, labelled as such.
Run after scripts/library/mahabhashya_build.py.
"""
import json, os, re, html

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ED = os.path.join(ROOT, 'editions', 'mahabhashya-full-edition.html')
DATA = os.path.join(ROOT, 'corpus', 'mahabhashya', 'paspasa.json')
BEGIN, END = '<!-- SOURCED-PASPASA:BEGIN -->', '<!-- SOURCED-PASPASA:END -->'

def kielhorn_label(ka):          # "ka_i,1.1-5" -> "Kielhorn I, 1.1–5"
    m = re.match(r'ka_([ivxlcdm]+),(.+)', ka)
    if not m: return ka
    return 'Kielhorn %s, %s' % (m.group(1).upper(), m.group(2).replace('-', '–'))

def esc(x): return html.escape(x, quote=False)

def build_chapter(data):
    model = data['meta'].get('glossLayer', 'local LLM')
    arts = []
    for s in data['sections']:
        g = s.get('gloss', '').strip()
        arts.append(
            '<article class="verse"><div class="vnum">%s</div>'
            '<div class="iast" lang="sa-Latn">%s</div>'
            '<div class="treatment"><p><span class="lbl">मूल पाठ (verbatim IAST · Kielhorn, public domain)</span> '
            'the Sanskrit above is quoted verbatim from the public-domain Kielhorn edition (pausa-segmented IAST); '
            'nothing is added to it.</p>'
            '<p><span class="lbl">LLM-assisted gloss (qwen2.5) — not a scholarly translation</span> %s</p></div></article>'
            % (esc(kielhorn_label(s['kielhorn'])), esc(s['iast']), esc(g)))
    intro = (
        '<section class="chapter" id="ch3">\n'
        '<div class="ch-open"><h2 class="ch-sa">पस्पशाह्निकम् — मूल पाठ (Kielhorn)</h2>'
        '<div class="ch-en">The complete Paspaśāhnika, verbatim · %d sections</div></div>\n'
        '<p class="src-note" style="border:1px solid var(--gold);padding:.7em 1em;border-radius:4px;'
        'font-size:.88rem">This chapter reproduces the <strong>entire introductory āhnika '
        '(Paspaśāhnika)</strong> of Patañjali\'s Mahābhāṣya, verbatim in IAST, from the public-domain '
        'edition of F. Kielhorn (Bombay 1880–1885, rev. Abhyankar); references are Kielhorn '
        'volume.page.line. The Sanskrit is quoted exactly and unaltered. Each section\'s English is a '
        '<strong>local-LLM gloss (qwen2.5) — a reading aid, not a scholarly translation</strong>. '
        'The sūtra-by-sūtra commentary (Pāṇini 1.1.1 onward) is <strong>not</strong> included here.</p>\n'
        % len(data['sections']))
    return BEGIN + '\n' + intro + '\n'.join(arts) + '\n</section>\n' + END

def main():
    data = json.load(open(DATA, encoding='utf-8'))
    s = open(ED, encoding='utf-8').read()
    chap = build_chapter(data)
    if BEGIN in s and END in s:
        s = re.sub(re.escape(BEGIN) + r'.*?' + re.escape(END), lambda _m: chap, s, flags=re.S)
    else:
        s = s.replace('<script src="../edition-nav-enhancer.js"></script>',
                      chap + '\n<script src="../edition-nav-enhancer.js"></script>', 1)
    # cover badge + contents count → honest fuller scope
    n = len(data['sections'])
    s = s.replace('<div class="badge-honest">सारांश-संस्करण (digest) · Paspaśāhnika + चयनित विमर्श · पूर्ण महाभाष्य नहीं</div>',
                  '<div class="badge-honest">सारांश-संस्करण (digest) · पूर्ण पस्पशाह्निक मूल पाठ (Kielhorn, %d खण्ड) + चयनित विमर्श · सूत्र-भाष्य नहीं · पूर्ण महाभाष्य नहीं</div>' % n)
    s = s.replace('<div class="ch-en">Contents · 2 chapters</div>',
                  '<div class="ch-en">Contents · 3 chapters</div>')
    open(ED, 'w', encoding='utf-8').write(s)
    print('rendered ch3: %d sourced Paspaśāhnika sections into %s' % (n, os.path.basename(ED)))

if __name__ == '__main__':
    main()
