import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

// Standalone test config. Kept separate from vite.config.ts so the app build
// config (and its AutoImport plugin) is untouched.
export default defineConfig({
  plugins: [react()],
  define: {
    __BASE_PATH__: JSON.stringify('/'),
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    restoreMocks: true,
    pool: 'threads',
  },
});
