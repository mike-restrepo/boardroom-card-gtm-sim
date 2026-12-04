import type {
  ComparisonOp,
  Condition,
  GameState,
} from '../../schema/types.js';

export type ConditionContext = Pick<
  GameState,
  'budget' | 'metrics' | 'trust' | 'flags' | 'turn'
>;

export function compareValues(
  left: number,
  op: ComparisonOp,
  right: number,
): boolean {
  switch (op) {
    case '>=':
      return left >= right;
    case '<=':
      return left <= right;
    case '>':
      return left > right;
    case '<':
      return left < right;
    case '==':
      return left === right;
    case '!=':
      return left !== right;
  }
}

export function evaluateCondition(
  condition: Condition,
  state: ConditionContext,
): boolean {
  switch (condition.type) {
    case 'metric': {
      const current =
        condition.key === 'budget'
          ? state.budget
          : state.metrics[condition.key];
      return compareValues(current, condition.op, condition.value);
    }
    case 'trust': {
      const current = state.trust[condition.key];
      return compareValues(current, condition.op, condition.value);
    }
    case 'flag': {
      const hasFlag = state.flags.includes(condition.key);
      return hasFlag === condition.is;
    }
    case 'turn': {
      return compareValues(state.turn, condition.op, condition.value);
    }
    case 'anyOf': {
      return condition.conditions.some((sub) => evaluateCondition(sub, state));
    }
  }
}

export function evaluateConditions(
  conditions: readonly Condition[] | undefined,
  state: ConditionContext,
): boolean {
  if (!conditions || conditions.length === 0) {
    return true;
  }
  return conditions.every((cond) => evaluateCondition(cond, state));
}
