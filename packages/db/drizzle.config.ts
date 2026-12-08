// drizzle-kit settings: `pnpm --filter @openxpress/db db:generate --name <change>` writes
// SQL migrations from the schema. No database connection is needed to generate them.
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/schema/index.ts',
  out: './migrations',
  casing: 'snake_case',
  strict: true,
  verbose: true,
});
