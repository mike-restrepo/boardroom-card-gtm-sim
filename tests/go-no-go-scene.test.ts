import { describe, expect, it } from 'vitest';
import { loadBundledDaylineScenario } from '../src/content/browser.js';
import { availableOptions, currentDecision } from '../src/engine/reducer.js';
import { encodeRunCode, replay } from '../src/engine/replay.js';
import { finalResult } from '../src/engine/scoring.js';
import { resolveSessionTimeLabels } from '../src/ui/format.js';
import {
  deriveGoNoGoContext,
  getGoNoGoCurrentAccessLabel,
  getGoNoGoDecisionExpression,
  getGoNoGoDelayCost,
  getGoNoGoHeaderBadge,
  getGoNoGoOptionSummary,
  getGoNoGoPillLabel,
  getGoNoGoReserveAfterDelay,
  getGoNoGoResultExpression,
  getGoNoGoResultMilestones,
  getGoNoGoScheduleMode,
  getGoNoGoScheduleRows,
  getGoNoGoStanceLabels,
  getGoNoGoStatusText,
  isGoNoGoLead,
} from '../src/ui/scenes/goNoGo.js';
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

function advanceMainRouteToTurn6(
  scenario: ReturnType<typeof loadBundledDaylineScenario>,
  seed: number,
  mainDecisions: readonly ('A' | 'B' | 'C')[],
) {
  let session = createInitialSession(scenario, seed);
  session = startIntro(session);
  session = beginQuarter(session);

  for (const optionId of mainDecisions) {
    expect(session.step.kind).toBe('decision');
    session = chooseDecision(session, optionId, scenario);
    session = advanceStep(session);
    session = playPastTurnEvents(session, scenario);
  }

  expect(session.step.kind).toBe('decision');
  expect(session.snapshot.turn).toBe(6);
  return session;
}

