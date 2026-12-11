// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

export const PRODUCTION_SITE = 'https://khiemisme.com';

// Production is the custom domain root (public/CNAME). Cloudflare Pages preview
// builds set CF_PAGES_URL automatically, so canonical URLs point at the preview
// and Base.astro marks every page noindex. PUBLIC_SITE_URL overrides both.
export default defineConfig({
  site: process.env.PUBLIC_SITE_URL ?? process.env.CF_PAGES_URL ?? PRODUCTION_SITE,
  output: 'static',
  integrations: [mdx()],
});
