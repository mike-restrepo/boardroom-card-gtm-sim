import { useEffect, useMemo, useRef, useState } from 'react';
import { loadBundledDaylineScenario } from '../content/browser.js';
import {
  availableEventChoices,
  availableOptions,
  currentDecision,
  currentEvent,
} from '../engine/reducer.js';
import { encodeRun } from '../engine/replay.js';
import { DecisionScreen } from './components/DecisionScreen.js';
import { EndingScreen } from './components/EndingScreen.js';
import { InteractiveEventScreen } from './components/InteractiveEventScreen.js';
import { IntroScreen } from './components/IntroScreen.js';
import { ReplayBar } from './components/ReplayBar.js';
import { ResultScreen } from './components/ResultScreen.js';
import { StatusBar } from './components/StatusBar.js';
import { TitleScreen } from './components/TitleScreen.js';
import { resolveSessionTimeLabels } from './format.js';
import { resolveSyncedUrl, validateReplayFromInput } from './replay.js';
import {
  advanceStep,
  beginQuarter,
  chooseDecision,
  chooseEventOption,
  clearReplayError,
  createInitialSessionFromUrl,
  createReplaySession,
  getNextReplayChoice,
  jumpReplayToEnding,
  playSeedFresh,
  restartQuarter,
  returnToTitle,
  startIntro,
  stepReplay,
  type PlaySession,
} from './session.js';

function syncUrlQuery(params: { seed: number; run?: string } | null) {
  if (typeof window === 'undefined') {
    return;
  }
  const nextUrl = resolveSyncedUrl(window.location.href, params);
  if (nextUrl !== null) {
    window.history.replaceState({}, '', nextUrl);
  }
}

