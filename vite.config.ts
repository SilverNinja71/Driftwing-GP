import { defineConfig } from 'vite';

// Static build: relative paths so dist/ runs from any folder or host.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    chunkSizeWarningLimit: 2500,
  },
  server: { host: true },
});
