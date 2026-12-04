import { formatBudget } from '../../format.js';
import {
  getRunningHotHeaderBadge,
  type RunningHotBoardMode,
  type RunningHotContext,
} from '../../scenes/runningHot.js';

interface TeamRetentionBoardProps {
  mode: RunningHotBoardMode;
  budgetK: number;
  retentionCostK: number;
  context: RunningHotContext;
  className?: string;
}

function getBoardAriaLabel(
  mode: RunningHotBoardMode,
  budgetK: number,
  retentionCostK: number,
  context: RunningHotContext,
): string {
  const reserve = formatBudget(budgetK);
  const bonus = formatBudget(retentionCostK);
  const stateSummary =
    context.teamState === 'exhausted'
      ? 'Team has worked four straight crunch weekends and two senior engineers are interviewing elsewhere.'
      : context.hasDebitRailsBreakthrough
        ? 'Team is healthy after reusing debit-card rails, with crunch ahead and two senior leads fielding recruiter calls.'
        : 'Team is healthy so far, with weekend crunch ahead and two senior engineers fielding recruiter calls.';

  switch (mode) {
    case 'pending': {
      const scopeDetail = context.earlyPayDeferred
        ? 'trims secondary polish while keeping virtual card and 3% cashback'
        : 'drops stretch features';
      const bonusDetail =
        budgetK >= retentionCostK
          ? `spends ${bonus}, leaves ${formatBudget(budgetK - retentionCostK)}`
          : `unavailable, requires ${bonus} remaining`;
      return `Marcus's sprint and retention brief with ${reserve} in launch reserve. ${stateSummary} Compares Option A ban weekend work (no spend, ${scopeDetail}), Option B retention bonuses (${bonusDetail}, keeps full scope), and Option C push through for four more weeks (no spend, full effort, attrition risk).`;
    }
    case 'protect_weekends':
      return `Marcus's sprint and retention brief confirming no-weekend guardrails active with ${reserve} in launch reserve. ${context.earlyPayDeferred ? 'Secondary polish moves post-launch while the virtual card and 3% cashback stay intact.' : 'Two stretch features move post-launch.'}`;
    case 'retention_bonuses':
      return `Marcus's sprint and retention brief confirming ${bonus} retention bonuses approved, leaving ${reserve} in launch reserve with full scope kept${context.hasDebitRailsBreakthrough ? ' and the debit-rails leads committed through launch.' : ' and both senior engineers committed through launch.'}`;
    case 'push_through':
      return `Marcus's sprint and retention brief confirming four more weeks of full effort with ${reserve} in launch reserve, ${context.teamState === 'healthy' ? 'turning a healthy sprint into weekend crunch and spending team goodwill.' : 'extending crunch on an exhausted team with high attrition risk.'}`;
  }
}

/**
 * Marcus's sprint and retention brief comparing weekend protection + scope trim,
 * $250K retention bonuses, and a four-week full-effort push while reflecting
 * whether the team is healthy, has debit-rails momentum, or is already exhausted.
 */
