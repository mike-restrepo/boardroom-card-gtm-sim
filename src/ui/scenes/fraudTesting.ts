import type { DecisionOptionId, StakeholderId } from '../../../schema/types.js';
import type { ExecutiveExpression } from './featureFight.js';

export type FraudSignoffMode =
  | 'pending'
  | 'extended_qa'
  | 'ceo_waiver'
  | 'phased_rollout';

export const FRAUD_TESTING_STANCE_LABELS: Record<StakeholderId, string> = {
  cfo: 'Fraud bills > delay',
  eng: '3 wks QA or Wk 12',
  sales: 'Hold Wk 12 target',
  risk: 'No sign-off untested',
};

export function isFraudTestingLead(id: StakeholderId): boolean {
  return id === 'risk' || id === 'sales';
}

export function getFraudTestingDecisionExpression(
  _id: StakeholderId,
): ExecutiveExpression {
  return 'guarded';
}

export function getFraudTestingResultExpression(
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
  if (id === 'cfo' && (optionId === 'A' || optionId === 'C')) {
    return 'receptive';
  }
  return 'guarded';
}

export function getFraudSignoffMode(
  optionId?: DecisionOptionId,
): FraudSignoffMode {
  switch (optionId) {
    case 'A':
      return 'extended_qa';
    case 'B':
      return 'ceo_waiver';
    case 'C':
      return 'phased_rollout';
    default:
      return 'pending';
  }
}

export function getFraudTestingOptionSummary(
  optionId: DecisionOptionId,
  fallbackSummary: string,
): string {
  if (optionId === 'C') {
    return 'Expand virtual-card access beyond the closed beta to 10% of the waitlist; Priya allows it under her loss cap while QA continues.';
  }
  return fallbackSummary;
}

export function getFraudTestingResultNarrative(
  optionId: DecisionOptionId,
  fallbackResultText: string,
): string {
  if (optionId === 'A') {
    return 'You authorize the three-week fraud-rule testing extension. The closed beta stays live while wider access waits for QA sign-off, and the team grinds to absorb the schedule hit against the week 12 launch target.';
  }
  return fallbackResultText;
}

export function getFraudSignoffStatusText(optionId: DecisionOptionId): string {
  switch (optionId) {
    case 'A':
      return 'Testing window extended by three weeks for virtual-card fraud rules. The closed beta stays live while wider access waits for QA to finish.';
    case 'B':
      return 'CEO risk acceptance logged over Priya’s written objection to hold the Week 12 launch target at this decision, with 24/7 monitoring and Priya’s unilateral issuance pause authority.';
    case 'C':
      return 'Phased rollout approved: virtual-card access expands beyond the closed beta to 10% of the waitlist under Priya’s loss cap while fraud testing continues.';
  }
}

export function getFraudSignoffPillLabel(optionId: DecisionOptionId): string {
  switch (optionId) {
    case 'A':
      return 'QA extended · +3 weeks';
    case 'B':
      return 'CEO risk acceptance · 24/7 watch';
    case 'C':
      return '10% waitlist · QA continuing';
  }
}
