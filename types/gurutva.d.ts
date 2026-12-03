export declare const dop853: Record<string, unknown>;
export declare const radau: Record<string, unknown>;
export declare const lunarEulerLibration: Record<string, unknown>;
export declare const purnankaNBody: Record<string, unknown>;
export declare const gurutvaCandra: Record<string, unknown>;
export declare const gurutvaPurnaCandra: Record<string, unknown>;
export declare const metricTime: Record<string, unknown>;
export declare const variationalSTM: Record<string, unknown>;
export declare const symplecticLeapfrog: Record<string, unknown>;
export declare function propagate(state: unknown, jdStart: number, jdEnd: number, opts?: Record<string, unknown>): Record<string, unknown>;
export declare function evalRhs(t: number, y: number[], opts?: Record<string, unknown>): number[];
export declare function setEarthOrientation(eoModule: unknown): void;
export declare function integrate(rhs: (...args: unknown[]) => unknown, y0: number[], t0: number, t1: number, opts?: Record<string, unknown>): Record<string, unknown>;
export declare function propagateLibration(tDays: number, opts?: Record<string, unknown>): Record<string, unknown>;
export declare function evaluateIntegerNBodySystem(opts?: Record<string, unknown>): Record<string, unknown>;
export declare function candraPlacesAt(jdTT: number): Record<string, unknown>;
export declare function purnaCandraPlacesAt(jdTT: number): Record<string, unknown>;
export declare function integrateProperTime(y0: number[], t0: number, t1: number, opts?: Record<string, unknown>): Record<string, unknown>;
export declare function propagateSTM(y0: number[], t0: number, t1: number, opts?: Record<string, unknown>): Record<string, unknown>;
export declare class SymplecticLeapfrogEngine {
  constructor(dt?: number, G?: number);
  addParticle(x: number, y: number, z: number, vx: number, vy: number, vz: number, mass: number): void;
  step(): void;
  calculateTotalEnergy(): number;
}
