// TypeScript declarations for @vakyantra/bharat-ephemeris (v3.0.0)
// Pure integer and exact rational Surya-Siddhanta engine (Eka-Yantra, N = 30^8 spandas per turn)

export interface Rational {
  readonly num: bigint;
  readonly den: bigint;
  add(other: Rational | bigint | number): Rational;
  sub(other: Rational | bigint | number): Rational;
  mul(other: Rational | bigint | number): Rational;
  div(other: Rational | bigint | number): Rational;
  toNumber(): number;
}

export interface ProvenanceVal<T> {
  readonly value: T;
  readonly sutra: string;
  readonly pramana: string;
  readonly source: string;
}

export type GrahaKey =
  | "sun"
  | "moon"
  | "mars"
  | "mercury"
  | "jupiter"
  | "venus"
  | "saturn"
  | "rahu"
  | "ketu";

export type SunriseRuleKey = "patha" | "sphere" | "refracted" | "drk";

export interface GrahaPlace {
  readonly lon: number;
  readonly lat: number;
  readonly speed: number;
  readonly retrograde: boolean;
  readonly meanLon?: number;
}

export type GrahaMap = {
  readonly [K in GrahaKey]: GrahaPlace;
} & {
  readonly jd?: number;
  readonly disclaimer?: string;
  readonly rahuKetuSeparationMinus180Deg?: number;
};

export interface SunriseOptions {
  sunrise?: SunriseRuleKey;
  [key: string]: unknown;
}

export interface LagnaResult {
  readonly lagna: number;
  readonly madhyaLagna?: number;
  readonly ramc?: number;
  readonly ayanamsha?: number;
  readonly [key: string]: unknown;
}

export interface OmniPlanetReport {
  readonly trueLongitudeDeg: number;
  readonly meanLongitudeDeg?: number;
  readonly latitudeDeg?: number;
  readonly dailyMotionDeg?: number;
  readonly retrograde?: boolean;
  readonly [key: string]: unknown;
}

export interface OmniCosmicReport {
  readonly disclaimer: string;
  readonly planets: Record<string, OmniPlanetReport>;
  readonly [key: string]: unknown;
}

export interface SiteCoords {
  readonly latitude: number;
  readonly deshantara: number;
  readonly lonEast?: number;
  readonly [key: string]: unknown;
}

export interface KalachakraPeriod {
  readonly index: number;
  readonly signIndex: number;
  readonly sign: string;
  readonly lord: string;
  readonly years: number;
  readonly startDays?: number;
  readonly endDays?: number;
  readonly motion?: string;
  readonly [key: string]: unknown;
}

export interface ShastraPathaKalachakra {
  readonly SIGNS: readonly string[];
  readonly SIGN_LORD: readonly string[];
  readonly LORD_YEARS: Readonly<Record<string, number>>;
  readonly SIGN_YEARS: readonly number[];
  readonly PARAMAYUS: readonly number[];
  readonly CHAINS: Readonly<Record<string, readonly (readonly number[])[]>>;
  readonly VERSES: Readonly<Record<string, readonly string[]>>;
  readonly GROUP: Readonly<Record<string, "savya" | "apasavya">>;
  readonly DEHA_JIVA: Readonly<Record<string, readonly Record<string, unknown>[]>>;
  readonly READINGS: readonly Record<string, unknown>[];
  readonly VARIANTS: Readonly<Record<string, Record<string, unknown>>>;
  readonly MOTIONS: Readonly<Record<string, unknown>>;
  readonly PADA_ARCMIN: number;
  readonly NAKSHATRA_ARCMIN: number;
  readonly PADA_MICRO: bigint;
  cellOf(lonDeg: number): { nakshatra: number; pada: number; cell: number; [key: string]: unknown };
  TYPE_RULE(nakshatra0: number, types?: string): string;
  chainOf(nakshatra0: number, pada: number, opts?: Record<string, unknown>): Record<string, unknown>;
  table(opts?: Record<string, unknown>): readonly Record<string, unknown>[];
  audit(name?: string): { checks: readonly Record<string, unknown>[]; passed: number; total: number; ok: boolean; [key: string]: unknown };
  dasha(tDays: number, opts?: Record<string, unknown>): Record<string, unknown>;
  fromMoon(moonSidereal: number, birthSpandas?: bigint | number, opts?: Record<string, unknown>): { periods: readonly KalachakraPeriod[]; [key: string]: unknown };
  subPeriods(period: KalachakraPeriod, ctx?: Record<string, unknown>): readonly Record<string, unknown>[];
  runningAt(dasha: Record<string, unknown>, instant: bigint | number | Rational): Record<string, unknown>;
  toCivil(r: Rational | number, deshantara?: number, calendar?: "gregorian" | "julian"): Record<string, unknown>;
  motionOf(a: number, b: number): string;
}

