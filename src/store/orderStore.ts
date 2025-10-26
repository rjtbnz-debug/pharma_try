import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { ApiResult, Order } from '../types';
import { fetchOrderById, fetchOrders, submitReorder } from '../services/orderService';
import { useCartStore } from './cartStore';

const MAX_AUTO_REFRESH_FAILURES = 3;

interface OrderStoreState {
  orders: Order[];
  loading: boolean;
  error?: string;
  source?: ApiResult<Order[]>['source'];
  lastSyncedAt?: string;
  autoRefreshFailures: number;
  reorderFeedback?: {
    orderId: string;
    source: ApiResult<Order | undefined>['source'];
    completedAt: string;
  };
  initialize: () => Promise<void>;
  refresh: () => Promise<void>;
  fetchOrder: (orderId: string) => Promise<Order | undefined>;
  getOrder: (orderId: string) => Order | undefined;
  reorder: (orderId: string) => Promise<void>;
  clearReorderFeedback: () => void;
}

export const useOrderStore = create<OrderStoreState>()(
  immer((set, get) => ({
    orders: [],
    loading: false,
    error: undefined,
    source: undefined,
    lastSyncedAt: undefined,
    autoRefreshFailures: 0,
    reorderFeedback: undefined,
    initialize: async () => {
      if (get().orders.length === 0) {
        await get().refresh();
      }
    },
    refresh: async () => {
      set((state) => {
        state.loading = true;
        state.error = undefined;
      });

      try {
        const result = await fetchOrders();
        set((state) => {
          state.orders = result.data;
          state.loading = false;
          state.source = result.source;
          state.lastSyncedAt = result.lastSyncedAt;
          state.autoRefreshFailures = 0;
        });
      } catch (error) {
        console.error('Failed to refresh orders', error);
        set((state) => {
          state.loading = false;
          state.error = error instanceof Error ? error.message : 'Unknown error retrieving orders';
          state.autoRefreshFailures = Math.min(state.autoRefreshFailures + 1, MAX_AUTO_REFRESH_FAILURES);
        });
      }
    },
    fetchOrder: async (orderId: string) => {
      const existing = get().orders.find((order) => order.id === orderId);
      if (existing) {
        return existing;
      }

      try {
        const result = await fetchOrderById(orderId);
        if (result.data) {
          set((state) => {
            const index = state.orders.findIndex((order) => order.id === result.data?.id);
            if (index > -1) {
              state.orders[index] = result.data!;
            } else {
              state.orders.push(result.data!);
            }
            state.lastSyncedAt = result.lastSyncedAt;
            state.source = result.source as ApiResult<Order[]>['source'];
          });
        }

        return result.data;
      } catch (error) {
        console.error('Failed to fetch order detail', error);
        return existing;
      }
    },
    getOrder: (orderId: string) => get().orders.find((order) => order.id === orderId),
    reorder: async (orderId: string) => {
      const invoice = await submitReorder(orderId);
      if (invoice.data?.items) {
        useCartStore.getState().replaceWithOrder(invoice.data, invoice.source);
        set((state) => {
          state.reorderFeedback = {
            orderId,
            source: invoice.source,
            completedAt: invoice.lastSyncedAt,
          };
        });
      }
    },
    clearReorderFeedback: () => {
      set((state) => {
        state.reorderFeedback = undefined;
      });
    },
  }))
);
