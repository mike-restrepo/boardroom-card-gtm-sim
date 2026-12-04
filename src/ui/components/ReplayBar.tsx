import type { Scenario } from '../../../schema/types.js';
import { currentDecision, currentEvent } from '../../engine/reducer.js';
import { getNextReplayChoice, type PlaySession } from '../session.js';

interface ReplayBarProps {
  scenario: Scenario;
  session: PlaySession;
  onNextStep: () => void;
  onJumpToEnding: () => void;
  onPlaySeedFresh: (seed: number) => void;
  onExitReplay: () => void;
}

export function ReplayBar({
  scenario,
  session,
  onNextStep,
  onJumpToEnding,
  onPlaySeedFresh,
  onExitReplay,
}: ReplayBarProps) {
  const replay = session.replay;
  if (!replay) {
    return null;
  }

  const nextLetter = getNextReplayChoice(session);
  const totalCalls = replay.run.length;

  let stepDescription = `Reviewing step ${Math.min(replay.nextChoiceIndex, totalCalls)} of ${totalCalls}`;
  if (session.step.kind === 'decision' && nextLetter) {
    const decision = currentDecision(session.gameState, scenario);
    const option = decision?.options.find((o) => o.id === nextLetter);
    stepDescription = option
      ? `Call ${replay.nextChoiceIndex + 1} of ${totalCalls} · Recorded call: ${option.id} — ${option.label}`
      : `Call ${replay.nextChoiceIndex + 1} of ${totalCalls} · Recorded call: ${nextLetter}`;
  } else if (session.step.kind === 'interactive_event' && nextLetter) {
    const event = currentEvent(session.gameState, scenario);
    const choice = event?.choices.find((c) => c.id === nextLetter);
    stepDescription = choice
      ? `Call ${replay.nextChoiceIndex + 1} of ${totalCalls} · Recorded response: ${choice.id} — ${choice.label}`
      : `Call ${replay.nextChoiceIndex + 1} of ${totalCalls} · Recorded response: ${nextLetter}`;
  } else if (
    session.step.kind === 'decision_result' ||
    session.step.kind === 'resolved_event'
  ) {
    stepDescription = `Consequence after call ${replay.nextChoiceIndex} of ${totalCalls}`;
  }

  return (
    <aside className="replay-bar" aria-label="Step-by-step replay controls">
      <div className="replay-bar-copy">
        <span className="replay-bar-badge">
          Replay · <code>{replay.runCode}</code>
        </span>
        <span className="replay-bar-step">{stepDescription}</span>
      </div>
      <div className="replay-bar-actions">
        <button
          type="button"
          className="primary-button replay-bar-btn"
          onClick={onNextStep}
        >
          Next step
        </button>
        <button
          type="button"
          className="secondary-button replay-bar-btn"
          onClick={onJumpToEnding}
        >
          Jump to results
        </button>
        <button
          type="button"
          className="secondary-button replay-bar-btn"
          onClick={() => onPlaySeedFresh(session.gameState.seed)}
        >
          Play seed #{session.gameState.seed} fresh
        </button>
        <button
          type="button"
          className="secondary-button replay-bar-btn"
          onClick={onExitReplay}
        >
          Exit replay
        </button>
      </div>
    </aside>
  );
}
