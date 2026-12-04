import type { RefObject } from 'react';
import type { Scenario } from '../../../schema/types.js';
import { formatBudget, getStakeholderMoodLabel } from '../format.js';
import { orderStakeholdersBySeat } from '../scenes/featureFight.js';
import { morningTrainArt } from '../scenes/openingAssets.js';
import { ExecutiveRoleIcon } from './RoleIcons.js';

interface IntroScreenProps {
  scenario: Scenario;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onBegin: () => void;
}

export function IntroScreen({
  scenario,
  headingRef,
  onBegin,
}: IntroScreenProps) {
  const orderedStakeholders = orderStakeholdersBySeat(scenario.stakeholders);

  return (
    <section
      className="screen-card briefing-card"
      aria-labelledby="intro-heading"
    >
      <div className="briefing-header-band">
        <img
          src={morningTrainArt}
          alt=""
          aria-hidden="true"
          className="briefing-waterfront-img"
        />
        <div className="briefing-waterfront-scrim" aria-hidden="true" />
        <div className="briefing-header-content">
          <p className="eyebrow">{scenario.company.name} · Quarter Briefing</p>
          <h1
            id="intro-heading"
            ref={headingRef}
            tabIndex={-1}
            className="screen-heading"
          >
            {scenario.company.brand}
          </h1>
        </div>
      </div>

      <div className="briefing-body">
        <p className="lead-copy">{scenario.intro}</p>

        <div className="fact-row" role="group" aria-label="Starting parameters">
          <div className="fact-box">
            <span className="fact-label">Your Role</span>
            <span className="fact-value">{scenario.playerRole}</span>
          </div>
          <div className="fact-box">
            <span className="fact-label">Starting Budget</span>
            <span className="fact-value">
              {formatBudget(scenario.start.budget)}
            </span>
          </div>
          <div className="fact-box">
            <span className="fact-label">Timeline</span>
            <span className="fact-value">6 turns · 12 weeks</span>
          </div>
        </div>

        <h2 className="section-heading">Around the Table</h2>
        <div className="two-col-grid">
          {orderedStakeholders.map((stakeholder) => (
            <article key={stakeholder.id} className="stakeholder-card">
              <div className="stakeholder-header">
                <div className="stakeholder-identity">
                  <div className="stakeholder-name-row">
                    <ExecutiveRoleIcon id={stakeholder.id} />
                    <h3 className="stakeholder-name">{stakeholder.name}</h3>
                  </div>
                  <p className="stakeholder-role">{stakeholder.role}</p>
                </div>
                <span className="mood-badge">
                  {getStakeholderMoodLabel(scenario, stakeholder.startTrust)}
                </span>
              </div>
              <p className="stakeholder-quote">{stakeholder.voice}</p>
            </article>
          ))}
        </div>

        <div className="actions-row">
          <button type="button" className="primary-button" onClick={onBegin}>
            Enter the boardroom
          </button>
        </div>
      </div>
    </section>
  );
}
