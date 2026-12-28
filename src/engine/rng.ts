// Deterministic pure seeded PRNG (mulberry32). No Math.random(), zero side effects.

export interface RngResult<T> {
  value: T;
  seed: number;
}

export function nextRandom(seed: number): RngResult<number> {
  let s = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, seed: s >>> 0 };
}

export function randInt(seed: number, min: number, max: number): RngResult<number> {
  if (max <= min) return { value: min, seed };
  const r = nextRandom(seed);
  return { value: min + Math.floor(r.value * (max - min + 1)), seed: r.seed };
}

export function chance(seed: number, probability: number): RngResult<boolean> {
  const r = nextRandom(seed);
  const clamped = Math.max(0, Math.min(1, probability));
  return { value: r.value < clamped, seed: r.seed };
}

export function pick<T>(seed: number, items: readonly T[]): RngResult<T> {
  const r = randInt(seed, 0, Math.max(0, items.length - 1));
  return { value: items[r.value], seed: r.seed };
}

export function weightedPick<T>(
  seed: number,
  items: readonly T[],
  getWeight: (item: T) => number,
): RngResult<T> {
  const total = items.reduce((sum, item) => sum + Math.max(0, getWeight(item)), 0);
  if (total <= 0) return pick(seed, items);
  const r = nextRandom(seed);
  let cursor = r.value * total;
  for (const item of items) {
    cursor -= Math.max(0, getWeight(item));
    if (cursor <= 0) return { value: item, seed: r.seed };
  }
  return { value: items[items.length - 1], seed: r.seed };
}

export function shuffle<T>(seed: number, items: readonly T[]): RngResult<T[]> {
  const arr = [...items];
  let s = seed;
  for (let i = arr.length - 1; i > 0; i--) {
    const r = randInt(s, 0, i);
    s = r.seed;
    const tmp = arr[i];
    arr[i] = arr[r.value];
    arr[r.value] = tmp;
  }
  return { value: arr, seed: s };
}

export function normalSample(seed: number, mean: number, stdDev: number): RngResult<number> {
  const r1 = nextRandom(seed);
  const r2 = nextRandom(r1.seed);
  const u1 = Math.max(1e-7, r1.value);
  const u2 = r2.value;
  const z = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  return { value: mean + z * stdDev, seed: r2.seed };
}

export function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

export function hashString(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
