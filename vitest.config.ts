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
      include: ['src/**/*.{ts,tsx}', 'api/**/*.ts'],
      exclude: ['**/*.test.*', '**/*.spec.*', 'src/test/**', '**/*.d.ts', 'src/types/**', 'src/types.ts', 'src/main.tsx'],
      thresholds: {
        statements: 83,
        branches: 78,
        functions: 82,
        lines: 86,
        'src/domain/**/*.ts': { statements: 90, branches: 90, functions: 95, lines: 95, perFile: true },
        'src/contracts/ai.ts': { statements: 100, branches: 100, functions: 100, lines: 100 },
        'src/services/http.ts': { statements: 95, branches: 90, functions: 95, lines: 95 },
        'api/_lib/gemini.ts': { statements: 95, branches: 90, functions: 95, lines: 95 },
        'src/components/ui/peak-chart-motion.ts': { statements: 95, branches: 85, functions: 95, lines: 95 },
      },
    },
  },
})
