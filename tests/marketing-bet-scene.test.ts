import { describe, expect, it } from 'vitest';
import { loadBundledDaylineScenario } from '../src/content/browser.js';
import { availableOptions, currentDecision } from '../src/engine/reducer.js';
import { resolveSessionTimeLabels } from '../src/ui/format.js';
import {
  MARKETING_BET_STANCE_LABELS,
  getMarketingBetDecisionExpression,
  getMarketingBetResultExpression,
  getMarketingBoardMode,
  getMarketingBriefRows,
  getMarketingChannelCosts,
  getMarketingOptionSummary,
  getMarketingPillLabel,
  getMarketingStatusText,
  isMarketingBetLead,
} from '../src/ui/scenes/marketingBet.js';
import {
  advanceStep,
  beginQuarter,
  chooseDecision,
  chooseEventOption,
  createInitialSession,
  startIntro,
} from '../src/ui/session.js';

function playPastTurnEvents(
  initialSession: ReturnType<typeof createInitialSession>,
  scenario: ReturnType<typeof loadBundledDaylineScenario>,
) {
  let session = initialSession;
  while (
    session.step.kind === 'resolved_event' ||
    session.step.kind === 'interactive_event'
  ) {
    if (session.step.kind === 'interactive_event') {
      session = chooseEventOption(session, 'A', scenario);
    }
    session = advanceStep(session);
  }
  return session;
}

function advanceSeed4821ToTurn4(
  scenario: ReturnType<typeof loadBundledDaylineScenario>,
  turn1Option: 'A' | 'B' | 'C' = 'B',
) {
  let session = createInitialSession(scenario, 4821);
  session = startIntro(session);
  session = beginQuarter(session);

  // Turn 1
  session = chooseDecision(session, turn1Option, scenario);
  session = advanceStep(session);
  session = playPastTurnEvents(session, scenario);

  // Turn 2 C (Test both lines)
  expect(session.step.kind).toBe('decision');
  expect(session.snapshot.turn).toBe(2);
  session = chooseDecision(session, 'C', scenario);
  session = advanceStep(session);
  session = playPastTurnEvents(session, scenario);

  // Turn 3 C (Negotiate a phased rollout)
  expect(session.step.kind).toBe('decision');
  expect(session.snapshot.turn).toBe(3);
  session = chooseDecision(session, 'C', scenario);
  session = advanceStep(session);
  session = playPastTurnEvents(session, scenario);

  expect(session.step.kind).toBe('decision');
  expect(session.snapshot.turn).toBe(4);
  return session;
}

