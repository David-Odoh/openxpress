// Database errors must not leak query parameter values into the logs.
import { createTestDatabase, type TestDatabase } from '@openxpress/db/testing';
import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { loadConfig } from '../../src/config.ts';
import { createLogger } from '../../src/logging/logger.ts';

let testDb: TestDatabase;
beforeAll(async () => {
  testDb = await createTestDatabase();
});
afterAll(() => testDb.close());

describe('query error logs', () => {
  it('hide the parameter values that Drizzle puts in the error message', async () => {
    const lines: string[] = [];
    const log = createLogger(loadConfig({ LOG_LEVEL: 'info' }), {
      name: 'test',
      destination: { write: (line: string) => lines.push(line) },
    });

    const phone = '+2348000000000';
    const error = await testDb.db
      .execute(sql`SELECT * FROM missing_table WHERE phone = ${phone}`)
      .catch((err: unknown) => err);
    expect(String(error)).toContain(phone); // Drizzle's raw message does include it

    log.error({ err: error }, 'query failed');
    expect(lines.join('')).not.toContain(phone);
    expect(lines.join('')).toContain('params: [REDACTED]');
  });
});
