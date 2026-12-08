// The real readiness check against a PostgreSQL test database (needs Docker).
import { createTestDatabase, type TestDatabase } from '@openxpress/db/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { App } from '../src/app.ts';
import { pingDatabase } from '../src/database.ts';
import { buildTestApp } from './helpers.ts';

let testDb: TestDatabase;
let app: App;
beforeAll(async () => {
  testDb = await createTestDatabase();
  app = await buildTestApp({ checkReady: () => pingDatabase(testDb.db) });
});
afterAll(async () => {
  await app.close();
  await testDb.close();
});

describe('readiness with a real database', () => {
  it('is ready while the database answers', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/health/ready' });
    expect(res.statusCode).toBe(200);
  });

  it('is not ready once the database connection is gone', async () => {
    await testDb.pool.end();
    const res = await app.inject({ method: 'GET', url: '/api/health/ready' });
    expect(res.statusCode).toBe(503);
  });
});
