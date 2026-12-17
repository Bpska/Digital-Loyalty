import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

const apiTarget = process.env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:4000';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5174,
    proxy: {
      '/uploads': { target: apiTarget, changeOrigin: true },
      '/api/v1': {
        target: apiTarget,
        changeOrigin: true,
      },
    },
  },
});
