import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      pwaAssets: {
        disabled: true,
      },
      manifest: {
        name: 'Neo Brew Timer',
        short_name: 'Neo Brew',
        description: "An unofficial timer for the ten-pour Neo Brew recipe",
        theme_color: '#f2eadf',
        background_color: '#f2eadf',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        // Include the lazy Cup3D/three.js chunk in the initial download so
        // even the first offline brew can finish in 3D. Execution stays lazy.
        globPatterns: ['**/*.{js,css,html,png,wav,svg,woff2}'],
      },
    }),
  ],
  publicDir: 'public',
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test-setup.ts',
  },
});
