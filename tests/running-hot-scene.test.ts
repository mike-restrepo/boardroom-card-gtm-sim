import { describe, expect, it } from 'vitest';
import { loadBundledDaylineScenario } from '../src/content/browser.js';
import { availableOptions, currentDecision } from '../src/engine/reducer.js';
import { resolveSessionTimeLabels } from '../src/ui/format.js';
import {
  deriveRunningHotContext,
  deriveRunningHotResultContext,
  getRunningHotBoardMode,
  getRunningHotCommitmentRows,
  getRunningHotContextLine,
  getRunningHotDecisionExpression,
  getRunningHotHeaderBadge,
  getRunningHotPillLabel,
  getRunningHotResultExpression,
  getRunningHotRetentionCost,
  getRunningHotStanceLabels,
  getRunningHotStatusText,
  isRunningHotLead,
} from '../src/ui/scenes/runningHot.js';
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

function advanceSeed1001HealthyBreakthroughToTurn5(
  scenario: ReturnType<typeof loadBundledDaylineScenario>,
) {
  let session = createInitialSession(scenario, 1001);
  session = startIntro(session);
  session = beginQuarter(session);

  for (const optionId of ['B', 'C', 'C', 'C'] as const) {
    expect(session.step.kind).toBe('decision');
    session = chooseDecision(session, optionId, scenario);
    session = advanceStep(session);
    session = playPastTurnEvents(session, scenario);
  }

  expect(session.step.kind).toBe('decision');
  expect(session.snapshot.turn).toBe(5);
  return session;
}

function advanceSeed4821ExhaustedToTurn5(
  scenario: ReturnType<typeof loadBundledDaylineScenario>,
) {
  let session = createInitialSession(scenario, 4821);
  session = startIntro(session);
  session = beginQuarter(session);

  for (const optionId of ['A', 'A', 'A', 'C'] as const) {
    expect(session.step.kind).toBe('decision');
    session = chooseDecision(session, optionId, scenario);
    session = advanceStep(session);
    session = playPastTurnEvents(session, scenario);
  }

  expect(session.step.kind).toBe('decision');
  expect(session.snapshot.turn).toBe(5);
  return session;
}

