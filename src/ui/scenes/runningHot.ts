import type {
  Decision,
  DecisionOptionId,
  StakeholderId,
} from '../../../schema/types.js';
import { formatBudget } from '../format.js';
import type { ExecutiveExpression } from './featureFight.js';

export type RunningHotTeamState = 'healthy' | 'exhausted';

export type RunningHotBoardMode =
  | 'pending'
  | 'protect_weekends'
  | 'retention_bonuses'
  | 'push_through';

export interface RunningHotContext {
  teamState: RunningHotTeamState;
  earlyPayDeferred: boolean;
  hasDebitRailsBreakthrough: boolean;
  preMorale: number;
}

export interface RunningHotCommitmentRow {
  id: DecisionOptionId;
  label: string;
  costTag: string;
  commitment: string;
  affordable: boolean;
}

export function deriveRunningHotContext(
  morale: number,
  flags: readonly string[],
): RunningHotContext {
  const teamState: RunningHotTeamState = morale >= 65 ? 'healthy' : 'exhausted';
  const earlyPayDeferred = flags.includes('early_pay_deferred');
  const hasDebitRailsBreakthrough =
    morale >= 65 && flags.includes('eng_breakthrough');
  return {
    teamState,
    earlyPayDeferred,
    hasDebitRailsBreakthrough,
    preMorale: morale,
  };
}

export function deriveRunningHotResultContext(
  postMorale: number,
  moraleDelta: number,
  flags: readonly string[],
  turnEvents: readonly { eventId: string }[],
): RunningHotContext {
  const preMorale = postMorale - moraleDelta;
  const hadBreakthroughBeforeTurn5 =
    flags.includes('eng_breakthrough') &&
    !turnEvents.some((event) => event.eventId === 'eng_breakthrough');
  const effectiveFlags = hadBreakthroughBeforeTurn5
    ? flags
    : flags.filter((flag) => flag !== 'eng_breakthrough');
  return deriveRunningHotContext(preMorale, effectiveFlags);
}

export function getRunningHotRetentionCost(decision: Decision): number {
  const optionB = decision.options.find((option) => option.id === 'B');
  const rawBudget = optionB?.effect.budget;
  if (typeof rawBudget === 'number' && rawBudget !== 0) {
    return Math.abs(rawBudget);
  }
  return 250;
}

export function isRunningHotLead(id: StakeholderId): boolean {
  return id === 'eng' || id === 'sales';
}

export function getRunningHotStanceLabels(
  context: RunningHotContext,
  retentionCostK = 250,
): Record<StakeholderId, string> {
  return {
    cfo: `Bonus = ${formatBudget(retentionCostK)}`,
    risk:
      context.teamState === 'healthy'
        ? 'Crunch breeds bugs'
        : 'Fatigue breeds bugs',
    eng: context.hasDebitRailsBreakthrough
      ? 'Keep rails team'
      : context.teamState === 'healthy'
        ? 'Protect weekends'
        : 'Team or timeline',
    sales:
      context.teamState === 'healthy' && context.earlyPayDeferred
        ? 'Hold remaining scope'
        : 'Hold 4 more weeks',
  };
}

export function getRunningHotDecisionExpression(
  _id: StakeholderId,
): ExecutiveExpression {
  return 'guarded';
}

export function getRunningHotResultExpression(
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
  if (optionId === 'A') {
    return 'receptive';
  }
  if (optionId === 'B' && id === 'sales') {
    return 'receptive';
  }
  return 'guarded';
}

export function getRunningHotBoardMode(
  optionId?: DecisionOptionId,
): RunningHotBoardMode {
  switch (optionId) {
    case 'A':
      return 'protect_weekends';
    case 'B':
      return 'retention_bonuses';
    case 'C':
      return 'push_through';
    default:
      return 'pending';
  }
}

export function getRunningHotContextLine(context: RunningHotContext): string {
  if (context.teamState === 'exhausted') {
    return '4 crunch weekends logged · 2 senior engineers interviewing';
  }
  if (context.hasDebitRailsBreakthrough) {
    return 'Debit-rails team healthy · Crunch ahead · 2 senior leads fielding recruiter calls';
  }
  return 'Team healthy so far · Weekend crunch ahead · 2 senior engineers fielding recruiter calls';
}

export function getRunningHotHeaderBadge(context: RunningHotContext): string {
  if (context.teamState === 'exhausted') {
    return '4 CRUNCH WKS · 2 INTERVIEWING';
  }
  if (context.hasDebitRailsBreakthrough) {
    return 'DEBIT-RAILS · CRUNCH AHEAD';
  }
  return 'TEAM HEALTHY · CRUNCH AHEAD';
}

