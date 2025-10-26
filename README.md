# PharmaTrack Mobile Dashboard

A lightweight mobile-focused web application for pharmacy partners to track order status, review detailed fulfilment timelines, trigger quick reorders, and manage on-hand inventory.

## Features

- **Order tracking**
  - Segmented view of active and historic orders with live status chips.
  - Detailed order view with itemised breakdown and fulfilment timeline.
  - Reorder action that copies items back into the cart (kept in local state).
- **Sync aware**
  - Attempts to fetch data from the configured backend (`VITE_API_BASE_URL`) and falls back to locally cached values when the backend is unavailable.
  - Auto refreshes the order list periodically to pick up push/refresh updates.
- **Inventory management**
  - Log on-hand stock levels, thresholds, and units for key medicines.
  - Stores entries locally with graceful backend sync when available.

## Getting started

```bash
npm install
npm run dev
```

The development server defaults to <http://localhost:5173>. To point the UI at a backend API, create a `.env` file with:

```
VITE_API_BASE_URL=https://your-api.example.com
```

## Project structure

```
src/
  App.tsx                # Router + shell
  pages/                 # Orders, order detail, inventory screens
  components/            # Reusable UI elements
  store/                 # Zustand powered state containers
  services/              # API + storage helpers with graceful fallbacks
  data/                  # Sample seed data for offline use
  utils/                 # Formatting utilities
```

## Data flow

State is managed with [Zustand](https://github.com/pmndrs/zustand) using immer for ergonomic mutations. Services try to sync with a backend via fetch; when no backend is configured or network calls fail, the app will read from local storage seeded with representative sample data so the UI remains functional offline.
