declare const trikonaPack: {
  readonly protocol: string;
  readonly codecAvailable: boolean;
  readonly sha256: string;
  readonly payload: {
    readonly schema: string;
    readonly meridian: {
      readonly MERIDIAN_DEG: number;
      readonly UJJAYINI_LAT_DEG: number;
      readonly RECORD_MERIDIAN_DEG: number;
      readonly KALI_JD0: number;
    };
    readonly lattice: Record<string, string>;
    readonly channels: Record<string, unknown>;
    readonly sunriseRules: Record<string, unknown>;
    readonly disclaimer: Record<string, string>;
  };
  readonly [key: string]: unknown;
};
export default trikonaPack;
