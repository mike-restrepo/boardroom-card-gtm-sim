import type {
  Decision,
  DecisionOptionId,
  StakeholderId,
} from '../../../schema/types.js';
import { formatBudget } from '../format.js';
import type { ExecutiveExpression } from './featureFight.js';

export type GoNoGoEntryState = 'phased_waitlist' | 'closed_beta_only';

export type GoNoGoScheduleMode =
  | 'pending'
  | 'public_monday'
  | 'waitlist_monday'
  | 'slip_two_weeks';

export interface GoNoGoContext {
  entryState: GoNoGoEntryState;
  hasPhasedRollout: boolean;
}

export interface GoNoGoScheduleRow {
  id: DecisionOptionId;
  label: string;
  costTag: string;
  mondayAccess: string;
  twoWeeksLater: string;
  detail: string;
}

export interface GoNoGoResultMilestone {
  key: 'current' | 'monday' | 'two_weeks' | 'reserve';
  label: string;
  value: string;
}

export function deriveGoNoGoContext(flags: readonly string[]): GoNoGoContext {
  const hasPhasedRollout = flags.includes('phased_rollout');
  return {
    entryState: hasPhasedRollout ? 'phased_waitlist' : 'closed_beta_only',
    hasPhasedRollout,
  };
}

export function getGoNoGoDelayCost(decision: Decision): number {
  const optionC = decision.options.find((option) => option.id === 'C');
  const rawBudget = optionC?.effect.budget;
  if (typeof rawBudget === 'number' && rawBudget !== 0) {
    return Math.abs(rawBudget);
  }
  return 150;
}

export function getGoNoGoReserveAfterDelay(
  budgetK: number,
  delayCostK: number,
): number {
  return Math.max(0, budgetK - delayCostK);
}

export function isGoNoGoLead(id: StakeholderId): boolean {
  return id === 'sales' || id === 'risk';
}

export function getGoNoGoStanceLabels(
  _delayCostK = 150,
): Record<StakeholderId, string> {
  return {
    cfo: 'No post-send surprises',
    eng: 'Ready as we’ll be',
    sales: 'Launch Mon 9 a.m.',
    risk: 'First-hour plan',
  };
}

export function getGoNoGoDecisionExpression(
  id: StakeholderId,
): ExecutiveExpression {
  return id === 'sales' ? 'receptive' : 'guarded';
}

export function getGoNoGoResultExpression(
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
  if (optionId === 'B' && (id === 'cfo' || id === 'eng')) {
    return 'receptive';
  }
  if (optionId === 'C' && id === 'risk') {
    return 'receptive';
  }
  return 'guarded';
}

export function getGoNoGoScheduleMode(
  optionId?: DecisionOptionId,
): GoNoGoScheduleMode {
  switch (optionId) {
    case 'A':
      return 'public_monday';
    case 'B':
      return 'waitlist_monday';
    case 'C':
      return 'slip_two_weeks';
    default:
      return 'pending';
  }
}

export function getGoNoGoCurrentAccessLabel(context: GoNoGoContext): string {
  return context.hasPhasedRollout
    ? 'Closed beta + first 10% of waitlist'
    : 'Closed beta only';
}

export function getGoNoGoHeaderBadge(context: GoNoGoContext): string {
  return context.hasPhasedRollout
    ? 'LIVE: BETA + 10% WAITLIST'
    : 'LIVE: CLOSED BETA ONLY';
}

