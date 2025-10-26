import { useEffect, useState } from 'react';
import { InventoryForm } from '../components/InventoryForm';
import { InventoryList } from '../components/InventoryList';
import { InventoryPayload } from '../types';
import { useInventoryStore } from '../store/inventoryStore';
import { formatDate } from '../utils/date';

export function InventoryPage() {
  const { initialize, items, loading, upsert, lastSyncedAt, source } = useInventoryStore((state) => ({
    initialize: state.initialize,
    items: state.items,
    loading: state.loading,
    upsert: state.upsert,
    lastSyncedAt: state.lastSyncedAt,
    source: state.source,
  }));
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | undefined>();

  useEffect(() => {
    void initialize();
  }, [initialize]);

  const handleSubmit = async (payload: InventoryPayload) => {
    setSubmitting(true);
    const saved = await upsert(payload);
    setSubmitting(false);
    if (saved) {
      const origin = saved.source === 'backend' ? 'remote sync' : 'local cache';
      setFeedback(`Inventory saved (${origin})`);
      setTimeout(() => setFeedback(undefined), 3500);
    }
  };

  return (
    <div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Inventory management</h2>
        <p style={{ margin: '0.35rem 0 1rem', fontSize: '0.9rem', color: 'var(--muted)' }}>
          Track on-hand quantities, set reorder alerts, and keep your catalogue synced.
        </p>
        <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
          Last synced {lastSyncedAt ? formatDate(lastSyncedAt, 'MMM D, h:mm A') : 'not yet'}
          {source && <span> ({source})</span>}
        </div>
      </div>

      {feedback && <div className="info-banner">{feedback}</div>}

      <section className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ marginTop: 0 }}>Log inventory</h3>
        <InventoryForm onSubmit={handleSubmit} submitting={submitting} />
      </section>

      <section>
        <h3 className="section-title" style={{ marginTop: 0 }}>
          On-hand stock
          <span className="badge">{items.length}</span>
        </h3>
        {loading ? <div className="empty-state">Loading inventory…</div> : <InventoryList items={items} />}
      </section>
    </div>
  );
}
