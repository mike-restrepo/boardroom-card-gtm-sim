import {
  METRIC_KEYS,
  STAKEHOLDER_IDS,
  type ChoiceLetter,
  type DecisionOptionId,
  type EventChoiceId,
  type GameState,
  type MetricKey,
  type Scenario,
  type StakeholderId,
  type StateDelta,
} from '../../schema/types.js';
import { clampUnitMetric } from '../engine/effects.js';
import { newGame, reduce } from '../engine/reducer.js';
import { replay as replayEngine } from '../engine/replay.js';
import { generateSeed } from '../engine/rng.js';
import { parseInitialUrl, type ReplayError } from './replay.js';

export interface DisplaySnapshot {
  turn: number;
  budget: number;
  metrics: Record<MetricKey, number>;
  trust: Record<StakeholderId, number>;
}

export type SessionStep =
  | { kind: 'title' }
  | { kind: 'intro' }
  | { kind: 'decision' }
  | { kind: 'decision_result'; turnIndex: number }
  | { kind: 'resolved_event'; turnIndex: number; eventIndex: number }
  | { kind: 'interactive_event'; turnIndex: number }
  | { kind: 'ending' };

export interface ReplayController {
  run: string;
  runCode: string;
  nextChoiceIndex: number;
}

export interface PlaySession {
  gameState: GameState;
  snapshot: DisplaySnapshot;
  step: SessionStep;
  transitionId: number;
  initialSeedFromUrl: number | null;
  replay: ReplayController | null;
  replayError: ReplayError | null;
}

export function snapshotFromGameState(state: GameState): DisplaySnapshot {
  return {
    turn: state.turn,
    budget: state.budget,
    metrics: { ...state.metrics },
    trust: { ...state.trust },
  };
}

export function applySnapshotDelta(
  snapshot: DisplaySnapshot,
  delta: StateDelta,
): DisplaySnapshot {
  const nextMetrics = { ...snapshot.metrics };
  for (const key of METRIC_KEYS) {
    nextMetrics[key] = clampUnitMetric(snapshot.metrics[key] + delta.metrics[key]);
  }

  const nextTrust = { ...snapshot.trust };
  for (const id of STAKEHOLDER_IDS) {
    nextTrust[id] = clampUnitMetric(snapshot.trust[id] + delta.trust[id]);
  }

  return {
    turn: snapshot.turn,
    budget: Math.max(0, snapshot.budget + delta.budget),
    metrics: nextMetrics,
    trust: nextTrust,
  };
}

export function createInitialSession(
  scenario: Scenario,
  initialSeedFromUrl: number | null = null,
  randomFn: () => number = Math.random,
): PlaySession {
  const seed = initialSeedFromUrl ?? generateSeed(randomFn);
  const gameState = newGame(scenario, seed);
  return {
    gameState,
    snapshot: snapshotFromGameState(gameState),
    step: { kind: 'title' },
    transitionId: 0,
    initialSeedFromUrl,
    replay: null,
    replayError: null,
  };
}

export function createReplaySession(
  scenario: Scenario,
  seed: number,
  run: string,
  transitionId = 0,
): PlaySession {
  const normalizedRun = run.trim().toUpperCase();
  const gameState = newGame(scenario, seed);
  return {
    gameState,
    snapshot: snapshotFromGameState(gameState),
    step: { kind: 'decision' },
    transitionId,
    initialSeedFromUrl: seed,
    replay: {
      run: normalizedRun,
      runCode: `${seed}-${normalizedRun}`,
      nextChoiceIndex: 0,
    },
    replayError: null,
  };
}

export function createInitialSessionFromUrl(
  scenario: Scenario,
  search: string,
  randomFn: () => number = Math.random,
): PlaySession {
  const resolution = parseInitialUrl(search, scenario);
  if (resolution.mode === 'replay') {
    return createReplaySession(scenario, resolution.seed, resolution.run);
  }
  if (resolution.mode === 'replay_error') {
    const base = createInitialSession(
      scenario,
      resolution.error.seed,
      randomFn,
    );
    return {
      ...base,
      replayError: resolution.error,
    };
  }
  return createInitialSession(scenario, resolution.seedFromUrl, randomFn);
}

