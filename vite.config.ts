import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  base: './',
  publicDir: 'public',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    strictPort: true, // 如果端口被占用则报错，而不是尝试其他端口
  },
  build: {
    outDir: 'dist/renderer',
    emptyOutDir: true,
  },
});
