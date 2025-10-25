import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  createMedicine,
  deleteMedicine,
  fetchMedicines,
  updateMedicine,
  uploadMedicineImage,
} from '../../api/medicines';
import type { Medicine, MedicineUpsertPayload, PaginatedResponse } from '../../api/types';
import { formatDate, isExpired, isExpiringSoon } from '../../utils/date';
import MedicineForm from './MedicineForm';

const PAGE_SIZE_OPTIONS = [10, 25, 50] as const;

type SortBy = 'name' | 'stock' | 'expiresAt';
type SortOrder = 'asc' | 'desc';

function earliestBatchExpiry(medicine: Medicine): string | null {
  if (!medicine.batches?.length) {
    return null;
  }
  const sorted = [...medicine.batches].sort((a, b) =>
    new Date(a.expiresAt).getTime() - new Date(b.expiresAt).getTime(),
  );
  return sorted[0]?.expiresAt ?? null;
}

function MedicineManagement(): JSX.Element {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<(typeof PAGE_SIZE_OPTIONS)[number]>(PAGE_SIZE_OPTIONS[0]);
  const [sortBy, setSortBy] = useState<SortBy>('name');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [selectedMedicine, setSelectedMedicine] = useState<Medicine | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    const handler = window.setTimeout(() => setSearch(searchInput), 300);
    return () => window.clearTimeout(handler);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [search, sortBy, sortOrder, pageSize]);

  const queryParams = useMemo(
    () => ({
      page,
      pageSize,
      search: search || undefined,
      sortBy,
      sortOrder,
    }),
    [page, pageSize, search, sortBy, sortOrder],
  );

  const medicinesQueryKey = useMemo(() => ['medicines', queryParams] as const, [queryParams]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: medicinesQueryKey,
    queryFn: () => fetchMedicines(queryParams),
    keepPreviousData: true,
  });

  const createMutation = useMutation({
    mutationFn: (payload: MedicineUpsertPayload) => createMedicine(payload),
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: medicinesQueryKey });
      const previous = queryClient.getQueryData<PaginatedResponse<Medicine>>(medicinesQueryKey);

      if (previous) {
        const now = new Date().toISOString();
        const optimistic: Medicine = {
          id: `temp-${Date.now()}`,
          name: payload.name,
          sku: payload.sku,
          description: payload.description,
          category: payload.category,
          imageUrl: payload.imageUrl ?? null,
          stock: payload.stock,
          lowStockThreshold: payload.lowStockThreshold,
          batches: payload.batches.map((batch, index) => ({
            id: batch.id ?? `temp-batch-${Date.now()}-${index}`,
            batchNumber: batch.batchNumber,
            quantity: batch.quantity,
            manufacturedAt: batch.manufacturedAt ?? null,
            expiresAt: batch.expiresAt,
          })),
          createdAt: now,
          updatedAt: now,
        };
        queryClient.setQueryData(medicinesQueryKey, {
          ...previous,
          items: [optimistic, ...previous.items],
          total: previous.total + 1,
        });
      }

      return { previous };
    },
    onError: (_error, _payload, context) => {
      if (context?.previous) {
        queryClient.setQueryData(medicinesQueryKey, context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['medicines'] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (payload: MedicineUpsertPayload) => {
      if (!payload.id) throw new Error('Missing medicine id');
      return updateMedicine(payload.id, payload);
    },
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: medicinesQueryKey });
      const previous = queryClient.getQueryData<PaginatedResponse<Medicine>>(medicinesQueryKey);

      if (previous && payload.id) {
        const now = new Date().toISOString();
        const nextItems = previous.items.map((item) => {
          if (item.id !== payload.id) return item;
          return {
            ...item,
            name: payload.name,
            sku: payload.sku,
            description: payload.description,
            category: payload.category,
            stock: payload.stock,
            lowStockThreshold: payload.lowStockThreshold,
            imageUrl: payload.removeImage ? null : payload.imageUrl ?? item.imageUrl ?? null,
            batches: payload.batches.map((batch, index) => ({
              id: batch.id ?? `temp-${payload.id}-${index}`,
              batchNumber: batch.batchNumber,
              quantity: batch.quantity,
              manufacturedAt: batch.manufacturedAt ?? null,
              expiresAt: batch.expiresAt,
            })),
            updatedAt: now,
          } satisfies Medicine;
        });

        queryClient.setQueryData(medicinesQueryKey, {
          ...previous,
          items: nextItems,
        });
      }

      return { previous };
    },
    onError: (_error, _payload, context) => {
      if (context?.previous) {
        queryClient.setQueryData(medicinesQueryKey, context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['medicines'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteMedicine(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: medicinesQueryKey });
      const previous = queryClient.getQueryData<PaginatedResponse<Medicine>>(medicinesQueryKey);

      if (previous) {
        queryClient.setQueryData(medicinesQueryKey, {
          ...previous,
          items: previous.items.filter((item) => item.id !== id),
          total: Math.max(previous.total - 1, 0),
        });
      }

      return { previous };
    },
    onError: (_error, _value, context) => {
      if (context?.previous) {
        queryClient.setQueryData(medicinesQueryKey, context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['medicines'] });
    },
  });

  const medicines = data?.items ?? [];
  const totalItems = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const paginationStart = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const paginationEnd = totalItems === 0 ? 0 : Math.min(page * pageSize, totalItems);
  const paginationLabel =
    totalItems === 0
      ? 'Showing 0 of 0'
      : `Showing ${paginationStart}-${paginationEnd} of ${totalItems}`;

  const handleCreate = () => {
    setFormMode('create');
    setSelectedMedicine(null);
    setIsFormVisible(true);
  };

  const handleEdit = (medicine: Medicine) => {
    setFormMode('edit');
    setSelectedMedicine(medicine);
    setIsFormVisible(true);
  };

  const handleDelete = async (medicine: Medicine) => {
    const confirmed = window.confirm(
      `Delete ${medicine.name}? This will remove all associated batches as well.`,
    );
    if (!confirmed) return;
    try {
      await toast.promise(deleteMutation.mutateAsync(medicine.id), {
        loading: 'Deleting medicine…',
        success: `${medicine.name} deleted`,
        error: 'Failed to delete medicine',
      });
    } catch (error) {
      console.error(error);
    }
  };

  const handleFormClose = () => {
    setIsFormVisible(false);
    setSelectedMedicine(null);
  };

  const handleFormSubmit = async (values: MedicineUpsertPayload) => {
    try {
      if (formMode === 'create') {
        await toast.promise(createMutation.mutateAsync(values), {
          loading: 'Creating medicine…',
          success: 'Medicine created',
          error: 'Failed to create medicine',
        });
      } else {
        const payload = { ...values, id: values.id ?? selectedMedicine?.id };
        if (!payload.id) {
          throw new Error('Missing medicine id');
        }
        await toast.promise(updateMutation.mutateAsync(payload), {
          loading: 'Saving changes…',
          success: 'Medicine updated',
          error: 'Failed to update medicine',
        });
      }
      handleFormClose();
    } catch (error) {
      console.error(error);
    }
  };

  const handleUploadImage = async (file: File) => {
    const response = await uploadMedicineImage(file);
    return response.url;
  };

  return (
    <section>
      <div className="section-header">
        <div>
          <h2 style={{ margin: 0 }}>Medicine catalog</h2>
          <p style={{ margin: '0.35rem 0 0', color: '#6b7280' }}>
            Manage the master catalog, inventory, and batch tracking.
          </p>
        </div>
        <button className="btn btn-primary" onClick={handleCreate}>
          Add medicine
        </button>
      </div>

      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.75rem' }}>
        <div className="grid two" style={{ alignItems: 'flex-end' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <span>Search</span>
            <input
              className="input"
              placeholder="Search by name or SKU"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
          </label>
          <div className="grid two" style={{ gap: '1rem' }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <span>Sort by</span>
              <select
                className="input"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value as SortBy)}
              >
                <option value="name">Name</option>
                <option value="stock">Stock</option>
                <option value="expiresAt">Expiry</option>
              </select>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <span>Order</span>
              <select
                className="input"
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value as SortOrder)}
              >
                <option value="asc">Ascending</option>
                <option value="desc">Descending</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      {isFormVisible && (
        <MedicineForm
          key={selectedMedicine?.id ?? 'new'}
          mode={formMode}
          initialData={selectedMedicine}
          onCancel={handleFormClose}
          onSave={handleFormSubmit}
          onUploadImage={handleUploadImage}
        />
      )}

      <div className="card" style={{ padding: '0 0 1rem' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>SKU</th>
                <th>Stock</th>
                <th>Expiry</th>
                <th>Updated</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: '#6b7280' }}>
                    Loading medicines…
                  </td>
                </tr>
              )}
              {isError && !isLoading && (
                <tr>
                  <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: '#b91c1c' }}>
                    Failed to load medicines.
                    <button
                      className="btn btn-secondary"
                      style={{ marginLeft: '1rem' }}
                      onClick={() => refetch()}
                    >
                      Retry
                    </button>
                  </td>
                </tr>
              )}
              {!isLoading && !isError && medicines.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: '#6b7280' }}>
                    No medicines found. Try adjusting your filters or add a new medicine.
                  </td>
                </tr>
              )}
              {medicines.map((medicine) => {
                const expiry = earliestBatchExpiry(medicine);
                const expired = isExpired(expiry);
                const expiringSoon = isExpiringSoon(expiry, 30);
                const lowStock = medicine.stock <= medicine.lowStockThreshold;

                return (
                  <tr key={medicine.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        {medicine.imageUrl ? (
                          <img
                            src={medicine.imageUrl}
                            alt={medicine.name}
                            style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: '0.75rem' }}
                          />
                        ) : (
                          <div
                            style={{
                              width: 48,
                              height: 48,
                              borderRadius: '0.75rem',
                              background: '#e5e7eb',
                              display: 'grid',
                              placeItems: 'center',
                              fontSize: '0.75rem',
                              color: '#9ca3af',
                            }}
                          >
                            —
                          </div>
                        )}
                        <div>
                          <div style={{ fontWeight: 600 }}>{medicine.name}</div>
                          {medicine.category && (
                            <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>{medicine.category}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>{medicine.sku}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span>{medicine.stock}</span>
                        {lowStock && <span className="badge badge-danger">Low</span>}
                      </div>
                    </td>
                    <td>
                      {expiry ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span>{formatDate(expiry)}</span>
                          {expired && <span className="badge badge-danger">Expired</span>}
                          {!expired && expiringSoon && <span className="badge badge-warning">Expiring</span>}
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>{formatDate(medicine.updatedAt)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                        <button className="btn btn-secondary" onClick={() => handleEdit(medicine)}>
                          Edit
                        </button>
                        <button className="btn btn-danger" onClick={() => handleDelete(medicine)}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '1rem 1.5rem 0',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ color: '#6b7280', fontSize: '0.9rem' }}>{paginationLabel}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.9rem' }}>Rows per page</span>
              <select
                className="input"
                style={{ width: 'auto' }}
                value={pageSize}
                onChange={(event) => setPageSize(Number(event.target.value) as (typeof PAGE_SIZE_OPTIONS)[number])}
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <button
                className="btn btn-secondary"
                onClick={() => setPage((current) => Math.max(current - 1, 1))}
                disabled={page === 1 || isLoading}
              >
                Previous
              </button>
              <span style={{ fontSize: '0.9rem' }}>
                Page {page} of {totalPages}
              </span>
              <button
                className="btn btn-secondary"
                onClick={() => setPage((current) => Math.min(current + 1, totalPages))}
                disabled={page === totalPages || isLoading}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default MedicineManagement;
