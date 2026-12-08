import { buildApp } from '../src/app.ts';
import { loadConfig } from '../src/config.ts';

export function buildTestApp() {
  return buildApp(loadConfig({ NODE_ENV: 'test', LOG_LEVEL: 'silent' }));
}
