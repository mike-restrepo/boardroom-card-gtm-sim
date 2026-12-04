interface EarlyPayProofProps {
  crossedOut: boolean;
  className?: string;
}

/**
 * Elena's customer-facing EARLY PAY campaign proof: bold headline, cream paper,
 * one-week tear-off calendar (Today in orange, Payday in navy), and a slim
 * orange Dayline card tucked across the calendar's lower edge. Keeps the poster
 * and Option B's single ink stroke in one SVG viewBox (0 0 240 296).
 */
export function EarlyPayProof({ crossedOut, className }: EarlyPayProofProps) {
  const label = crossedOut
    ? 'Early Pay campaign proof with an ink stroke crossing out EARLY PAY'
    : 'Early Pay campaign proof showing a one-week calendar with Today in orange, Payday in navy, and a Dayline card tucked along the bottom edge';

  const days = ['M', 'T', 'W', 'T', 'F'];

  return (
    <svg
      viewBox="0 0 240 296"
      role="img"
      aria-label={label}
      data-testid="early-pay-proof"
      data-crossed-out={crossedOut ? 'true' : 'false'}
      className={className ? `table-prop-svg ${className}` : 'table-prop-svg'}
    >
      {/* Subtle paper edge shadow */}
      <rect x="15" y="13" width="214" height="272" rx="3" fill="#d3c7b2" />
      {/* Warm cream poster stock */}
      <rect
        x="10"
        y="8"
        width="214"
        height="272"
        rx="3"
        fill="#f7efe1"
        stroke="#273240"
        strokeWidth="1.6"
      />

      {/* Large condensed italic navy headline */}
      <text
        x="28"
        y="56"
        fill="#192536"
        fontFamily="'Arial Narrow', 'Helvetica Neue', Arial, sans-serif"
        fontWeight="900"
        fontStyle="italic"
        fontSize="40"
        letterSpacing="0.5"
      >
        EARLY
      </text>
      <text
        x="28"
        y="96"
        fill="#192536"
        fontFamily="'Arial Narrow', 'Helvetica Neue', Arial, sans-serif"
        fontWeight="900"
        fontStyle="italic"
        fontSize="42"
        letterSpacing="0.8"
      >
        PAY
      </text>

      {/* One-week tear-off calendar */}
      <rect x="30" y="114" width="184" height="122" rx="4" fill="#d8cbb5" />
      <rect
        x="26"
        y="110"
        width="184"
        height="122"
        rx="4"
        fill="#fffdf8"
        stroke="#172334"
        strokeWidth="1.8"
      />
      {/* Navy tear-off header bar & rings */}
      <rect x="26" y="110" width="184" height="21" rx="4" fill="#172334" />
      <rect x="26" y="122" width="184" height="9" fill="#172334" />
      <circle cx="64" cy="119" r="3.4" fill="#f7efe1" />
      <circle cx="172" cy="119" r="3.4" fill="#f7efe1" />
      {/* Perforated tear line */}
      <line
        x1="31"
        y1="135"
        x2="205"
        y2="135"
        stroke="#9aa3b2"
        strokeWidth="1.1"
        strokeDasharray="3 3"
      />

      {/* Five weekday columns (M T W T F) */}
      {days.map((day, idx) => {
        const colW = 172 / 5;
        const cx = 32 + idx * colW + colW / 2;
        const isToday = idx === 1;
        const isPayday = idx === 4;
        return (
          <g key={`day-${idx}`}>
            {idx > 0 && (
              <line
                x1={32 + idx * colW}
                y1="138"
                x2={32 + idx * colW}
                y2="225"
                stroke="#e6decb"
                strokeWidth="1"
              />
            )}
            <text
              x={cx}
              y="150"
              textAnchor="middle"
              fill={isToday ? '#b64714' : isPayday ? '#172334' : '#586474'}
              fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
              fontWeight="800"
              fontSize="10.5"
            >
              {day}
            </text>

            {!isToday && !isPayday && (
              <circle cx={cx} cy="172" r="3.2" fill="#c7bca6" />
            )}

            {isToday && (
              <>
                <circle cx={cx} cy="172" r="11.5" fill="#e45724" />
                <text
                  x={cx}
                  y="175.5"
                  textAnchor="middle"
                  fill="#fffdf8"
                  fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
                  fontWeight="800"
                  fontSize="10"
                >
                  12
                </text>
                <text
                  x={cx}
                  y="196"
                  textAnchor="middle"
                  fill="#b64714"
                  fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
                  fontWeight="800"
                  fontSize="8.2"
                  letterSpacing="0.3"
                >
                  TODAY
                </text>
              </>
            )}

            {isPayday && (
              <>
                <circle cx={cx} cy="172" r="11.5" fill="#172334" />
                <text
                  x={cx}
                  y="175.5"
                  textAnchor="middle"
                  fill="#fffdf8"
                  fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
                  fontWeight="800"
                  fontSize="10"
                >
                  15
                </text>
                <text
                  x={cx}
                  y="196"
                  textAnchor="middle"
                  fill="#172334"
                  fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
                  fontWeight="800"
                  fontSize="8.2"
                  letterSpacing="0.2"
                >
                  PAYDAY
                </text>
              </>
            )}
          </g>
        );
      })}

      {/* Slim orange Dayline card tucked cleanly across the calendar's lower edge */}
      <g transform="translate(80, 214) rotate(-3.5)">
        <rect x="3" y="4" width="124" height="66" rx="6" fill="#2d3643" opacity="0.24" />
        <rect x="0" y="1.5" width="124" height="66" rx="6" fill="#9c3711" />
        <rect x="0" y="0" width="124" height="65" rx="6" fill="#e45724" />
        <text
          x="11"
          y="21"
          fill="#fffdf8"
          fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
          fontWeight="700"
          fontSize="15.5"
          letterSpacing="-0.2"
        >
          Dayline
        </text>
        <rect
          x="95"
          y="13"
          width="17"
          height="13"
          rx="2"
          fill="#d2cbc0"
          stroke="#463f38"
          strokeWidth="1"
        />
        <line x1="103.5" y1="13" x2="103.5" y2="26" stroke="#5b544c" strokeWidth="0.8" />
        <line x1="95" y1="19.5" x2="112" y2="19.5" stroke="#5b544c" strokeWidth="0.8" />
        <line x1="74" y1="42" x2="112" y2="42" stroke="#fffdf8" strokeWidth="2.6" strokeLinecap="round" opacity="0.94" />
        <line x1="82" y1="49" x2="112" y2="49" stroke="#fffdf8" strokeWidth="2.6" strokeLinecap="round" opacity="0.94" />
        <text
          x="11"
          y="57"
          fill="#fffdf8"
          fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
          fontWeight="600"
          fontSize="7.5"
        >
          Borough &amp; Bay
        </text>
      </g>

      {/* Signature Option B single ink stroke in the exact same coordinate space */}
      {crossedOut && (
        <path
          className="early-pay-strike"
          pathLength={1}
          d="M 20 102 C 74 80, 144 54, 204 26"
          fill="none"
          stroke="#172334"
          strokeWidth="9.5"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

interface TablePropProps {
  className?: string;
}

/**
 * Marcus's 12-week engineering launch calendar.
 */
export function TwelveWeekCalendar({ className }: TablePropProps) {
  const cols = [0, 1, 2, 3, 4, 5];
  const rows = [0, 1, 2];

  return (
    <svg
      viewBox="0 0 240 140"
      role="img"
      aria-label="12-week launch calendar grid marked with tight engineering sprints"
      className={className ? `table-prop-svg ${className}` : 'table-prop-svg'}
    >
      <rect x="10" y="10" width="222" height="122" rx="3" fill="#dcd3c1" />
      <rect
        x="6"
        y="6"
        width="222"
        height="122"
        rx="3"
        fill="#fcf8ef"
        stroke="#172334"
        strokeWidth="2.2"
      />
      <text
        x="18"
        y="27"
        fill="#172334"
        fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
        fontWeight="800"
        fontSize="13"
        letterSpacing="1"
      >
        12 WEEKS
      </text>
      <text
        x="216"
        y="27"
        textAnchor="end"
        fill="#4a5568"
        fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
        fontWeight="700"
        fontSize="9.5"
      >
        TARGET LAUNCH
      </text>

      <rect
        x="16"
        y="36"
        width="200"
        height="80"
        fill="#f7f2e7"
        stroke="#172334"
        strokeWidth="1.5"
      />
      {cols.slice(1).map((c) => (
        <line
          key={`vc-${c}`}
          x1={16 + c * (200 / 6)}
          y1={36}
          x2={16 + c * (200 / 6)}
          y2={116}
          stroke="#9aa3b2"
          strokeWidth="1"
        />
      ))}
      {rows.slice(1).map((r) => (
        <line
          key={`hr-${r}`}
          x1={16}
          y1={36 + r * (80 / 3)}
          x2={216}
          y2={36 + r * (80 / 3)}
          stroke="#9aa3b2"
          strokeWidth="1"
        />
      ))}

      <rect x="20" y="42" width="124" height="14" rx="2" fill="#4f6d8a" opacity="0.82" />
      <rect x="54" y="69" width="122" height="14" rx="2" fill="#4f6d8a" opacity="0.65" />
      <rect
        x="118"
        y="95"
        width="94"
        height="14"
        rx="2"
        fill="#d95d24"
        fillOpacity="0.22"
        stroke="#d95d24"
        strokeWidth="1.5"
        strokeDasharray="4 3"
      />
    </svg>
  );
}

/**
 * Slim vivid orange Dayline payment card lying across angled clipped papers,
 * redrawn faithfully from the foreground of docs/references/feature-fight.png.
 */
export function DaylineCardProp({ className }: TablePropProps) {
  return (
    <svg
      viewBox="0 0 240 150"
      role="img"
      aria-label="Orange Dayline by Borough and Bay payment card resting on angled clipped papers"
      className={className ? `table-prop-svg ${className}` : 'table-prop-svg'}
    >
      {/* Cool slate-blue lower paper edge peeking on the left */}
      <polygon
        points="22,38 56,30 34,136 8,132"
        fill="#98a5b0"
        stroke="#172334"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Second cream sheet peeking underneath on the right & bottom */}
      <polygon
        points="42,20 226,28 232,140 24,138"
        fill="#f2e8d4"
        stroke="#172334"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Top warm manila sheet angled slightly */}
      <polygon
        points="48,14 214,22 222,136 16,134"
        fill="#ebd9ba"
        stroke="#172334"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Inner sheet edge line on the left for stacked paper depth */}
      <line x1="28" y1="133" x2="54" y2="20" stroke="#4a5568" strokeWidth="1" opacity="0.55" />

      {/* Metallic paperclip gripping the upper-left paper edge */}
      <path
        d="M52 24 L61 11 C63 8, 67 10, 65 13 L56 26 C54 29, 58 32, 61 28 L69 16"
        fill="none"
        stroke="#2a3442"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Slim orange payment card + contact shadow resting at slight clockwise tilt */}
      <g transform="translate(52, 34) rotate(4.5)">
        {/* Small soft contact shadow beneath card */}
        <rect x="4" y="5" width="144" height="84" rx="7" fill="#2d3643" opacity="0.28" />
        {/* Card bottom thickness edge */}
        <rect x="0" y="2" width="144" height="84" rx="7" fill="#9c3711" />
        {/* Card face */}
        <rect x="0" y="0" width="144" height="83" rx="7" fill="#e45724" />

        {/* Dayline wordmark */}
        <text
          x="13"
          y="26"
          fill="#fffdf8"
          fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
          fontWeight="700"
          fontSize="19"
          letterSpacing="-0.2"
        >
          Dayline
        </text>

        {/* Metallic EMV chip */}
        <rect
          x="110"
          y="18"
          width="21"
          height="16"
          rx="2.5"
          fill="#d2cbc0"
          stroke="#463f38"
          strokeWidth="1.1"
        />
        <line x1="120.5" y1="18" x2="120.5" y2="34" stroke="#5b544c" strokeWidth="0.9" />
        <line x1="110" y1="26" x2="131" y2="26" stroke="#5b544c" strokeWidth="0.9" />

        {/* Staggered white horizontal accent bars */}
        <line x1="78" y1="56" x2="128" y2="56" stroke="#fffdf8" strokeWidth="3.2" strokeLinecap="round" opacity="0.94" />
        <line x1="66" y1="64" x2="116" y2="64" stroke="#fffdf8" strokeWidth="3.2" strokeLinecap="round" opacity="0.94" />

        {/* Issuer lettering with clear space */}
        <text
          x="13"
          y="72"
          fill="#fffdf8"
          fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
          fontWeight="600"
          fontSize="9.2"
          letterSpacing="0.1"
        >
          Borough &amp; Bay
        </text>
      </g>
    </svg>
  );
}

