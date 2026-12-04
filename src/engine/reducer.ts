import {
  ARCHETYPE_TAGS,
  STAKEHOLDER_IDS,
  type Action,
  type ArchetypeTag,
  type AvailableEventChoice,
  type AvailableOption,
  type ChoiceEvent,
  type Decision,
  type GameState,
  type ResolvedEventRecord,
  type Scenario,
  type ScenarioEvent,
  type ScheduledInstance,
  type StakeholderId,
} from '../../schema/types.js';
import { evaluateConditions } from './conditions.js';
import { applyEffect, applyTags } from './effects.js';
import {
  nextRandom,
  normalizeSeed,
  pickOutcomeIndex,
  pickWeightedIndex,
} from './rng.js';
import { resolveDecision, resolveEvent, resolveText } from './text.js';

interface EventCursor {
  remainingDueScheduled: ScheduledInstance[];
  anyScheduledFiredThisTurn: boolean;
  randomEventsFiredThisTurn: number;
}

export function newGame(scenario: Scenario, seed: number): GameState {
  if (!Number.isInteger(seed) || seed < 0) {
    throw new Error(
      `Seed must be a non-negative integer (got ${String(seed)}).`,
    );
  }

  const trust = {} as Record<StakeholderId, number>;
  for (const id of STAKEHOLDER_IDS) {
    const stakeholder = scenario.stakeholders.find((s) => s.id === id);
    if (!stakeholder) {
      throw new Error(`Scenario "${scenario.id}" is missing stakeholder "${id}".`);
    }
    trust[id] = stakeholder.startTrust;
  }

  const tagCounts = {} as Record<ArchetypeTag, number>;
  for (const tag of ARCHETYPE_TAGS) {
    tagCounts[tag] = 0;
  }

  const decisionImpacts: Record<string, number> = {};
  for (const decision of scenario.decisions) {
    decisionImpacts[decision.id] = 0;
  }

  return {
    scenarioId: scenario.id,
    seed,
    rngState: normalizeSeed(seed),
    turn: 1,
    phase: 'decision',
    budget: scenario.start.budget,
    metrics: { ...scenario.start.metrics },
    trust,
    flags: [],
    scheduled: [],
    firedEventIds: [],
    tagCounts,
    tagSequence: [],
    decisionImpacts,
    choiceLog: [],
    pendingEvent: null,
    turnHistory: [],
  };
}

export function currentDecision(
  state: GameState,
  scenario: Scenario,
): Decision | null {
  if (state.phase !== 'decision') {
    return null;
  }
  const decision = scenario.decisions.find((d) => d.turn === state.turn);
  if (!decision) {
    throw new Error(`No decision defined for turn ${state.turn}.`);
  }
  return resolveDecision(decision, state);
}

export function currentEvent(
  state: GameState,
  scenario: Scenario,
): ChoiceEvent | null {
  if (state.phase !== 'event' || !state.pendingEvent) {
    return null;
  }
  const event = scenario.events.find(
    (e) => e.id === state.pendingEvent?.eventId,
  );
  if (!event || !event.choices) {
    throw new Error(
      `Pending event "${state.pendingEvent.eventId}" does not have interactive choices.`,
    );
  }
  return resolveEvent(event, state) as ChoiceEvent;
}

export function availableOptions(
  state: GameState,
  scenario: Scenario,
): AvailableOption[] {
  const decision = currentDecision(state, scenario);
  if (!decision) {
    return [];
  }
  return decision.options.map((option) => ({
    option,
    enabled: evaluateConditions(option.requires, state),
  }));
}

export function availableEventChoices(
  state: GameState,
  scenario: Scenario,
): AvailableEventChoice[] {
  const event = currentEvent(state, scenario);
  if (!event) {
    return [];
  }
  return event.choices.map((choice) => ({
    choice,
    enabled: evaluateConditions(choice.requires, state),
  }));
}

function appendEventToLatestTurn(
  state: GameState,
  record: ResolvedEventRecord,
): GameState {
  if (state.turnHistory.length === 0) {
    throw new Error('Cannot record event before any turn decision.');
  }
  const lastIndex = state.turnHistory.length - 1;
  const latest = state.turnHistory[lastIndex]!;
  const updatedTurn = {
    ...latest,
    events: [...latest.events, record],
  };
  return {
    ...state,
    turnHistory: [
      ...state.turnHistory.slice(0, lastIndex),
      updatedTurn,
    ],
  };
}

function findEventOrThrow(scenario: Scenario, eventId: string): ScenarioEvent {
  const event = scenario.events.find((e) => e.id === eventId);
  if (!event) {
    throw new Error(`Unknown event "${eventId}" in scenario "${scenario.id}".`);
  }
  return event;
}

