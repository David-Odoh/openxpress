// API process entry point.
import { buildApp } from './app.ts';
import { loadConfig } from './config.ts';
import { connectDatabase, pingDatabase } from './database.ts';
import { createLogger } from './logging/logger.ts';

const config = loadConfig();
const db = connectDatabase(config, 'openxpress-api', createLogger(config, { name: 'api' }));
const app = await buildApp(config, { checkReady: () => pingDatabase(db) });
app.addHook('onClose', () => db.$client.end());

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    app.log.info({ signal }, 'shutting down');
    app.close().then(
      () => process.exit(0),
      (error: unknown) => {
        app.log.error({ err: error }, 'shutdown failed');
        process.exit(1);
      },
    );
  });
}

try {
  await app.listen({ host: config.host, port: config.port });
} catch (error) {
  app.log.fatal({ err: error }, 'failed to start');
  process.exit(1);
}
