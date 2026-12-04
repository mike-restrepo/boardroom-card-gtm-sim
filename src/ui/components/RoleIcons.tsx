import type { StakeholderId } from '../../../schema/types.js';

interface ExecutiveRoleIconProps {
  id: StakeholderId;
  size?: number;
  className?: string;
}

/**
 * Editorial role icons for the Quarter Briefing, top leadership mood row, and compact speaker tabs.
 * Marked decorative so screen readers read only the live text name, role, and mood.
 */
export function ExecutiveRoleIcon({
  id,
  size = 22,
  className = 'role-icon',
}: ExecutiveRoleIconProps) {
  switch (id) {
    case 'cfo':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          width={size}
          height={size}
          aria-hidden="true"
          focusable="false"
        >
          {/* Tied money bag */}
          <path
            d="M8.5 3.5 H15.5 L14 7 C17.8 8.7 19.5 11.8 19.5 15.3 C19.5 19.1 16.5 21 12 21 C7.5 21 4.5 19.1 4.5 15.3 C4.5 11.8 6.2 8.7 10 7 Z"
            fill="#f7efe1"
            stroke="#172334"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M9.2 7.2 H14.8"
            stroke="#172334"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M14.3 11.5 C13.5 10.6 10.3 10.6 10.1 12.2 C9.9 13.8 14.1 13.6 13.9 15.5 C13.7 17.1 10.4 17.2 9.7 16.1"
            fill="none"
            stroke="#d95d24"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12 9.7 V17.9"
            stroke="#d95d24"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'eng':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          width={size}
          height={size}
          aria-hidden="true"
          focusable="false"
        >
          {/* Microchip */}
          <rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="#f7efe1" stroke="#172334" strokeWidth="1.7" />
          <rect x="9.5" y="9.5" width="5" height="5" rx="0.8" fill="#fdf0ea" stroke="#d95d24" strokeWidth="1.6" />
          <path
            d="M9.5 3.5 V6.5 M14.5 3.5 V6.5 M9.5 17.5 V20.5 M14.5 17.5 V20.5 M3.5 9.5 H6.5 M3.5 14.5 H6.5 M17.5 9.5 H20.5 M17.5 14.5 H20.5"
            stroke="#172334"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'sales':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          width={size}
          height={size}
          aria-hidden="true"
          focusable="false"
        >
          {/* Rising line chart */}
          <path d="M4 4.5 V19.5 H19.5" fill="none" stroke="#172334" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          <path
            d="M6.5 15.5 L10.5 11.5 L14 13.5 L18.5 7.5"
            fill="none"
            stroke="#d95d24"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M15.2 7.5 H18.5 V10.8"
            fill="none"
            stroke="#d95d24"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'risk':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          width={size}
          height={size}
          aria-hidden="true"
          focusable="false"
        >
          {/* Shield */}
          <path
            d="M12 3.5 L19 6.2 V11.8 C19 16.2, 16 19.4, 12 20.8 C8 19.4, 5 16.2, 5 11.8 V6.2 Z"
            fill="#f7efe1"
            stroke="#172334"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M9.2 12.2 L11.2 14.2 L15 10"
            fill="none"
            stroke="#d95d24"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}
