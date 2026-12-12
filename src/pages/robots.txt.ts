import type { APIRoute } from 'astro';

// Production allows everything and points at the sitemap; any other host (previews) is off-limits.
export const GET: APIRoute = ({ site }) => {
  const production = site?.hostname === 'khiemisme.com';
  const body = production
    ? `User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap.xml', site)}\n`
    : 'User-agent: *\nDisallow: /\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
