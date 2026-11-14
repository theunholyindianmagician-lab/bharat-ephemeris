# harvest-jyotisha/ghadi.py — Khaṇḍa IV of edition 2: what vedic-ghadi computes for the charts of gen-jyotisha.cjs. Run by the
# generator with vedic-ghadi's own interpreter, isolated (-I), from outside every repository: one argument, the same JSON input
# as sphuta.mts; JSON on stdout. Read-only: it imports the package and calls it.
import sys, json, math, os
sys.path.insert(0, os.path.join(os.environ.get('GHADI_ROOT', '/Users/theunholyindianmagician/Projects/vedic-ghadi/'), 'backend'))   # the generator passes an export of the commit
from vedic_ghadi import drik, substrate, aspects, bhava, avastha, shadbala, ashtakavarga, vargas, vimshottari, jaimini, yogas, upagraha, vimshopaka, maitri, varshaphala
IN = json.load(open(sys.argv[1])); S = IN['site']; LAT, LON, TZ = S['lat'], S['lon'], S['tz']
EN = {'surya': 'Sun', 'candra': 'Moon', 'mangala': 'Mars', 'budha': 'Mercury', 'guru': 'Jupiter', 'shukra': 'Venus', 'shani': 'Saturn', 'rahu': 'Rahu', 'ketu': 'Ketu'}
def jd_of(y, m, d, h=5, mi=30):
    a = (14 - m) // 12; yy = y + 4800 - a; mm = m + 12 * a - 3
    jdn = d + (153 * mm + 2) // 5 + 365 * yy + yy // 4 - yy // 100 + yy // 400 - 32045
    return jdn - 0.5 + (h + mi / 60 - TZ) / 24
def clean(x):
    if isinstance(x, float): return x if math.isfinite(x) else None
    if isinstance(x, dict): return {str(k): clean(v) for k, v in x.items()}
    if isinstance(x, (list, tuple, set)): return [clean(v) for v in x]
    if isinstance(x, (int, str, bool)) or x is None: return x
    return str(x)
def chart_at(jd):
    K = substrate.jd_to_kali_civil_days(jd); pos = drik.drik_graha_longitudes(K)
    jd_tt = drik.jd_ut_to_tt(jd); ayan = drik.ayanamsha(jd_tt)
    lagna = (drik.apparent_ascendant_deg(jd, LAT, LON) - ayan) % 360
    return K, pos, lagna, ayan
out = {'engine': 'vedic-ghadi', 'moments': [], 'daily': []}
out['rules'] = {'curve': [aspects.drsti_virupa('Sun', x) for x in range(361)], 'special': clean(aspects.SPECIAL_ASPECTS), 'specialNodes': clean(aspects.SPECIAL_ASPECTS_WITH_NODES),
                'specialModes': clean(aspects.SPECIAL_MODES), 'vargaMeta': clean(vargas.varga_metadata()), 'vimshopakaSchemes': clean(list(vimshopaka.SCHEMES.keys())),
                'kalaParts': list(shadbala.KALA_PARTS), 'sthanaParts': list(shadbala.STHANA_PARTS), 'six': list(shadbala.SIX_BALAS)}
