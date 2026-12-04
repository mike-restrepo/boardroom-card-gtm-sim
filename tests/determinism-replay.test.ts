import { describe, expect, it } from 'vitest';
import type { DecisionOptionId } from '../schema/types.js';
import { loadDaylineScenario } from '../src/content/index.js';
import {
  availableEventChoices,
  availableOptions,
  currentDecision,
  currentEvent,
  encodeRun,
  encodeRunCode,
  finalResult,
  newGame,
  parseRunCode,
  reduce,
  replay,
} from '../src/engine/index.js';

function playDeterministicRun(
  scenario: ReturnType<typeof loadDaylineScenario>,
  seed: number,
  decisions: readonly DecisionOptionId[],
  eventPreference: 'A' | 'B' = 'A',
) {
  let state = newGame(scenario, seed);
  while (state.phase !== 'complete') {
    if (state.phase === 'decision') {
      const target = decisions[state.turn - 1]!;
      const opts = availableOptions(state, scenario);
      const chosen =
        opts.find((o) => o.option.id === target && o.enabled) ??
        opts.find((o) => o.enabled)!;
      state = reduce(
        state,
        { type: 'decide', optionId: chosen.option.id },
        scenario,
      );
    } else if (state.phase === 'event') {
      const choices = availableEventChoices(state, scenario);
      const chosen =
        choices.find((c) => c.choice.id === eventPreference && c.enabled) ??
        choices.find((c) => c.enabled)!;
      state = reduce(
        state,
        { type: 'choose_event', choiceId: chosen.choice.id },
        scenario,
      );
    }
  }
  return state;
}

