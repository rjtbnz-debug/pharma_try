# Pharma Try Data Platform

This repository contains the initial Prisma configuration for the Pharma Try platform, including database schema, migrations, and seed data for local development.

## Getting Started

1. Install dependencies:

   ```bash
yarn install
```

2. Create an `.env` file by copying the example configuration and updating the `DATABASE_URL` if necessary:

   ```bash
cp .env.example .env
```

3. Apply the database schema and run the migrations:

   ```bash
yarn prisma migrate dev
```

4. Seed the database with baseline data:

   ```bash
yarn seed
```

After seeding, you can inspect the data using Prisma Studio:

```bash
yarn prisma:studio
```

The seed script provisions the following records for testing:

- A baseline super administrator account (`admin@pharma-try.com`).
- A sample pharmacy with an associated profile.
- Sample medicines and inventory batches.
