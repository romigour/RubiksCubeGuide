import { defineConfig } from 'vitest/config';

// Contrôle du site construit, à part des tests du code : npm run test:build
export default defineConfig({ test: { globals: true, include: ['tests/build.test.ts'] } });
