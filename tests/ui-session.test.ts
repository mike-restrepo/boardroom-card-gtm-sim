import { describe, expect, it } from 'vitest';
import { loadBundledDaylineScenario } from '../src/content/browser.js';
import { finalResult } from '../src/engine/scoring.js';
import {
  formatBudget,
  formatBudgetDelta,
  formatChangeArrows,
  formatDeltaItems,
  formatPivotalSummary,
  parseSeedFromSearch,
  resolveSessionTimeLabels,
} from '../src/ui/format.js';
import {
  advanceStep,
  beginQuarter,
  chooseDecision,
  chooseEventOption,
  createInitialSession,
  restartQuarter,
  startIntro,
} from '../src/ui/session.js';

describe('UI session state machine & formatting', () => {
  const scenario = loadBundledDaylineScenario();

  it('paces 1237-BABBAAC step-by-step through interactive rival choice, delayed fraud, and Solid Launch ending', () => {
    let session = createInitialSession(scenario, 1237);
    expect(session.step.kind).toBe('title');
    expect(session.gameState.seed).toBe(1237);

    session = startIntro(session);
    expect(session.step.kind).toBe('intro');

    session = beginQuarter(session);
    expect(session.step.kind).toBe('decision');
    expect(session.snapshot.turn).toBe(1);
    expect(session.snapshot.budget).toBe(2000);

    // Turn 1: B (Make Early Pay a fast-follow)
    session = chooseDecision(session, 'B', scenario);
    expect(session.step).toEqual({ kind: 'decision_result', turnIndex: 0 });
    expect(session.gameState.choiceLog).toEqual(['B']);

    // Guard against double decision dispatch while on decision_result
    const afterDoubleDecide = chooseDecision(session, 'A', scenario);
    expect(afterDoubleDecide).toBe(session);
    expect(session.gameState.choiceLog).toEqual(['B']);

    session = advanceStep(session);
    expect(session.step.kind).toBe('decision');
    expect(session.snapshot.turn).toBe(2);

    // Turn 2: A (Start at $500) -> triggers interactive competitor_launch
    session = chooseDecision(session, 'A', scenario);
    expect(session.step).toEqual({ kind: 'decision_result', turnIndex: 1 });
    expect(session.gameState.phase).toBe('event');

    session = advanceStep(session);
    expect(session.step).toEqual({ kind: 'interactive_event', turnIndex: 1 });
    expect(session.gameState.pendingEvent?.eventId).toBe('competitor_launch');

    // Interactive event must wait for input: advanceStep is a no-op
    const stuckOnEvent = advanceStep(session);
    expect(stuckOnEvent).toBe(session);
    expect(session.gameState.choiceLog).toEqual(['B', 'A']);

    // Choose B (Hold your positioning) -> must show recorded consequence before Turn 3
    session = chooseEventOption(session, 'B', scenario);
    expect(session.step).toEqual({
      kind: 'resolved_event',
      turnIndex: 1,
      eventIndex: 0,
    });
    expect(session.gameState.turnHistory[1]!.events[0]!.text).toMatch(
      /Borough & Bay's banking app/,
    );
    expect(session.gameState.choiceLog).toEqual(['B', 'A', 'B']);

    // Guard against double event choice
    expect(chooseEventOption(session, 'A', scenario)).toBe(session);

    session = advanceStep(session);
    expect(session.step.kind).toBe('decision');
    expect(session.snapshot.turn).toBe(3);

    // Turn 3: B (Launch and monitor)
    session = chooseDecision(session, 'B', scenario);
    expect(session.step).toEqual({ kind: 'decision_result', turnIndex: 2 });
    session = advanceStep(session);
    expect(session.step.kind).toBe('decision');
    expect(session.snapshot.turn).toBe(4);

    // Turn 4: A (Fund the creator campaign) -> triggers eng_breakthrough
    session = chooseDecision(session, 'A', scenario);
    expect(session.step).toEqual({ kind: 'decision_result', turnIndex: 3 });
    const preBreakthroughReadiness = session.snapshot.metrics.readiness;
    session = advanceStep(session);
    expect(session.step).toEqual({
      kind: 'resolved_event',
      turnIndex: 3,
      eventIndex: 0,
    });
    expect(session.gameState.turnHistory[3]!.events[0]!.eventId).toBe(
      'eng_breakthrough',
    );
    expect(session.snapshot.metrics.readiness).toBe(
      preBreakthroughReadiness + 10,
    );

    session = advanceStep(session);
    expect(session.step.kind).toBe('decision');
    expect(session.snapshot.turn).toBe(5);

    // Turn 5: A (Ban weekend work and cut scope)
    session = chooseDecision(session, 'A', scenario);
    expect(session.step).toEqual({ kind: 'decision_result', turnIndex: 4 });
    session = advanceStep(session);
    expect(session.step.kind).toBe('decision');
    expect(session.snapshot.turn).toBe(6);

    // Turn 6: C (Slip two weeks) -> shows decision result BEFORE delayed fraud event
    session = chooseDecision(session, 'C', scenario);
    expect(session.step).toEqual({ kind: 'decision_result', turnIndex: 5 });
    expect(session.snapshot.budget).toBe(1350);
    const preFraudRisk = session.snapshot.metrics.risk;

    // Advance into delayed Fraud Ring event
    session = advanceStep(session);
    expect(session.step).toEqual({
      kind: 'resolved_event',
      turnIndex: 5,
      eventIndex: 0,
    });
    const fraudEvent = session.gameState.turnHistory[5]!.events[0]!;
    expect(fraudEvent.eventId).toBe('fraud_spike_delayed');
    expect(fraudEvent.text).toMatch(/Two weeks later, wider access opens/);
    expect(fraudEvent.text).toMatch(/velocity-rule gap/);
    expect(session.snapshot.metrics.risk).toBe(preFraudRisk + 15);

    // Advance into ending
    session = advanceStep(session);
    expect(session.step.kind).toBe('ending');
    expect(session.gameState.choiceLog.join('')).toBe('BABBAAC');

    const result = finalResult(session.gameState, scenario);
    expect(result.score).toBe(60.275);
    expect(result.tier.title).toBe('Solid Launch');
    expect(result.tier.text).toMatch(/After the two-week slip/);
    expect(result.tier.text).toMatch(/first month/);
    expect(result.tier.text).toMatch(/coming back/);
    expect(result.archetype.title).toBe('The Coach');
    expect(formatPivotalSummary(result, session.gameState, scenario)).toBe(
      'Your biggest call: "Launch and monitor" (Weeks 5–6) cost you 7.9 points.',
    );

    // Restart produces a fresh Turn 1 quarter
    const restarted = restartQuarter(session, scenario, () => 0.5);
    expect(restarted.step.kind).toBe('decision');
    expect(restarted.snapshot.turn).toBe(1);
    expect(restarted.snapshot.budget).toBe(2000);
    expect(restarted.gameState.choiceLog).toEqual([]);
    expect(restarted.initialSeedFromUrl).toBeNull();
  });

  it('formats arrows, budget deltas, and URL seeds per spec', () => {
    expect(formatChangeArrows(0)).toBeNull();
    expect(formatChangeArrows(5)).toEqual({
      symbol: '↑',
      label: 'up slightly',
      direction: 'up',
      magnitude: 1,
    });
    expect(formatChangeArrows(8)).toEqual({
      symbol: '↑↑',
      label: 'up sharply',
      direction: 'up',
      magnitude: 2,
    });
    expect(formatChangeArrows(-7)).toEqual({
      symbol: '↓',
      label: 'down slightly',
      direction: 'down',
      magnitude: 1,
    });
    expect(formatChangeArrows(-10)).toEqual({
      symbol: '↓↓',
      label: 'down sharply',
      direction: 'down',
      magnitude: 2,
    });

    expect(formatBudget(2000)).toBe('$2M');
    expect(formatBudget(1760)).toBe('$1.76M');
    expect(formatBudget(1600)).toBe('$1.6M');
    expect(formatBudget(1005)).toBe('$1.005M');
    expect(formatBudget(950)).toBe('$950K');
    expect(formatBudget(0)).toBe('$0');
    expect(formatBudgetDelta(-400)).toBe('-$400K');
    expect(formatBudgetDelta(250)).toBe('+$250K');
    expect(formatBudgetDelta(-1200)).toBe('-$1.2M');
    expect(parseSeedFromSearch('?seed=1237')).toBe(1237);
    expect(parseSeedFromSearch('?seed=abc')).toBeNull();
    expect(parseSeedFromSearch('')).toBeNull();

    const items = formatDeltaItems(
      {
        budget: -150,
        metrics: { readiness: 12, risk: -8, morale: 0, demand: -12 },
        trust: { cfo: -10, risk: 0, eng: 5, sales: -15 },
        impact: 0,
      },
      scenario,
    );
    expect(items.find((i) => i.key === 'budget')?.display).toBe('-$150K');
    expect(items.find((i) => i.key === 'budget')?.ariaLabel).toBe(
      'Budget decreased by $150,000',
    );
    const contractorItems = formatDeltaItems(
      {
        budget: -400,
        metrics: { readiness: 0, risk: 0, morale: 0, demand: 10 },
        trust: { cfo: -15, risk: 0, eng: 5, sales: 8 },
        impact: 0,
      },
      scenario,
    );
    expect(contractorItems.find((i) => i.key === 'budget')?.display).toBe(
      '-$400K',
    );
    expect(contractorItems.find((i) => i.key === 'budget')?.ariaLabel).toBe(
      'Budget decreased by $400,000',
    );
    expect(items.find((i) => i.key === 'metric-risk')?.tone).toBe('positive');
    expect(items.find((i) => i.key === 'metric-readiness')?.display).toBe('↑↑');
    expect(items.find((i) => i.key === 'metric-morale')).toBeUndefined();
    expect(items.find((i) => i.key === 'trust-eng')?.display).toBe('↑');
  });

  it('resolves delayed vs on-time Turn 6 fraud event timing labels from structured event metadata', () => {
    const stepThroughRoute = (
      seed: number,
      choices: readonly ('A' | 'B' | 'C')[],
    ) => {
      let session = beginQuarter(
        startIntro(createInitialSession(scenario, seed)),
      );
      let idx = 0;
      while (session.step.kind !== 'ending') {
        if (session.step.kind === 'decision') {
          const letter = choices[idx++] as 'A' | 'B' | 'C';
          session = chooseDecision(session, letter, scenario);
          if (session.snapshot.turn === 6) {
            expect(resolveSessionTimeLabels(session, scenario)).toEqual({
              statusTimeLabel: 'Weeks 11–12',
              eventTimeLabel: 'Weeks 11–12',
            });
          }
        } else if (session.step.kind === 'interactive_event') {
          const letter = choices[idx++] as 'A' | 'B';
          session = chooseEventOption(session, letter, scenario);
        } else {
          session = advanceStep(session);
        }

        if (
          session.step.kind === 'decision' &&
          session.snapshot.turn === 6
        ) {
          expect(resolveSessionTimeLabels(session, scenario)).toEqual({
            statusTimeLabel: 'Weeks 11–12',
            eventTimeLabel: 'Weeks 11–12',
          });
        }

        if (
          session.step.kind === 'resolved_event' &&
          session.snapshot.turn === 6
        ) {
          const evtId =
            session.gameState.turnHistory[5]!.events[session.step.eventIndex]!
              .eventId;
          if (evtId === 'fraud_spike_delayed') {
            return {
              eventId: evtId,
              outcomeIndex:
                session.gameState.turnHistory[5]!.events[
                  session.step.eventIndex
                ]!.outcomeIndex,
              labels: resolveSessionTimeLabels(session, scenario),
            };
          }
          if (evtId === 'fraud_spike') {
            return {
              eventId: evtId,
              outcomeIndex:
                session.gameState.turnHistory[5]!.events[
                  session.step.eventIndex
                ]!.outcomeIndex,
              labels: resolveSessionTimeLabels(session, scenario),
            };
          }
        }
      }
      throw new Error('Did not reach expected Turn 6 fraud event.');
    };

    // Delayed severe (#0): 1237-BABBAAC
    const delayedSevere = stepThroughRoute(1237, [
      'B',
      'A',
      'B',
      'B',
      'A',
      'A',
      'C',
    ]);
    expect(delayedSevere).toEqual({
      eventId: 'fraud_spike_delayed',
      outcomeIndex: 0,
      labels: {
        statusTimeLabel: 'Two weeks after the launch target',
        eventTimeLabel: 'At delayed opening',
      },
    });

    // Delayed caught (#1): 1693-ABBBAAC
    const delayedCaught = stepThroughRoute(1693, [
      'A',
      'B',
      'B',
      'B',
      'A',
      'A',
      'C',
    ]);
    expect(delayedCaught).toEqual({
      eventId: 'fraud_spike_delayed',
      outcomeIndex: 1,
      labels: {
        statusTimeLabel: 'Two weeks after the launch target',
        eventTimeLabel: 'At delayed opening',
      },
    });

    // On-time control ("Launch to everyone" on Turn 6): 1237-BABBAAA
    const onTimeControl = stepThroughRoute(1237, [
      'B',
      'A',
      'B',
      'B',
      'A',
      'A',
      'A',
    ]);
    expect(onTimeControl).toEqual({
      eventId: 'fraud_spike',
      outcomeIndex: 0,
      labels: {
        statusTimeLabel: 'Weeks 11–12',
        eventTimeLabel: 'Weeks 11–12',
      },
    });
  });
});
