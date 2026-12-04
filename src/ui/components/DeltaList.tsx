import type { DeltaDisplayItem } from '../format.js';

interface DeltaListProps {
  items: DeltaDisplayItem[];
}

export function DeltaList({ items }: DeltaListProps) {
  if (items.length === 0) {
    return (
      <div className="delta-section">
        <p className="delta-heading">What Shifted</p>
        <p className="body-copy" style={{ marginBottom: 0 }}>
          No immediate shifts to budget, metrics, or stakeholder trust.
        </p>
      </div>
    );
  }

  return (
    <div className="delta-section">
      <p className="delta-heading">What Shifted</p>
      <ul className="delta-list">
        {items.map((item) => (
          <li
            key={item.key}
            className={`delta-chip delta-chip--${item.tone}`}
          >
            <span className="sr-only">{item.ariaLabel}</span>
            <span aria-hidden="true">{item.label}</span>
            <span aria-hidden="true">{item.display}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
