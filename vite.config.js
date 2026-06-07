import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  publicDir: 'images',
  server: {
    host: '0.0.0.0',
    port: 3000,
    open: false,
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
});
