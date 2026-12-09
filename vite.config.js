import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Same-origin proxy to the Spring Boot service, so the browser needs no CORS setup.
// Override the target with VITE_API_PROXY_TARGET if the backend runs elsewhere.
const target = process.env.VITE_API_PROXY_TARGET || 'http://localhost:8080';
// The browser's Origin header is dropped: through the proxy the call is same-origin, and the
// backend's CORS list would otherwise reject POST/PUT from this dev port with 403.
const proxy = {
  '/api': {
    target,
    changeOrigin: true,
    configure: p => p.on('proxyReq', req => req.removeHeader('origin')),
  },
};

export default defineConfig({
  plugins: [react()],
  server: { port: 5181, strictPort: true, proxy },
  preview: { proxy },
});
