import { describe, expect, it, vi } from 'vitest';
import type { Scenario } from '../schema/types.js';
import { loadBundledDaylineScenario } from '../src/content/browser.js';
import { encodeRunCode, replay } from '../src/engine/replay.js';
import { finalResult } from '../src/engine/scoring.js';
import {
  buildReplayUrl,
  buildSeedUrl,
  formatLaunchVerdict,
  formatScoreValue,
  formatShareText,
  resolveSessionTimeLabels,
} from '../src/ui/format.js';
import {
  copyTextToClipboard,
  parseInitialUrl,
  resolveSyncedUrl,
  validateReplay,
  validateReplayFromInput,
} from '../src/ui/replay.js';
import {
  clearReplayError,
  createInitialSessionFromUrl,
  createReplaySession,
  getNextReplayChoice,
  jumpReplayToEnding,
  playSeedFresh,
  restartQuarter,
  stepReplay,
} from '../src/ui/session.js';

describe('Phase 4: Results, Sharing, and Step-by-Step Replay', () => {
  const scenario = loadBundledDaylineScenario();

  it('builds seed/replay URLs and Spec Section 6 share text accurately', () => {
    expect(buildSeedUrl(1237)).toBe(
      'https://boardroom.mikerestrepo.com/?seed=1237',
    );
    expect(buildReplayUrl(1237, 'BABBAAC')).toBe(
      'https://boardroom.mikerestrepo.com/?seed=1237&run=BABBAAC',
    );
    expect(
      buildReplayUrl(1237, 'BABBAAC', 'http://127.0.0.1:4173/?foo=bar#top'),
    ).toBe('http://127.0.0.1:4173/?seed=1237&run=BABBAAC');

    const state = replay(scenario, 1237, 'BABBAAC');
    const result = finalResult(state, scenario);
    const shareText = formatShareText(result, state, scenario);

    expect(shareText).toBe(
      [
        'Boardroom · The Dayline Card Launch',
        'Solid Launch · The Coach',
        `Readiness ${result.finals.metrics.readiness} · Demand ${result.finals.metrics.demand} · Risk ${result.finals.metrics.risk}`,
        'Biggest call: Launch and monitor',
        'Play my seed: https://boardroom.mikerestrepo.com/?seed=1237',
      ].join('\n'),
    );
  });

  it('validates strong, delayed, and poor endings in run-code and URL forms', () => {
    const strong = validateReplayFromInput(scenario, '1237-AAAAABC');
    expect(strong.ok).toBe(true);
    if (strong.ok) {
      expect(strong.runCode).toBe('1237-AAAAABC');
      const res = finalResult(strong.finalState, scenario);
      expect(res.tier.id).toBe('breakout');
      expect(res.score).toBe(71.025);
      expect(res.archetype.title).toBe('The Guardian');
    }

    const delayedLower = validateReplayFromInput(scenario, ' 1237-babbaac ');
    expect(delayedLower.ok).toBe(true);
    if (delayedLower.ok) {
      expect(delayedLower.runCode).toBe('1237-BABBAAC');
      const res = finalResult(delayedLower.finalState, scenario);
      expect(res.tier.id).toBe('solid');
      expect(res.score).toBe(60.275);
    }

    const regHold = validateReplayFromInput(
      scenario,
      'https://boardroom.mikerestrepo.com/?seed=1237&run=ABABAAA',
    );
    expect(regHold.ok).toBe(true);
    if (regHold.ok) {
      const res = finalResult(regHold.finalState, scenario);
      expect(res.tier.id).toBe('halted');
      expect(res.tier.title).toBe('Regulatory Hold');
      expect(res.finals.metrics.risk).toBe(88);
    }

    const stumble = validateReplayFromInput(
      scenario,
      '?seed=1237&run=ABABBAB',
    );
    expect(stumble.ok).toBe(true);
    if (stumble.ok) {
      const res = finalResult(stumble.finalState, scenario);
      expect(res.tier.id).toBe('stumble');
      expect(res.score).toBe(46.75);
    }
  });

  it('classifies malformed, incomplete, and impossible replay codes with recovery seeds', () => {
    // Malformed cases
    expect(validateReplayFromInput(scenario, '')).toMatchObject({
      ok: false,
      kind: 'malformed',
      seed: null,
    });
    expect(validateReplayFromInput(scenario, 'abc-BABBAAC')).toMatchObject({
      ok: false,
      kind: 'malformed',
      seed: null,
    });
    expect(validateReplayFromInput(scenario, '1237-ZZZ')).toMatchObject({
      ok: false,
      kind: 'malformed',
      seed: 1237,
    });
    expect(parseInitialUrl('?seed=1237&run=', scenario)).toMatchObject({
      mode: 'replay_error',
      error: { kind: 'malformed', seed: 1237 },
    });
    expect(parseInitialUrl('?seed=abc&run=BABBAAC', scenario)).toMatchObject({
      mode: 'replay_error',
      error: { kind: 'malformed', seed: null },
    });

    // Incomplete cases (stop at decision vs interactive event)
    const incompleteDecision = validateReplayFromInput(scenario, '1237-BAB');
    expect(incompleteDecision).toMatchObject({
      ok: false,
      kind: 'incomplete',
      seed: 1237,
    });
    if (!incompleteDecision.ok) {
      expect(incompleteDecision.message).toMatch(/Turn 3 decision/);
    }

    const incompleteEvent = validateReplayFromInput(scenario, '1237-BA');
    expect(incompleteEvent).toMatchObject({
      ok: false,
      kind: 'incomplete',
      seed: 1237,
    });
    if (!incompleteEvent.ok) {
      expect(incompleteEvent.message).toMatch(/Turn 2 event response/);
    }

    // Impossible cases: C on interactive A/B event, trailing choice, disabled option
    expect(validateReplayFromInput(scenario, '1237-BAC')).toMatchObject({
      ok: false,
      kind: 'impossible',
      seed: 1237,
    });
    expect(validateReplayFromInput(scenario, '1237-BABBAACA')).toMatchObject({
      ok: false,
      kind: 'impossible',
      seed: 1237,
    });

    const lowBudgetScenario = JSON.parse(JSON.stringify(scenario)) as Scenario;
    lowBudgetScenario.start.budget = 200;
    const disabledAttempt = validateReplay(
      lowBudgetScenario,
      1237,
      'CAAAAA',
    );
    expect(disabledAttempt).toMatchObject({
      ok: false,
      kind: 'impossible',
      seed: 1237,
    });
    if (!disabledAttempt.ok) {
      expect(disabledAttempt.message).toMatch(/disabled/i);
    }
  });

  it('preserves seeded fresh runs when ?seed= is present without ?run=', () => {
    const freshResolution = parseInitialUrl('?seed=1237', scenario);
    expect(freshResolution).toEqual({ mode: 'fresh', seedFromUrl: 1237 });

    const session = createInitialSessionFromUrl(scenario, '?seed=1237');
    expect(session.step.kind).toBe('title');
    expect(session.initialSeedFromUrl).toBe(1237);
    expect(session.gameState.seed).toBe(1237);
    expect(session.replay).toBeNull();
    expect(session.replayError).toBeNull();
  });

  it('steps through delayed-opening replay 1237-BABBAAC including interactive choice and Fraud Ring timing', () => {
    let session = createInitialSessionFromUrl(
      scenario,
      '?seed=1237&run=BABBAAC',
    );
    expect(session.step.kind).toBe('decision');
    expect(session.replay?.runCode).toBe('1237-BABBAAC');
    expect(getNextReplayChoice(session)).toBe('B');

    let sawInteractiveCompetitor = false;
    let sawDelayedFraudLabels = false;
    let guard = 0;

    while (session.step.kind !== 'ending' && guard < 40) {
      guard += 1;
      if (session.step.kind === 'interactive_event') {
        expect(session.gameState.pendingEvent?.eventId).toBe(
          'competitor_launch',
        );
        expect(getNextReplayChoice(session)).toBe('B');
        sawInteractiveCompetitor = true;
      }

      if (
        session.step.kind === 'resolved_event' &&
        session.snapshot.turn === 6
      ) {
        const eventId =
          session.gameState.turnHistory[5]?.events[session.step.eventIndex]
            ?.eventId;
        if (eventId === 'fraud_spike_delayed') {
          expect(resolveSessionTimeLabels(session, scenario)).toEqual({
            statusTimeLabel: 'Two weeks after the launch target',
            eventTimeLabel: 'At delayed opening',
          });
          sawDelayedFraudLabels = true;
        }
      }

      session = stepReplay(session, scenario);
    }

    expect(session.step.kind).toBe('ending');
    expect(sawInteractiveCompetitor).toBe(true);
    expect(sawDelayedFraudLabels).toBe(true);
    expect(encodeRunCode(session.gameState)).toBe('1237-BABBAAC');
    expect(session.gameState).toEqual(replay(scenario, 1237, 'BABBAAC'));
  });

  it('supports jump-to-ending, fresh seed recovery, error dismissal, and restart', () => {
    const errored = createInitialSessionFromUrl(
      scenario,
      '?seed=1237&run=BABBAACA',
    );
    expect(errored.step.kind).toBe('title');
    expect(errored.replayError?.kind).toBe('impossible');
    expect(errored.replayError?.seed).toBe(1237);

    const dismissed = clearReplayError(errored);
    expect(dismissed.replayError).toBeNull();

    const recoveredFresh = playSeedFresh(errored, scenario, 1237);
    expect(recoveredFresh.step.kind).toBe('decision');
    expect(recoveredFresh.replay).toBeNull();
    expect(recoveredFresh.replayError).toBeNull();
    expect(recoveredFresh.gameState.seed).toBe(1237);
    expect(recoveredFresh.initialSeedFromUrl).toBe(1237);

    const replaySession = createReplaySession(scenario, 1237, 'AAAAABC');
    const jumped = jumpReplayToEnding(replaySession, scenario);
    expect(jumped.step.kind).toBe('ending');
    expect(jumped.replay?.nextChoiceIndex).toBe(7);
    expect(encodeRunCode(jumped.gameState)).toBe('1237-AAAAABC');

    const restarted = restartQuarter(jumped, scenario, () => 0.42);
    expect(restarted.step.kind).toBe('decision');
    expect(restarted.replay).toBeNull();
    expect(restarted.initialSeedFromUrl).toBeNull();
    expect(restarted.gameState.choiceLog).toEqual([]);
  });

  it('handles clipboard copy success and failure gracefully', async () => {
    const writeTextSuccess = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText: writeTextSuccess } });
    expect(await copyTextToClipboard('hello')).toBe(true);
    expect(writeTextSuccess).toHaveBeenCalledWith('hello');

    const writeTextFailure = vi
      .fn()
      .mockRejectedValue(new Error('Permission denied'));
    vi.stubGlobal('navigator', { clipboard: { writeText: writeTextFailure } });
    expect(await copyTextToClipboard('hello')).toBe(false);

    vi.stubGlobal('navigator', {});
    expect(await copyTextToClipboard('hello')).toBe(false);
    vi.unstubAllGlobals();
  });

  it('explains verdict outcomes using final metrics and recorded Fraud Ring consequences', () => {
    const stumbleStrongDemand = replay(scenario, 1237, 'ABABBAB');
    const stumbleRes = finalResult(stumbleStrongDemand, scenario);
    const stumbleVerdict = formatLaunchVerdict(
      stumbleRes,
      stumbleStrongDemand,
      scenario,
    );
    expect(stumbleRes.tier.id).toBe('stumble');
    expect(stumbleVerdict).not.toMatch(/quiet market/i);
    expect(stumbleVerdict).toMatch(/strong demand \(84\)/i);
    expect(stumbleVerdict).toMatch(/critical readiness \(7\)/i);
    expect(stumbleVerdict).toMatch(/high risk \(73\)/i);

    const solidDelayedBreach = replay(scenario, 1237, 'BABBAAC');
    const solidBreachRes = finalResult(solidDelayedBreach, scenario);
    const solidBreachVerdict = formatLaunchVerdict(
      solidBreachRes,
      solidDelayedBreach,
      scenario,
    );
    expect(solidBreachRes.tier.id).toBe('solid');
    expect(solidBreachVerdict).toMatch(/delayed opening/i);
    expect(solidBreachVerdict).toMatch(/fraud ring slipped through/i);
    expect(solidBreachVerdict).toMatch(/Priya to pause issuance/i);
    expect(solidBreachVerdict).toMatch(/strong readiness \(82\)/i);
    expect(solidBreachVerdict).toMatch(/\$1\.35M reserve/);
    expect(solidBreachVerdict).toMatch(/solid first month/i);
    expect(solidBreachVerdict).toMatch(/soft demand \(21\)/i);

    const solidDelayedCaught = replay(scenario, 1237, 'AAABAAC');
    const solidCaughtRes = finalResult(solidDelayedCaught, scenario);
    const solidCaughtVerdict = formatLaunchVerdict(
      solidCaughtRes,
      solidDelayedCaught,
      scenario,
    );
    expect(solidCaughtRes.tier.id).toBe('solid');
    expect(solidCaughtVerdict).toMatch(/hardened rules caught a fraud ring/i);
    expect(solidCaughtVerdict).toMatch(/without pausing issuance/i);

    const solidDelayedNone = replay(scenario, 1237, 'AAAAAAC');
    const solidNoneRes = finalResult(solidDelayedNone, scenario);
    const solidNoneVerdict = formatLaunchVerdict(
      solidNoneRes,
      solidDelayedNone,
      scenario,
    );
    expect(solidNoneRes.tier.id).toBe('solid');
    expect(solidNoneVerdict).not.toMatch(/fraud ring/i);
    expect(solidNoneVerdict).toBe(solidNoneRes.tier.text);

    const breakout = replay(scenario, 1237, 'AAAAABC');
    const breakoutRes = finalResult(breakout, scenario);
    expect(formatLaunchVerdict(breakoutRes, breakout, scenario)).toBe(
      breakoutRes.tier.text,
    );

    const regHold = replay(scenario, 1237, 'ABABAAA');
    const regHoldRes = finalResult(regHold, scenario);
    expect(regHoldRes.tier.id).toBe('halted');
    expect(regHoldRes.finals.metrics.risk).toBe(88);
    expect(formatLaunchVerdict(regHoldRes, regHold, scenario)).toBe(
      regHoldRes.tier.text,
    );

    const stumbleSteady = replay(scenario, 1241, 'CABBBB');
    const stumbleSteadyVerdict = formatLaunchVerdict(
      finalResult(stumbleSteady, scenario),
      stumbleSteady,
      scenario,
    );
    expect(stumbleSteadyVerdict).not.toMatch(/quiet market/i);
    expect(stumbleSteadyVerdict).toMatch(/steady demand \(49\)/i);
    expect(stumbleSteadyVerdict).toMatch(/Priya to pause issuance/i);

    const stumbleDelayed = replay(scenario, 1693, 'ABBBAAC');
    const stumbleDelayedVerdict = formatLaunchVerdict(
      finalResult(stumbleDelayed, scenario),
      stumbleDelayed,
      scenario,
    );
    expect(stumbleDelayedVerdict).not.toMatch(/quiet market/i);
    expect(stumbleDelayedVerdict).toMatch(/strong demand \(69\)/i);
  });

  it('preserves score precision across tier boundaries while keeping ordinary scores concise', () => {
    const breakoutCutoff = finalResult(
      replay(scenario, 1237, 'BCACBAB'),
      scenario,
    );
    expect(breakoutCutoff.score).toBe(69.975);
    expect(breakoutCutoff.tier.id).toBe('solid');
    expect(formatScoreValue(breakoutCutoff.score, scenario)).toBe('69.98');

    const solidCutoff = finalResult(
      replay(scenario, 1237, 'AABABACB'),
      scenario,
    );
    expect(solidCutoff.score).toBe(59.975);
    expect(solidCutoff.tier.id).toBe('rocky');
    expect(formatScoreValue(solidCutoff.score, scenario)).toBe('59.98');

    const rockyCutoff = finalResult(
      replay(scenario, 1241, 'CABBBB'),
      scenario,
    );
    expect(rockyCutoff.score).toBe(51.95);
    expect(rockyCutoff.tier.id).toBe('stumble');
    expect(formatScoreValue(rockyCutoff.score, scenario)).toBe('51.95');

    // Three-decimal edge case when 2 decimals would round up to 70
    expect(formatScoreValue(69.995, scenario)).toBe('69.995');

    // Ordinary scores remain concise
    expect(formatScoreValue(71.025, scenario)).toBe('71');
    expect(formatScoreValue(60.275, scenario)).toBe('60.3');
    expect(formatScoreValue(46.75, scenario)).toBe('46.8');
    expect(formatScoreValue(55.475, scenario)).toBe('55.5');
    expect(formatScoreValue(51, scenario)).toBe('51');
    expect(formatScoreValue(69.925, scenario)).toBe('69.9');
  });

  it('accepts pasted replay URLs with #results fragments and cleans invalid replay URLs on dismiss', () => {
    const direct = validateReplayFromInput(scenario, '1237-BABBAAC');
    const queryOnly = validateReplayFromInput(
      scenario,
      '?seed=1237&run=BABBAAC',
    );
    const fullWithFragment = validateReplayFromInput(
      scenario,
      'https://boardroom.mikerestrepo.com/?seed=1237&run=BABBAAC#results',
    );
    const localWithFragment = validateReplayFromInput(
      scenario,
      'http://127.0.0.1:4173/?seed=1237&run=BABBAAC#results',
    );
    const relativeWithFragment = validateReplayFromInput(
      scenario,
      '/?seed=1237&run=BABBAAC#results',
    );
    const queryWithFragment = validateReplayFromInput(
      scenario,
      '?seed=1237&run=BABBAAC#results',
    );

    expect(direct.ok).toBe(true);
    for (const candidate of [
      queryOnly,
      fullWithFragment,
      localWithFragment,
      relativeWithFragment,
      queryWithFragment,
    ]) {
      expect(candidate.ok).toBe(true);
      if (direct.ok && candidate.ok) {
        expect(candidate.seed).toBe(direct.seed);
        expect(candidate.run).toBe(direct.run);
        expect(candidate.finalState).toEqual(direct.finalState);
      }
    }

    // Dismissing ?seed=1237&run=BABBAACA keeps ?seed=1237 and removes invalid run
    const nextValidSeedUrl = resolveSyncedUrl(
      'http://127.0.0.1:4173/?seed=1237&run=BABBAACA',
      { seed: 1237 },
    );
    expect(nextValidSeedUrl).toBe('/?seed=1237');
    const refreshedValidSeed = createInitialSessionFromUrl(
      scenario,
      '?seed=1237',
    );
    expect(refreshedValidSeed.step.kind).toBe('title');
    expect(refreshedValidSeed.initialSeedFromUrl).toBe(1237);
    expect(refreshedValidSeed.replayError).toBeNull();

    // Dismissing ?seed=abc&run=BABBAAC removes both invalid seed and run
    const nextUnseededUrl = resolveSyncedUrl(
      'http://127.0.0.1:4173/?seed=abc&run=BABBAAC',
      null,
    );
    expect(nextUnseededUrl).toBe('/');
    const refreshedUnseeded = createInitialSessionFromUrl(scenario, '');
    expect(refreshedUnseeded.step.kind).toBe('title');
    expect(refreshedUnseeded.initialSeedFromUrl).toBeNull();
    expect(refreshedUnseeded.replayError).toBeNull();
  });
});
