// PostgreSQL connection pool and Drizzle instance.
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import pg from 'pg';

import * as schema from './schema/index.ts';

export interface PoolOptions {
  readonly host: string;
  readonly port: number;
  readonly database: string;
  readonly user: string;
  readonly password?: string | undefined;
  /** Maximum connections in the pool. */
  readonly max?: number;
  /** Shown in pg_stat_activity, e.g. "openxpress-api". */
  readonly applicationName: string;
  /** How long to wait for a new connection before failing. Default 5 seconds. */
  readonly connectionTimeoutMillis?: number;
  /**
   * Called when an idle connection fails, e.g. the database restarted. The pool replaces
   * the connection itself; this is for logging.
   */
  readonly onError?: (error: Error) => void;
}

export function createPool(options: PoolOptions): pg.Pool {
  const pool = new pg.Pool({
    host: options.host,
    port: options.port,
    database: options.database,
    user: options.user,
    password: options.password,
    max: options.max ?? 10,
    application_name: options.applicationName,
    // Without a timeout, a request waits forever when the database can't be reached.
    connectionTimeoutMillis: options.connectionTimeoutMillis ?? 5_000,
  });
  // node-postgres emits 'error' when an idle connection drops. Unhandled, that event
  // crashes the process, so a listener is always attached.
  pool.on('error', (error) => {
    options.onError?.(error);
  });
  return pool;
}

export type Schema = typeof schema;
export type Database = NodePgDatabase<Schema> & { $client: pg.Pool };
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];

export function createDatabase(pool: pg.Pool): Database {
  // TypeScript camelCase names map to snake_case columns.
  return drizzle({ client: pool, schema, casing: 'snake_case' });
}
