/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Only VITE_-prefixed variables are ever exposed to client code (Vite default).
// This app needs none; do not add secrets to any env file.
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0', // inside the container; compose publishes it on 127.0.0.1 only
    port: 5173,
    strictPort: true,
    watch: {
      // Docker Desktop bind mounts usually deliver file events; enable polling if HMR misses edits.
      usePolling: process.env.DEV_POLLING === '1',
      interval: 300,
    },
  },
  build: {
    target: 'es2022',
    sourcemap: false, // do not ship source maps to users
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/three')) return 'three';
          if (id.includes('node_modules/react')) return 'react';
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
