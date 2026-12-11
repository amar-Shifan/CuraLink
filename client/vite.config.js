import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development the client talks to the API through this proxy, so the browser
// sees a single origin and the refresh-token cookie works without CORS tricks.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:5000',
      '/uploads': 'http://localhost:5000',
    },
  },
});
