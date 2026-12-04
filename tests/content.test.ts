import { describe, expect, it } from 'vitest';
import {
  ARCHETYPE_TAGS,
  DECISION_OPTION_IDS,
  STAKEHOLDER_IDS,
  type Scenario,
} from '../schema/types.js';
import {
  loadDaylineScenario,
  safeValidateScenario,
  validateScenario,
} from '../src/content/index.js';
import { loadBundledDaylineScenario } from '../src/content/browser.js';

function cloneScenario(scenario: Scenario): Scenario {
  return JSON.parse(JSON.stringify(scenario)) as Scenario;
}

describe('Content integrity — Dayline Launch scenario & Zod validator', () => {
  const scenario = loadDaylineScenario();

  it('loads and validates the adopted Dayline Launch scenario.json cleanly', () => {
    expect(scenario.id).toBe('dayline-launch');
    expect(scenario.version).toBe(1);
    expect(scenario.decisions).toHaveLength(6);
    expect(scenario.events).toHaveLength(16);
    expect(scenario.stakeholders.map((s) => s.id).sort()).toEqual(
      [...STAKEHOLDER_IDS].sort(),
    );
  });

  it('enforces exactly one decision per turn 1–6 with options A, B, C', () => {
    scenario.decisions.forEach((decision, index) => {
      expect(decision.turn).toBe(index + 1);
      expect(decision.options.map((o) => o.id)).toEqual([...DECISION_OPTION_IDS]);
    });

    const missingTurn = cloneScenario(scenario);
    missingTurn.decisions.pop();
    expect(safeValidateScenario(missingTurn).success).toBe(false);

    const wrongOptionIds = cloneScenario(scenario);
    wrongOptionIds.decisions[0]!.options[2]!.id = 'A';
    expect(safeValidateScenario(wrongOptionIds).success).toBe(false);
  });

  it('enforces that every scheduled eventId exists and has kind="scheduled"', () => {
    const brokenRef = cloneScenario(scenario);
    brokenRef.decisions[0]!.options[2]!.effect.schedule = [
      { eventId: 'nonexistent_event', inTurns: 1 },
    ];
    const result = safeValidateScenario(brokenRef);
    expect(result.success).toBe(false);

    const randomAsScheduled = cloneScenario(scenario);
    randomAsScheduled.decisions[0]!.options[2]!.effect.schedule = [
      { eventId: 'viral_moment', inTurns: 1 },
    ];
    expect(safeValidateScenario(randomAsScheduled).success).toBe(false);
  });

  it('enforces that outcomes chances sum to 1', () => {
    for (const evt of scenario.events) {
      if (evt.outcomes) {
        const sum = evt.outcomes.reduce((acc, o) => acc + o.chance, 0);
        expect(sum).toBeCloseTo(1, 6);
      }
    }

    const badChanceSum = cloneScenario(scenario);
    const outcomeEvt = badChanceSum.events.find(
      (e) => e.id === 'split_test_results',
    );
    if (outcomeEvt && outcomeEvt.outcomes) {
      outcomeEvt.outcomes[0]!.chance = 0.5;
      outcomeEvt.outcomes[1]!.chance = 0.4;
    }
    expect(safeValidateScenario(badChanceSum).success).toBe(false);
  });

  it('enforces that every event has exactly one of effect, outcomes, or choices', () => {
    for (const evt of scenario.events) {
      const shapes = [
        evt.effect !== undefined,
        evt.outcomes !== undefined,
        evt.choices !== undefined,
      ].filter(Boolean);
      expect(shapes).toHaveLength(1);
    }

    const bothEffectAndChoices = cloneScenario(scenario) as unknown as {
      events: Array<Record<string, unknown>>;
    };
    bothEffectAndChoices.events[0]!['choices'] = [
      {
        id: 'A',
        label: 'A',
        tags: ['caution'],
        effect: {},
        resultText: 'A',
      },
      {
        id: 'B',
        label: 'B',
        tags: ['speed'],
        effect: {},
        resultText: 'B',
      },
    ];
    expect(safeValidateScenario(bothEffectAndChoices).success).toBe(false);

    const neitherShape = cloneScenario(scenario) as unknown as {
      events: Array<Record<string, unknown>>;
    };
    delete neitherShape.events[0]!['effect'];
    expect(safeValidateScenario(neitherShape).success).toBe(false);
  });

  it('enforces that every archetype tag exists in scenario.archetypes', () => {
    const definedTags = new Set<string>(scenario.archetypes.map((a) => a.tag));
    expect(definedTags.has('tie')).toBe(true);
    for (const tag of ARCHETYPE_TAGS) {
      expect(definedTags.has(tag)).toBe(true);
    }

    const missingArchetype = cloneScenario(scenario);
    missingArchetype.archetypes = missingArchetype.archetypes.filter(
      (a) => a.tag !== 'speed',
    );
    expect(safeValidateScenario(missingArchetype).success).toBe(false);

    const missingBalancer = cloneScenario(scenario);
    missingBalancer.archetypes = missingBalancer.archetypes.filter(
      (a) => a.tag !== 'tie',
    );
    expect(safeValidateScenario(missingBalancer).success).toBe(false);

    // Confirm valid clone still passes validateScenario
    expect(() => validateScenario(cloneScenario(scenario))).not.toThrow();
  });

  it('validates conditional textVariants across all surfaces and rejects malformed variants', () => {
    const valid = cloneScenario(scenario);
    valid.decisions[0]!.briefVariants = [
      {
        conditions: [{ type: 'turn', op: '==', value: 1 }],
        text: 'Turn 1 override.',
      },
    ];
    valid.decisions[0]!.takeVariants = {
      cfo: [
        {
          conditions: [{ type: 'metric', key: 'budget', op: '>=', value: 1000 }],
          text: 'CFO override.',
        },
      ],
    };
    valid.decisions[0]!.options[0]!.summaryVariants = [
      {
        conditions: [{ type: 'flag', key: 'some_flag', is: false }],
        text: 'Summary override.',
      },
    ];
    valid.decisions[0]!.options[0]!.resultTextVariants = [
      {
        conditions: [{ type: 'metric', key: 'morale', op: '>=', value: 50 }],
        text: 'Result override.',
      },
    ];
    const outcomeEvt = valid.events.find((e) => e.outcomes !== undefined)!;
    outcomeEvt.outcomes![0]!.textVariants = [
      {
        conditions: [{ type: 'flag', key: 'delayed_launch', is: true }],
        text: 'Outcome override.',
      },
    ];
    const choiceEvt = valid.events.find((e) => e.choices !== undefined)!;
    choiceEvt.choices![0]!.resultTextVariants = [
      {
        conditions: [{ type: 'trust', key: 'cfo', op: '>=', value: 40 }],
        text: 'Choice result override.',
      },
    ];
    expect(safeValidateScenario(valid).success).toBe(true);

    const emptyConditions = cloneScenario(scenario);
    emptyConditions.decisions[0]!.briefVariants = [
      { conditions: [], text: 'Invalid empty conditions.' },
    ];
    expect(safeValidateScenario(emptyConditions).success).toBe(false);

    const emptyText = cloneScenario(scenario);
    emptyText.scoring.tiers[0]!.textVariants = [
      { conditions: [{ type: 'flag', key: 'delayed_launch', is: true }], text: '' },
    ];
    expect(safeValidateScenario(emptyText).success).toBe(false);

    const unknownKey = cloneScenario(scenario) as unknown as {
      decisions: Array<Record<string, unknown>>;
    };
    unknownKey.decisions[0]!['briefVariants'] = [
      {
        conditions: [{ type: 'metric', key: 'unknown_metric', op: '>=', value: 10 }],
        text: 'Invalid key.',
      },
    ];
    expect(safeValidateScenario(unknownKey).success).toBe(false);
  });

  it('enforces Phase 1B.4 fictional wording, Turn 4 Dana quote, and Turn 3B risk authority', () => {
    const serialized = JSON.stringify(scenario);
    expect(serialized).not.toMatch(/\b(LinkedIn|Slack|JPMorgan|Chase)\b/i);

    const turn4 = scenario.decisions.find((d) => d.id === 'marketing')!;
    expect(turn4.takes.cfo).toBe(
      'Before I fund acquisition, how much are we keeping in reserve for launch week?',
    );
    expect(turn4.brief).not.toMatch(/running ahead of plan/i);

    const turn3 = scenario.decisions.find((d) => d.id === 'fraud_testing')!;
    const turn3B = turn3.options.find((o) => o.id === 'B')!;
    expect(turn3B.summary).toMatch(/CEO/i);
    expect(turn3B.resultText).toMatch(/CEO/);
    expect(turn3B.resultText).toMatch(/monitoring|velocity-rule/i);
    expect(turn3B.resultText).toMatch(/Priya.*pause/i);
  });

  it('loads and validates the identical bundled Dayline scenario via the browser-safe loader', () => {
    const bundled = loadBundledDaylineScenario();
    expect(bundled).toEqual(scenario);
  });

  it('rejects empty event timing labels in schema validation', () => {
    const badTiming = cloneScenario(scenario);
    const delayedFraud = badTiming.events.find(
      (e) => e.id === 'fraud_spike_delayed',
    )!;
    delayedFraud.timing = {
      statusLabel: '',
      eyebrowLabel: 'At delayed opening',
    };
    expect(safeValidateScenario(badTiming).success).toBe(false);
  });
});
