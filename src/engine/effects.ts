import {
  METRIC_KEYS,
  STAKEHOLDER_IDS,
  type ArchetypeTag,
  type Effect,
  type GameState,
  type MetricKey,
  type Scenario,
  type ScheduledInstance,
  type StakeholderId,
  type StateDelta,
} from '../../schema/types.js';
import { computeBaseScore, roundScore } from './scoring.js';

export function clampUnitMetric(value: number): number {
  return Math.min(100, Math.max(0, value));
}

export function applyTags(
  state: GameState,
  tags: readonly ArchetypeTag[],
): GameState {
  if (tags.length === 0) {
    return state;
  }
  const nextCounts = { ...state.tagCounts };
  for (const tag of tags) {
    nextCounts[tag] = (nextCounts[tag] ?? 0) + 1;
  }
  return {
    ...state,
    tagCounts: nextCounts,
    tagSequence: [...state.tagSequence, ...tags],
  };
}

export function applyEffect(
  state: GameState,
  effect: Effect,
  scenario: Scenario,
  creditDecisionId?: string,
): { state: GameState; delta: StateDelta } {
  const beforeBaseScore = computeBaseScore(state, scenario);

  const nextBudget = Math.max(0, state.budget + (effect.budget ?? 0));

  const nextMetrics = { ...state.metrics };
  const metricDelta = {} as Record<MetricKey, number>;
  for (const key of METRIC_KEYS) {
    const rawDelta = effect.metrics?.[key] ?? 0;
    const clamped = clampUnitMetric(state.metrics[key] + rawDelta);
    nextMetrics[key] = clamped;
    metricDelta[key] = clamped - state.metrics[key];
  }

  const nextTrust = { ...state.trust };
  const trustDelta = {} as Record<StakeholderId, number>;
  for (const id of STAKEHOLDER_IDS) {
    const rawDelta = effect.trust?.[id] ?? 0;
    const clamped = clampUnitMetric(state.trust[id] + rawDelta);
    nextTrust[id] = clamped;
    trustDelta[id] = clamped - state.trust[id];
  }

  let nextFlags = state.flags;
  if (
    (effect.setFlags && effect.setFlags.length > 0) ||
    (effect.clearFlags && effect.clearFlags.length > 0)
  ) {
    const flagSet = new Set(state.flags);
    if (effect.setFlags) {
      for (const flag of effect.setFlags) {
        flagSet.add(flag);
      }
    }
    if (effect.clearFlags) {
      for (const flag of effect.clearFlags) {
        flagSet.delete(flag);
      }
    }
    nextFlags = Array.from(flagSet);
  }

  let nextScheduled: ScheduledInstance[] = state.scheduled;
  if (effect.schedule && effect.schedule.length > 0) {
    const additions: ScheduledInstance[] = effect.schedule.map((item) => ({
      eventId: item.eventId,
      dueTurn: state.turn + item.inTurns,
      sourceDecisionId: creditDecisionId ?? '',
    }));
    nextScheduled = [...state.scheduled, ...additions];
  }

  const afterBaseScore = computeBaseScore(
    { metrics: nextMetrics, trust: nextTrust },
    scenario,
  );
  const impact = roundScore(afterBaseScore - beforeBaseScore);

  let nextDecisionImpacts = state.decisionImpacts;
  if (creditDecisionId) {
    const prevImpact = state.decisionImpacts[creditDecisionId] ?? 0;
    nextDecisionImpacts = {
      ...state.decisionImpacts,
      [creditDecisionId]: roundScore(prevImpact + impact),
    };
  }

  const delta: StateDelta = {
    budget: nextBudget - state.budget,
    metrics: metricDelta,
    trust: trustDelta,
    impact,
  };

  const nextState: GameState = {
    ...state,
    budget: nextBudget,
    metrics: nextMetrics,
    trust: nextTrust,
    flags: nextFlags,
    scheduled: nextScheduled,
    decisionImpacts: nextDecisionImpacts,
  };

  return { state: nextState, delta };
}