export interface ShastraPathaMuhurta {
  readonly panchanga: Record<string, unknown>;
  readonly TARA: Readonly<Record<string, unknown>>;
  readonly NADI_DAYS: number;
  withPanchanga(p: Record<string, unknown>): ShastraPathaMuhurta;
  withSine(name: string): ShastraPathaMuhurta;
  muhurtas(N: number, site: SiteCoords, opts?: Record<string, unknown>): Record<string, unknown> | null;
  varjya(N: number, site: SiteCoords, opts?: Record<string, unknown>): readonly Record<string, unknown>[];
  patas(t1: number, t2: number, opts?: Record<string, unknown>): readonly Record<string, unknown>[];
  lagnas(N: number, site: SiteCoords, opts?: Record<string, unknown>): readonly Record<string, unknown>[];
  tara(janma: number, day: number): { index: number; name: string; [key: string]: unknown };
  limbWindows(t1: number, t2: number, key: string, values: readonly unknown[]): readonly Record<string, unknown>[];
}

export interface ShastraPathaGurutvaSarani {
  readonly KEYS: Readonly<Record<string, string>>;
  readonly PROVENANCE: Record<string, unknown>;
  atJDTT(jdTT: number): Record<string, { lam: number; beta: number; dist?: number }> | null;
  grahasAt(ahargana: number): Record<string, { lam: number; beta: number; dist?: number }> | null;
  kala(t: number): Record<string, unknown>;
  header(): Record<string, unknown>;
}

export interface ShastraPathaGrahana {
  readonly TEXT: Record<string, unknown>;
  readonly KAKSHYA: Record<string, unknown>;
  readonly MEAN: Record<string, unknown>;
  readonly NATI_RULES: Record<string, unknown>;
  readonly ANGULA_READINGS: Record<string, unknown>;
  readonly TURN_DAYS: number;
  readonly sine: string;
  withSine(name: string): ShastraPathaGrahana;
  equatorialOf(lam: number, betaDeg: number): Record<string, number>;
  discOverlap(rEclipsed: number, rEclipsing: number, centres: number): number;
  overlapAt(E: Record<string, unknown>, t: number): number;
  bhukti(t: number): Record<string, unknown>;
  bhuktiAtTau(tau: bigint | number): Record<string, unknown>;
  discs(t: number, opts?: Record<string, unknown>): Record<string, unknown>;
  discsFrom(b: Record<string, unknown>, opts?: Record<string, unknown>): Record<string, unknown>;
  moonLatitude(moon: number, node: number): number;
  channa(grahya: number, grahaka: number, beta: number): number;
  sambhava(grahya: number, grahaka: number, beta: number): Record<string, unknown>;
  ardhas(grahya: number, grahaka: number, beta: number, rate: number): Record<string, unknown>;
  parvaNear(nearDays: number, kind?: "purnima" | "amavasya"): Record<string, unknown>;
  siteOf(site: SiteCoords): SiteCoords;
  meridianAsus(t: number, site: SiteCoords, A?: number): number;
  parallaxAt(t: number, site: SiteCoords, opts?: Record<string, unknown>): Record<string, unknown>;
  lambanaAt(t: number, site: SiteCoords, opts?: Record<string, unknown>): number;
  natiAt(t: number, site: SiteCoords, opts?: Record<string, unknown>): number;
  harijantara(Lc: number, Lm: number, side: number): number;
  lunarEclipse(nearDays: number, site?: SiteCoords, opts?: Record<string, unknown>): Record<string, unknown>;
  solarEclipse(nearDays: number, site?: SiteCoords, opts?: Record<string, unknown>): Record<string, unknown>;
  grasaAt(E: Record<string, unknown>, t: number): number;
  timeForGrasa(E: Record<string, unknown>, g: number, side?: number): number | null;
  valanaAt(E: Record<string, unknown>, t: number, opts?: Record<string, unknown>): Record<string, unknown>;
  angulaAt(E: Record<string, unknown>, t: number, opts?: Record<string, unknown>): Record<string, unknown>;
  eclipsesBetween(t1: number, t2: number, site?: SiteCoords, opts?: Record<string, unknown>): readonly Record<string, unknown>[];
  clock(t: number, site: SiteCoords): Record<string, unknown>;
}

export interface ShastraPathaParilekha {
  readonly TEXT: Record<string, unknown>;
  readonly PATHS: Record<string, unknown>;
  contactTip(kind: string, side: string, v: number): Record<string, number>;
  middleTip(kind: string, v: number, beta: number): Record<string, number>;
  northOfCord(tip: Record<string, number>): Record<string, number>;
  matsya(A: Record<string, number>, B: Record<string, number>, C: Record<string, number>): Record<string, unknown>;
  varna(fraction: number, releasing?: boolean): string;
  parilekha(E: Record<string, unknown>, opts?: Record<string, unknown>): Record<string, unknown>;
  grasaPoint(D: Record<string, unknown>, E: Record<string, unknown>, g: number, side?: string, opts?: Record<string, unknown>): Record<string, number>;
  svg(D: Record<string, unknown>, opts?: Record<string, unknown>): string;
}

