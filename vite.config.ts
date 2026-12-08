import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // GitHub Pages serves the site from /<repo>/ — the deploy workflow sets BASE_PATH=/revaly/.
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), tailwindcss()],
  server: {
    // When the team's backend runs locally, set VITE_API_PROXY (e.g. http://127.0.0.1:8000)
    // and requests to /api/* are forwarded to it during development.
    proxy: process.env.VITE_API_PROXY
      ? { '/api': { target: process.env.VITE_API_PROXY, changeOrigin: true } }
      : undefined,
  },
});
