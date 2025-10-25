import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  approvePharmacy,
  fetchPharmacies,
  rejectPharmacy,
  suspendPharmacy,
} from '../../api/pharmacies';
import type { PaginatedResponse, Pharmacy, PharmacyDecisionPayload } from '../../api/types';
import { formatDate } from '../../utils/date';
import PharmacyDetailDrawer from './PharmacyDetailDrawer';

const PAGE_SIZE_OPTIONS = [10, 25, 50] as const;

function statusBadgeClass(status: Pharmacy['status']): string {
  switch (status) {
    case 'approved':
      return 'badge badge-success';
    case 'pending':
      return 'badge badge-warning';
    case 'rejected':
      return 'badge badge-danger';
    case 'suspended':
      return 'badge badge-warning';
    default:
      return 'badge';
  }
}

type StatusFilter = 'all' | Pharmacy['status'];

type Action = 'approve' | 'reject' | 'suspend';

function PharmacyApproval(): JSX.Element {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<(typeof PAGE_SIZE_OPTIONS)[number]>(PAGE_SIZE_OPTIONS[0]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('pending');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [selectedPharmacy, setSelectedPharmacy] = useState<Pharmacy | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [actionTargetId, setActionTargetId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    const handler = window.setTimeout(() => setSearch(searchInput), 300);
    return () => window.clearTimeout(handler);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, pageSize]);

  const queryParams = useMemo(
    () => ({
      page,
      pageSize,
      search: search || undefined,
      status: statusFilter === 'all' ? undefined : statusFilter,
    }),
    [page, pageSize, search, statusFilter],
  );

  const pharmaciesQueryKey = useMemo(() => ['pharmacies', queryParams] as const, [queryParams]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: pharmaciesQueryKey,
    queryFn: () => fetchPharmacies(queryParams),
    keepPreviousData: true,
  });

  const applyOptimisticStatusChange = (
    id: string,
    nextStatus: Pharmacy['status'],
    updates: Partial<Pharmacy> = {},
  ) => {
    const previous = queryClient.getQueryData<PaginatedResponse<Pharmacy>>(pharmaciesQueryKey);
    if (previous) {
      const shouldRemove = statusFilter === 'pending' && nextStatus !== 'pending';
      const patchedItems = previous.items.map((item) =>
        item.id === id ? { ...item, status: nextStatus, ...updates } : item,
      );
      const nextItems = shouldRemove ? patchedItems.filter((item) => item.id !== id) : patchedItems;
      const nextTotal = shouldRemove ? Math.max(previous.total - 1, 0) : previous.total;
      queryClient.setQueryData(pharmaciesQueryKey, {
        ...previous,
        items: nextItems,
        total: nextTotal,
      });
    }
    setSelectedPharmacy((current) =>
      current?.id === id ? { ...current, status: nextStatus, ...updates } : current,
    );
    return previous;
  };

  const createStatusMutation = (
    mutationFn: (payload: PharmacyDecisionPayload) => Promise<Pharmacy>,
    nextStatus: Pharmacy['status'],
  ) =>
    useMutation({
      mutationFn,
      onMutate: async (payload: PharmacyDecisionPayload) => {
        await queryClient.cancelQueries({ queryKey: pharmaciesQueryKey });
        const now = new Date().toISOString();
        const updates: Partial<Pharmacy> = {
          approvedAt: nextStatus === 'approved' ? now : undefined,
          lastActionBy: 'You',
        };
        if (payload.reason !== undefined) {
          updates.notes = payload.reason;
        }
        const previous = applyOptimisticStatusChange(payload.id, nextStatus, updates);
        return { previous };
      },
      onError: (_error, _payload, context) => {
        if (context?.previous) {
          queryClient.setQueryData(pharmaciesQueryKey, context.previous);
        }
      },
      onSettled: () => {
        queryClient.invalidateQueries({ queryKey: ['pharmacies'] });
      },
    });

  const approveMutation = createStatusMutation(approvePharmacy, 'approved');
  const rejectMutation = createStatusMutation(rejectPharmacy, 'rejected');
  const suspendMutation = createStatusMutation(suspendPharmacy, 'suspended');

  const pharmacies = data?.items ?? [];
  const totalItems = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const paginationStart = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const paginationEnd = totalItems === 0 ? 0 : Math.min(page * pageSize, totalItems);
  const paginationLabel =
    totalItems === 0
      ? 'Showing 0 of 0'
      : `Showing ${paginationStart}-${paginationEnd} of ${totalItems}`;

  const isProcessing =
    approveMutation.isPending || rejectMutation.isPending || suspendMutation.isPending;
  const processingAction: Action | null = approveMutation.isPending
    ? 'approve'
    : rejectMutation.isPending
    ? 'reject'
    : suspendMutation.isPending
    ? 'suspend'
    : null;

  const handleOpenDrawer = (pharmacy: Pharmacy) => {
    setSelectedPharmacy(pharmacy);
    setIsDrawerOpen(true);
  };

  const handleCloseDrawer = () => {
    setIsDrawerOpen(false);
    setSelectedPharmacy(null);
  };

  const performAction = async (
    action: Action,
    pharmacy: Pharmacy,
    mutation: ReturnType<typeof createStatusMutation>,
    payload: PharmacyDecisionPayload,
  ) => {
    setActionTargetId(pharmacy.id);
    try {
      await toast.promise(mutation.mutateAsync(payload), {
        loading:
          action === 'approve'
            ? 'Approving pharmacy…'
            : action === 'reject'
            ? 'Rejecting pharmacy…'
            : 'Suspending pharmacy…',
        success: `${pharmacy.name} ${action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'suspended'}`,
        error: `Failed to ${action} pharmacy`,
      });
      setIsDrawerOpen(false);
      setSelectedPharmacy(null);
    } catch (error) {
      console.error(error);
    } finally {
      setActionTargetId(null);
    }
  };

  const handleApprove = (pharmacy: Pharmacy) => {
    void performAction('approve', pharmacy, approveMutation, { id: pharmacy.id });
  };

  const handleReject = (pharmacy: Pharmacy) => {
    const reason = window.prompt('Provide a reason for rejection (optional)') ?? undefined;
    void performAction('reject', pharmacy, rejectMutation, { id: pharmacy.id, reason });
  };

  const handleSuspend = (pharmacy: Pharmacy) => {
    const reason = window.prompt('Provide a reason for suspension (optional)') ?? undefined;
    void performAction('suspend', pharmacy, suspendMutation, { id: pharmacy.id, reason });
  };

  return (
    <section>
      <div className="section-header">
        <div>
          <h2 style={{ margin: 0 }}>Pharmacy approval queue</h2>
          <p style={{ margin: '0.35rem 0 0', color: '#6b7280' }}>
            Review and action on pharmacy onboarding requests.
          </p>
        </div>
      </div>

      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.75rem' }}>
        <div className="grid two" style={{ alignItems: 'flex-end' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <span>Search</span>
            <input
              className="input"
              placeholder="Search by name, license, or location"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
          </label>
          <div className="grid two" style={{ gap: '1rem' }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <span>Status</span>
              <select
                className="input"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
              >
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="suspended">Suspended</option>
                <option value="all">All</option>
              </select>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <span>Rows</span>
              <select
                className="input"
                value={pageSize}
                onChange={(event) =>
                  setPageSize(Number(event.target.value) as (typeof PAGE_SIZE_OPTIONS)[number])
                }
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: '0 0 1rem' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Pharmacy</th>
                <th>License</th>
                <th>Submitted</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={5} style={{ padding: '2rem', textAlign: 'center', color: '#6b7280' }}>
                    Loading pharmacies…
                  </td>
                </tr>
              )}
              {isError && !isLoading && (
                <tr>
                  <td colSpan={5} style={{ padding: '2rem', textAlign: 'center', color: '#b91c1c' }}>
                    Failed to load pharmacies.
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
              {!isLoading && !isError && pharmacies.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ padding: '2rem', textAlign: 'center', color: '#6b7280' }}>
                    No pharmacies found with the current filters.
                  </td>
                </tr>
              )}
              {pharmacies.map((pharmacy) => {
                const isRowProcessing = isProcessing && actionTargetId === pharmacy.id;
                return (
                  <tr key={pharmacy.id}>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontWeight: 600 }}>{pharmacy.name}</span>
                        <span style={{ fontSize: '0.8rem', color: '#6b7280' }}>{pharmacy.location}</span>
                      </div>
                    </td>
                    <td>{pharmacy.licenseNumber}</td>
                    <td>{formatDate(pharmacy.submittedAt)}</td>
                    <td>
                      <span className={statusBadgeClass(pharmacy.status)} style={{ textTransform: 'capitalize' }}>
                        {pharmacy.status}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        <button className="btn btn-secondary" onClick={() => handleOpenDrawer(pharmacy)}>
                          View
                        </button>
                        <button
                          className="btn btn-primary"
                          onClick={() => handleApprove(pharmacy)}
                          disabled={isRowProcessing || pharmacy.status === 'approved'}
                        >
                          {isRowProcessing && processingAction === 'approve' ? 'Approving…' : 'Approve'}
                        </button>
                        <button
                          className="btn btn-danger"
                          onClick={() => handleReject(pharmacy)}
                          disabled={isRowProcessing || pharmacy.status === 'rejected'}
                        >
                          {isRowProcessing && processingAction === 'reject' ? 'Rejecting…' : 'Reject'}
                        </button>
                        <button
                          className="btn btn-ghost"
                          onClick={() => handleSuspend(pharmacy)}
                          disabled={isRowProcessing || pharmacy.status === 'suspended'}
                        >
                          {isRowProcessing && processingAction === 'suspend' ? 'Suspending…' : 'Suspend'}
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

      <PharmacyDetailDrawer
        open={isDrawerOpen}
        pharmacy={selectedPharmacy}
        onClose={handleCloseDrawer}
        onApprove={handleApprove}
        onReject={handleReject}
        onSuspend={handleSuspend}
        processingAction={processingAction}
      />
    </section>
  );
}

export default PharmacyApproval;
