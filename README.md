# Pharma Try Infrastructure Setup

This repository sets up a batteries-included local development environment for the Pharma Try platform. It provides a FastAPI-based backend, Postgres, Redis, and an S3-compatible object store (MinIO) wired together through Docker Compose. Terraform stubs and environment templates are included to streamline promotion to staging and production environments.

## Contents

- **`backend/`** – FastAPI application with basic health checks and an upload endpoint backed by MinIO.
- **`docker-compose.yml`** – Spins up the backend plus Postgres, Redis, and MinIO for local development.
- **`env/`** – Environment variable templates for development, staging, and production.
- **`infra/terraform/`** – Infrastructure-as-code skeleton for cloud deployment.
- **`docs/`** – Additional operational documentation.

## Getting Started

1. **Clone the repository** and move into the project directory.
2. **Copy an environment template** to `.env` for local work:
   ```bash
   cp env/.env.dev.example .env
   ```
3. **Launch the stack**:
   ```bash
   docker compose up --build
   ```

When the containers are healthy you can access:

- Backend API: <http://localhost:8000/docs>
- MinIO console: <http://localhost:9001>
  - Default credentials: `minioadmin` / `minioadmin123`
- Postgres: `localhost:5432` (user: `pharma_admin`, password: `pharma_admin_password`)
- Redis: `localhost:6379`

> The backend exposes `/health` for service status and `/upload` for testing file uploads to MinIO.

## Running Tests and Linting

### Backend (FastAPI)
```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
pytest
```

### Web and Mobile Clients
Stub packages exist under `web/` and `mobile/` to hold place for future units. They include npm scripts so the CI pipeline can be wired now and real tests can be added later.

```bash
cd web && npm install && npm run lint && npm test
cd mobile && npm install && npm run lint && npm test
```

## GitHub Actions CI
A workflow defined in `.github/workflows/ci.yml` runs backend, web, and mobile lint/test suites on push and pull requests. Update the commands in that workflow as the real applications grow.

## Infrastructure-as-Code
Terraform stubs in `infra/terraform/` illustrate how to structure AWS deployment for the backend, database, cache, and object storage. Replace the placeholder resources with the real infrastructure definition before promoting to staging/production.

Refer to [`docs/deployment.md`](docs/deployment.md) for an overview of the deployment pipeline and next steps.
