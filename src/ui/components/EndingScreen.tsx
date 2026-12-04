import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  METRIC_KEYS,
  type GameState,
  type MetricKey,
  type Scenario,
} from '../../../schema/types.js';
import { encodeRun, encodeRunCode } from '../../engine/replay.js';
import { computeBudgetBonus, finalResult } from '../../engine/scoring.js';
import {
  buildReplayUrl,
  formatBudget,
  formatLaunchVerdict,
  formatPivotalSummary,
  formatScoreValue,
  formatShareText,
  getMetricBandLabel,
  getPivotalCallDetails,
  getStakeholderEpilogue,
  getStakeholderMoodLabel,
} from '../format.js';
import { copyTextToClipboard } from '../replay.js';
import { orderStakeholdersBySeat } from '../scenes/featureFight.js';
import { EXECUTIVE_PORTRAITS } from '../scenes/featureFightAssets.js';
import { ExecutiveRoleIcon } from './RoleIcons.js';

const METRIC_LABELS: Record<MetricKey, string> = {
  readiness: 'Readiness',
  demand: 'Demand',
  morale: 'Morale',
  risk: 'Risk',
};

interface EndingScreenProps {
  scenario: Scenario;
  gameState: GameState;
  isReplay: boolean;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onRestart: () => void;
  onPlaySeed: (seed: number) => void;
  onWatchReplay: () => void;
  onBackToTitle: () => void;
}

