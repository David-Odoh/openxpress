// Worker process entry point. pg-boss is added in task 1.7.
import { loadConfig } from './config.ts';
import { createLogger } from './logging/logger.ts';

const log = createLogger(loadConfig(), { name: 'worker' });
const keepAlive = setInterval(() => undefined, 60_000);

log.info('worker started');

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    log.info({ signal }, 'shutting down');
    clearInterval(keepAlive);
    process.exit(0);
  });
}
