/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import path from 'path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The SPA calls the API same-origin at /api (cookie sessions). In production
// vercel.json rewrites /api/* to the backend; locally, Vite proxies it.
const apiProxy = {
  '/api': { target: process.env.VITE_DEV_API_TARGET || 'http://localhost:3000', changeOrigin: false },
};

export default defineConfig({
  plugins: [react(),    tailwindcss() ],
  server: { proxy: apiProxy },
  preview: { proxy: apiProxy },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  // Add these new configurations
  build: {
    outDir: 'dist', // Explicitly set build directory
    rollupOptions: {
      output: {
        // Split large/independent vendor groups out of the main bundle so the
        // core pages (catalog, dashboard) ship less JS up front.
        manualChunks: {
          react: ['react', 'react-dom', 'react-router', 'react-router-dom'],
          motion: ['framer-motion'],
          query: ['@tanstack/react-query'],
        },
      },
    },
  },
  base: '/', // Ensure base path is set correctly
  // Unit tests only; the browser tests in e2e/ run with Playwright (npm run e2e).
  test: { exclude: ['**/node_modules/**', 'dist/**', 'e2e/**', 'video/**'] },
});
