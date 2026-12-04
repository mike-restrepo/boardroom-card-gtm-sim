import type { RefObject } from 'react';
import type {
  AvailableOption,
  Decision,
  DecisionOptionId,
  Scenario,
} from '../../../schema/types.js';
import { getStakeholderMoodLabel } from '../format.js';
import { useIsDesktop } from '../hooks/useIsDesktop.js';
import {
  CREDIT_LINES_STANCE_LABELS,
  getCreditLinesDecisionExpression,
  isCreditLinesLead,
} from '../scenes/creditLines.js';
import { orderStakeholdersBySeat } from '../scenes/featureFight.js';
import { EXECUTIVE_PORTRAITS } from '../scenes/featureFightAssets.js';
import type { DisplaySnapshot } from '../session.js';
import { MobileRoomStage } from './MobileRoomStage.js';
import { UnderwritingDecisionSheet } from './props/UnderwritingSheet.js';

interface CreditLinesDecisionProps {
  scenario: Scenario;
  decision: Decision;
  options: AvailableOption[];
  snapshot: DisplaySnapshot;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onChoose: (optionId: DecisionOptionId) => void;
}

export function CreditLinesDecision({
  scenario,
  decision,
  options,
  snapshot,
  headingRef,
  onChoose,
}: CreditLinesDecisionProps) {
  const isDesktop = useIsDesktop(768);
  const orderedStakeholders = orderStakeholdersBySeat(scenario.stakeholders);

  return (
    <section
      className="screen-card feature-fight-card credit-lines-card"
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
            <UnderwritingDecisionSheet
              mode="pending"
              className="underwriting-hero-svg"
            />
            <figcaption className="room-panorama-caption">
              Borough &amp; Bay underwriting sheet · <strong>$500</strong> vs.{' '}
              <strong>$2,000</strong> closed-beta starting line.
            </figcaption>
          </figure>
        )}
      </div>

      {isDesktop ? (
        <div className="desktop-room-stage">
          <h2 className="section-heading">The Room</h2>
          <div className="room-four-col" role="list" aria-label="Executive viewpoints">
            {orderedStakeholders.map((stakeholder) => {
              const expression = getCreditLinesDecisionExpression(stakeholder.id);
              const portrait = EXECUTIVE_PORTRAITS[stakeholder.id][expression];
              const mood = getStakeholderMoodLabel(
                scenario,
                snapshot.trust[stakeholder.id],
              );
              const isLead = isCreditLinesLead(stakeholder.id);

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
                          {CREDIT_LINES_STANCE_LABELS[stakeholder.id]}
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
          defaultSeat="risk"
          resetKey={decision.id}
          stageAriaLabel="Room viewpoints and underwriting sheet"
          getExpression={getCreditLinesDecisionExpression}
          isLead={isCreditLinesLead}
          getTabSublabel={(id, mood) =>
            id === 'risk' ? '$500' : id === 'sales' ? '$2,000' : mood
          }
          getTabStanceAria={(id) =>
            id === 'risk'
              ? ', pushes $500'
              : id === 'sales'
                ? ', pushes $2,000'
                : ''
          }
          getStanceLabel={(id) => CREDIT_LINES_STANCE_LABELS[id]}
          briefDisclosure={{
            summary: 'Underwriting sheet · $500 vs. $2,000',
            content: (
              <div className="mobile-underwriting-wrap">
                <UnderwritingDecisionSheet
                  mode="pending"
                  className="underwriting-mobile-svg"
                />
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
