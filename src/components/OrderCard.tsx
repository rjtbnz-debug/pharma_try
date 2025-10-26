import { Order } from '../types';
import { formatDate, timeFromNow } from '../utils/date';
import { StatusChip } from './StatusChip';

interface OrderCardProps {
  order: Order;
  onSelect?: (order: Order) => void;
}

export function OrderCard({ order, onSelect }: OrderCardProps) {
  const latestHistory = order.statusHistory[order.statusHistory.length - 1];
  const totalItems = order.items.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <article
      className="card"
      role="button"
      tabIndex={0}
      style={{ cursor: onSelect ? 'pointer' : 'default' }}
      onClick={() => onSelect?.(order)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          onSelect?.(order);
        }
      }}
    >
      <header className="card-header">
        <div>
          <strong style={{ display: 'block', fontSize: '1rem' }}>{order.pharmacyName}</strong>
          <span className="badge">{order.reference}</span>
        </div>
        <StatusChip status={order.status} />
      </header>

      <section style={{ display: 'grid', gap: '0.35rem', fontSize: '0.85rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span className="order-meta">Placed</span>
          <span>{formatDate(order.placedAt, 'MMM D, YYYY')}</span>
        </div>
        {order.expectedDelivery && (
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span className="order-meta">Expected delivery</span>
            <span>
              {formatDate(order.expectedDelivery, 'MMM D')}
              <small style={{ marginLeft: '0.35rem', color: 'var(--muted)' }}>{timeFromNow(order.expectedDelivery)}</small>
            </span>
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span className="order-meta">Items</span>
          <span>{totalItems}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span className="order-meta">Last update</span>
          <span>
            {formatDate(latestHistory?.timestamp, 'MMM D, h:mm A')}
            <small style={{ marginLeft: '0.35rem', color: 'var(--muted)' }}>{timeFromNow(latestHistory?.timestamp)}</small>
          </span>
        </div>
      </section>
    </article>
  );
}
