import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';
import type { Scenario } from '../../../schema/types.js';
import type { ReplayError } from '../replay.js';
import { morningTrainArt } from '../scenes/openingAssets.js';

interface TitleScreenProps {
  scenario: Scenario;
  seedFromUrl: number | null;
  replayError: ReplayError | null;
  replayErrorSeq?: number;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onStart: () => void;
  onStartFreshRandom: () => void;
  onPlaySeedFresh: (seed: number) => void;
  onSubmitReplayInput: (rawInput: string) => void;
  onDismissReplayError: () => void;
}

export function TitleScreen({
  scenario,
  seedFromUrl,
  replayError,
  replayErrorSeq = 0,
  headingRef,
  onStart,
  onStartFreshRandom,
  onPlaySeedFresh,
  onSubmitReplayInput,
  onDismissReplayError,
}: TitleScreenProps) {
  const [showReplayForm, setShowReplayForm] = useState(() => replayError !== null);
  const [replayInput, setReplayInput] = useState(
    () => replayError?.rawInput ?? '',
  );
  const startButtonRef = useRef<HTMLButtonElement | null>(null);
  const errorBannerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (replayError) {
      setShowReplayForm(true);
      setReplayInput(replayError.rawInput);
    }
  }, [replayError]);

  useEffect(() => {
    if (replayError && replayErrorSeq > 0) {
      errorBannerRef.current?.focus();
    }
  }, [replayError, replayErrorSeq]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmitReplayInput(replayInput);
  };

  const handleDismissError = () => {
    onDismissReplayError();
    startButtonRef.current?.focus();
  };

  return (
    <section
      className="screen-card title-hero-card"
      aria-labelledby="title-heading"
    >
      <div className="title-hero-media" aria-hidden="true">
        <img
          src={morningTrainArt}
          alt=""
          className="title-hero-img"
        />
        <div className="title-hero-scrim" />
      </div>

      <div className="title-hero-content">
        <p className="eyebrow">Boardroom · Product Leadership Simulation</p>
        <h1
          id="title-heading"
          ref={headingRef}
          tabIndex={-1}
          className="screen-heading"
        >
          {scenario.title}
        </h1>
        <p className="lead-copy">
          <strong>{scenario.company.brand}</strong> — {scenario.company.pitch}
        </p>
        <p className="body-copy">
          You play as <strong>{scenario.playerRole}</strong>. Over one quarter
          (six two-week turns), you make the launch calls while four executives
          push for what they care about. The company, card, and characters are fictional.
        </p>
        {seedFromUrl !== null && !replayError && (
          <p className="seed-note">
            Seeded run loaded: <strong>#{seedFromUrl}</strong>
          </p>
        )}

        {replayError && (
          <div
            key={replayErrorSeq}
            ref={errorBannerRef}
            tabIndex={-1}
            className="replay-error-banner"
            role="alert"
            aria-atomic="true"
            aria-labelledby="replay-error-title"
          >
            <h2 id="replay-error-title" className="replay-error-title">
              {replayError.title}
            </h2>
            <p id="replay-error-message" className="replay-error-message">
              {replayError.message}
            </p>
            <div className="replay-error-actions">
              {replayError.seed !== null && (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => onPlaySeedFresh(replayError.seed!)}
                >
                  Play seed #{replayError.seed} fresh
                </button>
              )}
              <button
                type="button"
                className="secondary-button"
                onClick={onStartFreshRandom}
              >
                Start a fresh quarter
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={handleDismissError}
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        <div className="actions-row">
          <button
            ref={startButtonRef}
            type="button"
            className="primary-button"
            onClick={onStart}
          >
            Start the quarter
          </button>
          <button
            type="button"
            className="secondary-button"
            aria-expanded={showReplayForm}
            aria-controls="replay-entry-panel"
            onClick={() => setShowReplayForm((prev) => !prev)}
          >
            {showReplayForm ? 'Hide replay entry' : 'Replay a run'}
          </button>
        </div>

        {showReplayForm && (
          <form
            id="replay-entry-panel"
            className="replay-panel"
            onSubmit={handleSubmit}
          >
            <label htmlFor="replay-code-input" className="replay-panel-label">
              Run code or replay link
            </label>
            <div className="replay-panel-row">
              <input
                id="replay-code-input"
                type="text"
                className="replay-text-input"
                value={replayInput}
                onChange={(e) => setReplayInput(e.target.value)}
                placeholder="e.g. 1237-BABBAAC"
                autoComplete="off"
                spellCheck={false}
                aria-invalid={replayError !== null ? true : undefined}
                aria-describedby={
                  replayError
                    ? 'replay-error-message replay-panel-hint'
                    : 'replay-panel-hint'
                }
              />
              <button type="submit" className="primary-button">
                Replay run
              </button>
            </div>
            <p id="replay-panel-hint" className="replay-panel-hint">
              Paste a run code like <code>1237-BABBAAC</code> or a{' '}
              <code>?seed=…&amp;run=…</code> link to step through a completed
              quarter.
            </p>
          </form>
        )}
      </div>
    </section>
  );
}
