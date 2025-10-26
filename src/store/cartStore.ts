import { create } from 'zustand';
import { Order, OrderItem } from '../types';

type Source = 'backend' | 'local';

interface CartState {
  items: OrderItem[];
  orderId?: string;
  filledAt?: string;
  source?: Source;
  replaceWithOrder: (order: Order, source: Source) => void;
  clear: () => void;
}

export const useCartStore = create<CartState>((set) => ({
  items: [],
  orderId: undefined,
  filledAt: undefined,
  source: undefined,
  replaceWithOrder: (order, source) =>
    set({
      items: order.items,
      orderId: order.id,
      filledAt: new Date().toISOString(),
      source,
    }),
  clear: () => set({ items: [], orderId: undefined, filledAt: undefined, source: undefined }),
}));
