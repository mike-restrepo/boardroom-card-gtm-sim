import type { GameState, Scenario } from '../../schema/types.js';
import { replay } from '../engine/replay.js';
import { parseSeedFromSearch } from './format.js';

export type ReplayErrorKind = 'malformed' | 'incomplete' | 'impossible';

export interface ReplayError {
  kind: ReplayErrorKind;
  title: string;
  message: string;
  seed: number | null;
  rawInput: string;
}

export type ReplayValidationResult =
  | {
      ok: true;
      seed: number;
      run: string;
      runCode: string;
      finalState: GameState;
    }
  | ({ ok: false } & ReplayError);

export type InitialUrlResolution =
  | { mode: 'fresh'; seedFromUrl: number | null }
  | {
      mode: 'replay';
      seed: number;
      run: string;
      runCode: string;
      finalState: GameState;
    }
  | { mode: 'replay_error'; error: ReplayError };

function parseStrictSeed(raw: string | null): number | null {
  if (!raw) {
    return null;
  }
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    return null;
  }
  return parsed;
}

function parseReplaySearchParams(
  params: URLSearchParams,
  rawInput: string,
):
  | { ok: true; seed: number; run: string }
  | ({ ok: false } & ReplayError) {
  const rawSeed = params.get('seed');
  const rawRun = params.get('run');
  const seed = parseStrictSeed(rawSeed);

  if (seed === null) {
    return {
      ok: false,
      kind: 'malformed',
      title: 'Malformed replay link',
      message:
        'This replay link is missing a valid numeric seed (for example, ?seed=1237&run=BABBAAC).',
      seed: null,
      rawInput,
    };
  }

  const trimmedRun = (rawRun ?? '').trim().toUpperCase();
  if (!trimmedRun) {
    return {
      ok: false,
      kind: 'malformed',
      title: 'Malformed replay link',
      message:
        'This replay link has an empty run code. Enter a full code like 1237-BABBAAC or start a fresh run with this seed.',
      seed,
      rawInput,
    };
  }

  if (!/^[A-C]+$/.test(trimmedRun)) {
    return {
      ok: false,
      kind: 'malformed',
      title: 'Malformed replay code',
      message:
        'Replay choices can only contain letters A, B, or C (for example, 1237-BABBAAC).',
      seed,
      rawInput,
    };
  }

  return { ok: true, seed, run: trimmedRun };
}

export function parseReplayInput(
  rawInput: string,
): { ok: true; seed: number; run: string } | ({ ok: false } & ReplayError) {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      ok: false,
      kind: 'malformed',
      title: 'Malformed replay code',
      message:
        'Enter a run code like 1237-BABBAAC or paste a replay link containing ?seed=…&run=….',
      seed: null,
      rawInput,
    };
  }

  if (trimmed.includes('seed=') || trimmed.includes('run=') || trimmed.includes('://')) {
    try {
      let params: URLSearchParams;
      if (trimmed.includes('://')) {
        params = new URL(trimmed).searchParams;
      } else {
        const withoutHash = trimmed.split('#', 1)[0] ?? '';
        const search = withoutHash.startsWith('?')
          ? withoutHash
          : withoutHash.includes('?')
            ? withoutHash.slice(withoutHash.indexOf('?'))
            : `?${withoutHash}`;
        params = new URLSearchParams(search);
      }
      if (params.has('seed') || params.has('run')) {
        return parseReplaySearchParams(params, rawInput);
      }
    } catch {
      // Fall through to standard malformed handling.
    }
  }

  const dashIndex = trimmed.indexOf('-');
  if (dashIndex === -1) {
    return {
      ok: false,
      kind: 'malformed',
      title: 'Malformed replay code',
      message:
        'Expected "<seed>-<choices>" (for example, 1237-BABBAAC) or a ?seed=…&run=… replay link.',
      seed: null,
      rawInput,
    };
  }

  const seedPart = trimmed.slice(0, dashIndex).trim();
  const runPart = trimmed.slice(dashIndex + 1).trim().toUpperCase();
  const seed = parseStrictSeed(seedPart);

  if (seed === null) {
    return {
      ok: false,
      kind: 'malformed',
      title: 'Malformed replay code',
      message:
        'The seed before the hyphen must be a non-negative whole number (for example, 1237-BABBAAC).',
      seed: null,
      rawInput,
    };
  }

  if (!runPart || !/^[A-C]+$/.test(runPart)) {
    return {
      ok: false,
      kind: 'malformed',
      title: 'Malformed replay code',
      message:
        'Choices after the hyphen must use letters A, B, or C (for example, 1237-BABBAAC).',
      seed,
      rawInput,
    };
  }

  return { ok: true, seed, run: runPart };
}

