import { InventoryItem } from '../types';
import { formatDate, timeFromNow } from '../utils/date';

interface InventoryListProps {
  items: InventoryItem[];
}

export function InventoryList({ items }: InventoryListProps) {
  if (!items.length) {
    return <div className="empty-state">No inventory logged yet.</div>;
  }

  return (
    <div className="inventory-grid">
      {items.map((item) => {
        const belowThreshold = item.quantity <= item.threshold;
        const isCritical = item.quantity <= item.threshold * 0.5;

        return (
          <article key={item.id} className="card">
            <div className="inventory-item">
              <div>
                <strong>{item.name}</strong>
                <div className="inventory-meta">
                  <span>
                    {item.quantity} {item.unit}
                  </span>
                  <span>Threshold {item.threshold}</span>
                  <span>{item.source === 'REMOTE' ? 'Synced' : 'Local'}</span>
                </div>
              </div>
              {belowThreshold && (
                <span
                  style={{
                    background: isCritical ? 'rgba(248, 113, 113, 0.18)' : 'rgba(245, 158, 11, 0.18)',
                    color: isCritical ? 'var(--danger)' : 'var(--warning)',
                    padding: '0.25rem 0.6rem',
                    borderRadius: '999px',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                  }}
                >
                  {isCritical ? 'Critical' : 'Low'}
                </span>
              )}
            </div>
            <div className={`inventory-alert ${isCritical ? 'alert-danger' : belowThreshold ? 'alert-warning' : ''}`.trim()}>
              Last updated {formatDate(item.updatedAt, 'MMM D, h:mm A')} ({timeFromNow(item.updatedAt)})
            </div>
          </article>
        );
      })}
    </div>
  );
}
