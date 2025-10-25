# Pharma Admin Portal

A Vite + React admin surface for managing the medicine catalog and pharmacy approvals within the pharma_try platform.

## Features

- **Medicine catalog management**
  - Searchable, sortable, and paginated medicine table with low-stock and expiry indicators
  - Create/edit forms with batch-level data entry and image upload integration hooks
  - Optimistic updates with toast notifications for create, update, and delete flows
- **Pharmacy approval queue**
  - Queue view with search, status filtering, pagination, and per-row actions
  - Detail drawer showing pharmacy information and historical orders
  - Approve, reject, and suspend actions with optimistic updates and inline status feedback

## Getting started

```bash
npm install
npm run dev
```

The dev server runs on `http://localhost:5173` by default.

### Environment variables

Set `VITE_API_URL` to point the UI at the backend instance:

```bash
VITE_API_URL="http://localhost:4000"
```

If omitted, the UI defaults to `http://localhost:4000`.

## Tech stack

- React 18 with TypeScript
- Vite build tooling
- TanStack Query for data fetching & caching
- React Hook Form for forms
- react-hot-toast for notifications
