import type { Pharmacy } from '../../api/types';
import { formatDate } from '../../utils/date';
import { currency } from '../../utils/number';

function statusBadgeClass(status: Pharmacy['status']): string {
  switch (status) {
    case 'approved':
      return 'badge badge-success';
    case 'pending':
      return 'badge badge-warning';
    case 'rejected':
      return 'badge badge-danger';
    case 'suspended':
      return 'badge badge-warning';
    default:
      return 'badge';
  }
}

type PharmacyDetailDrawerProps = {
  open: boolean;
  pharmacy: Pharmacy | null;
  onClose: () => void;
  onApprove: (pharmacy: Pharmacy) => void;
  onReject: (pharmacy: Pharmacy) => void;
  onSuspend: (pharmacy: Pharmacy) => void;
  processingAction: 'approve' | 'reject' | 'suspend' | null;
};

function PharmacyDetailDrawer({
  open,
  pharmacy,
  onClose,
  onApprove,
  onReject,
  onSuspend,
  processingAction,
}: PharmacyDetailDrawerProps): JSX.Element | null {
  if (!open || !pharmacy) return null;

  return (
    <div className="drawer-backdrop" role="dialog" aria-modal="true">
      <div className="drawer">
        <button
          type="button"
          className="btn btn-ghost"
          style={{ marginBottom: '1rem' }}
          onClick={onClose}
        >
          Close
        </button>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ margin: 0 }}>{pharmacy.name}</h2>
            <p style={{ margin: '0.35rem 0 0', color: '#6b7280' }}>{pharmacy.location}</p>
          </div>
          <span className={statusBadgeClass(pharmacy.status)} style={{ fontSize: '0.75rem' }}>
            {pharmacy.status}
          </span>
        </div>

        <div className="divider" />

        <div className="grid" style={{ gap: '0.75rem' }}>
          <div>
            <strong>License number:</strong> <span>{pharmacy.licenseNumber}</span>
          </div>
          <div>
            <strong>Submitted:</strong> <span>{formatDate(pharmacy.submittedAt)}</span>
          </div>
          {pharmacy.approvedAt && (
            <div>
              <strong>Approved:</strong> <span>{formatDate(pharmacy.approvedAt)}</span>
            </div>
          )}
          {pharmacy.contactEmail && (
            <div>
              <strong>Contact email:</strong> <span>{pharmacy.contactEmail}</span>
            </div>
          )}
          {pharmacy.contactPhone && (
            <div>
              <strong>Contact phone:</strong> <span>{pharmacy.contactPhone}</span>
            </div>
          )}
          {pharmacy.notes && (
            <div>
              <strong>Notes:</strong>
              <p style={{ margin: '0.25rem 0 0', color: '#6b7280' }}>{pharmacy.notes}</p>
            </div>
          )}
        </div>

        <div className="divider" />

        <div>
          <h3 style={{ marginTop: 0 }}>Order history</h3>
          {pharmacy.orderHistory?.length ? (
            <div className="grid" style={{ gap: '0.75rem' }}>
              {pharmacy.orderHistory.map((order) => (
                <div
                  key={order.id}
                  style={{
                    border: '1px solid #e5e7eb',
                    borderRadius: '0.75rem',
                    padding: '0.75rem 1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '1rem',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{order.orderNumber}</div>
                    <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>{formatDate(order.placedAt)}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 600 }}>{currency.format(order.total)}</div>
                    <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>{order.status}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: '#6b7280' }}>No orders found for this pharmacy.</p>
          )}
        </div>

        <div className="divider" />

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <h3 style={{ margin: 0 }}>Actions</h3>
          <p style={{ margin: 0, color: '#6b7280', fontSize: '0.85rem' }}>
            Approve, reject, or suspend the pharmacy. Actions are applied immediately.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <button
              className="btn btn-primary"
              onClick={() => onApprove(pharmacy)}
              disabled={processingAction !== null || pharmacy.status === 'approved'}
            >
              {processingAction === 'approve' ? 'Approving…' : 'Approve'}
            </button>
            <button
              className="btn btn-danger"
              onClick={() => onReject(pharmacy)}
              disabled={processingAction !== null || pharmacy.status === 'rejected'}
            >
              {processingAction === 'reject' ? 'Rejecting…' : 'Reject'}
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => onSuspend(pharmacy)}
              disabled={processingAction !== null || pharmacy.status === 'suspended'}
            >
              {processingAction === 'suspend' ? 'Suspending…' : 'Suspend'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PharmacyDetailDrawer;
