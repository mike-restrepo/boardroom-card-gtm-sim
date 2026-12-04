import type { Scenario } from '../../schema/types.js';
import { ScenarioSchema } from './schema.js';

export function validateScenario(data: unknown): Scenario {
  return ScenarioSchema.parse(data);
}

export function safeValidateScenario(data: unknown) {
  return ScenarioSchema.safeParse(data);
}
