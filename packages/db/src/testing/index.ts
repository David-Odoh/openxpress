// Testcontainers helper for PostgreSQL tests. Needs the global setup in the project's
// vitest.config.ts (see global-setup.ts). Typical use in a test file:
//
//   let testDb: TestDatabase;
//   beforeAll(async () => { testDb = await createTestDatabase(); });
//   afterAll(() => testDb.close());
import { randomBytes } from 'node:crypto';

import type pg from 'pg';
import { inject } from 'vitest';

import { createDatabase, createPool, type Database } from '../client.ts';
import { TEMPLATE_DATABASE, type TestServer } from './shared.ts';

export type { TestServer } from './shared.ts';

export interface TestDatabase {
  /** Name of this test's own database, a migrated copy of the template. */
  readonly name: string;
  readonly db: Database;
  readonly pool: pg.Pool;
  /** Connection details, for code under test that opens its own connections. */
  readonly connection: TestServer & { readonly database: string };
  /** Closes the connections and drops the database. */
  close(): Promise<void>;
}

// "source database is being accessed by other users": another test file is copying the
// template at the same moment. Retrying shortly after is enough.
const TEMPLATE_BUSY = '55006';

export async function createTestDatabase(): Promise<TestDatabase> {
  const server = inject('testDatabaseServer');
  const name = `test_${randomBytes(6).toString('hex')}`;

  await withAdmin(server, async (admin) => {
    for (let attempt = 1; ; attempt++) {
      try {
        await admin.query(`CREATE DATABASE ${name} TEMPLATE ${TEMPLATE_DATABASE}`);
        return;
      } catch (error) {
        if ((error as { code?: string }).code !== TEMPLATE_BUSY || attempt >= 20) throw error;
        await new Promise((resolve) => setTimeout(resolve, 50 * attempt));
      }
    }
  });

  const connection = { ...server, database: name };
  const pool = createPool({ ...connection, applicationName: 'test' });

  return {
    name,
    db: createDatabase(pool),
    pool,
    connection,
    async close() {
      // A test may have ended the pool itself, e.g. to simulate a lost connection.
      if (!pool.ended) await pool.end();
      await withAdmin(server, (admin) =>
        admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`),
      );
    },
  };
}

async function withAdmin<T>(server: TestServer, fn: (admin: pg.Pool) => Promise<T>): Promise<T> {
  const admin = createPool({
    ...server,
    database: server.adminDatabase,
    applicationName: 'test-admin',
    max: 1,
  });
  try {
    return await fn(admin);
  } finally {
    await admin.end();
  }
}
