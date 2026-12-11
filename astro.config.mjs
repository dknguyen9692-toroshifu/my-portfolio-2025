// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

// Static site served from the custom domain root (public/CNAME).
// PUBLIC_SITE_URL lets the preview build use its own origin for canonical/OG URLs.
export default defineConfig({
  site: process.env.PUBLIC_SITE_URL ?? 'https://khiemisme.com',
  output: 'static',
  integrations: [mdx()],
});
