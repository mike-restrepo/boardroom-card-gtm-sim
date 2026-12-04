import type { RefObject } from 'react';
import type { Scenario, TurnRecord } from '../../../schema/types.js';
import { formatDeltaItems } from '../format.js';
import {
  getCreditLinesResultExpression,
  getUnderwritingPillLabel,
  getUnderwritingSheetMode,
  getUnderwritingStatusText,
} from '../scenes/creditLines.js';
import type { PlaySession } from '../session.js';
import { DeltaList } from './DeltaList.js';
import { ExecutiveReactionStrip } from './ExecutiveReactionStrip.js';
import { UnderwritingDecisionSheet } from './props/UnderwritingSheet.js';

interface CreditLinesResultProps {
  scenario: Scenario;
  session: PlaySession;
  turnRecord: TurnRecord;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onAdvance: () => void;
}

export function CreditLinesResult({
  scenario,
  session,
  turnRecord,
  headingRef,
  onAdvance,
}: CreditLinesResultProps) {
  const decision = scenario.decisions.find((d) => d.id === turnRecord.decisionId);
  const chosenOption = decision?.options.find((o) => o.id === turnRecord.optionId);
  const deltaItems = formatDeltaItems(turnRecord.decisionDelta, scenario);
  const sheetMode = getUnderwritingSheetMode(turnRecord.optionId);
  const statusText = getUnderwritingStatusText(turnRecord.optionId);
  const pillLabel = getUnderwritingPillLabel(turnRecord.optionId);

  const willGoToEnding =
    turnRecord.events.length === 0 && session.gameState.phase === 'complete';

  return (
    <section
      className="screen-card feature-fight-result-card credit-lines-result-card"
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
          <UnderwritingDecisionSheet
            key={`sheet-${session.transitionId}-${turnRecord.optionId}`}
            mode={sheetMode}
            className="result-sheet-svg"
          />
          <figcaption className="result-proof-caption">
            <span
              className={
                sheetMode === 'split_test'
                  ? 'proof-status-pill proof-status-pill--kept'
                  : 'proof-status-pill proof-status-pill--deferred'
              }
            >
              {pillLabel}
            </span>
          </figcaption>
        </figure>

        <div className="result-narrative-col">
          <p className="proof-live-status" data-testid="underwriting-status-text">
            {statusText}
          </p>
          <p className="lead-copy">{turnRecord.resultText}</p>
          <DeltaList items={deltaItems} />
        </div>
      </div>

      <ExecutiveReactionStrip
        scenario={scenario}
        turnRecord={turnRecord}
        snapshot={session.snapshot}
        getExpression={getCreditLinesResultExpression}
      />

      <div className="actions-row">
        <button type="button" className="primary-button" onClick={onAdvance}>
          {willGoToEnding ? 'Continue to launch outcome' : 'Continue'}
        </button>
      </div>
    </section>
  );
}
