import rawDaylineScenario from '../../content/scenarios/dayline-launch/scenario.json';
import type { Scenario } from '../../schema/types.js';
import { safeValidateScenario, validateScenario } from './validate.js';

let cachedDaylineScenario: Scenario | null = null;

/**
 * Loads and validates the bundled Dayline Launch scenario without Node.js
 * filesystem APIs, for use in browser bundles.
 */
export function loadBundledDaylineScenario(): Scenario {
  if (!cachedDaylineScenario) {
    cachedDaylineScenario = validateScenario(rawDaylineScenario);
  }
  return cachedDaylineScenario;
}

export { safeValidateScenario, validateScenario };
