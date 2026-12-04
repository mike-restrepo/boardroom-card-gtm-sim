import type { EventOutcome } from '../../schema/types.js';

export function normalizeSeed(seed: number): number {
  if (!Number.isFinite(seed)) {
    throw new Error(`Seed must be a finite number (got ${seed}).`);
  }
  return seed >>> 0;
}

/**
 * Pure Mulberry32 step.
 * Takes a 32-bit unsigned state and returns a uniform float in [0, 1) plus the next 32-bit unsigned state.
 */
export function nextRandom(rngState: number): {
  value: number;
  nextState: number;
} {
  const nextState = ((rngState >>> 0) + 0x6d2b79f5) >>> 0;
  let t = Math.imul(nextState ^ (nextState >>> 15), 1 | nextState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextState };
}

/**
 * Generates a fresh 4-to-6-digit seed (1000..999999) for a new player run.
 */
export function generateSeed(randomFn: () => number = Math.random): number {
  const min = 1000;
  const max = 999999;
  return Math.floor(randomFn() * (max - min + 1)) + min;
}

export function pickWeightedIndex<T>(
  items: readonly T[],
  getWeight: (item: T) => number,
  unitRoll: number,
): number {
  if (items.length === 0) {
    throw new Error('Cannot pick from an empty weighted pool.');
  }
  const totalWeight = items.reduce((sum, item) => sum + getWeight(item), 0);
  if (totalWeight <= 0) {
    throw new Error(`Total pool weight must be positive (got ${totalWeight}).`);
  }
  const threshold = unitRoll * totalWeight;
  let cumulative = 0;
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i]!;
    cumulative += getWeight(item);
    if (threshold < cumulative) {
      return i;
    }
  }
  return items.length - 1;
}

export function pickOutcomeIndex(
  outcomes: readonly EventOutcome[],
  unitRoll: number,
): number {
  if (outcomes.length === 0) {
    throw new Error('Cannot pick from an empty outcomes list.');
  }
  let cumulative = 0;
  for (let i = 0; i < outcomes.length; i += 1) {
    const outcome = outcomes[i]!;
    cumulative += outcome.chance;
    if (unitRoll < cumulative) {
      return i;
    }
  }
  return outcomes.length - 1;
}
