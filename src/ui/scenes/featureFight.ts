import type {
  DecisionOptionId,
  Stakeholder,
  StakeholderId,
} from '../../../schema/types.js';

/** Canonical left-to-right seating order from the player's seat. */
export const TABLE_SEATING_ORDER: readonly StakeholderId[] = [
  'cfo',
  'eng',
  'sales',
  'risk',
];

export type ExecutiveExpression = 'receptive' | 'guarded';

export const STAKEHOLDER_FIRST_NAMES: Record<StakeholderId, string> = {
  cfo: 'Dana',
  eng: 'Marcus',
  sales: 'Elena',
  risk: 'Priya',
};

export const FEATURE_FIGHT_PROP_TITLES: Record<StakeholderId, string> = {
  cfo: 'Budget Grid · $2M cap',
  eng: '12-Week Launch Calendar',
  sales: 'Early Pay Campaign Proof',
  risk: 'Credit & Risk Ledger',
};

export function orderStakeholdersBySeat(
  stakeholders: readonly Stakeholder[],
): Stakeholder[] {
  const orderIndex = new Map<StakeholderId, number>(
    TABLE_SEATING_ORDER.map((id, idx) => [id, idx]),
  );
  return [...stakeholders].sort(
    (a, b) => (orderIndex.get(a.id) ?? 99) - (orderIndex.get(b.id) ?? 99),
  );
}

export function getFeatureFightDecisionExpression(
  id: StakeholderId,
): ExecutiveExpression {
  return id === 'sales' ? 'receptive' : 'guarded';
}

export function getFeatureFightResultExpression(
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
  if (id === 'cfo' && optionId === 'B') {
    return 'receptive';
  }
  return 'guarded';
}

export function isEarlyPayCrossedOut(
  decisionId: string,
  optionId: DecisionOptionId,
): boolean {
  return decisionId === 'scope' && optionId === 'B';
}

export function getEarlyPayProofStatusText(optionId: DecisionOptionId): string {
  switch (optionId) {
    case 'B':
      return 'Early Pay is crossed off the Week 12 launch proof and moved to fast-follow.';
    case 'A':
      return 'Early Pay stays on the Week 12 launch proof alongside the full feature pitch.';
    case 'C':
      return 'Early Pay stays on the Week 12 launch proof, backed by contractor capacity.';
  }
}
