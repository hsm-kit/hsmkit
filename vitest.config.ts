import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

export default defineConfig({
  resolve: {
    alias: { '@hsmkit/crypto-tools': resolve('packages/crypto-tools/src/index.ts') },
  },
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    coverage: {
      reporter: ['text', 'json', 'html'],
      include: ['src/utils/**/*.{ts,tsx}', 'src/hooks/**/*.{ts,tsx}'],
    },
  },
})
