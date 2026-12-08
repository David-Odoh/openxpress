import { defineProject } from 'vitest/config';

export default defineProject({
  test: {
    // One PostgreSQL container per test run, for tests that use @openxpress/db/testing.
    globalSetup: ['@openxpress/db/testing/global-setup'],
    hookTimeout: 120_000,
  },
});
