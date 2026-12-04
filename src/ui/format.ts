import {
  METRIC_KEYS,
  type FinalResult,
  type GameState,
  type MetricKey,
  type Scenario,
  type Stakeholder,
  type StateDelta,
} from '../../schema/types.js';
import { getBandLabel, roundScore } from '../engine/scoring.js';
import type { PlaySession } from './session.js';

export interface SessionTimeLabels {
  statusTimeLabel: string;
  eventTimeLabel: string;
}

export interface ChangeArrows {
  symbol: '↑' | '↑↑' | '↓' | '↓↓';
  label: string;
  direction: 'up' | 'down';
  magnitude: 1 | 2;
}

export interface DeltaDisplayItem {
  key: string;
  label: string;
  display: string;
  ariaLabel: string;
  tone: 'positive' | 'negative' | 'neutral';
}

const METRIC_LABELS: Record<MetricKey, string> = {
  readiness: 'Readiness',
  demand: 'Demand',
  morale: 'Morale',
  risk: 'Risk',
};

export function formatBudget(budgetK: number): string {
  const roundedK = Math.round(budgetK);
  if (roundedK === 0) {
    return '$0';
  }
  const sign = roundedK < 0 ? '-' : '';
  const absK = Math.abs(roundedK);
  if (absK >= 1000) {
    const wholeM = Math.floor(absK / 1000);
    const remK = absK % 1000;
    if (remK === 0) {
      return `${sign}$${wholeM}M`;
    }
    const decimalPart = String(remK).padStart(3, '0').replace(/0+$/, '');
    return `${sign}$${wholeM}.${decimalPart}M`;
  }
  return `${sign}$${absK}K`;
}

export function formatBudgetDelta(deltaK: number): string {
  const roundedK = Math.round(deltaK);
  if (roundedK === 0) {
    return '$0';
  }
  const absFormatted = formatBudget(Math.abs(roundedK));
  return roundedK > 0 ? `+${absFormatted}` : `-${absFormatted}`;
}

export function formatChangeArrows(delta: number): ChangeArrows | null {
  if (delta === 0) {
    return null;
  }
  const abs = Math.abs(delta);
  const magnitude: 1 | 2 = abs >= 8 ? 2 : 1;
  const direction: 'up' | 'down' = delta > 0 ? 'up' : 'down';
  const symbol =
    direction === 'up'
      ? magnitude === 2
        ? '↑↑'
        : '↑'
      : magnitude === 2
        ? '↓↓'
        : '↓';
  const adverb = magnitude === 2 ? 'sharply' : 'slightly';
  return {
    symbol,
    label: `${direction} ${adverb}`,
    direction,
    magnitude,
  };
}

export function formatDeltaItems(
  delta: StateDelta,
  scenario: Scenario,
): DeltaDisplayItem[] {
  const items: DeltaDisplayItem[] = [];

  if (delta.budget !== 0) {
    const verb = delta.budget > 0 ? 'increased by' : 'decreased by';
    const fullDollars = Math.round(Math.abs(delta.budget) * 1000).toLocaleString(
      'en-US',
    );
    items.push({
      key: 'budget',
      label: 'Budget',
      display: formatBudgetDelta(delta.budget),
      ariaLabel: `Budget ${verb} $${fullDollars}`,
      tone: delta.budget > 0 ? 'positive' : 'negative',
    });
  }

  for (const key of METRIC_KEYS) {
    const value = delta.metrics[key];
    const arrows = formatChangeArrows(value);
    if (!arrows) {
      continue;
    }
    const label = METRIC_LABELS[key];
    const isFavorable = key === 'risk' ? value < 0 : value > 0;
    items.push({
      key: `metric-${key}`,
      label,
      display: arrows.symbol,
      ariaLabel: `${label} ${arrows.label}`,
      tone: isFavorable ? 'positive' : 'negative',
    });
  }

  for (const stakeholder of scenario.stakeholders) {
    const value = delta.trust[stakeholder.id];
    const arrows = formatChangeArrows(value);
    if (!arrows) {
      continue;
    }
    items.push({
      key: `trust-${stakeholder.id}`,
      label: `${stakeholder.name} trust`,
      display: arrows.symbol,
      ariaLabel: `${stakeholder.name} trust ${arrows.label}`,
      tone: value > 0 ? 'positive' : 'negative',
    });
  }

  return items;
}

