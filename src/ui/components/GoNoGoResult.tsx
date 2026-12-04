import type { RefObject } from 'react';
import type { Scenario, TurnRecord } from '../../../schema/types.js';
import { formatBudget, formatDeltaItems } from '../format.js';
import { useIsDesktop } from '../hooks/useIsDesktop.js';
import {
  deriveGoNoGoContext,
  getGoNoGoDelayCost,
  getGoNoGoPillLabel,
  getGoNoGoResultExpression,
  getGoNoGoResultMilestones,
  getGoNoGoScheduleMode,
  getGoNoGoStatusText,
} from '../scenes/goNoGo.js';
import type { PlaySession } from '../session.js';
import { DeltaList } from './DeltaList.js';
import { ExecutiveReactionStrip } from './ExecutiveReactionStrip.js';
import { LaunchScheduleSheet } from './props/LaunchScheduleSheet.js';

interface GoNoGoResultProps {
  scenario: Scenario;
  session: PlaySession;
  turnRecord: TurnRecord;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onAdvance: () => void;
}

export function GoNoGoResult({
  scenario,
  session,
  turnRecord,
  headingRef,
  onAdvance,
}: GoNoGoResultProps) {
  const isDesktop = useIsDesktop(768);
  const decision = scenario.decisions.find((d) => d.id === turnRecord.decisionId);
  const chosenOption = decision?.options.find((o) => o.id === turnRecord.optionId);
  const deltaItems = formatDeltaItems(turnRecord.decisionDelta, scenario);

  const context = deriveGoNoGoContext(session.gameState.flags);
  const delayCostK = decision ? getGoNoGoDelayCost(decision) : 150;
  const spentBudgetK = Math.abs(Math.min(0, turnRecord.decisionDelta.budget));
  const remainingBudgetK = session.snapshot.budget;
  const scheduleMode = getGoNoGoScheduleMode(turnRecord.optionId);

  const milestones = getGoNoGoResultMilestones(
    turnRecord.optionId,
    remainingBudgetK,
    spentBudgetK,
    delayCostK,
    context,
  );
  const statusText = getGoNoGoStatusText(
    turnRecord.optionId,
    remainingBudgetK,
    spentBudgetK,
    delayCostK,
    context,
  );
  const pillLabel = getGoNoGoPillLabel(
    turnRecord.optionId,
    remainingBudgetK,
    delayCostK,
    context,
  );

  const willGoToEnding =
    turnRecord.events.length === 0 && session.gameState.phase === 'complete';

  const mobileScheduleBadge =
    scheduleMode === 'public_monday'
      ? 'SENT · MON 9 A.M.'
      : scheduleMode === 'waitlist_monday'
        ? 'REVISED · STAGED OPEN'
        : 'RE-DATED · +2 WEEKS';

  return (
    <section
      className="screen-card feature-fight-card feature-fight-result-card go-no-go-result-card"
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
        {isDesktop ? (
          <figure className="result-sheet-frame">
            <LaunchScheduleSheet
              key={`go-no-go-sheet-${session.transitionId}-${turnRecord.optionId}`}
              mode={scheduleMode}
              budgetK={remainingBudgetK}
              spentBudgetK={spentBudgetK}
              delayCostK={delayCostK}
              context={context}
              className="result-sheet-svg"
            />
            <figcaption className="result-proof-caption">
              <span
                className={
                  scheduleMode === 'public_monday'
                    ? 'proof-status-pill proof-status-pill--deferred'
                    : 'proof-status-pill proof-status-pill--kept'
                }
              >
                {pillLabel}
              </span>
            </figcaption>
          </figure>
        ) : (
          <section
            className="go-no-go-mobile-result-schedule"
            data-testid="go-no-go-mobile-result-schedule"
            data-mode={scheduleMode}
            data-entry-state={context.entryState}
            aria-label="Confirmed rollout schedule"
          >
            <div className="go-no-go-mobile-header">
              <span className="go-no-go-mobile-title">
                {mobileScheduleBadge}
              </span>
              <span className="go-no-go-mobile-badge">
                {formatBudget(remainingBudgetK)} left
              </span>
            </div>

            {scheduleMode === 'slip_two_weeks' && (
              <div className="go-no-go-mobile-redate-bar">
                <span className="go-no-go-redate-old">Mon 9 a.m.</span>
                <span aria-hidden="true" className="go-no-go-redate-arrow">
                  →
                </span>
                <span className="go-no-go-redate-new">Public in +2 Weeks (Hardening Sprint)</span>
              </div>
            )}

            <dl className="go-no-go-mobile-milestones">
              {milestones.map((item) => (
                <div key={item.key} className="go-no-go-mobile-milestone">
                  <dt className="go-no-go-mobile-milestone-label">
                    {item.label}
                  </dt>
                  <dd className="go-no-go-mobile-milestone-value">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <div className="result-narrative-col">
          <p className="proof-live-status" data-testid="go-no-go-status-text">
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
        getExpression={getGoNoGoResultExpression}
      />

      <div className="actions-row">
        <button type="button" className="primary-button" onClick={onAdvance}>
          {willGoToEnding ? 'Continue to launch outcome' : 'Continue'}
        </button>
      </div>
    </section>
  );
}
