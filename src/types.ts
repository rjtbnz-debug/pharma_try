export type OrderStatus = 'PENDING' | 'APPROVED' | 'PACKED' | 'DELIVERED' | 'CANCELLED';

type StatusEventType = 'ORDER_PLACED' | 'APPROVED' | 'PACKED' | 'DISPATCHED' | 'DELIVERED' | 'CANCELLED';

export interface OrderStatusEvent {
  id: string;
  status: OrderStatus;
  type: StatusEventType;
  timestamp: string;
  message?: string;
  actor?: string;
}

export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  price: number;
  manufacturer?: string;
}

export interface Order {
  id: string;
  reference: string;
  status: OrderStatus;
  pharmacyName: string;
  pharmacyId: string;
  placedAt: string;
  expectedDelivery?: string;
  total: number;
  items: OrderItem[];
  statusHistory: OrderStatusEvent[];
  notes?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  threshold: number;
  updatedAt: string;
  source: 'LOCAL' | 'REMOTE';
}

export interface InventoryPayload {
  id?: string;
  name: string;
  quantity: number;
  unit: string;
  threshold: number;
}

export interface ApiResult<T> {
  source: 'backend' | 'local';
  data: T;
  lastSyncedAt: string;
}