export interface ShastraPathaVedhaLekha {
  readonly sine: string;
  readonly FORMAT: "vedha-lekha/1" | string;
  readonly KINDS: Record<string, unknown>;
  readonly CHAYA_KINDS: Record<string, unknown>;
  readonly OBSERVATION_KINDS: readonly string[];
  readonly FRAME_KINDS: Record<string, unknown>;
  readonly FRAME_READINGS: Record<string, unknown>;
  readonly COMMON: Record<string, unknown>;
  readonly CONTACTS: Record<string, unknown>;
  readonly TOP: Record<string, unknown>;
  readonly SITE: Record<string, unknown>;
  readonly ENTRY: Record<string, unknown>;
  readonly SEAL: Record<string, unknown>;
  readonly ASUS_PER_DAY: number;
  readonly GATE_FORBIDDEN: Record<string, unknown>;
  readonly MODERN_ACRONYMS: readonly string[];
  readonly MODERN_PRODUCTS: readonly string[];
  readonly MODERN_FIELDS: readonly string[];
  withSine(name: string): ShastraPathaVedhaLekha;
  sha256(input: string | Uint8Array): string;
  canonical(v: unknown): string;
  utf8(str: string): Uint8Array;
  create(head: Record<string, unknown>): Record<string, unknown>;
  append(ledger: Record<string, unknown>, record: Record<string, unknown>, opts?: Record<string, unknown>): Record<string, unknown>;
  verify(ledger: Record<string, unknown>): { ok: boolean; reasons: readonly string[]; [key: string]: unknown };
  seal(ledger: Record<string, unknown>, opts?: Record<string, unknown>): Record<string, unknown>;
  toJSON(ledger: Record<string, unknown>): string;
  fromJSON(text: string): Record<string, unknown>;
  certify(ledgerOrFile: Record<string, unknown> | string, opts?: Record<string, unknown>): { ok: boolean; n?: number; head?: unknown; seal?: unknown; reasons: readonly string[]; [key: string]: unknown };
  reduce(ledgerOrFile: Record<string, unknown> | string, opts?: Record<string, unknown>): Record<string, unknown>;
  arcOf(a: unknown, where?: string): Record<string, unknown>;
  arcOfDegrees(deg: number, round?: boolean): Record<string, unknown>;
  kapalaOfAsus(asus: number, round?: boolean): Record<string, unknown>;
  asusOfKapala(k: Record<string, unknown>, where?: string): number;
  placeOf(site: SiteCoords, shanku?: number, chaya?: number): Record<string, unknown>;
  sunriseAt(N: number, site: SiteCoords, opts?: Record<string, unknown>): number | null;
  sunsetAt(N: number, site: SiteCoords, opts?: Record<string, unknown>): number | null;
  turnAsusBetween(t0: number, t1: number): number;
  afterTurnAsus(t0: number, asus: number): number;
  predictTransit(N: number, star: Record<string, unknown>, site: SiteCoords, opts?: Record<string, unknown>): Record<string, unknown>;
  eclipseFor(body: string, N: number, site: SiteCoords, opts?: Record<string, unknown>): Record<string, unknown>;
  predictContact(N: number, body: string, contact: string, site: SiteCoords, opts?: Record<string, unknown>): Record<string, unknown>;
  shadowAtTurnAsus(N: number, asus: number, site: SiteCoords, opts?: Record<string, unknown>): Record<string, unknown>;
  turnAsusFromShadow(N: number, chaya: number, side: string, site: SiteCoords, opts?: Record<string, unknown>): Record<string, unknown>;
  predictCrescent(N: number, horizon: number, site: SiteCoords, opts?: Record<string, unknown>): Record<string, unknown>;
  moonPolarAt(t: number): Record<string, unknown>;
  predictYuti(N: number, star: Record<string, unknown>, site: SiteCoords, opts?: Record<string, unknown>): Record<string, unknown>;
  northLine(record: Record<string, unknown>): Record<string, unknown>;
  solsticePair(record: Record<string, unknown>, place?: Record<string, unknown>): Record<string, unknown>;
}

export interface BhugolaAsideModule {
  readonly UJJAYINI_PALABHA: number;
  sthana(lat?: number, lonEast?: number, opts?: Record<string, unknown>): Record<string, unknown>;
  tirthas(opts?: Record<string, unknown>): readonly Record<string, unknown>[];
}

