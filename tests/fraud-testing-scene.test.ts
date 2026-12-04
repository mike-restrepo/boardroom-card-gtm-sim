import { describe, expect, it } from 'vitest';
import { loadBundledDaylineScenario } from '../src/content/browser.js';
import {
  FRAUD_TESTING_STANCE_LABELS,
  getFraudSignoffMode,
  getFraudSignoffPillLabel,
  getFraudSignoffStatusText,
  getFraudTestingDecisionExpression,
  getFraudTestingOptionSummary,
  getFraudTestingResultExpression,
  getFraudTestingResultNarrative,
  isFraudTestingLead,
} from '../src/ui/scenes/fraudTesting.js';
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

describe('Turn 3 The Testing Gap scene helpers', () => {
  const scenario = loadBundledDaylineScenario();

  it('highlights Priya and Elena as leads while labeling Dana and Marcus', () => {
    expect(isFraudTestingLead('risk')).toBe(true);
    expect(isFraudTestingLead('sales')).toBe(true);
    expect(isFraudTestingLead('cfo')).toBe(false);
    expect(isFraudTestingLead('eng')).toBe(false);

    expect(FRAUD_TESTING_STANCE_LABELS.risk).toMatch(/sign-off/i);
    expect(FRAUD_TESTING_STANCE_LABELS.sales).toMatch(/Wk 12/i);
    expect(FRAUD_TESTING_STANCE_LABELS.cfo).toMatch(/fraud|delay/i);
    expect(FRAUD_TESTING_STANCE_LABELS.eng).toMatch(/3 wks|Wk 12/i);
  });

  it('maps decision and result executive expressions across options A, B, and C', () => {
    expect(getFraudTestingDecisionExpression('cfo')).toBe('guarded');
    expect(getFraudTestingDecisionExpression('eng')).toBe('guarded');
    expect(getFraudTestingDecisionExpression('sales')).toBe('guarded');
    expect(getFraudTestingDecisionExpression('risk')).toBe('guarded');

    // Option A: Priya (+10) & Marcus (+5) receptive, Elena (-10) guarded, Dana (0) receptive
    expect(getFraudTestingResultExpression('risk', 10, 'A')).toBe('receptive');
    expect(getFraudTestingResultExpression('eng', 5, 'A')).toBe('receptive');
    expect(getFraudTestingResultExpression('sales', -10, 'A')).toBe('guarded');
    expect(getFraudTestingResultExpression('cfo', 0, 'A')).toBe('receptive');

    // Option B: Elena (+5) receptive, Priya (-20) & Marcus (-5) guarded, Dana (0) guarded
    expect(getFraudTestingResultExpression('sales', 5, 'B')).toBe('receptive');
    expect(getFraudTestingResultExpression('risk', -20, 'B')).toBe('guarded');
    expect(getFraudTestingResultExpression('eng', -5, 'B')).toBe('guarded');
    expect(getFraudTestingResultExpression('cfo', 0, 'B')).toBe('guarded');

    // Option C: Priya (+8) & Marcus (+5) receptive, Elena (-5) guarded, Dana (0) receptive
    expect(getFraudTestingResultExpression('risk', 8, 'C')).toBe('receptive');
    expect(getFraudTestingResultExpression('eng', 5, 'C')).toBe('receptive');
    expect(getFraudTestingResultExpression('sales', -5, 'C')).toBe('guarded');
    expect(getFraudTestingResultExpression('cfo', 0, 'C')).toBe('receptive');
  });

  it('maps signoff sheet modes, status text, and pills without disclosing future fraud outcomes', () => {
    expect(getFraudSignoffMode()).toBe('pending');
    expect(getFraudSignoffMode('A')).toBe('extended_qa');
    expect(getFraudSignoffMode('B')).toBe('ceo_waiver');
    expect(getFraudSignoffMode('C')).toBe('phased_rollout');

    const statusA = getFraudSignoffStatusText('A');
    const statusB = getFraudSignoffStatusText('B');
    const statusC = getFraudSignoffStatusText('C');

    expect(statusA).toMatch(/three weeks/i);
    expect(statusA).toMatch(/closed beta/i);
    expect(statusA).toMatch(/wider access waits/i);
    expect(statusB).toMatch(/CEO risk acceptance/i);
    expect(statusB).toMatch(/Week 12 launch target/i);
    expect(statusB).toMatch(/24\/7/);
    expect(statusB).toMatch(/pause/i);
    expect(statusC).toMatch(/10%/);
    expect(statusC).toMatch(/closed beta/i);
    expect(statusC).toMatch(/loss cap/i);

    for (const text of [statusA, statusB, statusC]) {
      expect(text).not.toMatch(/fraud ring|breach|spike|newsletter|caught|two rule gaps/i);
    }

    const fraudTesting = scenario.decisions.find((d) => d.id === 'fraud_testing');
    const optionC = fraudTesting?.options.find((o) => o.id === 'C');
    const optionA = fraudTesting?.options.find((o) => o.id === 'A');

    const summaryC = getFraudTestingOptionSummary('C', optionC?.summary ?? '');
    expect(summaryC).toContain('beyond the closed beta to 10% of the waitlist');
    expect(summaryC).toMatch(/Priya allows it under her loss cap while QA continues/i);

    const narrativeA = getFraudTestingResultNarrative(
      'A',
      optionA?.resultText ?? '',
    );
    expect(narrativeA).toMatch(/three-week.*testing extension/i);
    expect(narrativeA).toMatch(/closed beta stays live/i);
    expect(narrativeA).toMatch(/wider access waits/i);
    expect(narrativeA).not.toMatch(/two rule gaps/i);

    expect(getFraudSignoffPillLabel('A')).toBe('QA extended · +3 weeks');
    expect(getFraudSignoffPillLabel('B')).toBe('CEO risk acceptance · 24/7 watch');
    expect(getFraudSignoffPillLabel('C')).toBe('10% waitlist · QA continuing');
  });

  it('preserves Turn 2 split-beta through Turn 4 across Turn 3 A, B, and C choices', () => {
    const startAtTurn3 = () => {
      let session = createInitialSession(scenario, 4821);
      session = startIntro(session);
      session = beginQuarter(session);
      session = chooseDecision(session, 'B', scenario);
      session = advanceStep(session);
      session = playPastTurnEvents(session, scenario);

      expect(session.step.kind).toBe('decision');
      expect(session.snapshot.turn).toBe(2);
      session = chooseDecision(session, 'C', scenario);
      session = advanceStep(session);
      session = playPastTurnEvents(session, scenario);

      expect(session.step.kind).toBe('decision');
      expect(session.snapshot.turn).toBe(3);
      return session;
    };

    // Option A
    let sessionA = startAtTurn3();
    sessionA = chooseDecision(sessionA, 'A', scenario);
    expect(sessionA.step.kind).toBe('decision_result');
    expect(sessionA.gameState.flags).toContain('split_test');
    expect(sessionA.gameState.flags).not.toContain('skipped_fraud_testing');
    expect(sessionA.gameState.flags).not.toContain('phased_rollout');

    // Option B schedules fraud_spike & fraud_spike_delayed and sets skipped_fraud_testing
    let sessionB = startAtTurn3();
    sessionB = chooseDecision(sessionB, 'B', scenario);
    expect(sessionB.step.kind).toBe('decision_result');
    expect(sessionB.gameState.flags).toContain('skipped_fraud_testing');
    expect(
      sessionB.gameState.scheduled.some((item) => item.eventId === 'fraud_spike'),
    ).toBe(true);
    expect(
      sessionB.gameState.scheduled.some(
        (item) => item.eventId === 'fraud_spike_delayed',
      ),
    ).toBe(true);

    // Option C sets phased_rollout and carries Turn 2 split_test_results to Turn 4
    let sessionC = startAtTurn3();
    sessionC = chooseDecision(sessionC, 'C', scenario);
    expect(sessionC.step.kind).toBe('decision_result');
    expect(sessionC.gameState.flags).toContain('phased_rollout');
    sessionC = advanceStep(sessionC);
    sessionC = playPastTurnEvents(sessionC, scenario);

    expect(sessionC.step.kind).toBe('decision');
    expect(sessionC.snapshot.turn).toBe(4);
    sessionC = chooseDecision(sessionC, 'C', scenario);
    sessionC = advanceStep(sessionC);

    expect(sessionC.step.kind).toBe('resolved_event');
    const turn4Record = sessionC.gameState.turnHistory[3]!;
    expect(
      turn4Record.events.some((event) => event.eventId === 'split_test_results'),
    ).toBe(true);
  });
});
