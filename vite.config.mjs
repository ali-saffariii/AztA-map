import { defineConfig } from 'vite';
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [{
    name: 'csp-test-eval',
    // فقط build تست: تست‌های مرورگر از eval استفاده می‌کنند؛ build تولید CSP سخت‌گیرانه دارد.
    transformIndexHtml: (html) => mode === 'test' ? html.replace("script-src 'self'", "script-src 'self' 'unsafe-eval'") : html
  }],
  build: { target: 'es2020', chunkSizeWarningLimit: 1100,
    rollupOptions: { output: { manualChunks: { maplibre: ['maplibre-gl'] } } } }
}));