export interface AnkaSaraniModule {
  readonly COUNTS: Record<string, unknown>;
  anka(opts?: Record<string, unknown>): Record<string, unknown>;
  continuedFraction(numIn: bigint | number, denIn: bigint | number, maxTerms?: number): readonly (bigint | number)[];
  pisanoPeriod(modulus: number): number;
}

export interface KalaVibhagaModule {
  readonly PRAMANA: Record<string, unknown>;
  readonly SOURCE: Record<string, unknown>;
  readonly YAMA_WORDS: string;
  vibhaga(x: unknown, opts?: Record<string, unknown>): Record<string, unknown>;
  yama(t: number, sunrise: number, sunset: number, nextSunrise: number): Record<string, unknown>;
  fraction(x: unknown, what?: string): Rational | number;
  fractionOf(t: number, start: number, end: number): Rational | number;
  q(x: unknown, what?: string): Rational;
  cut(x: unknown, n: number): Record<string, unknown>;
  nava(x: unknown): readonly number[];
}

export interface ShastraPathaUtsava {
  readonly panchanga: Record<string, unknown>;
  readonly DISC: Record<string, unknown>;
  readonly MEAN_SUN: number;
  readonly SHADASHITI: Record<string, unknown>;
  readonly RTUS: readonly string[];
  readonly RULES: Record<string, unknown>;
  readonly UNVERIFIED: string;
  withPanchanga(p: Record<string, unknown>): ShastraPathaUtsava;
  withSine(name: string): ShastraPathaUtsava;
  sunDisc(t: number): number;
  moonDisc(t: number): number;
  punyakala(t: number): Record<string, unknown>;
  sankrantis(t1: number, t2: number): readonly Record<string, unknown>[];
  rtuOfRashi(rashi: number): string;
  rtus(t1: number, t2: number): readonly Record<string, unknown>[];
  saurNakshatras(t1: number, t2: number): readonly Record<string, unknown>[];
  ayanas(t1: number, t2: number, opts?: Record<string, unknown>): Record<string, unknown>;
  sunReaches(L: number, t1: number, t2: number): readonly number[];
  shadashitimukhas(t1: number, t2: number): readonly Record<string, unknown>[];
  pitrDays(t1: number, t2: number): readonly Record<string, unknown>[];
  cardinalInSky(t1: number, t2: number, opts?: Record<string, unknown>): readonly Record<string, unknown>[];
  kalaWindows(N: number, site: SiteCoords, opts?: Record<string, unknown>, want?: Record<string, unknown>): Record<string, unknown>;
  moonEvent(N: number, site: SiteCoords, kind: "rise" | "set", opts?: Record<string, unknown>): number | null;
  moonrise(N: number, site: SiteCoords, opts?: Record<string, unknown>): number | null;
  moonset(N: number, site: SiteCoords, opts?: Record<string, unknown>): number | null;
  tithiSpan(monthStart: number, idx: number): Record<string, unknown>;
  dayOfRule(rule: Record<string, unknown>, monthStart: number, site: SiteCoords, opts?: Record<string, unknown>): number | null;
  festivals(t1: number, t2: number, site: SiteCoords, opts?: Record<string, unknown>): readonly Record<string, unknown>[];
  candraDarshana(t1: number, t2: number, site: SiteCoords, opts?: Record<string, unknown>): readonly Record<string, unknown>[];
}

export interface ShastraPathaNamespace {
  readonly Sphuta: Record<string, unknown>;
  readonly SSGraha: Record<string, unknown>;
  readonly SSUdaya: Record<string, unknown>;
  readonly SSChaya: Record<string, unknown>;
  readonly SSGrahana: ShastraPathaGrahana;
  readonly SSParilekha: ShastraPathaParilekha;
  readonly SSDrishya: Record<string, unknown>;
  readonly SSChakra: Record<string, unknown>;
  readonly SSAhargana: Record<string, unknown>;
  readonly SSKalpa: Record<string, unknown>;
  readonly Dhruva: Record<string, unknown>;
  readonly Panchanga: Record<string, unknown>;
  readonly Utsava: ShastraPathaUtsava;
  readonly utsava: ShastraPathaUtsava;
  readonly SpandaGanita: Record<string, unknown>;
  readonly KalaDvara: Record<string, unknown>;
  readonly Katapayadi: Record<string, unknown>;
  readonly katapayadi: Record<string, unknown>;
  readonly ParahitaMadhyama: Record<string, unknown>;
  readonly Candravakya: Record<string, unknown>;
  readonly Gurutva: ShastraPathaGurutvaSarani;
  readonly Kalachakra?: ShastraPathaKalachakra;
  readonly Muhurta?: ShastraPathaMuhurta;
  readonly VedhaLekha?: ShastraPathaVedhaLekha;
  readonly BhugolaAside?: BhugolaAsideModule;
  readonly AnkaSarani?: AnkaSaraniModule;
  readonly KalaVibhaga?: KalaVibhagaModule;
  readonly Udaya: Record<string, unknown>;
  readonly PROVENANCE: Record<string, unknown>;
  grahas(ahargana: number | bigint | Rational, opts?: { tier?: "gurutva" | "text" }): {
    readonly tier: "gurutva" | "text";
    readonly grahas: Record<string, { readonly lam: number; readonly beta: number | null }>;
    readonly servedZero?: string;
  };
  lagna(ahargana: number | bigint | Rational, lat: number, lonEast: number): LagnaResult;
  sunRiseSet(dayStart: number | bigint | Rational, lat: number, lonEast: number, convention?: "text" | "refracted"): Record<string, unknown>;
}

