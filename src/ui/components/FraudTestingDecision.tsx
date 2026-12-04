import type { RefObject } from 'react';
import type {
  AvailableOption,
  Decision,
  DecisionOptionId,
  Scenario,
} from '../../../schema/types.js';
import { getStakeholderMoodLabel } from '../format.js';
import { useIsDesktop } from '../hooks/useIsDesktop.js';
import { orderStakeholdersBySeat } from '../scenes/featureFight.js';
import { EXECUTIVE_PORTRAITS } from '../scenes/featureFightAssets.js';
import {
  FRAUD_TESTING_STANCE_LABELS,
  getFraudTestingDecisionExpression,
  getFraudTestingOptionSummary,
  isFraudTestingLead,
} from '../scenes/fraudTesting.js';
import type { DisplaySnapshot } from '../session.js';
import { MobileRoomStage } from './MobileRoomStage.js';
import { FraudTestingSignoffSheet } from './props/FraudTestingSignoff.js';

interface FraudTestingDecisionProps {
  scenario: Scenario;
  decision: Decision;
  options: AvailableOption[];
  snapshot: DisplaySnapshot;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onChoose: (optionId: DecisionOptionId) => void;
}

export function FraudTestingDecision({
  scenario,
  decision,
  options,
  snapshot,
  headingRef,
  onChoose,
}: FraudTestingDecisionProps) {
  const isDesktop = useIsDesktop(768);
  const orderedStakeholders = orderStakeholdersBySeat(scenario.stakeholders);

  return (
    <section
      className="screen-card feature-fight-card fraud-testing-card"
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
            <FraudTestingSignoffSheet
              mode="pending"
              className="underwriting-hero-svg"
            />
            <figcaption className="room-panorama-caption">
              Fraud-rule QA gate · Closed beta is live;{' '}
              <strong>3 weeks of testing</strong> remain before wider launch.
            </figcaption>
          </figure>
        )}
      </div>

      {isDesktop ? (
        <div className="desktop-room-stage">
          <h2 className="section-heading">The Room</h2>
          <div className="room-four-col" role="list" aria-label="Executive viewpoints">
            {orderedStakeholders.map((stakeholder) => {
              const expression = getFraudTestingDecisionExpression(stakeholder.id);
              const portrait = EXECUTIVE_PORTRAITS[stakeholder.id][expression];
              const mood = getStakeholderMoodLabel(
                scenario,
                snapshot.trust[stakeholder.id],
              );
              const isLead = isFraudTestingLead(stakeholder.id);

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
                          {FRAUD_TESTING_STANCE_LABELS[stakeholder.id]}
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
          stageAriaLabel="Room viewpoints and fraud QA gate sheet"
          getExpression={getFraudTestingDecisionExpression}
          isLead={isFraudTestingLead}
          getTabSublabel={(id, mood) =>
            id === 'risk'
              ? 'No sign-off'
              : id === 'sales'
                ? 'Hold Wk 12'
                : mood
          }
          getTabStanceAria={(id) =>
            id === 'risk'
              ? ', refuses untested sign-off'
              : id === 'sales'
                ? ', defends Week 12 target'
                : ''
          }
          getStanceLabel={(id) => FRAUD_TESTING_STANCE_LABELS[id]}
          briefDisclosure={{
            summary: 'Fraud QA gate · 3 weeks of testing left',
            content: (
              <div className="mobile-underwriting-wrap">
                <FraudTestingSignoffSheet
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
            <span className="option-summary">
              {getFraudTestingOptionSummary(option.id, option.summary)}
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
