import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const api = env.VITE_DEV_API_PROXY || 'http://localhost:4000';
  return {
    plugins: [react()],
    server: { port: 5173, proxy: { '/api': api, '/uploads': api } },
    preview: { port: 5173, proxy: { '/api': api, '/uploads': api } },
    build: {
      chunkSizeWarningLimit: 1000,
      rollupOptions: {
        output: {
          manualChunks: {
            three: ['three', '@react-three/fiber', '@react-three/drei'],
            map: ['leaflet', 'react-leaflet'],
            vendor: ['react', 'react-dom', 'react-router-dom', 'framer-motion'],
          },
        },
      },
    },
  };
});
