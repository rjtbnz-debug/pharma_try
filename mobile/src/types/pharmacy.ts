export type PharmacyStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface PharmacyStatusHistoryEntry {
  status: PharmacyStatus;
  changedAt: string;
  reason: string | null;
}

export interface Pharmacy {
  id: string;
  name: string;
  email: string;
  role?: string;
  status: PharmacyStatus;
  rejectionReason: string | null;
  statusHistory: PharmacyStatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}
