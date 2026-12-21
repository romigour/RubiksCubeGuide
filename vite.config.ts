import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';
import { configDefaults, defineConfig } from 'vitest/config';

const YELLOW = '#ffcf0d';

export default defineConfig({
  base: '/RubiksCubeGuide/',
  build: { chunkSizeWarningLimit: 600 }, // Three.js, chargé à part et après l'accueil
  plugins: [
    preact(),
    VitePWA({
      // une nouvelle version attend que l'application soit fermée, pour ne jamais couper une résolution
      registerType: 'prompt',
      injectRegister: 'script',
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'] },
      manifest: {
        name: 'Rubik’s Cube Guide',
        short_name: 'Cube Guide',
        description: 'Apprends à finir ton Rubik’s Cube, un mouvement à la fois.',
        lang: 'fr',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/RubiksCubeGuide/',
        scope: '/RubiksCubeGuide/',
        theme_color: YELLOW,
        background_color: YELLOW,
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.{ts,tsx}'],
    exclude: [...configDefaults.exclude, 'tests/build.test.ts'],
  },
});
