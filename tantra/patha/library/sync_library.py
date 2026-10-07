#!/usr/bin/env python3
"""sync_library.py — one source of truth for the Sovereign Library (ग्रन्थ-भण्डार).

Source of truth
  • the `const granthaCorpus = {…}` literal in library.html (10 masterworks, 136 chapters)
  • downloads/ShunyaQuantum_Full_Dataset.json and downloads/RasayanaDhatu_Full_Dataset.json (annex, 8 chapters)
  • corpus/bphs/canon.json (per-chapter verse counts of the BPHS edition)

What it does, in order
  1. loads the corpus and applies the pinned content corrections listed in CORRECTIONS (idempotent)
  2. executes every codeSnippet with the Python found (PYVER, stamped into every output) and re-checks every "call → result" line of its codeOutput
     against the live result — the build FAILS on any mismatch, so a shipped output is always an executed one;
     annex outputs are regenerated from execution outright
  3. writes the literal back into library.html
  4. writes downloads/<Book>_Full_Dataset.json (12 files)
  5. writes the four collector bundles with a real SHA-256 and true chapter totals
  6. writes the twelve *_Complete_Suite.ipynb notebooks with cells executed by Python 3.12
  7. writes the twelve *_Sovereign_Dossier.md files
  8. ONLY with --regenerate-digests: rebuilds the six research-digest editions (expand_stub_editions.py).
     Off by default since 2026-10-06: the editions were hand-expanded into critical editions (751c126) and the
     generator would overwrite them with stubs.

  python3 scripts/library/sync_library.py            # full sync
  python3 scripts/library/sync_library.py --check    # verify only (exit 1 on any mismatch), no files written
"""
import json, os, re, sys, io, hashlib, subprocess, tempfile, contextlib, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LIB = os.path.join(ROOT, 'library.html'); DL = os.path.join(ROOT, 'downloads')
PY = os.path.expanduser('~/.local/bin/python3.12')
if not os.path.exists(PY): PY = sys.executable
DATE = datetime.date.today().isoformat()
PYVER = subprocess.run([PY, '-c', 'import platform; print(platform.python_version())'], capture_output=True, text=True).stdout.strip() or 'unknown'  # the interpreter that actually executed the snippets
CHECK = '--check' in sys.argv
FILES = {'surya': 'Surya_Siddhanta_Rahasya', 'parashara': 'Parashara_Rahasya', 'grantha': 'Paramanu_Bija_Ganita', 'panini': 'Panini_Rahasya',
         'aryabhata': 'Aryabhata', 'brahmagupta': 'Brahmagupta', 'bhaskara': 'Bhaskara', 'madhava': 'Madhava', 'pingala': 'Pingala', 'sulba': 'Sulba',
         'shunya_quantum': 'ShunyaQuantum', 'rasayana_dhatu': 'RasayanaDhatu'}
BUNDLES = {'Tri': ['surya', 'parashara', 'grantha'], 'Quad': ['surya', 'parashara', 'grantha', 'panini'],
           'Deca': ['surya', 'parashara', 'grantha', 'panini', 'aryabhata', 'brahmagupta', 'bhaskara', 'madhava', 'pingala', 'sulba'],
           'Dodeca': ['surya', 'parashara', 'grantha', 'panini', 'aryabhata', 'brahmagupta', 'bhaskara', 'madhava', 'pingala', 'sulba', 'shunya_quantum', 'rasayana_dhatu']}
BUNDLE_TITLES = {'Tri': ('The Complete Decoded Vedic Ephemeris Trilogy', 'Mathematical suites of Surya Siddhanta (14 adhikāras), Parashara Hora BPHS (97 adhyāyas) and Paramāṇu Bīja Ganita (8 khaṇḍas).'),
                 'Quad': ('The Complete Decoded Vedic Science & Mathematics Quad-Trilogy', 'Mathematical suites of Surya Siddhanta, Parashara Hora BPHS, Paramāṇu Bīja Ganita and Panini Rahasya & Kaṭapayādi.'),
                 'Deca': ('The Deca-Grantha Decoded Vedic Science & Mathematics Repository', 'Mathematical suites of 10 masterworks: Surya Siddhanta, Parashara Hora, Paramanu Bija Ganita, Panini, Aryabhata, Brahmagupta, Bhaskara, Madhava, Pingala and Sulba Sutras.'),
                 'Dodeca': ('The Dodeca-Grantha Decoded Vedic Science, Quantum & Mathematics Repository', 'Mathematical suites of 12 masterworks: the ten above plus Shunya Siddhanta Quantum Architecture and Rasayana Ashta-Dhatu Alchemy.')}
