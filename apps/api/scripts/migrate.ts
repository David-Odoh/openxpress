// Applies pending database migrations, then exits. Runs before the API and worker start
// (the `migrate` service in Docker Compose, and each upgrade).
import { runMigrations } from '@openxpress/db';

import { loadConfig } from '../src/config.ts';
import { connectDatabase } from '../src/database.ts';
import { createLogger } from '../src/logging/logger.ts';

const config = loadConfig();
const log = createLogger(config, { name: 'migrate' });
const db = connectDatabase(config, 'openxpress-migrate', log);

try {
  log.info('applying migrations');
  await runMigrations(db);
  log.info('migrations applied');
} catch (error) {
  log.fatal({ err: error }, 'migrations failed');
  process.exitCode = 1;
} finally {
  await db.$client.end();
}
