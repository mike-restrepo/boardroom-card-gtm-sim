import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import type {
  Decision,
  Scenario,
  StakeholderId,
} from '../../../schema/types.js';
import { getStakeholderMoodLabel } from '../format.js';
import {
  STAKEHOLDER_FIRST_NAMES,
  orderStakeholdersBySeat,
} from '../scenes/featureFight.js';
import { EXECUTIVE_PORTRAITS } from '../scenes/featureFightAssets.js';
import type { DisplaySnapshot } from '../session.js';
import { ExecutiveRoleIcon } from './RoleIcons.js';

export interface MobileBriefDisclosure {
  summary: string;
  content: ReactNode;
}

interface MobileRoomStageProps {
  scenario: Scenario;
  decision: Decision;
  snapshot: DisplaySnapshot;
  defaultSeat: StakeholderId;
  resetKey: string;
  stageAriaLabel: string;
  getExpression: (id: StakeholderId) => 'receptive' | 'guarded';
  isLead?: (id: StakeholderId) => boolean;
  getTabSublabel?: (id: StakeholderId, mood: string) => string;
  getTabStanceAria?: (id: StakeholderId) => string;
  getStanceLabel?: (id: StakeholderId) => string;
  renderSpeakerProp?: (id: StakeholderId) => ReactNode;
  briefDisclosure?: MobileBriefDisclosure;
}

/**
 * Shared mobile active-speaker stage for Turns 1-6.
 * Keeps the active speaker, their take, and the 4-seat switcher immediately
 * visible near the top of 375x812 viewports, with optional scene briefs
 * tucked into a native disclosure below the speaker card.
 */
