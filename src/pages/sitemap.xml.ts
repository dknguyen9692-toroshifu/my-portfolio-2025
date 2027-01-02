import type { APIRoute } from 'astro';
import { getShort, getWork } from '../lib/content';

// Every indexable page: the line, the Index, and each case study.
export const GET: APIRoute = async ({ site }) => {
  const paths = ['/', '/index/', ...(await getWork()).map((w) => `/work/${w.data.slug}/`), ...(await getShort()).map((s) => `/work/${s.data.slug}/short/`)];
  const urls = paths.map((p) => `  <url><loc>${new URL(p, site)}</loc></url>`).join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