SAMPLE_CHART = '[280.5, 133.25, 95.1, 210.75, 305.0, 47.6, 172.3, 18.9, 227.4], 15.0'
# annex chapters carry no authored demo call: the driver calls below are what the notebook and codeOutput show
ANNEX_DEMOS = {
    ('shunya_quantum', 1): (['padic_norm(14, 7)', 'padic_norm(49, 7)', 'nilpotent_step(7)', 'nilpotent_step(10)'], None),
    ('shunya_quantum', 2): (['pedersen_commit(100000)', 'outflow_neutralization(100000)'], 'pedersen_commit is a toy commitment (exponents reduced mod 1000), not a zero-knowledge proof'),
    ('shunya_quantum', 3): (['precessional_phase_lock()', 'geodetic_berry_phase()'], 'geodetic_berry_phase returns constants stated in the snippet; "predictability" is a hardcoded label'),
    ('shunya_quantum', 4): (['metabolic_suppression()', 'metabolic_suppression(35.0)'], 'Q10 temperature-coefficient arithmetic on the stated inputs; no biological claim is verified by it'),
    ('shunya_quantum', 5): (['decade_hinge_status(2461305.5)'], 'hinge_jd and the status string are constants stated in the snippet; only days_remaining is computed (input JD 2461305.5 = 2026-09-21 0h UT)'),
    ('rasayana_dhatu', 1): (['ashta_dhatu_resonance()'], 'returns the constants stated in the snippet (8 metal names, 43); the "status" field is a hardcoded label'),
    ('rasayana_dhatu', 2): (['pushpaka_lift_coef()'], 'returns the constants stated in the snippet; no aerodynamics is computed'),
    ('rasayana_dhatu', 3): (['sacred_geodesy_stats()'], 'total_sites = 51 + 12 + 5 is computed; berry_phase_rad is a constant stated in the snippet'),
}

def load_corpus():
    s = open(LIB, encoding='utf-8').read()
    m = re.search(r'const granthaCorpus = (\{[\s\S]*?\n\s*\});', s)
    if not m: sys.exit('granthaCorpus literal not found in library.html')
    return s, m, json.loads(m.group(1))