describe('Turn 6 Go / No-Go scene helpers and routes', () => {
  const scenario = loadBundledDaylineScenario();
  const goNoGoDecision = scenario.decisions.find((d) => d.id === 'go_no_go')!;

  it('derives both entry states, leads, stance labels, and executive expressions', () => {
    expect(isGoNoGoLead('sales')).toBe(true);
    expect(isGoNoGoLead('risk')).toBe(true);
    expect(isGoNoGoLead('cfo')).toBe(false);
    expect(isGoNoGoLead('eng')).toBe(false);

    const delayCost = getGoNoGoDelayCost(goNoGoDecision);
    expect(delayCost).toBe(150);
    expect(getGoNoGoStanceLabels(delayCost)).toEqual({
      cfo: 'No post-send surprises',
      eng: 'Ready as we’ll be',
      sales: 'Launch Mon 9 a.m.',
      risk: 'First-hour plan',
    });

    const phased = deriveGoNoGoContext(['early_pay_deferred', 'phased_rollout']);
    expect(phased.entryState).toBe('phased_waitlist');
    expect(phased.hasPhasedRollout).toBe(true);
    expect(getGoNoGoCurrentAccessLabel(phased)).toBe(
      'Closed beta + first 10% of waitlist',
    );
    expect(getGoNoGoHeaderBadge(phased)).toBe('LIVE: BETA + 10% WAITLIST');

    const betaOnly = deriveGoNoGoContext(['early_pay_deferred']);
    expect(betaOnly.entryState).toBe('closed_beta_only');
    expect(betaOnly.hasPhasedRollout).toBe(false);
    expect(getGoNoGoCurrentAccessLabel(betaOnly)).toBe('Closed beta only');
    expect(getGoNoGoHeaderBadge(betaOnly)).toBe('LIVE: CLOSED BETA ONLY');

    expect(getGoNoGoDecisionExpression('sales')).toBe('receptive');
    expect(getGoNoGoDecisionExpression('risk')).toBe('guarded');
    expect(getGoNoGoDecisionExpression('cfo')).toBe('guarded');
    expect(getGoNoGoDecisionExpression('eng')).toBe('guarded');

    // Option A: sales (+10) receptive; cfo/eng/risk (0) guarded
    expect(getGoNoGoResultExpression('sales', 10, 'A')).toBe('receptive');
    expect(getGoNoGoResultExpression('cfo', 0, 'A')).toBe('guarded');
    expect(getGoNoGoResultExpression('eng', 0, 'A')).toBe('guarded');
    expect(getGoNoGoResultExpression('risk', 0, 'A')).toBe('guarded');

    // Option B: risk (+10), cfo (0), eng (0) receptive; sales (-5) guarded
    expect(getGoNoGoResultExpression('risk', 10, 'B')).toBe('receptive');
    expect(getGoNoGoResultExpression('cfo', 0, 'B')).toBe('receptive');
    expect(getGoNoGoResultExpression('eng', 0, 'B')).toBe('receptive');
    expect(getGoNoGoResultExpression('sales', -5, 'B')).toBe('guarded');

    // Option C: eng (+5), risk (0, hardening sprint) receptive; cfo (-10), sales (-15) guarded
    expect(getGoNoGoResultExpression('eng', 5, 'C')).toBe('receptive');
    expect(getGoNoGoResultExpression('risk', 0, 'C')).toBe('receptive');
    expect(getGoNoGoResultExpression('cfo', -10, 'C')).toBe('guarded');
    expect(getGoNoGoResultExpression('sales', -15, 'C')).toBe('guarded');
  });

  it('honors both entry states, engine reserve math, no C gate, and spoiler-free non-guarantee copy', () => {
    expect(getGoNoGoScheduleMode()).toBe('pending');
    expect(getGoNoGoScheduleMode('A')).toBe('public_monday');
    expect(getGoNoGoScheduleMode('B')).toBe('waitlist_monday');
    expect(getGoNoGoScheduleMode('C')).toBe('slip_two_weeks');

    expect(getGoNoGoReserveAfterDelay(1350, 150)).toBe(1200);
    expect(getGoNoGoReserveAfterDelay(100, 150)).toBe(0);

    const phased = deriveGoNoGoContext(['phased_rollout']);
    const betaOnly = deriveGoNoGoContext([]);

    const rowsPhased = getGoNoGoScheduleRows(1350, 150, phased);
    expect(rowsPhased[0]!.costTag).toBe('$0 · Send Mon 9 a.m.');
    expect(rowsPhased[1]!.mondayAccess).toBe('Rest of waitlist (10% → 100%)');
    expect(rowsPhased[1]!.twoWeeksLater).toBe('Public access opens');
    expect(rowsPhased[2]!.costTag).toBe('$150K · $1.2M left');
    expect(rowsPhased[2]!.mondayAccess).toBe(
      'No new access; re-date release (beta + 10% stay live)',
    );
    expect(rowsPhased[2]!.twoWeeksLater).toBe(
      'Public access opens after hardening',
    );
    expect(rowsPhased[2]!.detail).toContain('Public access opens');

    const rowsBetaOnly = getGoNoGoScheduleRows(1500, 150, betaOnly);
    expect(rowsBetaOnly[1]!.mondayAccess).toBe('Full waitlist opens');
    expect(rowsBetaOnly[2]!.costTag).toBe('$150K · $1.35M left');
    expect(rowsBetaOnly[2]!.mondayAccess).toBe(
      'No new access; re-date release (closed beta stays live)',
    );
    expect(rowsBetaOnly[2]!.twoWeeksLater).toBe(
      'Public access opens after hardening',
    );

    // Option C has no scenario-defined affordability gate even below $150K
    const turn6Phased = advanceMainRouteToTurn6(scenario, 1001, [
      'B',
      'C',
      'C',
      'C',
      'B',
    ]);
    const lowBudgetState = { ...turn6Phased.gameState, budget: 100 };
    const lowBudgetOptions = availableOptions(lowBudgetState, scenario);
    expect(lowBudgetOptions.every((entry) => entry.enabled)).toBe(true);

    const summaryBPhased = getGoNoGoOptionSummary('B', '', phased, 150, 1350);
    const summaryBBeta = getGoNoGoOptionSummary('B', '', betaOnly, 150, 1500);
    expect(summaryBPhased).toContain('first 10% to the rest of the waitlist');
    expect(summaryBBeta).toContain('full waitlist Monday at 9 a.m.');

    const summaryCPhased = getGoNoGoOptionSummary('C', '', phased, 150, 1350);
    const summaryCBeta = getGoNoGoOptionSummary('C', '', betaOnly, 150, 1500);
    expect(summaryCPhased).toContain('Move public launch two weeks out');
    expect(summaryCPhased).toContain('nobody new Monday');
    expect(summaryCPhased).toContain('beta and the first 10% keep access');
    expect(summaryCPhased).toContain('$150K');
    expect(summaryCPhased).toContain('$1.2M left');
    expect(summaryCBeta).toContain('Move public launch two weeks out');
    expect(summaryCBeta).toContain('nobody new Monday');
    expect(summaryCBeta).toContain('closed beta keeps access');
    expect(summaryCBeta).toContain('$1.35M left');

    const statusCPhased = getGoNoGoStatusText('C', 1200, 150, 150, phased);
    const statusCBeta = getGoNoGoStatusText('C', 1350, 150, 150, betaOnly);
    const statusCLowReserve = getGoNoGoStatusText('C', 0, 100, 150, betaOnly);
    expect(statusCPhased).toContain('nobody new gets access Monday');
    expect(statusCPhased).toContain('closed beta and first 10%');
    expect(statusCPhased).toContain('public access opens two weeks later');
    expect(statusCPhased).toContain('re-dated by two weeks');
    expect(statusCPhased).toContain('$150K');
    expect(statusCPhased).toContain('$1.2M');
    expect(statusCPhased).toContain('without promising a zero-incident opening');
    expect(statusCBeta).toContain('nobody new gets access Monday');
    expect(statusCBeta).toContain('closed beta keeps access');
    expect(statusCBeta).toContain('public access opens two weeks later');
    expect(statusCLowReserve).toContain('remaining $100K toward the $150K');

    const milestonesC = getGoNoGoResultMilestones('C', 0, 100, 150, betaOnly);
    expect(milestonesC.find((m) => m.key === 'monday')?.value).toContain(
      'nobody new gets access',
    );
    expect(milestonesC.find((m) => m.key === 'two_weeks')?.value).toContain(
      'Public access opens',
    );
    expect(milestonesC.find((m) => m.key === 'reserve')?.value).toBe(
      '$100K remaining reserve applied to $150K hardening sprint · $0 left',
    );
    expect(getGoNoGoPillLabel('C', 1200, 150, phased)).toBe(
      'Public +2 wks · $150K hardening · $1.2M left',
    );

    // Ensure no spoiler leaks and no promise of a fraud-free opening
    for (const text of [
      summaryCPhased,
      summaryCBeta,
      statusCPhased,
      statusCBeta,
      getGoNoGoStatusText('A', 1350, 0, 150, phased),
      getGoNoGoStatusText('B', 1350, 0, 150, phased),
      getGoNoGoPillLabel('C', 1200, 150, phased),
    ]) {
      expect(text).not.toMatch(
        /fraud-free|eliminates fraud|prevents all fraud|Fraud Ring|Regulatory Hold|Solid Launch|Breakout/i,
      );
    }
  });

  it('plays seed 1001 BCCCB (first 10% already admitted) across Turn 6 A, B, and C through ending', () => {
    const turn6Entry = advanceMainRouteToTurn6(scenario, 1001, [
      'B',
      'C',
      'C',
      'C',
      'B',
    ]);
    expect(turn6Entry.gameState.flags).toContain('phased_rollout');
    expect(turn6Entry.snapshot.budget).toBe(1350);

    const decision = currentDecision(turn6Entry.gameState, scenario)!;
    expect(decision.id).toBe('go_no_go');
    expect(decision.brief).toContain('first 10% of the waitlist');

    // Option A
    let afterA = chooseDecision(turn6Entry, 'A', scenario);
    expect(afterA.step.kind).toBe('decision_result');
    expect(afterA.snapshot.budget).toBe(1350);
    expect(afterA.gameState.turnHistory[5]!.resultText).toContain(
      'Public access opens at 9 a.m. Monday',
    );
    afterA = playPastTurnEvents(advanceStep(afterA), scenario);
    expect(afterA.step.kind).toBe('ending');
    expect(encodeRunCode(afterA.gameState)).toBe('1001-BCACCBA');
    expect(replay(scenario, 1001, 'BCACCBA').choiceLog).toEqual(
      afterA.gameState.choiceLog,
    );

    // Option B (phased variant)
    let afterB = chooseDecision(turn6Entry, 'B', scenario);
    expect(afterB.step.kind).toBe('decision_result');
    expect(afterB.gameState.turnHistory[5]!.resultText).toContain(
      'expand from the initial 10% slice to the full waitlist on Monday',
    );
    afterB = playPastTurnEvents(advanceStep(afterB), scenario);
    expect(afterB.step.kind).toBe('ending');
    expect(encodeRunCode(afterB.gameState)).toBe('1001-BCACCBB');

    // Option C
    let afterC = chooseDecision(turn6Entry, 'C', scenario);
    expect(afterC.step.kind).toBe('decision_result');
    expect(afterC.snapshot.budget).toBe(1200);
    expect(afterC.gameState.flags).toContain('delayed_launch');
    expect(afterC.gameState.turnHistory[5]!.resultText).toContain(
      'press release gets a new date',
    );
    afterC = playPastTurnEvents(advanceStep(afterC), scenario);
    expect(afterC.step.kind).toBe('ending');
    expect(encodeRunCode(afterC.gameState)).toBe('1001-BCACCBCA');
    expect(replay(scenario, 1001, 'BCACCBCA').choiceLog).toEqual(
      afterC.gameState.choiceLog,
    );
  });

  it('plays seed 4821 AAACB (closed beta only) across Turn 6 A, B, and C through ending', () => {
    const turn6Entry = advanceMainRouteToTurn6(scenario, 4821, [
      'A',
      'A',
      'A',
      'C',
      'B',
    ]);
    expect(turn6Entry.gameState.flags).not.toContain('phased_rollout');
    expect(turn6Entry.snapshot.budget).toBe(1500);

    const decision = currentDecision(turn6Entry.gameState, scenario)!;
    expect(decision.id).toBe('go_no_go');
    expect(decision.brief).toContain('beyond the closed beta');
    expect(decision.brief).not.toContain('first 10%');

    // Option A
    let afterA = chooseDecision(turn6Entry, 'A', scenario);
    expect(afterA.step.kind).toBe('decision_result');
    expect(afterA.snapshot.budget).toBe(1500);
    afterA = playPastTurnEvents(advanceStep(afterA), scenario);
    expect(afterA.step.kind).toBe('ending');
    expect(encodeRunCode(afterA.gameState)).toBe('4821-AAAACBA');
    expect(replay(scenario, 4821, 'AAAACBA').choiceLog).toEqual(
      afterA.gameState.choiceLog,
    );

    // Option B (closed-beta-only wording)
    let afterB = chooseDecision(turn6Entry, 'B', scenario);
    expect(afterB.step.kind).toBe('decision_result');
    expect(afterB.gameState.turnHistory[5]!.resultText).toContain(
      'open Dayline to the full waitlist on Monday',
    );
    afterB = playPastTurnEvents(advanceStep(afterB), scenario);
    expect(afterB.step.kind).toBe('ending');
    expect(encodeRunCode(afterB.gameState)).toBe('4821-AAAACBB');

    // Option C
    let afterC = chooseDecision(turn6Entry, 'C', scenario);
    expect(afterC.step.kind).toBe('decision_result');
    expect(afterC.snapshot.budget).toBe(1350);
    expect(afterC.gameState.flags).toContain('delayed_launch');
    afterC = playPastTurnEvents(advanceStep(afterC), scenario);
    expect(afterC.step.kind).toBe('ending');
    expect(encodeRunCode(afterC.gameState)).toBe('4821-AAAACBCA');
    expect(replay(scenario, 4821, 'AAAACBCA').choiceLog).toEqual(
      afterC.gameState.choiceLog,
    );
  });

  it('preserves Turn 6 decision → result → delayed-opening Fraud Ring → ending order on 1237-BABBAAC', () => {
    let session = advanceMainRouteToTurn6(scenario, 1237, [
      'B',
      'A',
      'B',
      'B',
      'A',
    ]);
    // Adjust Turn 2 interactive event choice on 1237 (advanceMainRouteToTurn6 picked 'A'; 1237-BABBAAC picks 'B' at event)
    session = createInitialSession(scenario, 1237);
    session = beginQuarter(startIntro(session));
    for (const [idx, choice] of ['B', 'A', 'B', 'B', 'A', 'A'].entries()) {
      if (session.step.kind === 'decision') {
        session = chooseDecision(session, choice as 'A' | 'B' | 'C', scenario);
        session = advanceStep(session);
      } else if (session.step.kind === 'interactive_event') {
        session = chooseEventOption(session, choice as 'A' | 'B', scenario);
        session = advanceStep(session);
      }
      while (session.step.kind === 'resolved_event') {
        session = advanceStep(session);
      }
      if (idx === 5) {
        break;
      }
    }
    while (session.step.kind === 'resolved_event') {
      session = advanceStep(session);
    }

    expect(session.step.kind).toBe('decision');
    expect(session.snapshot.turn).toBe(6);

    // Choose C: immediate decision_result first
    session = chooseDecision(session, 'C', scenario);
    expect(session.step.kind).toBe('decision_result');
    expect(resolveSessionTimeLabels(session, scenario)).toEqual({
      statusTimeLabel: 'Weeks 11–12',
      eventTimeLabel: 'Weeks 11–12',
    });

    // Advance: delayed-opening Fraud Ring fires before ending
    session = advanceStep(session);
    expect(session.step.kind).toBe('resolved_event');
    expect(session.gameState.turnHistory[5]!.events[0]!.eventId).toBe(
      'fraud_spike_delayed',
    );
    expect(resolveSessionTimeLabels(session, scenario)).toEqual({
      statusTimeLabel: 'Two weeks after the launch target',
      eventTimeLabel: 'At delayed opening',
    });

    // Advance: ending
    session = advanceStep(session);
    expect(session.step.kind).toBe('ending');
    expect(encodeRunCode(session.gameState)).toBe('1237-BABBAAC');
    expect(finalResult(session.gameState, scenario).tier.title).toBe(
      'Solid Launch',
    );
  });
});
