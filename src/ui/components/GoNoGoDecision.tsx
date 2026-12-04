import type { RefObject } from 'react';
import type {
  AvailableOption,
  Decision,
  DecisionOptionId,
  Scenario,
} from '../../../schema/types.js';
import { formatBudget, getStakeholderMoodLabel } from '../format.js';
import { useIsDesktop } from '../hooks/useIsDesktop.js';
import { orderStakeholdersBySeat } from '../scenes/featureFight.js';
import { EXECUTIVE_PORTRAITS } from '../scenes/featureFightAssets.js';
import {
  deriveGoNoGoContext,
  getGoNoGoCurrentAccessLabel,
  getGoNoGoDecisionExpression,
  getGoNoGoDelayCost,
  getGoNoGoOptionSummary,
  getGoNoGoScheduleRows,
  getGoNoGoStanceLabels,
  isGoNoGoLead,
} from '../scenes/goNoGo.js';
import type { DisplaySnapshot } from '../session.js';
import { MobileRoomStage } from './MobileRoomStage.js';
import { LaunchScheduleSheet } from './props/LaunchScheduleSheet.js';

interface GoNoGoDecisionProps {
  scenario: Scenario;
  decision: Decision;
  options: AvailableOption[];
  snapshot: DisplaySnapshot;
  flags: readonly string[];
  headingRef: RefObject<HTMLHeadingElement | null>;
  onChoose: (optionId: DecisionOptionId) => void;
}