describe('Turn 5 Running Hot scene helpers', () => {
  const scenario = loadBundledDaylineScenario();
  const burnoutDecision = scenario.decisions.find((d) => d.id === 'burnout')!;

  it('highlights Marcus and Elena as leads and adapts stance labels to branch state', () => {
    expect(isRunningHotLead('eng')).toBe(true);
    expect(isRunningHotLead('sales')).toBe(true);
    expect(isRunningHotLead('cfo')).toBe(false);
    expect(isRunningHotLead('risk')).toBe(false);

    const retentionCost = getRunningHotRetentionCost(burnoutDecision);
    expect(retentionCost).toBe(250);

    const healthyBreakthrough = deriveRunningHotContext(70, [
      'early_pay_deferred',
      'eng_breakthrough',
    ]);
    expect(healthyBreakthrough.teamState).toBe('healthy');
    expect(healthyBreakthrough.earlyPayDeferred).toBe(true);
    expect(healthyBreakthrough.hasDebitRailsBreakthrough).toBe(true);
    expect(getRunningHotStanceLabels(healthyBreakthrough, retentionCost)).toEqual({
      cfo: 'Bonus = $250K',
      risk: 'Crunch breeds bugs',
      eng: 'Keep rails team',
      sales: 'Hold remaining scope',
    });

    const exhausted = deriveRunningHotContext(50, []);
    expect(exhausted.teamState).toBe('exhausted');
    expect(exhausted.earlyPayDeferred).toBe(false);
    expect(exhausted.hasDebitRailsBreakthrough).toBe(false);
    expect(getRunningHotStanceLabels(exhausted, retentionCost)).toEqual({
      cfo: 'Bonus = $250K',
      risk: 'Fatigue breeds bugs',
      eng: 'Team or timeline',
      sales: 'Hold 4 more weeks',
    });
  });

  it('maps decision and result expressions across options A, B, and C', () => {
    expect(getRunningHotDecisionExpression('cfo')).toBe('guarded');
    expect(getRunningHotDecisionExpression('eng')).toBe('guarded');
    expect(getRunningHotDecisionExpression('sales')).toBe('guarded');
    expect(getRunningHotDecisionExpression('risk')).toBe('guarded');

    // Option A: Marcus (+15), Dana (0, saves $250K), Priya (0, avoids fatigue bugs) receptive; Elena (-8) guarded
    expect(getRunningHotResultExpression('eng', 15, 'A')).toBe('receptive');
    expect(getRunningHotResultExpression('cfo', 0, 'A')).toBe('receptive');
    expect(getRunningHotResultExpression('risk', 0, 'A')).toBe('receptive');
    expect(getRunningHotResultExpression('sales', -8, 'A')).toBe('guarded');

    // Option B: Marcus (+8) and Elena (0, keeps scope/timeline) receptive; Dana (-10) and Priya (0, fatigue persists) guarded
    expect(getRunningHotResultExpression('eng', 8, 'B')).toBe('receptive');
    expect(getRunningHotResultExpression('sales', 0, 'B')).toBe('receptive');
    expect(getRunningHotResultExpression('cfo', -10, 'B')).toBe('guarded');
    expect(getRunningHotResultExpression('risk', 0, 'B')).toBe('guarded');

    // Option C: Elena (+5) receptive; Marcus (-15), Dana (0), Priya (0) guarded
    expect(getRunningHotResultExpression('sales', 5, 'C')).toBe('receptive');
    expect(getRunningHotResultExpression('eng', -15, 'C')).toBe('guarded');
    expect(getRunningHotResultExpression('cfo', 0, 'C')).toBe('guarded');
    expect(getRunningHotResultExpression('risk', 0, 'C')).toBe('guarded');
  });

  it('formats branch-accurate commitment rows, affordability gates, and spoiler-free status copy', () => {
    expect(getRunningHotBoardMode()).toBe('pending');
    expect(getRunningHotBoardMode('A')).toBe('protect_weekends');
    expect(getRunningHotBoardMode('B')).toBe('retention_bonuses');
    expect(getRunningHotBoardMode('C')).toBe('push_through');

    const healthyBreakthrough = deriveRunningHotContext(70, [
      'early_pay_deferred',
      'eng_breakthrough',
    ]);
    expect(getRunningHotContextLine(healthyBreakthrough)).toMatch(/Debit-rails team healthy/);
    expect(getRunningHotHeaderBadge(healthyBreakthrough)).toBe('DEBIT-RAILS · CRUNCH AHEAD');

    const rowsHealthy = getRunningHotCommitmentRows(1600, 250, healthyBreakthrough);
    expect(rowsHealthy[0]!.costTag).toBe('No spend · Trim polish');
    expect(rowsHealthy[1]!.costTag).toBe('$250K · $1.35M left');
    expect(rowsHealthy[1]!.affordable).toBe(true);
    expect(rowsHealthy[1]!.commitment).toContain('debit-rails leads');
    expect(rowsHealthy[2]!.costTag).toBe('No spend · 4 wks full effort');
    expect(rowsHealthy[2]!.commitment).toContain('rested team');

    const rowsLowBudget = getRunningHotCommitmentRows(200, 250, healthyBreakthrough);
    expect(rowsLowBudget[1]!.affordable).toBe(false);
    expect(rowsLowBudget[1]!.costTag).toBe('Needs $250K');

    const exhausted = deriveRunningHotContext(50, []);
    expect(getRunningHotContextLine(exhausted)).toBe(
      '4 crunch weekends logged · 2 senior engineers interviewing',
    );
    expect(getRunningHotHeaderBadge(exhausted)).toBe('4 CRUNCH WKS · 2 INTERVIEWING');

    // Healthy status copy must not contradict healthy branch; exhausted copy must not mention debit-rails or "before crunch starts"
    const healthyStatusA = getRunningHotStatusText('A', 1600, 250, healthyBreakthrough);
    const healthyStatusB = getRunningHotStatusText('B', 1350, 250, healthyBreakthrough);
    const healthyStatusC = getRunningHotStatusText('C', 1600, 250, healthyBreakthrough);
    expect(healthyStatusA).toContain('debit-rails');
    expect(healthyStatusB).toContain('debit-rails');
    expect(healthyStatusC).toContain('debit-rails');
    for (const text of [healthyStatusA, healthyStatusB, healthyStatusC]) {
      expect(text).not.toMatch(/four-weekend|4 straight weekends|Resignation|Go \/ No-Go|Spending Freeze/i);
    }

    const exhaustedStatusA = getRunningHotStatusText('A', 1750, 250, exhausted);
    const exhaustedStatusB = getRunningHotStatusText('B', 1500, 250, exhausted);
    const exhaustedStatusC = getRunningHotStatusText('C', 1750, 250, exhausted);
    expect(exhaustedStatusA).toContain('recover');
    expect(exhaustedStatusB).toContain('four-weekend grind');
    expect(exhaustedStatusC).toContain('exhausted team');
    for (const text of [exhaustedStatusA, exhaustedStatusB, exhaustedStatusC]) {
      expect(text).not.toMatch(/debit-rails|before crunch starts|Resignation|Go \/ No-Go|Spending Freeze/i);
    }

    expect(getRunningHotPillLabel('A', 1600, 250, healthyBreakthrough)).toBe(
      'Weekends banned · Polish trimmed',
    );
    expect(getRunningHotPillLabel('B', 1350, 250, healthyBreakthrough)).toBe(
      '$250K bonuses · $1.35M left',
    );
    expect(getRunningHotPillLabel('C', 1600, 250, healthyBreakthrough)).toBe(
      '4 wks sprint · Goodwill spent',
    );
    expect(getRunningHotPillLabel('C', 1750, 250, exhausted)).toBe(
      '4 wks full push · High attrition',
    );
  });

  it('recovers pre-decision context for results without leaking Turn 5 eng_breakthrough event', () => {
    const resultContext = deriveRunningHotResultContext(
      70,
      20,
      ['eng_breakthrough'],
      [{ eventId: 'eng_breakthrough' }],
    );
    expect(resultContext.teamState).toBe('exhausted');
    expect(resultContext.preMorale).toBe(50);
    expect(resultContext.hasDebitRailsBreakthrough).toBe(false);
  });

  it('disables Option B when budget is below $250K', () => {
    const healthySession = advanceSeed1001HealthyBreakthroughToTurn5(scenario);
    const gatedState = {
      ...healthySession.gameState,
      budget: 200,
    };
    const gatedOptions = availableOptions(gatedState, scenario);
    const optA = gatedOptions.find((entry) => entry.option.id === 'A')!;
    const optB = gatedOptions.find((entry) => entry.option.id === 'B')!;
    const optC = gatedOptions.find((entry) => entry.option.id === 'C')!;
    expect(optA.enabled).toBe(true);
    expect(optB.enabled).toBe(false);
    expect(optB.option.requiresText).toBe('Needs at least $250K remaining.');
    expect(optC.enabled).toBe(true);
  });

  it('replays seed 1001 healthy + debit-rails breakthrough route through Turn 5 A/B/C and advances cleanly to Turn 6', () => {
    const turn5Entry = advanceSeed1001HealthyBreakthroughToTurn5(scenario);
    expect(turn5Entry.snapshot.metrics.morale).toBe(70);
    expect(turn5Entry.snapshot.budget).toBe(1600);
    expect(turn5Entry.gameState.flags).toContain('early_pay_deferred');
    expect(turn5Entry.gameState.flags).toContain('eng_breakthrough');

    const resolvedDecision = currentDecision(turn5Entry.gameState, scenario)!;
    expect(resolvedDecision.id).toBe('burnout');
    expect(resolvedDecision.brief).toContain('debit-card rails');
    expect(resolvedDecision.takes.eng).toContain('debit-rails reuse');
    expect(resolvedDecision.takes.sales).toContain('already gave up Early Pay');
    expect(resolvedDecision.takes.risk).toContain('Even a rested team');
    expect(resolvedDecision.options[0]!.summary).toContain('trim secondary polish');
    expect(resolvedDecision.options[2]!.summary).toContain('weekend sprints');

    // Immediate results for A, B, and C
    const afterA = chooseDecision(turn5Entry, 'A', scenario);
    expect(afterA.step.kind).toBe('decision_result');
    expect(afterA.snapshot.metrics.morale).toBe(90);
    expect(afterA.gameState.turnHistory[4]!.resultText).toContain('debit-rails breakthrough');
    const nextAfterA = advanceStep(afterA);
    expect(nextAfterA.step.kind).toBe('decision');
    expect(nextAfterA.snapshot.turn).toBe(6);

    const afterB = chooseDecision(turn5Entry, 'B', scenario);
    expect(afterB.step.kind).toBe('decision_result');
    expect(afterB.snapshot.budget).toBe(1350);
    expect(afterB.snapshot.metrics.morale).toBe(80);
    expect(afterB.gameState.turnHistory[4]!.resultText).toContain('debit-rails team intact');
    const nextAfterB = advanceStep(afterB);
    expect(nextAfterB.step.kind).toBe('decision');
    expect(nextAfterB.snapshot.turn).toBe(6);

    const afterC = chooseDecision(turn5Entry, 'C', scenario);
    expect(afterC.step.kind).toBe('decision_result');
    expect(afterC.snapshot.metrics.morale).toBe(50);
    expect(afterC.gameState.flags).toContain('burnout');
    expect(afterC.gameState.turnHistory[4]!.resultText).toContain('debit-rails breakthrough in a single week');
    const nextAfterC = advanceStep(afterC);
    expect(nextAfterC.step.kind).toBe('decision');
    expect(nextAfterC.snapshot.turn).toBe(6);
  });

  it('replays seed 4821 exhausted route through Turn 5 A/B/C and preserves exact event order', () => {
    const turn5Entry = advanceSeed4821ExhaustedToTurn5(scenario);
    expect(turn5Entry.snapshot.metrics.morale).toBe(50);
    expect(turn5Entry.snapshot.budget).toBe(1750);
    expect(turn5Entry.gameState.flags).not.toContain('early_pay_deferred');
    expect(turn5Entry.gameState.flags).not.toContain('eng_breakthrough');

    const resolvedDecision = currentDecision(turn5Entry.gameState, scenario)!;
    expect(resolvedDecision.id).toBe('burnout');
    expect(resolvedDecision.brief).toContain('four straight weekends');
    expect(resolvedDecision.takes.eng).toBe('I need you to choose: the team or the timeline.');
    expect(resolvedDecision.options[0]!.summary).toBe('Protect the team and drop the last stretch features.');
    expect(resolvedDecision.options[2]!.summary).toBe('Ask for four more weeks of full effort.');

    // Option A: immediate result stays exhausted-branch accurate (before eng_breakthrough event fires), then advances to Weeks 9–10 eng_breakthrough
    const afterA = chooseDecision(turn5Entry, 'A', scenario);
    const turn5A = afterA.gameState.turnHistory[4]!;
    expect(turn5A.resultText).toContain('first full weekend off');
    const resultContextA = deriveRunningHotResultContext(
      afterA.snapshot.metrics.morale,
      turn5A.decisionDelta.metrics.morale,
      afterA.gameState.flags,
      turn5A.events,
    );
    expect(resultContextA.teamState).toBe('exhausted');
    expect(resultContextA.hasDebitRailsBreakthrough).toBe(false);

    const nextAfterA = advanceStep(afterA);
    expect(nextAfterA.step.kind).toBe('resolved_event');
    expect(turn5A.events[0]!.eventId).toBe('eng_breakthrough');
    expect(resolveSessionTimeLabels(nextAfterA, scenario).eventTimeLabel).toBe('Weeks 9–10');

    // Option B: immediate result and advances to Turn 6
    const afterB = chooseDecision(turn5Entry, 'B', scenario);
    expect(afterB.snapshot.budget).toBe(1500);
    expect(afterB.snapshot.metrics.morale).toBe(60);
    expect(afterB.gameState.turnHistory[4]!.resultText).toContain('Sleep would help more');
    const nextAfterB = advanceStep(afterB);
    expect(nextAfterB.step.kind).toBe('decision');
    expect(nextAfterB.snapshot.turn).toBe(6);

    // Option C: immediate result and advances to Weeks 9–10 key_departure with burnout variant
    const afterC = chooseDecision(turn5Entry, 'C', scenario);
    expect(afterC.snapshot.metrics.morale).toBe(30);
    expect(afterC.gameState.turnHistory[4]!.resultText).toContain('logging attrition risk');
    const nextAfterC = advanceStep(afterC);
    expect(nextAfterC.step.kind).toBe('resolved_event');
    const turn5C = afterC.gameState.turnHistory[4]!;
    expect(turn5C.events[0]!.eventId).toBe('key_departure');
    expect(turn5C.events[0]!.text).toContain('push-through mandate');
    expect(resolveSessionTimeLabels(nextAfterC, scenario).eventTimeLabel).toBe('Weeks 9–10');
  });
});