export interface VargaPlacement {
  readonly rashiIndex: number;
  readonly rashi?: string;
  readonly [key: string]: unknown;
}

export interface ParasharaHoraVargasModule {
  readonly RASHIS: readonly string[];
  readonly SHASHTYAMSHA_DEITIES: readonly string[];
  readonly SHASHTYAMSHA_SHUBHA: readonly boolean[];
  computeD1(arcminQ: Rational | number): VargaPlacement;
  computeD2(arcminQ: Rational | number): VargaPlacement;
  computeD3(arcminQ: Rational | number): VargaPlacement;
  computeD4(arcminQ: Rational | number): VargaPlacement;
  computeD5(arcminQ: Rational | number): VargaPlacement;
  computeD6(arcminQ: Rational | number): VargaPlacement;
  computeD7(arcminQ: Rational | number): VargaPlacement;
  computeD8(arcminQ: Rational | number): VargaPlacement;
  computeD9(arcminQ: Rational | number): VargaPlacement;
  computeD10(arcminQ: Rational | number): VargaPlacement;
  computeD11(arcminQ: Rational | number): VargaPlacement;
  computeD12(arcminQ: Rational | number): VargaPlacement;
  computeD16(arcminQ: Rational | number): VargaPlacement;
  computeD20(arcminQ: Rational | number): VargaPlacement;
  computeD24(arcminQ: Rational | number): VargaPlacement;
  computeD27(arcminQ: Rational | number): VargaPlacement;
  computeD30(arcminQ: Rational | number): VargaPlacement;
  computeD40(arcminQ: Rational | number): VargaPlacement;
  computeD45(arcminQ: Rational | number): VargaPlacement;
  computeD60(arcminQ: Rational | number): VargaPlacement;
  computeD72(arcminQ: Rational | number): VargaPlacement;
  computeD81(arcminQ: Rational | number): VargaPlacement;
  computeD108(arcminQ: Rational | number): VargaPlacement;
  computeD144(arcminQ: Rational | number): VargaPlacement;
  computeD150Nadi(arcminQ: Rational | number): VargaPlacement;
  evaluateShodashavargas(arcminQ: Rational | number): Record<string, VargaPlacement>;
  evaluateAll24Vargas(arcminQ: Rational | number): Record<string, VargaPlacement>;
  computeVaishesikakshaScore(grahaName: string, arcminQ: Rational | number): Record<string, unknown>;
}

export interface ParasharaDashaEngineModule {
  readonly VIMSHOTTARI_LORDS: readonly Record<string, unknown>[];
  readonly TOTAL_DASHA_YEARS: bigint;
  readonly ASHTAKAVARGA_BINDU_TOTALS: Record<string, number>;
  readonly ASHTOTTARI_LORDS: readonly Record<string, unknown>[];
  readonly YOGINI_LORDS: readonly Record<string, unknown>[];
  computeDashaBalanceAtBirth(moonArcminQ: Rational | number): Record<string, unknown>;
  computeMicroDashaAtInstant(moonArcminQ: Rational | number, elapsedCivilDaysQ: Rational | number): Record<string, unknown>;
  computeParasharaSpecialLagnas(sunSunriseArcminQ: Rational | number, ishtakalaHoursQ: Rational | number): Record<string, unknown>;
  computeParasharaUpagrahas(sunArcminQ: Rational | number): Record<string, unknown>;
  computeAshtottariDasha(moonArcminQ: Rational | number, elapsedYears: number): Record<string, unknown>;
  computeYoginiDasha(moonArcminQ: Rational | number, elapsedYears: number): Record<string, unknown>;
}

export interface ParasharaShadbalaModule {
  readonly UCCA_DEG: Record<string, number>;
  readonly MULATRIKONA: Record<string, unknown>;
  readonly NAISARGIKA: Record<string, number>;
  readonly REQUIRED_RUPA: Record<string, number>;
  readonly FRIENDS: Record<string, readonly string[]>;
  readonly ENEMIES: Record<string, readonly string[]>;
  readonly RASHI_LORD: readonly string[];
  readonly VARA_ORDER: readonly string[];
  computeShadbalaBPHS27(input: Record<string, unknown>): Record<string, unknown>;
  drishtiVirupa(from: number, d: number): number;
  krantiDeg(sayanaLon: number, vikshepaArcmin?: number): number;
  pancadha(a: string, b: string, lon: Record<string, number>): string;
}

