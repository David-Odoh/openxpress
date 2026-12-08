import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { runMigrations } from '../src/migrate.ts';
import { createTestDatabase, type TestDatabase } from '../src/testing/index.ts';

let testDb: TestDatabase;
beforeAll(async () => {
  testDb = await createTestDatabase();
});
afterAll(() => testDb.close());

async function appliedMigrations(): Promise<number> {
  const result = await testDb.db.execute<{ count: string }>(
    sql`SELECT count(*)::text AS count FROM drizzle.__drizzle_migrations`,
  );
  return Number(result.rows[0]?.count);
}

describe('migrations', () => {
  it('are already applied to every test database', async () => {
    expect(await appliedMigrations()).toBeGreaterThanOrEqual(1);
  });

  it('can run again without changing anything', async () => {
    const before = await appliedMigrations();
    await runMigrations(testDb.db);
    expect(await appliedMigrations()).toBe(before);
  });
});
