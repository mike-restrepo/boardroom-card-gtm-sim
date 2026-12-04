import type { RefObject } from 'react';
import type { Scenario, TurnRecord } from '../../../schema/types.js';
import { formatDeltaItems } from '../format.js';
import {
  deriveRunningHotResultContext,
  getRunningHotBoardMode,
  getRunningHotPillLabel,
  getRunningHotResultExpression,
  getRunningHotRetentionCost,
  getRunningHotStatusText,
} from '../scenes/runningHot.js';
import type { PlaySession } from '../session.js';
import { DeltaList } from './DeltaList.js';
import { ExecutiveReactionStrip } from './ExecutiveReactionStrip.js';
import { TeamRetentionBoard } from './props/TeamRetentionBoard.js';

interface RunningHotResultProps {
  scenario: Scenario;
  session: PlaySession;
  turnRecord: TurnRecord;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onAdvance: () => void;
}

export function RunningHotResult({
  scenario,
  session,
  turnRecord,
  headingRef,
  onAdvance,
}: RunningHotResultProps) {
  const decision = scenario.decisions.find((d) => d.id === turnRecord.decisionId);
  const chosenOption = decision?.options.find((o) => o.id === turnRecord.optionId);
  const deltaItems = formatDeltaItems(turnRecord.decisionDelta, scenario);
  const retentionCostK = decision ? getRunningHotRetentionCost(decision) : 250;
  const boardMode = getRunningHotBoardMode(turnRecord.optionId);
  const remainingBudgetK = session.snapshot.budget;
  const context = deriveRunningHotResultContext(
    session.snapshot.metrics.morale,
    turnRecord.decisionDelta.metrics.morale,
    session.gameState.flags,
    turnRecord.events,
  );

  const statusText = getRunningHotStatusText(
    turnRecord.optionId,
    remainingBudgetK,
    retentionCostK,
    context,
  );
  const pillLabel = getRunningHotPillLabel(
    turnRecord.optionId,
    remainingBudgetK,
    retentionCostK,
    context,
  );

  const willGoToEnding =
    turnRecord.events.length === 0 && session.gameState.phase === 'complete';

  return (
    <section
      className="screen-card feature-fight-card feature-fight-result-card running-hot-result-card"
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
          <TeamRetentionBoard
            key={`running-hot-board-${session.transitionId}-${turnRecord.optionId}`}
            mode={boardMode}
            budgetK={remainingBudgetK}
            retentionCostK={retentionCostK}
            context={context}
            className="result-sheet-svg"
          />
          <figcaption className="result-proof-caption">
            <span
              className={
                boardMode === 'protect_weekends'
                  ? 'proof-status-pill proof-status-pill--kept'
                  : 'proof-status-pill proof-status-pill--deferred'
              }
            >
              {pillLabel}
            </span>
          </figcaption>
        </figure>

        <div className="result-narrative-col">
          <p className="proof-live-status" data-testid="running-hot-status-text">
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
        getExpression={getRunningHotResultExpression}
      />

      <div className="actions-row">
        <button type="button" className="primary-button" onClick={onAdvance}>
          {willGoToEnding ? 'Continue to launch outcome' : 'Continue'}
        </button>
      </div>
    </section>
  );
}
