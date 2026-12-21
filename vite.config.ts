import preact from '@preact/preset-vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: '/RubiksCubeGuide/',
  plugins: [preact()],
  test: { globals: true, environment: 'node', include: ['tests/**/*.test.{ts,tsx}'] },
});
