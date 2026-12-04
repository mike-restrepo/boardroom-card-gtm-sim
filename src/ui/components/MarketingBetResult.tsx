import type { RefObject } from 'react';
import type { Scenario, TurnRecord } from '../../../schema/types.js';
import { formatDeltaItems } from '../format.js';
import {
  getMarketingBetResultExpression,
  getMarketingBoardMode,
  getMarketingChannelCosts,
  getMarketingPillLabel,
  getMarketingStatusText,
} from '../scenes/marketingBet.js';
import type { PlaySession } from '../session.js';
import { DeltaList } from './DeltaList.js';
import { ExecutiveReactionStrip } from './ExecutiveReactionStrip.js';
import { MarketingPlanBoard } from './props/MarketingPlanBoard.js';

interface MarketingBetResultProps {
  scenario: Scenario;
  session: PlaySession;
  turnRecord: TurnRecord;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onAdvance: () => void;
}

export function MarketingBetResult({
  scenario,
  session,
  turnRecord,
  headingRef,
  onAdvance,
}: MarketingBetResultProps) {
  const decision = scenario.decisions.find((d) => d.id === turnRecord.decisionId);
  const chosenOption = decision?.options.find((o) => o.id === turnRecord.optionId);
  const deltaItems = formatDeltaItems(turnRecord.decisionDelta, scenario);
  const channelCosts = decision
    ? getMarketingChannelCosts(decision)
    : { A: 500, B: 100, C: 50 };
  const boardMode = getMarketingBoardMode(turnRecord.optionId);
  const remainingBudgetK = session.snapshot.budget;
  const statusText = getMarketingStatusText(
    turnRecord.optionId,
    remainingBudgetK,
    channelCosts,
  );
  const pillLabel = getMarketingPillLabel(
    turnRecord.optionId,
    remainingBudgetK,
    channelCosts,
  );

  const willGoToEnding =
    turnRecord.events.length === 0 && session.gameState.phase === 'complete';

  return (
    <section
      className="screen-card feature-fight-card feature-fight-result-card marketing-bet-result-card"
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
          <MarketingPlanBoard
            key={`marketing-board-${session.transitionId}-${turnRecord.optionId}`}
            mode={boardMode}
            budgetK={remainingBudgetK}
            costs={channelCosts}
            className="result-sheet-svg"
          />
          <figcaption className="result-proof-caption">
            <span
              className={
                boardMode === 'organic_referrals'
                  ? 'proof-status-pill proof-status-pill--kept'
                  : 'proof-status-pill proof-status-pill--deferred'
              }
            >
              {pillLabel}
            </span>
          </figcaption>
        </figure>

        <div className="result-narrative-col">
          <p className="proof-live-status" data-testid="marketing-bet-status-text">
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
        getExpression={getMarketingBetResultExpression}
      />

      <div className="actions-row">
        <button type="button" className="primary-button" onClick={onAdvance}>
          {willGoToEnding ? 'Continue to launch outcome' : 'Continue'}
        </button>
      </div>
    </section>
  );
}
