'use strict';
/**
 * प्रमाण: गणित + आधुनिक (deterministic key quantization, AS-36 topocentric light-time retardation t - r/c, bounded LRU container)
 *
 * container.js — Deterministic quantization keys (1.571 s / 1e-4 deg spatial grid),
 * AS-36 topocentric light-time retardation (topocentricLightTime / akashaLightKey),
 * bounded in-memory LRU Container, contained() pure-function wrapper, and PersistentContainer.
 * Ported from sphuta/engine-src/L0-kaal/container.ts.
 */

const fs = require('node:fs');
const path = require('node:path');

// ── QUANTIZE ────────────────────────────────────────────────────────────────

/** Snap a value to a fixed grid step. Two inputs within `step` collapse to one key. */
function quantize(x, step) {
  return Math.round(x / step) * step;
}

/**
 * Quantize a Julian Day to an arcsecond-equivalent time tolerance.
 * Default 0.5" corresponds to 1.571 s (2.0e-5 / 0.55 * 0.5 days).
 */
function jdKey(jdTT, arcsecTol = 0.5) {
  const dayPerArcsec = 2.0e-5 / 0.55;
  const step = arcsecTol * dayPerArcsec;
  return quantize(jdTT, step);
}

/**
 * Quantize a Julian Day for lagna (ascendant) computations with sub-second resolution.
 * Bounding time tolerance at dt <= 0.0333 s guarantees lagna aliasing <= 0.5".
 */
function lagnaKey(jdTT, lagnaArcsecTol = 0.5) {
  const stepSeconds = Math.min(lagnaArcsecTol / 15.04107, 0.0333333);
  const stepDays = stepSeconds / 86400;
  return quantize(jdTT, stepDays);
}

/** Deterministic key for a (time, place) query (1.571 s time step, 1e-4 deg spatial grid). */
function akashaKey(jdTT, latDeg, lonDeg, altM = 0, extra = '') {
  return `${jdKey(jdTT)}|${latDeg.toFixed(4)},${lonDeg.toFixed(4)}|${Math.round(altM)}|${extra}`;
}

// ── TOPOCENTRIC LIGHT-TIME RETARDATION (t - r/c · AS-36) ────────────────────

const LIGHT_KM_PER_SEC = 299792.458;
const AU_KM = 149597870.7;
const SECONDS_PER_DAY = 86400;
const LIGHT_TIME_SEC_PER_AU = AU_KM / LIGHT_KM_PER_SEC;
const LIGHT_TIME_DAYS_PER_AU = LIGHT_TIME_SEC_PER_AU / SECONDS_PER_DAY;

/** One-way light travel time tau = r / c in days from topocentric range in AU or km. */
function lightTimeDays(range, unit = 'au') {
  if (!Number.isFinite(range) || range < 0) {
    throw new RangeError(`container.lightTimeDays: range must be finite and >= 0 (got ${range})`);
  }
  return unit === 'km'
    ? range / (LIGHT_KM_PER_SEC * SECONDS_PER_DAY)
    : range * LIGHT_TIME_DAYS_PER_AU;
}

/**
 * Compute retarded emission epoch t_emit = jdTT - r(t_emit) / c for a topocentric observer (AS-36).
 * Accepts either a scalar topocentric range in AU or a pure range callback (jdEmitTT) => rangeAu.
 */
function topocentricLightTime(jdTT, rangeAtJdAu, opts = {}) {
  if (!Number.isFinite(jdTT)) {
    throw new RangeError(`container.topocentricLightTime: jdTT must be finite (got ${jdTT})`);
  }
  if (opts.instantaneous) {
    return {
      jdEmitTT: jdTT,
      tauDays: 0,
      tauSeconds: 0,
      tauMinutes: 0,
      rangeAu: 0,
      iterations: 0,
      converged: true,
    };
  }
  if (typeof rangeAtJdAu === 'number') {
    const tauDays = lightTimeDays(rangeAtJdAu, 'au');
    return {
      jdEmitTT: jdTT - tauDays,
      tauDays,
      tauSeconds: tauDays * SECONDS_PER_DAY,
      tauMinutes: (tauDays * SECONDS_PER_DAY) / 60,
      rangeAu: rangeAtJdAu,
      iterations: 1,
      converged: true,
    };
  }
  const tol = opts.tolDays ?? 1e-9;
  const maxIter = Math.max(1, opts.maxIter ?? 16);
  let rangeAu = rangeAtJdAu(jdTT);
  let tauDays = lightTimeDays(rangeAu, 'au');
  let iterations = 1;
  let converged = false;
  for (; iterations <= maxIter; iterations++) {
    const jdTry = jdTT - tauDays;
    const nextRangeAu = rangeAtJdAu(jdTry);
    const nextTauDays = lightTimeDays(nextRangeAu, 'au');
    rangeAu = nextRangeAu;
    if (Math.abs(nextTauDays - tauDays) <= tol) {
      tauDays = nextTauDays;
      converged = true;
      break;
    }
    tauDays = nextTauDays;
  }
  return {
    jdEmitTT: jdTT - tauDays,
    tauDays,
    tauSeconds: tauDays * SECONDS_PER_DAY,
    tauMinutes: (tauDays * SECONDS_PER_DAY) / 60,
    rangeAu,
    iterations,
    converged,
  };
}

