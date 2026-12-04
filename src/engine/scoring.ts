import {
  STAKEHOLDER_IDS,
  type Archetype,
  type ArchetypeTag,
  type BudgetModifier,
  type DisplayBand,
  type FinalResult,
  type GameState,
  type Scenario,
  type Tier,
} from '../../schema/types.js';
import { evaluateConditions } from './conditions.js';
import { resolveTierText } from './text.js';

/**
 * Eliminates IEEE-754 binary floating-point drift (e.g. 59.99999999999999 -> 60)
 * while preserving exact decimal score precision.
 */
export function roundScore(value: number): number {
  const rounded = Math.round(value * 1_000_000) / 1_000_000;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function computeAverageTrust(
  trust: GameState['trust'],
): number {
  const sum = STAKEHOLDER_IDS.reduce((acc, id) => acc + trust[id], 0);
  return sum / STAKEHOLDER_IDS.length;
}

/**
 * Score before the budget modifier. Used both in final scoring and in measuring
 * per-effect impact for pivotal decision attribution.
 */
export function computeBaseScore(
  state: Pick<GameState, 'metrics' | 'trust'>,
  scenario: Scenario,
): number {
  const { weights } = scenario.scoring;
  const safety = 100 - state.metrics.risk;
  const avgTrust = computeAverageTrust(state.trust);
  const raw =
    weights.readiness * state.metrics.readiness +
    weights.demand * state.metrics.demand +
    weights.safety * safety +
    weights.morale * state.metrics.morale +
    weights.trust * avgTrust;
  return roundScore(raw);
}

export function computeBudgetBonus(
  budget: number,
  scenario: Scenario,
): { bonus: number; modifier: BudgetModifier | null } {
  const sorted = [...scenario.scoring.budgetModifiers].sort(
    (a, b) => b.minBudget - a.minBudget,
  );
  for (const mod of sorted) {
    if (budget >= mod.minBudget) {
      return { bonus: mod.bonus, modifier: mod };
    }
  }
  return { bonus: 0, modifier: null };
}

export function computeTotalScore(
  state: Pick<GameState, 'budget' | 'metrics' | 'trust'>,
  scenario: Scenario,
): number {
  const base = computeBaseScore(state, scenario);
  const { bonus } = computeBudgetBonus(state.budget, scenario);
  return roundScore(base + bonus);
}

export function resolveTier(
  state: GameState,
  score: number,
  scenario: Scenario,
): Tier {
  for (const gate of scenario.scoring.gates) {
    if (evaluateConditions(gate.conditions, state)) {
      const gateTier = scenario.scoring.tiers.find(
        (t) => t.id === gate.tierId,
      );
      if (!gateTier) {
        throw new Error(
          `Scoring gate "${gate.id}" references missing tier "${gate.tierId}".`,
        );
      }
      return resolveTierText(gateTier, state);
    }
  }

  const standardTiers = scenario.scoring.tiers
    .filter((t) => !t.gateOnly)
    .sort((a, b) => b.minScore - a.minScore);

  if (standardTiers.length === 0) {
    throw new Error('Scenario has no non-gateOnly outcome tiers.');
  }

  for (const tier of standardTiers) {
    if (score >= tier.minScore) {
      return resolveTierText(tier, state);
    }
  }

  return resolveTierText(standardTiers[standardTiers.length - 1]!, state);
}

export function resolveArchetype(
  state: Pick<GameState, 'tagCounts' | 'tagSequence'>,
  scenario: Scenario,
): Archetype {
  const balancer = scenario.archetypes.find((a) => a.tag === 'tie');
  if (!balancer) {
    throw new Error('Scenario is missing the "tie" balancer archetype.');
  }

  const totalTags = state.tagSequence.length;
  if (totalTags === 0) {
    return balancer;
  }

  let maxCount = 0;
  for (const count of Object.values(state.tagCounts)) {
    if (count > maxCount) {
      maxCount = count;
    }
  }

  const maxShare = maxCount / totalTags;
  // Spec Section 5: "If no single tag makes up at least 25% of all tags earned, the player is The Balancer."
  if (maxShare < scenario.rules.archetype.balancerMaxShare) {
    return balancer;
  }

  // Ties go to the tag earned most recently.
  let winningTag: ArchetypeTag | null = null;
  for (let i = state.tagSequence.length - 1; i >= 0; i -= 1) {
    const candidate = state.tagSequence[i]!;
    if (state.tagCounts[candidate] === maxCount) {
      winningTag = candidate;
      break;
    }
  }

  if (!winningTag) {
    return balancer;
  }

  const matched = scenario.archetypes.find((a) => a.tag === winningTag);
  if (!matched) {
    throw new Error(`Scenario is missing archetype for tag "${winningTag}".`);
  }
  return matched;
}

export function resolvePivotalDecision(
  state: Pick<GameState, 'decisionImpacts'>,
  scenario: Scenario,
): { decisionId: string; impact: number } {
  if (scenario.decisions.length === 0) {
    throw new Error('Scenario has no decisions.');
  }

  let bestDecisionId = scenario.decisions[0]!.id;
  let bestImpact = roundScore(state.decisionImpacts[bestDecisionId] ?? 0);

  for (const decision of scenario.decisions) {
    const impact = roundScore(state.decisionImpacts[decision.id] ?? 0);
    if (Math.abs(impact) > Math.abs(bestImpact)) {
      bestDecisionId = decision.id;
      bestImpact = impact;
    }
  }

  return {
    decisionId: bestDecisionId,
    impact: bestImpact,
  };
}

export function getBandLabel(
  bands: readonly DisplayBand[],
  value: number,
): string {
  const sorted = [...bands].sort((a, b) => b.min - a.min);
  for (const band of sorted) {
    if (value >= band.min) {
      return band.label;
    }
  }
  return sorted[sorted.length - 1]?.label ?? '';
}

export function finalResult(
  state: GameState,
  scenario: Scenario,
): FinalResult {
  const score = computeTotalScore(state, scenario);
  const tier = resolveTier(state, score, scenario);
  const archetype = resolveArchetype(state, scenario);
  const pivotal = resolvePivotalDecision(state, scenario);

  return {
    score,
    tier,
    archetype,
    pivotal,
    finals: {
      budget: state.budget,
      metrics: { ...state.metrics },
      trust: { ...state.trust },
    },
  };
}
