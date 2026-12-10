import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    testTimeout: 30_000,
    // Test files share one template database, so they run one after another.
    fileParallelism: false,
  },
});
