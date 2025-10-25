import { apiFetch } from './client';
import type {
  PaginatedResponse,
  Pagination,
  Pharmacy,
  PharmacyDecisionPayload,
} from './types';

type PharmacyQuery = Pagination & {
  status?: string;
};

export async function fetchPharmacies(query: PharmacyQuery): Promise<PaginatedResponse<Pharmacy>> {
  return apiFetch<PaginatedResponse<Pharmacy>>('/api/pharmacies', {
    query,
  });
}

export async function approvePharmacy(payload: PharmacyDecisionPayload): Promise<Pharmacy> {
  return apiFetch<Pharmacy>(`/api/pharmacies/${payload.id}/approve`, {
    method: 'POST',
    body: payload,
  });
}

export async function rejectPharmacy(payload: PharmacyDecisionPayload): Promise<Pharmacy> {
  return apiFetch<Pharmacy>(`/api/pharmacies/${payload.id}/reject`, {
    method: 'POST',
    body: payload,
  });
}

export async function suspendPharmacy(payload: PharmacyDecisionPayload): Promise<Pharmacy> {
  return apiFetch<Pharmacy>(`/api/pharmacies/${payload.id}/suspend`, {
    method: 'POST',
    body: payload,
  });
}