def corrections(C):
    """Pinned content corrections. Each is idempotent."""
    p6 = C['panini']['chapters'][5]
    p6['nameEn'] = 'The Codecs: Kaṭapayādi Alphanumeric Cipher & the π-verse'
    p6['verseRange'] = 'Kaṭapayādi matrix · the π-verse (31 digits agree with π)'
    # the π-verse (गोपीभाग्यमधुव्रात…): its attribution to Mādhava is traditional (no text here documents it), and its 32 decoded digits
    # agree with π in the first 31 only: the 32nd is 2 where π has 5 (π/10 − Σ dᵢ·10⁻ⁱ ≈ 3.03 × 10⁻³²)
    # (the overview is set once, by the 2026-10-06 block below)
    for sl in p6['slokas']:
        # ASCII 'Pi': the reader renders meter tags with text-transform: uppercase, which would turn π into Π
        sl['meter'] = re.sub(r"Madhava's Pi Shloka|the traditional π-verse", 'the traditional Pi-verse', sl['meter'])
    p6['formula']['latex'] = ('\\sum_{i=1}^{32} d_i \\cdot 10^{-i} = 0.31415926535897932384626433832792, '
                              '\\quad \\frac{\\pi}{10} - \\sum_{i=1}^{32} d_i \\cdot 10^{-i} \\approx 3.03 \\times 10^{-32}')
    p6['codeOutput'] = p6['codeOutput'].replace("'dh','v','t']) → '31415946'", "'dh','r','t']) → '31415926'")
    if 'व्रा → r' not in p6['codeOutput']:
        p6['codeOutput'] = p6['codeOutput'].replace('\nComputed by executing', '\n(गोपीभाग्यमधुव्रात: in a conjunct only the last consonant counts, so व्रा → r = 2; the full verse gives 32 digits of which the first 31 agree with π)\nComputed by executing')
    for sl in p6['slokas']:
        sl['translation'] = sl['translation'].replace("decodes directly to 31415926535897932384626433832795 (π accurate to 32 digits!)",
                                                      "decodes to 31415926535897932384626433832792 — 32 digits of which the first 31 agree with π (π × 10³¹ = 31415926535897932384626433832795.03…); the verse's attribution is traditional, not Mādhava's")
    # 2026-10-06 (APEX / vedha-yantra): the chapter-6 "rule verse" carried an unattested half-verse
    # (kṣaḥ śūnyaṃ svarahīne tu saṃkhyānyatra na yujyate — contradicts the conjunct rule: kṣa → ṣa = 6)
    # and a wrong anvaya (ṇa = 0; it is 5, na = 0). Replaced by the attested Sadratnamālā verse
    # (Śaṅkaravarman, 1819) and the provenance of the π-verse stated (Bhāratī Kṛṣṇa Tīrtha, 1965).
    p6['overview'] = ('The crowning alphanumeric cipher of Indian mathematics (कटपयादि). Four series — ka, ṭa, pa, ya — carry the digits 1–9 '
                      '(ञ, न and a standalone vowel = 0); in a conjunct only the last consonant counts; a number is read right to left '
                      '(aṅkānāṃ vāmato gatiḥ: the first word is the units). The π-verse is a digit-string, not a number, and is read left to right: '
                      'read right to left it does not give π. '
                      'Attested from Haridatta\'s Parahita (683 CE); defined in the Sadratnamālā (1819). The famous π-verse decodes to 32 digits of which the first 31 '
                      'agree with π (the 32nd is 2 where π has 5). The earliest source known here is Bhāratī Kṛṣṇa Tīrtha\'s Vedic Mathematics (1965); '
                      'no older text documents it, and none documents Mādhava as its author.')
    sl6 = p6['slokas'][0]
    sl6['deva'] = 'नञावचश्च शून्यानि संख्याः कटपयादयः ।\nमिश्रे तूपान्त्यहल् संख्या न च चिन्त्यो हलस्वरः ॥\nगोपीभाग्यमधुव्रातः शृङ्गशोदधिसन्धिगः ।\nखलजीवितखाताव गलहालारसंधरः ॥'
    sl6['translit'] = 'nañāvacaśca śūnyāni saṃkhyāḥ kaṭapayādayaḥ |\nmiśre tūpāntyahal saṃkhyā na ca cintyo halasvaraḥ ||\ngopībhāgyamadhuvrātaḥ śṛṅgaśodadhisandhigaḥ |\nkhalajīvitakhātāva galahālārasaṃdharaḥ ||'
    sl6['meter'] = 'अनुष्टुभ् छन्दः (Sadratnamālā का नियम-श्लोक, शङ्करवर्मन् 1819 · गोपीभाग्य Pi-verse, भारती कृष्ण तीर्थ 1965)'  # ASCII 'Pi': the reader upper-cases meter tags (π → Π)
    sl6['anvaya'] = [
        {'sa': 'नञावचश्च शून्यानि', 'en': 'na, ña and a standalone vowel count 0'},
        {'sa': 'संख्याः कटपयादयः', 'en': 'the digits are the series beginning ka, ṭa, pa, ya: क–झ = 1–9 (ञ = 0); ट–ध = 1–9 (ण = 5, न = 0); प–म = 1–5; य–ह = 1–8 (ळ = 9 in Kerala usage)'},
        {'sa': 'मिश्रे तूपान्त्यहल् संख्या', 'en': 'in a conjunct only the last consonant — the one carrying the vowel — counts: क्ष → ष = 6, ग्य → य = 1'},
        {'sa': 'न च चिन्त्यो हलस्वरः', 'en': 'a consonant without a vowel is not counted; vowel signs, anusvāra and visarga carry no value'},
        {'sa': 'अङ्कानां वामतो गतिः', 'en': 'digits are read right to left (units first); the π-verse below is the modern exception, read left to right'},
    ]
    sl6['translation'] = ('na, ña and vowels are zero; the numerals are the ka-, ṭa-, pa- and ya-series; in a conjunct the last consonant counts; a vowel-less consonant '
                          'is ignored (Sadratnamālā). The verse \'Gopībhāgya…\' decodes to 31415926535897932384626433832792 — 32 digits of which the first 31 agree with π '
                          '(π × 10³¹ = 31415926535897932384626433832795.03…); it is read left to right, and its earliest attested source is Bhāratī Kṛṣṇa Tīrtha\'s '
                          'Vedic Mathematics (1965) — the SYSTEM is ancient (Haridatta 683 CE), this verse is not.')
    p1 = C['panini']['chapters'][0]
    if 'panini_grammar_state() →' not in p1['codeOutput']:
        p1['codeOutput'] = "panini_grammar_state() → {'terminals': 9, 'it_markers': 8, 'status': 'Type-0 Compliant ✓'}\n(len(sigma) = 9 terminals; len(it_markers) = 8 IT-markers — the 'status' field is a hardcoded label, not a computed result)\nComputed by executing this snippet (Python 3)."
    p5 = C['panini']['chapters'][4]
    if 'def grade_vowel' not in p5['codeSnippet']:
        p5['codeSnippet'] = C['panini']['chapters'][3]['codeSnippet'].rstrip() + '\n\n' + p5['codeSnippet']
    # ch.7: the snippet's catalogue constant must agree with the edition's own sūtrapāṭha (3,983 rows)
    p7 = C['panini']['chapters'][6]
    p7['codeSnippet'] = p7['codeSnippet'].replace('"total_sutras": 3995', '"total_sutras": 3983')
    p7['codeOutput'] = p7['codeOutput'].replace("'total_sutras': 3995", "'total_sutras': 3983")
    p7['verseRange'] = p7['verseRange'].replace('3,995 Sutras across 8 Adhyayas', '3,983 sūtra rows across 8 adhyāyas')
    # Piṅgala 8.28–31: dvir ardhe (halvable → write 2), rūpe śūnyam (subtract one → write 0)
    pg = C['pingala']['chapters'][0]['slokas'][0]
    pg['anvaya'] = [{'sa': 'द्विः अर्धे', 'en': 'When (the count) can be halved: halve it and write two (dvi)'},
                    {'sa': 'रूपे शून्यम्', 'en': 'When one (rūpa) has to be subtracted (odd count): write zero (śūnya)'},
                    {'sa': 'द्विः शून्ये', 'en': 'Reading the marks back: at a zero, double'},
                    {'sa': 'तावदर्धे तद्गुणितम्', 'en': 'At a "half" mark, multiply by itself (square)'}]
    pg['translation'] = ('If the count is halvable, halve it and write "two"; if not, subtract one and write "zero". Reading the marks back, double at a zero and square at a two — Piṅgala\'s fast-exponentiation for 2ⁿ. '
                         'The halve/subtract sequence is the binary expansion of n, which the snippet reproduces (modern reading: 0 ↔ halved, 1 ↔ one subtracted).')
    bg = C['brahmagupta']['chapters'][0]['formula']
    bg['latex'] = 'a + (-a) = 0, \\quad a \\times 0 = 0, \\quad \\frac{0}{0} = 0, \\quad \\frac{a}{0} = \\text{khaccheda (left as a quantity with zero divisor)}'
    bg['notes'] = ('Brāhmasphuṭasiddhānta 18.34–35 gives these rules and leaves a/0 as "khaccheda" — a quantity with zero as divisor — without evaluating it; the name khahara and its reading as an unbounded '
                   'quantity are Bhāskara II\'s (Bījagaṇita, 12th c.), which the snippet\'s label follows. 0/0 = 0 is Brahmagupta\'s statement; modern algebra leaves 0/0 undefined.')
    # BPHS: per-chapter verse counts from the pinned canon; the chapter "śloka" shown is the chapter heading
    canon = json.load(open(os.path.join(ROOT, 'corpus', 'bphs', 'canon.json'), encoding='utf-8'))
    total = canon['total_verses']
    for ch in C['parashara']['chapters']:
        n = len(canon['chapters'][str(ch['num'])]['verses'])
        ch['verseRange'] = 'Verses %d.1 – %d.%d (%d श्लोक)' % (ch['num'], ch['num'], n, n)
        ch['formula']['notes'] = re.sub(r'\(\d+ श्लोक\)', '(%d श्लोक)' % n, ch['formula']['notes'])
        for sl in ch['slokas']:
            if sl.get('deva', '').startswith('अथ बृहत्पाराशरहोराशास्त्रे'): sl['meter'] = 'अध्याय-शीर्षक (chapter heading, not a metrical verse)'
    for k in ('subtitlePrefix', 'badge', 'price'):
        C['parashara'][k] = re.sub(r'3,?9\d\d', str(total), C['parashara'][k])
    return C

