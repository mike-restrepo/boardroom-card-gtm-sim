import { formatBudget } from '../../format.js';
import {
  getGoNoGoCurrentAccessLabel,
  getGoNoGoHeaderBadge,
  getGoNoGoReserveAfterDelay,
  type GoNoGoContext,
  type GoNoGoScheduleMode,
} from '../../scenes/goNoGo.js';

interface LaunchScheduleSheetProps {
  mode: GoNoGoScheduleMode;
  budgetK: number;
  spentBudgetK?: number;
  delayCostK: number;
  context: GoNoGoContext;
  className?: string;
}

function getSheetAriaLabel(
  mode: GoNoGoScheduleMode,
  budgetK: number,
  spentBudgetK: number,
  delayCostK: number,
  context: GoNoGoContext,
): string {
  const reserve = formatBudget(budgetK);
  const cost = formatBudget(delayCostK);
  const currentAccess = getGoNoGoCurrentAccessLabel(context);
  const reserveAfterDelay = formatBudget(
    getGoNoGoReserveAfterDelay(budgetK, delayCostK),
  );

  switch (mode) {
    case 'pending':
      return `Queued Monday 9 a.m. press release and launch schedule. Currently live: ${currentAccess}. Reserve: ${reserve}. Option A opens public access Monday at 9 a.m. Option B opens ${context.hasPhasedRollout ? 'the rest of the waitlist beyond the first 10%' : 'the full waitlist'} Monday and public access two weeks later. Option C re-dates Monday's announcement by two weeks so nobody new gets access Monday while ${currentAccess} keep access, spending ${cost} on fraud-rule testing and hardening (${reserveAfterDelay} left) before public access opens two weeks later (reducing exposure without promising a zero-incident opening).`;
    case 'public_monday':
      return `Marked-up launch schedule confirming Option A: Monday 9 a.m. press release sends as drafted, opening public access beyond ${currentAccess} on the Week 12 target with ${reserve} in reserve.`;
    case 'waitlist_monday':
      return `Marked-up launch schedule confirming Option B: Monday 9 a.m. opens ${context.hasPhasedRollout ? 'the rest of the waitlist beyond the first 10%' : 'the full waitlist'} while ${currentAccess} stay live, and public access opens two weeks later with ${reserve} in reserve.`;
    case 'slip_two_weeks': {
      const spendSummary =
        spentBudgetK < delayCostK
          ? `${formatBudget(spentBudgetK)} remaining reserve applied to ${cost} hardening sprint, leaving ${reserve}`
          : `${cost} hardening sprint leaving ${reserve}`;
      return `Marked-up launch schedule confirming Option C: Monday 9 a.m. release is crossed out and re-dated by two weeks so nobody new gets access Monday while ${currentAccess} keep access, allocating ${spendSummary} to test and harden fraud rules before public access opens two weeks later (reducing exposure without promising a zero-incident opening).`;
    }
  }
}

/**
 * Queued Monday 9 a.m. press release & three-stage rollout schedule comparing
 * public launch, staged waitlist-first opening, and a two-week hardening slip.
 */