export interface BhriguChakraSamhitaModule {
  readonly BHRIGU_BHAVAS: readonly Record<string, unknown>[];
  readonly BHRIGU_PRANA_ZODIAC_RATIO: Record<string, unknown>;
  computeBhriguChakraProgression(ageYears: number, ascendantRashiIdx?: number): Record<string, unknown>;
  computeBhriguBindu(moonArcminQ: Rational | number, rahuArcminQ: Rational | number): Record<string, unknown>;
  verifyBhriguPranaZodiacIdentity(): boolean;
}

export interface PurnankaGocharTransitsModule {
  readonly GOCHARA_BENEFIC_HOUSES: Record<string, readonly number[]>;
  readonly VEDDHA_PAIRS: Record<string, Record<number, number>>;
  readonly KAKSHYA_LORDS: readonly string[];
  readonly TARA_NAMES: readonly string[];
  getKakshyaInfo(arcminInSign: number): Record<string, unknown>;
  computeTarabala(natalMoonNakshatra1Based: number, transitNakshatra1Based: number): Record<string, unknown>;
  analyzeSadeSati(natalMoonRashiIdx: number, saturnRashiIdx: number, saturnDegInSign: number): Record<string, unknown>;
  evaluateFullGochara(natalChart: Record<string, unknown>, transitPositions: Record<string, unknown>): Record<string, unknown>;
}

export interface PurnankaBhavaGunaModule {
  readonly NAKSHATRA_TRAIGUNYA_CATALOG: readonly Record<string, unknown>[];
  readonly BHAVA_CLASSIFICATION: Record<string, unknown>;
  readonly GRAHA_GUNAS: Record<string, unknown>;
  computeSiddhanticRisingTimes(palabhaAngula?: number): readonly number[];
  computeSiddhanticLagnaAndMC(sunNirayanaDeg: number, ishtakalaGhati: number, palabhaAngula?: number): Record<string, number>;
  computeSripatiBhavaSphuta(lagnaDeg: number, mcDeg: number): readonly Record<string, unknown>[];
  evaluateBhavaChalita(grahaPositions: Record<string, unknown>, bhavaSphuta: readonly Record<string, unknown>[]): Record<string, unknown>;
  computeTriGunaEquilibriumMatrix(grahaPositions: Record<string, unknown>, bhavaChalita: Record<string, unknown>): Record<string, unknown>;
  evaluateFourPillarsCosmicSystem(params?: Record<string, unknown>): Record<string, unknown>;
}

export declare const SPANDAS_PER_TURN: bigint;
export declare const SPANDAS_PER_DAY: bigint;
export declare const DISCLAIMER: string;
export declare const MERIDIAN_DEG: number;
export declare const KALI_JD0: number;
export declare const SUNRISE_RULES: Readonly<Record<SunriseRuleKey, { readonly machine: string; readonly note: string; readonly convention?: string; readonly dipArcmin?: number }>>;
export declare const CHANNELS: Readonly<Record<string, { readonly modules: string; readonly names: readonly string[] }>>;

export declare function Q(num: bigint | number, den?: bigint | number): Rational;
export declare function evaluateOmniCosmicSystem(input: { ahargana?: number; jd?: number; [key: string]: unknown }): OmniCosmicReport;

export declare function daysOfJd(jd: number): number;
export declare function jdOfDays(days: number): number;
export declare function siteOf(lat: number, lonEast: number): SiteCoords;
export declare function palabhaOf(latDeg: number): number;
export declare function latitudeOfPalabha(palabhaAngula: number): number;

