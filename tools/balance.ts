import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  DECISION_OPTION_IDS,
  type DecisionOptionId,
  type EventChoiceId,
  type Scenario,
} from '../schema/types.js';
import { loadDaylineScenario } from '../src/content/index.js';
import {
  availableEventChoices,
  availableOptions,
  encodeRun,
  encodeRunCode,
  finalResult,
  newGame,
  reduce,
} from '../src/engine/index.js';

/**
 * 40 documented fixed 4-digit seeds (1009 + 228 * i for i = 0..39) spanning [1009, 9901].
 * Held constant across baseline and post-baseline runs for apples-to-apples comparisons.
 */
export const BALANCE_SEEDS: readonly number[] = [
  1009, 1237, 1465, 1693, 1921, 2149, 2377, 2605, 2833, 3061,
  3289, 3517, 3745, 3973, 4201, 4429, 4657, 4885, 5113, 5341,
  5569, 5797, 6025, 6253, 6481, 6709, 6937, 7165, 7393, 7621,
  7849, 8077, 8305, 8533, 8761, 8989, 9217, 9445, 9673, 9901,
] as const;

export const BALANCE_GUARDRAILS = {
  minTierShare: 0.02,
  maxTierShare: 0.6,
  minArchetypeShare: 0.03,
  minEventShare: 0.02,
  maxSiblingOptionSpreadWarn: 10,
} as const;

export interface GuardrailCheck {
  category: 'tier_min' | 'tier_max' | 'archetype_min' | 'event_min' | 'option_spread';
  severity: 'miss' | 'warn';
  passed: boolean;
  subjectId: string;
  label: string;
  observed: number;
  threshold: number;
  detail: string;
}

export interface EventStats {
  id: string;
  kind: 'scheduled' | 'random';
  title: string;
  firedCount: number;
  share: number;
  byTurn: Record<number, number>;
  outcomeCounts: Record<number, number>;
  choiceCounts: Record<EventChoiceId, number>;
}

export interface OptionStats {
  decisionId: string;
  turn: number;
  optionId: DecisionOptionId;
  label: string;
  completedCount: number;
  disabledSkipCount: number;
  meanScore: number;
  haltedCount: number;
  haltedShare: number;
  deltaFromBestSibling: number;
}

export interface PathAggregate {
  pathCode: string;
  attemptedSeeds: number;
  completedSeeds: number;
  meanScore: number;
}

export interface SampleInteractiveRun {
  seed: number;
  run: string;
  runCode: string;
  pathCode: string;
  interactiveEventIds: string[];
  score: number;
  tierId: string;
  archetypeId: string;
}

export interface BalanceReport {
  scenarioId: string;
  scenarioTitle: string;
  seeds: readonly number[];
  totalPaths: number;
  attemptedRuns: number;
  completedRuns: number;
  skippedDisabledRuns: number;
  skippedEventDisabledRuns: number;
  scoreSummary: {
    mean: number;
    median: number;
    min: number;
    max: number;
    stdDev: number;
    bestPath: PathAggregate;
    worstPath: PathAggregate;
  };
  budgetSummary: {
    meanEndingBudget: number;
    minEndingBudget: number;
    maxEndingBudget: number;
    minTurn4PreDecisionBudget: number;
    minTurn5PreDecisionBudget: number;
    modifierBuckets: {
      ge800: number;
      b200to799: number;
      lt200: number;
    };
  };
  tierStats: Array<{
    id: string;
    title: string;
    count: number;
    share: number;
  }>;
  archetypeStats: Array<{
    id: string;
    tag: string;
    title: string;
    count: number;
    share: number;
  }>;
  tagDiagnostics: {
    totalTagsCounts: Record<number, number>;
    exactQuarterMaxShareCount: number;
    strictBelowQuarterMaxShareCount: number;
  };
  eventStats: EventStats[];
  optionStats: OptionStats[];
  pivotalStats: Array<{
    decisionId: string;
    turn: number;
    title: string;
    count: number;
    share: number;
    meanImpactWhenPivotal: number;
  }>;
  guardrails: GuardrailCheck[];
  sampleInteractiveRun: SampleInteractiveRun | null;
}