export function getMetricBandLabel(
  scenario: Scenario,
  key: MetricKey,
  value: number,
): string {
  const bands = key === 'risk' ? scenario.displayBands.risk : scenario.displayBands.good;
  return getBandLabel(bands, value);
}

export function getStakeholderMoodLabel(
  scenario: Scenario,
  trust: number,
): string {
  return getBandLabel(scenario.displayBands.trust, trust);
}

export function getStakeholderEpilogue(
  stakeholder: Stakeholder,
  trust: number,
): string {
  if (trust < 45) {
    return stakeholder.epilogue.low;
  }
  if (trust >= 70) {
    return stakeholder.epilogue.high;
  }
  return stakeholder.epilogue.mid;
}

function crossesTierCutoff(
  raw: number,
  displayed: number,
  cutoffs: readonly number[],
): boolean {
  return cutoffs.some(
    (cutoff) =>
      (raw < cutoff && displayed >= cutoff) ||
      (raw >= cutoff && displayed < cutoff),
  );
}

export function formatScoreValue(score: number, scenario?: Scenario): string {
  const cutoffs = scenario
    ? scenario.scoring.tiers
        .filter((t) => !t.gateOnly && t.minScore > 0)
        .map((t) => t.minScore)
    : [];

  for (let decimals = 1; decimals <= 6; decimals += 1) {
    const factor = 10 ** decimals;
    const rounded = Math.round(roundScore(score * factor)) / factor;
    if (!crossesTierCutoff(score, rounded, cutoffs)) {
      return Number.isInteger(rounded)
        ? String(rounded)
        : rounded.toFixed(decimals).replace(/\.?0+$/, '');
    }
  }

  return String(roundScore(score));
}

function capitalize(text: string): string {
  if (!text) {
    return text;
  }
  return text[0]!.toUpperCase() + text.slice(1);
}