export function getRunningHotCommitmentRows(
  budgetK: number,
  retentionCostK: number,
  context: RunningHotContext,
): RunningHotCommitmentRow[] {
  const canAffordBonus = budgetK >= retentionCostK;
  const bonusLabel = formatBudget(retentionCostK);

  const commitmentA =
    context.teamState === 'healthy'
      ? context.earlyPayDeferred
        ? 'Lock in no-weekend guardrails before crunch hits; trim secondary onboarding polish while keeping the virtual card and 3% cashback.'
        : 'Lock in no-weekend guardrails before crunch hits; move two stretch features to post-launch.'
      : context.earlyPayDeferred
        ? 'Ban weekend work so the team gets relief; keep the virtual card and 3% cashback while moving secondary polish post-launch.'
        : 'Ban weekend work so the team recovers; move two stretch features to the post-launch backlog.';

  const commitmentB = context.hasDebitRailsBreakthrough
    ? `Spend ${bonusLabel} on retention bonuses to keep both debit-rails leads off recruiter calls while holding full scope.`
    : context.teamState === 'healthy'
      ? `Spend ${bonusLabel} on retention bonuses to hold both senior engineers past recruiter calls without cutting scope.`
      : `Spend ${bonusLabel} on retention bonuses to keep both interviewing senior engineers through launch with full scope.`;

  const commitmentC =
    context.teamState === 'healthy'
      ? 'Ask a rested team for four more weeks of full effort with weekend sprints to hold full launch scope.'
      : 'Ask a strained team for four more weeks of full effort with no scope relief and rising attrition risk.';

  return [
    {
      id: 'A',
      label: 'Protect weekends',
      costTag: context.earlyPayDeferred
        ? 'No spend · Trim polish'
        : 'No spend · Cut stretch',
      commitment: commitmentA,
      affordable: true,
    },
    {
      id: 'B',
      label: 'Retention bonuses',
      costTag: canAffordBonus
        ? `${bonusLabel} · ${formatBudget(budgetK - retentionCostK)} left`
        : `Needs ${bonusLabel}`,
      commitment: commitmentB,
      affordable: canAffordBonus,
    },
    {
      id: 'C',
      label: 'Push through',
      costTag: 'No spend · 4 wks full effort',
      commitment: commitmentC,
      affordable: true,
    },
  ];
}

export function getRunningHotStatusText(
  optionId: DecisionOptionId,
  remainingBudgetK: number,
  retentionCostK: number,
  context: RunningHotContext,
): string {
  const reserve = formatBudget(remainingBudgetK);
  const bonus = formatBudget(retentionCostK);

  switch (optionId) {
    case 'A':
      if (context.hasDebitRailsBreakthrough) {
        return `No-weekend guardrails are locked in, protecting the debit-rails team's pace and keeping ${reserve} in launch reserve. Secondary polish moves post-launch while the virtual card and 3% cashback stay intact.`;
      }
      if (context.teamState === 'healthy') {
        return context.earlyPayDeferred
          ? `No-weekend guardrails are locked in before crunch starts, keeping ${reserve} in launch reserve. Secondary polish moves post-launch while the virtual card and 3% cashback stay on track.`
          : `No-weekend guardrails are locked in before crunch starts, keeping ${reserve} in launch reserve while two stretch features move to the post-launch backlog.`;
      }
      return context.earlyPayDeferred
        ? `Weekend work is banned so the team can recover, keeping ${reserve} in launch reserve. The virtual card and 3% cashback stay in scope while secondary polish moves post-launch.`
        : `Weekend work is banned so the team can recover, keeping ${reserve} in launch reserve while two stretch features move to the post-launch backlog.`;

    case 'B':
      if (context.hasDebitRailsBreakthrough) {
        return `Retention bonuses totaling ${bonus} keep the debit-rails team intact through launch, leaving ${reserve} in launch reserve with current scope unchanged.`;
      }
      if (context.teamState === 'healthy') {
        return `Retention bonuses totaling ${bonus} keep both senior engineers committed through launch without cutting scope, leaving ${reserve} in launch reserve.`;
      }
      return `Retention bonuses totaling ${bonus} keep both senior engineers onboard through launch despite the four-weekend grind, leaving ${reserve} in launch reserve.`;

    case 'C':
      if (context.hasDebitRailsBreakthrough) {
        return `Full-effort weekend sprints are ordered for the final four weeks, spending the goodwill earned from the debit-rails reuse while holding ${reserve} in reserve.`;
      }
      if (context.teamState === 'healthy') {
        return `Weekend sprints are ordered for the final four weeks on a previously healthy team, holding full scope and ${reserve} in reserve at steep morale cost.`;
      }
      return `Four more weeks of full effort are ordered on top of an exhausted team, keeping full scope and ${reserve} in reserve while attrition risk spikes.`;
  }
}

export function getRunningHotPillLabel(
  optionId: DecisionOptionId,
  remainingBudgetK: number,
  retentionCostK: number,
  context: RunningHotContext,
): string {
  const reserve = formatBudget(remainingBudgetK);
  const bonus = formatBudget(retentionCostK);

  switch (optionId) {
    case 'A':
      return context.earlyPayDeferred
        ? 'Weekends banned · Polish trimmed'
        : 'Weekends banned · Stretch cut';
    case 'B':
      return `${bonus} bonuses · ${reserve} left`;
    case 'C':
      return context.teamState === 'healthy'
        ? '4 wks sprint · Goodwill spent'
        : '4 wks full push · High attrition';
  }
}
