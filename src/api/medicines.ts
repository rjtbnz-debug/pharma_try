import { apiFetch } from './client';
import type {
  Medicine,
  MedicineUpsertPayload,
  PaginatedResponse,
  Pagination,
} from './types';

type MedicineQuery = Pagination & {
  category?: string;
  lowStockOnly?: boolean;
  expiringWithinDays?: number;
};

export async function fetchMedicines(query: MedicineQuery): Promise<PaginatedResponse<Medicine>> {
  return apiFetch<PaginatedResponse<Medicine>>('/api/medicines', {
    query,
  });
}

export async function createMedicine(payload: MedicineUpsertPayload): Promise<Medicine> {
  return apiFetch<Medicine>('/api/medicines', {
    method: 'POST',
    body: payload,
  });
}

export async function updateMedicine(id: string, payload: MedicineUpsertPayload): Promise<Medicine> {
  return apiFetch<Medicine>(`/api/medicines/${id}`, {
    method: 'PUT',
    body: payload,
  });
}

export async function deleteMedicine(id: string): Promise<void> {
  await apiFetch<void>(`/api/medicines/${id}`, {
    method: 'DELETE',
  });
}

export async function uploadMedicineImage(file: File): Promise<{ url: string }> {
  const formData = new FormData();
  formData.append('file', file);
  return apiFetch<{ url: string }>('/api/medicines/images', {
    method: 'POST',
    body: formData,
  });
}