export function validateReplay(
  scenario: Scenario,
  seed: number,
  run: string,
  rawInput = `${seed}-${run}`,
): ReplayValidationResult {
  if (!Number.isSafeInteger(seed) || seed < 0) {
    return {
      ok: false,
      kind: 'malformed',
      title: 'Malformed replay code',
      message: 'Seed must be a non-negative whole number.',
      seed: null,
      rawInput,
    };
  }

  const normalizedRun = run.trim().toUpperCase();
  if (!normalizedRun || !/^[A-C]+$/.test(normalizedRun)) {
    return {
      ok: false,
      kind: 'malformed',
      title: 'Malformed replay code',
      message: 'Replay choices can only contain letters A, B, or C.',
      seed,
      rawInput,
    };
  }

  let finalState: GameState;
  try {
    finalState = replay(scenario, seed, normalizedRun);
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Replay sequence could not be replayed.';
    return {
      ok: false,
      kind: 'impossible',
      title: 'Impossible replay code',
      message: `This choice sequence cannot happen for seed #${seed}: ${detail}`,
      seed,
      rawInput,
    };
  }

  if (finalState.phase !== 'complete') {
    const waitingOn =
      finalState.phase === 'event'
        ? `the Turn ${finalState.turn} event response`
        : `the Turn ${finalState.turn} decision`;
    return {
      ok: false,
      kind: 'incomplete',
      title: 'Incomplete replay code',
      message: `This code only covers ${normalizedRun.length} ${normalizedRun.length === 1 ? 'call' : 'calls'} and stops at ${waitingOn} before Launch Day.`,
      seed,
      rawInput,
    };
  }

  return {
    ok: true,
    seed,
    run: normalizedRun,
    runCode: `${seed}-${normalizedRun}`,
    finalState,
  };
}

export function validateReplayFromInput(
  scenario: Scenario,
  rawInput: string,
): ReplayValidationResult {
  const parsed = parseReplayInput(rawInput);
  if (!parsed.ok) {
    return parsed;
  }
  return validateReplay(scenario, parsed.seed, parsed.run, rawInput);
}

export function parseInitialUrl(
  search: string,
  scenario: Scenario,
): InitialUrlResolution {
  const cleanSearch = search.split('#', 1)[0] ?? '';
  const params = new URLSearchParams(cleanSearch);
  if (!params.has('run')) {
    return {
      mode: 'fresh',
      seedFromUrl: parseSeedFromSearch(cleanSearch),
    };
  }

  const parsed = parseReplaySearchParams(params, search);
  if (!parsed.ok) {
    return { mode: 'replay_error', error: parsed };
  }

  const validation = validateReplay(scenario, parsed.seed, parsed.run, search);
  if (!validation.ok) {
    return { mode: 'replay_error', error: validation };
  }

  return {
    mode: 'replay',
    seed: validation.seed,
    run: validation.run,
    runCode: validation.runCode,
    finalState: validation.finalState,
  };
}

export function resolveSyncedUrl(
  currentHref: string,
  params: { seed: number; run?: string } | null,
): string | null {
  const url = new URL(currentHref);
  const currentRelative = `${url.pathname}${url.search}${url.hash}`;

  if (!params) {
    url.searchParams.delete('seed');
    url.searchParams.delete('run');
  } else {
    url.searchParams.set('seed', String(params.seed));
    if (params.run) {
      url.searchParams.set('run', params.run);
    } else {
      url.searchParams.delete('run');
    }
  }

  url.hash = '';
  const nextRelative = `${url.pathname}${url.search}`;
  return nextRelative === currentRelative ? null : nextRelative;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard ||
    typeof navigator.clipboard.writeText !== 'function'
  ) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
