import type { FraudSignoffMode } from '../../scenes/fraudTesting.js';

interface FraudTestingSignoffSheetProps {
  mode: FraudSignoffMode;
  className?: string;
}

function getSignoffAriaLabel(mode: FraudSignoffMode): string {
  switch (mode) {
    case 'pending':
      return 'Borough and Bay virtual-card fraud-rule QA gate sheet. Closed beta is live; three weeks of fraud-rule QA remain before wider launch. Priya (Risk) withholds sign-off on untested rules, so a wider launch with incomplete QA requires CEO risk acceptance, while limited expansion stays gated on her loss cap.';
    case 'extended_qa':
      return 'Borough and Bay fraud-rule QA gate sheet showing a three-week testing extension. The closed beta stays live while wider access waits for fraud-rule QA to finish.';
    case 'ceo_waiver':
      return 'Borough and Bay fraud-rule QA gate sheet showing three weeks of QA skipped and CEO risk acceptance signed over Priya’s objection to hold the Week 12 launch target at this decision, with 24/7 launch monitoring and Priya holding issuance pause authority.';
    case 'phased_rollout':
      return 'Borough and Bay fraud-rule QA gate sheet showing phased rollout approved: virtual-card access expands beyond the closed beta to 10% of the waitlist under Priya’s loss cap while three weeks of fraud QA continue.';
  }
}

/**
 * Borough & Bay virtual-card fraud-rule QA gate sheet.
 * Uses a 360x156 warm-paper coordinate space for crisp legibility at 375px phone width
 * across pending, Option A (+3 wks QA), Option B (CEO waiver), and Option C (10% waitlist).
 */