export function TeamRetentionBoard({
  mode,
  budgetK,
  retentionCostK,
  context,
  className,
}: TeamRetentionBoardProps) {
  const fontStack = "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  const reserveText = formatBudget(budgetK);
  const bonusText = formatBudget(retentionCostK);
  const canAffordBonus = budgetK >= retentionCostK;
  const headerBadge = getRunningHotHeaderBadge(context);
  const isExhausted = context.teamState === 'exhausted';

  const footerText =
    context.teamState === 'exhausted'
      ? `4 CRUNCH WKS LOGGED · 2 SENIORS INTERVIEWING · ${reserveText} RESERVE`
      : context.hasDebitRailsBreakthrough
        ? `DEBIT-RAILS MOMENTUM INTACT · CRUNCH AHEAD · ${reserveText} RESERVE`
        : `TEAM HEALTHY SO FAR · CRUNCH AHEAD · ${reserveText} RESERVE`;

  return (
    <svg
      viewBox="0 0 360 164"
      role="img"
      aria-label={getBoardAriaLabel(mode, budgetK, retentionCostK, context)}
      data-testid="team-retention-board"
      data-mode={mode}
      data-team-state={context.teamState}
      data-breakthrough={context.hasDebitRailsBreakthrough ? 'true' : 'false'}
      className={className ? `table-prop-svg ${className}` : 'table-prop-svg'}
    >
      {/* Subtle paper stack shadow */}
      <rect x="8" y="8" width="346" height="150" rx="4" fill="#d8cbb5" />
      {/* Warm cream sprint sheet */}
      <rect
        x="4"
        y="4"
        width="346"
        height="150"
        rx="4"
        fill="#fcf8ef"
        stroke="#172334"
        strokeWidth="1.8"
      />

      {/* Faint editorial ledger lines */}
      <line x1="12" y1="58" x2="342" y2="58" stroke="#ebe2d0" strokeWidth="0.9" />
      <line x1="12" y1="86" x2="342" y2="86" stroke="#ebe2d0" strokeWidth="0.9" />
      <line x1="12" y1="114" x2="342" y2="114" stroke="#ebe2d0" strokeWidth="0.9" />

      {/* Header bar */}
      <rect x="4" y="4" width="346" height="24" rx="4" fill="#172334" />
      <rect x="4" y="18" width="346" height="10" fill="#172334" />
      <text
        x="14"
        y="20"
        fill="#fffdf8"
        fontFamily={fontStack}
        fontWeight="800"
        fontSize="8.8"
        letterSpacing="0.7"
      >
        SPRINT &amp; RETENTION BRIEF
      </text>
      <text
        x="340"
        y="20"
        textAnchor="end"
        fill={isExhausted ? '#f7b299' : '#b7e4c7'}
        fontFamily={fontStack}
        fontWeight="700"
        fontSize="7.7"
        letterSpacing="0.45"
      >
        {mode === 'pending' ? headerBadge : `RESERVE LEFT: ${reserveText}`}
      </text>

      {mode === 'pending' && (
        <>
          {/* Column A: Ban weekend work & trim scope */}
          <g>
            <rect
              x="12"
              y="34"
              width="108"
              height="88"
              rx="4"
              fill="#eef7f1"
              stroke="#1b5e3a"
              strokeWidth="1.6"
            />
            <rect x="18" y="40" width="96" height="14" rx="2.5" fill="#1b5e3a" />
            <text
              x="66"
              y="50"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.5"
              letterSpacing="0.35"
            >
              A · WEEKEND BAN
            </text>
            <text
              x="66"
              y="72"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="14.2"
            >
              NO WKENDS
            </text>
            <text
              x="66"
              y="86"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.1"
            >
              {context.earlyPayDeferred ? 'Trim polish' : 'Cut stretch'}
            </text>
            <text
              x="66"
              y="98"
              textAnchor="middle"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="600"
              fontSize="7.9"
            >
              $0 spend · Keeps team
            </text>
            <rect
              x="17"
              y="104"
              width="98"
              height="14"
              rx="2.5"
              fill="#dff0e5"
              stroke="#1b5e3a"
              strokeWidth="0.8"
            />
            <path
              d="M 24 111.2 L 26.4 113.5 L 30.6 108.8"
              fill="none"
              stroke="#1b5e3a"
              strokeWidth="1.35"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <text
              x="69"
              y="113.8"
              textAnchor="middle"
              fill="#1b5e3a"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.7"
            >
              Protects morale
            </text>
          </g>

          {/* Column B: Retention bonuses */}
          <g>
            <rect
              x="126"
              y="34"
              width="108"
              height="88"
              rx="4"
              fill={canAffordBonus ? '#f7f1e3' : '#f3eee4'}
              stroke={canAffordBonus ? '#172334' : '#9aa3b2'}
              strokeWidth={canAffordBonus ? '1.6' : '1.3'}
              strokeDasharray={canAffordBonus ? undefined : '4 3'}
            />
            <rect
              x="132"
              y="40"
              width="96"
              height="14"
              rx="2.5"
              fill={canAffordBonus ? '#172334' : '#4a5568'}
            />
            <text
              x="180"
              y="50"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.6"
              letterSpacing="0.35"
            >
              B · BONUSES
            </text>
            <text
              x="180"
              y="72"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="16"
            >
              {bonusText}
            </text>
            <text
              x="180"
              y="86"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.1"
            >
              {canAffordBonus
                ? `Leaves ${formatBudget(budgetK - retentionCostK)}`
                : `Needs ${bonusText}`}
            </text>
            <text
              x="180"
              y="98"
              textAnchor="middle"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="600"
              fontSize="7.9"
            >
              {context.hasDebitRailsBreakthrough
                ? 'Hold 2 rails leads'
                : 'Keep 2 seniors'}
            </text>
            <rect
              x="131"
              y="104"
              width="98"
              height="14"
              rx="2.5"
              fill="#efe8da"
              stroke="#9aa3b2"
              strokeWidth="0.9"
            />
            <text
              x="180"
              y="113.8"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.7"
            >
              {canAffordBonus ? 'Full scope kept' : 'Budget gated'}
            </text>
          </g>

          {/* Column C: Push through */}
          <g>
            <rect
              x="240"
              y="34"
              width="108"
              height="88"
              rx="4"
              fill="#fdf0ea"
              stroke="#d95d24"
              strokeWidth="1.6"
            />
            <rect x="246" y="40" width="96" height="14" rx="2.5" fill="#d95d24" />
            <text
              x="294"
              y="50"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.6"
              letterSpacing="0.35"
            >
              C · PUSH ON
            </text>
            <text
              x="294"
              y="72"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="15"
            >
              4 WEEKS
            </text>
            <text
              x="294"
              y="86"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.1"
            >
              {context.teamState === 'healthy' ? 'Weekend sprints' : 'More crunch'}
            </text>
            <text
              x="294"
              y="98"
              textAnchor="middle"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="600"
              fontSize="7.9"
            >
              Full effort · $0 spend
            </text>
            <rect
              x="245"
              y="104"
              width="98"
              height="14"
              rx="2.5"
              fill="#fbeeee"
              stroke="#d95d24"
              strokeWidth="0.8"
            />
            <path
              d="M 251 114.2 L 254.5 107.6 L 258 114.2 Z"
              fill="none"
              stroke="#b64714"
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
            <line
              x1="254.5"
              y1="109.8"
              x2="254.5"
              y2="112"
              stroke="#b64714"
              strokeWidth="1.15"
              strokeLinecap="round"
            />
            <text
              x="297"
              y="113.8"
              textAnchor="middle"
              fill="#9b2226"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.7"
            >
              Attrition risk
            </text>
          </g>

          {/* Footer context bar */}
          <rect x="12" y="128" width="336" height="20" rx="3" fill="#efe8da" />
          <text
            x="180"
            y="141"
            textAnchor="middle"
            fill="#172334"
            fontFamily={fontStack}
            fontWeight="800"
            fontSize="7.8"
            letterSpacing="0.3"
          >
            {footerText}
          </text>
        </>
      )}

      {mode === 'protect_weekends' && (
        <>
          <g>
            <rect
              x="14"
              y="35"
              width="184"
              height="84"
              rx="4"
              fill="#eaf5ee"
              stroke="#1b5e3a"
              strokeWidth="2.1"
            />
            <rect x="22" y="41" width="122" height="15" rx="3" fill="#1b5e3a" />
            <text
              x="83"
              y="51.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8"
              letterSpacing="0.35"
            >
              WEEKENDS PROTECTED
            </text>

            <path
              className="running-hot-mark-stroke"
              pathLength={1}
              d="M 168 47 L 174 53 L 186 40"
              fill="none"
              stroke="#1b5e3a"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            <text
              x="106"
              y="79"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="16"
            >
              NO WKENDS
            </text>
            <text
              x="22"
              y="97"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.8"
            >
              {context.earlyPayDeferred
                ? 'Core card & 3% cashback kept'
                : 'Stretch features moved post-launch'}
            </text>
            <text
              x="22"
              y="111"
              fill="#1b5e3a"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.4"
            >
              {context.hasDebitRailsBreakthrough
                ? 'Debit-rails pace preserved'
                : context.teamState === 'healthy'
                  ? 'Seniors pass on recruiter calls'
                  : 'Team gets relief before launch'}
            </text>
          </g>

          <g>
            <rect
              x="206"
              y="35"
              width="134"
              height="84"
              rx="4"
              fill="#f4efe4"
              stroke="#172334"
              strokeWidth="1.6"
            />
            <rect x="214" y="41" width="102" height="15" rx="3" fill="#172334" />
            <text
              x="265"
              y="51.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8"
              letterSpacing="0.35"
            >
              SCOPE &amp; RESERVE
            </text>
            <text
              x="273"
              y="79"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="17"
            >
              {reserveText}
            </text>
            <text
              x="273"
              y="97"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.5"
            >
              $0 bonus spend
            </text>
            <text
              x="273"
              y="111"
              textAnchor="middle"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="600"
              fontSize="8.2"
            >
              {context.earlyPayDeferred ? 'Polish deferred' : '2 stretch cut'}
            </text>
          </g>

          <g className="running-hot-reveal">
            <rect x="14" y="125" width="326" height="22" rx="3" fill="#172334" />
            <text
              x="177"
              y="139"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8"
              letterSpacing="0.38"
            >
              NO-WEEKEND GUARDRAILS SET ·{' '}
              {context.earlyPayDeferred ? 'POLISH TRIMMED' : 'STRETCH DEFERRED'} ·{' '}
              {reserveText} LEFT
            </text>
          </g>
        </>
      )}

      {mode === 'retention_bonuses' && (
        <>
          <g>
            <rect
              x="14"
              y="35"
              width="184"
              height="84"
              rx="4"
              fill="#f4efe4"
              stroke="#172334"
              strokeWidth="2.1"
            />
            <rect x="22" y="41" width="126" height="15" rx="3" fill="#172334" />
            <text
              x="85"
              y="51.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8"
              letterSpacing="0.35"
            >
              BONUSES APPROVED
            </text>

            <path
              className="running-hot-mark-stroke"
              pathLength={1}
              d="M 168 47 L 174 53 L 186 40"
              fill="none"
              stroke="#172334"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            <text
              x="106"
              y="79"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="17"
            >
              {bonusText} SPENT
            </text>
            <text
              x="22"
              y="97"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.8"
            >
              {context.hasDebitRailsBreakthrough
                ? 'Debit-rails leads locked in'
                : '2 senior engineers retained'}
            </text>
            <text
              x="22"
              y="111"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.3"
            >
              {context.teamState === 'healthy'
                ? 'Full scope held · Watch load'
                : 'Committed · Still fatigued'}
            </text>
          </g>

          <g>
            <rect
              x="206"
              y="35"
              width="134"
              height="84"
              rx="4"
              fill="#fdf0ea"
              stroke="#d95d24"
              strokeWidth="1.6"
            />
            <rect x="214" y="41" width="102" height="15" rx="3" fill="#d95d24" />
            <text
              x="265"
              y="51.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8"
              letterSpacing="0.35"
            >
              LAUNCH RESERVE
            </text>
            <text
              x="273"
              y="79"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="18"
            >
              {reserveText}
            </text>
            <text
              x="273"
              y="97"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.5"
            >
              Left for launch
            </text>
            <text
              x="273"
              y="111"
              textAnchor="middle"
              fill="#b64714"
              fontFamily={fontStack}
              fontWeight="600"
              fontSize="8.2"
            >
              Dana notes {bonusText} hit
            </text>
          </g>

          <g className="running-hot-reveal">
            <rect x="14" y="125" width="326" height="22" rx="3" fill="#172334" />
            <text
              x="177"
              y="139"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8"
              letterSpacing="0.38"
            >
              {bonusText} RETENTION LOCKED · FULL SCOPE KEPT · {reserveText} RESERVE LEFT
            </text>
          </g>
        </>
      )}

      {mode === 'push_through' && (
        <>
          <g>
            <rect
              x="14"
              y="35"
              width="184"
              height="84"
              rx="4"
              fill="#fdf0ea"
              stroke="#d95d24"
              strokeWidth="2.2"
            />
            <rect x="22" y="41" width="128" height="15" rx="3" fill="#d95d24" />
            <text
              x="86"
              y="51.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8"
              letterSpacing="0.35"
            >
              4-WEEK PUSH ORDERED
            </text>

            <path
              className="running-hot-mark-stroke"
              pathLength={1}
              d="M 168 41 L 184 55 M 184 41 L 168 55"
              fill="none"
              stroke="#9b2226"
              strokeWidth="2.8"
              strokeLinecap="round"
            />

            <text
              x="106"
              y="79"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="16"
            >
              FULL EFFORT
            </text>
            <text
              x="22"
              y="97"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.8"
            >
              {context.teamState === 'healthy'
                ? 'Weekend sprints hit rested team'
                : '4 more weeks on strained team'}
            </text>
            <text
              x="22"
              y="111"
              fill="#9b2226"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.4"
            >
              {context.hasDebitRailsBreakthrough
                ? 'Debit-rails goodwill spent'
                : 'Marcus logs attrition risk'}
            </text>
          </g>

          <g>
            <rect
              x="206"
              y="35"
              width="134"
              height="84"
              rx="4"
              fill="#fbeeee"
              stroke="#9b2226"
              strokeWidth="1.6"
            />
            <rect x="214" y="41" width="102" height="15" rx="3" fill="#9b2226" />
            <text
              x="265"
              y="51.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8"
              letterSpacing="0.35"
            >
              MORALE &amp; RESERVE
            </text>
            <text
              x="273"
              y="79"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="17"
            >
              {reserveText}
            </text>
            <text
              x="273"
              y="97"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.5"
            >
              $0 bonus · Scope held
            </text>
            <text
              x="273"
              y="111"
              textAnchor="middle"
              fill="#9b2226"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.2"
            >
              Morale drops sharply
            </text>
          </g>

          <g className="running-hot-reveal">
            <rect x="14" y="125" width="326" height="22" rx="3" fill="#172334" />
            <text
              x="177"
              y="139"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8"
              letterSpacing="0.38"
            >
              {context.teamState === 'healthy'
                ? `WEEKEND SPRINTS ORDERED · GOODWILL SPENT · ${reserveText} RESERVE`
                : `FOUR-WEEK PUSH ORDERED · ATTRITION RISK HIGH · ${reserveText} RESERVE`}
            </text>
          </g>
        </>
      )}
    </svg>
  );
}