export function getGoNoGoOptionSummary(
  optionId: DecisionOptionId,
  fallbackSummary: string,
  context: GoNoGoContext,
  delayCostK: number,
  budgetK: number,
): string {
  const cost = formatBudget(delayCostK);
  const reserveAfter = formatBudget(
    getGoNoGoReserveAfterDelay(budgetK, delayCostK),
  );

  switch (optionId) {
    case 'A':
      return 'Open public access Monday at 9 a.m. (Week 12 target) and send the queued press release.';
    case 'B':
      return context.hasPhasedRollout
        ? 'Expand Monday at 9 a.m. from the first 10% to the rest of the waitlist, then open public access two weeks later.'
        : 'Open the full waitlist Monday at 9 a.m., then open public access two weeks later.';
    case 'C':
      return context.hasPhasedRollout
        ? `Move public launch two weeks out—nobody new Monday while beta and the first 10% keep access—re-date Monday’s release, and spend ${cost} testing and hardening fraud rules (${reserveAfter} left).`
        : `Move public launch two weeks out—nobody new Monday while the closed beta keeps access—re-date Monday’s release, and spend ${cost} testing and hardening fraud rules (${reserveAfter} left).`;
    default:
      return fallbackSummary;
  }
}

export function getGoNoGoScheduleRows(
  budgetK: number,
  delayCostK: number,
  context: GoNoGoContext,
): GoNoGoScheduleRow[] {
  const cost = formatBudget(delayCostK);
  const reserveAfter = formatBudget(
    getGoNoGoReserveAfterDelay(budgetK, delayCostK),
  );

  return [
    {
      id: 'A',
      label: 'Public launch',
      costTag: '$0 · Send Mon 9 a.m.',
      mondayAccess: 'Public access opens',
      twoWeeksLater: 'Public already live',
      detail:
        'Mon 9 a.m.: Open public access to everyone. +2 wks: Public already open.',
    },
    {
      id: 'B',
      label: 'Waitlist first',
      costTag: '$0 · Staged open',
      mondayAccess: context.hasPhasedRollout
        ? 'Rest of waitlist (10% → 100%)'
        : 'Full waitlist opens',
      twoWeeksLater: 'Public access opens',
      detail: context.hasPhasedRollout
        ? 'Mon 9 a.m.: Expand from first 10% to rest of waitlist. +2 wks: Public access.'
        : 'Mon 9 a.m.: Open full waitlist. +2 wks: Public access.',
    },
    {
      id: 'C',
      label: 'Slip two weeks',
      costTag: `${cost} · ${reserveAfter} left`,
      mondayAccess: context.hasPhasedRollout
        ? 'No new access; re-date release (beta + 10% stay live)'
        : 'No new access; re-date release (closed beta stays live)',
      twoWeeksLater: 'Public access opens after hardening',
      detail: context.hasPhasedRollout
        ? `Mon 9 a.m.: No new access; re-date release (beta + 10% keep access). +2 wks: Public access opens after ${cost} fraud-rule hardening (remaining risk stays).`
        : `Mon 9 a.m.: No new access; re-date release (closed beta keeps access). +2 wks: Public access opens after ${cost} fraud-rule hardening (remaining risk stays).`,
    },
  ];
}

export function getGoNoGoResultMilestones(
  optionId: DecisionOptionId,
  remainingBudgetK: number,
  spentBudgetK: number,
  delayCostK: number,
  context: GoNoGoContext,
): GoNoGoResultMilestone[] {
  const currentValue = context.hasPhasedRollout
    ? 'Closed beta + first 10% of waitlist (access unchanged)'
    : 'Closed beta banking customers (access unchanged)';

  const remaining = formatBudget(remainingBudgetK);
  const cost = formatBudget(delayCostK);
  const spent = formatBudget(spentBudgetK);

  switch (optionId) {
    case 'A':
      return [
        { key: 'current', label: 'Already live', value: currentValue },
        {
          key: 'monday',
          label: 'Monday 9 a.m.',
          value: 'Press release sends as drafted; public access opens to everyone.',
        },
        {
          key: 'two_weeks',
          label: 'Two weeks later',
          value: 'Public access continues—no second gate.',
        },
        {
          key: 'reserve',
          label: 'Spend & reserve',
          value: `$0 launch spend · ${remaining} remaining`,
        },
      ];
    case 'B':
      return [
        { key: 'current', label: 'Already live', value: currentValue },
        {
          key: 'monday',
          label: 'Monday 9 a.m.',
          value: context.hasPhasedRollout
            ? 'Revised release expands access from the first 10% to the rest of the waitlist.'
            : 'Revised release opens access to the full waitlist.',
        },
        {
          key: 'two_weeks',
          label: 'Two weeks later',
          value: 'Public access opens to everyone.',
        },
        {
          key: 'reserve',
          label: 'Spend & reserve',
          value: `$0 launch spend · ${remaining} remaining`,
        },
      ];
    case 'C':
      return [
        { key: 'current', label: 'Already live', value: currentValue },
        {
          key: 'monday',
          label: 'Monday 9 a.m.',
          value: context.hasPhasedRollout
            ? 'Announcement re-dated +2 weeks; nobody new gets access while closed beta and first 10% stay live.'
            : 'Announcement re-dated +2 weeks; nobody new gets access while closed beta stays live.',
        },
        {
          key: 'two_weeks',
          label: 'Two weeks later',
          value:
            'Public access opens after the fraud-rule testing and hardening sprint (lowers exposure; remaining fraud risk still applies).',
        },
        {
          key: 'reserve',
          label: 'Spend & reserve',
          value:
            spentBudgetK < delayCostK
              ? `${spent} remaining reserve applied to ${cost} hardening sprint · ${remaining} left`
              : `${cost} hardening sprint · ${remaining} remaining`,
        },
      ];
  }
}

