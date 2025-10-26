import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { StatusChip } from '../components/StatusChip';
import { Timeline } from '../components/Timeline';
import { useOrderStore } from '../store/orderStore';
import { formatDate } from '../utils/date';

export function OrderDetailPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const order = useOrderStore((state) => (orderId ? state.orders.find((item) => item.id === orderId) : undefined));
  const fetchOrder = useOrderStore((state) => state.fetchOrder);
  const reorder = useOrderStore((state) => state.reorder);
  const [loading, setLoading] = useState(() => !order);
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    if (!orderId) {
      return;
    }

    if (order) {
      setLoading(false);
      return;
    }

    const run = async () => {
      setLoading(true);
      setError(undefined);
      try {
        await fetchOrder(orderId);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load order');
      } finally {
        setLoading(false);
      }
    };

    void run();
  }, [orderId, order, fetchOrder]);

  if (!orderId) {
    return null;
  }

  if (loading) {
    return <div className="empty-state">Loading order…</div>;
  }

  if (!order) {
    return (
      <div className="empty-state">
        <p>Order not found.</p>
        {error && <p>{error}</p>}
        <button type="button" className="button-secondary" onClick={() => navigate(-1)}>
          Go back
        </button>
      </div>
    );
  }

  const totalItems = order.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div>
      <header className="card" style={{ marginBottom: '1.5rem' }}>
        <button type="button" className="button-secondary" onClick={() => navigate(-1)} style={{ marginBottom: '1rem' }}>
          Back
        </button>
        <div className="card-header">
          <div>
            <strong style={{ fontSize: '1.1rem' }}>{order.pharmacyName}</strong>
            <div className="inventory-meta" style={{ marginTop: '0.35rem' }}>
              <span>Reference {order.reference}</span>
              <span>{totalItems} units</span>
            </div>
          </div>
          <StatusChip status={order.status} />
        </div>
        <div style={{ display: 'grid', gap: '0.5rem', fontSize: '0.85rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Placed</span>
            <strong>{formatDate(order.placedAt)}</strong>
          </div>
          {order.expectedDelivery && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Expected delivery</span>
              <strong>{formatDate(order.expectedDelivery)}</strong>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Order total</span>
            <strong>${order.total.toFixed(2)}</strong>
          </div>
        </div>
      </header>

      <section className="card">
        <h2 className="section-title" style={{ marginTop: 0 }}>
          Item breakdown
          <span className="badge">{order.items.length} line items</span>
        </h2>
        <div className="order-items">
          {order.items.map((item) => (
            <div key={item.id} className="order-item">
              <div>
                <strong style={{ display: 'block' }}>{item.name}</strong>
                <span>
                  {item.quantity} {item.unit}
                </span>
              </div>
              <strong>${item.price.toFixed(2)}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="card" style={{ marginTop: '1.5rem' }}>
        <h2 className="section-title" style={{ marginTop: 0 }}>
          Status timeline
          <span className="badge">{order.statusHistory.length} updates</span>
        </h2>
        <Timeline events={order.statusHistory} />
      </section>

      <section style={{ marginTop: '2rem', display: 'grid', gap: '0.75rem' }}>
        <button type="button" className="button-primary" onClick={() => reorder(order.id)}>
          Reorder items
        </button>
      </section>
    </div>
  );
}
