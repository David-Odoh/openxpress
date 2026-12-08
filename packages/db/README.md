# @openxpress/db

Drizzle schema (one file per business area) and reviewed SQL migrations for PostgreSQL.

**Server only:** import this package from `apps/api` only, never from `apps/web`, `apps/rider` or `packages/contracts`.

## Changing the schema

1. Edit or add a file in `src/schema/` (one per business area, re-exported from `src/schema/index.ts`).
2. Generate the migration: `pnpm --filter @openxpress/db db:generate --name <short_change_name>`.
3. **Review the SQL** in `migrations/` and commit it with the schema change. The PR review covers the SQL, not only the TypeScript.
4. For anything Drizzle can't express (partial unique indexes with complex conditions, data fixes, triggers), write it yourself: `pnpm --filter @openxpress/db db:generate --custom --name <name>` creates an empty migration to fill in.

Rules:

- Migrations only move forward. Never edit a migration that has been merged; add a new one.
- Never use `drizzle-kit push`. Every change goes through a reviewed migration.
- CI runs `pnpm --filter @openxpress/db db:check`, which fails if the schema has changes that no committed migration covers.

## Applying migrations

`pnpm --filter @openxpress/api db:migrate` applies pending migrations using the API's database settings. Docker Compose runs it as the one-shot `migrate` service before the API and worker start. Applied migrations are recorded in `drizzle.__drizzle_migrations`, and running it again does nothing.

## Conventions

- TypeScript names are camelCase, and columns are snake_case (`casing: 'snake_case'` in both drizzle-kit and the client).
- Times are `timestamp with time zone`. Keys are UUIDs.
- Limits from scope §12.5 are enforced with unique constraints and partial unique indexes (tech-stack §4.3).

## Tests with a real database

Tests use [Testcontainers](https://testcontainers.com/) and need **Docker running**.

- A project's `vitest.config.ts` adds `globalSetup: ['@openxpress/db/testing/global-setup']`. That setup starts one `postgres:18.7-trixie` container per test run and migrates a template database.
- Each test file calls `createTestDatabase()` from `@openxpress/db/testing`, which copies the template into its own database, and `close()` drops it afterwards.

```ts
import { createTestDatabase, type TestDatabase } from '@openxpress/db/testing';

let testDb: TestDatabase;
beforeAll(async () => {
  testDb = await createTestDatabase();
});
afterAll(() => testDb.close());
```
