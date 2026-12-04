import type { UnderwritingSheetMode } from '../../scenes/creditLines.js';

interface UnderwritingDecisionSheetProps {
  mode: UnderwritingSheetMode;
  className?: string;
}

function getSheetAriaLabel(mode: UnderwritingSheetMode): string {
  switch (mode) {
    case 'pending':
      return 'Borough and Bay underwriting decision sheet showing two equal starting line proposals for the closed beta: $500 from Priya (Risk) and $2,000 from Elena (Growth).';
    case 'selected_500':
      return 'Borough and Bay underwriting decision sheet marked approved at $500 for the closed beta, with $2,000 set aside.';
    case 'selected_2000':
      return 'Borough and Bay underwriting decision sheet marked approved at $2,000 for the closed beta, with $500 set aside.';
    case 'split_test':
      return 'Borough and Bay underwriting decision sheet showing two closed-beta groups: Beta Group A at $500 and Beta Group B at $2,000, with results due in four weeks.';
  }
}

/**
 * Borough & Bay closed-beta underwriting decision sheet.
 * Keeps pending ($500 vs $2,000) visually symmetric and updates on the same
 * 360x144 coordinate space for Options A ($500), B ($2,000), and C (split beta).
 */
export function UnderwritingDecisionSheet({
  mode,
  className,
}: UnderwritingDecisionSheetProps) {
  const is500Selected = mode === 'selected_500';
  const is2000Selected = mode === 'selected_2000';
  const isSplit = mode === 'split_test';

  return (
    <svg
      viewBox="0 0 360 144"
      role="img"
      aria-label={getSheetAriaLabel(mode)}
      data-testid="underwriting-decision-sheet"
      data-mode={mode}
      className={className ? `table-prop-svg ${className}` : 'table-prop-svg'}
    >
      {/* Subtle paper stack shadow */}
      <rect x="8" y="8" width="346" height="130" rx="4" fill="#d8cbb5" />
      {/* Warm cream underwriting sheet */}
      <rect
        x="4"
        y="4"
        width="346"
        height="130"
        rx="4"
        fill="#fcf8ef"
        stroke="#172334"
        strokeWidth="1.8"
      />

      {/* Faint ruled worksheet background lines */}
      <line x1="12" y1="54" x2="342" y2="54" stroke="#ebe2d0" strokeWidth="0.9" />
      <line x1="12" y1="78" x2="342" y2="78" stroke="#ebe2d0" strokeWidth="0.9" />
      <line x1="12" y1="102" x2="342" y2="102" stroke="#ebe2d0" strokeWidth="0.9" />

      {/* Header bar */}
      <rect x="4" y="4" width="346" height="24" rx="4" fill="#172334" />
      <rect x="4" y="18" width="346" height="10" fill="#172334" />
      <text
        x="14"
        y="20"
        fill="#fffdf8"
        fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
        fontWeight="800"
        fontSize="8.5"
        letterSpacing="0.8"
      >
        BOROUGH &amp; BAY · UNDERWRITING DECISION SHEET
      </text>
      <text
        x="340"
        y="20"
        textAnchor="end"
        fill="#f7d5c2"
        fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
        fontWeight="700"
        fontSize="7.8"
        letterSpacing="0.7"
      >
        CLOSED BETA
      </text>

      {isSplit ? (
        <>
          {/* Vertical dashed cohort separator */}
          <line
            x1="177"
            y1="34"
            x2="177"
            y2="106"
            stroke="#718096"
            strokeWidth="1.4"
            strokeDasharray="4 3"
          />

          {/* Beta Group A: $500 */}
          <g>
            <rect
              x="14"
              y="35"
              width="154"
              height="68"
              rx="4"
              fill="#f4efe4"
              stroke="#172334"
              strokeWidth="1.6"
            />
            <rect x="22" y="41" width="80" height="14" rx="3" fill="#172334" />
            <text
              x="62"
              y="50.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
              fontWeight="800"
              fontSize="7.5"
              letterSpacing="0.5"
            >
              BETA GROUP A
            </text>
            <text
              x="91"
              y="80"
              textAnchor="middle"
              fill="#172334"
              fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
              fontWeight="800"
              fontSize="24"
            >
              $500
            </text>
            <text
              x="91"
              y="95"
              textAnchor="middle"
              fill="#4a5568"
              fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
              fontWeight="600"
              fontSize="8.5"
            >
              Conservative cohort
            </text>
          </g>

          {/* Beta Group B: $2,000 */}
          <g>
            <rect
              x="186"
              y="35"
              width="154"
              height="68"
              rx="4"
              fill="#fdf0ea"
              stroke="#d95d24"
              strokeWidth="1.6"
            />
            <rect x="194" y="41" width="80" height="14" rx="3" fill="#d95d24" />
            <text
              x="234"
              y="50.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
              fontWeight="800"
              fontSize="7.5"
              letterSpacing="0.5"
            >
              BETA GROUP B
            </text>
            <text
              x="263"
              y="80"
              textAnchor="middle"
              fill="#172334"
              fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
              fontWeight="800"
              fontSize="24"
            >
              $2,000
            </text>
            <text
              x="263"
              y="95"
              textAnchor="middle"
              fill="#4a5568"
              fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
              fontWeight="600"
              fontSize="8.5"
            >
              Market-match cohort
            </text>
          </g>

          {/* Bottom split-test timing bar */}
          <g className="underwriting-split-reveal">
            <rect x="14" y="109" width="326" height="19" rx="3" fill="#172334" />
            <text
              x="177"
              y="121.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
              fontWeight="800"
              fontSize="8.2"
              letterSpacing="0.6"
            >
              SPLIT BETA ACTIVE · RESULTS DUE IN 4 WEEKS
            </text>
          </g>
        </>
      ) : (
        <>
          {/* Left Option Box: $500 (Priya / Risk) */}
          <g opacity={is2000Selected ? 0.45 : 1}>
            <rect
              x="14"
              y="35"
              width="148"
              height="74"
              rx="4"
              fill={is500Selected ? '#fdf0ea' : '#f7f1e3'}
              stroke={is500Selected ? '#d95d24' : '#172334'}
              strokeWidth={is500Selected ? '2.3' : is2000Selected ? '1.2' : '1.6'}
              strokeDasharray={is2000Selected ? '4 3' : undefined}
            />
            <text
              x="22"
              y="49"
              fill={is500Selected ? '#b64714' : '#4a5568'}
              fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
              fontWeight="800"
              fontSize="7.2"
              letterSpacing="0.5"
            >
              PRIYA · RISK
            </text>
            <text
              x={is500Selected ? '94' : '88'}
              y="79"
              textAnchor="middle"
              fill="#172334"
              fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
              fontWeight="800"
              fontSize="26"
            >
              $500
            </text>
            <text
              x="88"
              y="98"
              textAnchor="middle"
              fill="#4a5568"
              fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
              fontWeight="600"
              fontSize="8.4"
            >
              Earn repayment data
            </text>

            {is500Selected && (
              <>
                <rect x="96" y="39" width="60" height="14" rx="3" fill="#d95d24" />
                <text
                  x="126"
                  y="48.5"
                  textAnchor="middle"
                  fill="#fffdf8"
                  fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
                  fontWeight="800"
                  fontSize="7"
                  letterSpacing="0.4"
                >
                  APPROVED
                </text>
                <path
                  className="underwriting-mark-stroke"
                  pathLength={1}
                  d="M 24 72 L 31 79 L 44 62"
                  fill="none"
                  stroke="#d95d24"
                  strokeWidth="3.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}
          </g>

          {/* Center VS badge in pending mode */}
          {mode === 'pending' && (
            <g>
              <circle
                cx="177"
                cy="72"
                r="11"
                fill="#fcf8ef"
                stroke="#172334"
                strokeWidth="1.4"
              />
              <text
                x="177"
                y="75"
                textAnchor="middle"
                fill="#172334"
                fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
                fontWeight="800"
                fontSize="8"
                letterSpacing="0.4"
              >
                VS
              </text>
            </g>
          )}

          {/* Right Option Box: $2,000 (Elena / Growth) */}
          <g opacity={is500Selected ? 0.45 : 1}>
            <rect
              x="192"
              y="35"
              width="148"
              height="74"
              rx="4"
              fill={is2000Selected ? '#fdf0ea' : '#f7f1e3'}
              stroke={is2000Selected ? '#d95d24' : '#172334'}
              strokeWidth={is2000Selected ? '2.3' : is500Selected ? '1.2' : '1.6'}
              strokeDasharray={is500Selected ? '4 3' : undefined}
            />
            <text
              x="199"
              y="49"
              fill={is2000Selected ? '#b64714' : '#4a5568'}
              fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
              fontWeight="800"
              fontSize="7"
              letterSpacing="0.35"
            >
              ELENA · GROWTH
            </text>
            <text
              x={is2000Selected ? '275' : '266'}
              y="79"
              textAnchor="middle"
              fill="#172334"
              fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
              fontWeight="800"
              fontSize="26"
            >
              $2,000
            </text>
            <text
              x="266"
              y="98"
              textAnchor="middle"
              fill="#4a5568"
              fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
              fontWeight="600"
              fontSize="8.4"
            >
              Match day-one rivals
            </text>

            {is2000Selected && (
              <>
                <rect x="275" y="39" width="59" height="14" rx="3" fill="#d95d24" />
                <text
                  x="304.5"
                  y="48.5"
                  textAnchor="middle"
                  fill="#fffdf8"
                  fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
                  fontWeight="800"
                  fontSize="7"
                  letterSpacing="0.4"
                >
                  APPROVED
                </text>
                <path
                  className="underwriting-mark-stroke"
                  pathLength={1}
                  d="M 199 72 L 205 79 L 216 63"
                  fill="none"
                  stroke="#d95d24"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}
          </g>

          {/* Footer line */}
          <text
            x="177"
            y="124"
            textAnchor="middle"
            fill={mode === 'pending' ? '#4a5568' : '#b64714'}
            fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
            fontWeight="700"
            fontSize="8"
            letterSpacing="0.6"
          >
            {mode === 'pending'
              ? 'SELECT STARTING LINE · ENG LOCKS FRIDAY'
              : is500Selected
                ? 'APPROVED · CLOSED BETA STARTING LINE: $500'
                : 'APPROVED · CLOSED BETA STARTING LINE: $2,000'}
          </text>
        </>
      )}
    </svg>
  );
}