export function FraudTestingSignoffSheet({
  mode,
  className,
}: FraudTestingSignoffSheetProps) {
  const fontStack = "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

  return (
    <svg
      viewBox="0 0 360 156"
      role="img"
      aria-label={getSignoffAriaLabel(mode)}
      data-testid="fraud-testing-signoff-sheet"
      data-mode={mode}
      className={className ? `table-prop-svg ${className}` : 'table-prop-svg'}
    >
      {/* Subtle paper stack shadow */}
      <rect x="8" y="8" width="346" height="142" rx="4" fill="#d8cbb5" />
      {/* Warm cream QA gate sheet */}
      <rect
        x="4"
        y="4"
        width="346"
        height="142"
        rx="4"
        fill="#fcf8ef"
        stroke="#172334"
        strokeWidth="1.8"
      />

      {/* Faint QA matrix grid background */}
      <line x1="12" y1="58" x2="342" y2="58" stroke="#ebe2d0" strokeWidth="0.9" />
      <line x1="12" y1="84" x2="342" y2="84" stroke="#ebe2d0" strokeWidth="0.9" />
      <line x1="12" y1="110" x2="342" y2="110" stroke="#ebe2d0" strokeWidth="0.9" />

      {/* Header bar */}
      <rect x="4" y="4" width="346" height="24" rx="4" fill="#172334" />
      <rect x="4" y="18" width="346" height="10" fill="#172334" />
      <text
        x="14"
        y="20"
        fill="#fffdf8"
        fontFamily={fontStack}
        fontWeight="800"
        fontSize="9.2"
        letterSpacing="0.8"
      >
        FRAUD-RULE QA GATE
      </text>
      <text
        x="340"
        y="20"
        textAnchor="end"
        fill="#f7d5c2"
        fontFamily={fontStack}
        fontWeight="700"
        fontSize="8.6"
        letterSpacing="0.7"
      >
        VIRTUAL CARD
      </text>

      {mode === 'pending' && (
        <>
          {/* Left card: Untested gap & 3-week schedule */}
          <g>
            <rect
              x="14"
              y="35"
              width="172"
              height="82"
              rx="4"
              fill="#f7f1e3"
              stroke="#172334"
              strokeWidth="1.5"
            />
            <rect x="21" y="41" width="90" height="15" rx="3" fill="#172334" />
            <text
              x="66"
              y="51.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8.2"
              letterSpacing="0.4"
            >
              3 WKS QA LEFT
            </text>

            {/* 3-segment schedule bar */}
            <rect x="21" y="61" width="52" height="17" rx="2.5" fill="#172334" />
            <text
              x="47"
              y="72.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.6"
            >
              BETA LIVE
            </text>

            <rect
              x="76"
              y="61"
              width="61"
              height="17"
              rx="2.5"
              fill="#fdf0ea"
              stroke="#d95d24"
              strokeWidth="1.2"
              strokeDasharray="3 2"
            />
            <text
              x="106.5"
              y="72.5"
              textAnchor="middle"
              fill="#b64714"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.6"
            >
              +3 WKS QA
            </text>

            <rect
              x="140"
              y="61"
              width="39"
              height="17"
              rx="2.5"
              fill="#efe8da"
              stroke="#172334"
              strokeWidth="1.1"
            />
            <text
              x="159.5"
              y="72.5"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.6"
            >
              WK 12
            </text>

            <text
              x="21"
              y="95"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="9.1"
            >
              Virtual-card fraud rules
            </text>
            <text
              x="21"
              y="109"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="600"
              fontSize="8.6"
            >
              3 wks squeezes Wk 12
            </text>
          </g>

          {/* Right card: Sign-off held / wider-launch CEO waiver */}
          <g>
            <rect
              x="194"
              y="35"
              width="146"
              height="82"
              rx="4"
              fill="#fdf0ea"
              stroke="#d95d24"
              strokeWidth="1.6"
            />
            <rect x="201" y="41" width="88" height="15" rx="3" fill="#d95d24" />
            <text
              x="245"
              y="51.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8.2"
              letterSpacing="0.4"
            >
              SIGN-OFF HELD
            </text>
            <text
              x="267"
              y="77"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="15"
              letterSpacing="0.25"
            >
              NO SIGN-OFF
            </text>
            <text
              x="202"
              y="95"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.9"
            >
              Wider open w/o QA:
            </text>
            <text
              x="202"
              y="109"
              fill="#b64714"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="9"
            >
              Needs CEO waiver
            </text>
          </g>

          <text
            x="177"
            y="135"
            textAnchor="middle"
            fill="#4a5568"
            fontFamily={fontStack}
            fontWeight="700"
            fontSize="8.5"
            letterSpacing="0.45"
          >
            CLOSED BETA LIVE · FULL OPEN NEEDS QA OR CEO WAIVER
          </text>
        </>
      )}

      {mode === 'extended_qa' && (
        <>
          {/* Left card highlighted: 3-week QA window locked */}
          <g>
            <rect
              x="14"
              y="35"
              width="180"
              height="82"
              rx="4"
              fill="#fdf0ea"
              stroke="#d95d24"
              strokeWidth="2.2"
            />
            <rect x="22" y="41" width="98" height="15" rx="3" fill="#d95d24" />
            <text
              x="71"
              y="51.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8.2"
              letterSpacing="0.4"
            >
              QA EXTENDED +3W
            </text>

            {/* Animated ink check */}
            <path
              className="testing-mark-stroke"
              pathLength={1}
              d="M 164 47 L 170 53 L 182 40"
              fill="none"
              stroke="#d95d24"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Completed schedule bar */}
            <rect x="22" y="61" width="54" height="17" rx="2.5" fill="#172334" />
            <text
              x="49"
              y="72.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.4"
            >
              BETA LIVE
            </text>

            <rect x="79" y="61" width="66" height="17" rx="2.5" fill="#d95d24" />
            <text
              x="112"
              y="72.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.4"
            >
              +3 WKS QA
            </text>

            <rect
              x="148"
              y="61"
              width="38"
              height="17"
              rx="2.5"
              fill="#f7f1e3"
              stroke="#b64714"
              strokeWidth="1.2"
            />
            <text
              x="167"
              y="72.5"
              textAnchor="middle"
              fill="#b64714"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.2"
            >
              TIGHT
            </text>

            <text
              x="22"
              y="95"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="9.2"
            >
              Closed beta stays live
            </text>
            <text
              x="22"
              y="109"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="600"
              fontSize="8.7"
            >
              Wider access waits for QA
            </text>
          </g>

          {/* Right card: Risk sign-off on track */}
          <g>
            <rect
              x="202"
              y="35"
              width="138"
              height="82"
              rx="4"
              fill="#f4efe4"
              stroke="#172334"
              strokeWidth="1.6"
            />
            <rect x="210" y="41" width="84" height="15" rx="3" fill="#172334" />
            <text
              x="252"
              y="51.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8.1"
              letterSpacing="0.35"
            >
              RISK SIGN-OFF
            </text>
            <text
              x="271"
              y="77"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="16"
              letterSpacing="0.3"
            >
              ON TRACK
            </text>
            <text
              x="210"
              y="95"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="9"
            >
              Priya backs full QA
            </text>
            <text
              x="210"
              y="109"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="600"
              fontSize="8.5"
            >
              Schedule hit absorbed
            </text>
          </g>

          <text
            x="177"
            y="135"
            textAnchor="middle"
            fill="#b64714"
            fontFamily={fontStack}
            fontWeight="700"
            fontSize="8.5"
            letterSpacing="0.45"
          >
            3-WEEK QA WINDOW LOCKED · WIDER ACCESS WAITS FOR QA
          </text>
        </>
      )}

      {mode === 'ceo_waiver' && (
        <>
          {/* Left card dimmed: 3 wks QA skipped */}
          <g opacity={0.52}>
            <rect
              x="14"
              y="35"
              width="138"
              height="82"
              rx="4"
              fill="#f7f1e3"
              stroke="#172334"
              strokeWidth="1.2"
              strokeDasharray="4 3"
            />
            <text
              x="22"
              y="51"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8.4"
              letterSpacing="0.35"
            >
              QA SKIPPED
            </text>
            <text
              x="83"
              y="77"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="16"
            >
              3 WKS
            </text>
            <text
              x="83"
              y="95"
              textAnchor="middle"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="600"
              fontSize="8.6"
            >
              Tests bypassed
            </text>
            <text
              x="83"
              y="109"
              textAnchor="middle"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="600"
              fontSize="8.6"
            >
              Wk 12 target held
            </text>
          </g>

          {/* Right card highlighted: CEO risk acceptance & monitoring */}
          <g>
            <rect
              x="160"
              y="35"
              width="180"
              height="82"
              rx="4"
              fill="#fdf0ea"
              stroke="#d95d24"
              strokeWidth="2.2"
            />
            <rect x="168" y="41" width="118" height="15" rx="3" fill="#d95d24" />
            <text
              x="227"
              y="51.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8.1"
              letterSpacing="0.35"
            >
              CEO RISK ACCEPTANCE
            </text>

            {/* Animated ink check */}
            <path
              className="testing-mark-stroke"
              pathLength={1}
              d="M 310 47 L 316 53 L 328 40"
              fill="none"
              stroke="#d95d24"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            <text
              x="250"
              y="77"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="14.5"
              letterSpacing="0.2"
            >
              SIGNED OVER RISK
            </text>
            <text
              x="168"
              y="95"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="9.1"
            >
              24/7 launch monitoring
            </text>
            <text
              x="168"
              y="109"
              fill="#b64714"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.8"
            >
              Priya holds pause switch
            </text>
          </g>

          <text
            x="177"
            y="135"
            textAnchor="middle"
            fill="#b64714"
            fontFamily={fontStack}
            fontWeight="700"
            fontSize="8.5"
            letterSpacing="0.45"
          >
            WK 12 TARGET HELD · CEO ACCEPTS RISK · 24/7 WATCH
          </text>
        </>
      )}

      {mode === 'phased_rollout' && (
        <>
          {/* Vertical dashed divider */}
          <line
            x1="177"
            y1="35"
            x2="177"
            y2="112"
            stroke="#718096"
            strokeWidth="1.4"
            strokeDasharray="4 3"
          />

          {/* Left: 10% waitlist expansion */}
          <g>
            <rect
              x="14"
              y="35"
              width="154"
              height="77"
              rx="4"
              fill="#f4efe4"
              stroke="#172334"
              strokeWidth="1.6"
            />
            <rect x="22" y="41" width="114" height="15" rx="3" fill="#172334" />
            <text
              x="79"
              y="51.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8.1"
              letterSpacing="0.35"
            >
              WAITLIST EXPANSION
            </text>
            <text
              x="91"
              y="83"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="24"
            >
              10%
            </text>
            <text
              x="91"
              y="103"
              textAnchor="middle"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="600"
              fontSize="8.8"
            >
              Past beta · Loss cap
            </text>
          </g>

          {/* Right: Fraud QA continues */}
          <g>
            <rect
              x="186"
              y="35"
              width="154"
              height="77"
              rx="4"
              fill="#fdf0ea"
              stroke="#d95d24"
              strokeWidth="1.6"
            />
            <rect x="194" y="41" width="102" height="15" rx="3" fill="#d95d24" />
            <text
              x="245"
              y="51.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8.1"
              letterSpacing="0.35"
            >
              FRAUD QA ACTIVE
            </text>
            <text
              x="263"
              y="83"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="22"
            >
              3 WKS
            </text>
            <text
              x="263"
              y="103"
              textAnchor="middle"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="600"
              fontSize="8.8"
            >
              Testing continues
            </text>
          </g>

          {/* Bottom bar */}
          <g className="testing-reveal">
            <rect x="14" y="118" width="326" height="22" rx="3" fill="#172334" />
            <text
              x="177"
              y="132"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8.6"
              letterSpacing="0.5"
            >
              CLOSED BETA + 10% WAITLIST · QA CONTINUING
            </text>
          </g>
        </>
      )}
    </svg>
  );
}
