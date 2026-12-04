import { describe, expect, it } from 'vitest';
import { loadBundledDaylineScenario } from '../src/content/browser.js';
import { formatBudget, formatDeltaItems } from '../src/ui/format.js';
import {
  CREDIT_LINES_STANCE_LABELS,
  getCreditLinesDecisionExpression,
  getCreditLinesResultExpression,
  getUnderwritingPillLabel,
  getUnderwritingSheetMode,
  getUnderwritingStatusText,
  isCreditLinesLead,
} from '../src/ui/scenes/creditLines.js';
import {
  advanceStep,
  beginQuarter,
  chooseDecision,
  chooseEventOption,
  createInitialSession,
  startIntro,
} from '../src/ui/session.js';

describe('Turn 2 Credit Line Standoff scene helpers', () => {
  const scenario = loadBundledDaylineScenario();

  it('exposes the $150K cost in Turn 2 Option C summary copy while keeping the title', () => {
    const creditLines = scenario.decisions.find((d) => d.id === 'credit_lines');
    const optionC = creditLines?.options.find((o) => o.id === 'C');
    expect(optionC?.label).toBe('Test both lines');
    expect(optionC?.summary).toBe(
      'Spend $150K to test $500 and $2,000 starting lines in the closed beta.',
    );
  });

  it('highlights Priya and Elena as leads while keeping Dana and Marcus labeled', () => {
    expect(isCreditLinesLead('risk')).toBe(true);
    expect(isCreditLinesLead('sales')).toBe(true);
    expect(isCreditLinesLead('cfo')).toBe(false);
    expect(isCreditLinesLead('eng')).toBe(false);

    expect(CREDIT_LINES_STANCE_LABELS.risk).toContain('$500');
    expect(CREDIT_LINES_STANCE_LABELS.sales).toContain('$2,000');
    expect(CREDIT_LINES_STANCE_LABELS.cfo).toMatch(/revenue|loss/i);
    expect(CREDIT_LINES_STANCE_LABELS.eng).toMatch(/Friday/i);
  });

  it('maps decision and result executive expressions across options A, B, and C', () => {
    expect(getCreditLinesDecisionExpression('sales')).toBe('receptive');
    expect(getCreditLinesDecisionExpression('risk')).toBe('guarded');
    expect(getCreditLinesDecisionExpression('cfo')).toBe('guarded');
    expect(getCreditLinesDecisionExpression('eng')).toBe('guarded');

    // Option A: Priya receptive (+15), Elena guarded (-10), Dana receptive (0, conservative), Marcus receptive (0, clear spec)
    expect(getCreditLinesResultExpression('risk', 15, 'A')).toBe('receptive');
    expect(getCreditLinesResultExpression('sales', -10, 'A')).toBe('guarded');
    expect(getCreditLinesResultExpression('cfo', 0, 'A')).toBe('receptive');
    expect(getCreditLinesResultExpression('eng', 0, 'A')).toBe('receptive');

    // Option B: Elena receptive (+12), Priya guarded (-15), Dana guarded (-5), Marcus receptive (0, clear spec)
    expect(getCreditLinesResultExpression('sales', 12, 'B')).toBe('receptive');
    expect(getCreditLinesResultExpression('risk', -15, 'B')).toBe('guarded');
    expect(getCreditLinesResultExpression('cfo', -5, 'B')).toBe('guarded');
    expect(getCreditLinesResultExpression('eng', 0, 'B')).toBe('receptive');

    // Option C: Priya (+5), Elena (+5), Dana (+5) receptive; Marcus guarded (0, split-test logic hits readiness)
    expect(getCreditLinesResultExpression('risk', 5, 'C')).toBe('receptive');
    expect(getCreditLinesResultExpression('sales', 5, 'C')).toBe('receptive');
    expect(getCreditLinesResultExpression('cfo', 5, 'C')).toBe('receptive');
    expect(getCreditLinesResultExpression('eng', 0, 'C')).toBe('guarded');
  });

  it('maps underwriting sheet modes and live status text without premature repayment outcomes', () => {
    expect(getUnderwritingSheetMode()).toBe('pending');
    expect(getUnderwritingSheetMode('A')).toBe('selected_500');
    expect(getUnderwritingSheetMode('B')).toBe('selected_2000');
    expect(getUnderwritingSheetMode('C')).toBe('split_test');

    expect(getUnderwritingStatusText('A')).toContain('$500');
    expect(getUnderwritingStatusText('B')).toContain('$2,000');
    expect(getUnderwritingStatusText('C')).toContain('$500');
    expect(getUnderwritingStatusText('C')).toContain('$2,000');
    expect(getUnderwritingStatusText('C')).toMatch(/four weeks/i);
    expect(getUnderwritingStatusText('C')).not.toMatch(/delinquen|win|missed payment/i);

    expect(getUnderwritingPillLabel('A')).toBe('Starting line: $500');
    expect(getUnderwritingPillLabel('B')).toBe('Starting line: $2,000');
    expect(getUnderwritingPillLabel('C')).toBe('Split beta · Results in 4 weeks');
  });

  it('tracks Turn 1 C -> Turn 2 C budget ($2M -> $1.6M -> $1.45M) and delivers split-test results on Turn 4', () => {
    let session = createInitialSession(scenario, 4821);
    expect(formatBudget(session.snapshot.budget)).toBe('$2M');

    session = startIntro(session);
    session = beginQuarter(session);

    // Turn 1 C: -$400K
    session = chooseDecision(session, 'C', scenario);
    expect(formatBudget(session.snapshot.budget)).toBe('$1.6M');
    session = advanceStep(session);
    while (session.step.kind === 'resolved_event' || session.step.kind === 'interactive_event') {
      if (session.step.kind === 'interactive_event') {
        session = chooseEventOption(session, 'A', scenario);
      }
      session = advanceStep(session);
    }

    // Turn 2 C: -$150K
    expect(session.step.kind).toBe('decision');
    expect(session.snapshot.turn).toBe(2);
    session = chooseDecision(session, 'C', scenario);
    expect(formatBudget(session.snapshot.budget)).toBe('$1.45M');
    expect(session.gameState.flags).toContain('split_test');

    const turn2Record = session.gameState.turnHistory[1]!;
    const budgetDeltaItem = formatDeltaItems(turn2Record.decisionDelta, scenario).find(
      (item) => item.key === 'budget',
    );
    expect(budgetDeltaItem?.display).toBe('-$150K');

    // Advance past Turn 2 events and Turn 3 into Turn 4
    session = advanceStep(session);
    while (session.step.kind === 'resolved_event' || session.step.kind === 'interactive_event') {
      if (session.step.kind === 'interactive_event') {
        session = chooseEventOption(session, 'A', scenario);
      }
      session = advanceStep(session);
    }

    expect(session.step.kind).toBe('decision');
    expect(session.snapshot.turn).toBe(3);
    session = chooseDecision(session, 'C', scenario);
    session = advanceStep(session);
    while (session.step.kind === 'resolved_event' || session.step.kind === 'interactive_event') {
      if (session.step.kind === 'interactive_event') {
        session = chooseEventOption(session, 'A', scenario);
      }
      session = advanceStep(session);
    }

    expect(session.step.kind).toBe('decision');
    expect(session.snapshot.turn).toBe(4);
    session = chooseDecision(session, 'C', scenario);
    session = advanceStep(session);

    expect(session.step.kind).toBe('resolved_event');
    const turn4Record = session.gameState.turnHistory[3]!;
    expect(turn4Record.events.some((event) => event.eventId === 'split_test_results')).toBe(true);
  });
});
