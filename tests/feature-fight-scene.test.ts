import { describe, expect, it } from 'vitest';
import { loadBundledDaylineScenario } from '../src/content/browser.js';
import {
  getEarlyPayProofStatusText,
  getFeatureFightDecisionExpression,
  getFeatureFightResultExpression,
  isEarlyPayCrossedOut,
  orderStakeholdersBySeat,
} from '../src/ui/scenes/featureFight.js';

describe('Turn 1 Feature Fight scene helpers', () => {
  const scenario = loadBundledDaylineScenario();

  it('orders stakeholders left-to-right from the player seat: Dana, Marcus, Elena, Priya', () => {
    const ordered = orderStakeholdersBySeat(scenario.stakeholders);
    expect(ordered.map((s) => s.id)).toEqual(['cfo', 'eng', 'sales', 'risk']);
    expect(ordered.map((s) => s.name)).toEqual([
      'Dana Okafor',
      'Marcus Bell',
      'Elena Cruz',
      'Priya Raman',
    ]);
  });

  it('crosses out the Early Pay proof only for Turn 1 Option B', () => {
    expect(isEarlyPayCrossedOut('scope', 'B')).toBe(true);
    expect(isEarlyPayCrossedOut('scope', 'A')).toBe(false);
    expect(isEarlyPayCrossedOut('scope', 'C')).toBe(false);
    expect(isEarlyPayCrossedOut('credit_lines', 'B')).toBe(false);
  });

  it('maps decision and result executive expressions to trust shifts', () => {
    expect(getFeatureFightDecisionExpression('sales')).toBe('receptive');
    expect(getFeatureFightDecisionExpression('eng')).toBe('guarded');
    expect(getFeatureFightDecisionExpression('cfo')).toBe('guarded');
    expect(getFeatureFightDecisionExpression('risk')).toBe('guarded');

    // Option B: Marcus relaxes (+10), Priya approves (+5), Dana stays on budget (0), Elena frustrates (-10)
    expect(getFeatureFightResultExpression('eng', 10, 'B')).toBe('receptive');
    expect(getFeatureFightResultExpression('risk', 5, 'B')).toBe('receptive');
    expect(getFeatureFightResultExpression('cfo', 0, 'B')).toBe('receptive');
    expect(getFeatureFightResultExpression('sales', -10, 'B')).toBe('guarded');

    // Option A: Elena receptive (+10), Marcus guarded (-10), Dana & Priya guarded
    expect(getFeatureFightResultExpression('sales', 10, 'A')).toBe('receptive');
    expect(getFeatureFightResultExpression('eng', -10, 'A')).toBe('guarded');
    expect(getFeatureFightResultExpression('cfo', 0, 'A')).toBe('guarded');

    // Option C: Dana guarded (-15), Marcus & Elena receptive
    expect(getFeatureFightResultExpression('cfo', -15, 'C')).toBe('guarded');
    expect(getFeatureFightResultExpression('eng', 5, 'C')).toBe('receptive');
    expect(getFeatureFightResultExpression('sales', 8, 'C')).toBe('receptive');
  });

  it('provides explicit live text for A, B, and C Early Pay proof outcomes', () => {
    expect(getEarlyPayProofStatusText('B')).toMatch(/crossed off|fast-follow/i);
    expect(getEarlyPayProofStatusText('A')).toMatch(/stays on/i);
    expect(getEarlyPayProofStatusText('C')).toMatch(/stays on/i);
  });
});
