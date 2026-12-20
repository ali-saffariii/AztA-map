import { defineConfig } from 'vite';

/* آدرس عمومی سایت برای canonical، og:image، robots.txt و sitemap.xml.
   اولویت: SITE_URL (مثلاً دامنه‌ی خودتان) ← آدرس GitHub Pages از GITHUB_REPOSITORY ← خالی (آن‌وقت برچسب‌های مطلق حذف می‌شوند). */
function siteUrl() {
  let s = process.env.SITE_URL || '';
  if (!s && process.env.GITHUB_REPOSITORY) { const [o, r] = process.env.GITHUB_REPOSITORY.split('/'); s = `https://${o}.github.io/${r}`; }
  return s ? s.replace(/\/+$/, '') + '/' : '';
}
const siteMeta = (mode) => ({
  name: 'site-meta',
  transformIndexHtml: (html) => {
    const site = siteUrl();
    if (site) return html.replaceAll('__SITE__', site);
    return html.replace(/<(link|meta)[^>]*data-site[^>]*>/g, '').replaceAll('__SITE__', '');
  },
  generateBundle() {
    const site = siteUrl();
    if (mode === 'test') return;
    const day = new Date().toISOString().slice(0, 10);
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n${site ? `\nSitemap: ${site}sitemap.xml\n` : ''}` });
    if (site) this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source:
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      ['', 'welcome.html'].map((p) => `  <url><loc>${site}${p}</loc><lastmod>${day}</lastmod></url>`).join('\n') + `\n</urlset>\n` });
  }
});
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [siteMeta(mode), {
    name: 'csp-test-eval',
    // فقط build تست: تست‌های مرورگر از eval استفاده می‌کنند؛ build تولید CSP سخت‌گیرانه دارد.
    transformIndexHtml: (html) => mode === 'test' ? html.replace("script-src 'self'", "script-src 'self' 'unsafe-eval'") : html
  }],
  build: { target: 'es2020', chunkSizeWarningLimit: 1100,
    rollupOptions: { output: { manualChunks: { maplibre: ['maplibre-gl'] } } } }
}));