export function App() {
  const scenario = useMemo(() => loadBundledDaylineScenario(), []);
  const [session, setSession] = useState<PlaySession>(() => {
    const search =
      typeof window !== 'undefined' ? window.location.search : '';
    return createInitialSessionFromUrl(scenario, search);
  });
  const [replayErrorSeq, setReplayErrorSeq] = useState(0);

  const headingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    if (session.transitionId === 0) {
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [session.transitionId]);

  const showStatusBar =
    session.step.kind === 'decision' ||
    session.step.kind === 'decision_result' ||
    session.step.kind === 'resolved_event' ||
    session.step.kind === 'interactive_event';

  const showReplayBar =
    session.replay !== null && session.step.kind !== 'ending';

  const activeDecision =
    session.step.kind === 'decision'
      ? currentDecision(session.gameState, scenario)
      : undefined;
  const activeTurnRecord =
    session.step.kind === 'decision_result'
      ? session.gameState.turnHistory[session.step.turnIndex]
      : undefined;
  const isIllustratedScene =
    activeDecision?.id === 'scope' ||
    activeDecision?.id === 'credit_lines' ||
    activeDecision?.id === 'fraud_testing' ||
    activeDecision?.id === 'marketing' ||
    activeDecision?.id === 'burnout' ||
    activeDecision?.id === 'go_no_go' ||
    activeTurnRecord?.decisionId === 'scope' ||
    activeTurnRecord?.decisionId === 'credit_lines' ||
    activeTurnRecord?.decisionId === 'fraud_testing' ||
    activeTurnRecord?.decisionId === 'marketing' ||
    activeTurnRecord?.decisionId === 'burnout' ||
    activeTurnRecord?.decisionId === 'go_no_go';
  const isOpeningScreen =
    session.step.kind === 'title' || session.step.kind === 'intro';
  const isEndingScreen = session.step.kind === 'ending';

  const shellClassName = isIllustratedScene
    ? 'app-shell app-shell--scene'
    : isEndingScreen
      ? 'app-shell app-shell--results'
      : isOpeningScreen
        ? 'app-shell app-shell--opening'
        : 'app-shell';

  const { statusTimeLabel, eventTimeLabel } = resolveSessionTimeLabels(
    session,
    scenario,
  );

  const handleRestart = () => {
    syncUrlQuery(null);
    setSession((prev) => restartQuarter(prev, scenario));
  };

  const handleBackToTitle = () => {
    syncUrlQuery(null);
    setSession((prev) => returnToTitle(prev, scenario));
  };

  const handlePlaySeedFresh = (seed: number) => {
    syncUrlQuery({ seed });
    setSession((prev) => playSeedFresh(prev, scenario, seed));
  };

  const handleDismissReplayError = () => {
    syncUrlQuery(
      session.initialSeedFromUrl !== null
        ? { seed: session.initialSeedFromUrl }
        : null,
    );
    setSession((prev) => clearReplayError(prev));
  };

  const handleStartIntro = () => {
    if (session.replayError) {
      syncUrlQuery(
        session.initialSeedFromUrl !== null
          ? { seed: session.initialSeedFromUrl }
          : null,
      );
    }
    setSession((prev) => startIntro(prev));
  };

  const handleSubmitReplayInput = (rawInput: string) => {
    const validation = validateReplayFromInput(scenario, rawInput);
    if (!validation.ok) {
      setReplayErrorSeq((n) => n + 1);
      setSession((prev) => ({
        ...prev,
        replayError: {
          kind: validation.kind,
          title: validation.title,
          message: validation.message,
          seed: validation.seed,
          rawInput: validation.rawInput,
        },
      }));
      return;
    }
    syncUrlQuery({ seed: validation.seed, run: validation.run });
    setSession((prev) =>
      createReplaySession(
        scenario,
        validation.seed,
        validation.run,
        prev.transitionId + 1,
      ),
    );
  };

  const handleWatchCurrentReplay = () => {
    const run = encodeRun(session.gameState);
    if (!run) {
      return;
    }
    syncUrlQuery({ seed: session.gameState.seed, run });
    setSession((prev) =>
      createReplaySession(
        scenario,
        prev.gameState.seed,
        run,
        prev.transitionId + 1,
      ),
    );
  };

  const renderMainScreen = () => {
    switch (session.step.kind) {
      case 'title':
        return (
          <TitleScreen
            scenario={scenario}
            seedFromUrl={session.initialSeedFromUrl}
            replayError={session.replayError}
            replayErrorSeq={replayErrorSeq}
            headingRef={headingRef}
            onStart={handleStartIntro}
            onStartFreshRandom={handleRestart}
            onPlaySeedFresh={handlePlaySeedFresh}
            onSubmitReplayInput={handleSubmitReplayInput}
            onDismissReplayError={handleDismissReplayError}
          />
        );

      case 'intro':
        return (
          <IntroScreen
            scenario={scenario}
            headingRef={headingRef}
            onBegin={() => setSession((prev) => beginQuarter(prev))}
          />
        );

      case 'decision': {
        const decision = currentDecision(session.gameState, scenario);
        if (!decision) {
          return null;
        }
        const rawOptions = availableOptions(session.gameState, scenario);
        const recordedChoice = getNextReplayChoice(session);
        const options =
          recordedChoice !== null
            ? rawOptions.map(({ option, enabled }) =>
                option.id === recordedChoice
                  ? {
                      option: {
                        ...option,
                        label: `${option.label} (Recorded)`,
                      },
                      enabled,
                    }
                  : {
                      option: {
                        ...option,
                        requiresText:
                          'Replay mode — advance with Next step or select the recorded call.',
                      },
                      enabled: false,
                    },
              )
            : rawOptions;

        return (
          <DecisionScreen
            key={`${decision.id}-${session.gameState.seed}-${session.replay ? 'replay' : 'play'}`}
            scenario={scenario}
            decision={decision}
            options={options}
            snapshot={session.snapshot}
            flags={session.gameState.flags}
            headingRef={headingRef}
            onChoose={(optionId) =>
              setSession((prev) => chooseDecision(prev, optionId, scenario))
            }
          />
        );
      }

      case 'decision_result':
      case 'resolved_event':
        return (
          <ResultScreen
            scenario={scenario}
            session={session}
            eventTimeLabel={eventTimeLabel}
            headingRef={headingRef}
            onAdvance={() => setSession((prev) => advanceStep(prev))}
          />
        );

      case 'interactive_event': {
        const event = currentEvent(session.gameState, scenario);
        if (!event) {
          return null;
        }
        const choices = availableEventChoices(session.gameState, scenario);
        const recordedChoice = getNextReplayChoice(session);
        return (
          <InteractiveEventScreen
            event={event}
            choices={choices}
            pendingEvent={session.gameState.pendingEvent}
            eventTimeLabel={eventTimeLabel}
            recordedChoiceId={recordedChoice}
            headingRef={headingRef}
            onChoose={(choiceId) =>
              setSession((prev) => chooseEventOption(prev, choiceId, scenario))
            }
          />
        );
      }

      case 'ending':
        return (
          <EndingScreen
            scenario={scenario}
            gameState={session.gameState}
            isReplay={session.replay !== null}
            headingRef={headingRef}
            onRestart={handleRestart}
            onPlaySeed={handlePlaySeedFresh}
            onWatchReplay={handleWatchCurrentReplay}
            onBackToTitle={handleBackToTitle}
          />
        );
    }
  };

  return (
    <div className={shellClassName}>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      {showReplayBar && (
        <ReplayBar
          scenario={scenario}
          session={session}
          onNextStep={() => setSession((prev) => stepReplay(prev, scenario))}
          onJumpToEnding={() =>
            setSession((prev) => jumpReplayToEnding(prev, scenario))
          }
          onPlaySeedFresh={handlePlaySeedFresh}
          onExitReplay={handleBackToTitle}
        />
      )}
      {showStatusBar && (
        <StatusBar
          scenario={scenario}
          snapshot={session.snapshot}
          timeLabel={statusTimeLabel}
          showStakeholderMoods={session.step.kind !== 'decision'}
        />
      )}
      <main id="main-content" tabIndex={-1}>
        {renderMainScreen()}
      </main>
    </div>
  );
}