export declare function grahas(jd: number): GrahaMap;
export declare function grahasAtDays(days: number): GrahaMap;
export declare function ayanamsha(jd: number): number;
export declare function ayanamshaText(jd: number): number;
export declare function lagna(jd: number, lat: number, lonEast: number): LagnaResult;
export declare function civilDay(jd: number, lat: number, lonEast: number, opts?: SunriseOptions): Record<string, unknown>;
export declare function panchanga(jd: number, lat: number, lonEast: number, opts?: SunriseOptions): Record<string, unknown>;
export declare function limbsAt(jd: number): Record<string, unknown>;
export declare function lunarMonth(jd: number): Record<string, unknown>;
export declare function festivals(jd1: number, jd2: number, lat: number, lonEast: number, opts?: SunriseOptions): unknown[];
export declare function sankrantis(jd1: number, jd2: number): ProvenanceVal<readonly Record<string, unknown>[]>;
export declare function rtus(jd1: number, jd2: number): ProvenanceVal<readonly Record<string, unknown>[]>;
export declare function saurNakshatras(jd1: number, jd2: number): ProvenanceVal<readonly Record<string, unknown>[]>;
export declare function ayanas(jd1: number, jd2: number): ProvenanceVal<Record<string, unknown>>;
export declare function vargas(jd: number, lat: number, lonEast: number): Record<string, unknown>;
export declare function vargasAtDays(days: number, lat: number, lonEast: number): Record<string, unknown>;
export declare function kula(jd: number): Record<string, unknown>;
export declare function kulaAtDays(days: number): Record<string, unknown>;
export declare function ghadi(jd: number, lat: number, lonEast: number, opts?: SunriseOptions): Record<string, unknown>;
export declare function grahaGhadi(jd: number): Record<string, unknown>;
export declare function faces(jd: number, lonEast?: number): Record<string, unknown>;
export declare function facesOfDays(days: number, lonEast?: number): Record<string, unknown>;
export declare function facesOfTurnSpandas(tau: bigint, lonEast?: number): Record<string, unknown>;
export declare function topocentric(jd: number, lat: number, lonEast: number, body?: string, opts?: Record<string, unknown>): Record<string, unknown>;
export declare function shadow(jd: number, lat: number, lonEast: number, shanku?: number): Record<string, unknown>;
export declare function solarTime(jd: number, lonEast: number): Record<string, unknown>;
export declare function riseSet(jd: number, lat: number, lonEast: number, body: string, kind: "rise" | "set", opts?: Record<string, unknown>): Record<string, unknown> | null;
export declare function eclipses(jd1: number, jd2: number, lat?: number | null, lonEast?: number | null, opts?: Record<string, unknown>): Record<string, unknown>;

export declare const shastraPatha: ShastraPathaNamespace;
export declare const bijaSamskara: Record<string, unknown>;
export declare const udayaBija: Record<string, unknown>;
export declare const bandhaTantra: Record<string, unknown>;
export declare const rahuKetuSandhi: Record<string, unknown>;
export declare const drkLambana: Record<string, unknown>;
export declare const drkUdaya: Record<string, unknown>;
export declare const drkGrahana: Record<string, unknown>;
export declare const meridian: Record<string, unknown>;
export declare function indiaHistoricalTz(year: number, month: number, day: number, hour?: number, lonEast?: number): number;
export declare function indiaHistoricalTzInfo(year: number, month: number, day: number, hour?: number, lonEast?: number): { readonly offsetHours: number; readonly label: string; readonly isWarTime: boolean };
export declare const katapayadi: Record<string, unknown>;
export declare const parasharaShadbalaBphs27: ParasharaShadbalaModule;
export declare const patha: Record<string, (...args: unknown[]) => unknown>;

// Spread Parashara Vargas, Dasha, Bhrigu, Gochara & Bhava-Guna exports from yantra/index.js
export declare const RASHIS: ParasharaHoraVargasModule["RASHIS"];
export declare const SHASHTYAMSHA_DEITIES: ParasharaHoraVargasModule["SHASHTYAMSHA_DEITIES"];
export declare const SHASHTYAMSHA_SHUBHA: ParasharaHoraVargasModule["SHASHTYAMSHA_SHUBHA"];
export declare const computeD1: ParasharaHoraVargasModule["computeD1"];
export declare const computeD2: ParasharaHoraVargasModule["computeD2"];
export declare const computeD3: ParasharaHoraVargasModule["computeD3"];
export declare const computeD4: ParasharaHoraVargasModule["computeD4"];
export declare const computeD5: ParasharaHoraVargasModule["computeD5"];
export declare const computeD6: ParasharaHoraVargasModule["computeD6"];
export declare const computeD7: ParasharaHoraVargasModule["computeD7"];
export declare const computeD8: ParasharaHoraVargasModule["computeD8"];
export declare const computeD9: ParasharaHoraVargasModule["computeD9"];
export declare const computeD10: ParasharaHoraVargasModule["computeD10"];
export declare const computeD11: ParasharaHoraVargasModule["computeD11"];
export declare const computeD12: ParasharaHoraVargasModule["computeD12"];
export declare const computeD16: ParasharaHoraVargasModule["computeD16"];
export declare const computeD20: ParasharaHoraVargasModule["computeD20"];
export declare const computeD24: ParasharaHoraVargasModule["computeD24"];
export declare const computeD27: ParasharaHoraVargasModule["computeD27"];
export declare const computeD30: ParasharaHoraVargasModule["computeD30"];
export declare const computeD40: ParasharaHoraVargasModule["computeD40"];
export declare const computeD45: ParasharaHoraVargasModule["computeD45"];
export declare const computeD60: ParasharaHoraVargasModule["computeD60"];
export declare const computeD72: ParasharaHoraVargasModule["computeD72"];
export declare const computeD81: ParasharaHoraVargasModule["computeD81"];
export declare const computeD108: ParasharaHoraVargasModule["computeD108"];
export declare const computeD144: ParasharaHoraVargasModule["computeD144"];
export declare const computeD150Nadi: ParasharaHoraVargasModule["computeD150Nadi"];
export declare const evaluateShodashavargas: ParasharaHoraVargasModule["evaluateShodashavargas"];
export declare const evaluateAll24Vargas: ParasharaHoraVargasModule["evaluateAll24Vargas"];
export declare const computeVaishesikakshaScore: ParasharaHoraVargasModule["computeVaishesikakshaScore"];

