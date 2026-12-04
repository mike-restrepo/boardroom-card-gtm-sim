import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Scenario } from '../../schema/types.js';
import { safeValidateScenario, validateScenario } from './validate.js';

export { safeValidateScenario, validateScenario };

export function loadScenarioFromFile(filePath: string): Scenario {
  const raw = readFileSync(filePath, 'utf8');
  const parsed: unknown = JSON.parse(raw);
  return validateScenario(parsed);
}

export function loadDaylineScenario(
  rootDir: string = process.cwd(),
): Scenario {
  const scenarioPath = resolve(
    rootDir,
    'content',
    'scenarios',
    'dayline-launch',
    'scenario.json',
  );
  return loadScenarioFromFile(scenarioPath);
}
