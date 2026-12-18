import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const api = env.VITE_DEV_API_PROXY || 'http://localhost:4000';
  return {
    // Served under /admin/ in production (see docs/DEPLOYMENT.md). Change with VITE_BASE.
    base: env.VITE_BASE || '/admin/',
    plugins: [react()],
    server: { port: 5174, proxy: { '/api': api, '/uploads': api } },
    preview: { port: 5174, proxy: { '/api': api, '/uploads': api } },
  };
});
