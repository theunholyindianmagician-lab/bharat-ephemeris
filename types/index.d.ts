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
export declare function siteOf(lat: number, lonEast: number): { latitude: number; deshantara: number };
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

export declare const shastraPatha: Record<string, unknown>;
export declare const bijaSamskara: Record<string, unknown>;
export declare const udayaBija: Record<string, unknown>;
export declare const bandhaTantra: Record<string, unknown>;
export declare const rahuKetuSandhi: Record<string, unknown>;
export declare const drkLambana: Record<string, unknown>;
export declare const drkUdaya: Record<string, unknown>;
export declare const drkGrahana: Record<string, unknown>;
export declare const patha: Record<string, (...args: unknown[]) => unknown>;
