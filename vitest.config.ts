import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Every workspace is its own Vitest project; add a vitest.config.ts inside one to customize it.
    projects: ['apps/*', 'packages/*'],
    // Remove once each workspace has tests (Phase 1 tasks 1.4+).
    passWithNoTests: true,
    coverage: {
      provider: 'v8',
      include: ['apps/*/src/**', 'packages/*/src/**'],
    },
  },
});