export function GoNoGoDecision({
  scenario,
  decision,
  options,
  snapshot,
  flags,
  headingRef,
  onChoose,
}: GoNoGoDecisionProps) {
  const isDesktop = useIsDesktop(768);
  const orderedStakeholders = orderStakeholdersBySeat(scenario.stakeholders);

  const context = deriveGoNoGoContext(flags);
  const delayCostK = getGoNoGoDelayCost(decision);
  const stanceLabels = getGoNoGoStanceLabels(delayCostK);
  const currentAccessLabel = getGoNoGoCurrentAccessLabel(context);
  const scheduleRows = getGoNoGoScheduleRows(
    snapshot.budget,
    delayCostK,
    context,
  );

  const desktopCaption = context.hasPhasedRollout
    ? `Queued Monday 9 a.m. release · Already live: closed beta + first 10% of waitlist; ${formatBudget(snapshot.budget)} reserve.`
    : `Queued Monday 9 a.m. release · Already live: closed beta only; ${formatBudget(snapshot.budget)} reserve.`;

  return (
    <section
      className="screen-card feature-fight-card go-no-go-card"
      aria-labelledby="decision-heading"
    >
      <div className={isDesktop ? 'scene-hero-desktop' : 'scene-header-block'}>
        <div className="scene-header-copy">
          <p className="eyebrow">
            Turn {decision.turn} of {scenario.decisions.length} · {decision.weeks}
          </p>
          <h1
            id="decision-heading"
            ref={headingRef}
            tabIndex={-1}
            className="screen-heading"
          >
            {decision.title}
          </h1>
          <p className="lead-copy scene-brief">{decision.brief}</p>
        </div>

        {isDesktop && (
          <figure className="underwriting-hero-frame">
            <LaunchScheduleSheet
              mode="pending"
              budgetK={snapshot.budget}
              delayCostK={delayCostK}
              context={context}
              className="underwriting-hero-svg"
            />
            <figcaption className="room-panorama-caption">
              {desktopCaption}
            </figcaption>
          </figure>
        )}
      </div>

      {isDesktop ? (
        <div className="desktop-room-stage">
          <h2 className="section-heading">The Room</h2>
          <div className="room-four-col" role="list" aria-label="Executive viewpoints">
            {orderedStakeholders.map((stakeholder) => {
              const expression = getGoNoGoDecisionExpression(stakeholder.id);
              const portrait = EXECUTIVE_PORTRAITS[stakeholder.id][expression];
              const mood = getStakeholderMoodLabel(
                scenario,
                snapshot.trust[stakeholder.id],
              );
              const isLead = isGoNoGoLead(stakeholder.id);

              return (
                <article
                  key={stakeholder.id}
                  role="listitem"
                  data-stakeholder={stakeholder.id}
                  data-lead={isLead ? 'true' : 'false'}
                  className={
                    isLead
                      ? 'exec-seat-card exec-seat-card--lead'
                      : 'exec-seat-card'
                  }
                >
                  <div className="exec-portrait-wrap">
                    <img
                      src={portrait}
                      alt={`${stakeholder.name}, ${stakeholder.role} (${expression})`}
                      className="exec-portrait-img"
                    />
                  </div>
                  <div className="exec-seat-meta">
                    <div className="exec-seat-top">
                      <div>
                        <h3 className="stakeholder-name">{stakeholder.name}</h3>
                        <p className="stakeholder-role">{stakeholder.role}</p>
                      </div>
                      <div className="exec-seat-badges">
                        <span className="mood-badge">{mood}</span>
                        <span
                          className={
                            isLead ? 'stance-pill stance-pill--lead' : 'stance-pill'
                          }
                        >
                          {stanceLabels[stakeholder.id]}
                        </span>
                      </div>
                    </div>
                    <p className="stakeholder-quote">
                      “{decision.takes[stakeholder.id]}”
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ) : (
        <MobileRoomStage
          scenario={scenario}
          decision={decision}
          snapshot={snapshot}
          defaultSeat="sales"
          resetKey={decision.id}
          stageAriaLabel="Room viewpoints and queued launch schedule"
          getExpression={getGoNoGoDecisionExpression}
          isLead={isGoNoGoLead}
          getTabSublabel={(id, mood) =>
            id === 'sales'
              ? 'Mon 9 a.m.'
              : id === 'risk'
                ? '1st-hr risk'
                : mood
          }
          getTabStanceAria={(id) =>
            id === 'sales'
              ? `, ${stanceLabels.sales}`
              : id === 'risk'
                ? `, ${stanceLabels.risk}`
                : ''
          }
          getStanceLabel={(id) => stanceLabels[id]}
          briefDisclosure={{
            summary: `Queued Mon 9 a.m. · Live: ${currentAccessLabel}`,
            content: (
              <div className="mobile-underwriting-wrap">
                <section
                  className="go-no-go-mobile-schedule"
                  data-testid="go-no-go-mobile-schedule"
                  data-entry-state={context.entryState}
                  aria-label={`Queued Monday announcement and rollout schedule. Already live: ${currentAccessLabel}.`}
                >
                  <div className="go-no-go-mobile-header">
                    <span className="go-no-go-mobile-title">
                      Queued Monday Release
                    </span>
                    <span
                      className={
                        context.hasPhasedRollout
                          ? 'go-no-go-mobile-badge go-no-go-mobile-badge--phased'
                          : 'go-no-go-mobile-badge'
                      }
                    >
                      Mon 9 a.m. · Wk 12
                    </span>
                  </div>
                  <p className="go-no-go-mobile-current">
                    <strong>Already live:</strong> {currentAccessLabel} · Reserve{' '}
                    {formatBudget(snapshot.budget)}
                  </p>
                  <ul className="go-no-go-mobile-list">
                    {scheduleRows.map((row) => {
                      const rowVariant =
                        row.id === 'A'
                          ? 'go-no-go-mobile-row--public'
                          : row.id === 'B'
                            ? 'go-no-go-mobile-row--waitlist'
                            : 'go-no-go-mobile-row--slip';
                      return (
                        <li
                          key={row.id}
                          data-schedule-option={row.id}
                          className={`go-no-go-mobile-row ${rowVariant}`}
                        >
                          <div className="go-no-go-mobile-row-head">
                            <span className="go-no-go-mobile-row-title">
                              <span className="go-no-go-mobile-row-badge">
                                {row.id}
                              </span>
                              <span>{row.label}</span>
                            </span>
                            <span className="go-no-go-mobile-row-cost">
                              {row.costTag}
                            </span>
                          </div>
                          <p className="go-no-go-mobile-row-detail">
                            {row.detail}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              </div>
            ),
          }}
        />
      )}

      <h2 className="section-heading your-call-heading">Your Call</h2>
      <div className="options-list options-list--feature-fight">
        {options.map(({ option, enabled }) => (
          <button
            key={option.id}
            type="button"
            className="option-button"
            disabled={!enabled}
            onClick={() => onChoose(option.id)}
          >
            <span className="option-title-line">
              <span className="option-letter">{option.id}</span>
              <span>{option.label}</span>
            </span>
            <span className="option-summary">
              {getGoNoGoOptionSummary(
                option.id,
                option.summary,
                context,
                delayCostK,
                snapshot.budget,
              )}
            </span>
            {!enabled && (
              <span className="option-disabled-reason">
                Unavailable: {option.requiresText ?? 'Requirements not met.'}
              </span>
            )}
          </button>
        ))}
      </div>
    </section>
  );
}
