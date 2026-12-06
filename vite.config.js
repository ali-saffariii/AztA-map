import { defineConfig } from 'vite';

// base نسبی تا روی GitHub Pages (زیرمسیر /repo-name/) هم کار کند
export default defineConfig({
  base: './',
  build: { target: 'es2020', sourcemap: false }
});
