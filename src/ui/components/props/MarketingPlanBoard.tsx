import type { DecisionOptionId } from '../../../../schema/types.js';
import { formatBudget } from '../../format.js';
import type { MarketingBoardMode } from '../../scenes/marketingBet.js';

interface MarketingPlanBoardProps {
  mode: MarketingBoardMode;
  budgetK: number;
  costs: Record<DecisionOptionId, number>;
  className?: string;
}

function getBoardAriaLabel(
  mode: MarketingBoardMode,
  budgetK: number,
  costs: Record<DecisionOptionId, number>,
): string {
  const reserve = formatBudget(budgetK);
  switch (mode) {
    case 'pending': {
      const creatorAfter =
        budgetK >= costs.A
          ? `leaves ${formatBudget(budgetK - costs.A)} in reserve`
          : `requires ${formatBudget(costs.A)} remaining`;
      const partnerAfter = formatBudget(Math.max(0, budgetK - costs.B));
      const referralAfter = formatBudget(Math.max(0, budgetK - costs.C));
      return `Borough and Bay marketing mix brief with ${reserve} in launch reserve. Compares Option A creator campaign at ${formatBudget(costs.A)} (${creatorAfter}, peak demand, creator card-terms claim risk), Option B delivery-app partnership at ${formatBudget(costs.B)} (leaves ${partnerAfter}, co-marketing reach, requires engineering integration), and Option C organic referrals at ${formatBudget(costs.C)} (leaves ${referralAfter}, steady demand, maximizes launch reserve).`;
    }
    case 'creator_campaign':
      return `Borough and Bay marketing mix brief confirming the ${formatBudget(costs.A)} creator campaign funded, leaving ${reserve} in launch reserve with terms review required so creators do not overpromise.`;
    case 'partner_integration':
      return `Borough and Bay marketing mix brief confirming the ${formatBudget(costs.B)} delivery-app co-marketing partnership, leaving ${reserve} in launch reserve while two engineers shift to build the integration.`;
    case 'organic_referrals':
      return `Borough and Bay marketing mix brief confirming the ${formatBudget(costs.C)} organic referral waitlist, keeping ${reserve} in launch reserve with no engineering drag and no creator claim risk.`;
  }
}

/**
 * Borough & Bay marketing mix brief comparing the $500K creator campaign,
 * $100K delivery-app partnership (engineering dependency), and $50K organic referrals,
 * while surfacing launch reserve and creator terms risk.
 */