function advanceTurnOrComplete(
  state: GameState,
  scenario: Scenario,
): GameState {
  const maxTurn = scenario.decisions.length;
  if (state.turn < maxTurn) {
    return {
      ...state,
      turn: state.turn + 1,
      phase: 'decision',
      pendingEvent: null,
    };
  }
  return {
    ...state,
    phase: 'complete',
    pendingEvent: null,
  };
}

function resolveFiringNonChoiceEvent(
  state: GameState,
  event: ScenarioEvent,
  scenario: Scenario,
  sourceDecisionId?: string,
): GameState {
  if (event.outcomes) {
    const { value: outcomeRoll, nextState: nextRng } = nextRandom(
      state.rngState,
    );
    const outcomeIndex = pickOutcomeIndex(event.outcomes, outcomeRoll);
    const outcome = event.outcomes[outcomeIndex]!;
    const withRng: GameState = { ...state, rngState: nextRng };
    const resolvedText = resolveText(outcome.text, outcome.textVariants, withRng);
    const { state: afterEffect, delta } = applyEffect(
      withRng,
      outcome.effect,
      scenario,
      sourceDecisionId,
    );
    return appendEventToLatestTurn(afterEffect, {
      eventId: event.id,
      kind: event.kind,
      sourceDecisionId,
      resolution: 'outcome',
      outcomeIndex,
      text: resolvedText,
      delta,
    });
  }

  if (event.effect) {
    const resolvedText = resolveText(event.text, event.textVariants, state);
    const { state: afterEffect, delta } = applyEffect(
      state,
      event.effect,
      scenario,
      sourceDecisionId,
    );
    return appendEventToLatestTurn(afterEffect, {
      eventId: event.id,
      kind: event.kind,
      sourceDecisionId,
      resolution: 'effect',
      text: resolvedText,
      delta,
    });
  }

  throw new Error(`Event "${event.id}" has neither effect nor outcomes.`);
}

function resolveTurnEvents(
  initialState: GameState,
  scenario: Scenario,
  initialCursor: EventCursor,
): GameState {
  let state = initialState;
  let remainingDue = [...initialCursor.remainingDueScheduled];
  let anyScheduledFired = initialCursor.anyScheduledFiredThisTurn;
  let randomFiredCount = initialCursor.randomEventsFiredThisTurn;

  // Step 3: Scheduled events due on turn t, in scheduled order
  while (remainingDue.length > 0) {
    const currentItem = remainingDue[0]!;
    remainingDue = remainingDue.slice(1);

    const event = findEventOrThrow(scenario, currentItem.eventId);
    if ((event.once ?? true) && state.firedEventIds.includes(event.id)) {
      continue;
    }
    if (!evaluateConditions(event.conditions, state)) {
      continue;
    }

    const { value: chanceRoll, nextState: rngAfterChance } = nextRandom(
      state.rngState,
    );
    state = { ...state, rngState: rngAfterChance };

    const chance = event.chance ?? 1;
    if (chanceRoll >= chance) {
      continue;
    }

    // Scheduled event fires
    anyScheduledFired = true;
    const creditDecisionId = currentItem.sourceDecisionId || undefined;
    state = {
      ...state,
      firedEventIds: [...state.firedEventIds, event.id],
    };

    if (event.choices) {
      return {
        ...state,
        phase: 'event',
        pendingEvent: {
          eventId: event.id,
          kind: 'scheduled',
          sourceDecisionId: creditDecisionId,
          remainingDueScheduled: remainingDue,
          anyScheduledFiredThisTurn: anyScheduledFired,
          randomEventsFiredThisTurn: randomFiredCount,
        },
      };
    }

    state = resolveFiringNonChoiceEvent(
      state,
      event,
      scenario,
      creditDecisionId,
    );
  }

  // Step 4: Random event (if not blocked by a fired scheduled event)
  const blockedByScheduled =
    anyScheduledFired && scenario.rules.scheduledBlocksRandom;

  if (!blockedByScheduled) {
    while (randomFiredCount < scenario.rules.maxRandomEventsPerTurn) {
      const pool = scenario.events.filter(
        (evt) =>
          evt.kind === 'random' &&
          !((evt.once ?? true) && state.firedEventIds.includes(evt.id)) &&
          evaluateConditions(evt.conditions, state),
      );

      if (pool.length === 0) {
        break;
      }

      // Fixed RNG order: pool pick, then pool event's chance roll, then outcome roll
      const { value: pickRoll, nextState: rngAfterPick } = nextRandom(
        state.rngState,
      );
      const pickedIdx = pickWeightedIndex(
        pool,
        (evt) => evt.weight ?? 1,
        pickRoll,
      );
      const picked = pool[pickedIdx]!;

      const { value: chanceRoll, nextState: rngAfterChance } = nextRandom(
        rngAfterPick,
      );
      state = { ...state, rngState: rngAfterChance };

      const chance = picked.chance ?? 1;
      if (chanceRoll >= chance) {
        // Spec Section 5: "If the roll fails, nothing happens; there's no second pick."
        break;
      }

      randomFiredCount += 1;
      state = {
        ...state,
        firedEventIds: [...state.firedEventIds, picked.id],
      };

      if (picked.choices) {
        return {
          ...state,
          phase: 'event',
          pendingEvent: {
            eventId: picked.id,
            kind: 'random',
            remainingDueScheduled: [],
            anyScheduledFiredThisTurn: anyScheduledFired,
            randomEventsFiredThisTurn: randomFiredCount,
          },
        };
      }

      state = resolveFiringNonChoiceEvent(state, picked, scenario);
    }
  }

  return advanceTurnOrComplete(state, scenario);
}

