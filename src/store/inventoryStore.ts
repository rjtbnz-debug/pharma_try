import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { ApiResult, InventoryItem, InventoryPayload } from '../types';
import { fetchInventory, upsertInventory } from '../services/inventoryService';

interface InventoryStoreState {
  items: InventoryItem[];
  loading: boolean;
  error?: string;
  source?: ApiResult<InventoryItem[]>['source'];
  lastSyncedAt?: string;
  lastSavedSource?: ApiResult<InventoryItem>['source'];
  initialize: () => Promise<void>;
  refresh: () => Promise<void>;
  upsert: (payload: InventoryPayload) => Promise<ApiResult<InventoryItem> | undefined>;
}

export const useInventoryStore = create<InventoryStoreState>()(
  immer((set, get) => ({
    items: [],
    loading: false,
    error: undefined,
    source: undefined,
    lastSyncedAt: undefined,
    lastSavedSource: undefined,
    initialize: async () => {
      if (get().items.length === 0) {
        await get().refresh();
      }
    },
    refresh: async () => {
      set((state) => {
        state.loading = true;
        state.error = undefined;
      });

      try {
        const result = await fetchInventory();
        set((state) => {
          state.items = result.data;
          state.loading = false;
          state.source = result.source;
          state.lastSyncedAt = result.lastSyncedAt;
        });
      } catch (error) {
        set((state) => {
          state.loading = false;
          state.error = error instanceof Error ? error.message : 'Unable to load inventory';
        });
      }
    },
    upsert: async (payload: InventoryPayload) => {
      try {
        const result = await upsertInventory(payload);
        set((state) => {
          const index = state.items.findIndex((item) => item.id === result.data.id);
          if (index > -1) {
            state.items[index] = result.data;
          } else {
            state.items.push(result.data);
          }
          state.lastSavedSource = result.source;
          state.lastSyncedAt = result.lastSyncedAt;
        });
        return result;
      } catch (error) {
        set((state) => {
          state.error = error instanceof Error ? error.message : 'Unable to save inventory item';
        });
        return undefined;
      }
    },
  }))
);