/**
 * Dana's $2M budget sheet and pencil.
 */
export function DanaBudgetSheet({ className }: TablePropProps) {
  return (
    <svg
      viewBox="0 0 200 130"
      role="img"
      aria-label="Dana Okafor's two-million-dollar budget worksheet and pencil"
      className={className ? `table-prop-svg ${className}` : 'table-prop-svg'}
    >
      <rect
        x="14"
        y="12"
        width="172"
        height="106"
        rx="3"
        fill="#fcf8ef"
        stroke="#172334"
        strokeWidth="2.2"
      />
      <text
        x="26"
        y="32"
        fill="#172334"
        fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
        fontWeight="800"
        fontSize="11.5"
        letterSpacing="0.8"
      >
        BUDGET CAP · $2M
      </text>
      <line x1="26" y1="42" x2="174" y2="42" stroke="#172334" strokeWidth="1.5" />
      {[0, 1, 2, 3].map((row) => (
        <line
          key={`br-${row}`}
          x1="26"
          y1={56 + row * 15}
          x2="174"
          y2={56 + row * 15}
          stroke="#c8bfa9"
          strokeWidth="1.1"
        />
      ))}
      <line x1="118" y1="42" x2="118" y2="108" stroke="#c8bfa9" strokeWidth="1.2" />
      <g transform="translate(132, 88) rotate(-26)">
        <rect x="0" y="0" width="52" height="7" rx="1.5" fill="#e2b44c" stroke="#172334" strokeWidth="1.5" />
        <polygon points="0,0 -9,3.5 0,7" fill="#f3dfc1" stroke="#172334" strokeWidth="1.3" />
      </g>
    </svg>
  );
}

