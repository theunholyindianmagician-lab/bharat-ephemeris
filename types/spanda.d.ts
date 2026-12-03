export interface SpandaSite {
  readonly lat: number;
  readonly lon: number;
}

export interface SpandaEngineMeta {
  readonly name: string;
  readonly door: string;
  readonly lattice: string;
  readonly meridian: number;
  readonly site: SpandaSite;
  readonly disclaimer: Record<string, string>;
}

export declare const ENGINE: SpandaEngineMeta;
export declare const ZI: Record<string, unknown> & { readonly engine: SpandaEngineMeta };
export declare const AM: Record<string, unknown>;
export declare const spanda: Record<string, unknown>;
