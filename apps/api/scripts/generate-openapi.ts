// Writes the OpenAPI document to apps/api/openapi.json, for the API client (task 1.11)
// and for reviewing API changes in diffs.
import { writeFileSync } from 'node:fs';

import { buildApp } from '../src/app.ts';
import { loadConfig } from '../src/config.ts';

const outFile = new URL('../openapi.json', import.meta.url);

// Only the route schemas matter here, so no database is needed.
const app = await buildApp(loadConfig({ NODE_ENV: 'development', LOG_LEVEL: 'silent' }), {
  checkReady: () => Promise.resolve(),
});
await app.ready();
writeFileSync(outFile, `${JSON.stringify(app.swagger(), null, 2)}\n`);
await app.close();
process.stdout.write(`wrote ${outFile.pathname}\n`);
