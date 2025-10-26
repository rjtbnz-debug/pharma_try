interface ReorderBannerProps {
  orderReference?: string;
  source?: 'backend' | 'local';
  onDismiss?: () => void;
}

export function ReorderBanner({ orderReference, source, onDismiss }: ReorderBannerProps) {
  if (!orderReference) {
    return null;
  }

  return (
    <div className="info-banner" role="status">
      <strong style={{ display: 'block', marginBottom: '0.35rem' }}>Cart updated</strong>
      Order {orderReference} items moved to cart ({source === 'backend' ? 'Live sync' : 'Local copy'}).
      <button
        type="button"
        onClick={onDismiss}
        style={{
          marginTop: '0.5rem',
          background: 'transparent',
          border: 'none',
          color: 'var(--primary)',
          fontWeight: 600,
          padding: 0,
          cursor: 'pointer',
        }}
      >
        Dismiss
      </button>
    </div>
  );
}