export function getNextReplayChoice(session: PlaySession): ChoiceLetter | null {
  if (!session.replay) {
    return null;
  }
  const ch = session.replay.run[session.replay.nextChoiceIndex];
  return (ch as ChoiceLetter | undefined) ?? null;
}

export function startIntro(session: PlaySession): PlaySession {
  if (session.step.kind !== 'title') {
    return session;
  }
  return {
    ...session,
    step: { kind: 'intro' },
    transitionId: session.transitionId + 1,
    replayError: null,
  };
}

export function beginQuarter(session: PlaySession): PlaySession {
  if (session.step.kind !== 'intro') {
    return session;
  }
  return {
    ...session,
    step: { kind: 'decision' },
    transitionId: session.transitionId + 1,
  };
}

export function chooseDecision(
  session: PlaySession,
  optionId: DecisionOptionId,
  scenario: Scenario,
): PlaySession {
  if (session.step.kind !== 'decision' || session.gameState.phase !== 'decision') {
    return session;
  }

  if (session.replay) {
    const expected = getNextReplayChoice(session);
    if (expected !== optionId) {
      return session;
    }
  }

  const nextState = reduce(session.gameState, { type: 'decide', optionId }, scenario);
  const turnIndex = nextState.turnHistory.length - 1;
  const turnRecord = nextState.turnHistory[turnIndex];
  if (!turnRecord) {
    throw new Error('Engine did not record turn decision in turnHistory.');
  }

  return {
    ...session,
    gameState: nextState,
    snapshot: applySnapshotDelta(session.snapshot, turnRecord.decisionDelta),
    step: { kind: 'decision_result', turnIndex },
    transitionId: session.transitionId + 1,
    replay: session.replay
      ? {
          ...session.replay,
          nextChoiceIndex: session.replay.nextChoiceIndex + 1,
        }
      : null,
  };
}

function advanceAfterTurnEvents(session: PlaySession): PlaySession {
  if (session.gameState.phase === 'event') {
    const turnIndex = session.gameState.turnHistory.length - 1;
    return {
      ...session,
      step: { kind: 'interactive_event', turnIndex },
      transitionId: session.transitionId + 1,
    };
  }

  if (session.gameState.phase === 'complete') {
    return {
      ...session,
      snapshot: snapshotFromGameState(session.gameState),
      step: { kind: 'ending' },
      transitionId: session.transitionId + 1,
    };
  }

  return {
    ...session,
    snapshot: snapshotFromGameState(session.gameState),
    step: { kind: 'decision' },
    transitionId: session.transitionId + 1,
  };
}

export function advanceStep(session: PlaySession): PlaySession {
  if (session.step.kind === 'decision_result') {
    const turnRecord = session.gameState.turnHistory[session.step.turnIndex];
    if (turnRecord && turnRecord.events.length > 0) {
      return {
        ...session,
        snapshot: applySnapshotDelta(session.snapshot, turnRecord.events[0]!.delta),
        step: {
          kind: 'resolved_event',
          turnIndex: session.step.turnIndex,
          eventIndex: 0,
        },
        transitionId: session.transitionId + 1,
      };
    }
    return advanceAfterTurnEvents(session);
  }

  if (session.step.kind === 'resolved_event') {
    const turnRecord = session.gameState.turnHistory[session.step.turnIndex];
    const nextEventIndex = session.step.eventIndex + 1;
    if (turnRecord && nextEventIndex < turnRecord.events.length) {
      return {
        ...session,
        snapshot: applySnapshotDelta(
          session.snapshot,
          turnRecord.events[nextEventIndex]!.delta,
        ),
        step: {
          kind: 'resolved_event',
          turnIndex: session.step.turnIndex,
          eventIndex: nextEventIndex,
        },
        transitionId: session.transitionId + 1,
      };
    }
    return advanceAfterTurnEvents(session);
  }

  return session;
}

