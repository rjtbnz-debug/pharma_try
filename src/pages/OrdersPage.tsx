import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { OrderList } from '../components/OrderList';
import { ReorderBanner } from '../components/ReorderBanner';
import { useInterval } from '../hooks/useInterval';
import { useOrderStore } from '../store/orderStore';
import { useCartStore } from '../store/cartStore';
import { formatDate } from '../utils/date';

const AUTO_REFRESH_INTERVAL = 45_000; // 45 seconds
const AUTO_REFRESH_FAILURE_LIMIT = 3;

export function OrdersPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'current' | 'previous'>('current');
  const {
    orders,
    loading,
    error,
    refresh,
    initialize,
    lastSyncedAt,
    source,
    reorderFeedback,
    clearReorderFeedback,
    autoRefreshFailures,
  } = useOrderStore((state) => ({
    orders: state.orders,
    loading: state.loading,
    error: state.error,
    refresh: state.refresh,
    initialize: state.initialize,
    lastSyncedAt: state.lastSyncedAt,
    source: state.source,
    reorderFeedback: state.reorderFeedback,
    clearReorderFeedback: state.clearReorderFeedback,
    autoRefreshFailures: state.autoRefreshFailures,
  }));

  const cartSource = useCartStore((state) => state.source);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  useInterval(
    () => {
      void refresh();
    },
    autoRefreshFailures >= AUTO_REFRESH_FAILURE_LIMIT ? null : AUTO_REFRESH_INTERVAL
  );

  useEffect(() => {
    if (!reorderFeedback) {
      return undefined;
    }

    const timeout = setTimeout(() => clearReorderFeedback(), 5000);
    return () => clearTimeout(timeout);
  }, [reorderFeedback, clearReorderFeedback]);

  const currentOrders = useMemo(() => {
    return orders
      .filter((order) => ['PENDING', 'APPROVED', 'PACKED'].includes(order.status))
      .sort((a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime());
  }, [orders]);

  const previousOrders = useMemo(() => {
    return orders
      .filter((order) => !['PENDING', 'APPROVED', 'PACKED'].includes(order.status))
      .sort((a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime());
  }, [orders]);

  const reorderReference = useMemo(() => {
    if (!reorderFeedback?.orderId) {
      return undefined;
    }

    return orders.find((order) => order.id === reorderFeedback.orderId)?.reference;
  }, [orders, reorderFeedback?.orderId]);

  return (
    <div>
      {reorderReference && (
        <ReorderBanner
          orderReference={reorderReference}
          source={cartSource || reorderFeedback?.source}
          onDismiss={() => clearReorderFeedback()}
        />
      )}

      <div className="refresh-banner">
        <div>
          <strong style={{ display: 'block' }}>Order sync</strong>
          Last synced {lastSyncedAt ? formatDate(lastSyncedAt, 'MMM D, h:mm A') : 'never'}
          {source && <span style={{ marginLeft: '0.35rem' }}>({source})</span>}
        </div>
        <button type="button" onClick={() => void refresh()} disabled={loading}>
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      <div className="app-tabs" role="tablist" aria-label="Order list view">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'current'}
          className={`app-tab ${activeTab === 'current' ? 'active' : ''}`}
          onClick={() => setActiveTab('current')}
        >
          Current
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'previous'}
          className={`app-tab ${activeTab === 'previous' ? 'active' : ''}`}
          onClick={() => setActiveTab('previous')}
        >
          Past
        </button>
      </div>

      {error && (
        <div className="info-banner" style={{ background: 'rgba(248, 113, 113, 0.18)', color: 'var(--danger)' }}>
          {error}
        </div>
      )}

      {activeTab === 'current' ? (
        <OrderList
          orders={currentOrders}
          emptyPlaceholder="No active orders right now."
          onSelectOrder={(order) => navigate(`/orders/${order.id}`)}
        />
      ) : (
        <OrderList
          orders={previousOrders}
          emptyPlaceholder="No past orders yet."
          onSelectOrder={(order) => navigate(`/orders/${order.id}`)}
        />
      )}
    </div>
  );
}
