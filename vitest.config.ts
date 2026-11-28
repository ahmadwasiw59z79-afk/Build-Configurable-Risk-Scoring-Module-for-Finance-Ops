import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    include: ['tests/{unit,schema,integration,privacy,perf}/**/*.test.{ts,tsx}'],
    environment: 'node',
    setupFiles: ['tests/setup.ts'],
    coverage: {
      provider: 'v8',
      enabled: true,
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/validation/generated/**', 'src/main.tsx', 'src/**/*.d.ts'],
      reporter: ['text-summary', 'text', 'json-summary'],
      thresholds: {
        'src/domain/**': { lines: 95, statements: 95, functions: 95, branches: 90 },
        'src/validation/**': { lines: 95, statements: 95, functions: 95, branches: 90 },
      },
    },
  },
});
