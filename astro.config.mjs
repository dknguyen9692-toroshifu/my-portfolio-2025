// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

export const PRODUCTION_SITE = 'https://khiemisme.com';

// Vite wraps dynamic imports in a preload helper (≈0.8 KB on every case page). The only one, the
// deck's slide list, has nothing to preload, so the helper just runs the import.
/** @type {import('vite').Plugin} */
const plainImport = {
  name: 'plain-dynamic-import',
  enforce: 'pre',
  load: (id) => (id.includes('vite/preload-helper') ? 'export const __vitePreload = (load) => load();' : undefined),
};

// Production is the custom domain root (public/CNAME). Cloudflare Pages preview
// builds set CF_PAGES_URL automatically, so canonical URLs point at the preview
// and Base.astro marks every page noindex. PUBLIC_SITE_URL overrides both.
export default defineConfig({
  site: process.env.PUBLIC_SITE_URL ?? process.env.CF_PAGES_URL ?? PRODUCTION_SITE,
  output: 'static',
  integrations: [mdx()],
  devToolbar: { enabled: false }, // it covers the deck's controls
  vite: { plugins: [plainImport] },
});