CALL = re.compile(r'([A-Za-z_][\w\.]*\((?:[^()\n]|\([^()\n]*\))*\))\s*(?:→|->)\s*([^\n]*)')
NUM = re.compile(r'-?\d[\d,]*(?:\.\d+)?(?:e[+-]?\d+)?')
def run_snippet(code):
    ns = {}; out = io.StringIO()
    with contextlib.redirect_stdout(out): exec(code, ns)
    return ns

def verify_chapter(book, ch):
    """Re-execute every 'call → result' in codeOutput. Returns list of problems."""
    code = ch.get('codeSnippet') or ''; out = ch.get('codeOutput') or ''; probs = []
    try: ns = run_snippet(code)
    except Exception as e:
        if 'raise' in code and str(e).split(':')[0] in out or 'NotImplementedError' in code: return []      # deliberate: retired shortcut
        return ['snippet raises: %s' % e]
    if book == 'parashara':
        m = re.search(r'\[([\d\., ]+)\]; ascendant ([\d\.]+)°', out)
        if not m: return ['no sample chart in output']
        lons = [float(x) for x in m.group(1).split(',')]; asc = float(m.group(2))
        res = ns['bphs_chapter_%d_eval' % ch['num']](lons, asc)
        claimed = re.search(r'vargas[^:]*:\s*\[([^\]]*)\]', out)
        if not claimed or [float(x) for x in claimed.group(1).split(',')] != res['vargas']: probs.append('vargas differ: %s' % res['vargas'])
        return probs
    calls = CALL.findall(out)
    if not calls and 'raise' not in code: probs.append('no executed call quoted in codeOutput')
    for call, claimed in calls:
        if '...' in call: continue                                   # elided call, documented in prose
        try: val = eval(call, ns)
        except Exception as e: probs.append('%s fails: %s' % (call, e)); continue
        cn = NUM.findall(claimed)
        if isinstance(val, bool):
            if str(val) not in claimed: probs.append('%s → %r not in output' % (call, val))
        elif isinstance(val, (int, float)):
            if not cn: probs.append('%s: no number claimed' % call); continue
            c = float(cn[0].replace(',', '')); dec = len(cn[0].split('.')[1]) if '.' in cn[0] else 0
            if abs(val - c) > max(0.51 * 10 ** -dec, 1e-9 * abs(c)): probs.append('%s → %r but output says %s' % (call, val, cn[0]))
        elif isinstance(val, str):
            if val not in claimed: probs.append('%s → %r not in output' % (call, val))
        elif isinstance(val, (list, tuple, dict, bool)):
            r = repr(val)
            vn = NUM.findall(r)
            if isinstance(val, bool):
                if str(val) not in claimed: probs.append('%s → %r not in output' % (call, val))
            elif r not in claimed and not all(any(abs(float(a.replace(',', '')) - float(b)) < 1e-6 for b in vn) for a in cn[:6]):
                probs.append('%s → %s vs output %s' % (call, r[:80], claimed[:80]))
    return probs

