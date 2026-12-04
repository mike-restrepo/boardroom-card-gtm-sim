import type { RefObject } from 'react';
import type {
  AvailableEventChoice,
  ChoiceEvent,
  ChoiceLetter,
  EventChoiceId,
  PendingEventState,
} from '../../../schema/types.js';

interface InteractiveEventScreenProps {
  event: ChoiceEvent;
  choices: AvailableEventChoice[];
  pendingEvent: PendingEventState | null;
  eventTimeLabel: string;
  recordedChoiceId?: ChoiceLetter | null;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onChoose: (choiceId: EventChoiceId) => void;
}

export function InteractiveEventScreen({
  event,
  choices,
  pendingEvent,
  eventTimeLabel,
  recordedChoiceId = null,
  headingRef,
  onChoose,
}: InteractiveEventScreenProps) {
  const kindLabel =
    pendingEvent?.kind === 'scheduled'
      ? 'Scheduled Event'
      : 'Unexpected Event';

  return (
    <section className="screen-card" aria-labelledby="event-heading">
      <p className="eyebrow">
        {kindLabel} · {eventTimeLabel} · Response Required
      </p>
      <h1
        id="event-heading"
        ref={headingRef}
        tabIndex={-1}
        className="screen-heading"
      >
        {event.title}
      </h1>
      <p className="lead-copy">{event.text}</p>

      <h2 className="section-heading">How Do You Respond?</h2>
      <div className="options-list">
        {choices.map(({ choice, enabled }) => {
          const isRecordedChoice = recordedChoiceId === choice.id;
          const effectiveEnabled =
            recordedChoiceId !== null ? isRecordedChoice && enabled : enabled;
          const disabledReason =
            recordedChoiceId !== null && !isRecordedChoice
              ? 'Replay mode — advance with Next step or select the recorded response.'
              : choice.requiresText ?? 'Requirements not met.';

          return (
            <button
              key={choice.id}
              type="button"
              className={`option-button${isRecordedChoice ? ' option-button--recorded' : ''}`}
              disabled={!effectiveEnabled}
              onClick={() => onChoose(choice.id)}
            >
              <span className="option-title-line">
                <span className="option-letter">{choice.id}</span>
                <span>{choice.label}</span>
                {isRecordedChoice && (
                  <span className="recorded-choice-pill">Recorded</span>
                )}
              </span>
              {!effectiveEnabled && (
                <span className="option-disabled-reason">
                  Unavailable: {disabledReason}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