describe('Turn 4 The Marketing Bet scene helpers', () => {
  const scenario = loadBundledDaylineScenario();
  const marketingDecision = scenario.decisions.find((d) => d.id === 'marketing')!;

  it('highlights Dana and Elena as leads while labeling Marcus and Priya', () => {
    expect(isMarketingBetLead('cfo')).toBe(true);
    expect(isMarketingBetLead('sales')).toBe(true);
    expect(isMarketingBetLead('eng')).toBe(false);
    expect(isMarketingBetLead('risk')).toBe(false);

    expect(MARKETING_BET_STANCE_LABELS.cfo).toMatch(/reserve/i);
    expect(MARKETING_BET_STANCE_LABELS.sales).toMatch(/500K.*creator/i);
    expect(MARKETING_BET_STANCE_LABELS.eng).toMatch(/integration/i);
    expect(MARKETING_BET_STANCE_LABELS.risk).toMatch(/creator.*terms/i);
  });

  it('maps decision and result executive expressions across options A, B, and C', () => {
    expect(getMarketingBetDecisionExpression('sales')).toBe('receptive');
    expect(getMarketingBetDecisionExpression('cfo')).toBe('guarded');
    expect(getMarketingBetDecisionExpression('eng')).toBe('guarded');
    expect(getMarketingBetDecisionExpression('risk')).toBe('guarded');

    // Option A: Elena (+15) & Marcus (0, spared integration) receptive; Dana (-15) & Priya (0, watching terms) guarded
    expect(getMarketingBetResultExpression('sales', 15, 'A')).toBe('receptive');
    expect(getMarketingBetResultExpression('eng', 0, 'A')).toBe('receptive');
    expect(getMarketingBetResultExpression('cfo', -15, 'A')).toBe('guarded');
    expect(getMarketingBetResultExpression('risk', 0, 'A')).toBe('guarded');

    // Option B: Elena (+5) & Dana (+5) receptive; Marcus (-10) & Priya (0, partner terms) guarded
    expect(getMarketingBetResultExpression('sales', 5, 'B')).toBe('receptive');
    expect(getMarketingBetResultExpression('cfo', 5, 'B')).toBe('receptive');
    expect(getMarketingBetResultExpression('eng', -10, 'B')).toBe('guarded');
    expect(getMarketingBetResultExpression('risk', 0, 'B')).toBe('guarded');

    // Option C: Dana (+12), Marcus (0), Priya (0) receptive; Elena (-10) guarded
    expect(getMarketingBetResultExpression('cfo', 12, 'C')).toBe('receptive');
    expect(getMarketingBetResultExpression('eng', 0, 'C')).toBe('receptive');
    expect(getMarketingBetResultExpression('risk', 0, 'C')).toBe('receptive');
    expect(getMarketingBetResultExpression('sales', -10, 'C')).toBe('guarded');
  });

  it('derives channel costs from scenario, formats summaries, and keeps status copy spoiler-free', () => {
    const costs = getMarketingChannelCosts(marketingDecision);
    expect(costs).toEqual({ A: 500, B: 100, C: 50 });

    expect(getMarketingBoardMode()).toBe('pending');
    expect(getMarketingBoardMode('A')).toBe('creator_campaign');
    expect(getMarketingBoardMode('B')).toBe('partner_integration');
    expect(getMarketingBoardMode('C')).toBe('organic_referrals');

    const optionA = marketingDecision.options.find((o) => o.id === 'A')!;
    const optionB = marketingDecision.options.find((o) => o.id === 'B')!;
    const optionC = marketingDecision.options.find((o) => o.id === 'C')!;

    expect(getMarketingOptionSummary('A', optionA.summary, costs.A)).toBe(
      'Spend $500K on creators for the widest reach. Their claims must stay within the card terms.',
    );
    expect(getMarketingOptionSummary('A', optionA.summary, 600)).toBe(
      'Spend $600K on creators for the widest reach. Their claims must stay within the card terms.',
    );
    expect(getMarketingOptionSummary('B', optionB.summary, costs.B)).toContain(
      '$100K',
    );
    expect(getMarketingOptionSummary('B', optionB.summary, costs.B)).toContain(
      'engineering has to build the integration',
    );
    expect(getMarketingOptionSummary('C', optionC.summary, costs.C)).toContain(
      '$50K',
    );

    const rowsAt1650 = getMarketingBriefRows(1650, costs);
    expect(rowsAt1650).toEqual([
      {
        id: 'A',
        label: 'Creators',
        spendText: '$500K spend',
        reserveText: '$1.15M left',
        tradeoff:
          'Widest reach. Creator claims must stay within the card terms.',
        affordable: true,
      },
      {
        id: 'B',
        label: 'Delivery-app partner',
        spendText: '$100K spend',
        reserveText: '$1.55M left',
        tradeoff:
          'Co-marketing reach requires engineering to build an integration.',
        affordable: true,
      },
      {
        id: 'C',
        label: 'Referrals',
        spendText: '$50K spend',
        reserveText: '$1.6M left',
        tradeoff:
          'A small sign-up bonus brings steadier, slower growth and preserves the most reserve.',
        affordable: true,
      },
    ]);
    expect(rowsAt1650[1]!.tradeoff).not.toMatch(/two engineers/i);

    const rowsAt1850 = getMarketingBriefRows(1850, costs);
    expect(rowsAt1850.map((r) => r.reserveText)).toEqual([
      '$1.35M left',
      '$1.75M left',
      '$1.8M left',
    ]);

    const rowsLowBudget = getMarketingBriefRows(450, costs);
    expect(rowsLowBudget[0]!.affordable).toBe(false);
    expect(rowsLowBudget[0]!.reserveText).toBe('Needs $500K');

    const statusA = getMarketingStatusText('A', 1150, costs);
    const statusB = getMarketingStatusText('B', 1550, costs);
    const statusC = getMarketingStatusText('C', 1600, costs);

    expect(statusA).toContain('$500K');
    expect(statusA).toContain('$1.15M');
    expect(statusA).toMatch(/terms/i);

    expect(statusB).toContain('$100K');
    expect(statusB).toContain('$1.55M');
    expect(statusB).toMatch(/integration/i);

    expect(statusC).toContain('$50K');
    expect(statusC).toContain('$1.6M');
    expect(statusC).toMatch(/referral/i);

    for (const text of [statusA, statusB, statusC]) {
      expect(text).not.toMatch(
        /split[- ]test|missed payments|Moving Target|API|freeze|burnout/i,
      );
    }

    expect(getMarketingPillLabel('A', 1150, costs)).toBe(
      'Creators · $500K · $1.15M left',
    );
    expect(getMarketingPillLabel('B', 1550, costs)).toBe(
      'Partner · $100K · Eng build',
    );
    expect(getMarketingPillLabel('C', 1600, costs)).toBe(
      'Referrals · $50K · $1.6M left',
    );
  });

  it('activates budget briefVariants at <= $1450K and disables Option A below $500K', () => {
    const lowBudgetSession = advanceSeed4821ToTurn4(scenario, 'C');
    expect(lowBudgetSession.snapshot.budget).toBe(1450);

    const resolvedDecision = currentDecision(lowBudgetSession.gameState, scenario)!;
    expect(resolvedDecision.id).toBe('marketing');
    expect(resolvedDecision.brief).toContain(
      'early commitments have already cut into the $2M budget',
    );

    const gatedState = {
      ...lowBudgetSession.gameState,
      budget: 450,
    };
    const gatedOptions = availableOptions(gatedState, scenario);
    const optA = gatedOptions.find((entry) => entry.option.id === 'A')!;
    const optB = gatedOptions.find((entry) => entry.option.id === 'B')!;
    const optC = gatedOptions.find((entry) => entry.option.id === 'C')!;
    expect(optA.enabled).toBe(false);
    expect(optA.option.requiresText).toBe('Needs at least $500K remaining.');
    expect(optB.enabled).toBe(true);
    expect(optC.enabled).toBe(true);
  });

  it('replays seed 4821 through Turn 1 B -> Turn 2 C -> Turn 3 C -> Turn 4 C and lands on Weeks 7–8 split_test_results', () => {
    const turn4Entry = advanceSeed4821ToTurn4(scenario, 'B');
    expect(turn4Entry.snapshot.budget).toBe(1650);
    expect(turn4Entry.gameState.flags).toContain('split_test');
    expect(turn4Entry.gameState.flags).toContain('phased_rollout');

    // Immediate Turn 4 C result
    const afterDecision = chooseDecision(turn4Entry, 'C', scenario);
    expect(afterDecision.step.kind).toBe('decision_result');
    expect(afterDecision.snapshot.budget).toBe(1600);
    expect(afterDecision.snapshot.metrics.demand).toBe(60);
    expect(afterDecision.snapshot.trust.cfo).toBe(64);
    expect(afterDecision.snapshot.trust.sales).toBe(48);

    const turn4Record = afterDecision.gameState.turnHistory[3]!;
    expect(turn4Record.decisionId).toBe('marketing');
    expect(turn4Record.optionId).toBe('C');
    expect(turn4Record.resultText).toBe(
      "Referrals trickle in steadily. Elena forwards you a rival's billboard without comment.",
    );

    // Advance into scheduled Weeks 7–8 split-test results
    const atSplitTest = advanceStep(afterDecision);
    expect(atSplitTest.step.kind).toBe('resolved_event');
    const labels = resolveSessionTimeLabels(atSplitTest, scenario);
    expect(labels.statusTimeLabel).toBe('Weeks 7–8');
    expect(labels.eventTimeLabel).toBe('Weeks 7–8');

    expect(turn4Record.events).toHaveLength(1);
    const splitEvent = turn4Record.events[0]!;
    expect(splitEvent.eventId).toBe('split_test_results');
    expect(splitEvent.kind).toBe('scheduled');
    expect(splitEvent.outcomeIndex).toBe(0);
    expect(splitEvent.text).toBe(
      'Higher lines drove more sign-ups with no meaningful rise in missed payments. Both sides call it a win.',
    );

    expect(atSplitTest.snapshot.budget).toBe(1600);
    expect(atSplitTest.snapshot.metrics.demand).toBe(68);
    expect(atSplitTest.snapshot.metrics.risk).toBe(32);
    expect(atSplitTest.snapshot.trust.risk).toBe(68);
    expect(atSplitTest.snapshot.trust.sales).toBe(53);

    // Check Options A and B from the same Turn 4 entry point
    const afterA = chooseDecision(turn4Entry, 'A', scenario);
    expect(afterA.snapshot.budget).toBe(1150);
    expect(afterA.snapshot.metrics.demand).toBe(75);

    const afterB = chooseDecision(turn4Entry, 'B', scenario);
    expect(afterB.snapshot.budget).toBe(1550);
    expect(afterB.gameState.flags).toContain('partner_integration');
  });
});
