import { z } from 'zod';
import {
  ARCHETYPE_TAGS,
  COMPARISON_OPS,
  DECISION_OPTION_IDS,
  EVENT_CHOICE_IDS,
  METRIC_KEYS,
  STAKEHOLDER_IDS,
  type Condition,
  type Effect,
  type Scenario,
  type ScenarioEvent,
  type TextVariant,
} from '../../schema/types.js';

export const MetricKeySchema = z.enum(METRIC_KEYS);
export const ConditionMetricKeySchema = z.enum([...METRIC_KEYS, 'budget']);
export const StakeholderIdSchema = z.enum(STAKEHOLDER_IDS);
export const ArchetypeTagSchema = z.enum(ARCHETYPE_TAGS);
export const ArchetypeConfigTagSchema = z.enum([...ARCHETYPE_TAGS, 'tie']);
export const DecisionOptionIdSchema = z.enum(DECISION_OPTION_IDS);
export const EventChoiceIdSchema = z.enum(EVENT_CHOICE_IDS);
export const ComparisonOpSchema = z.enum(COMPARISON_OPS);

export const ConditionSchema: z.ZodType<Condition> = z.lazy(() =>
  z.discriminatedUnion('type', [
    z.object({
      type: z.literal('metric'),
      key: ConditionMetricKeySchema,
      op: ComparisonOpSchema,
      value: z.number().finite(),
    }),
    z.object({
      type: z.literal('trust'),
      key: StakeholderIdSchema,
      op: ComparisonOpSchema,
      value: z.number().finite(),
    }),
    z.object({
      type: z.literal('flag'),
      key: z.string().min(1),
      is: z.boolean(),
    }),
    z.object({
      type: z.literal('turn'),
      op: ComparisonOpSchema,
      value: z.number().int().min(1),
    }),
    z.object({
      type: z.literal('anyOf'),
      conditions: z.array(ConditionSchema).min(1),
    }),
  ]),
);

export const TextVariantSchema: z.ZodType<TextVariant> = z
  .object({
    conditions: z.array(ConditionSchema).min(1),
    text: z.string().min(1),
  })
  .strict();

export const ScheduledTriggerSchema = z.object({
  eventId: z.string().min(1),
  inTurns: z.number().int().min(1),
});

const PartialMetricsDeltaSchema = z
  .object({
    readiness: z.number().finite().optional(),
    risk: z.number().finite().optional(),
    morale: z.number().finite().optional(),
    demand: z.number().finite().optional(),
  })
  .strict();

const PartialTrustDeltaSchema = z
  .object({
    cfo: z.number().finite().optional(),
    risk: z.number().finite().optional(),
    eng: z.number().finite().optional(),
    sales: z.number().finite().optional(),
  })
  .strict();

export const EffectSchema: z.ZodType<Effect> = z
  .object({
    budget: z.number().finite().optional(),
    metrics: PartialMetricsDeltaSchema.optional(),
    trust: PartialTrustDeltaSchema.optional(),
    setFlags: z.array(z.string().min(1)).optional(),
    clearFlags: z.array(z.string().min(1)).optional(),
    schedule: z.array(ScheduledTriggerSchema).optional(),
  })
  .strict();

export const OptionSchema = z
  .object({
    id: DecisionOptionIdSchema,
    label: z.string().min(1),
    summary: z.string().min(1),
    summaryVariants: z.array(TextVariantSchema).optional(),
    tags: z.array(ArchetypeTagSchema),
    requires: z.array(ConditionSchema).optional(),
    requiresText: z.string().min(1).optional(),
    effect: EffectSchema,
    resultText: z.string().min(1),
    resultTextVariants: z.array(TextVariantSchema).optional(),
  })
  .strict();

export const DecisionSchema = z
  .object({
    id: z.string().min(1),
    turn: z.number().int().min(1),
    weeks: z.string().min(1),
    title: z.string().min(1),
    brief: z.string().min(1),
    briefVariants: z.array(TextVariantSchema).optional(),
    takes: z
      .object({
        cfo: z.string().min(1),
        risk: z.string().min(1),
        eng: z.string().min(1),
        sales: z.string().min(1),
      })
      .strict(),
    takeVariants: z
      .object({
        cfo: z.array(TextVariantSchema).optional(),
        risk: z.array(TextVariantSchema).optional(),
        eng: z.array(TextVariantSchema).optional(),
        sales: z.array(TextVariantSchema).optional(),
      })
      .strict()
      .optional(),
    options: z.array(OptionSchema),
  })
  .strict();

