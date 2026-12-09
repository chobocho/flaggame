import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: { port: 5173 },
  build: {
    // The release is ONE self-contained index.html (scripts/inline.mjs), so
    // every imported image / sound must become a base64 data URI instead of
    // a separate file — whatever its size.
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['test/**/*.test.ts'],
  },
});
