import type { RefObject } from 'react';
import type {
  AvailableOption,
  Decision,
  DecisionOptionId,
  Scenario,
} from '../../../schema/types.js';
import { getStakeholderMoodLabel } from '../format.js';
import { orderStakeholdersBySeat } from '../scenes/featureFight.js';
import type { DisplaySnapshot } from '../session.js';
import { CreditLinesDecision } from './CreditLinesDecision.js';
import { FeatureFightDecision } from './FeatureFightDecision.js';
import { FraudTestingDecision } from './FraudTestingDecision.js';
import { GoNoGoDecision } from './GoNoGoDecision.js';
import { MarketingBetDecision } from './MarketingBetDecision.js';
import { RunningHotDecision } from './RunningHotDecision.js';

interface DecisionScreenProps {
  scenario: Scenario;
  decision: Decision;
  options: AvailableOption[];
  snapshot: DisplaySnapshot;
  flags?: readonly string[];
  headingRef: RefObject<HTMLHeadingElement | null>;
  onChoose: (optionId: DecisionOptionId) => void;
}

export function DecisionScreen({
  scenario,
  decision,
  options,
  snapshot,
  flags = [],
  headingRef,
  onChoose,
}: DecisionScreenProps) {
  if (decision.id === 'scope') {
    return (
      <FeatureFightDecision
        scenario={scenario}
        decision={decision}
        options={options}
        snapshot={snapshot}
        headingRef={headingRef}
        onChoose={onChoose}
      />
    );
  }
  if (decision.id === 'credit_lines') {
    return (
      <CreditLinesDecision
        scenario={scenario}
        decision={decision}
        options={options}
        snapshot={snapshot}
        headingRef={headingRef}
        onChoose={onChoose}
      />
    );
  }
  if (decision.id === 'fraud_testing') {
    return (
      <FraudTestingDecision
        scenario={scenario}
        decision={decision}
        options={options}
        snapshot={snapshot}
        headingRef={headingRef}
        onChoose={onChoose}
      />
    );
  }
  if (decision.id === 'marketing') {
    return (
      <MarketingBetDecision
        scenario={scenario}
        decision={decision}
        options={options}
        snapshot={snapshot}
        headingRef={headingRef}
        onChoose={onChoose}
      />
    );
  }
  if (decision.id === 'burnout') {
    return (
      <RunningHotDecision
        scenario={scenario}
        decision={decision}
        options={options}
        snapshot={snapshot}
        flags={flags}
        headingRef={headingRef}
        onChoose={onChoose}
      />
    );
  }
  if (decision.id === 'go_no_go') {
    return (
      <GoNoGoDecision
        scenario={scenario}
        decision={decision}
        options={options}
        snapshot={snapshot}
        flags={flags}
        headingRef={headingRef}
        onChoose={onChoose}
      />
    );
  }

  const orderedStakeholders = orderStakeholdersBySeat(scenario.stakeholders);

  return (
    <section className="screen-card" aria-labelledby="decision-heading">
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
      <p className="lead-copy">{decision.brief}</p>

      <h2 className="section-heading">The Room</h2>
      <div className="two-col-grid">
        {orderedStakeholders.map((stakeholder) => (
          <article key={stakeholder.id} className="stakeholder-card">
            <div className="stakeholder-header">
              <div>
                <h3 className="stakeholder-name">{stakeholder.name}</h3>
                <p className="stakeholder-role">{stakeholder.role}</p>
              </div>
              <span className="mood-badge">
                {getStakeholderMoodLabel(scenario, snapshot.trust[stakeholder.id])}
              </span>
            </div>
            <p className="stakeholder-quote">“{decision.takes[stakeholder.id]}”</p>
          </article>
        ))}
      </div>

      <h2 className="section-heading">Your Call</h2>
      <div className="options-list">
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
