# pharma_try

## Backend

A TypeScript Express server is available in the `backend/` directory with Prisma for PostgreSQL and Redis integration.

### Prerequisites

- Node.js 18+
- Yarn (v1 or v3)
- Docker (for Postgres and Redis services)

### Getting Started

1. Install dependencies:
   ```bash
   cd backend
   yarn install
   ```
2. Start infrastructure services:
   ```bash
   docker-compose up -d
   ```
3. Run the development server:
   ```bash
   yarn dev
   ```

The server listens on the port defined in `.env.development` (defaults to `4000`).

### Environment

Environment configurations live in `.env.*` files inside `backend/`. Update the `DATABASE_URL` and `REDIS_URL` values if your Docker ports differ from the defaults.

### Available Scripts

- `yarn dev` – Start the development server with live reload
- `yarn build` – Compile TypeScript to JavaScript
- `yarn start` – Run the compiled server
- `yarn lint` / `yarn lint:fix` – Lint the codebase
- `yarn test` – Execute the Vitest test suite
- `yarn migrate` – Apply Prisma migrations to the database
- `yarn prisma:generate` – Regenerate Prisma Client

### Health Check

A health check endpoint is available at:

```
GET http://localhost:4000/api/health
```

It verifies application readiness along with connectivity to PostgreSQL and Redis.
