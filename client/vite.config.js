// Vite settings: React + Tailwind plugins, and the development server on port 5173.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // In development, /api calls are forwarded to the Express server
    proxy: { '/api': 'http://localhost:5000' },
  },
});