describe('Determinism & Replay Round-Trip', () => {
  const scenario = loadDaylineScenario();

  it('produces identical final state and result 1,000 times in a row for the same seed and choices', () => {
    const seed = 4821;
    const decisions: DecisionOptionId[] = ['A', 'B', 'B', 'A', 'C', 'A'];
    const baselineState = playDeterministicRun(scenario, seed, decisions, 'B');
    const baselineResult = finalResult(baselineState, scenario);

    for (let i = 0; i < 1000; i += 1) {
      const candidateState = playDeterministicRun(
        scenario,
        seed,
        decisions,
        'B',
      );
      expect(candidateState).toEqual(baselineState);
      expect(finalResult(candidateState, scenario)).toEqual(baselineResult);
    }
  });

  it('round-trips a run containing an interactive event choice via encodeRun and replay', () => {
    // Path C-A-C-A-B-B drops budget below $900K on Turn 4 (2000 - 400 - 500 = 1100; or C-C-A-A: 2000 - 400 - 150 - 500 = 950;
    // with B-A-A-C Elena's trust drops: 55 - 10 - 10 - 10 - 10 = 15 < 35 -> triggers sales_escalation!)
    const decisionsTriggeringInteractive: DecisionOptionId[] = [
      'B',
      'A',
      'A',
      'C',
      'A',
      'B',
    ];

    let foundInteractiveState = null;
    for (let seed = 1000; seed < 1100; seed += 1) {
      const candidate = playDeterministicRun(
        scenario,
        seed,
        decisionsTriggeringInteractive,
        'B',
      );
      const hasInteractiveChoice = candidate.turnHistory.some((t) =>
        t.events.some((e) => e.resolution === 'choice'),
      );
      if (hasInteractiveChoice) {
        foundInteractiveState = candidate;
        break;
      }
    }

    expect(foundInteractiveState).not.toBeNull();
    const state = foundInteractiveState!;

    // Must have more than 6 letters because at least one interactive event choice was made
    const run = encodeRun(state);
    expect(run.length).toBeGreaterThan(6);

    const replayed = replay(scenario, state.seed, run);
    expect(replayed).toEqual(state);
    expect(finalResult(replayed, scenario)).toEqual(
      finalResult(state, scenario),
    );

    // Also verify full "<seed>-<run>" code parsing and replay
    const runCode = encodeRunCode(state);
    const parsed = parseRunCode(runCode);
    expect(parsed).toEqual({ seed: state.seed, run });
    expect(replay(scenario, parsed.seed, runCode)).toEqual(state);

    // Verify the live-scenario interactive replay anchor (1237-AAAAABC);
    // 1009-AAAABCB remains documented in docs/BALANCE-NOTES.md as a historical Phase 1A example.
    const playedSample = playDeterministicRun(
      scenario,
      1237,
      ['A', 'A', 'A', 'A', 'B', 'C'],
      'A',
    );
    expect(encodeRunCode(playedSample)).toBe('1237-AAAAABC');

    const sampleReplayed = replay(scenario, 1237, 'AAAAABC');
    expect(sampleReplayed.phase).toBe('complete');
    expect(encodeRunCode(sampleReplayed)).toBe('1237-AAAAABC');
    expect(sampleReplayed).toEqual(playedSample);

    const turn2 = sampleReplayed.turnHistory[1];
    expect(turn2?.turn).toBe(2);
    expect(
      turn2?.events.some(
        (e) => e.eventId === 'competitor_launch' && e.choiceId === 'A',
      ),
    ).toBe(true);
    expect(finalResult(sampleReplayed, scenario).score).toBe(71.025);

    // Trailing choices past run completion must still be rejected
    expect(() => replay(scenario, 1237, 'AAAAABCA')).toThrow(
      /trailing choice/i,
    );
  });

  it('round-trips partial mid-game states (including paused at an interactive event) and multiple varied runs', () => {
    const paths: DecisionOptionId[][] = [
      ['A', 'A', 'A', 'A', 'A', 'A'],
      ['B', 'C', 'C', 'B', 'A', 'B'],
      ['C', 'B', 'B', 'A', 'C', 'C'],
      ['B', 'A', 'A', 'C', 'B', 'C'],
    ];

    for (let idx = 0; idx < paths.length; idx += 1) {
      const seed = 2000 + idx * 331;
      const fullState = playDeterministicRun(
        scenario,
        seed,
        paths[idx]!,
        idx % 2 === 0 ? 'A' : 'B',
      );
      const fullRun = encodeRun(fullState);

      // Every prefix of the run string must deterministically replay to its exact intermediate state
      for (let len = 0; len <= fullRun.length; len += 1) {
        const prefix = fullRun.slice(0, len);
        const partial = replay(scenario, seed, prefix);
        expect(encodeRun(partial)).toBe(prefix);
      }

      expect(replay(scenario, seed, fullRun)).toEqual(fullState);
    }
  });

  it('preserves identical resolved copy between live step-by-step play and replay across all 4 anchors', () => {
    const anchors = [
      '1237-AAAAABC',
      '1237-BABBAAA',
      '1237-BABBAAC',
      '1693-ABBBAAC',
    ];

    for (const code of anchors) {
      const { seed, run } = parseRunCode(code);
      let live = newGame(scenario, seed);
      const liveResolvedScreens: unknown[] = [];

      for (let i = 0; i < run.length; i += 1) {
        const letter = run[i]!;
        if (live.phase === 'decision') {
          liveResolvedScreens.push(currentDecision(live, scenario));
          live = reduce(
            live,
            { type: 'decide', optionId: letter as DecisionOptionId },
            scenario,
          );
        } else if (live.phase === 'event') {
          liveResolvedScreens.push(currentEvent(live, scenario));
          live = reduce(
            live,
            { type: 'choose_event', choiceId: letter as 'A' | 'B' },
            scenario,
          );
        }
      }

      const replayed = replay(scenario, seed, run);
      expect(replayed).toEqual(live);
      expect(replayed.turnHistory.map((t) => t.resultText)).toEqual(
        live.turnHistory.map((t) => t.resultText),
      );
      expect(
        replayed.turnHistory.flatMap((t) => t.events.map((e) => e.text)),
      ).toEqual(live.turnHistory.flatMap((t) => t.events.map((e) => e.text)));
      expect(finalResult(replayed, scenario)).toEqual(
        finalResult(live, scenario),
      );

      // Every prefix during replay produces the exact same resolved decision/event copy
      for (let i = 0; i < run.length; i += 1) {
        const prefixState = replay(scenario, seed, run.slice(0, i));
        const screen =
          prefixState.phase === 'decision'
            ? currentDecision(prefixState, scenario)
            : currentEvent(prefixState, scenario);
        expect(screen).toEqual(liveResolvedScreens[i]);
      }
    }
  });
});