export declare const VIMSHOTTARI_LORDS: ParasharaDashaEngineModule["VIMSHOTTARI_LORDS"];
export declare const TOTAL_DASHA_YEARS: ParasharaDashaEngineModule["TOTAL_DASHA_YEARS"];
export declare const ASHTAKAVARGA_BINDU_TOTALS: ParasharaDashaEngineModule["ASHTAKAVARGA_BINDU_TOTALS"];
export declare const ASHTOTTARI_LORDS: ParasharaDashaEngineModule["ASHTOTTARI_LORDS"];
export declare const YOGINI_LORDS: ParasharaDashaEngineModule["YOGINI_LORDS"];
export declare const computeDashaBalanceAtBirth: ParasharaDashaEngineModule["computeDashaBalanceAtBirth"];
export declare const computeMicroDashaAtInstant: ParasharaDashaEngineModule["computeMicroDashaAtInstant"];
export declare const computeParasharaSpecialLagnas: ParasharaDashaEngineModule["computeParasharaSpecialLagnas"];
export declare const computeParasharaUpagrahas: ParasharaDashaEngineModule["computeParasharaUpagrahas"];
export declare const computeAshtottariDasha: ParasharaDashaEngineModule["computeAshtottariDasha"];
export declare const computeYoginiDasha: ParasharaDashaEngineModule["computeYoginiDasha"];

export declare const BHRIGU_BHAVAS: BhriguChakraSamhitaModule["BHRIGU_BHAVAS"];
export declare const BHRIGU_PRANA_ZODIAC_RATIO: BhriguChakraSamhitaModule["BHRIGU_PRANA_ZODIAC_RATIO"];
export declare const computeBhriguChakraProgression: BhriguChakraSamhitaModule["computeBhriguChakraProgression"];
export declare const computeBhriguBindu: BhriguChakraSamhitaModule["computeBhriguBindu"];
export declare const verifyBhriguPranaZodiacIdentity: BhriguChakraSamhitaModule["verifyBhriguPranaZodiacIdentity"];

export declare const GOCHARA_BENEFIC_HOUSES: PurnankaGocharTransitsModule["GOCHARA_BENEFIC_HOUSES"];
export declare const VEDDHA_PAIRS: PurnankaGocharTransitsModule["VEDDHA_PAIRS"];
export declare const KAKSHYA_LORDS: PurnankaGocharTransitsModule["KAKSHYA_LORDS"];
export declare const TARA_NAMES: PurnankaGocharTransitsModule["TARA_NAMES"];
export declare const getKakshyaInfo: PurnankaGocharTransitsModule["getKakshyaInfo"];
export declare const computeTarabala: PurnankaGocharTransitsModule["computeTarabala"];
export declare const analyzeSadeSati: PurnankaGocharTransitsModule["analyzeSadeSati"];
export declare const evaluateFullGochara: PurnankaGocharTransitsModule["evaluateFullGochara"];

export declare const NAKSHATRA_TRAIGUNYA_CATALOG: PurnankaBhavaGunaModule["NAKSHATRA_TRAIGUNYA_CATALOG"];
export declare const BHAVA_CLASSIFICATION: PurnankaBhavaGunaModule["BHAVA_CLASSIFICATION"];
export declare const GRAHA_GUNAS: PurnankaBhavaGunaModule["GRAHA_GUNAS"];
export declare const computeSiddhanticRisingTimes: PurnankaBhavaGunaModule["computeSiddhanticRisingTimes"];
export declare const computeSiddhanticLagnaAndMC: PurnankaBhavaGunaModule["computeSiddhanticLagnaAndMC"];
export declare const computeSripatiBhavaSphuta: PurnankaBhavaGunaModule["computeSripatiBhavaSphuta"];
export declare const evaluateBhavaChalita: PurnankaBhavaGunaModule["evaluateBhavaChalita"];
export declare const computeTriGunaEquilibriumMatrix: PurnankaBhavaGunaModule["computeTriGunaEquilibriumMatrix"];
export declare const evaluateFourPillarsCosmicSystem: PurnankaBhavaGunaModule["evaluateFourPillarsCosmicSystem"];
