import { describe, expect, it } from 'vitest';
import type { Scenario } from '../schema/types.js';
import { loadDaylineScenario } from '../src/content/index.js';
import { replay } from '../src/engine/index.js';
import {
  BALANCE_SEEDS,
  enumerateDecisionPaths,
  runBalanceSuite,
} from '../tools/balance.js';

describe('Balance runner — coverage, policy, and reproducibility', () => {
  const scenario = loadDaylineScenario();

  it('covers all 729 main decision paths across the 40 documented fixed seeds reproducibly', () => {
    expect(BALANCE_SEEDS).toHaveLength(40);
    expect(new Set(BALANCE_SEEDS).size).toBe(40);

    const paths = enumerateDecisionPaths(6);
    expect(paths).toHaveLength(729);
    expect(paths[0]?.join('')).toBe('AAAAAA');
    expect(paths[728]?.join('')).toBe('CCCCCC');

    const report1 = runBalanceSuite(scenario, BALANCE_SEEDS);
    const report2 = runBalanceSuite(scenario, BALANCE_SEEDS);

    expect(report1).toEqual(report2);
    expect(report1.attemptedRuns).toBe(729 * 40);
    expect(
      report1.completedRuns +
        report1.skippedDisabledRuns +
        report1.skippedEventDisabledRuns,
    ).toBe(report1.attemptedRuns);

    const tierSum = report1.tierStats.reduce((acc, t) => acc + t.count, 0);
    expect(tierSum).toBe(report1.completedRuns);

    const archSum = report1.archetypeStats.reduce((acc, a) => acc + a.count, 0);
    expect(archSum).toBe(report1.completedRuns);

    // Sample interactive run emitted by the balance runner must round-trip cleanly
    expect(report1.sampleInteractiveRun).not.toBeNull();
    const sample = report1.sampleInteractiveRun!;
    const replayed = replay(scenario, sample.seed, sample.run);
    expect(replayed.phase).toBe('complete');
  });

  it('skips infeasible paths cleanly when requires-disabled options are encountered and uses completedRuns as denominator', () => {
    const tightBudgetScenario = JSON.parse(
      JSON.stringify(scenario),
    ) as Scenario;
    tightBudgetScenario.start.budget = 400; // Disables Turn 4 Option A (requires >= 500) unless CEO funding (+300) fires first

    const report = runBalanceSuite(tightBudgetScenario, BALANCE_SEEDS.slice(0, 4));
    expect(report.attemptedRuns).toBe(729 * 4);
    expect(report.skippedDisabledRuns).toBeGreaterThan(0);
    expect(report.completedRuns).toBe(
      report.attemptedRuns - report.skippedDisabledRuns,
    );

    const tierShareSum = report.tierStats.reduce((acc, t) => acc + t.share, 0);
    expect(tierShareSum).toBeCloseTo(1, 6);
  });
});
