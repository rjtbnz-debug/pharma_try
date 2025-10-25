# Pharma Try – Medicine Catalog API

This project provides a FastAPI-based service for managing a pharmacy medicine catalog. It supports CRUD operations for medicines and batches, stock adjustments, image uploads (stored locally), Redis-backed caching for catalog listings, and background monitoring for near-expiry batches.

## Features

- **Medicine management** – Create, update, list, and delete medicines with per-item low-stock thresholds.
- **Batch management** – Track batch quantities and expiry dates, adjust stock levels, and flag near-expiry batches.
- **Catalog caching** – Redis (or in-memory fallback) caching for catalog queries with automatic invalidation on write operations.
- **Image uploads** – Accepts multipart image uploads and stores them on the local filesystem (ready to be swapped out for S3).
- **Expiry monitoring** – Background worker recalculates near-expiry flags on a configurable cadence.
- **Search & filtering** – Search medicines by name, filter by category, and limit results to items that are in or out of stock.

## Getting Started

### Prerequisites

- Python 3.10+
- (Optional) A running Redis instance if you do not want to use the in-memory fallback.

### Installation

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### Running the API

```bash
uvicorn app.main:app --reload
```

The API will be available at `http://127.0.0.1:8000`. Interactive documentation is accessible at `/docs`.

### Environment Variables

| Variable | Description | Default |
| --- | --- | --- |
| `DATABASE_URL` | SQLAlchemy connection string. | SQLite database in `data/pharma.db` |
| `REDIS_URL` | Redis connection URL. When omitted, an in-memory `fakeredis` instance is used. | _None_ |
| `NEAR_EXPIRY_DAYS` | Number of days before expiry to flag a batch as near expiry. | `30` |
| `NEAR_EXPIRY_CHECK_INTERVAL_SECONDS` | Interval between periodic near-expiry checks. | `14400` (4 hours) |
| `IMAGE_STORAGE_DIR` | Directory to store uploaded images. | `storage/images` |

## API Overview

- `GET /health` – Service health check.
- `GET /medicines` – List medicines with optional `search`, `category`, and `availability` filters. Caching enabled.
- `POST /medicines` – Create a new medicine.
- `GET /medicines/{medicine_id}` – Retrieve a single medicine with batch details.
- `PUT /medicines/{medicine_id}` – Update medicine attributes.
- `DELETE /medicines/{medicine_id}` – Remove a medicine and its batches.
- `POST /medicines/{medicine_id}/image` – Upload or replace the image for a medicine.
- `POST /medicines/{medicine_id}/batches` – Create a batch for a medicine.
- `GET /medicines/{medicine_id}/batches` – List batches tied to a medicine.
- `PUT /batches/{batch_id}` – Update batch metadata.
- `DELETE /batches/{batch_id}` – Delete a batch.
- `POST /batches/{batch_id}/adjust-stock` – Increase or decrease batch stock.

Responses include computed `total_stock`, `is_low_stock`, and `has_near_expiry_batches` flags to support pharmacy consumption scenarios.

## Testing

You can leverage FastAPI's interactive docs or issue HTTP requests with `curl`/Postman to exercise the endpoints. Automated tests can be added under a `tests/` directory as needed.
