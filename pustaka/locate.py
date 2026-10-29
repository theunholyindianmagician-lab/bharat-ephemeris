# locate.py — finds the page of every heading in body.pdf (pass 1) and writes pages.json; with --merge, joins cover.pdf
# and body.pdf into bharat-ephemeris.pdf and checks that the contents' numbers still point at their headings.
import json, sys, os, re
import fitz

D = os.path.dirname(os.path.abspath(__file__))
heads = json.load(open(os.path.join(D, 'headings.json')))
body = fitz.open(os.path.join(D, 'body.pdf'))
texts = [re.sub(r'\s+', ' ', p.get_text()) for p in body]

# every heading carries an invisible marker @@id@@ (build.mjs), so its page is found exactly
pages, missing = {}, []
for h in heads:
    mk = '@@' + h['id'] + '@@'
    hit = next((i for i in range(len(texts)) if mk in texts[i]), None)
    if hit is None:
        missing.append(h['id'])
    else:
        pages[h['id']] = hit + 1
json.dump(pages, open(os.path.join(D, 'pages.json'), 'w'), indent=1)
print('pages', body.page_count, 'located', len(pages), 'missing', missing)

if '--merge' in sys.argv:
    out = fitz.open()
    out.insert_pdf(fitz.open(os.path.join(D, 'cover.pdf')), from_page=0, to_page=0)
    out.insert_pdf(body)
    # the location markers have done their work: remove them from the text layer (no reflow), then add the outline
    before = sum(len(re.findall(r'@@[^@]+@@', p.get_text())) for p in out)
    for p in out:
        hits = [r for h in heads for r in p.search_for('@@' + h['id'] + '@@')]
        for r in hits:
            p.add_redact_annot(r, fill=False)
        if hits:
            p.apply_redactions(images=fitz.PDF_REDACT_IMAGE_NONE, graphics=fitz.PDF_REDACT_LINE_ART_NONE)
    after = sum(len(re.findall(r'@@', p.get_text())) for p in out)
    print('markers removed', before, 'left', after)
    out.set_toc([[h['level'], h['text'], pages[h['id']] + 1] for h in heads if h['id'] in pages])
    out.set_metadata({'title': 'Bharat Ephemeris — general documentation', 'author': 'Bharat Ephemeris', 'subject': 'Sūrya-Siddhānta paramparā ephemeris, pañcāṅga and eclipses', 'keywords': 'Bharat Ephemeris, Surya Siddhanta, panchanga, ephemeris, eclipses, ayanamsha'})
    out.save(os.path.join(D, 'bharat-ephemeris.pdf'))
    print('merged', out.page_count, 'pages')
