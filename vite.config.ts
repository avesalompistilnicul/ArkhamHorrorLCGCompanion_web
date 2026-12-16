import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // Relative paths, so the build works from any folder (GitHub Pages serves it under /<repo>/).
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['img/*.png', 'img/*.jpg'],
      manifest: {
        name: 'Arkham Aid',
        short_name: 'Arkham Aid',
        description: 'Gameplay aid for Arkham Horror: The Card Game',
        theme_color: '#1e3a30',
        background_color: '#ede4cf',
        display: 'standalone',
        start_url: '.',
        icons: [
          { src: 'img/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'img/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,jpg,webp,svg,mjs,wasm}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        // The rules PDFs are large: cache them when first opened, so they keep working offline.
        runtimeCaching: [{
          urlPattern: /\/pdfs\/.*\.pdf$/,
          handler: 'CacheFirst',
          options: { cacheName: 'rules-pdfs', rangeRequests: true, cacheableResponse: { statuses: [0, 200] } },
        }, {
          // Narration: cached the first time each passage is played.
          urlPattern: /\/audio\/.*\.mp3$/,
          handler: 'CacheFirst',
          options: { cacheName: 'narration', rangeRequests: true, cacheableResponse: { statuses: [0, 200] } },
        }],
      },
    }),
  ],
});
