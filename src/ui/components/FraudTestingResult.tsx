import type { RefObject } from 'react';
import type { Scenario, TurnRecord } from '../../../schema/types.js';
import { formatDeltaItems } from '../format.js';
import {
  getFraudSignoffMode,
  getFraudSignoffPillLabel,
  getFraudSignoffStatusText,
  getFraudTestingResultExpression,
  getFraudTestingResultNarrative,
} from '../scenes/fraudTesting.js';
import type { PlaySession } from '../session.js';
import { DeltaList } from './DeltaList.js';
import { ExecutiveReactionStrip } from './ExecutiveReactionStrip.js';
import { FraudTestingSignoffSheet } from './props/FraudTestingSignoff.js';

interface FraudTestingResultProps {
  scenario: Scenario;
  session: PlaySession;
  turnRecord: TurnRecord;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onAdvance: () => void;
}

export function FraudTestingResult({
  scenario,
  session,
  turnRecord,
  headingRef,
  onAdvance,
}: FraudTestingResultProps) {
  const decision = scenario.decisions.find((d) => d.id === turnRecord.decisionId);
  const chosenOption = decision?.options.find((o) => o.id === turnRecord.optionId);
  const deltaItems = formatDeltaItems(turnRecord.decisionDelta, scenario);
  const sheetMode = getFraudSignoffMode(turnRecord.optionId);
  const statusText = getFraudSignoffStatusText(turnRecord.optionId);
  const pillLabel = getFraudSignoffPillLabel(turnRecord.optionId);

  const willGoToEnding =
    turnRecord.events.length === 0 && session.gameState.phase === 'complete';

  return (
    <section
      className="screen-card feature-fight-card feature-fight-result-card fraud-testing-result-card"
      aria-labelledby="result-heading"
    >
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

      <div className="result-stage-grid result-stage-grid--underwriting">
        <figure className="result-sheet-frame">
          <FraudTestingSignoffSheet
            key={`signoff-${session.transitionId}-${turnRecord.optionId}`}
            mode={sheetMode}
            className="result-sheet-svg"
          />
          <figcaption className="result-proof-caption">
            <span
              className={
                sheetMode === 'ceo_waiver'
                  ? 'proof-status-pill proof-status-pill--deferred'
                  : 'proof-status-pill proof-status-pill--kept'
              }
            >
              {pillLabel}
            </span>
          </figcaption>
        </figure>

        <div className="result-narrative-col">
          <p className="proof-live-status" data-testid="fraud-testing-status-text">
            {statusText}
          </p>
          <p className="lead-copy">
            {getFraudTestingResultNarrative(
              turnRecord.optionId,
              turnRecord.resultText,
            )}
          </p>
          <DeltaList items={deltaItems} />
        </div>
      </div>

      <ExecutiveReactionStrip
        scenario={scenario}
        turnRecord={turnRecord}
        snapshot={session.snapshot}
        getExpression={getFraudTestingResultExpression}
      />

      <div className="actions-row">
        <button type="button" className="primary-button" onClick={onAdvance}>
          {willGoToEnding ? 'Continue to launch outcome' : 'Continue'}
        </button>
      </div>
    </section>
  );
}