export function chooseEventOption(
  session: PlaySession,
  choiceId: EventChoiceId,
  scenario: Scenario,
): PlaySession {
  if (
    session.step.kind !== 'interactive_event' ||
    session.gameState.phase !== 'event'
  ) {
    return session;
  }

  if (session.replay) {
    const expected = getNextReplayChoice(session);
    if (expected !== choiceId) {
      return session;
    }
  }

  const turnIndex = session.step.turnIndex;
  const previousTurn = session.gameState.turnHistory[turnIndex];
  const prevEventCount = previousTurn ? previousTurn.events.length : 0;

  const nextState = reduce(
    session.gameState,
    { type: 'choose_event', choiceId },
    scenario,
  );
  const updatedTurn = nextState.turnHistory[turnIndex];
  const recordedChoiceEvent = updatedTurn?.events[prevEventCount];
  if (!recordedChoiceEvent) {
    throw new Error('Engine did not record interactive event choice in turnHistory.');
  }

  return {
    ...session,
    gameState: nextState,
    snapshot: applySnapshotDelta(session.snapshot, recordedChoiceEvent.delta),
    step: {
      kind: 'resolved_event',
      turnIndex,
      eventIndex: prevEventCount,
    },
    transitionId: session.transitionId + 1,
    replay: session.replay
      ? {
          ...session.replay,
          nextChoiceIndex: session.replay.nextChoiceIndex + 1,
        }
      : null,
  };
}

export function stepReplay(
  session: PlaySession,
  scenario: Scenario,
): PlaySession {
  if (!session.replay) {
    return session;
  }

  if (session.step.kind === 'decision') {
    const expected = getNextReplayChoice(session);
    if (expected === 'A' || expected === 'B' || expected === 'C') {
      return chooseDecision(session, expected, scenario);
    }
    return session;
  }

  if (session.step.kind === 'interactive_event') {
    const expected = getNextReplayChoice(session);
    if (expected === 'A' || expected === 'B') {
      return chooseEventOption(session, expected, scenario);
    }
    return session;
  }

  if (
    session.step.kind === 'decision_result' ||
    session.step.kind === 'resolved_event'
  ) {
    return advanceStep(session);
  }

  return session;
}

export function jumpReplayToEnding(
  session: PlaySession,
  scenario: Scenario,
): PlaySession {
  if (!session.replay) {
    return session;
  }
  const finalState = replayEngine(
    scenario,
    session.gameState.seed,
    session.replay.run,
  );
  if (finalState.phase !== 'complete') {
    return session;
  }
  return {
    ...session,
    gameState: finalState,
    snapshot: snapshotFromGameState(finalState),
    step: { kind: 'ending' },
    transitionId: session.transitionId + 1,
    replay: {
      ...session.replay,
      nextChoiceIndex: session.replay.run.length,
    },
  };
}

export function playSeedFresh(
  session: PlaySession,
  scenario: Scenario,
  seed: number,
): PlaySession {
  const gameState = newGame(scenario, seed);
  return {
    gameState,
    snapshot: snapshotFromGameState(gameState),
    step: { kind: 'decision' },
    transitionId: session.transitionId + 1,
    initialSeedFromUrl: seed,
    replay: null,
    replayError: null,
  };
}

export function clearReplayError(session: PlaySession): PlaySession {
  if (!session.replayError) {
    return session;
  }
  return {
    ...session,
    replayError: null,
  };
}

export function restartQuarter(
  session: PlaySession,
  scenario: Scenario,
  randomFn: () => number = Math.random,
): PlaySession {
  const seed = generateSeed(randomFn);
  const gameState = newGame(scenario, seed);
  return {
    gameState,
    snapshot: snapshotFromGameState(gameState),
    step: { kind: 'decision' },
    transitionId: session.transitionId + 1,
    initialSeedFromUrl: null,
    replay: null,
    replayError: null,
  };
}

export function returnToTitle(
  session: PlaySession,
  scenario: Scenario,
  randomFn: () => number = Math.random,
): PlaySession {
  const seed = generateSeed(randomFn);
  const gameState = newGame(scenario, seed);
  return {
    gameState,
    snapshot: snapshotFromGameState(gameState),
    step: { kind: 'title' },
    transitionId: session.transitionId + 1,
    initialSeedFromUrl: null,
    replay: null,
    replayError: null,
  };
}
