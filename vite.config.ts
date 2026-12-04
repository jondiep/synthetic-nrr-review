import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/work/nrr/',
  plugins: [react()],
  build: {
    target: 'es2020',
  },
});
