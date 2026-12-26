import { defineConfig } from 'vitest/config'
import { resolve } from 'path'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  test: {
    environment: 'node',
    testTimeout: 30_000,
    coverage: {
      provider: 'v8',
      include: ['app/engine/**', 'app/stores/**', 'app/utils/**'],
      // pictures and sound are checked by looking and listening
      exclude: ['app/utils/casinoAudio.ts', 'app/utils/*Art.ts', 'app/utils/version.ts'],
      thresholds: { statements: 85, branches: 75, functions: 85, lines: 85 }
    }
  },
  resolve: {
    alias: {
      '~': resolve(import.meta.dirname, 'app')
    }
  }
})