export function EndingScreen({
  scenario,
  gameState,
  isReplay,
  headingRef,
  onRestart,
  onPlaySeed,
  onWatchReplay,
  onBackToTitle,
}: EndingScreenProps) {
  const result = finalResult(gameState, scenario);
  const verdictCopy = formatLaunchVerdict(result, gameState, scenario);
  const { bonus, modifier } = computeBudgetBonus(result.finals.budget, scenario);
  const runChoices = encodeRun(gameState);
  const runCode = encodeRunCode(gameState);
  const pivotal = getPivotalCallDetails(result, gameState, scenario);
  const pivotalLine = formatPivotalSummary(result, gameState, scenario);
  const bonusLabel = bonus > 0 ? `+${bonus}` : bonus < 0 ? String(bonus) : '0';
  const isDelayedLaunch = gameState.flags.includes('delayed_launch');

  const baseHref =
    typeof window !== 'undefined' ? window.location.href : undefined;
  const shareText = formatShareText(result, gameState, scenario, baseHref);
  const replayUrl = buildReplayUrl(gameState.seed, runChoices, baseHref);

  const [copyStatus, setCopyStatus] = useState<{
    kind: 'idle' | 'success' | 'error';
    message: string;
  }>({ kind: 'idle', message: '' });

  const shareTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const replayUrlInputRef = useRef<HTMLInputElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const announceCopyStatus = (kind: 'success' | 'error', message: string) => {
    if (copyTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
    if (typeof window === 'undefined') {
      setCopyStatus({ kind, message });
      return;
    }
    setCopyStatus({ kind: 'idle', message: '' });
    copyTimerRef.current = window.setTimeout(() => {
      copyTimerRef.current = null;
      setCopyStatus({ kind, message });
    }, 20);
  };

  const orderedStakeholders = orderStakeholdersBySeat(scenario.stakeholders);

  const pivotalImpactBadge =
    pivotal.impact > 0
      ? `+${pivotal.ptsText} ${pivotal.roundedAbsImpact === 1 ? 'pt' : 'pts'}`
      : pivotal.impact < 0
        ? `-${pivotal.ptsText} ${pivotal.roundedAbsImpact === 1 ? 'pt' : 'pts'}`
        : '0 pts';

  const pivotalTone =
    pivotal.impact > 0
      ? 'positive'
      : pivotal.impact < 0
        ? 'negative'
        : 'neutral';

  const handleCopyShareText = async () => {
    const copied = await copyTextToClipboard(shareText);
    if (copied) {
      announceCopyStatus('success', 'Share text copied to clipboard.');
      return;
    }
    shareTextareaRef.current?.focus();
    shareTextareaRef.current?.select();
    announceCopyStatus(
      'error',
      'Clipboard access was blocked. The share text below is selected — press Ctrl+C (or Cmd+C) to copy.',
    );
  };

  const handleCopyReplayUrl = async () => {
    const copied = await copyTextToClipboard(replayUrl);
    if (copied) {
      announceCopyStatus('success', 'Replay link copied to clipboard.');
      return;
    }
    replayUrlInputRef.current?.focus();
    replayUrlInputRef.current?.select();
    announceCopyStatus(
      'error',
      'Clipboard access was blocked. The replay link below is selected — press Ctrl+C (or Cmd+C) to copy.',
    );
  };

  return (
    <section
      className="screen-card results-card"
      aria-labelledby="ending-heading"
    >
      {isReplay && (
        <div className="results-replay-banner">
          <span>
            Viewing replayed quarter <code>{runCode}</code>
          </span>
          <button
            type="button"
            className="secondary-button results-replay-rewatch-btn"
            onClick={onWatchReplay}
          >
            Watch from Turn 1
          </button>
        </div>
      )}

      <header className={`results-verdict results-verdict--${result.tier.id}`}>
        <div className="results-eyebrow-row">
          <p className="eyebrow">Launch Outcome · {scenario.title}</p>
          {isDelayedLaunch && (
            <span className="results-pill results-pill--muted">
              Delayed Opening (+2 weeks)
            </span>
          )}
        </div>
        <h1
          id="ending-heading"
          ref={headingRef}
          tabIndex={-1}
          className="screen-heading results-verdict-title"
        >
          {result.tier.title}
        </h1>
        {result.tier.gateOnly && (
          <p className="results-gate-note">
            Regulatory gate triggered · Risk {result.finals.metrics.risk} (85+
            threshold)
          </p>
        )}
        <p className="lead-copy results-verdict-copy">{verdictCopy}</p>
      </header>

      <div className="results-summary-grid">
        <div className="results-stat-card">
          <span className="fact-label">Launch Score &amp; Reserve</span>
          <div className="results-score-row">
            <span className="results-score-num">
              {formatScoreValue(result.score, scenario)}
            </span>
            <span className="results-score-denom">/ 100</span>
          </div>
          <p className="results-stat-detail">
            <strong>{formatBudget(result.finals.budget)}</strong> reserve
            {modifier
              ? ` · ${modifier.text} (${bonusLabel} pts)`
              : ''}
          </p>
        </div>

        <div className="results-stat-card">
          <span className="fact-label">Leadership Archetype</span>
          <p className="results-archetype-title">{result.archetype.title}</p>
          <p className="results-stat-detail">{result.archetype.text}</p>
        </div>
      </div>

      <div className="results-pivotal">
        <div className="results-pivotal-header">
          <span className="fact-label">
            Pivotal Decision
            {pivotal.turn !== null && pivotal.weeks
              ? ` · Turn ${pivotal.turn} (${pivotal.weeks})`
              : ''}
          </span>
          <span className={`delta-chip delta-chip--${pivotalTone}`}>
            {pivotalImpactBadge}
          </span>
        </div>
        <p className="results-pivotal-copy">{pivotalLine}</p>
      </div>

      <h2 className="section-heading">Final Numbers &amp; Reserve</h2>
      <div className="results-metrics-grid">
        <div className="final-metric-box final-metric-box--reserve">
          <span className="fact-label">Reserve</span>
          <span className="final-metric-num">
            {formatBudget(result.finals.budget)}
          </span>
          <span className="final-metric-band">
            {bonusLabel} pts budget modifier
          </span>
        </div>
        {METRIC_KEYS.map((key) => {
          const val = result.finals.metrics[key];
          const isRisk = key === 'risk';
          return (
            <div key={key} className="final-metric-box">
              <span className="fact-label">{METRIC_LABELS[key]}</span>
              <span className="final-metric-num">{val}</span>
              <span className="final-metric-band">
                {getMetricBandLabel(scenario, key, val)}
              </span>
              <div className="metric-meter" aria-hidden="true">
                <span
                  className={`metric-meter-fill${isRisk ? ' metric-meter-fill--risk' : ''}`}
                  style={{ width: `${val}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <h2 className="section-heading">Leadership Room Epilogues</h2>
      <div className="epilogue-grid">
        {orderedStakeholders.map((stakeholder) => {
          const trustVal = result.finals.trust[stakeholder.id];
          const expression = trustVal >= 60 ? 'receptive' : 'guarded';
          return (
            <article key={stakeholder.id} className="stakeholder-card epilogue-card">
              <div className="epilogue-card-top">
                <img
                  src={EXECUTIVE_PORTRAITS[stakeholder.id][expression]}
                  alt=""
                  aria-hidden="true"
                  className="epilogue-portrait"
                />
                <div className="epilogue-header-text">
                  <div className="epilogue-name-row">
                    <ExecutiveRoleIcon
                      id={stakeholder.id}
                      size={16}
                      className="role-icon role-icon--compact"
                    />
                    <h3 className="stakeholder-name">{stakeholder.name}</h3>
                  </div>
                  <p className="stakeholder-role">{stakeholder.role}</p>
                  <span className="mood-badge epilogue-mood-badge">
                    {getStakeholderMoodLabel(scenario, trustVal)} · {trustVal}
                  </span>
                </div>
              </div>
              <p className="stakeholder-quote">
                {getStakeholderEpilogue(stakeholder, trustVal)}
              </p>
            </article>
          );
        })}
      </div>

      <section className="share-panel" aria-labelledby="share-heading">
        <div className="share-panel-header">
          <h2 id="share-heading" className="share-panel-title">
            Share &amp; Replay
          </h2>
          <p className="run-code-line">
            Run code: <code>{runCode}</code>
          </p>
        </div>

        <label htmlFor="share-text-box" className="share-field-label">
          Shareable summary
        </label>
        <textarea
          id="share-text-box"
          ref={shareTextareaRef}
          className="share-textarea"
          readOnly
          rows={5}
          value={shareText}
        />

        <div className="share-actions-row">
          <button
            type="button"
            className="primary-button"
            onClick={handleCopyShareText}
          >
            Copy share text
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={handleCopyReplayUrl}
          >
            Copy replay link
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={onWatchReplay}
          >
            Watch step-by-step replay
          </button>
        </div>

        <p
          className={`copy-status${copyStatus.kind === 'error' ? ' copy-status--error' : copyStatus.kind === 'success' ? ' copy-status--success' : ''}`}
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {copyStatus.message}
        </p>

        <div className="replay-url-row">
          <label htmlFor="replay-url-input" className="share-field-label">
            Step-by-step replay URL
          </label>
          <input
            id="replay-url-input"
            ref={replayUrlInputRef}
            type="text"
            className="replay-url-input"
            readOnly
            value={replayUrl}
          />
        </div>
      </section>

      <div className="actions-row results-footer-actions">
        <button type="button" className="primary-button" onClick={onRestart}>
          Start a fresh quarter
        </button>
        <button
          type="button"
          className="secondary-button"
          onClick={() => onPlaySeed(gameState.seed)}
        >
          Play seed #{gameState.seed} again
        </button>
        <button
          type="button"
          className="secondary-button"
          onClick={onBackToTitle}
        >
          Back to title
        </button>
      </div>
    </section>
  );
}
