import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Content-Security-Policy is injected only into the production build.
 * The dev server needs an inline React Refresh preamble, which a strict
 * `script-src 'self'` would block. E2E tests run against the production
 * build (vite preview), so the CSP is exercised there.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ');

function cspPlugin(): Plugin {
  return {
    name: 'g495-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        '<!-- CSP -->',
        `<meta http-equiv="Content-Security-Policy" content="${CSP}" />`,
      );
    },
  };
}

export default defineConfig({
  // GitHub Pages serves the app from /<repo>/; the deploy workflow sets PAGES_BASE.
  // Local dev, preview and the E2E suite keep the default root path.
  base: process.env.PAGES_BASE ?? '/',
  plugins: [react(), cspPlugin()],
  build: {
    sourcemap: false,
    assetsInlineLimit: 0,
    target: 'es2022',
  },
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
});
