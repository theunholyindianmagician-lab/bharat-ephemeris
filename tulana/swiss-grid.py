import json, sys, swisseph as s
s.set_ephe_path('/Users/theunholyindianmagician/Projects/_ARCHIVED-ENGINES-2026/astro-saas/ephe')
D = json.load(open('/Users/theunholyindianmagician/Desktop/BHARAT-SOVEREIGN-ENGINE/data/de440-reference.json'))
jds = D['jd'][::7]
B = {'sun': s.SUN, 'moon': s.MOON, 'mercury': s.MERCURY, 'venus': s.VENUS, 'mars': s.MARS, 'jupiter': s.JUPITER, 'saturn': s.SATURN, 'rahu': s.MEAN_NODE}
out = {'jd': jds, 'lon': {}, 'lat': {}, 'flags': set(), 'ayanLahiri': []}
s.set_sid_mode(s.SIDM_LAHIRI)
for k in B: out['lon'][k] = []; out['lat'][k] = []
for jd in jds:                                         # jd is TT (DE440's TDB; TT − TDB < 2 ms)
    for k, b in B.items():
        r, f = s.calc(jd, b, s.FLG_SWIEPH)             # apparent, true equinox & ecliptic of date (tropical)
        out['flags'].add(f & 7); out['lon'][k].append(r[0]); out['lat'][k].append(r[1])
    out['ayanLahiri'].append(s.get_ayanamsa_ex(jd, s.FLG_SWIEPH)[1])
out['flags'] = sorted(out['flags'])
json.dump(out, open('/tmp/res/swiss-grid.json', 'w'))
print(len(jds), 'epochs', jds[0], '→', jds[-1], 'ephemeris flag(s)', out['flags'], '(2 = Swiss DE431 files)')
