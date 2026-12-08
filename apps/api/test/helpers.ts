import { buildApp, type BuildAppOptions } from '../src/app.ts';
import { loadConfig } from '../src/config.ts';

export function buildTestApp(options: Partial<BuildAppOptions> = {}) {
  return buildApp(loadConfig({ NODE_ENV: 'test', LOG_LEVEL: 'silent' }), {
    checkReady: () => Promise.resolve(),
    ...options,
  });
}