/**
 * Priya's closed dark risk ledger and water glass.
 */
export function PriyaRiskNotebook({ className }: TablePropProps) {
  return (
    <svg
      viewBox="0 0 200 130"
      role="img"
      aria-label="Priya Raman's closed dark risk review notebook"
      className={className ? `table-prop-svg ${className}` : 'table-prop-svg'}
    >
      <rect x="18" y="28" width="128" height="82" rx="4" fill="#253244" stroke="#172334" strokeWidth="2.2" />
      <line x1="34" y1="28" x2="34" y2="110" stroke="#101824" strokeWidth="2.2" />
      <text
        x="48"
        y="62"
        fill="#f6f2e9"
        fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
        fontWeight="700"
        fontSize="11"
        letterSpacing="0.8"
      >
        RISK REVIEW
      </text>
      <text
        x="48"
        y="79"
        fill="#c7d0dc"
        fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
        fontSize="9.5"
      >
        Early Pay · Open Item
      </text>
      <path
        d="M158 34 L184 34 L180 102 L162 102 Z"
        fill="#e7eff6"
        stroke="#172334"
        strokeWidth="2"
      />
      <path d="M160 66 L182 66 L180 100 L162 100 Z" fill="#b7cde0" opacity="0.7" />
    </svg>
  );
}
