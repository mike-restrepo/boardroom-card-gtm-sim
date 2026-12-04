import type {
  DecisionOptionId,
  Scenario,
  StakeholderId,
  TurnRecord,
} from '../../../schema/types.js';
import { formatChangeArrows, getStakeholderMoodLabel } from '../format.js';
import { orderStakeholdersBySeat } from '../scenes/featureFight.js';
import { EXECUTIVE_PORTRAITS } from '../scenes/featureFightAssets.js';
import type { DisplaySnapshot } from '../session.js';

interface ExecutiveReactionStripProps {
  scenario: Scenario;
  turnRecord: TurnRecord;
  snapshot: DisplaySnapshot;
  getExpression: (
    id: StakeholderId,
    trustDelta: number,
    optionId: DecisionOptionId,
  ) => 'receptive' | 'guarded';
}

/**
 * Shared "Around the Table" reaction strip across all six turn result screens.
 */
export function ExecutiveReactionStrip({
  scenario,
  turnRecord,
  snapshot,
  getExpression,
}: ExecutiveReactionStripProps) {
  const orderedStakeholders = orderStakeholdersBySeat(scenario.stakeholders);

  return (
    <>
      <h2 className="section-heading">Around the Table</h2>
      <div className="reaction-strip" role="list" aria-label="Executive reactions">
        {orderedStakeholders.map((stakeholder) => {
          const trustDelta = turnRecord.decisionDelta.trust[stakeholder.id];
          const expression = getExpression(
            stakeholder.id,
            trustDelta,
            turnRecord.optionId,
          );
          const portrait = EXECUTIVE_PORTRAITS[stakeholder.id][expression];
          const mood = getStakeholderMoodLabel(
            scenario,
            snapshot.trust[stakeholder.id],
          );
          const arrows = formatChangeArrows(trustDelta);

          return (
            <article
              key={stakeholder.id}
              role="listitem"
              className="reaction-card"
              data-stakeholder={stakeholder.id}
              data-expression={expression}
            >
              <img
                src={portrait}
                alt={`${stakeholder.name} looks ${expression}`}
                className="reaction-portrait"
              />
              <div className="reaction-meta">
                <h3 className="reaction-name">{stakeholder.name}</h3>
                <p className="reaction-role">{stakeholder.role}</p>
                <div className="reaction-badges">
                  <span className="mood-badge">{mood}</span>
                  {arrows && (
                    <span
                      className={
                        arrows.direction === 'up'
                          ? 'trust-delta-badge trust-delta-badge--up'
                          : 'trust-delta-badge trust-delta-badge--down'
                      }
                    >
                      <span aria-hidden="true">{arrows.symbol}</span>
                      <span className="sr-only">Trust {arrows.label}</span>
                    </span>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
