import {
  STAKEHOLDER_IDS,
  type Decision,
  type EventChoice,
  type Option,
  type ScenarioEvent,
  type StakeholderId,
  type TextVariant,
  type Tier,
} from '../../schema/types.js';
import { type ConditionContext, evaluateConditions } from './conditions.js';

/**
 * Resolves an ordered list of conditional text variants against the given state.
 * The first variant whose conditions all pass wins; otherwise returns fallback.
 */
export function resolveText(
  fallback: string,
  variants: readonly TextVariant[] | undefined,
  state: ConditionContext,
): string {
  if (!variants || variants.length === 0) {
    return fallback;
  }
  for (const variant of variants) {
    if (evaluateConditions(variant.conditions, state)) {
      return variant.text;
    }
  }
  return fallback;
}

export function resolveOption(
  option: Option,
  state: ConditionContext,
): Option {
  return {
    ...option,
    summary: resolveText(option.summary, option.summaryVariants, state),
    resultText: resolveText(
      option.resultText,
      option.resultTextVariants,
      state,
    ),
  };
}

export function resolveDecision(
  decision: Decision,
  state: ConditionContext,
): Decision {
  const resolvedTakes = {} as Record<StakeholderId, string>;
  for (const id of STAKEHOLDER_IDS) {
    resolvedTakes[id] = resolveText(
      decision.takes[id],
      decision.takeVariants?.[id],
      state,
    );
  }
  return {
    ...decision,
    brief: resolveText(decision.brief, decision.briefVariants, state),
    takes: resolvedTakes,
    options: decision.options.map((opt) => resolveOption(opt, state)),
  };
}

export function resolveEventChoice(
  choice: EventChoice,
  state: ConditionContext,
): EventChoice {
  return {
    ...choice,
    resultText: resolveText(
      choice.resultText,
      choice.resultTextVariants,
      state,
    ),
  };
}

export function resolveEvent(
  event: ScenarioEvent,
  state: ConditionContext,
): ScenarioEvent {
  const text = resolveText(event.text, event.textVariants, state);
  if (event.outcomes) {
    return {
      ...event,
      text,
      outcomes: event.outcomes.map((outcome) => ({
        ...outcome,
        text: resolveText(outcome.text, outcome.textVariants, state),
      })),
    };
  }
  if (event.choices) {
    return {
      ...event,
      text,
      choices: event.choices.map((choice) => resolveEventChoice(choice, state)),
    };
  }
  return {
    ...event,
    text,
  };
}

export function resolveTierText(tier: Tier, state: ConditionContext): Tier {
  return {
    ...tier,
    text: resolveText(tier.text, tier.textVariants, state),
  };
}
