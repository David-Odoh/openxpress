import { defineProject } from 'vitest/config';

export default defineProject({
  test: {
    globalSetup: ['./src/testing/global-setup.ts'],
    // Starting the container can take a while on the first run (image download).
    hookTimeout: 120_000,
  },
});
