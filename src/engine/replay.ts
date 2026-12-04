import {
  DECISION_OPTION_IDS,
  EVENT_CHOICE_IDS,
  type DecisionOptionId,
  type EventChoiceId,
  type GameState,
  type Scenario,
} from '../../schema/types.js';
import { newGame, reduce } from './reducer.js';

export function encodeRun(state: GameState): string {
  return state.choiceLog.join('');
}

export function encodeRunCode(state: GameState): string {
  return `${state.seed}-${encodeRun(state)}`;
}

export function parseRunCode(runCode: string): { seed: number; run: string } {
  const trimmed = runCode.trim();
  const match = /^(\d+)-([A-C]*)$/.exec(trimmed);
  if (!match) {
    throw new Error(
      `Invalid run code "${runCode}". Expected "<seed>-<choices>", e.g. "4821-BACABBC".`,
    );
  }
  const seed = Number.parseInt(match[1]!, 10);
  return { seed, run: match[2]! };
}

function isDecisionOptionId(ch: string): ch is DecisionOptionId {
  return (DECISION_OPTION_IDS as readonly string[]).includes(ch);
}

function isEventChoiceId(ch: string): ch is EventChoiceId {
  return (EVENT_CHOICE_IDS as readonly string[]).includes(ch);
}

export function replay(
  scenario: Scenario,
  seed: number,
  run: string,
): GameState {
  let choiceSequence = run.trim();

  if (choiceSequence.includes('-')) {
    const parsed = parseRunCode(choiceSequence);
    if (parsed.seed !== seed) {
      throw new Error(
        `Replay seed mismatch: received seed ${seed} but run code has seed ${parsed.seed}.`,
      );
    }
    choiceSequence = parsed.run;
  }

  let state = newGame(scenario, seed);

  for (let i = 0; i < choiceSequence.length; i += 1) {
    const letter = choiceSequence[i]!;

    if (state.phase === 'decision') {
      if (!isDecisionOptionId(letter)) {
        throw new Error(
          `Invalid decision choice "${letter}" at replay index ${i} (turn ${state.turn}). Expected A, B, or C.`,
        );
      }
      state = reduce(state, { type: 'decide', optionId: letter }, scenario);
    } else if (state.phase === 'event') {
      if (!isEventChoiceId(letter)) {
        throw new Error(
          `Invalid event choice "${letter}" at replay index ${i} (event "${state.pendingEvent?.eventId ?? 'unknown'}"). Expected A or B.`,
        );
      }
      state = reduce(
        state,
        { type: 'choose_event', choiceId: letter },
        scenario,
      );
    } else {
      throw new Error(
        `Replay contains trailing choice "${letter}" at index ${i} after run already completed.`,
      );
    }
  }

  return state;
}
