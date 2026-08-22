import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// JARVIS runs as a desktop-first immersive client.
// The dev server is exposed through a proxied preview host, so we accept any host
// and point the HMR socket at the public TLS port.
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    allowedHosts: true,
    hmr: { clientPort: 443, protocol: 'wss' },
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    allowedHosts: true,
  },
  build: {
    target: 'es2020',
    cssTarget: 'chrome100',
  },
});
