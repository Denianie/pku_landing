import { defineConfig } from 'vitest/config';
import { fileURLToPath, URL } from 'node:url';

// Long-running statistical simulations live apart from the fast unit suite.
export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  define: { __APP_VERSION__: JSON.stringify('stats') },
  test: {
    include: ['tests/stats/**/*.test.ts'],
    environment: 'node',
    testTimeout: 300_000,
  },
});
