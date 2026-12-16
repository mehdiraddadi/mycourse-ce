import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    // En développement, l'API PHP tourne à part : php -S localhost:8000 -t server
    proxy: { '/api': 'http://localhost:8000' },
  },
});
