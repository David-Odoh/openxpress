import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createPool } from '../src/client.ts';
import { createTestDatabase, type TestDatabase } from '../src/testing/index.ts';

let testDb: TestDatabase;
beforeAll(async () => {
  testDb = await createTestDatabase();
});
afterAll(() => testDb.close());

describe('createPool', () => {
  it('survives an idle connection being dropped, and reports it', async () => {
    const errors: Error[] = [];
    const pool = createPool({
      ...testDb.connection,
      applicationName: 'pool-test',
      onError: (error) => errors.push(error),
    });
    try {
      await pool.query('SELECT 1'); // leaves one idle connection in the pool

      // The database ends the idle connection, as it would on a restart.
      await testDb.pool.query(
        "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE application_name = 'pool-test'",
      );
      await expect.poll(() => errors.length).toBe(1);

      // The pool opens a new connection and keeps working.
      const result = await pool.query<{ ok: number }>('SELECT 1 AS ok');
      expect(result.rows).toEqual([{ ok: 1 }]);
    } finally {
      await pool.end();
    }
  });

  it('fails within the connection timeout when the database is unreachable', async () => {
    const pool = createPool({
      ...testDb.connection,
      host: '10.255.255.1', // non-routable: connecting hangs rather than being refused
      applicationName: 'pool-test',
      connectionTimeoutMillis: 300,
    });
    try {
      const started = Date.now();
      await expect(pool.query('SELECT 1')).rejects.toThrow();
      expect(Date.now() - started).toBeLessThan(5_000);
    } finally {
      await pool.end();
    }
  });
});