export function LaunchScheduleSheet({
  mode,
  budgetK,
  spentBudgetK,
  delayCostK,
  context,
  className,
}: LaunchScheduleSheetProps) {
  const effectiveSpentK = spentBudgetK ?? delayCostK;
  const fontStack = "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  const reserveText = formatBudget(budgetK);
  const delayCostText = formatBudget(delayCostK);
  const reserveAfterDelayText = formatBudget(
    getGoNoGoReserveAfterDelay(budgetK, delayCostK),
  );
  const headerBadge = getGoNoGoHeaderBadge(context);
  const currentAccessText = context.hasPhasedRollout
    ? 'Closed beta + first 10% of waitlist'
    : 'Closed beta only';

  return (
    <svg
      viewBox="0 0 360 184"
      role="img"
      aria-label={getSheetAriaLabel(
        mode,
        budgetK,
        effectiveSpentK,
        delayCostK,
        context,
      )}
      data-testid="launch-schedule-sheet"
      data-mode={mode}
      data-entry-state={context.entryState}
      className={className ? `table-prop-svg ${className}` : 'table-prop-svg'}
    >
      {/* Subtle paper stack shadow */}
      <rect x="8" y="8" width="346" height="170" rx="4" fill="#d8cbb5" />
      {/* Warm aged press-release paper */}
      <rect
        x="4"
        y="4"
        width="346"
        height="170"
        rx="4"
        fill="#fcf8ef"
        stroke="#172334"
        strokeWidth="1.8"
      />

      {/* Header bar */}
      <rect x="4" y="4" width="346" height="24" rx="4" fill="#172334" />
      <rect x="4" y="18" width="346" height="10" fill="#172334" />
      <text
        x="14"
        y="19.5"
        fill="#fffdf8"
        fontFamily={fontStack}
        fontWeight="800"
        fontSize="8.3"
        letterSpacing="0.65"
      >
        QUEUED PRESS RELEASE · MON 9 A.M.
      </text>
      <text
        x="340"
        y="19.5"
        textAnchor="end"
        fill={context.hasPhasedRollout ? '#b7e4c7' : '#f7d5c2'}
        fontFamily={fontStack}
        fontWeight="700"
        fontSize="7.4"
        letterSpacing="0.4"
      >
        {mode === 'pending' ? headerBadge : `RESERVE LEFT: ${reserveText}`}
      </text>

      {mode === 'pending' && (
        <>
          {/* Already live access strip */}
          <rect
            x="12"
            y="33"
            width="330"
            height="18"
            rx="3"
            fill="#efe8da"
            stroke="#d8d0c0"
            strokeWidth="0.9"
          />
          <text
            x="177"
            y="45"
            textAnchor="middle"
            fill="#172334"
            fontFamily={fontStack}
            fontWeight="800"
            fontSize="7.8"
            letterSpacing="0.2"
          >
            ALREADY LIVE: {currentAccessText} · Reserve {reserveText}
          </text>

          {/* Column A: Public Monday 9 a.m. */}
          <g>
            <rect
              x="12"
              y="56"
              width="106"
              height="94"
              rx="4"
              fill="#fdf0ea"
              stroke="#d95d24"
              strokeWidth="1.6"
            />
            <rect x="18" y="61" width="94" height="14" rx="2.5" fill="#d95d24" />
            <text
              x="65"
              y="71"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.5"
              letterSpacing="0.35"
            >
              A · PUBLIC
            </text>
            <text
              x="65"
              y="87"
              textAnchor="middle"
              fill="#b64714"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="6.9"
              letterSpacing="0.3"
            >
              MON 9 A.M.
            </text>
            <text
              x="65"
              y="98"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="10.2"
            >
              Public access
            </text>
            <text
              x="65"
              y="112"
              textAnchor="middle"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="6.9"
              letterSpacing="0.3"
            >
              +2 WEEKS
            </text>
            <text
              x="65"
              y="123"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.4"
            >
              Already open
            </text>
            <rect
              x="17"
              y="131"
              width="96"
              height="14"
              rx="2.5"
              fill="#f9dfd2"
              stroke="#d95d24"
              strokeWidth="0.8"
            />
            <text
              x="65"
              y="140.8"
              textAnchor="middle"
              fill="#9b2226"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.3"
            >
              $0 · Send Mon 9 a.m.
            </text>
          </g>

          {/* Column B: Waitlist first, public +2 wks */}
          <g>
            <rect
              x="124"
              y="56"
              width="106"
              height="94"
              rx="4"
              fill="#f7f1e3"
              stroke="#172334"
              strokeWidth="1.6"
            />
            <rect x="130" y="61" width="94" height="14" rx="2.5" fill="#172334" />
            <text
              x="177"
              y="71"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.5"
              letterSpacing="0.35"
            >
              B · WAITLIST
            </text>
            <text
              x="177"
              y="87"
              textAnchor="middle"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="6.9"
              letterSpacing="0.3"
            >
              MON 9 A.M.
            </text>
            <text
              x="177"
              y="98"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="9.6"
            >
              {context.hasPhasedRollout ? 'Rest of waitlist' : 'Full waitlist'}
            </text>
            <text
              x="177"
              y="112"
              textAnchor="middle"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="6.9"
              letterSpacing="0.3"
            >
              +2 WEEKS
            </text>
            <text
              x="177"
              y="123"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.4"
            >
              Public access
            </text>
            <rect
              x="129"
              y="131"
              width="96"
              height="14"
              rx="2.5"
              fill="#efe8da"
              stroke="#9aa3b2"
              strokeWidth="0.9"
            />
            <text
              x="177"
              y="140.8"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.3"
            >
              {context.hasPhasedRollout ? '$0 · 10% → 100% list' : '$0 · Staged open'}
            </text>
          </g>

          {/* Column C: Slip 2 weeks + $150K hardening */}
          <g>
            <rect
              x="236"
              y="56"
              width="106"
              height="94"
              rx="4"
              fill="#eef7f1"
              stroke="#1b5e3a"
              strokeWidth="1.6"
            />
            <rect x="242" y="61" width="94" height="14" rx="2.5" fill="#1b5e3a" />
            <text
              x="289"
              y="71"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.5"
              letterSpacing="0.35"
            >
              C · SLIP 2 WKS
            </text>
            <text
              x="289"
              y="87"
              textAnchor="middle"
              fill="#1b5e3a"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="6.9"
              letterSpacing="0.3"
            >
              MON 9 A.M.
            </text>
            <text
              x="289"
              y="98"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8.8"
            >
              {context.hasPhasedRollout
                ? 'No new · Beta+10%'
                : 'No new · Beta only'}
            </text>
            <text
              x="289"
              y="112"
              textAnchor="middle"
              fill="#1b5e3a"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="6.9"
              letterSpacing="0.3"
            >
              +2 WEEKS
            </text>
            <text
              x="289"
              y="123"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.4"
            >
              Public access
            </text>
            <rect
              x="241"
              y="131"
              width="96"
              height="14"
              rx="2.5"
              fill="#dff0e5"
              stroke="#1b5e3a"
              strokeWidth="0.8"
            />
            <text
              x="289"
              y="140.8"
              textAnchor="middle"
              fill="#1b5e3a"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.2"
            >
              {delayCostText} · {reserveAfterDelayText} left
            </text>
          </g>

          {/* Footer note clarifying C's spend */}
          <rect x="12" y="155" width="330" height="14" rx="3" fill="#efe8da" />
          <text
            x="177"
            y="164.6"
            textAnchor="middle"
            fill="#172334"
            fontFamily={fontStack}
            fontWeight="700"
            fontSize="7.1"
            letterSpacing="0.2"
          >
            OPTION C: {delayCostText} TESTS &amp; HARDENS FRAUD RULES (REDUCES EXPOSURE; NO GUARANTEE)
          </text>
        </>
      )}

      {mode === 'public_monday' && (
        <>
          <g>
            <rect
              x="14"
              y="35"
              width="206"
              height="108"
              rx="4"
              fill="#fdf0ea"
              stroke="#d95d24"
              strokeWidth="2.1"
            />
            <rect x="22" y="42" width="136" height="15" rx="3" fill="#d95d24" />
            <text
              x="90"
              y="52.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.8"
              letterSpacing="0.35"
            >
              RELEASE SENT · MON 9 A.M.
            </text>
            <path
              className="go-no-go-mark-stroke"
              pathLength={1}
              d="M 192 48 L 198 54 L 210 41"
              fill="none"
              stroke="#d95d24"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            <text
              x="22"
              y="77"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="14.5"
            >
              PUBLIC ACCESS LIVE
            </text>
            <text
              x="22"
              y="97"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.2"
            >
              Already live: {context.hasPhasedRollout ? 'Beta + 10% waitlist' : 'Closed beta'}
            </text>
            <text
              x="22"
              y="113"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8.6"
            >
              Mon 9 a.m.: Opens to everyone
            </text>
            <text
              x="22"
              y="129"
              fill="#1b5e3a"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.3"
            >
              +2 weeks: Public already open
            </text>
          </g>

          <g>
            <rect
              x="226"
              y="35"
              width="116"
              height="108"
              rx="4"
              fill="#f4efe4"
              stroke="#172334"
              strokeWidth="1.6"
            />
            <rect x="234" y="42" width="100" height="15" rx="3" fill="#172334" />
            <text
              x="284"
              y="52.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.8"
              letterSpacing="0.35"
            >
              LAUNCH RESERVE
            </text>
            <text
              x="284"
              y="88"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="18"
            >
              {reserveText}
            </text>
            <text
              x="284"
              y="108"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.3"
            >
              $0 launch spend
            </text>
            <text
              x="284"
              y="124"
              textAnchor="middle"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="600"
              fontSize="8"
            >
              Week 12 target met
            </text>
          </g>

          <g className="go-no-go-reveal">
            <rect x="14" y="149" width="328" height="20" rx="3" fill="#172334" />
            <text
              x="178"
              y="162"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.8"
              letterSpacing="0.35"
            >
              MON 9 A.M. PUBLIC LAUNCH LOCKED · {reserveText} RESERVE LEFT
            </text>
          </g>
        </>
      )}

      {mode === 'waitlist_monday' && (
        <>
          <g>
            <rect
              x="14"
              y="35"
              width="206"
              height="108"
              rx="4"
              fill="#f4efe4"
              stroke="#172334"
              strokeWidth="2.1"
            />
            <rect x="22" y="42" width="136" height="15" rx="3" fill="#172334" />
            <text
              x="90"
              y="52.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.8"
              letterSpacing="0.35"
            >
              REVISED · STAGED OPEN
            </text>
            <path
              className="go-no-go-mark-stroke"
              pathLength={1}
              d="M 192 48 L 198 54 L 210 41"
              fill="none"
              stroke="#172334"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            <text
              x="22"
              y="77"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="13.5"
            >
              {context.hasPhasedRollout ? '10% → FULL WAITLIST' : 'FULL WAITLIST FIRST'}
            </text>
            <text
              x="22"
              y="97"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.2"
            >
              Already live: {context.hasPhasedRollout ? 'Beta + 10% waitlist' : 'Closed beta'}
            </text>
            <text
              x="22"
              y="113"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8.5"
            >
              Mon 9 a.m.: {context.hasPhasedRollout ? 'Rest of waitlist opens' : 'Full waitlist opens'}
            </text>
            <text
              x="22"
              y="129"
              fill="#1b5e3a"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.3"
            >
              +2 weeks: Public access opens
            </text>
          </g>

          <g>
            <rect
              x="226"
              y="35"
              width="116"
              height="108"
              rx="4"
              fill="#eef7f1"
              stroke="#1b5e3a"
              strokeWidth="1.6"
            />
            <rect x="234" y="42" width="100" height="15" rx="3" fill="#1b5e3a" />
            <text
              x="284"
              y="52.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.8"
              letterSpacing="0.35"
            >
              +2 WEEKS GATE
            </text>
            <text
              x="284"
              y="88"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="16"
            >
              PUBLIC
            </text>
            <text
              x="284"
              y="108"
              textAnchor="middle"
              fill="#1b5e3a"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.3"
            >
              Opens in 2 weeks
            </text>
            <text
              x="284"
              y="124"
              textAnchor="middle"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="600"
              fontSize="8"
            >
              {reserveText} reserve · $0 spend
            </text>
          </g>

          <g className="go-no-go-reveal">
            <rect x="14" y="149" width="328" height="20" rx="3" fill="#172334" />
            <text
              x="178"
              y="162"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.6"
              letterSpacing="0.32"
            >
              {context.hasPhasedRollout
                ? `MON: 10% → FULL WAITLIST · +2 WKS: PUBLIC · ${reserveText} LEFT`
                : `MON: FULL WAITLIST · +2 WKS: PUBLIC · ${reserveText} LEFT`}
            </text>
          </g>
        </>
      )}

      {mode === 'slip_two_weeks' && (
        <>
          <g>
            <rect
              x="14"
              y="35"
              width="206"
              height="108"
              rx="4"
              fill="#eaf5ee"
              stroke="#1b5e3a"
              strokeWidth="2.1"
            />
            <rect x="22" y="42" width="124" height="15" rx="3" fill="#1b5e3a" />
            <text
              x="84"
              y="52.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.8"
              letterSpacing="0.35"
            >
              RE-DATED · +2 WEEKS
            </text>

            {/* Struck-through Monday 9 a.m. date + new +2 wks stamp */}
            <text
              x="22"
              y="78"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="12"
            >
              MON 9 A.M.
            </text>
            <path
              className="go-no-go-mark-stroke"
              pathLength={1}
              d="M 20 79 L 94 67"
              fill="none"
              stroke="#b64714"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <text
              x="104"
              y="78"
              fill="#1b5e3a"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="12.5"
            >
              → +2 WEEKS
            </text>

            <text
              x="22"
              y="97"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.2"
            >
              Stays live: {context.hasPhasedRollout ? 'Closed beta + first 10%' : 'Closed beta'}
            </text>
            <text
              x="22"
              y="113"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.2"
            >
              Mon 9 a.m.: No new access; release re-dated
            </text>
            <text
              x="22"
              y="129"
              fill="#1b5e3a"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8.2"
            >
              +2 weeks: Public access after hardening
            </text>
          </g>

          <g>
            <rect
              x="226"
              y="35"
              width="116"
              height="108"
              rx="4"
              fill="#fdf0ea"
              stroke="#d95d24"
              strokeWidth="1.6"
            />
            <rect x="234" y="42" width="100" height="15" rx="3" fill="#d95d24" />
            <text
              x="284"
              y="52.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.6"
              letterSpacing="0.3"
            >
              HARDENING SPRINT
            </text>
            <text
              x="284"
              y="84"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="17"
            >
              {delayCostText}
            </text>
            <text
              x="284"
              y="102"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.1"
            >
              Test &amp; harden rules
            </text>
            <text
              x="284"
              y="116"
              textAnchor="middle"
              fill="#b64714"
              fontFamily={fontStack}
              fontWeight="600"
              fontSize="7.7"
            >
              Lowers risk; no guarantee
            </text>
            <text
              x="284"
              y="131"
              textAnchor="middle"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8"
            >
              {reserveText} left
            </text>
          </g>

          <g className="go-no-go-reveal">
            <rect x="14" y="149" width="328" height="20" rx="3" fill="#172334" />
            <text
              x="178"
              y="162"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.2"
              letterSpacing="0.28"
            >
              MON RELEASE RE-DATED · PUBLIC +2 WKS · {delayCostText} HARDENING · {reserveText} LEFT
            </text>
          </g>
        </>
      )}
    </svg>
  );
}
