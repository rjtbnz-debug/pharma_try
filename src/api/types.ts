export type Pagination = {
  page: number;
  pageSize: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
};

export type PaginatedResponse<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
};

export type BatchBase = {
  batchNumber: string;
  quantity: number;
  manufacturedAt?: string | null;
  expiresAt: string;
};

export type Batch = BatchBase & {
  id: string;
};

export type BatchUpsert = BatchBase & {
  id?: string;
  _destroy?: boolean;
};

export type MedicineBase = {
  name: string;
  sku: string;
  description?: string;
  category?: string;
  imageUrl?: string | null;
  stock: number;
  lowStockThreshold: number;
  batches: Batch[];
};

export type Medicine = MedicineBase & {
  id: string;
  updatedAt: string;
  createdAt: string;
};

export type MedicineUpsertPayload = Omit<MedicineBase, 'batches'> & {
  batches: BatchUpsert[];
  id?: string;
  removeImage?: boolean;
};

export type PharmacyOrder = {
  id: string;
  orderNumber: string;
  total: number;
  status: 'fulfilled' | 'processing' | 'cancelled';
  placedAt: string;
};

export type Pharmacy = {
  id: string;
  name: string;
  location: string;
  licenseNumber: string;
  contactEmail?: string;
  contactPhone?: string;
  status: 'pending' | 'approved' | 'rejected' | 'suspended';
  submittedAt: string;
  approvedAt?: string | null;
  lastActionBy?: string | null;
  notes?: string | null;
  orderHistory: PharmacyOrder[];
};

export type PharmacyDecisionPayload = {
  id: string;
  reason?: string;
};
