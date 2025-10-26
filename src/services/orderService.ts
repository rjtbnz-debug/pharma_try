import { sampleOrders } from '../data/sampleOrders';
import { ApiResult, Order } from '../types';
import { apiClient, BackendNotConfigured } from './apiClient';
import { withStorage } from './storage';

const ORDER_STORAGE_KEY = 'pharma_try/orders';

const orderStorage = withStorage<Order[]>(ORDER_STORAGE_KEY, () => sampleOrders);

export async function fetchOrders(): Promise<ApiResult<Order[]>> {
  const fallback = orderStorage.read();

  try {
    const orders = await apiClient.get<Order[]>('/orders');
    orderStorage.write(orders);
    return {
      source: 'backend',
      data: orders,
      lastSyncedAt: new Date().toISOString(),
    };
  } catch (error) {
    if (!(error instanceof BackendNotConfigured)) {
      console.warn('Falling back to local orders data', error);
    }

    const data = fallback || sampleOrders;
    orderStorage.write(data);
    return {
      source: fallback ? 'local' : 'backend',
      data,
      lastSyncedAt: new Date().toISOString(),
    };
  }
}

export async function fetchOrderById(orderId: string): Promise<ApiResult<Order | undefined>> {
  const fallback = orderStorage.read();

  try {
    const order = await apiClient.get<Order>(`/orders/${orderId}`);
    const orders = fallback ? fallback.map((existing) => (existing.id === order.id ? order : existing)) : [order];
    orderStorage.write(orders);
    return {
      source: 'backend',
      data: order,
      lastSyncedAt: new Date().toISOString(),
    };
  } catch (error) {
    if (!(error instanceof BackendNotConfigured)) {
      console.warn('Unable to fetch order by id from backend', error);
    }

    const dataSet = fallback || sampleOrders;
    orderStorage.write(dataSet);
    const order = dataSet.find((item) => item.id === orderId);
    return {
      source: fallback ? 'local' : 'backend',
      data: order,
      lastSyncedAt: new Date().toISOString(),
    };
  }
}

export function setLocalOrders(orders: Order[]) {
  orderStorage.write(orders);
}

export function getLocalOrders(): Order[] {
  return orderStorage.read() || sampleOrders;
}

export async function submitReorder(orderId: string): Promise<ApiResult<Order | undefined>> {
  const fallback = getLocalOrders().find((order) => order.id === orderId);

  try {
    const reordered = await apiClient.post<Order>(`/orders/${orderId}/reorder`, {});
    return {
      source: 'backend',
      data: reordered,
      lastSyncedAt: new Date().toISOString(),
    };
  } catch (error) {
    if (!(error instanceof BackendNotConfigured)) {
      console.warn('Falling back to local reorder handling', error);
    }

    return {
      source: fallback ? 'local' : 'backend',
      data: fallback,
      lastSyncedAt: new Date().toISOString(),
    };
  }
}
