import type {
  Decision,
  DecisionOptionId,
  StakeholderId,
} from '../../../schema/types.js';
import { formatBudget } from '../format.js';
import type { ExecutiveExpression } from './featureFight.js';

export type MarketingBoardMode =
  | 'pending'
  | 'creator_campaign'
  | 'partner_integration'
  | 'organic_referrals';

export const MARKETING_BET_STANCE_LABELS: Record<StakeholderId, string> = {
  cfo: 'Guard launch reserve',
  eng: 'No late integration',
  sales: 'Back $500K creators',
  risk: 'Hold creators to terms',
};

export function isMarketingBetLead(id: StakeholderId): boolean {
  return id === 'cfo' || id === 'sales';
}

export function getMarketingBetDecisionExpression(
  id: StakeholderId,
): ExecutiveExpression {
  return id === 'sales' ? 'receptive' : 'guarded';
}

export function getMarketingBetResultExpression(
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
  if (id === 'eng' && (optionId === 'A' || optionId === 'C')) {
    return 'receptive';
  }
  if (id === 'risk' && optionId === 'C') {
    return 'receptive';
  }
  return 'guarded';
}

export function getMarketingBoardMode(
  optionId?: DecisionOptionId,
): MarketingBoardMode {
  switch (optionId) {
    case 'A':
      return 'creator_campaign';
    case 'B':
      return 'partner_integration';
    case 'C':
      return 'organic_referrals';
    default:
      return 'pending';
  }
}

export function getMarketingChannelCosts(
  decision: Decision,
): Record<DecisionOptionId, number> {
  const costs: Record<DecisionOptionId, number> = { A: 0, B: 0, C: 0 };
  for (const option of decision.options) {
    costs[option.id] = Math.abs(option.effect.budget ?? 0);
  }
  return costs;
}

export interface MarketingBriefRow {
  id: DecisionOptionId;
  label: string;
  spendText: string;
  reserveText: string;
  tradeoff: string;
  affordable: boolean;
}

export function getMarketingBriefRows(
  budgetK: number,
  costs: Record<DecisionOptionId, number>,
): MarketingBriefRow[] {
  const canAffordCreators = budgetK >= costs.A;
  return [
    {
      id: 'A',
      label: 'Creators',
      spendText: `${formatBudget(costs.A)} spend`,
      reserveText: canAffordCreators
        ? `${formatBudget(budgetK - costs.A)} left`
        : `Needs ${formatBudget(costs.A)}`,
      tradeoff: 'Widest reach. Creator claims must stay within the card terms.',
      affordable: canAffordCreators,
    },
    {
      id: 'B',
      label: 'Delivery-app partner',
      spendText: `${formatBudget(costs.B)} spend`,
      reserveText: `${formatBudget(Math.max(0, budgetK - costs.B))} left`,
      tradeoff:
        'Co-marketing reach requires engineering to build an integration.',
      affordable: budgetK >= costs.B,
    },
    {
      id: 'C',
      label: 'Referrals',
      spendText: `${formatBudget(costs.C)} spend`,
      reserveText: `${formatBudget(Math.max(0, budgetK - costs.C))} left`,
      tradeoff:
        'A small sign-up bonus brings steadier, slower growth and preserves the most reserve.',
      affordable: budgetK >= costs.C,
    },
  ];
}

export function getMarketingOptionSummary(
  optionId: DecisionOptionId,
  fallbackSummary: string,
  costK?: number,
): string {
  if (!costK || costK <= 0) {
    return fallbackSummary;
  }
  const formattedCost = formatBudget(costK);
  switch (optionId) {
    case 'A':
      return `Spend ${formattedCost} on creators for the widest reach. Their claims must stay within the card terms.`;
    case 'B':
      return `Spend ${formattedCost} for strong reach, but engineering has to build the integration.`;
    case 'C':
      return `Spend ${formattedCost} on a referral waitlist with a small bonus for each sign-up.`;
  }
}

function resolveOptionSpend(
  optionId: DecisionOptionId,
  costs?: Record<DecisionOptionId, number>,
): string {
  const fallbackCosts: Record<DecisionOptionId, number> = {
    A: 500,
    B: 100,
    C: 50,
  };
  const costK = costs?.[optionId] ?? fallbackCosts[optionId];
  return formatBudget(costK);
}

export function getMarketingStatusText(
  optionId: DecisionOptionId,
  remainingBudgetK: number,
  costs?: Record<DecisionOptionId, number>,
): string {
  const spend = resolveOptionSpend(optionId, costs);
  const reserve = formatBudget(remainingBudgetK);
  switch (optionId) {
    case 'A':
      return `Creator campaign funded at ${spend}, leaving ${reserve} in launch reserve. Creator claims must stay strictly inside card terms.`;
    case 'B':
      return `Delivery-app co-marketing approved at ${spend}, leaving ${reserve} in launch reserve while engineering builds the partner integration.`;
    case 'C':
      return `Organic referral waitlist approved at ${spend}, keeping ${reserve} in launch reserve with steady sign-ups and no engineering drag.`;
  }
}

export function getMarketingPillLabel(
  optionId: DecisionOptionId,
  remainingBudgetK: number,
  costs?: Record<DecisionOptionId, number>,
): string {
  const spend = resolveOptionSpend(optionId, costs);
  const reserve = formatBudget(remainingBudgetK);
  switch (optionId) {
    case 'A':
      return `Creators · ${spend} · ${reserve} left`;
    case 'B':
      return `Partner · ${spend} · Eng build`;
    case 'C':
      return `Referrals · ${spend} · ${reserve} left`;
  }
}