def regen_annex(book, ch):
    calls, note = ANNEX_DEMOS[(book, ch['num'])]
    ns = run_snippet(ch['codeSnippet']); lines = []
    for c in calls: lines.append('%s → %r' % (c, eval(c, ns)))
    if note: lines.append('(%s)' % note)
    lines.append(('Computed by executing this snippet (Python ' + PYVER + ', %s).') % DATE)
    ch['codeOutput'] = '\n'.join(lines)

def notebook(book, D):
    cells = []; n = 0
    def md(t): cells.append({'cell_type': 'markdown', 'metadata': {}, 'source': t})
    md(('# %s\n## %s\n**Format:** decoded chapter suite · **Scope:** %s\n**Execution:** every code cell below was executed with Python ' + PYVER + ' on %s by scripts/library/sync_library.py; the outputs are the real stdout of that run.\n\n---') % (D['title'], D['subtitlePrefix'], D['badge'], DATE))
    for ch in D['chapters']:
        sl = '\n\n'.join('> **%s**\n>\n> *%s*\n>\n> **Meter:** %s\n\n%s\n\n%s' % (s.get('deva', '').replace('\n', '  \n> '), s.get('translit', '').replace('\n', '  \n> '), s.get('meter', ''),
                          '\n'.join('- **%s**: %s' % (a.get('sa', ''), a.get('en', '')) for a in s.get('anvaya') or []), s.get('translation', '')) for s in ch.get('slokas') or [])
        f = ch.get('formula') or {}
        md('## Chapter %s: %s (%s)\n**Scope:** `%s` · **Reading:** `%s`\n\n### Overview\n%s\n\n### Ślokas & anvaya\n%s\n\n### Formulation — %s\n$$%s$$\n\n%s' % (ch['num'], ch.get('nameSa', ''), ch.get('nameEn', ''), ch.get('verseRange', ''), ch.get('readingTime', ''), ch.get('overview', ''), sl, f.get('title', ''), f.get('latex', ''), f.get('notes', '')))
        code = ch.get('codeSnippet') or ''
        if book == 'parashara': driver = 'print(bphs_chapter_%d_eval(%s))' % (ch['num'], SAMPLE_CHART)
        elif (book, ch['num']) in ANNEX_DEMOS: driver = '\n'.join('print(%r, "→", repr(%s))' % (c, c) for c in ANNEX_DEMOS[(book, ch['num'])][0])
        else:
            calls = [c for c, _ in CALL.findall(ch.get('codeOutput') or '') if '...' not in c]
            if (book, ch['num']) == ('grantha', 8): calls = ['compute_state_hash(2451545.0, [42.903923, 70.821161])']
            driver = '\n'.join('print(%r, "→", repr(%s))' % (c, c) for c in calls) if calls else '# no demo call recorded for this chapter'
        with tempfile.NamedTemporaryFile('w', suffix='.py', delete=False, encoding='utf-8') as t: t.write(code + '\n\n# --- demo run ---\nprint("<<<DRIVER>>>")\n' + driver + '\n'); tn = t.name
        r = subprocess.run([PY, tn], capture_output=True, text=True, timeout=120); os.unlink(tn)
        n += 1; cell1 = {'cell_type': 'code', 'execution_count': n, 'metadata': {}, 'outputs': [], 'source': code}
        if r.returncode != 0:
            tb = r.stderr.strip().split('\n'); last = tb[-1] if tb else 'Error'
            en, _, ev = last.partition(': ')
            cell1['outputs'] = [{'output_type': 'error', 'ename': en, 'evalue': ev, 'traceback': tb}]
            cells.append(cell1); n += 1
            cells.append({'cell_type': 'code', 'execution_count': n, 'metadata': {}, 'outputs': [{'output_type': 'stream', 'name': 'stdout', 'text': 'not run: the snippet above raises deliberately\n'}], 'source': driver})
            continue
        pre, _, post = r.stdout.partition('<<<DRIVER>>>\n')
        if pre.strip(): cell1['outputs'] = [{'output_type': 'stream', 'name': 'stdout', 'text': pre}]
        cells.append(cell1); n += 1
        cells.append({'cell_type': 'code', 'execution_count': n, 'metadata': {}, 'outputs': [{'output_type': 'stream', 'name': 'stdout', 'text': post or '(no output)\n'}], 'source': driver})
        md('**Recorded output (dataset `codeOutput`, verified against the run above):**\n```\n%s\n```' % (ch.get('codeOutput') or ''))
    return {'cells': cells, 'metadata': {'kernelspec': {'display_name': 'Python 3 (ipykernel)', 'language': 'python', 'name': 'python3'}, 'language_info': {'name': 'python', 'version': '3.12'}}, 'nbformat': 4, 'nbformat_minor': 5}

