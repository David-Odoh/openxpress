// Opens the API's database connection from its configuration.
import { createDatabase, createPool, type Database } from '@openxpress/db';
import { sql } from 'drizzle-orm';

import type { FastifyBaseLogger } from 'fastify';

import type { Config } from './config.ts';

export function connectDatabase(
  config: Config,
  applicationName: string,
  log: Pick<FastifyBaseLogger, 'warn'>,
): Database {
  const { host, port, name, user, password } = config.database;
  return createDatabase(
    createPool({
      host,
      port,
      database: name,
      user,
      password,
      applicationName,
      onError: (error) => {
        log.warn({ err: error }, 'idle database connection failed');
      },
    }),
  );
}

/** Rejects if the database can't run a trivial query. */
export async function pingDatabase(db: Database): Promise<void> {
  await db.execute(sql`SELECT 1`);
}
