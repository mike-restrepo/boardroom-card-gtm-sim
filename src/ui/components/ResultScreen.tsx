import type { RefObject } from 'react';
import type { Scenario } from '../../../schema/types.js';
import { formatDeltaItems } from '../format.js';
import type { PlaySession } from '../session.js';
import { CreditLinesResult } from './CreditLinesResult.js';
import { DeltaList } from './DeltaList.js';
import { FeatureFightResult } from './FeatureFightResult.js';
import { FraudTestingResult } from './FraudTestingResult.js';
import { GoNoGoResult } from './GoNoGoResult.js';
import { MarketingBetResult } from './MarketingBetResult.js';
import { RunningHotResult } from './RunningHotResult.js';

interface ResultScreenProps {
  scenario: Scenario;
  session: PlaySession;
  eventTimeLabel: string;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onAdvance: () => void;
}

export function ResultScreen({
  scenario,
  session,
  eventTimeLabel,
  headingRef,
  onAdvance,
}: ResultScreenProps) {
  const { step, gameState } = session;

  if (step.kind === 'decision_result') {
    const turnRecord = gameState.turnHistory[step.turnIndex];
    if (!turnRecord) {
      return null;
    }
    if (turnRecord.decisionId === 'scope') {
      return (
        <FeatureFightResult
          scenario={scenario}
          session={session}
          turnRecord={turnRecord}
          headingRef={headingRef}
          onAdvance={onAdvance}
        />
      );
    }
    if (turnRecord.decisionId === 'credit_lines') {
      return (
        <CreditLinesResult
          scenario={scenario}
          session={session}
          turnRecord={turnRecord}
          headingRef={headingRef}
          onAdvance={onAdvance}
        />
      );
    }
    if (turnRecord.decisionId === 'fraud_testing') {
      return (
        <FraudTestingResult
          scenario={scenario}
          session={session}
          turnRecord={turnRecord}
          headingRef={headingRef}
          onAdvance={onAdvance}
        />
      );
    }
    if (turnRecord.decisionId === 'marketing') {
      return (
        <MarketingBetResult
          scenario={scenario}
          session={session}
          turnRecord={turnRecord}
          headingRef={headingRef}
          onAdvance={onAdvance}
        />
      );
    }
    if (turnRecord.decisionId === 'burnout') {
      return (
        <RunningHotResult
          scenario={scenario}
          session={session}
          turnRecord={turnRecord}
          headingRef={headingRef}
          onAdvance={onAdvance}
        />
      );
    }
    if (turnRecord.decisionId === 'go_no_go') {
      return (
        <GoNoGoResult
          scenario={scenario}
          session={session}
          turnRecord={turnRecord}
          headingRef={headingRef}
          onAdvance={onAdvance}
        />
      );
    }
    const decision = scenario.decisions.find(
      (d) => d.id === turnRecord.decisionId,
    );
    const chosenOption = decision?.options.find(
      (o) => o.id === turnRecord.optionId,
    );
    const deltaItems = formatDeltaItems(turnRecord.decisionDelta, scenario);
    const willGoToEnding =
      turnRecord.events.length === 0 && gameState.phase === 'complete';

    return (
      <section className="screen-card" aria-labelledby="result-heading">
        <p className="eyebrow">
          {decision?.weeks ?? `Turn ${turnRecord.turn}`} · Call Recorded
        </p>
        <h1
          id="result-heading"
          ref={headingRef}
          tabIndex={-1}
          className="screen-heading"
        >
          {chosenOption
            ? `${chosenOption.id}: ${chosenOption.label}`
            : decision?.title ?? 'Decision Recorded'}
        </h1>
        <p className="lead-copy">{turnRecord.resultText}</p>
        <DeltaList items={deltaItems} />
        <div className="actions-row">
          <button type="button" className="primary-button" onClick={onAdvance}>
            {willGoToEnding ? 'Continue to launch outcome' : 'Continue'}
          </button>
        </div>
      </section>
    );
  }

  if (step.kind === 'resolved_event') {
    const turnRecord = gameState.turnHistory[step.turnIndex];
    const eventRecord = turnRecord?.events[step.eventIndex];
    if (!turnRecord || !eventRecord) {
      return null;
    }
    const decision = scenario.decisions.find(
      (d) => d.id === turnRecord.decisionId,
    );
    const eventDef = scenario.events.find((e) => e.id === eventRecord.eventId);
    const chosenChoice =
      eventRecord.resolution === 'choice' && eventRecord.choiceId
        ? eventDef?.choices?.find((c) => c.id === eventRecord.choiceId)
        : undefined;
    const deltaItems = formatDeltaItems(eventRecord.delta, scenario);
    const isLastRecordedEvent =
      step.eventIndex + 1 >= turnRecord.events.length;
    const willGoToEnding =
      isLastRecordedEvent && gameState.phase === 'complete';

    return (
      <section className="screen-card" aria-labelledby="result-heading">
        <p className="eyebrow">
          {eventRecord.kind === 'scheduled'
            ? 'Scheduled Consequence'
            : 'Quarter Event'}{' '}
          · {eventTimeLabel}
        </p>
        <h1
          id="result-heading"
          ref={headingRef}
          tabIndex={-1}
          className="screen-heading"
        >
          {eventDef?.title ?? eventRecord.eventId}
        </h1>
        {chosenChoice && (
          <p className="body-copy">
            <strong>Your response:</strong> {chosenChoice.id} —{' '}
            {chosenChoice.label}
          </p>
        )}
        <p className="lead-copy">{eventRecord.text}</p>
        <DeltaList items={deltaItems} />
        <div className="actions-row">
          <button type="button" className="primary-button" onClick={onAdvance}>
            {willGoToEnding ? 'Continue to launch outcome' : 'Continue'}
          </button>
        </div>
      </section>
    );
  }

  return null;
}