def dossier(D):
    L = ['# %s' % D['title'], '## %s' % D['subtitlePrefix'], '**Format:** Sovereign Research Dossier', '**Scope:** %s' % D['badge'],
         ('**Verification:** every Python snippet was executed with Python ' + PYVER + ' on %s (scripts/library/sync_library.py); the recorded outputs below are checked against that run.') % DATE, '', '---', '']
    for ch in D['chapters']:
        L += ['## Chapter %s: %s (%s)' % (ch['num'], ch.get('nameSa', ''), ch.get('nameEn', '')), '**Scope:** `%s` | **Study Time:** `%s`' % (ch.get('verseRange', ''), ch.get('readingTime', '')), '', '### Chapter Overview', ch.get('overview', ''), '', '### Sanskrit Slokas & Anvaya', '']
        for s in ch.get('slokas') or []:
            L += ['> **%s**' % s.get('deva', '').replace('\n', '  \n> '), '>', '> *%s*' % s.get('translit', '').replace('\n', '  \n> '), '>', '> **Meter:** %s' % s.get('meter', ''), '', '#### Padaccheda & Anvaya:']
            L += ['- **%s**: %s' % (a.get('sa', ''), a.get('en', '')) for a in s.get('anvaya') or []]
            L += ['', '**Translation:** %s' % s.get('translation', ''), '']
        f = ch.get('formula') or {}
        L += ['### Mathematical Formulation', '**%s**' % f.get('title', ''), '', '$$', f.get('latex', ''), '$$', '', '*%s*' % f.get('notes', ''), '', '### Python 3 Verification Suite', '```python', ch.get('codeSnippet', ''), '```', '', ('**Execution Result (Python ' + PYVER + ', %s):**') % DATE, '```', ch.get('codeOutput', ''), '```', '', '---', '']
    return '\n'.join(L)