export function MarketingPlanBoard({
  mode,
  budgetK,
  costs,
  className,
}: MarketingPlanBoardProps) {
  const fontStack = "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  const reserveText = formatBudget(budgetK);
  const canAffordCreators = budgetK >= costs.A;

  return (
    <svg
      viewBox="0 0 360 164"
      role="img"
      aria-label={getBoardAriaLabel(mode, budgetK, costs)}
      data-testid="marketing-plan-board"
      data-mode={mode}
      className={className ? `table-prop-svg ${className}` : 'table-prop-svg'}
    >
      {/* Subtle paper stack shadow */}
      <rect x="8" y="8" width="346" height="150" rx="4" fill="#d8cbb5" />
      {/* Warm cream marketing brief sheet */}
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
        fontSize="9"
        letterSpacing="0.8"
      >
        MARKETING MIX BRIEF
      </text>
      <text
        x="340"
        y="20"
        textAnchor="end"
        fill="#f7d5c2"
        fontFamily={fontStack}
        fontWeight="700"
        fontSize="8.4"
        letterSpacing="0.65"
      >
        {mode === 'pending'
          ? `RESERVE: ${reserveText}`
          : `RESERVE LEFT: ${reserveText}`}
      </text>

      {mode === 'pending' && (
        <>
          {/* Column A: Creator Campaign */}
          <g>
            <rect
              x="12"
              y="34"
              width="108"
              height="88"
              rx="4"
              fill={canAffordCreators ? '#fdf0ea' : '#f3eee4'}
              stroke={canAffordCreators ? '#d95d24' : '#9aa3b2'}
              strokeWidth={canAffordCreators ? '1.7' : '1.3'}
              strokeDasharray={canAffordCreators ? undefined : '4 3'}
            />
            <rect
              x="18"
              y="40"
              width="96"
              height="14"
              rx="2.5"
              fill={canAffordCreators ? '#d95d24' : '#4a5568'}
            />
            <text
              x="66"
              y="50"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.9"
              letterSpacing="0.4"
            >
              A · CREATORS
            </text>
            <text
              x="66"
              y="72"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="16"
            >
              {formatBudget(costs.A)}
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
              {canAffordCreators
                ? `Leaves ${formatBudget(budgetK - costs.A)}`
                : `Needs ${formatBudget(costs.A)}`}
            </text>
            <text
              x="66"
              y="98"
              textAnchor="middle"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="600"
              fontSize="8"
            >
              Peak demand
            </text>
            {/* Bottom guardrail pill */}
            <rect
              x="17"
              y="104"
              width="98"
              height="14"
              rx="2.5"
              fill="#fbeeee"
              stroke="#d95d24"
              strokeWidth="0.8"
            />
            <path
              d="M 23 114.2 L 26.5 107.6 L 30 114.2 Z"
              fill="none"
              stroke="#b64714"
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
            <line
              x1="26.5"
              y1="109.8"
              x2="26.5"
              y2="112"
              stroke="#b64714"
              strokeWidth="1.15"
              strokeLinecap="round"
            />
            <text
              x="69"
              y="113.8"
              textAnchor="middle"
              fill="#9b2226"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.8"
            >
              Terms claim risk
            </text>
          </g>

          {/* Column B: Delivery-App Partner */}
          <g>
            <rect
              x="126"
              y="34"
              width="108"
              height="88"
              rx="4"
              fill="#f7f1e3"
              stroke="#172334"
              strokeWidth="1.5"
            />
            <rect x="132" y="40" width="96" height="14" rx="2.5" fill="#172334" />
            <text
              x="180"
              y="50"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.9"
              letterSpacing="0.4"
            >
              B · PARTNER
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
              {formatBudget(costs.B)}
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
              Leaves {formatBudget(Math.max(0, budgetK - costs.B))}
            </text>
            <text
              x="180"
              y="98"
              textAnchor="middle"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="600"
              fontSize="8"
            >
              Co-mktg reach
            </text>
            {/* Bottom eng dependency pill */}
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
            <path
              d="M 140 108.5 L 137.5 111 L 140 113.5 M 144 108.5 L 146.5 111 L 144 113.5"
              fill="none"
              stroke="#172334"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <text
              x="183"
              y="113.8"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.8"
            >
              Eng build req.
            </text>
          </g>

          {/* Column C: Organic Referrals */}
          <g>
            <rect
              x="240"
              y="34"
              width="108"
              height="88"
              rx="4"
              fill="#f4efe4"
              stroke="#172334"
              strokeWidth="1.5"
            />
            <rect x="246" y="40" width="96" height="14" rx="2.5" fill="#172334" />
            <text
              x="294"
              y="50"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.9"
              letterSpacing="0.4"
            >
              C · REFERRALS
            </text>
            <text
              x="294"
              y="72"
              textAnchor="middle"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="16"
            >
              {formatBudget(costs.C)}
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
              Leaves {formatBudget(Math.max(0, budgetK - costs.C))}
            </text>
            <text
              x="294"
              y="98"
              textAnchor="middle"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="600"
              fontSize="8"
            >
              Steady trickle
            </text>
            {/* Bottom reserve discipline pill */}
            <rect
              x="245"
              y="104"
              width="98"
              height="14"
              rx="2.5"
              fill="#eaf5ee"
              stroke="#1b5e3a"
              strokeWidth="0.9"
            />
            <path
              d="M 253 111.2 L 255.4 113.5 L 259.6 108.8"
              fill="none"
              stroke="#1b5e3a"
              strokeWidth="1.35"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <text
              x="297"
              y="113.8"
              textAnchor="middle"
              fill="#1b5e3a"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="7.8"
            >
              Max reserve
            </text>
          </g>

          {/* Footer guardrail bar */}
          <rect x="12" y="128" width="336" height="20" rx="3" fill="#efe8da" />
          <text
            x="180"
            y="141"
            textAnchor="middle"
            fill="#172334"
            fontFamily={fontStack}
            fontWeight="800"
            fontSize="8.1"
            letterSpacing="0.35"
          >
            LAUNCH RESERVE {reserveText} · HOLD CREATORS TO CARD TERMS
          </text>
        </>
      )}

      {mode === 'creator_campaign' && (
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
            <rect x="22" y="41" width="112" height="15" rx="3" fill="#d95d24" />
            <text
              x="78"
              y="51.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8.1"
              letterSpacing="0.35"
            >
              CREATORS FUNDED
            </text>

            <path
              className="marketing-mark-stroke"
              pathLength={1}
              d="M 168 47 L 174 53 L 186 40"
              fill="none"
              stroke="#d95d24"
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
              {formatBudget(costs.A)} SPEND
            </text>
            <text
              x="22"
              y="97"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.9"
            >
              Gig influencers · Peak demand
            </text>
            <text
              x="22"
              y="111"
              fill="#b64714"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.5"
            >
              Terms review: no overpromises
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
              fontSize="8.7"
            >
              Left for Wk 12
            </text>
            <text
              x="273"
              y="111"
              textAnchor="middle"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="600"
              fontSize="8.3"
            >
              Dana reforecasting
            </text>
          </g>

          <g className="marketing-reveal">
            <rect x="14" y="125" width="326" height="22" rx="3" fill="#172334" />
            <text
              x="177"
              y="139"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8.2"
              letterSpacing="0.4"
            >
              CREATOR CAMPAIGN LIVE · {reserveText} RESERVE LEFT · TERMS CHECK ON
            </text>
          </g>
        </>
      )}

      {mode === 'partner_integration' && (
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
            <rect x="22" y="41" width="112" height="15" rx="3" fill="#d95d24" />
            <text
              x="78"
              y="51.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8.1"
              letterSpacing="0.35"
            >
              PARTNER CO-MKTG
            </text>

            <path
              className="marketing-mark-stroke"
              pathLength={1}
              d="M 168 47 L 174 53 L 186 40"
              fill="none"
              stroke="#d95d24"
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
              {formatBudget(costs.B)} SPEND
            </text>
            <text
              x="22"
              y="97"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.9"
            >
              Delivery-app reach signed
            </text>
            <text
              x="22"
              y="111"
              fill="#b64714"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.5"
            >
              2 engineers pulled to build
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
              fontSize="8.7"
            >
              Left for Wk 12
            </text>
            <text
              x="273"
              y="111"
              textAnchor="middle"
              fill="#4a5568"
              fontFamily={fontStack}
              fontWeight="600"
              fontSize="8.3"
            >
              No creator-claim risk
            </text>
          </g>

          <g className="marketing-reveal">
            <rect x="14" y="125" width="326" height="22" rx="3" fill="#172334" />
            <text
              x="177"
              y="139"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8.2"
              letterSpacing="0.4"
            >
              PARTNER INTEGRATION SET · {reserveText} RESERVE LEFT · ENG SHIFTED
            </text>
          </g>
        </>
      )}

      {mode === 'organic_referrals' && (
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
              strokeWidth="1.9"
            />
            <rect x="22" y="41" width="118" height="15" rx="3" fill="#172334" />
            <text
              x="81"
              y="51.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8"
              letterSpacing="0.35"
            >
              ORGANIC REFERRALS
            </text>

            <path
              className="marketing-mark-stroke"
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
              fontSize="17"
            >
              {formatBudget(costs.C)} SPEND
            </text>
            <text
              x="22"
              y="97"
              fill="#172334"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.9"
            >
              Waitlist referral bonus live
            </text>
            <text
              x="22"
              y="111"
              fill="#1b5e3a"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.5"
            >
              No eng drag · No claim risk
            </text>
          </g>

          <g>
            <rect
              x="206"
              y="35"
              width="134"
              height="84"
              rx="4"
              fill="#eaf5ee"
              stroke="#1b5e3a"
              strokeWidth="1.7"
            />
            <rect x="214" y="41" width="96" height="15" rx="3" fill="#1b5e3a" />
            <text
              x="262"
              y="51.5"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8"
              letterSpacing="0.35"
            >
              RESERVE KEPT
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
              fontSize="8.7"
            >
              Left for Wk 12
            </text>
            <text
              x="273"
              y="111"
              textAnchor="middle"
              fill="#1b5e3a"
              fontFamily={fontStack}
              fontWeight="700"
              fontSize="8.3"
            >
              Dana backs discipline
            </text>
          </g>

          <g className="marketing-reveal">
            <rect x="14" y="125" width="326" height="22" rx="3" fill="#172334" />
            <text
              x="177"
              y="139"
              textAnchor="middle"
              fill="#fffdf8"
              fontFamily={fontStack}
              fontWeight="800"
              fontSize="8.2"
              letterSpacing="0.4"
            >
              REFERRAL WAITLIST LIVE · {reserveText} LAUNCH RESERVE KEPT
            </text>
          </g>
        </>
      )}
    </svg>
  );
}
