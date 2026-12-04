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
  MARKETING_BET_STANCE_LABELS,
  getMarketingBetDecisionExpression,
  getMarketingBriefRows,
  getMarketingChannelCosts,
  getMarketingOptionSummary,
  isMarketingBetLead,
} from '../scenes/marketingBet.js';
import type { DisplaySnapshot } from '../session.js';
import { MobileRoomStage } from './MobileRoomStage.js';
import { MarketingPlanBoard } from './props/MarketingPlanBoard.js';

interface MarketingBetDecisionProps {
  scenario: Scenario;
  decision: Decision;
  options: AvailableOption[];
  snapshot: DisplaySnapshot;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onChoose: (optionId: DecisionOptionId) => void;
}

export function MarketingBetDecision({
  scenario,
  decision,
  options,
  snapshot,
  headingRef,
  onChoose,
}: MarketingBetDecisionProps) {
  const isDesktop = useIsDesktop(768);
  const orderedStakeholders = orderStakeholdersBySeat(scenario.stakeholders);
  const channelCosts = getMarketingChannelCosts(decision);
  const briefRows = getMarketingBriefRows(snapshot.budget, channelCosts);

  return (
    <section
      className="screen-card feature-fight-card marketing-bet-card"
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
            <MarketingPlanBoard
              mode="pending"
              budgetK={snapshot.budget}
              costs={channelCosts}
              className="underwriting-hero-svg"
            />
            <figcaption className="room-panorama-caption">
              Marketing mix brief · <strong>{formatBudget(snapshot.budget)}</strong>{' '}
              launch reserve; weigh partner engineering work and creator card-terms
              risk.
            </figcaption>
          </figure>
        )}
      </div>

      {isDesktop ? (
        <div className="desktop-room-stage">
          <h2 className="section-heading">The Room</h2>
          <div className="room-four-col" role="list" aria-label="Executive viewpoints">
            {orderedStakeholders.map((stakeholder) => {
              const expression = getMarketingBetDecisionExpression(stakeholder.id);
              const portrait = EXECUTIVE_PORTRAITS[stakeholder.id][expression];
              const mood = getStakeholderMoodLabel(
                scenario,
                snapshot.trust[stakeholder.id],
              );
              const isLead = isMarketingBetLead(stakeholder.id);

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
                          {MARKETING_BET_STANCE_LABELS[stakeholder.id]}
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
          stageAriaLabel="Room viewpoints and marketing mix brief"
          getExpression={getMarketingBetDecisionExpression}
          isLead={isMarketingBetLead}
          getTabSublabel={(id, mood) =>
            id === 'cfo'
              ? 'Reserve'
              : id === 'sales'
                ? '$500K push'
                : mood
          }
          getTabStanceAria={(id) =>
            id === 'cfo'
              ? ', guards launch reserve'
              : id === 'sales'
                ? ', backs $500K creator campaign'
                : ''
          }
          getStanceLabel={(id) => MARKETING_BET_STANCE_LABELS[id]}
          briefDisclosure={{
            summary: `Marketing mix brief · ${formatBudget(snapshot.budget)} reserve`,
            content: (
              <div className="mobile-underwriting-wrap">
                <section
                  className="marketing-mobile-brief"
                  data-testid="marketing-mobile-brief"
                  aria-label={`Marketing mix brief with ${formatBudget(snapshot.budget)} launch reserve`}
                >
                  <div className="marketing-mobile-brief-header">
                    <span className="marketing-mobile-brief-title">
                      Marketing Mix Brief
                    </span>
                    <span className="marketing-mobile-brief-reserve">
                      Reserve: {formatBudget(snapshot.budget)}
                    </span>
                  </div>
                  <ul className="marketing-mobile-brief-list">
                    {briefRows.map((row) => {
                      const rowVariant =
                        row.id === 'A'
                          ? 'marketing-mobile-row--creators'
                          : row.id === 'B'
                            ? 'marketing-mobile-row--partner'
                            : 'marketing-mobile-row--referrals';
                      return (
                        <li
                          key={row.id}
                          data-channel={row.id}
                          className={[
                            'marketing-mobile-row',
                            rowVariant,
                            !row.affordable ? 'marketing-mobile-row--unavailable' : '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                        >
                          <div className="marketing-mobile-row-head">
                            <span className="marketing-mobile-row-title">
                              <span className="marketing-mobile-row-badge">
                                {row.id}
                              </span>
                              <span>{row.label}</span>
                            </span>
                            <span className="marketing-mobile-row-money">
                              <strong>{row.spendText}</strong> · {row.reserveText}
                            </span>
                          </div>
                          <p className="marketing-mobile-row-tradeoff">
                            {row.tradeoff}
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
              {getMarketingOptionSummary(
                option.id,
                option.summary,
                channelCosts[option.id],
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