export function reduce(
  state: GameState,
  action: Action,
  scenario: Scenario,
): GameState {
  if (state.scenarioId !== scenario.id) {
    throw new Error(
      `Scenario mismatch: state is for "${state.scenarioId}", received "${scenario.id}".`,
    );
  }

  switch (action.type) {
    case 'decide': {
      if (state.phase !== 'decision') {
        throw new Error(
          `Cannot apply "decide" action while in phase "${state.phase}".`,
        );
      }
      const decision = scenario.decisions.find((d) => d.turn === state.turn);
      if (!decision) {
        throw new Error(`No decision found for turn ${state.turn}.`);
      }

      const options = availableOptions(state, scenario);
      const entry = options.find((o) => o.option.id === action.optionId);
      if (!entry) {
        throw new Error(
          `Invalid option "${action.optionId}" on decision "${decision.id}".`,
        );
      }
      if (!entry.enabled) {
        const reason = entry.option.requiresText
          ? ` (${entry.option.requiresText})`
          : '';
        throw new Error(
          `Option "${action.optionId}" on decision "${decision.id}" is disabled${reason}.`,
        );
      }

      const withChoiceAndTags = applyTags(
        {
          ...state,
          choiceLog: [...state.choiceLog, action.optionId],
        },
        entry.option.tags,
      );

      const { state: afterDecisionEffect, delta: decisionDelta } = applyEffect(
        withChoiceAndTags,
        entry.option.effect,
        scenario,
        decision.id,
      );

      const dueScheduled = afterDecisionEffect.scheduled.filter(
        (s) => s.dueTurn === state.turn,
      );
      const futureScheduled = afterDecisionEffect.scheduled.filter(
        (s) => s.dueTurn !== state.turn,
      );

      const stateReadyForEvents: GameState = {
        ...afterDecisionEffect,
        scheduled: futureScheduled,
        turnHistory: [
          ...afterDecisionEffect.turnHistory,
          {
            turn: state.turn,
            decisionId: decision.id,
            optionId: entry.option.id,
            resultText: entry.option.resultText,
            decisionDelta,
            events: [],
          },
        ],
      };

      return resolveTurnEvents(stateReadyForEvents, scenario, {
        remainingDueScheduled: dueScheduled,
        anyScheduledFiredThisTurn: false,
        randomEventsFiredThisTurn: 0,
      });
    }

    case 'choose_event': {
      if (state.phase !== 'event' || !state.pendingEvent) {
        throw new Error(
          `Cannot apply "choose_event" action while in phase "${state.phase}".`,
        );
      }

      const pending = state.pendingEvent;
      const event = findEventOrThrow(scenario, pending.eventId);
      const choices = availableEventChoices(state, scenario);
      const entry = choices.find((c) => c.choice.id === action.choiceId);

      if (!entry) {
        throw new Error(
          `Invalid choice "${action.choiceId}" on event "${event.id}".`,
        );
      }
      if (!entry.enabled) {
        const reason = entry.choice.requiresText
          ? ` (${entry.choice.requiresText})`
          : '';
        throw new Error(
          `Choice "${action.choiceId}" on event "${event.id}" is disabled${reason}.`,
        );
      }

      const withChoiceAndTags = applyTags(
        {
          ...state,
          choiceLog: [...state.choiceLog, action.choiceId],
          pendingEvent: null,
        },
        entry.choice.tags,
      );

      const { state: afterChoiceEffect, delta } = applyEffect(
        withChoiceAndTags,
        entry.choice.effect,
        scenario,
        pending.sourceDecisionId,
      );

      const withRecordedEvent = appendEventToLatestTurn(afterChoiceEffect, {
        eventId: event.id,
        kind: pending.kind,
        sourceDecisionId: pending.sourceDecisionId,
        resolution: 'choice',
        choiceId: entry.choice.id,
        text: entry.choice.resultText,
        delta,
      });

      return resolveTurnEvents(withRecordedEvent, scenario, {
        remainingDueScheduled: pending.remainingDueScheduled,
        anyScheduledFiredThisTurn: pending.anyScheduledFiredThisTurn,
        randomEventsFiredThisTurn: pending.randomEventsFiredThisTurn,
      });
    }
  }
}
