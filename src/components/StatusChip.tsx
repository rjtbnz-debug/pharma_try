import { OrderStatus } from '../types';

const LABELS: Record<OrderStatus, string> = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  PACKED: 'Packed',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

const CLASS_MAP: Record<OrderStatus, string> = {
  PENDING: 'status-chip pending',
  APPROVED: 'status-chip approved',
  PACKED: 'status-chip packed',
  DELIVERED: 'status-chip delivered',
  CANCELLED: 'status-chip cancelled',
};

interface StatusChipProps {
  status: OrderStatus;
}

export function StatusChip({ status }: StatusChipProps) {
  return <span className={CLASS_MAP[status]}>{LABELS[status]}</span>;
}
