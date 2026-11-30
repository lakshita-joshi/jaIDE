import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true
        // NOTE: The proxy must not buffer Server-Sent Events (SSE on /api/check/stream)
        // so real-time problems stream instantly to the browser client.
      }
    }
  }
});
