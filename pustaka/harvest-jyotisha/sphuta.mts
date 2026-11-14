// harvest-jyotisha/sphuta.mts — Khaṇḍa IV of edition 2: what sphuta computes for the charts of gen-jyotisha.cjs. Run by the
// generator (node --experimental-strip-types, cwd = sphuta) with one argument, a JSON file {moments:[[y,m,d,h,min]…], daily:[[y,m,d]…],
// site:{lat,lon,tz,name}}; writes JSON to stdout. Read-only: it imports the engine's modules and calls them.
import { readFileSync } from 'node:fs';
const E = (process.env.SPHUTA_ROOT || '/Users/theunholyindianmagician/Projects/sphuta/') + 'engine-src/';   // the generator passes an export of the commit
const I: any = await import(E + 'index.ts'), D: any = await import(E + 'L7-yoga/drishti.ts'), SB: any = await import(E + 'L6-bala/shadbala.ts');
const AV: any = await import(E + 'L6-bala/ashtakavarga.ts'), V: any = await import(E + 'L4-vibhaga/varga.ts'), VD: any = await import(E + 'L5-kalacakra/vimshottari.ts');
const OD: any = await import(E + 'L5-kalacakra/other-dashas.ts'), KJ: any = await import(E + 'L7-yoga/karaka-jaimini.ts'), VL: any = await import(E + 'L7-yoga/vishesh-lagna.ts');
const YC: any = await import(E + 'L7-yoga/yoga-catalog.ts'), SY: any = await import(E + 'L7-yoga/special-yogas.ts'), SH: any = await import(E + 'L4-vibhaga/sahama.ts');
const PU: any = await import(E + 'L4-vibhaga/pushkara.ts'), MB: any = await import(E + 'L4-vibhaga/mrityu-bhaga.ts'), KD: any = await import(E + 'L7-yoga/kuja-dosha.ts');
const AB: any = await import(E + 'L6-bala/amsha-bala.ts'), IK: any = await import(E + 'L6-bala/ishta-kashta.ts'), KK: any = await import(E + 'L4-vibhaga/kakshya.ts');
const IN = JSON.parse(readFileSync(process.argv[2], 'utf8')), S = IN.site;
const G9 = ['surya', 'candra', 'mangala', 'budha', 'guru', 'shukra', 'shani', 'rahu', 'ketu'], G7 = G9.slice(0, 7);
const strip = (x: any): any => JSON.parse(JSON.stringify(x, (k, v) => (k === 'derivation' || k === 'pramana' ? undefined : v)));
const skyAt = (y: number, m: number, d: number, h = 5, mi = 30) => I.computeAkashaFresh(I.birthData({ year: y, month: m, day: d, hour: h, minute: mi, tzOffsetHours: S.tz, latDeg: S.lat, lonDeg: S.lon, name: S.name }));
const lonOf = (sky: any) => Object.fromEntries(G9.map((g) => [g, sky.grahas[g].nirayanaLonDeg]));
const waxing = (lon: any) => ((lon.candra - lon.surya + 360) % 360) < 180;
function drishtiOf(sky: any, lon: any) {
  const dm = D.drishtiMatrix({ lonDeg: lon, lagnaLonDeg: sky.lagnaDeg, waxingMoon: waxing(lon) });
  const cells = dm.grahaDrishti.map((c: any) => [c.from, c.to, c.houseDist, c.virupa, c.special ? 1 : 0, +c.sphutaVirupa.toFixed(4)]);
  // graha → bhāva: each caster's sphuṭa-dṛṣṭi on the twelve bhāva-madhyas of equal houses from the lagna degree (BPHS 26.6–13 at the madhya)
  const bh = G7.concat(['rahu', 'ketu']).filter((g) => D.CASTING_GRAHAS.includes(g)).map((g) => [g, Array.from({ length: 12 }, (_, i) => +D.sphutaDrishti(g, lon[g], (sky.lagnaDeg + 30 * i) % 360).virupa.toFixed(3))]);
  return { cells, received: dm.received.map((r: any) => [r.graha, r.totalVirupa, +r.netDrkVirupa.toFixed(4)]), lagna: strip(dm.lagna), bhava: bh, citation: dm.citation };
}
const out: any = { engine: 'sphuta', moments: [], daily: [] };
out.rules = { base: Array.from({ length: 12 }, (_, i) => D.basePartialVirupa(i + 1)), special: D.SPECIAL_FULL_HOUSES, nodeFull: D.NODE_FULL_HOUSES, full: D.FULL_VIRUPA, casting: D.CASTING_GRAHAS,
  curve: Array.from({ length: 361 }, (_, x) => +D.sphutaDrishtiGenericVirupa(x).toFixed(6)),
  specialCurve: Object.fromEntries(['mangala', 'guru', 'shani', 'surya'].map((g) => [g, Array.from({ length: 361 }, (_, x) => +D.sphutaDrishti(g, 0, x).virupa.toFixed(6))])) };