function joinNaturalList(items: readonly string[]): string {
  if (items.length === 0) {
    return '';
  }
  if (items.length === 1) {
    return items[0]!;
  }
  if (items.length === 2) {
    return `${items[0]} and ${items[1]}`;
  }
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

function describeSolidStabilizers(
  result: FinalResult,
  scenario: Scenario,
): string {
  const { readiness, demand, risk, morale } = result.finals.metrics;
  const budget = result.finals.budget;
  const strengths: string[] = [];

  if (readiness >= 65) {
    strengths.push(
      `${getMetricBandLabel(scenario, 'readiness', readiness).toLowerCase()} readiness (${readiness})`,
    );
  }
  if (budget >= 800) {
    strengths.push(`a ${formatBudget(budget)} reserve`);
  }
  if (demand >= 65) {
    strengths.push(
      `${getMetricBandLabel(scenario, 'demand', demand).toLowerCase()} demand (${demand})`,
    );
  }
  if (morale >= 65) {
    strengths.push(
      `${getMetricBandLabel(scenario, 'morale', morale).toLowerCase()} team morale (${morale})`,
    );
  }
  if (risk < 45) {
    strengths.push(
      `${getMetricBandLabel(scenario, 'risk', risk).toLowerCase()} risk (${risk})`,
    );
  }

  if (strengths.length === 0) {
    return 'steady execution across the rest of the launch';
  }
  return joinNaturalList(strengths.slice(0, 2));
}

function describeStumbleDrags(
  result: FinalResult,
  fraudBreached: boolean,
  scenario: Scenario,
): string[] {
  const { readiness, risk, morale } = result.finals.metrics;
  const budget = result.finals.budget;
  const drags: string[] = [];

  if (readiness < 45) {
    drags.push(
      `${getMetricBandLabel(scenario, 'readiness', readiness).toLowerCase()} readiness (${readiness})`,
    );
  }
  if (risk >= 65) {
    drags.push(
      `${getMetricBandLabel(scenario, 'risk', risk).toLowerCase()} risk (${risk})`,
    );
  }
  if (fraudBreached) {
    drags.push('a fraud ring that forced Priya to pause issuance');
  }
  if (risk >= 45 && risk < 65 && drags.length < 2) {
    drags.push(`elevated risk (${risk})`);
  }
  if (morale < 45 && drags.length < 3) {
    drags.push(
      `${getMetricBandLabel(scenario, 'morale', morale).toLowerCase()} morale (${morale})`,
    );
  }
  if (budget < 200 && drags.length < 3) {
    drags.push(`a depleted reserve (${formatBudget(budget)})`);
  }

  return drags.length > 0 ? drags : ['operational strain'];
}

export function formatLaunchVerdict(
  result: FinalResult,
  state: GameState,
  scenario: Scenario,
): string {
  if (result.tier.id === 'halted' || result.tier.id === 'breakout') {
    return result.tier.text;
  }

  const events = state.turnHistory.flatMap((turn) => turn.events);
  const fraudEvent = events.find(
    (evt) =>
      evt.eventId === 'fraud_spike_delayed' || evt.eventId === 'fraud_spike',
  );
  const fraudBreached = fraudEvent?.outcomeIndex === 0;
  const fraudCaught = fraudEvent?.outcomeIndex === 1;
  const isDelayed = state.flags.includes('delayed_launch');
  const { demand } = result.finals.metrics;

  if (result.tier.id === 'stumble') {
    const drags = joinNaturalList(
      describeStumbleDrags(result, fraudBreached, scenario),
    );
    if (demand >= 65) {
      const demandPhrase = `${getMetricBandLabel(scenario, 'demand', demand).toLowerCase()} demand (${demand})`;
      if (isDelayed) {
        return `Two weeks past the week 12 target, ${demandPhrase} showed up for Dayline, but ${drags} undermined the opening and turned it into a loud post-mortem.`;
      }
      return `${capitalize(demandPhrase)} showed up for Dayline, but ${drags} undermined the launch and turned week 12 into a loud post-mortem.`;
    }
    if (demand >= 45) {
      const opening = isDelayed
        ? 'Two weeks past the week 12 target, Dayline opened'
        : 'Dayline opened';
      return `${opening} to steady demand (${demand}), but ${drags} pushed the launch into a loud post-mortem.`;
    }
    return fraudBreached
      ? `${result.tier.text} A fraud ring also slipped through and forced Priya to pause issuance.`
      : result.tier.text;
  }

  if (result.tier.id === 'solid') {
    const stabilizers = describeSolidStabilizers(result, scenario);
    const softDemandClause =
      demand < 45 ? ` despite soft demand (${demand})` : '';

    if (fraudBreached) {
      const opening = isDelayed
        ? 'At the delayed opening, a fraud ring slipped through—spiking losses and forcing Priya to pause issuance.'
        : 'At launch, a fraud ring slipped past the untested rules—spiking losses and forcing Priya to pause issuance.';
      return `${opening} ${capitalize(stabilizers)} let the team close the gap and stabilize Dayline into a solid first month${softDemandClause}.`;
    }

    if (fraudCaught) {
      const opening = isDelayed
        ? 'After the two-week slip, the hardened rules caught a fraud ring in its first hour without pausing issuance.'
        : 'Launch-week monitoring caught a fraud ring in its first hour before Priya had to pause issuance.';
      const second =
        demand < 45
          ? `Even with soft demand (${demand}), ${stabilizers} gave Dayline a real foundation by month's end.`
          : isDelayed
            ? 'By the end of the first month, Dayline settles into steady adoption—later than targeted, but a real foundation.'
            : 'By the end of the first month, Dayline settles into steady adoption—not a headline, but a real foundation.';
      return `${opening} ${second}`;
    }

    if (demand < 45) {
      const prefix = isDelayed
        ? 'After the two-week slip, demand started soft'
        : 'Demand started soft';
      return `${prefix} (${demand}), but ${stabilizers} kept Dayline on solid footing by the end of the first month.`;
    }

    return result.tier.text;
  }

  if (result.tier.id === 'rocky' && fraudBreached) {
    return isDelayed
      ? 'Even after the two-week slip, a fraud ring slipped through a missed rule gap—spiking losses and forcing Priya to pause issuance—leaving the opening a mix of support tickets and apologies.'
      : 'A fraud ring slipped past the untested rules at launch—spiking losses and forcing Priya to pause issuance—leaving launch week a mix of support tickets and apologies.';
  }

  return result.tier.text;
}

export const DEFAULT_SHARE_ORIGIN = 'https://boardroom.mikerestrepo.com';

export interface PivotalCallDetails {
  decisionId: string;
  turn: number | null;
  weeks: string | null;
  callLabel: string;
  impact: number;
  roundedAbsImpact: number;
  ptsText: string;
}

export function getPivotalCallDetails(
  result: FinalResult,
  state: GameState,
  scenario: Scenario,
): PivotalCallDetails {
  const decision = scenario.decisions.find(
    (d) => d.id === result.pivotal.decisionId,
  );
  const turnRecord = state.turnHistory.find(
    (t) => t.decisionId === result.pivotal.decisionId,
  );
  const chosenOption = decision?.options.find(
    (o) => o.id === turnRecord?.optionId,
  );
  const callLabel =
    chosenOption?.label ?? decision?.title ?? result.pivotal.decisionId;

  const roundedAbsImpact = Math.round(Math.abs(result.pivotal.impact) * 10) / 10;
  const ptsText = Number.isInteger(roundedAbsImpact)
    ? String(roundedAbsImpact)
    : roundedAbsImpact.toFixed(1);

  return {
    decisionId: result.pivotal.decisionId,
    turn: decision?.turn ?? null,
    weeks: decision?.weeks ?? null,
    callLabel,
    impact: result.pivotal.impact,
    roundedAbsImpact,
    ptsText,
  };
}

export function formatPivotalSummary(
  result: FinalResult,
  state: GameState,
  scenario: Scenario,
): string {
  const details = getPivotalCallDetails(result, state, scenario);
  const weeksSuffix = details.weeks ? ` (${details.weeks})` : '';
  const pointWord = details.roundedAbsImpact === 1 ? 'point' : 'points';

  if (details.impact > 0) {
    return `Your biggest call: "${details.callLabel}"${weeksSuffix} gained you ${details.ptsText} ${pointWord}.`;
  }
  if (details.impact < 0) {
    return `Your biggest call: "${details.callLabel}"${weeksSuffix} cost you ${details.ptsText} ${pointWord}.`;
  }
  return `Your biggest call: "${details.callLabel}"${weeksSuffix} broke even (0 points).`;
}

export function buildSeedUrl(seed: number, baseHref?: string): string {
  const url = new URL(baseHref ?? `${DEFAULT_SHARE_ORIGIN}/`);
  url.search = '';
  url.hash = '';
  url.searchParams.set('seed', String(seed));
  return url.toString();
}

export function buildReplayUrl(
  seed: number,
  run: string,
  baseHref?: string,
): string {
  const url = new URL(baseHref ?? `${DEFAULT_SHARE_ORIGIN}/`);
  url.search = '';
  url.hash = '';
  url.searchParams.set('seed', String(seed));
  url.searchParams.set('run', run);
  return url.toString();
}

export function formatShareText(
  result: FinalResult,
  state: GameState,
  scenario: Scenario,
  baseHref?: string,
): string {
  const { callLabel } = getPivotalCallDetails(result, state, scenario);
  const seedUrl = buildSeedUrl(state.seed, baseHref);
  return [
    `Boardroom · ${scenario.title}`,
    `${result.tier.title} · ${result.archetype.title}`,
    `Readiness ${result.finals.metrics.readiness} · Demand ${result.finals.metrics.demand} · Risk ${result.finals.metrics.risk}`,
    `Biggest call: ${callLabel}`,
    `Play my seed: ${seedUrl}`,
  ].join('\n');
}

export function parseSeedFromSearch(search: string): number | null {
  const params = new URLSearchParams(search);
  const raw = params.get('seed');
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

export function resolveSessionTimeLabels(
  session: PlaySession,
  scenario: Scenario,
): SessionTimeLabels {
  const decisionWeeks =
    scenario.decisions.find((d) => d.turn === session.snapshot.turn)?.weeks ??
    `Turn ${session.snapshot.turn}`;

  let activeEventId: string | undefined;
  if (session.step.kind === 'resolved_event') {
    activeEventId =
      session.gameState.turnHistory[session.step.turnIndex]?.events[
        session.step.eventIndex
      ]?.eventId;
  } else if (session.step.kind === 'interactive_event') {
    activeEventId = session.gameState.pendingEvent?.eventId;
  }

  const eventDef = activeEventId
    ? scenario.events.find((e) => e.id === activeEventId)
    : undefined;

  return {
    statusTimeLabel: eventDef?.timing?.statusLabel ?? decisionWeeks,
    eventTimeLabel: eventDef?.timing?.eyebrowLabel ?? decisionWeeks,
  };
}