for (y, m, d, h, mi) in IN['moments']:
    jd = jd_of(y, m, d, h, mi); K, pos, lagna, ayan = chart_at(jd); sp = {g: drik.drik_graha_speed(g, K) for g in pos}
    o = {'when': [y, m, d, h, mi], 'jdUT': jd, 'pos': pos, 'speeds': sp, 'lagna': lagna, 'ayan': ayan, 'vakri': {g: drik.is_vakri(g, K) for g in pos}}
    o['drsti'] = clean(aspects.graha_drsti_matrix(pos, mode='virupa')); o['drstiWhole'] = clean(aspects.graha_drsti_matrix(pos, mode='virupa', special='whole_sign'))
    o['drstiBool'] = clean(aspects.graha_drsti_matrix(pos, mode='whole_sign'))
    mc = upagraha.sidereal_midheaven_deg(jd, LON)
    o['mc'] = mc; o['bhava'] = {'whole_sign': bhava.bhava_cusps(lagna, 'whole_sign'), 'sripati': bhava.bhava_cusps(lagna, 'sripati', mc_lon=mc), 'sripati_equal_quadrants': bhava.bhava_cusps(lagna, 'sripati')}
    o['house'] = {s: {g: bhava.house_of(pos[g], lagna, s, **({'mc_lon': mc} if s == 'sripati' else {})) for g in pos} for s in ('whole_sign', 'sripati')}
    ch = avastha.make_chart(pos, lagna, {g: o['vakri'][g] for g in pos})
    o['avastha'] = clean(avastha.avastha_report(ch))
    chart = {'positions': pos, 'speeds': sp, 'lagna': lagna, 'jd': jd, 'lat': LAT, 'lon': LON, 'tz': TZ}
    for sch in ('whole_sign', 'sripati'):
        try: o['bhavaBala_' + sch] = clean(bhava.bhava_bala(chart, scheme=sch, **({'mc_lon': mc} if sch == 'sripati' else {})))
        except Exception as e: o['bhavaBalaErr_' + sch] = str(e)[:300]
    o['sayanadi'] = {}
    for g in ('Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'):
        try: o['sayanadi'][g] = clean(avastha.sayanadi(g, ch))
        except Exception as e: o['sayanadi'][g] = 'ERR ' + str(e)[:120]
    try: o['shadbala'] = clean(shadbala.shadbala(chart))
    except Exception as e: o['shadbalaErr'] = str(e)[:400]
    o['av'] = clean(ashtakavarga.compute_bhinna_sarva(pos, lagna))
    try: o['avSodhana'] = clean(ashtakavarga.compute_sodhana(pos, lagna))
    except Exception as e: o['avSodhanaErr'] = str(e)[:300]
    o['vargas'] = {g: vargas.compute_all_vargas(pos[g]) for g in pos}; o['vargas']['Lagna'] = vargas.compute_all_vargas(lagna)
    o['vimshopaka'] = {g: clean(vimshopaka.vimshopaka(g, pos[g])) for g in ('Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn')}
    o['dasha'] = {'birth': clean(vimshottari.dasha_at(jd, pos['Moon'], jd + 1e-6)), 'plus10': clean(vimshottari.dasha_at(jd, pos['Moon'], jd + 3652.5))}
    o['chara'] = clean(jaimini.chara_karakas(pos)); o['chara7'] = clean(jaimini.chara_karakas(pos, scheme='seven'))
    ls = int(lagna // 30)
    try: o['arudha'] = clean(jaimini.all_arudhas(ls, pos)); o['upapada'] = clean(jaimini.upapada(ls, pos)); o['karakamsa'] = clean(jaimini.karakamsa(pos))
    except Exception as e: o['jaiminiErr'] = str(e)[:300]
    o['yogas'] = clean(yogas.detect_yogas({'positions': pos, 'lagna': lagna}))
    o['upagraha'] = clean(upagraha.upagrahas(jd, LAT, LON, TZ))
    o['maitri'] = clean(maitri.compound_table(maitri.signs_from_longitudes(pos)))
    tj = []
    names = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn']
    for i, a in enumerate(names):
        for b in names[i + 1:]:
            try: tj.append([a, b, clean(varshaphala.tajika_aspect(pos[a], pos[b], a, b))])
            except Exception as e: tj.append([a, b, 'ERR ' + str(e)[:80]])
    o['tajika'] = tj
    out['moments'].append(o)
for (y, m, d) in IN['daily']:
    jd = jd_of(y, m, d); K, pos, lagna, ayan = chart_at(jd)
    out['daily'].append({'date': [y, m, d], 'pos': pos, 'lagna': lagna, 'drsti': clean(aspects.graha_drsti_matrix(pos, mode='virupa'))})
sys.stdout.write(json.dumps(clean(out)))
