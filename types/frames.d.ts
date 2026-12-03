export interface SaraniBodyState {
  readonly lonDeg: number;
  readonly latDeg: number;
  readonly distAU: number;
  readonly lonMeanDeg?: number;
}

export interface SaraniGrahaResult {
  readonly surya: number;
  readonly chandra: number;
  readonly mangala: number;
  readonly budha: number;
  readonly guru: number;
  readonly shukra: number;
  readonly shani: number;
  readonly rahu: number;
  readonly ketu: number;
  readonly _T: number;
  readonly _dpsiDeg: number;
  readonly _pADeg: number;
  readonly _outOfRange: boolean;
  readonly _lat: Record<string, number>;
  readonly _lonMean: Record<string, number>;
  readonly _dist: Record<string, number>;
  readonly _bodies: Record<string, SaraniBodyState>;
}

export declare const CERTIFIED: readonly [number, number];
export declare function inCertifiedSpan(jdTT: number): boolean;
export declare function certification(): Record<string, unknown>;
export declare function grahaOfDate(jdTT: number): SaraniGrahaResult;
export declare function grahaJ2000(jdTT: number): SaraniGrahaResult;
export declare function generalPrecessionArcsec(T: number): number;
export declare function nutation(T: number): { readonly dpsi: number; readonly deps: number };
export declare function topocentricLightTime(distAU: number): number;
export declare function akashaLightKey(jd: number, lat: number, lon: number): string;
export declare function eclipticOfDate(T: number): Record<string, unknown>;
export declare const nutation2000a: Record<string, unknown>;
export declare const earthOrientation: Record<string, unknown>;
export declare const eopFirstPrinciples: Record<string, unknown>;
export declare const container: Record<string, unknown>;
export declare const drkPipeline: Record<string, unknown>;
export declare const apamandala: Record<string, unknown>;
export declare const saraniDrik: Record<string, unknown>;
