/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages sirve el sitio en /WardrobeApp/
const base = process.env.BASE_PATH ?? '/WardrobeApp/'

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      pwaAssets: { config: true, overrideManifestIcons: true },
      manifest: {
        name: 'Armario',
        short_name: 'Armario',
        description: 'Inventario de tu clóset y outfits con teoría del color.',
        lang: 'es',
        theme_color: '#F7F3EC',
        background_color: '#F7F3EC',
        display: 'standalone',
        orientation: 'portrait',
        start_url: base,
        scope: base,
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,svg,png}'],
        globIgnores: ['**/apple-splash-*.png', '**/*.wasm'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallback: `${base}index.html`,
        runtimeCaching: [
          {
            // Modelos de remoción de fondo y CLIP: se descargan una vez y quedan en caché
            urlPattern: ({ url }) =>
              url.hostname.endsWith('staticimgly.com') ||
              url.hostname.endsWith('huggingface.co') ||
              url.hostname.endsWith('hf.co') ||
              url.hostname.endsWith('jsdelivr.net'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'modelos-ia',
              expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: ({ url }) => url.pathname.includes('/storage/v1/object/sign/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'prendas',
              expiration: { maxEntries: 500, maxAgeSeconds: 60 * 60 * 24 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  optimizeDeps: { exclude: ['@huggingface/transformers', '@imgly/background-removal'] },
  test: { environment: 'node' },
})
