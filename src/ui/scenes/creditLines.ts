import type { DecisionOptionId, StakeholderId } from '../../../schema/types.js';
import type { ExecutiveExpression } from './featureFight.js';

export type UnderwritingSheetMode =
  | 'pending'
  | 'selected_500'
  | 'selected_2000'
  | 'split_test';

export const CREDIT_LINES_STANCE_LABELS: Record<StakeholderId, string> = {
  cfo: 'Revenue vs. loss curve',
  eng: 'Limit logic by Friday',
  sales: 'Pushes $2,000 day one',
  risk: 'Pushes $500 beta cap',
};

export function isCreditLinesLead(id: StakeholderId): boolean {
  return id === 'risk' || id === 'sales';
}

export function getCreditLinesDecisionExpression(
  id: StakeholderId,
): ExecutiveExpression {
  return id === 'sales' ? 'receptive' : 'guarded';
}

export function getCreditLinesResultExpression(
  id: StakeholderId,
  trustDelta: number,
  optionId?: DecisionOptionId,
): ExecutiveExpression {
  if (trustDelta > 0) {
    return 'receptive';
  }
  if (trustDelta < 0) {
    return 'guarded';
  }
  if (id === 'cfo' && optionId === 'A') {
    return 'receptive';
  }
  if (id === 'eng' && (optionId === 'A' || optionId === 'B')) {
    return 'receptive';
  }
  return 'guarded';
}

export function getUnderwritingSheetMode(
  optionId?: DecisionOptionId,
): UnderwritingSheetMode {
  switch (optionId) {
    case 'A':
      return 'selected_500';
    case 'B':
      return 'selected_2000';
    case 'C':
      return 'split_test';
    default:
      return 'pending';
  }
}

export function getUnderwritingStatusText(optionId: DecisionOptionId): string {
  switch (optionId) {
    case 'A':
      return 'Underwriting sheet marked at $500 for the closed beta; line increases wait for six months of repayment data.';
    case 'B':
      return 'Underwriting sheet marked at $2,000 for the closed beta to match day-one competitors.';
    case 'C':
      return 'Underwriting sheet split into two closed-beta groups — $500 and $2,000 — with repayment results due in four weeks.';
  }
}

export function getUnderwritingPillLabel(optionId: DecisionOptionId): string {
  switch (optionId) {
    case 'A':
      return 'Starting line: $500';
    case 'B':
      return 'Starting line: $2,000';
    case 'C':
      return 'Split beta · Results in 4 weeks';
  }
}
