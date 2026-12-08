import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { createTestDatabase } from '../src/testing/index.ts';
import type { TestDatabase } from '../src/testing/index.ts';

async function databaseExists(observer: TestDatabase, name: string): Promise<boolean> {
  const result = await observer.pool.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
  return result.rowCount === 1;
}

describe('createTestDatabase', () => {
  it('gives each caller its own database', async () => {
    const a = await createTestDatabase();
    const b = await createTestDatabase();
    try {
      expect(a.name).not.toBe(b.name);
      await a.db.execute(sql`CREATE TABLE only_in_a (id int)`);
      const result = await b.db.execute(sql`SELECT to_regclass('only_in_a') AS found`);
      expect(result.rows[0]).toEqual({ found: null });
    } finally {
      await a.close();
      await b.close();
    }
  });

  it('drops the database on close', async () => {
    const observer = await createTestDatabase();
    const target = await createTestDatabase();
    try {
      expect(await databaseExists(observer, target.name)).toBe(true);
      await target.close();
      expect(await databaseExists(observer, target.name)).toBe(false);
    } finally {
      await observer.close();
    }
  });
});