export const EventOutcomeSchema = z
  .object({
    chance: z.number().min(0).max(1),
    text: z.string().min(1),
    textVariants: z.array(TextVariantSchema).optional(),
    effect: EffectSchema,
  })
  .strict();

export const EventChoiceSchema = z
  .object({
    id: EventChoiceIdSchema,
    label: z.string().min(1),
    tags: z.array(ArchetypeTagSchema),
    requires: z.array(ConditionSchema).optional(),
    requiresText: z.string().min(1).optional(),
    effect: EffectSchema,
    resultText: z.string().min(1),
    resultTextVariants: z.array(TextVariantSchema).optional(),
  })
  .strict();

export const EventTimingSchema = z
  .object({
    statusLabel: z.string().min(1),
    eyebrowLabel: z.string().min(1),
  })
  .strict();

const RawEventSchema = z
  .object({
    id: z.string().min(1),
    kind: z.enum(['scheduled', 'random']),
    title: z.string().min(1),
    text: z.string().min(1),
    textVariants: z.array(TextVariantSchema).optional(),
    timing: EventTimingSchema.optional(),
    conditions: z.array(ConditionSchema).optional(),
    chance: z.number().min(0).max(1).optional(),
    weight: z.number().positive().optional(),
    once: z.boolean().optional(),
    effect: EffectSchema.optional(),
    outcomes: z.array(EventOutcomeSchema).optional(),
    choices: z.array(EventChoiceSchema).optional(),
  })
  .strict()
  .superRefine((evt, ctx) => {
    const shapes = [
      evt.effect !== undefined ? 'effect' : null,
      evt.outcomes !== undefined ? 'outcomes' : null,
      evt.choices !== undefined ? 'choices' : null,
    ].filter((x): x is string => x !== null);

    if (shapes.length !== 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Event "${evt.id}" must define exactly one of effect, outcomes, or choices (found ${shapes.length === 0 ? 'none' : shapes.join(', ')}).`,
      });
      return;
    }

    if (evt.outcomes !== undefined) {
      if (evt.outcomes.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['outcomes'],
          message: `Event "${evt.id}" outcomes array must not be empty.`,
        });
      } else {
        const sum = evt.outcomes.reduce((acc, o) => acc + o.chance, 0);
        if (Math.abs(sum - 1) > 1e-6) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['outcomes'],
            message: `Event "${evt.id}" outcome chances must sum to 1 (got ${sum}).`,
          });
        }
      }
    }

    if (evt.choices !== undefined) {
      if (evt.choices.length !== 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['choices'],
          message: `Event "${evt.id}" must have exactly 2 choices (got ${evt.choices.length}).`,
        });
      } else if (evt.choices[0]?.id !== 'A' || evt.choices[1]?.id !== 'B') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['choices'],
          message: `Event "${evt.id}" choices must be ordered ["A", "B"].`,
        });
      }
    }
  });

export const ScenarioEventSchema = RawEventSchema as unknown as z.ZodType<ScenarioEvent>;

const DisplayBandSchema = z
  .object({
    min: z.number().min(0).max(100),
    label: z.string().min(1),
  })
  .strict();

const StakeholderSchema = z
  .object({
    id: StakeholderIdSchema,
    name: z.string().min(1),
    role: z.string().min(1),
    voice: z.string().min(1),
    startTrust: z.number().min(0).max(100),
    epilogue: z
      .object({
        low: z.string().min(1),
        mid: z.string().min(1),
        high: z.string().min(1),
      })
      .strict(),
  })
  .strict();

export const ScenarioSchema: z.ZodType<Scenario> = z
  .object({
    id: z.string().min(1),
    version: z.number().int().min(1),
    title: z.string().min(1),
    company: z
      .object({
        name: z.string().min(1),
        product: z.string().min(1),
        brand: z.string().min(1),
        pitch: z.string().min(1),
      })
      .strict(),
    playerRole: z.string().min(1),
    intro: z.string().min(1),
    start: z
      .object({
        budget: z.number().min(0),
        metrics: z
          .object({
            readiness: z.number().min(0).max(100),
            risk: z.number().min(0).max(100),
            morale: z.number().min(0).max(100),
            demand: z.number().min(0).max(100),
          })
          .strict(),
      })
      .strict(),
    displayBands: z
      .object({
        good: z.array(DisplayBandSchema).min(1),
        risk: z.array(DisplayBandSchema).min(1),
        trust: z.array(DisplayBandSchema).min(1),
      })
      .strict(),
    stakeholders: z.array(StakeholderSchema),
    decisions: z.array(DecisionSchema),
    events: z.array(ScenarioEventSchema),
    rules: z
      .object({
        maxRandomEventsPerTurn: z.number().int().min(0),
        scheduledBlocksRandom: z.boolean(),
        archetype: z
          .object({
            balancerMaxShare: z.number().min(0).max(1),
            tieBreak: z.literal('mostRecent'),
          })
          .strict(),
      })
      .strict(),
    scoring: z
      .object({
        weights: z
          .object({
            readiness: z.number().min(0),
            demand: z.number().min(0),
            safety: z.number().min(0),
            morale: z.number().min(0),
            trust: z.number().min(0),
          })
          .strict(),
        budgetModifiers: z
          .array(
            z
              .object({
                minBudget: z.number().min(0),
                bonus: z.number().finite(),
                text: z.string().min(1),
              })
              .strict(),
          )
          .min(1),
        gates: z.array(
          z
            .object({
              id: z.string().min(1),
              conditions: z.array(ConditionSchema).min(1),
              tierId: z.string().min(1),
            })
            .strict(),
        ),
        tiers: z
          .array(
            z
              .object({
                id: z.string().min(1),
                minScore: z.number().finite(),
                title: z.string().min(1),
                text: z.string().min(1),
                textVariants: z.array(TextVariantSchema).optional(),
                gateOnly: z.boolean().optional(),
              })
              .strict(),
          )
          .min(1),
      })
      .strict(),
    archetypes: z
      .array(
        z
          .object({
            id: z.string().min(1),
            tag: ArchetypeConfigTagSchema,
            title: z.string().min(1),
            text: z.string().min(1),
          })
          .strict(),
      )
      .min(1),
  })
  .strict()
  .superRefine((scenario, ctx) => {
    // 1. Stakeholders: all 4 required IDs, no duplicates
    const stakeholderIds = new Set<string>();
    for (const s of scenario.stakeholders) {
      if (stakeholderIds.has(s.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['stakeholders'],
          message: `Duplicate stakeholder id "${s.id}".`,
        });
      }
      stakeholderIds.add(s.id);
    }
    for (const requiredId of STAKEHOLDER_IDS) {
      if (!stakeholderIds.has(requiredId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['stakeholders'],
          message: `Missing required stakeholder "${requiredId}".`,
        });
      }
    }

    // 2. Decisions: exactly one per turn 1..6, 3 options ["A", "B", "C"] each, unique IDs
    if (scenario.decisions.length !== 6) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['decisions'],
        message: `Expected exactly 6 decisions for turns 1–6 (got ${scenario.decisions.length}).`,
      });
    }

    const decisionIds = new Set<string>();
    const turnsSeen = new Set<number>();
    scenario.decisions.forEach((decision, index) => {
      const expectedTurn = index + 1;
      if (decision.turn !== expectedTurn) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['decisions', index, 'turn'],
          message: `Decision "${decision.id}" at index ${index} must be for turn ${expectedTurn} (got ${decision.turn}).`,
        });
      }
      if (turnsSeen.has(decision.turn)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['decisions', index, 'turn'],
          message: `Duplicate decision for turn ${decision.turn}.`,
        });
      }
      turnsSeen.add(decision.turn);

      if (decisionIds.has(decision.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['decisions', index, 'id'],
          message: `Duplicate decision id "${decision.id}".`,
        });
      }
      decisionIds.add(decision.id);

      if (decision.options.length !== 3) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['decisions', index, 'options'],
          message: `Decision "${decision.id}" must have exactly 3 options (got ${decision.options.length}).`,
        });
      } else {
        DECISION_OPTION_IDS.forEach((expectedOptionId, optIdx) => {
          if (decision.options[optIdx]?.id !== expectedOptionId) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['decisions', index, 'options', optIdx, 'id'],
              message: `Decision "${decision.id}" option ${optIdx} must have id "${expectedOptionId}" (got "${decision.options[optIdx]?.id}").`,
            });
          }
        });
      }
    });

    // 3. Events: unique IDs, build lookup for schedule validation
    const eventMap = new Map<string, ScenarioEvent>();
    scenario.events.forEach((evt, index) => {
      if (eventMap.has(evt.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['events', index, 'id'],
          message: `Duplicate event id "${evt.id}".`,
        });
      }
      eventMap.set(evt.id, evt);
    });

    const checkScheduleRefs = (
      effect: Effect,
      sourcePath: (string | number)[],
      sourceTurn?: number,
    ) => {
      if (!effect.schedule) return;
      effect.schedule.forEach((sched, sIdx) => {
        const target = eventMap.get(sched.eventId);
        if (!target) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [...sourcePath, 'schedule', sIdx, 'eventId'],
            message: `Scheduled eventId "${sched.eventId}" does not exist in scenario.events.`,
          });
        } else if (target.kind !== 'scheduled') {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [...sourcePath, 'schedule', sIdx, 'eventId'],
            message: `Scheduled eventId "${sched.eventId}" must have kind "scheduled" (got "${target.kind}").`,
          });
        }
        if (
          sourceTurn !== undefined &&
          sourceTurn + sched.inTurns > scenario.decisions.length
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [...sourcePath, 'schedule', sIdx, 'inTurns'],
            message: `Scheduled event "${sched.eventId}" from turn ${sourceTurn} with inTurns=${sched.inTurns} lands after final turn ${scenario.decisions.length}.`,
          });
        }
      });
    };

    // 4. Archetypes & Tags: unique archetype IDs/tags, balancer ("tie") exists, all used & defined tags exist
    const archetypeIds = new Set<string>();
    const archetypeTags = new Set<string>();
    scenario.archetypes.forEach((arch, index) => {
      if (archetypeIds.has(arch.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['archetypes', index, 'id'],
          message: `Duplicate archetype id "${arch.id}".`,
        });
      }
      archetypeIds.add(arch.id);

      if (archetypeTags.has(arch.tag)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['archetypes', index, 'tag'],
          message: `Duplicate archetype tag "${arch.tag}".`,
        });
      }
      archetypeTags.add(arch.tag);
    });

    if (!archetypeTags.has('tie')) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['archetypes'],
        message: `Scenario archetypes must include a fallback balancer entry with tag "tie".`,
      });
    }
    for (const tag of ARCHETYPE_TAGS) {
      if (!archetypeTags.has(tag)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['archetypes'],
          message: `Scenario archetypes missing entry for tag "${tag}".`,
        });
      }
    }

    // Validate schedules and tags across decisions and events
    scenario.decisions.forEach((decision, dIdx) => {
      decision.options.forEach((option, oIdx) => {
        checkScheduleRefs(
          option.effect,
          ['decisions', dIdx, 'options', oIdx, 'effect'],
          decision.turn,
        );
        option.tags.forEach((tag, tIdx) => {
          if (!archetypeTags.has(tag)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['decisions', dIdx, 'options', oIdx, 'tags', tIdx],
              message: `Unknown archetype tag "${tag}".`,
            });
          }
        });
      });
    });

    scenario.events.forEach((evt, eIdx) => {
      if (evt.effect) {
        checkScheduleRefs(evt.effect, ['events', eIdx, 'effect']);
      }
      if (evt.outcomes) {
        evt.outcomes.forEach((outcome, outIdx) => {
          checkScheduleRefs(outcome.effect, [
            'events',
            eIdx,
            'outcomes',
            outIdx,
            'effect',
          ]);
        });
      }
      if (evt.choices) {
        evt.choices.forEach((choice, cIdx) => {
          checkScheduleRefs(choice.effect, [
            'events',
            eIdx,
            'choices',
            cIdx,
            'effect',
          ]);
          choice.tags.forEach((tag, tIdx) => {
            if (!archetypeTags.has(tag)) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['events', eIdx, 'choices', cIdx, 'tags', tIdx],
                message: `Unknown archetype tag "${tag}".`,
              });
            }
          });
        });
      }
    });

    // 5. Scoring tiers & gates
    const tierIds = new Set<string>();
    let hasNonGateTier = false;
    scenario.scoring.tiers.forEach((tier, index) => {
      if (tierIds.has(tier.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['scoring', 'tiers', index, 'id'],
          message: `Duplicate tier id "${tier.id}".`,
        });
      }
      tierIds.add(tier.id);
      if (!tier.gateOnly) {
        hasNonGateTier = true;
      }
    });
    if (!hasNonGateTier) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['scoring', 'tiers'],
        message: `Scenario must define at least one non-gateOnly outcome tier.`,
      });
    }

    scenario.scoring.gates.forEach((gate, gIdx) => {
      if (!tierIds.has(gate.tierId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['scoring', 'gates', gIdx, 'tierId'],
          message: `Scoring gate "${gate.id}" references unknown tierId "${gate.tierId}".`,
        });
      }
    });
  });