/**
 * Generates all 3^N main decision sequences in deterministic lexicographic order
 * (e.g., 729 sequences from AAAAAA to CCCCCC when numTurns = 6).
 */
export function enumerateDecisionPaths(
  numTurns: number,
): DecisionOptionId[][] {
  const results: DecisionOptionId[][] = [];
  const current: DecisionOptionId[] = [];

  function backtrack(depth: number) {
    if (depth === numTurns) {
      results.push([...current]);
      return;
    }
    for (const optionId of DECISION_OPTION_IDS) {
      current.push(optionId);
      backtrack(depth + 1);
      current.pop();
    }
  }

  backtrack(0);
  return results;
}

/**
 * Deterministic interactive event A/B policy:
 * Uses bit `interactiveStepInRun` of `seedIndex` XOR `(pathIndex & 1)`.
 * Because 40 seeds = 8 * 5 (divisible by 2^3) and there are 3 `once: true` interactive events,
 * steps 0, 1, and 2 are mutually orthogonal across the 40 seeds—eliminating correlation when an
 * earlier interactive event's choice triggers a later interactive event—without touching state.rngState.
 */
export function selectInteractiveEventChoice(
  pathIndex: number,
  seedIndex: number,
  interactiveStepInRun: number,
): EventChoiceId {
  const pathParity = pathIndex & 1;
  const seedBit = (seedIndex >> interactiveStepInRun) & 1;
  return (pathParity ^ seedBit) === 0 ? 'A' : 'B';
}

