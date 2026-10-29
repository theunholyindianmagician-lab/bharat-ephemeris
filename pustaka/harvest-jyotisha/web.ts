// harvest-jyotisha/web.ts — Khaṇḍa IV of edition 2: what bharat-ephemeris-web computes for the charts of gen-jyotisha.cjs. Run by the
// generator with the site's own vite-node and a config of the generator's that maps its "@/" alias, cwd = the site, one argument: the same
// JSON input as sphuta.mts; JSON on stdout. Read-only.
import { readFileSync } from 'node:fs'
const W = '/Users/theunholyindianmagician/Projects/bharat-ephemeris-web/lib/'
const { computeChart } = await import(W + 'chart.ts')
const SB: any = await import(W + 'shadbala.ts'), AVS: any = await import(W + 'avastha.ts'), DC: any = await import(W + 'dasha-catalog.ts')
const TJ: any = await import(W + 'tajika.ts'), JM: any = await import(W + 'jaimini.ts'), YG: any = await import(W + 'yogas.ts'), DS: any = await import(W + 'dosha.ts')
const VG: any = await import(W + 'varga.ts')
const IN = JSON.parse(readFileSync(process.argv[2], 'utf8')), S = IN.site
const out: any = { engine: 'bharat-ephemeris-web', moments: [] }
out.catalog = DC.DASHA_CATALOG.map((d: any) => ({ slug: d.slug, sa: d.sa, iast: d.iast, en: d.en, cycleYears: d.cycleYears, periodCount: d.periodCount, source: d.source }))
out.vargaCodes = Object.keys(VG).filter((k) => /VARGA|CODES|LIST/i.test(k))
out.castsFull = Object.fromEntries(['Sūrya', 'Candra', 'Maṅgala', 'Budha', 'Guru', 'Śukra', 'Śani', 'Rāhu', 'Ketu'].map((g) => [g, Array.from({ length: 12 }, (_, h) => h + 1).filter((h) => SB.castsFullAspect(g, 0, h - 1))]))
for (const [y, m, d, h, mi] of IN.moments) {
  const c: any = computeChart({ year: y, month: m, day: d, hour: h, minute: mi, lat: S.lat, lon: S.lon, tzHours: S.tz, extendedVargas: true } as any)
  const o: any = { when: [y, m, d, h, mi], jd_utc: c.jd_utc, ayan: c.ayanamsha_deg, lagna: c.lagna.sidereal_deg }
  o.grahas = c.grahas.map((g: any) => ({ key: g.iast, lon: g.sidereal_deg, rashi: g.rashi.idx, dignity: g.dignity, retro: g.retrograde, pada: g.nakshatra_pada }))
  o.bhavas = JSON.parse(JSON.stringify(c.bhavas)); o.vargas = JSON.parse(JSON.stringify(c.vargas)); o.extended = JSON.parse(JSON.stringify(c.extended_vargas ?? null))
  o.ashtakavarga = JSON.parse(JSON.stringify(c.ashtakavarga)); o.yogas = JSON.parse(JSON.stringify(c.yogas)); o.arudhas = JSON.parse(JSON.stringify(c.arudhas))
  o.chara = JSON.parse(JSON.stringify(c.chara_karakas)); o.naisargika = JSON.parse(JSON.stringify(c.naisargika_karakas)); o.avasthas = JSON.parse(JSON.stringify(c.avasthas)); o.dasha = JSON.parse(JSON.stringify(c.dasha))
  const sun = c.grahas.find((g: any) => g.iast === 'Sūrya').sidereal_deg, moon = c.grahas.find((g: any) => g.iast === 'Candra').sidereal_deg
  const waxing = ((moon - sun + 360) % 360) <= 180
  o.shadbala = c.grahas.filter((g: any) => !['Rāhu', 'Ketu'].includes(g.iast)).map((g: any) => ({ key: g.iast, ...SB.calcShadbala(g, c.lagna.rashi.idx, c.grahas, waxing, 0) }))
  try { o.tajikaAspects = TJ.tajikaAspects(c.grahas.map((g: any) => ({ graha: g.iast, sidereal_deg: g.sidereal_deg, lon: g.sidereal_deg, key: g.iast }))) } catch (e: any) { o.tajikaErr = String(e).slice(0, 200) }
  try { o.doshas = JSON.parse(JSON.stringify(DS.computeDoshas(c))) } catch (e: any) { o.doshaErr = String(e).slice(0, 200) }
  out.moments.push(o)
}
process.stdout.write(JSON.stringify(out))
