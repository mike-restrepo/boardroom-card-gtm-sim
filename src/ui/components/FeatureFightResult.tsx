import type { RefObject } from 'react';
import type { Scenario, TurnRecord } from '../../../schema/types.js';
import { formatDeltaItems } from '../format.js';
import {
  getEarlyPayProofStatusText,
  getFeatureFightResultExpression,
  isEarlyPayCrossedOut,
} from '../scenes/featureFight.js';
import type { PlaySession } from '../session.js';
import { DeltaList } from './DeltaList.js';
import { ExecutiveReactionStrip } from './ExecutiveReactionStrip.js';
import { EarlyPayProof } from './props/TableProps.js';

interface FeatureFightResultProps {
  scenario: Scenario;
  session: PlaySession;
  turnRecord: TurnRecord;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onAdvance: () => void;
}

export function FeatureFightResult({
  scenario,
  session,
  turnRecord,
  headingRef,
  onAdvance,
}: FeatureFightResultProps) {
  const decision = scenario.decisions.find((d) => d.id === turnRecord.decisionId);
  const chosenOption = decision?.options.find((o) => o.id === turnRecord.optionId);
  const deltaItems = formatDeltaItems(turnRecord.decisionDelta, scenario);
  const crossedOut = isEarlyPayCrossedOut(turnRecord.decisionId, turnRecord.optionId);
  const proofStatusText = getEarlyPayProofStatusText(turnRecord.optionId);

  const willGoToEnding =
    turnRecord.events.length === 0 && session.gameState.phase === 'complete';

  return (
    <section
      className="screen-card feature-fight-result-card"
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

      <div className="result-stage-grid">
        <figure className="result-proof-frame">
          <EarlyPayProof
            key={`proof-${session.transitionId}-${turnRecord.optionId}`}
            crossedOut={crossedOut}
            className="result-proof-svg"
          />
          <figcaption className="result-proof-caption">
            <span
              className={
                crossedOut
                  ? 'proof-status-pill proof-status-pill--deferred'
                  : 'proof-status-pill proof-status-pill--kept'
              }
            >
              {crossedOut ? 'Moved to fast-follow' : 'Kept for Week 12'}
            </span>
          </figcaption>
        </figure>

        <div className="result-narrative-col">
          <p className="proof-live-status" data-testid="proof-status-text">
            {proofStatusText}
          </p>
          <p className="lead-copy">{turnRecord.resultText}</p>
          <DeltaList items={deltaItems} />
        </div>
      </div>

      <ExecutiveReactionStrip
        scenario={scenario}
        turnRecord={turnRecord}
        snapshot={session.snapshot}
        getExpression={getFeatureFightResultExpression}
      />

      <div className="actions-row">
        <button type="button" className="primary-button" onClick={onAdvance}>
          {willGoToEnding ? 'Continue to launch outcome' : 'Continue'}
        </button>
      </div>
    </section>
  );
}