export function MobileRoomStage({
  scenario,
  decision,
  snapshot,
  defaultSeat,
  resetKey,
  stageAriaLabel,
  getExpression,
  isLead,
  getTabSublabel,
  getTabStanceAria,
  getStanceLabel,
  renderSpeakerProp,
  briefDisclosure,
}: MobileRoomStageProps) {
  const orderedStakeholders = orderStakeholdersBySeat(scenario.stakeholders);
  const [activeSeat, setActiveSeat] = useState<StakeholderId>(defaultSeat);
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>('');
  const prevResetKeyRef = useRef<string>(resetKey);
  const tabRefs = useRef<Partial<Record<StakeholderId, HTMLButtonElement | null>>>(
    {},
  );

  useEffect(() => {
    if (prevResetKeyRef.current !== resetKey) {
      prevResetKeyRef.current = resetKey;
      setActiveSeat(defaultSeat);
      setLiveAnnouncement('');
    }
  }, [resetKey, defaultSeat]);

  const activeStakeholder =
    orderedStakeholders.find((s) => s.id === activeSeat) ??
    orderedStakeholders[0]!;
  const activeMood = getStakeholderMoodLabel(
    scenario,
    snapshot.trust[activeStakeholder.id],
  );
  const activeStance = getStanceLabel?.(activeStakeholder.id);
  const activeIsLead = isLead ? isLead(activeStakeholder.id) : false;
  const activeProp = renderSpeakerProp?.(activeStakeholder.id);

  const selectSeat = (id: StakeholderId) => {
    setActiveSeat(id);
    const nextStakeholder = orderedStakeholders.find((s) => s.id === id);
    if (!nextStakeholder) {
      return;
    }
    const nextMood = getStakeholderMoodLabel(scenario, snapshot.trust[id]);
    const nextStance = getStanceLabel?.(id);
    const stancePart = nextStance ? `, ${nextStance}` : '';
    setLiveAnnouncement(
      `${nextStakeholder.name}, ${nextStakeholder.role}, ${nextMood}${stancePart}. ${decision.takes[id]}`,
    );
  };

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    const count = orderedStakeholders.length;
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % count;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + count) % count;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = count - 1;
    }
    if (nextIndex === null) {
      return;
    }
    event.preventDefault();
    const nextStakeholder = orderedStakeholders[nextIndex];
    if (!nextStakeholder) {
      return;
    }
    selectSeat(nextStakeholder.id);
    tabRefs.current[nextStakeholder.id]?.focus({ preventScroll: true });
  };

  const panelClassNames = [
    'mobile-focus-card',
    activeProp ? 'mobile-focus-card--with-prop' : 'mobile-focus-card--compact',
    activeIsLead || !getStanceLabel ? 'mobile-focus-card--lead' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section className="mobile-room-stage" aria-label={stageAriaLabel}>
      <h2 className="sr-only">The Room</h2>

      <div
        className="seat-switcher"
        role="tablist"
        aria-label="Choose executive to focus"
      >
        {orderedStakeholders.map((stakeholder, index) => {
          const isSelected = stakeholder.id === activeStakeholder.id;
          const expression = getExpression(stakeholder.id);
          const portrait = EXECUTIVE_PORTRAITS[stakeholder.id][expression];
          const mood = getStakeholderMoodLabel(
            scenario,
            snapshot.trust[stakeholder.id],
          );
          const leadSeat = isLead ? isLead(stakeholder.id) : false;
          const tabSublabel = getTabSublabel
            ? getTabSublabel(stakeholder.id, mood)
            : mood;
          const stanceAria = getTabStanceAria
            ? getTabStanceAria(stakeholder.id)
            : '';

          return (
            <button
              key={stakeholder.id}
              ref={(el) => {
                tabRefs.current[stakeholder.id] = el;
              }}
              type="button"
              role="tab"
              id={`seat-tab-${stakeholder.id}`}
              aria-selected={isSelected}
              aria-controls="seat-focus-panel"
              aria-label={`${stakeholder.name}, ${stakeholder.role}, ${mood}${stanceAria}`}
              tabIndex={isSelected ? 0 : -1}
              className={[
                'seat-tab',
                leadSeat ? 'seat-tab--lead' : '',
                isSelected ? 'seat-tab--active' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => selectSeat(stakeholder.id)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
            >
              <img
                src={portrait}
                alt=""
                aria-hidden="true"
                className="seat-tab-avatar"
              />
              <span className="seat-tab-name-row">
                <ExecutiveRoleIcon
                  id={stakeholder.id}
                  size={13}
                  className="role-icon role-icon--tab"
                />
                <span className="seat-tab-name">
                  {STAKEHOLDER_FIRST_NAMES[stakeholder.id]}
                </span>
              </span>
              <span className="seat-tab-mood">{tabSublabel}</span>
            </button>
          );
        })}
      </div>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      <article
        id="seat-focus-panel"
        role="tabpanel"
        aria-labelledby={`seat-tab-${activeStakeholder.id}`}
        tabIndex={0}
        className={panelClassNames}
      >
        <div className="mobile-speaking-bar">
          <span className="mobile-speaking-eyebrow">Speaking now</span>
          <span className="mood-badge">{activeMood}</span>
        </div>

        {activeProp ? (
          <div className="mobile-focus-top">
            <div className="mobile-focus-speaker">
              <img
                src={
                  EXECUTIVE_PORTRAITS[activeStakeholder.id][
                    getExpression(activeStakeholder.id)
                  ]
                }
                alt={`${activeStakeholder.name}, ${activeStakeholder.role}`}
                className="mobile-focus-portrait"
              />
              <div className="mobile-focus-id">
                <h3 className="stakeholder-name">{activeStakeholder.name}</h3>
                <p className="stakeholder-role">{activeStakeholder.role}</p>
              </div>
            </div>
            <div className="mobile-focus-prop">{activeProp}</div>
          </div>
        ) : (
          <div className="mobile-focus-compact-top">
            <img
              src={
                EXECUTIVE_PORTRAITS[activeStakeholder.id][
                  getExpression(activeStakeholder.id)
                ]
              }
              alt={`${activeStakeholder.name}, ${activeStakeholder.role}`}
              className="mobile-focus-portrait mobile-focus-portrait--compact"
            />
            <div className="mobile-focus-id">
              <h3 className="stakeholder-name">{activeStakeholder.name}</h3>
              <p className="stakeholder-role">
                {activeStakeholder.role}
                {activeStance ? (
                  <>
                    {' · '}
                    <span className="mobile-stance-inline">{activeStance}</span>
                  </>
                ) : null}
              </p>
            </div>
          </div>
        )}

        <p className="stakeholder-quote mobile-focus-quote">
          “{decision.takes[activeStakeholder.id]}”
        </p>
      </article>

      {briefDisclosure && (
        <details className="mobile-brief-disclosure">
          <summary className="mobile-brief-disclosure-summary">
            <span className="mobile-brief-disclosure-title">
              {briefDisclosure.summary}
            </span>
            <span className="mobile-brief-disclosure-cue" aria-hidden="true">
              Details
            </span>
          </summary>
          <div className="mobile-brief-disclosure-body">
            {briefDisclosure.content}
          </div>
        </details>
      )}
    </section>
  );
}
