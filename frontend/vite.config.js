import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { mobilePreviewPlugin } from './scripts/mobile-preview-plugin.mjs';

export default defineConfig({
  base: '/',
  plugins: [react(), mobilePreviewPlugin()],
  resolve: {
    alias: [
      { find: '@/components', replacement: path.resolve(__dirname, './src/shared/components') },
      { find: '@/store', replacement: path.resolve(__dirname, './src/shared/store') },
      { find: '@/hooks', replacement: path.resolve(__dirname, './src/shared/hooks') },
      { find: '@core', replacement: path.resolve(__dirname, './src/core') },
      { find: '@shared', replacement: path.resolve(__dirname, './src/shared') },
      { find: '@modules', replacement: path.resolve(__dirname, './src/modules') },
      { find: '@features', replacement: path.resolve(__dirname, './src/features') },
      { find: '@', replacement: path.resolve(__dirname, './src') },
    ],
  },
  server: {
    host: true,
    port: 3000,
    hmr: {
      overlay: false,
    },
    watch: {
      ignored: ['**/dist/**', '**/.git/**', '**/node_modules/**', '**/.local/mobile-preview/**', '**/.local/mobile-preview.lock'],
    },
    proxy: {
      '/api': {
        target: process.env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:4000',
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on('error', (err, req, res) => {
            if (err && err.code === 'ECONNREFUSED' && res && res.writeHead && !res.headersSent) {
              res.writeHead(503, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ message: 'Backend API is booting up, please wait a few seconds...' }));
            }
          });
        },
      },
      '/uploads': {
        target: process.env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:4000',
        changeOrigin: true,
      },
    },
  },
  build: {
    // Target modern browsers — smaller, faster output
    target: 'es2020',

    // Warn only when a single chunk exceeds 800KB
    chunkSizeWarningLimit: 800,

    rollupOptions: {
      output: {
        // Let Vite/Rollup manage code splitting defaults
      },
    },

    // Enable minification (default esbuild — very fast)
    minify: 'esbuild',

    // Generate source maps only in development
    sourcemap: false,
  },
});
