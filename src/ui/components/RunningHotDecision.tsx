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
  deriveRunningHotContext,
  getRunningHotCommitmentRows,
  getRunningHotContextLine,
  getRunningHotDecisionExpression,
  getRunningHotHeaderBadge,
  getRunningHotRetentionCost,
  getRunningHotStanceLabels,
  isRunningHotLead,
} from '../scenes/runningHot.js';
import type { DisplaySnapshot } from '../session.js';
import { MobileRoomStage } from './MobileRoomStage.js';
import { TeamRetentionBoard } from './props/TeamRetentionBoard.js';

interface RunningHotDecisionProps {
  scenario: Scenario;
  decision: Decision;
  options: AvailableOption[];
  snapshot: DisplaySnapshot;
  flags: readonly string[];
  headingRef: RefObject<HTMLHeadingElement | null>;
  onChoose: (optionId: DecisionOptionId) => void;
}

export function RunningHotDecision({
  scenario,
  decision,
  options,
  snapshot,
  flags,
  headingRef,
  onChoose,
}: RunningHotDecisionProps) {
  const isDesktop = useIsDesktop(768);
  const orderedStakeholders = orderStakeholdersBySeat(scenario.stakeholders);

  const context = deriveRunningHotContext(snapshot.metrics.morale, flags);
  const retentionCostK = getRunningHotRetentionCost(decision);
  const stanceLabels = getRunningHotStanceLabels(context, retentionCostK);
  const contextLine = getRunningHotContextLine(context);
  const headerBadge = getRunningHotHeaderBadge(context);
  const commitmentRows = getRunningHotCommitmentRows(
    snapshot.budget,
    retentionCostK,
    context,
  );

  const desktopCaption =
    context.teamState === 'exhausted'
      ? `Marcus’s sprint brief · 4 crunch weekends logged, 2 senior engineers interviewing; ${formatBudget(snapshot.budget)} reserve.`
      : context.hasDebitRailsBreakthrough
        ? `Marcus’s sprint brief · Debit-rails team healthy with crunch ahead and 2 leads fielding recruiter calls; ${formatBudget(snapshot.budget)} reserve.`
        : `Marcus’s sprint brief · Team healthy so far with weekend crunch ahead and 2 seniors fielding recruiter calls; ${formatBudget(snapshot.budget)} reserve.`;

  return (
    <section
      className="screen-card feature-fight-card running-hot-card"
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
            <TeamRetentionBoard
              mode="pending"
              budgetK={snapshot.budget}
              retentionCostK={retentionCostK}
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
              const expression = getRunningHotDecisionExpression(stakeholder.id);
              const portrait = EXECUTIVE_PORTRAITS[stakeholder.id][expression];
              const mood = getStakeholderMoodLabel(
                scenario,
                snapshot.trust[stakeholder.id],
              );
              const isLead = isRunningHotLead(stakeholder.id);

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
          defaultSeat="eng"
          resetKey={decision.id}
          stageAriaLabel="Room viewpoints and Marcus's sprint brief"
          getExpression={getRunningHotDecisionExpression}
          isLead={isRunningHotLead}
          getTabSublabel={(id, mood) =>
            id === 'eng'
              ? context.hasDebitRailsBreakthrough
                ? 'Rails team'
                : 'Team call'
              : id === 'sales'
                ? 'Hold 4 wks'
                : mood
          }
          getTabStanceAria={(id) =>
            id === 'eng'
              ? `, ${stanceLabels.eng}`
              : id === 'sales'
                ? `, ${stanceLabels.sales}`
                : ''
          }
          getStanceLabel={(id) => stanceLabels[id]}
          briefDisclosure={{
            summary: `Marcus’s sprint brief · ${headerBadge}`,
            content: (
              <div className="mobile-underwriting-wrap">
                <section
                  className="running-hot-mobile-brief"
                  data-testid="running-hot-mobile-brief"
                  data-team-state={context.teamState}
                  data-breakthrough={
                    context.hasDebitRailsBreakthrough ? 'true' : 'false'
                  }
                  aria-label={`Marcus's sprint and retention brief. ${contextLine}`}
                >
                  <div className="running-hot-mobile-brief-header">
                    <span className="running-hot-mobile-brief-title">
                      Marcus’s Brief
                    </span>
                    <span
                      className={
                        context.teamState === 'exhausted'
                          ? 'running-hot-mobile-brief-state running-hot-mobile-brief-state--exhausted'
                          : 'running-hot-mobile-brief-state running-hot-mobile-brief-state--healthy'
                      }
                    >
                      {headerBadge}
                    </span>
                  </div>
                  <p className="running-hot-mobile-context-line">{contextLine}</p>
                  <ul className="running-hot-mobile-brief-list">
                    {commitmentRows.map((row) => {
                      const rowVariant =
                        row.id === 'A'
                          ? 'running-hot-mobile-row--protect'
                          : row.id === 'B'
                            ? 'running-hot-mobile-row--bonus'
                            : 'running-hot-mobile-row--push';
                      return (
                        <li
                          key={row.id}
                          data-commitment={row.id}
                          className={[
                            'running-hot-mobile-row',
                            rowVariant,
                            !row.affordable ? 'running-hot-mobile-row--unavailable' : '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                        >
                          <div className="running-hot-mobile-row-head">
                            <span className="running-hot-mobile-row-title">
                              <span className="running-hot-mobile-row-badge">
                                {row.id}
                              </span>
                              <span>{row.label}</span>
                            </span>
                            <span className="running-hot-mobile-row-cost">
                              {row.costTag}
                            </span>
                          </div>
                          <p className="running-hot-mobile-row-detail">
                            {row.commitment}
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
            <span className="option-summary">{option.summary}</span>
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
