import { METRIC_KEYS, type MetricKey, type Scenario } from '../../../schema/types.js';
import {
  formatBudget,
  getMetricBandLabel,
  getStakeholderMoodLabel,
} from '../format.js';
import { orderStakeholdersBySeat } from '../scenes/featureFight.js';
import type { DisplaySnapshot } from '../session.js';
import { ExecutiveRoleIcon } from './RoleIcons.js';

const METRIC_LABELS: Record<MetricKey, string> = {
  readiness: 'Readiness',
  demand: 'Demand',
  morale: 'Morale',
  risk: 'Risk',
};

interface StatusBarProps {
  scenario: Scenario;
  snapshot: DisplaySnapshot;
  timeLabel: string;
  showStakeholderMoods: boolean;
}

export function StatusBar({
  scenario,
  snapshot,
  timeLabel,
  showStakeholderMoods,
}: StatusBarProps) {
  return (
    <header className="status-bar" aria-label="Quarter status">
      <div className="status-top">
        <span className="status-turn">
          Turn {snapshot.turn} of {scenario.decisions.length} · {timeLabel}
        </span>
        <span className="status-budget">
          Budget: {formatBudget(snapshot.budget)}
        </span>
      </div>

      <div className="status-metrics">
        {METRIC_KEYS.map((key) => (
          <div key={key} className="status-metric">
            <span className="status-metric-label">{METRIC_LABELS[key]}</span>
            <span className="status-metric-value">
              {getMetricBandLabel(scenario, key, snapshot.metrics[key])}
            </span>
          </div>
        ))}
      </div>

      {showStakeholderMoods && (
        <div
          className="status-moods"
          role="group"
          aria-label="Leadership room mood"
        >
          {orderStakeholdersBySeat(scenario.stakeholders).map((stakeholder) => (
            <span key={stakeholder.id} className="status-mood-item">
              <ExecutiveRoleIcon
                id={stakeholder.id}
                size={15}
                className="role-icon role-icon--compact"
              />
              <span>
                <strong>{stakeholder.name}</strong>
                <span className="sr-only"> ({stakeholder.role})</span>:{' '}
                {getStakeholderMoodLabel(scenario, snapshot.trust[stakeholder.id])}
              </span>
            </span>
          ))}
        </div>
      )}
    </header>
  );
}
