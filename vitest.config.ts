import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'api/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'json-summary'],
      include: [
        'src/utils/**/*.ts',
        'src/services/**/*.ts',
        'src/constants/**/*.ts',
        'src/context/**/*.tsx',
        'src/components/**/*.{ts,tsx}',
        'api/**/*.ts',
      ],
      exclude: ['**/*.test.*', 'src/test/**', 'src/components/ui/peak-chart*.ts*'],
      thresholds: {
        statements: 80,
        branches: 70,
        functions: 75,
        lines: 82,
      },
    },
  },
})