for (const [y, m, d, h, mi] of IN.moments) {
  const sky: any = skyAt(y, m, d, h, mi), lon = lonOf(sky), jd = sky.time.jdUT, o: any = { when: [y, m, d, h, mi], jdUT: jd, lagna: sky.lagnaDeg, ayan: sky.ayanamsaVariant, kernel: sky.kernelMode };
  o.grahas = Object.fromEntries(G9.map((g) => { const x = sky.grahas[g]; return [g, { lon: x.nirayanaLonDeg, lat: x.latitudeDeg, nak: x.nakshatraIndex, pada: x.pada, speed: x.motion ? x.motion.lonPerDay : null, retro: x.motion ? x.motion.retrograde : null }]; }));
  o.motionKeys = Object.keys(sky.grahas.budha.motion || {});
  o.bhava = Object.fromEntries(Object.entries(sky.lagnaBhava.systems).map(([k, v]: any) => [k, v.cuspsNirayanaDeg]));
  o.drishti = drishtiOf(sky, lon);
  const sb = SB.computeShadbala(sky.time, sky.sthana, { lonDeg: lon }); o.shadbala = strip(sb);
  const sbDefault = SB.computeShadbala(sky.time, sky.sthana); o.shadbalaDefaultLon = Object.fromEntries(G7.map((g) => [g, sbDefault[g].nirayanaLonDeg]));
  const avIn = { grahaRashi: Object.fromEntries(G7.map((g) => [g, Math.floor(lon[g] / 30)])), lagnaRashi: Math.floor(sky.lagnaDeg / 30) };
  const av = AV.computeAshtakavarga(avIn); o.av = { bav: Object.fromEntries(Object.entries(av.bav).map(([k, v]: any) => [k, v.bindus])), sav: (av.sav && (av.sav.bindus || av.sav)) || null, keys: Object.keys(av) };
  try { o.avShodhana = strip(av.shodhana || null); } catch { o.avShodhana = null; }
  o.vargas = Object.fromEntries(G9.concat(['lagna']).map((g) => [g, V.allVargas(g === 'lagna' ? sky.lagnaDeg : lon[g]).map((p: any) => [p.varga, p.rashiIndex])]));
  o.vargaRules = V.allVargas(10).map((p: any) => [p.varga, p.name, p.rule, p.citation]);
  o.vimshopaka = Object.fromEntries(G7.map((g) => [g, +V.vimshopakaBala(g, lon[g]).total.toFixed(4)]));
  const birth = VD.vimshottariBirthState(lon.candra, jd); o.vimBirth = strip(birth);
  const st = (q: number) => { const s = VD.dashaAt(lon.candra, jd, q); return ['maha', 'antara', 'pratyantara', 'sukshma', 'prana'].map((l) => s[l] && [l, s[l].lord, s[l].startISO, s[l].endISO]).filter(Boolean); };
  o.vimAt = { birth: st(jd + 1e-6), plus10: st(jd + 3652.5) };
  const odIn = { birthJD: jd, moonLonDeg: lon.candra, lagnaLonDeg: sky.lagnaDeg, grahaRashi: Object.fromEntries(G7.concat(['rahu']).map((g) => [g, Math.floor(lon[g] / 30)])) };
  o.od = OD.surveyEligibility(odIn).map((e: any) => { const r: any = { system: e.system, eligible: e.eligible, reason: e.reason ?? e.basis ?? null };
    if (e.eligible) { try { const tree = OD.computeOtherDasha(e.system, odIn); const s = OD.otherDashaAt(tree, jd + 3652.5); r.at10 = strip(s); } catch (err: any) { r.err = String(err).slice(0, 200); } } return r; });
  o.chara = KJ.charaKarakas(lon, 8).karakas.map((k: any) => [k.abbrev, k.graha, +k.advancementDeg.toFixed(4)]);
  o.chara7 = KJ.charaKarakas(lon, 7).karakas.map((k: any) => [k.abbrev, k.graha]);
  o.arudha = KJ.arudhaPadas(sky.lagnaDeg, lon).padas.map((p: any) => [p.name, p.padaRashiIndex, p.exceptionApplied]);
  try { const td = SB.trueDayAt(jd, sky.sthana); o.trueDayKeys = td ? Object.keys(td) : null; o.trueDay = td && strip(td); } catch (e: any) { o.trueDayErr = String(e).slice(0, 200); }
  o.vlagnaFallback = strip(VL.computeVisheshaLagna(sky));
  // with the sunrise that precedes the moment (sphuta's own trueDayAt) and the Sun's place at that sunrise
  try { const td = SB.trueDayAt(jd, sky.sthana), rise = td.riseJdUT <= jd ? td.riseJdUT : null;
    if (rise != null) { const d = new Date((rise - 2440587.5) * 864e5);
      const skyR: any = I.computeAkashaFresh(I.birthData({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), hour: d.getUTCHours(), minute: d.getUTCMinutes(), second: d.getUTCSeconds() + d.getUTCMilliseconds() / 1000, tzOffsetHours: 0, latDeg: S.lat, lonDeg: S.lon }));
      o.sunrise = { jdUT: rise, sunLon: skyR.grahas.surya.nirayanaLonDeg, hours: (jd - rise) * 24 };
      o.vlagna = strip(VL.computeVisheshaLagna(sky, { sunLonAtSunriseDeg: o.sunrise.sunLon, hoursSinceSunrise: o.sunrise.hours })); } } catch (e: any) { o.vlagnaErr = String(e).slice(0, 200); }
  const ye = YC.evaluateYogasFromAkasha(sky); o.yogas = { count: ye.results.length, present: ye.results.filter((r: any) => r.present).map((r: any) => [r.id, r.name, r.category, r.citation, r.participants]), categories: [...new Set(ye.results.map((r: any) => r.category))], nabhasa: strip(ye.nabhasaWinner) };
  o.specialYogas = strip(SY.computeSpecialYogas(sky)); o.sahama = SH.computeSahamas(sky).map((s: any) => [s.name, s.nameDeva, +s.lonDeg.toFixed(4), s.graha_a, s.graha_b]);
  o.pushkara = strip(PU.computePushkara(sky)); o.mrityu = strip(MB.computeMrityuBhaga(sky)); o.kuja = strip(KD.computeKujaDosha(sky));
  o.amsha = strip(AB.computeAmshaBala(sky)); o.ishta = strip(IK.computeIshtaKashta(sky)); o.kakshya = strip(KK.computeKakshya(sky));
  out.moments.push(o);
}
for (const [y, m, d] of IN.daily) { const sky: any = skyAt(y, m, d), lon = lonOf(sky), dr = drishtiOf(sky, lon); out.daily.push({ date: [y, m, d], lon, lagna: sky.lagnaDeg, cells: dr.cells, bhava: dr.bhava }); }
process.stdout.write(JSON.stringify(out));