export function runBalanceSuite(
  scenario: Scenario,
  seeds: readonly number[] = BALANCE_SEEDS,
): BalanceReport {
  const numTurns = scenario.decisions.length;
  const paths = enumerateDecisionPaths(numTurns);
  const attemptedRuns = paths.length * seeds.length;

  let completedRuns = 0;
  let skippedDisabledRuns = 0;
  let skippedEventDisabledRuns = 0;

  const scores: number[] = [];
  let endingBudgetSum = 0;
  let minEndingBudget = Number.POSITIVE_INFINITY;
  let maxEndingBudget = Number.NEGATIVE_INFINITY;
  let minTurn4PreDecisionBudget = Number.POSITIVE_INFINITY;
  let minTurn5PreDecisionBudget = Number.POSITIVE_INFINITY;
  const modifierBuckets = { ge800: 0, b200to799: 0, lt200: 0 };

  const tierCounts = new Map<string, number>();
  for (const tier of scenario.scoring.tiers) {
    tierCounts.set(tier.id, 0);
  }

  const archetypeCounts = new Map<string, number>();
  for (const arch of scenario.archetypes) {
    archetypeCounts.set(arch.id, 0);
  }

  const totalTagsCounts: Record<number, number> = {};
  let exactQuarterMaxShareCount = 0;
  let strictBelowQuarterMaxShareCount = 0;

  const eventTracker = new Map<
    string,
    {
      firedCount: number;
      byTurn: Record<number, number>;
      outcomeCounts: Record<number, number>;
      choiceCounts: Record<EventChoiceId, number>;
    }
  >();
  for (const evt of scenario.events) {
    const byTurn: Record<number, number> = {};
    for (let t = 1; t <= numTurns; t += 1) {
      byTurn[t] = 0;
    }
    eventTracker.set(evt.id, {
      firedCount: 0,
      byTurn,
      outcomeCounts: {},
      choiceCounts: { A: 0, B: 0 },
    });
  }

  const optionAccumulator = new Map<
    string,
    {
      decisionId: string;
      turn: number;
      optionId: DecisionOptionId;
      label: string;
      completedCount: number;
      disabledSkipCount: number;
      scoreSum: number;
      haltedCount: number;
    }
  >();
  for (const decision of scenario.decisions) {
    for (const opt of decision.options) {
      optionAccumulator.set(`${decision.turn}:${opt.id}`, {
        decisionId: decision.id,
        turn: decision.turn,
        optionId: opt.id,
        label: opt.label,
        completedCount: 0,
        disabledSkipCount: 0,
        scoreSum: 0,
        haltedCount: 0,
      });
    }
  }

  const pivotalTracker = new Map<
    string,
    { count: number; impactSum: number }
  >();
  for (const decision of scenario.decisions) {
    pivotalTracker.set(decision.id, { count: 0, impactSum: 0 });
  }

  const pathAggregates: PathAggregate[] = [];
  let sampleInteractiveRun: SampleInteractiveRun | null = null;

  for (let pathIndex = 0; pathIndex < paths.length; pathIndex += 1) {
    const pathChoices = paths[pathIndex]!;
    const pathCode = pathChoices.join('');
    let pathCompletedSeeds = 0;
    let pathScoreSum = 0;

    for (let seedIndex = 0; seedIndex < seeds.length; seedIndex += 1) {
      const seed = seeds[seedIndex]!;
      let state = newGame(scenario, seed);
      let aborted = false;
      let interactiveStepInRun = 0;
      const interactiveEventsInRun: string[] = [];

      while (state.phase !== 'complete') {
        if (state.phase === 'decision') {
          if (state.turn === 4 && state.budget < minTurn4PreDecisionBudget) {
            minTurn4PreDecisionBudget = state.budget;
          }
          if (state.turn === 5 && state.budget < minTurn5PreDecisionBudget) {
            minTurn5PreDecisionBudget = state.budget;
          }

          const targetOptionId = pathChoices[state.turn - 1]!;
          const options = availableOptions(state, scenario);
          const matching = options.find((o) => o.option.id === targetOptionId);

          if (!matching || !matching.enabled) {
            skippedDisabledRuns += 1;
            const optStat = optionAccumulator.get(
              `${state.turn}:${targetOptionId}`,
            );
            if (optStat) {
              optStat.disabledSkipCount += 1;
            }
            aborted = true;
            break;
          }

          state = reduce(
            state,
            { type: 'decide', optionId: targetOptionId },
            scenario,
          );
        } else if (state.phase === 'event') {
          const eventId = state.pendingEvent?.eventId ?? '';
          const choices = availableEventChoices(state, scenario);
          const preferredId = selectInteractiveEventChoice(
            pathIndex,
            seedIndex,
            interactiveStepInRun,
          );
          interactiveStepInRun += 1;

          const preferredEntry = choices.find(
            (c) => c.choice.id === preferredId && c.enabled,
          );
          const fallbackEntry = choices.find((c) => c.enabled);
          const chosen = preferredEntry ?? fallbackEntry;

          if (!chosen) {
            skippedEventDisabledRuns += 1;
            aborted = true;
            break;
          }

          interactiveEventsInRun.push(eventId);
          state = reduce(
            state,
            { type: 'choose_event', choiceId: chosen.choice.id },
            scenario,
          );
        }
      }

      if (aborted) {
        continue;
      }

      completedRuns += 1;
      pathCompletedSeeds += 1;

      const result = finalResult(state, scenario);
      scores.push(result.score);
      pathScoreSum += result.score;

      endingBudgetSum += state.budget;
      if (state.budget < minEndingBudget) minEndingBudget = state.budget;
      if (state.budget > maxEndingBudget) maxEndingBudget = state.budget;
      if (state.budget >= 800) {
        modifierBuckets.ge800 += 1;
      } else if (state.budget >= 200) {
        modifierBuckets.b200to799 += 1;
      } else {
        modifierBuckets.lt200 += 1;
      }

      tierCounts.set(result.tier.id, (tierCounts.get(result.tier.id) ?? 0) + 1);
      archetypeCounts.set(
        result.archetype.id,
        (archetypeCounts.get(result.archetype.id) ?? 0) + 1,
      );

      const totalTags = state.tagSequence.length;
      totalTagsCounts[totalTags] = (totalTagsCounts[totalTags] ?? 0) + 1;
      if (totalTags > 0) {
        const maxTagCount = Math.max(...Object.values(state.tagCounts));
        const maxShare = maxTagCount / totalTags;
        if (Math.abs(maxShare - 0.25) < 1e-9) {
          exactQuarterMaxShareCount += 1;
        } else if (maxShare < 0.25) {
          strictBelowQuarterMaxShareCount += 1;
        }
      }

      for (const turnRec of state.turnHistory) {
        const optStat = optionAccumulator.get(
          `${turnRec.turn}:${turnRec.optionId}`,
        );
        if (optStat) {
          optStat.completedCount += 1;
          optStat.scoreSum += result.score;
          if (result.tier.id === 'halted') {
            optStat.haltedCount += 1;
          }
        }

        for (const evtRec of turnRec.events) {
          const tracker = eventTracker.get(evtRec.eventId);
          if (tracker) {
            tracker.byTurn[turnRec.turn] =
              (tracker.byTurn[turnRec.turn] ?? 0) + 1;
            if (
              evtRec.resolution === 'outcome' &&
              evtRec.outcomeIndex !== undefined
            ) {
              tracker.outcomeCounts[evtRec.outcomeIndex] =
                (tracker.outcomeCounts[evtRec.outcomeIndex] ?? 0) + 1;
            }
            if (evtRec.resolution === 'choice' && evtRec.choiceId) {
              tracker.choiceCounts[evtRec.choiceId] += 1;
            }
          }
        }
      }

      const uniqueFired = new Set(state.firedEventIds);
      for (const eventId of uniqueFired) {
        const tracker = eventTracker.get(eventId);
        if (tracker) {
          tracker.firedCount += 1;
        }
      }

      const piv = pivotalTracker.get(result.pivotal.decisionId);
      if (piv) {
        piv.count += 1;
        piv.impactSum += result.pivotal.impact;
      }

      if (
        (!sampleInteractiveRun || sampleInteractiveRun.pathCode === 'AAAAAA') &&
        interactiveEventsInRun.length > 0 &&
        (sampleInteractiveRun === null || new Set(pathChoices).size >= 3)
      ) {
        sampleInteractiveRun = {
          seed,
          run: encodeRun(state),
          runCode: encodeRunCode(state),
          pathCode,
          interactiveEventIds: interactiveEventsInRun,
          score: result.score,
          tierId: result.tier.id,
          archetypeId: result.archetype.id,
        };
      }
    }

    pathAggregates.push({
      pathCode,
      attemptedSeeds: seeds.length,
      completedSeeds: pathCompletedSeeds,
      meanScore:
        pathCompletedSeeds > 0 ? pathScoreSum / pathCompletedSeeds : Number.NaN,
    });
  }

  const denominator = Math.max(1, completedRuns);

  const sortedScores = [...scores].sort((a, b) => a - b);
  const meanScore =
    scores.length > 0
      ? scores.reduce((acc, s) => acc + s, 0) / scores.length
      : 0;
  const medianScore =
    sortedScores.length === 0
      ? 0
      : sortedScores.length % 2 === 1
        ? sortedScores[(sortedScores.length - 1) / 2]!
        : (sortedScores[sortedScores.length / 2 - 1]! +
            sortedScores[sortedScores.length / 2]!) /
          2;
  const variance =
    scores.length > 0
      ? scores.reduce((acc, s) => acc + (s - meanScore) ** 2, 0) / scores.length
      : 0;
  const stdDev = Math.sqrt(variance);

  const validPaths = pathAggregates.filter((p) => p.completedSeeds > 0);
  const bestPath = validPaths.reduce((best, cur) =>
    cur.meanScore > best.meanScore ? cur : best,
  );
  const worstPath = validPaths.reduce((worst, cur) =>
    cur.meanScore < worst.meanScore ? cur : worst,
  );

  const tierStats = scenario.scoring.tiers.map((tier) => {
    const count = tierCounts.get(tier.id) ?? 0;
    return {
      id: tier.id,
      title: tier.title,
      count,
      share: count / denominator,
    };
  });

  const archetypeStats = scenario.archetypes.map((arch) => {
    const count = archetypeCounts.get(arch.id) ?? 0;
    return {
      id: arch.id,
      tag: arch.tag,
      title: arch.title,
      count,
      share: count / denominator,
    };
  });

  const eventStats: EventStats[] = scenario.events.map((evt) => {
    const tracker = eventTracker.get(evt.id)!;
    return {
      id: evt.id,
      kind: evt.kind,
      title: evt.title,
      firedCount: tracker.firedCount,
      share: tracker.firedCount / denominator,
      byTurn: tracker.byTurn,
      outcomeCounts: tracker.outcomeCounts,
      choiceCounts: tracker.choiceCounts,
    };
  });

  const optionStats: OptionStats[] = [];
  for (const decision of scenario.decisions) {
    const rawSiblings = decision.options.map((opt) => {
      const acc = optionAccumulator.get(`${decision.turn}:${opt.id}`)!;
      const mean =
        acc.completedCount > 0 ? acc.scoreSum / acc.completedCount : 0;
      return { acc, mean };
    });
    const bestSiblingMean = Math.max(...rawSiblings.map((s) => s.mean));
    for (const { acc, mean } of rawSiblings) {
      optionStats.push({
        decisionId: acc.decisionId,
        turn: acc.turn,
        optionId: acc.optionId,
        label: acc.label,
        completedCount: acc.completedCount,
        disabledSkipCount: acc.disabledSkipCount,
        meanScore: mean,
        haltedCount: acc.haltedCount,
        haltedShare:
          acc.completedCount > 0 ? acc.haltedCount / acc.completedCount : 0,
        deltaFromBestSibling: mean - bestSiblingMean,
      });
    }
  }

  const pivotalStats = scenario.decisions.map((decision) => {
    const piv = pivotalTracker.get(decision.id)!;
    return {
      decisionId: decision.id,
      turn: decision.turn,
      title: decision.title,
      count: piv.count,
      share: piv.count / denominator,
      meanImpactWhenPivotal: piv.count > 0 ? piv.impactSum / piv.count : 0,
    };
  });

  const guardrails: GuardrailCheck[] = [];

  for (const tier of tierStats) {
    const minPass = tier.share >= BALANCE_GUARDRAILS.minTierShare;
    guardrails.push({
      category: 'tier_min',
      severity: 'miss',
      passed: minPass,
      subjectId: tier.id,
      label: `Outcome "${tier.title}" >= 2.0%`,
      observed: tier.share,
      threshold: BALANCE_GUARDRAILS.minTierShare,
      detail: `${(tier.share * 100).toFixed(2)}% (${tier.count}/${completedRuns})`,
    });

    const maxPass = tier.share <= BALANCE_GUARDRAILS.maxTierShare;
    guardrails.push({
      category: 'tier_max',
      severity: 'miss',
      passed: maxPass,
      subjectId: tier.id,
      label: `Outcome "${tier.title}" <= 60.0%`,
      observed: tier.share,
      threshold: BALANCE_GUARDRAILS.maxTierShare,
      detail: `${(tier.share * 100).toFixed(2)}% (${tier.count}/${completedRuns})`,
    });
  }

  for (const arch of archetypeStats) {
    const passed = arch.share >= BALANCE_GUARDRAILS.minArchetypeShare;
    guardrails.push({
      category: 'archetype_min',
      severity: 'miss',
      passed,
      subjectId: arch.id,
      label: `Archetype "${arch.title}" >= 3.0%`,
      observed: arch.share,
      threshold: BALANCE_GUARDRAILS.minArchetypeShare,
      detail: `${(arch.share * 100).toFixed(2)}% (${arch.count}/${completedRuns})`,
    });
  }

  for (const evt of eventStats) {
    const passed = evt.share >= BALANCE_GUARDRAILS.minEventShare;
    guardrails.push({
      category: 'event_min',
      severity: 'miss',
      passed,
      subjectId: evt.id,
      label: `Event "${evt.id}" >= 2.0%`,
      observed: evt.share,
      threshold: BALANCE_GUARDRAILS.minEventShare,
      detail: `${(evt.share * 100).toFixed(2)}% (${evt.firedCount}/${completedRuns})`,
    });
  }

  for (const opt of optionStats) {
    const deficit = -opt.deltaFromBestSibling;
    const passed = deficit <= BALANCE_GUARDRAILS.maxSiblingOptionSpreadWarn;
    guardrails.push({
      category: 'option_spread',
      severity: 'warn',
      passed,
      subjectId: `T${opt.turn}:${opt.optionId}`,
      label: `T${opt.turn} ${opt.optionId} ("${opt.label}") within 10.0 pts of best sibling`,
      observed: deficit,
      threshold: BALANCE_GUARDRAILS.maxSiblingOptionSpreadWarn,
      detail: `avg ${opt.meanScore.toFixed(2)} (${opt.deltaFromBestSibling >= 0 ? '+' : ''}${opt.deltaFromBestSibling.toFixed(2)} vs best sibling)`,
    });
  }

  return {
    scenarioId: scenario.id,
    scenarioTitle: scenario.title,
    seeds,
    totalPaths: paths.length,
    attemptedRuns,
    completedRuns,
    skippedDisabledRuns,
    skippedEventDisabledRuns,
    scoreSummary: {
      mean: meanScore,
      median: medianScore,
      min: sortedScores[0] ?? 0,
      max: sortedScores[sortedScores.length - 1] ?? 0,
      stdDev,
      bestPath,
      worstPath,
    },
    budgetSummary: {
      meanEndingBudget: completedRuns > 0 ? endingBudgetSum / completedRuns : 0,
      minEndingBudget: Number.isFinite(minEndingBudget) ? minEndingBudget : 0,
      maxEndingBudget: Number.isFinite(maxEndingBudget) ? maxEndingBudget : 0,
      minTurn4PreDecisionBudget: Number.isFinite(minTurn4PreDecisionBudget)
        ? minTurn4PreDecisionBudget
        : 0,
      minTurn5PreDecisionBudget: Number.isFinite(minTurn5PreDecisionBudget)
        ? minTurn5PreDecisionBudget
        : 0,
      modifierBuckets,
    },
    tierStats,
    archetypeStats,
    tagDiagnostics: {
      totalTagsCounts,
      exactQuarterMaxShareCount,
      strictBelowQuarterMaxShareCount,
    },
    eventStats,
    optionStats,
    pivotalStats,
    guardrails,
    sampleInteractiveRun,
  };
}

