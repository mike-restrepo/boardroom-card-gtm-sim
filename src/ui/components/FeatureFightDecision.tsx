import type { RefObject } from 'react';
import type {
  AvailableOption,
  Decision,
  DecisionOptionId,
  Scenario,
  StakeholderId,
} from '../../../schema/types.js';
import { getStakeholderMoodLabel } from '../format.js';
import { useIsDesktop } from '../hooks/useIsDesktop.js';
import {
  FEATURE_FIGHT_PROP_TITLES,
  getFeatureFightDecisionExpression,
  orderStakeholdersBySeat,
} from '../scenes/featureFight.js';
import {
  EXECUTIVE_PORTRAITS,
  featureFightRoomArt,
} from '../scenes/featureFightAssets.js';
import type { DisplaySnapshot } from '../session.js';
import { MobileRoomStage } from './MobileRoomStage.js';
import {
  DanaBudgetSheet,
  DaylineCardProp,
  EarlyPayProof,
  PriyaRiskNotebook,
  TwelveWeekCalendar,
} from './props/TableProps.js';

interface FeatureFightDecisionProps {
  scenario: Scenario;
  decision: Decision;
  options: AvailableOption[];
  snapshot: DisplaySnapshot;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onChoose: (optionId: DecisionOptionId) => void;
}

function renderStakeholderProp(id: StakeholderId, className?: string) {
  switch (id) {
    case 'cfo':
      return <DanaBudgetSheet className={className} />;
    case 'eng':
      return <TwelveWeekCalendar className={className} />;
    case 'sales':
      return <EarlyPayProof crossedOut={false} className={className} />;
    case 'risk':
      return <PriyaRiskNotebook className={className} />;
  }
}

export function FeatureFightDecision({
  scenario,
  decision,
  options,
  snapshot,
  headingRef,
  onChoose,
}: FeatureFightDecisionProps) {
  const isDesktop = useIsDesktop(768);
  const orderedStakeholders = orderStakeholdersBySeat(scenario.stakeholders);

  return (
    <section
      className="screen-card feature-fight-card feature-fight-opening-card"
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
          <figure className="room-panorama-frame">
            <img
              src={featureFightRoomArt}
              alt="Borough & Bay boardroom looking across the harbor. Seated left to right from your seat: Dana Okafor, Marcus Bell with a 12-week calendar, Elena Cruz holding the Early Pay proof, and Priya Raman, with the orange Dayline card in front of you."
              className="room-panorama-img"
            />
            <figcaption className="room-panorama-caption">
              Left to right: <strong>Dana</strong> (budget),{' '}
              <strong>Marcus</strong> (12-week schedule),{' '}
              <strong>Elena</strong> (Early Pay proof),{' '}
              <strong>Priya</strong> (risk) · <strong>Dayline card</strong> at your seat.
            </figcaption>
          </figure>
        )}
      </div>

      {isDesktop ? (
        <div className="desktop-room-stage">
          <h2 className="section-heading">The Room</h2>
          <div className="room-four-col" role="list" aria-label="Executive viewpoints">
            {orderedStakeholders.map((stakeholder) => {
              const expression = getFeatureFightDecisionExpression(stakeholder.id);
              const portrait = EXECUTIVE_PORTRAITS[stakeholder.id][expression];
              const mood = getStakeholderMoodLabel(
                scenario,
                snapshot.trust[stakeholder.id],
              );

              return (
                <article
                  key={stakeholder.id}
                  role="listitem"
                  className="exec-seat-card"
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
                      <span className="mood-badge">{mood}</span>
                    </div>
                    <p className="stakeholder-quote">
                      “{decision.takes[stakeholder.id]}”
                    </p>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="table-disagreement-shelf" aria-label="Key table artifacts">
            <figure className="table-prop-card">
              <div className="table-prop-visual">
                <TwelveWeekCalendar className="prop-wide" />
              </div>
              <figcaption className="table-prop-caption">
                <strong>Marcus’s constraint</strong>
                <span>12-week calendar · 2 features clean</span>
              </figcaption>
            </figure>

            <figure className="table-prop-card table-prop-card--player">
              <div className="table-prop-visual">
                <DaylineCardProp className="prop-wide" />
              </div>
              <figcaption className="table-prop-caption">
                <strong>Your seat · VP of Product</strong>
                <span>Dayline by Borough &amp; Bay</span>
              </figcaption>
            </figure>

            <figure className="table-prop-card table-prop-card--proof">
              <div className="table-prop-visual">
                <EarlyPayProof crossedOut={false} className="prop-proof-thumb" />
              </div>
              <figcaption className="table-prop-caption">
                <strong>Elena’s pitch</strong>
                <span>Early Pay campaign proof</span>
              </figcaption>
            </figure>
          </div>
        </div>
      ) : (
        <MobileRoomStage
          scenario={scenario}
          decision={decision}
          snapshot={snapshot}
          defaultSeat="sales"
          resetKey={decision.id}
          stageAriaLabel="Room viewpoints"
          getExpression={getFeatureFightDecisionExpression}
          renderSpeakerProp={(id) => (
            <>
              {renderStakeholderProp(
                id,
                id === 'sales' ? 'prop-proof-mobile' : 'prop-wide-mobile',
              )}
              <span className="mobile-prop-label">
                {FEATURE_FIGHT_PROP_TITLES[id]}
              </span>
            </>
          )}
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
