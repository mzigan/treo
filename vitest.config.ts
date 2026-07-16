import { defineConfig } from 'vitest/config'

/**
 * Shared test configuration for the whole monorepo.
 *
 * Tests import package sources directly (e.g. `../../packages/core/src`),
 * so code is verified without a prior build (tsup) and failures carry
 * accurate source maps.
 */
export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['packages/**/*.test.ts', 'apps/**/*.test.ts'],
    globals: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: ['packages/*/src/**/*.ts'],
      exclude: ['packages/*/src/**/*.test.ts', 'packages/*/src/index.ts'],
    },
  },
  // In Vitest 2+, esbuild processes TS in jsx mode by default. Switch
  // explicitly to the TS loader to correctly handle enum/namespace and strict
  // TS constructs in the package sources.
  esbuild: {
    loader: 'ts',
  },
})