function pct(share: number): string {
  return `${(share * 100).toFixed(2)}%`;
}

export function formatBalanceReport(report: BalanceReport): string {
  const lines: string[] = [];

  lines.push('========================================================================');
  lines.push(`BOARDROOM BALANCE REPORT — ${report.scenarioTitle} (${report.scenarioId})`);
  lines.push('========================================================================');
  lines.push('');
  lines.push('RUNNER POLICY');
  lines.push(`- Main decision paths : ${report.totalPaths} (3^6 lexicographic: AAAAAA .. CCCCCC)`);
  lines.push(`- Fixed seeds (${report.seeds.length})    : [${report.seeds.join(', ')}]`);
  lines.push(
    '- Unavailable options : Checked via availableOptions(state, scenario); if the prescribed',
  );
  lines.push(
    '                        option has enabled=false, that (path, seed) run is skipped/aborted',
  );
  lines.push(
    '                        rather than substituting a sibling option.',
  );
  lines.push(
    '- Interactive events  : Bit-orthogonal parity ((pathIndex & 1) ^ ((seedIndex >> eventStep) & 1))',
  );
  lines.push(
    '                        -> 0 = "A", 1 = "B" (orthogonal across up to 3 interactive events over 40 seeds).',
  );
  lines.push(`- Attempted runs      : ${report.attemptedRuns}`);
  lines.push(`- Skipped (disabled)  : ${report.skippedDisabledRuns} decision-disabled, ${report.skippedEventDisabledRuns} event-disabled`);
  lines.push(`- Completed runs      : ${report.completedRuns} (denominator for all percentages below)`);
  lines.push('');

  lines.push('SCORE & BUDGET SUMMARY');
  lines.push(
    `- Score  : mean ${report.scoreSummary.mean.toFixed(2)} | median ${report.scoreSummary.median.toFixed(2)} | std ${report.scoreSummary.stdDev.toFixed(2)} | min ${report.scoreSummary.min.toFixed(2)} | max ${report.scoreSummary.max.toFixed(2)}`,
  );
  lines.push(
    `- Paths  : best ${report.scoreSummary.bestPath.pathCode} (avg ${report.scoreSummary.bestPath.meanScore.toFixed(2)}) | worst ${report.scoreSummary.worstPath.pathCode} (avg ${report.scoreSummary.worstPath.meanScore.toFixed(2)})`,
  );
  lines.push(
    `- Budget : mean $${report.budgetSummary.meanEndingBudget.toFixed(0)}K | min $${report.budgetSummary.minEndingBudget}K | max $${report.budgetSummary.maxEndingBudget}K | min pre-T4 $${report.budgetSummary.minTurn4PreDecisionBudget}K | min pre-T5 $${report.budgetSummary.minTurn5PreDecisionBudget}K`,
  );
  lines.push(
    `- Bonus  : >=$800K (+5): ${report.budgetSummary.modifierBuckets.ge800} (${pct(report.budgetSummary.modifierBuckets.ge800 / Math.max(1, report.completedRuns))}) | $200K-$799K (0): ${report.budgetSummary.modifierBuckets.b200to799} (${pct(report.budgetSummary.modifierBuckets.b200to799 / Math.max(1, report.completedRuns))}) | <$200K (-8): ${report.budgetSummary.modifierBuckets.lt200} (${pct(report.budgetSummary.modifierBuckets.lt200 / Math.max(1, report.completedRuns))})`,
  );
  lines.push('');

  lines.push('OUTCOME TIER DISTRIBUTION (Guardrail: 2.0% <= share <= 60.0%)');
  for (const tier of report.tierStats) {
    const status =
      tier.share < BALANCE_GUARDRAILS.minTierShare ||
      tier.share > BALANCE_GUARDRAILS.maxTierShare
        ? 'MISS'
        : 'OK';
    lines.push(
      `  [${status.padEnd(4)}] ${tier.title.padEnd(18)} (${tier.id.padEnd(8)}): ${String(tier.count).padStart(6)} / ${report.completedRuns}  (${pct(tier.share).padStart(6)})`,
    );
  }
  lines.push('');

  lines.push('ARCHETYPE DISTRIBUTION (Guardrail: share >= 3.0%)');
  for (const arch of report.archetypeStats) {
    const status =
      arch.share < BALANCE_GUARDRAILS.minArchetypeShare ? 'MISS' : 'OK';
    lines.push(
      `  [${status.padEnd(4)}] ${arch.title.padEnd(18)} (${arch.tag.padEnd(9)}): ${String(arch.count).padStart(6)} / ${report.completedRuns}  (${pct(arch.share).padStart(6)})`,
    );
  }
  lines.push(
    `  Tag diagnostics: maxShare < 25%: ${report.tagDiagnostics.strictBelowQuarterMaxShareCount} (${pct(report.tagDiagnostics.strictBelowQuarterMaxShareCount / Math.max(1, report.completedRuns))}) | maxShare == 25% (e.g. 2/8): ${report.tagDiagnostics.exactQuarterMaxShareCount} (${pct(report.tagDiagnostics.exactQuarterMaxShareCount / Math.max(1, report.completedRuns))})`,
  );
  lines.push(
    `  Tag count dist : ${Object.entries(report.tagDiagnostics.totalTagsCounts)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([n, c]) => `${n} tags=${c}`)
      .join(', ')}`,
  );
  lines.push('');

  lines.push('EVENT FREQUENCIES (Guardrail: share >= 2.0%)');
  for (const evt of report.eventStats) {
    const status = evt.share < BALANCE_GUARDRAILS.minEventShare ? 'MISS' : 'OK';
    const turnBreakdown = Object.entries(evt.byTurn)
      .filter(([, c]) => c > 0)
      .map(([t, c]) => `T${t}:${c}`)
      .join(' ');
    const outcomeKeys = Object.keys(evt.outcomeCounts);
    const extraDetail =
      outcomeKeys.length > 0
        ? ` | outcomes [${outcomeKeys
            .sort((a, b) => Number(a) - Number(b))
            .map((k) => `#${k}:${evt.outcomeCounts[Number(k)]}`)
            .join(', ')}]`
        : evt.choiceCounts.A + evt.choiceCounts.B > 0
          ? ` | choices [A:${evt.choiceCounts.A}, B:${evt.choiceCounts.B}]`
          : '';
    lines.push(
      `  [${status.padEnd(4)}] ${evt.id.padEnd(20)} (${evt.kind.padEnd(9)}): ${String(evt.firedCount).padStart(6)} / ${report.completedRuns}  (${pct(evt.share).padStart(6)})  [${turnBreakdown || 'none'}]${extraDetail}`,
    );
  }
  lines.push('');

  lines.push('DECISION OPTION PERFORMANCE (Warn if > 10.0 pts below best sibling)');
  for (const opt of report.optionStats) {
    const warn =
      -opt.deltaFromBestSibling > BALANCE_GUARDRAILS.maxSiblingOptionSpreadWarn
        ? 'WARN'
        : 'OK';
    lines.push(
      `  [${warn.padEnd(4)}] T${opt.turn} ${opt.optionId} ${opt.label.padEnd(34)} | n=${String(opt.completedCount).padStart(5)} (skip=${opt.disabledSkipCount}) | avg=${opt.meanScore.toFixed(2)} (${opt.deltaFromBestSibling >= 0 ? '+' : ''}${opt.deltaFromBestSibling.toFixed(2)}) | Hold=${pct(opt.haltedShare).padStart(6)}`,
    );
  }
  lines.push('');

  lines.push('PIVOTAL DECISION ATTRIBUTION');
  for (const piv of report.pivotalStats) {
    lines.push(
      `  T${piv.turn} ${piv.decisionId.padEnd(15)} (${piv.title.padEnd(24)}): ${String(piv.count).padStart(6)} (${pct(piv.share).padStart(6)}) | mean signed impact when pivotal: ${piv.meanImpactWhenPivotal >= 0 ? '+' : ''}${piv.meanImpactWhenPivotal.toFixed(2)}`,
    );
  }
  lines.push('');

  if (report.sampleInteractiveRun) {
    const s = report.sampleInteractiveRun;
    lines.push('SAMPLE INTERACTIVE-EVENT REPLAY');
    lines.push(
      `  runCode=${s.runCode} (path=${s.pathCode}, interactiveEvents=[${s.interactiveEventIds.join(', ')}], score=${s.score.toFixed(2)}, tier=${s.tierId}, archetype=${s.archetypeId})`,
    );
    lines.push('');
  }

  const misses = report.guardrails.filter(
    (g) => !g.passed && g.severity === 'miss',
  );
  const warnings = report.guardrails.filter(
    (g) => !g.passed && g.severity === 'warn',
  );

  lines.push('GUARDRAIL SUMMARY');
  if (misses.length === 0 && warnings.length === 0) {
    lines.push('  All target guardrails passed with zero misses and zero warnings.');
  } else {
    lines.push(`  Target misses : ${misses.length}`);
    for (const m of misses) {
      lines.push(`    - [MISS] ${m.label} -> ${m.detail}`);
    }
    lines.push(`  Option warnings: ${warnings.length}`);
    for (const w of warnings) {
      lines.push(`    - [WARN] ${w.label} -> ${w.detail}`);
    }
  }
  lines.push('========================================================================');

  return lines.join('\n');
}

function main() {
  const strict = process.argv.includes('--strict');
  const jsonMode = process.argv.includes('--json');
  const scenario = loadDaylineScenario();
  const report = runBalanceSuite(scenario, BALANCE_SEEDS);

  if (jsonMode) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(formatBalanceReport(report));
  }

  if (strict) {
    const hasMiss = report.guardrails.some(
      (g) => !g.passed && g.severity === 'miss',
    );
    if (hasMiss) {
      process.exitCode = 1;
    }
  }
}

const isDirectExecution =
  process.argv[1] !== undefined &&
  pathToFileURL(resolve(process.argv[1])).href.toLowerCase() ===
    import.meta.url.toLowerCase();

if (isDirectExecution) {
  main();
}
