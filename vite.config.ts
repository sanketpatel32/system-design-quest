import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { lessonAssets } from './scripts/lesson-assets.ts'

export default defineConfig({
  plugins: [react(), tailwindcss(), lessonAssets()],
  // Resolve the worker's WASM file relative to the library, outside Vite's dependency cache.
  optimizeDeps: { exclude: ['@sqlite.org/sqlite-wasm'] },
  worker: { format: 'es' },
  server: {
    host: '0.0.0.0',
    port: 43123,
    // Start transforming the shell while the browser reads the course index.
    warmup: { clientFiles: ['./src/main.tsx', './src/App.tsx', './src/components/home/Today.tsx'] },
  },
  preview: {
    host: '0.0.0.0',
    port: 43123,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
  },
})
