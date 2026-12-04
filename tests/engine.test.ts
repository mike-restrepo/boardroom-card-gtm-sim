import { describe, expect, it } from 'vitest';
import type { Scenario } from '../schema/types.js';
import { loadDaylineScenario } from '../src/content/index.js';
import {
  availableEventChoices,
  availableOptions,
  computeBaseScore,
  computeTotalScore,
  currentDecision,
  currentEvent,
  evaluateCondition,
  finalResult,
  newGame,
  reduce,
  replay,
  resolveArchetype,
  resolveText,
} from '../src/engine/index.js';

function cloneScenario(scenario: Scenario): Scenario {
  return JSON.parse(JSON.stringify(scenario)) as Scenario;
}

describe('Engine rules — eligibility, events, scoring, archetypes, pivotal decisions', () => {
  const baseScenario = loadDaylineScenario();

  it('matches the spec "do nothing" starting score of 59.375 (~59.4, Rocky)', () => {
    const state = newGame(baseScenario, 4821);
    expect(computeBaseScore(state, baseScenario)).toBe(54.375);
    expect(computeTotalScore(state, baseScenario)).toBe(59.375);

    const res = finalResult(state, baseScenario);
    expect(res.score).toBe(59.375);
    expect(res.tier.id).toBe('rocky');
    expect(res.archetype.id).toBe('balancer');
  });

  it('evaluates metric (including budget), trust, flag, turn, and anyOf conditions', () => {
    const state = {
      ...newGame(baseScenario, 1234),
      budget: 450,
      flags: ['aggressive_limits'],
      turn: 4,
    };

    expect(
      evaluateCondition(
        { type: 'metric', key: 'budget', op: '<', value: 500 },
        state,
      ),
    ).toBe(true);
    expect(
      evaluateCondition(
        { type: 'metric', key: 'readiness', op: '==', value: 50 },
        state,
      ),
    ).toBe(true);
    expect(
      evaluateCondition(
        { type: 'trust', key: 'cfo', op: '>=', value: 55 },
        state,
      ),
    ).toBe(true);
    expect(
      evaluateCondition(
        { type: 'flag', key: 'aggressive_limits', is: true },
        state,
      ),
    ).toBe(true);
    expect(
      evaluateCondition({ type: 'turn', op: '>=', value: 4 }, state),
    ).toBe(true);
    expect(
      evaluateCondition(
        {
          type: 'anyOf',
          conditions: [
            { type: 'flag', key: 'missing_flag', is: true },
            { type: 'metric', key: 'budget', op: '<=', value: 450 },
          ],
        },
        state,
      ),
    ).toBe(true);
  });

  it('disables options whose requires fail and rejects choosing a disabled option', () => {
    const custom = cloneScenario(baseScenario);
    custom.start.budget = 400;

    let state = newGame(custom, 4821);
    // Advance to turn 4 where marketing Option A requires budget >= 500
    for (let t = 1; t <= 3; t += 1) {
      state = reduce(state, { type: 'decide', optionId: 'A' }, custom);
      if (state.phase === 'event') {
        state = reduce(state, { type: 'choose_event', choiceId: 'A' }, custom);
      }
    }

    expect(state.turn).toBe(4);
    const opts = availableOptions(state, custom);
    const optA = opts.find((o) => o.option.id === 'A')!;
    const optB = opts.find((o) => o.option.id === 'B')!;
    expect(optA.enabled).toBe(false);
    expect(optB.enabled).toBe(true);

    expect(() =>
      reduce(state, { type: 'decide', optionId: 'A' }, custom),
    ).toThrow(/disabled/i);
  });

  it('floors budget at 0 and clamps metrics and stakeholder trust to [0, 100]', () => {
    const custom = cloneScenario(baseScenario);
    custom.start.budget = 100;
    custom.start.metrics.readiness = 95;
    custom.start.metrics.morale = 5;
    custom.stakeholders.find((s) => s.id === 'cfo')!.startTrust = 5;
    custom.decisions[0]!.options[0]!.effect = {
      budget: -400,
      metrics: { readiness: 20, morale: -30 },
      trust: { cfo: -25, sales: 80 },
    };

    const s0 = newGame(custom, 1001);
    const s1 = reduce(s0, { type: 'decide', optionId: 'A' }, custom);
    const t1 = s1.turnHistory[0]!;

    // Turn 1 decision delta before any random event
    expect(t1.decisionDelta.budget).toBe(-100);
    expect(t1.decisionDelta.metrics.readiness).toBe(5);
    expect(t1.decisionDelta.metrics.morale).toBe(-5);
    expect(t1.decisionDelta.trust.cfo).toBe(-5);
    expect(t1.decisionDelta.trust.sales).toBe(45);
    expect(s1.budget).toBeGreaterThanOrEqual(0);
    expect(s1.metrics.readiness).toBeLessThanOrEqual(100);
    expect(s1.metrics.morale).toBeGreaterThanOrEqual(0);
    expect(s1.trust.cfo).toBeGreaterThanOrEqual(0);
    expect(s1.trust.sales).toBeLessThanOrEqual(100);
  });

  it('fires scheduled events on due turn, blocks random events that turn, and credits pivotal impact to scheduling decision', () => {
    const custom = cloneScenario(baseScenario);
    // Make viral_moment eligible on turn 2 with chance=1 so it WOULD fire if not blocked by contractor_ramp
    const viral = custom.events.find((e) => e.id === 'viral_moment')!;
    viral.conditions = [{ type: 'turn', op: '==', value: 2 }];
    viral.chance = 1;

    let state = newGame(custom, 2026);
    // T1 Option C schedules contractor_ramp inTurns: 1 (due on Turn 2)
    state = reduce(state, { type: 'decide', optionId: 'C' }, custom);
    const impactAfterT1 = state.decisionImpacts['scope']!;

    // Turn 2 decision A
    state = reduce(state, { type: 'decide', optionId: 'A' }, custom);
    const turn2Record = state.turnHistory[1]!;

    // contractor_ramp must fire on Turn 2, and viral_moment must be blocked
    expect(turn2Record.events.map((e) => e.eventId)).toEqual([
      'contractor_ramp',
    ]);
    const rampDelta = turn2Record.events[0]!.delta;
    expect(rampDelta.impact).toBeLessThan(0);

    // contractor_ramp's negative score impact is credited back to Turn 1's "scope" decision
    expect(state.decisionImpacts['scope']).toBeCloseTo(
      impactAfterT1 + rampDelta.impact,
      6,
    );
  });

  it('pauses on interactive choice events and applies chosen A/B tags and effects', () => {
    const custom = cloneScenario(baseScenario);
    // Force competitor_launch on Turn 2 (chance=1, sole eligible random event)
    custom.events = custom.events.map((evt) =>
      evt.id === 'competitor_launch'
        ? { ...evt, chance: 1, conditions: [{ type: 'turn', op: '==', value: 2 }] }
        : evt.kind === 'random'
          ? { ...evt, chance: 0 }
          : evt,
    );

    let state = newGame(custom, 7777);
    state = reduce(state, { type: 'decide', optionId: 'B' }, custom); // Turn 1 -> Turn 2
    expect(state.phase).toBe('decision');
    expect(state.turn).toBe(2);

    state = reduce(state, { type: 'decide', optionId: 'A' }, custom); // Triggers competitor_launch
    expect(state.phase).toBe('event');
    expect(state.pendingEvent?.eventId).toBe('competitor_launch');
    expect(availableEventChoices(state, custom).map((c) => c.choice.id)).toEqual([
      'A',
      'B',
    ]);

    const budgetBefore = state.budget;
    const revTagsBefore = state.tagCounts.revenue;

    state = reduce(state, { type: 'choose_event', choiceId: 'A' }, custom);
    expect(state.phase).toBe('decision');
    expect(state.turn).toBe(3);
    expect(state.budget).toBe(budgetBefore - 200);
    expect(state.tagCounts.revenue).toBe(revTagsBefore + 1);
  });

  it('enforces Regulatory Hold gate when risk >= 85 even with high score', () => {
    const state = {
      ...newGame(baseScenario, 9999),
      budget: 2000,
      metrics: {
        readiness: 100,
        demand: 100,
        morale: 100,
        risk: 85,
      },
      trust: { cfo: 100, risk: 100, eng: 100, sales: 100 },
    };

    const result = finalResult(state, baseScenario);
    expect(result.score).toBeGreaterThan(70);
    expect(result.tier.id).toBe('halted');
    expect(result.tier.title).toBe('Regulatory Hold');
  });

  it('resolves Balancer when max tag share < 25% and breaks ties by most recent tag', () => {
    // 10 tags split 2-2-2-2-2 -> max share 2/10 = 20% < 25% -> Balancer
    const balancerArch = resolveArchetype(
      {
        tagCounts: {
          speed: 2,
          caution: 2,
          people: 2,
          revenue: 2,
          alignment: 2,
        },
        tagSequence: [
          'speed',
          'caution',
          'people',
          'revenue',
          'alignment',
          'speed',
          'caution',
          'people',
          'revenue',
          'alignment',
        ],
      },
      baseScenario,
    );
    expect(balancerArch.id).toBe('balancer');

    // Tie at 3 tags each between speed and caution, caution earned most recently -> Guardian
    const tieArch = resolveArchetype(
      {
        tagCounts: {
          speed: 3,
          caution: 3,
          people: 1,
          revenue: 0,
          alignment: 0,
        },
        tagSequence: [
          'speed',
          'caution',
          'speed',
          'people',
          'speed',
          'caution',
          'caution',
        ],
      },
      baseScenario,
    );
    expect(tieArch.id).toBe('guardian');
  });

  it('routes Phase 1B.2 fraud timing by Turn 3 testing and Turn 6 launch choice', () => {
    const playDecisions = (
      seed: number,
      choices: readonly ('A' | 'B' | 'C')[],
    ) => {
      let state = newGame(baseScenario, seed);
      while (state.phase !== 'complete') {
        if (state.phase === 'decision') {
          state = reduce(
            state,
            { type: 'decide', optionId: choices[state.turn - 1]! },
            baseScenario,
          );
        } else {
          const eventChoice = availableEventChoices(state, baseScenario).find(
            (c) => c.enabled,
          )!;
          state = reduce(
            state,
            { type: 'choose_event', choiceId: eventChoice.choice.id },
            baseScenario,
          );
        }
      }
      return state;
    };

    // Skipped testing (T3B) + public (T6A) or waitlist (T6B) -> only fraud_spike
    for (const t6 of ['A', 'B'] as const) {
      const state = playDecisions(1009, ['B', 'B', 'B', 'C', 'A', t6]);
      const t6Fraud = state.turnHistory[5]!.events.filter(
        (e) =>
          e.eventId === 'fraud_spike' || e.eventId === 'fraud_spike_delayed',
      );
      expect(t6Fraud).toHaveLength(1);
      expect(t6Fraud[0]!.eventId).toBe('fraud_spike');
      expect(t6Fraud[0]!.sourceDecisionId).toBe('fraud_testing');
      expect(state.firedEventIds).not.toContain('fraud_spike_delayed');
    }

    // Skipped testing (T3B) + delay (T6C) -> only fraud_spike_delayed, credited to fraud_testing
    const delayedState = playDecisions(1009, ['B', 'B', 'B', 'C', 'A', 'C']);
    const delayedFraud = delayedState.turnHistory[5]!.events.filter(
      (e) =>
        e.eventId === 'fraud_spike' || e.eventId === 'fraud_spike_delayed',
    );
    expect(delayedFraud).toHaveLength(1);
    expect(delayedFraud[0]!.eventId).toBe('fraud_spike_delayed');
    expect(delayedFraud[0]!.sourceDecisionId).toBe('fraud_testing');
    expect(delayedState.firedEventIds).not.toContain('fraud_spike');

    // Sum of T3 decision delta + fraud_spike_delayed delta equals fraud_testing impact
    const t3DeltaImpact = delayedState.turnHistory[2]!.decisionDelta.impact;
    const delayedImpact = delayedFraud[0]!.delta.impact;
    expect(delayedState.decisionImpacts['fraud_testing']).toBeCloseTo(
      t3DeltaImpact + delayedImpact,
      6,
    );

    // Completed testing (T3A or T3C) + delay (T6C) -> fires neither fraud event
    for (const t3 of ['A', 'C'] as const) {
      const testedDelayed = playDecisions(1009, ['B', 'B', t3, 'C', 'A', 'C']);
      expect(testedDelayed.firedEventIds).not.toContain('fraud_spike');
      expect(testedDelayed.firedEventIds).not.toContain('fraud_spike_delayed');
    }
  });

  it('verifies immediate control and both delayed fraud outcomes with explicit two-week jump text', () => {
    const immediateControl = replay(baseScenario, 1237, 'BABBAAA');
    const immediateFraud = immediateControl.turnHistory[5]!.events.find(
      (e) => e.eventId === 'fraud_spike',
    );
    expect(immediateFraud).toBeDefined();
    expect(immediateFraud!.outcomeIndex).toBe(0);
    expect(immediateFraud!.sourceDecisionId).toBe('fraud_testing');
    expect(immediateControl.firedEventIds).not.toContain(
      'fraud_spike_delayed',
    );

    // Delayed outcome #0 (severe 30% branch) + timing-neutral Solid Launch ending
    const delayedSevere = replay(baseScenario, 1237, 'BABBAAC');
    const delayedSevereEvt = delayedSevere.turnHistory[5]!.events.find(
      (e) => e.eventId === 'fraud_spike_delayed',
    );
    expect(delayedSevereEvt).toBeDefined();
    expect(delayedSevereEvt!.outcomeIndex).toBe(0);
    expect(delayedSevereEvt!.sourceDecisionId).toBe('fraud_testing');
    expect(delayedSevereEvt!.text).toMatch(/two weeks later/i);
    expect(delayedSevereEvt!.text).not.toMatch(/paid for themselves/i);
    const severeResult = finalResult(delayedSevere, baseScenario);
    expect(severeResult.tier.id).toBe('solid');
    expect(severeResult.tier.text).toMatch(/After the two-week slip/i);
    expect(severeResult.tier.text).toMatch(/first month/i);
    expect(severeResult.tier.text).toMatch(/coming back/i);
    expect(severeResult.tier.text).not.toMatch(/without a hitch/i);
    expect(severeResult.tier.text).not.toMatch(/on time/i);

    // Delayed outcome #1 (caught 70% branch)
    const delayedCaught = replay(baseScenario, 1693, 'ABBBAAC');
    const delayedCaughtEvt = delayedCaught.turnHistory[5]!.events.find(
      (e) => e.eventId === 'fraud_spike_delayed',
    );
    expect(delayedCaughtEvt).toBeDefined();
    expect(delayedCaughtEvt!.outcomeIndex).toBe(1);
    expect(delayedCaughtEvt!.sourceDecisionId).toBe('fraud_testing');
    expect(delayedCaughtEvt!.text).toMatch(/two weeks later/i);
    expect(delayedCaughtEvt!.text).not.toMatch(/paid for themselves/i);
  });

  it('resolves ordered conditional variants (first match wins, fallback when none match) across all 5 surfaces', () => {
    const base = newGame(baseScenario, 4821);

    // Priority & fallback in resolveText
    const variants = [
      {
        conditions: [{ type: 'metric' as const, key: 'morale' as const, op: '>=' as const, value: 60 }],
        text: 'First match.',
      },
      {
        conditions: [{ type: 'metric' as const, key: 'morale' as const, op: '>=' as const, value: 50 }],
        text: 'Second match.',
      },
    ];
    expect(resolveText('Fallback.', variants, base)).toBe('First match.');
    expect(
      resolveText('Fallback.', variants, { ...base, metrics: { ...base.metrics, morale: 40 } }),
    ).toBe('Fallback.');

    // Custom scenario covering decision brief, takes, option summary/result, effect/outcome/choice events, and tier text
    const custom = cloneScenario(baseScenario);
    custom.decisions[0]!.briefVariants = [
      { conditions: [{ type: 'flag', key: 'alpha', is: true }], text: 'Brief alpha.' },
      { conditions: [{ type: 'metric', key: 'budget', op: '>=', value: 1000 }], text: 'Brief fallback-budget.' },
    ];
    custom.decisions[0]!.takeVariants = {
      eng: [{ conditions: [{ type: 'flag', key: 'alpha', is: true }], text: 'Marcus alpha.' }],
    };
    custom.decisions[0]!.options[0]!.summaryVariants = [
      { conditions: [{ type: 'flag', key: 'alpha', is: true }], text: 'Summary alpha.' },
    ];
    custom.decisions[0]!.options[0]!.resultTextVariants = [
      { conditions: [{ type: 'flag', key: 'alpha', is: true }], text: 'Result alpha.' },
    ];
    custom.events = custom.events.map((evt) => {
      if (evt.id === 'competitor_launch' && evt.choices) {
        return {
          ...evt,
          chance: 1,
          conditions: [{ type: 'turn', op: '==', value: 1 }],
          textVariants: [{ conditions: [{ type: 'flag', key: 'alpha', is: true }], text: 'Event alpha.' }],
          choices: evt.choices.map((c) =>
            c.id === 'A'
              ? {
                  ...c,
                  resultTextVariants: [
                    { conditions: [{ type: 'flag', key: 'alpha', is: true }], text: 'Event choice alpha.' },
                  ],
                }
              : c,
          ),
        };
      }
      if (evt.kind === 'random') {
        return { ...evt, chance: 0 };
      }
      return evt;
    });
    custom.decisions[0]!.options[0]!.effect.schedule = [
      { eventId: 'contractor_ramp', inTurns: 1 },
    ];
    const rampEvt = custom.events.find((e) => e.id === 'contractor_ramp')!;
    rampEvt.textVariants = [
      { conditions: [{ type: 'flag', key: 'alpha', is: true }], text: 'Scheduled effect alpha.' },
    ];

    const s0 = { ...newGame(custom, 7777), flags: ['alpha'] };
    const dec = currentDecision(s0, custom)!;
    expect(dec.brief).toBe('Brief alpha.');
    expect(dec.takes.eng).toBe('Marcus alpha.');
    expect(dec.options[0]!.summary).toBe('Summary alpha.');
    expect(dec.options[0]!.resultText).toBe('Result alpha.');

    const s1 = reduce(s0, { type: 'decide', optionId: 'A' }, custom);
    expect(s1.turnHistory[0]!.resultText).toBe('Result alpha.');
    expect(s1.phase).toBe('event');

    const evt = currentEvent(s1, custom)!;
    expect(evt.text).toBe('Event alpha.');
    expect(evt.choices[0]!.resultText).toBe('Event choice alpha.');
    expect(availableEventChoices(s1, custom)[0]!.choice.resultText).toBe('Event choice alpha.');

    const s2 = reduce(s1, { type: 'choose_event', choiceId: 'A' }, custom);
    expect(s2.turnHistory[0]!.events[0]!.text).toBe('Event choice alpha.');

    const s3 = reduce(s2, { type: 'decide', optionId: 'B' }, custom);
    expect(s3.turnHistory[1]!.events[0]!.text).toBe('Scheduled effect alpha.');

    // Tier variant fallback vs delayed_launch match (Solid Launch score band)
    const noDelay = newGame(baseScenario, 1000);
    const solidMetrics = { readiness: 55, demand: 55, risk: 40, morale: 65 };
    const nonDelayedSolid = finalResult({ ...noDelay, metrics: solidMetrics }, baseScenario).tier.text;
    expect(nonDelayedSolid).toMatch(/first month/i);
    expect(nonDelayedSolid).toMatch(/coming back/i);
    expect(nonDelayedSolid).not.toMatch(/two-week slip/i);
    expect(nonDelayedSolid).not.toMatch(/without a hitch/i);
    const withDelay = { ...noDelay, flags: ['delayed_launch'], metrics: solidMetrics };
    const delayedSolid = finalResult(withDelay, baseScenario).tier.text;
    expect(delayedSolid).toMatch(/After the two-week slip/i);
    expect(delayedSolid).toMatch(/first month/i);
    expect(delayedSolid).toMatch(/coming back/i);
    expect(delayedSolid).not.toMatch(/without a hitch/i);
  });

  it('evaluates Turn 5 entering morale BEFORE applying the Turn 5 option morale delta', () => {
    // 1237-AAAAABC enters Turn 5 with morale 50 (early_pay_deferred=false).
    // Picking Turn 5 Option A raises morale +20 to 70, but resultText must reflect entering morale (50), not >= 65.
    const t5EnterLow = replay(baseScenario, 1237, 'AAAAA');
    expect(t5EnterLow.turn).toBe(5);
    expect(t5EnterLow.metrics.morale).toBe(50);
    const t5AfterA = reduce(t5EnterLow, { type: 'decide', optionId: 'A' }, baseScenario);
    expect(t5AfterA.metrics.morale).toBe(70);
    expect(t5AfterA.turnHistory[4]!.resultText).toMatch(/first full weekend off in a month/i);
    expect(t5AfterA.turnHistory[4]!.resultText).not.toMatch(/before crunch can set in/i);

    // 1237-BABBAAA enters Turn 5 with morale 70 (early_pay_deferred=true, eng_breakthrough=true).
    // Picking Turn 5 Option C drops morale -20 to 50, but resultText must reflect entering high-morale breakthrough state.
    const t5EnterHigh = replay(baseScenario, 1237, 'BABBA');
    expect(t5EnterHigh.turn).toBe(5);
    expect(t5EnterHigh.metrics.morale).toBe(70);
    const t5AfterC = reduce(t5EnterHigh, { type: 'decide', optionId: 'C' }, baseScenario);
    expect(t5AfterC.metrics.morale).toBe(50);
    expect(t5AfterC.turnHistory[4]!.resultText).toMatch(/debit-rails breakthrough/i);
    expect(t5AfterC.turnHistory[4]!.resultText).not.toMatch(/Slack/i);
  });

  it('contrasts Turn 5 player-facing text between 1237-BABBAAA and 1237-AAAAABC and verifies all 4 anchors', () => {
    // 1237-BABBAAA entering Turn 5
    const babbEnterT5 = replay(baseScenario, 1237, 'BABBA');
    const babbDec5 = currentDecision(babbEnterT5, baseScenario)!;
    const babbOpts5 = availableOptions(babbEnterT5, baseScenario);
    expect(babbDec5.brief).toMatch(/Deferring Early Pay and reusing Borough & Bay's debit-card rails/i);
    expect(babbDec5.takes.eng).toMatch(/Cutting Early Pay and landing that debit-rails reuse/i);
    expect(babbOpts5[0]!.option.summary).toMatch(/virtual card and 3% cashback intact/i);

    const babbDone = replay(baseScenario, 1237, 'BABBAAA');
    expect(babbDone.turnHistory[4]!.resultText).toMatch(/instant virtual card and 3% cashback stay intact/i);
    expect(babbDone.turnHistory[4]!.resultText).not.toMatch(/Two launch features move to the backlog/i);

    // 1237-AAAAABC entering Turn 5
    const aaaaEnterT5 = replay(baseScenario, 1237, 'AAAAA');
    const aaaaDec5 = currentDecision(aaaaEnterT5, baseScenario)!;
    expect(aaaaDec5.brief).toMatch(/Keeping all three features in scope has pushed the team through four straight weekends/i);
    expect(aaaaDec5.takes.eng).toBe('I need you to choose: the team or the timeline.');

    const aaaaDone = replay(baseScenario, 1237, 'AAAAABC');
    expect(aaaaDone.turnHistory[4]!.resultText).toMatch(/withdraw from their outside interviews/i);

    // Verify all 4 documented replay anchors retain exact numbers, tiers, archetypes, and pivotal decisions
    const anchors = [
      { code: '1237-AAAAABC', score: 71.025, tier: 'breakout', arch: 'guardian', piv: 'marketing', delayed: true },
      { code: '1237-BABBAAA', score: 59.175, tier: 'rocky', arch: 'shipper', piv: 'fraud_testing', delayed: false },
      { code: '1237-BABBAAC', score: 60.275, tier: 'solid', arch: 'coach', piv: 'fraud_testing', delayed: true },
      { code: '1693-ABBBAAC', score: 51, tier: 'stumble', arch: 'rainmaker', piv: 'marketing', delayed: true },
    ] as const;

    for (const a of anchors) {
      const [seedStr, run] = a.code.split('-');
      const end = replay(baseScenario, Number(seedStr), run!);
      const res = finalResult(end, baseScenario);
      expect(res.score).toBe(a.score);
      expect(res.tier.id).toBe(a.tier);
      expect(res.archetype.id).toBe(a.arch);
      expect(res.pivotal.decisionId).toBe(a.piv);
      if (a.tier === 'solid') {
        expect(res.tier.text).toMatch(/After the two-week slip/i);
        expect(res.tier.text).toMatch(/first month/i);
        expect(res.tier.text).toMatch(/coming back/i);
        expect(res.tier.text).toMatch(/gig workers/i);
        expect(res.tier.text).not.toMatch(/without a hitch/i);
      }
      if (a.delayed) {
        expect(end.flags).toContain('delayed_launch');
      }
    }
  });
});