export function getGoNoGoStatusText(
  optionId: DecisionOptionId,
  remainingBudgetK: number,
  spentBudgetK: number,
  delayCostK: number,
  context: GoNoGoContext,
): string {
  const remaining = formatBudget(remainingBudgetK);
  const cost = formatBudget(delayCostK);
  const spent = formatBudget(spentBudgetK);

  switch (optionId) {
    case 'A':
      return context.hasPhasedRollout
        ? `Monday's 9 a.m. press release goes out on the Week 12 target, expanding beyond the closed beta and first 10% to full public access with ${remaining} in reserve.`
        : `Monday's 9 a.m. press release goes out on the Week 12 target, opening Dayline beyond the closed beta to full public access with ${remaining} in reserve.`;
    case 'B':
      return context.hasPhasedRollout
        ? `Monday's 9 a.m. release is revised for a staged opening: access expands from the first 10% to the rest of the waitlist first, with public access opening two weeks later and ${remaining} in reserve.`
        : `Monday's 9 a.m. release is revised for a staged opening: the full waitlist gets access beyond the closed beta on Monday, with public access opening two weeks later and ${remaining} in reserve.`;
    case 'C': {
      const spendPhrase =
        spentBudgetK < delayCostK
          ? `Applying the remaining ${spent} toward the ${cost} fraud-rule testing and hardening sprint leaves ${remaining} in reserve`
          : `Spending ${cost} on a two-week fraud-rule testing and hardening sprint leaves ${remaining} in reserve`;
      return context.hasPhasedRollout
        ? `Monday's 9 a.m. press release is re-dated by two weeks: nobody new gets access Monday while the closed beta and first 10% of the waitlist keep access, and public access opens two weeks later. ${spendPhrase}; the extra testing lowers fraud exposure without promising a zero-incident opening.`
        : `Monday's 9 a.m. press release is re-dated by two weeks: nobody new gets access Monday while the closed beta keeps access, and public access opens two weeks later. ${spendPhrase}; the extra testing lowers fraud exposure without promising a zero-incident opening.`;
    }
  }
}

export function getGoNoGoPillLabel(
  optionId: DecisionOptionId,
  remainingBudgetK: number,
  delayCostK: number,
  context: GoNoGoContext,
): string {
  const remaining = formatBudget(remainingBudgetK);
  const cost = formatBudget(delayCostK);

  switch (optionId) {
    case 'A':
      return 'Mon 9 a.m. · Public open';
    case 'B':
      return context.hasPhasedRollout
        ? 'Mon: 10% → full waitlist · +2 wks public'
        : 'Mon: Full waitlist · +2 wks public';
    case 'C':
      return `Public +2 wks · ${cost} hardening · ${remaining} left`;
  }
}
