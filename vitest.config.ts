import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Kept separate from vite.config.mjs so the dev/build config stays untouched.
// The React plugin is required here because the source uses the automatic JSX
// runtime (tsconfig jsx: "react-jsx"); without it Vitest would not inject the
// react/jsx-runtime import when transforming .tsx test/source files.
export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    css: false,
    restoreMocks: true,
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: ['src/components/fund-search/**', 'src/components/FundSearch.tsx'],
    },
  },
});