/** Deterministic cache key evaluated at the retarded topocentric emission instant (jdTT - r/c). */
function akashaLightKey(jdTT, topocentricRangeAu, latDeg, lonDeg, altM = 0, extra = '') {
  const { jdEmitTT } = topocentricLightTime(jdTT, topocentricRangeAu);
  return akashaKey(jdEmitTT, latDeg, lonDeg, altM, extra);
}

// ── CONTAINER (bounded LRU) ─────────────────────────────────────────────────

/**
 * A bounded LRU cache with a hard perimeter (default max 4096 entries).
 */
class Container {
  constructor(max = 4096) {
    this.max = Math.max(1, max);
    this.map = new Map();
    this.hits = 0;
    this.misses = 0;
  }

  get(k) {
    const v = this.map.get(k);
    if (v === undefined) {
      this.misses++;
      return undefined;
    }
    this.map.delete(k);
    this.map.set(k, v);
    this.hits++;
    return v;
  }

  set(k, v) {
    if (this.map.has(k)) this.map.delete(k);
    else if (this.map.size >= this.max) {
      const oldest = this.map.keys().next().value;
      this.map.delete(oldest);
    }
    this.map.set(k, v);
  }

  get size() { return this.map.size; }
  get hitRate() { const t = this.hits + this.misses; return t ? this.hits / t : 0; }
  clear() { this.map.clear(); this.hits = 0; this.misses = 0; }
}

/**
 * Wrap a pure function so calls sharing a deterministic key compute once.
 */
function contained(fn, opts) {
  const box = new Container(opts.max ?? 4096);
  const wrapped = (...args) => {
    const k = opts.key(...args);
    const cached = box.get(k);
    if (cached !== undefined) return cached;
    const v = fn(...args);
    box.set(k, v);
    return v;
  };
  wrapped.container = box;
  return wrapped;
}

// ── PERSISTENT CONTAINER ────────────────────────────────────────────────────

/**
 * JSON disk-backed bounded container with atomic temp+rename writes.
 */
class PersistentContainer {
  constructor(file, max = 20000) {
    this.file = file;
    this.max = max;
    this.store = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  }

  get(k) {
    const e = this.store[k];
    if (!e) return undefined;
    e.t = Date.now();
    return e.v;
  }

  set(k, v) {
    this.store[k] = { v, t: Date.now() };
    const keys = Object.keys(this.store);
    if (keys.length > this.max) {
      keys.sort((a, b) => this.store[a].t - this.store[b].t);
      for (let i = 0; i < keys.length - this.max; i++) delete this.store[keys[i]];
    }
  }

  memo(k, fn) {
    const hit = this.get(k);
    if (hit !== undefined) return hit;
    const v = fn();
    this.set(k, v);
    return v;
  }

  flush() {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.store), 'utf8');
    fs.renameSync(tmp, this.file);
  }

  get size() { return Object.keys(this.store).length; }
}

module.exports = {
  quantize,
  jdKey,
  lagnaKey,
  akashaKey,
  LIGHT_KM_PER_SEC,
  AU_KM,
  SECONDS_PER_DAY,
  LIGHT_TIME_SEC_PER_AU,
  LIGHT_TIME_DAYS_PER_AU,
  lightTimeDays,
  topocentricLightTime,
  akashaLightKey,
  Container,
  contained,
  PersistentContainer,
};