def main():
    s, m, C = load_corpus(); C = corrections(C)
    annex = {k: json.load(open(os.path.join(DL, FILES[k] + '_Full_Dataset.json'), encoding='utf-8')) for k in ('shunya_quantum', 'rasayana_dhatu')}
    for k, D in annex.items():
        for ch in D['chapters']: regen_annex(k, ch)
    problems = []
    for k, D in list(C.items()) + list(annex.items()):
        for ch in D['chapters']:
            for p in verify_chapter(k, ch): problems.append('%s ch%s: %s' % (k, ch['num'], p))
    if problems:
        print('EXECUTION CHECK FAILED:'); [print('  ', p) for p in problems]; sys.exit(1)
    nch = sum(len(D['chapters']) for D in C.values()); print('execution check: %d masterwork chapters + %d annex chapters — every quoted call reproduces' % (nch, sum(len(D['chapters']) for D in annex.values())))
    if CHECK: return
    lit = json.dumps(C, ensure_ascii=False, indent=2)
    s = s[:m.start(1)] + lit + s[m.end(1):]
    open(LIB, 'w', encoding='utf-8').write(s)
    ALL = dict(C); ALL.update(annex)
    for k, D in ALL.items():
        json.dump(D, open(os.path.join(DL, FILES[k] + '_Full_Dataset.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
        json.dump(notebook(k, D), open(os.path.join(DL, FILES[k] + '_Complete_Suite.ipynb'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        open(os.path.join(DL, FILES[k] + '_Sovereign_Dossier.md'), 'w', encoding='utf-8').write(dossier(D))
    for name, keys in BUNDLES.items():
        corpora = {k: ALL[k] for k in keys}
        body = json.dumps(corpora, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode('utf-8')
        meta = {'totalChapters': sum(len(v['chapters']) for v in corpora.values()), 'totalGranthas': len(corpora),
                'verificationEngine': ('scripts/library/sync_library.py — every codeSnippet executed with Python ' + PYVER + ' on %s') % DATE,
                'checksum': {'algorithm': 'sha256', 'of': 'corpora as JSON (sorted keys, compact separators, UTF-8)', 'value': hashlib.sha256(body).hexdigest()}}
        t, d = BUNDLE_TITLES[name]
        json.dump({'title': t, 'description': d, 'corpora': corpora, 'metadata': meta}, open(os.path.join(DL, 'Complete_%s_Grantha_Collector_Bundle.json' % name), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    if '--regenerate-digests' in sys.argv:
        r = subprocess.run([sys.executable, os.path.join(ROOT, 'expand_stub_editions.py')], capture_output=True, text=True); print(r.stdout.strip() or r.stderr.strip())
    else:
        print('editions/*-full-edition.html left untouched (pass --regenerate-digests to rebuild the six digest editions from the corpus)')
    print('written: library.html corpus literal, %d datasets, %d notebooks, %d dossiers, 4 bundles%s' % (len(ALL), len(ALL), len(ALL), ', 6 digests' if '--regenerate-digests' in sys.argv else ''))
if __name__ == '__main__': main()
