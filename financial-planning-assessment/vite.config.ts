import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base './' ensures the built dist/ works both on GitHub Pages
// (/financial-planning-assessment/) and if copied to csxplore.com.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
