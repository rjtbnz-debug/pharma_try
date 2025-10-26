import { sampleInventory } from '../data/sampleInventory';
import { ApiResult, InventoryItem, InventoryPayload } from '../types';
import { apiClient, BackendNotConfigured } from './apiClient';
import { withStorage } from './storage';

const INVENTORY_STORAGE_KEY = 'pharma_try/inventory';

const inventoryStorage = withStorage<InventoryItem[]>(INVENTORY_STORAGE_KEY, () => sampleInventory);

export async function fetchInventory(): Promise<ApiResult<InventoryItem[]>> {
  const fallback = inventoryStorage.read();

  try {
    const response = await apiClient.get<InventoryItem[]>('/inventory');
    const normalized = response.map((item) => ({
      ...item,
      source: 'REMOTE' as const,
      updatedAt: item.updatedAt || new Date().toISOString(),
    }));
    inventoryStorage.write(normalized);
    return {
      source: 'backend',
      data: normalized,
      lastSyncedAt: new Date().toISOString(),
    };
  } catch (error) {
    if (!(error instanceof BackendNotConfigured)) {
      console.warn('Falling back to local inventory data', error);
    }

    const data = fallback || sampleInventory;
    inventoryStorage.write(data);
    return {
      source: fallback ? 'local' : 'backend',
      data,
      lastSyncedAt: new Date().toISOString(),
    };
  }
}

export async function upsertInventory(payload: InventoryPayload): Promise<ApiResult<InventoryItem>> {
  const fallbackList = inventoryStorage.read() || sampleInventory;
  const existing = payload.id ? fallbackList.find((item) => item.id === payload.id) : undefined;
  const nextPayload: InventoryItem = {
    id: payload.id || existing?.id || `inv-${Date.now()}`,
    name: payload.name,
    quantity: payload.quantity,
    unit: payload.unit,
    threshold: payload.threshold,
    updatedAt: new Date().toISOString(),
    source: 'LOCAL',
  };

  try {
    const response = await (payload.id
      ? apiClient.put<InventoryItem>(`/inventory/${payload.id}`, payload)
      : apiClient.post<InventoryItem>('/inventory', payload));

    const normalized: InventoryItem = {
      ...response,
      source: 'REMOTE',
      updatedAt: response.updatedAt || new Date().toISOString(),
    };

    const merged = fallbackList.filter((item) => item.id !== normalized.id).concat(normalized);

    inventoryStorage.write(merged);

    return {
      source: 'backend',
      data: normalized,
      lastSyncedAt: new Date().toISOString(),
    };
  } catch (error) {
    if (!(error instanceof BackendNotConfigured)) {
      console.warn('Unable to sync inventory item to backend, staying local', error);
    }

    const updatedList = existing
      ? fallbackList.map((item) => (item.id === nextPayload.id ? nextPayload : item))
      : [...fallbackList, nextPayload];

    inventoryStorage.write(updatedList);

    return {
      source: 'local',
      data: nextPayload,
      lastSyncedAt: new Date().toISOString(),
    };
  }
}

export function getLocalInventory(): InventoryItem[] {
  return inventoryStorage.read() || sampleInventory;
}
