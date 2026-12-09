import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Same-origin proxy to the Spring Boot service, so the browser needs no CORS setup.
// Override the target with VITE_API_PROXY_TARGET if the backend runs elsewhere.
const target = process.env.VITE_API_PROXY_TARGET || 'http://localhost:8080';
const proxy = { '/api': { target, changeOrigin: true } };

export default defineConfig({
  plugins: [react()],
  server: { port: 5181, strictPort: true, proxy },
  preview: { proxy },
});
