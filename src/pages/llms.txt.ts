import type { APIRoute } from 'astro';
import { getEntry } from 'astro:content';
import { getStops, getWork } from '../lib/content';

// A guide to the site for AI agents (llmstxt.org): who Khiem is, each project with its result and a
// link to its text version, career, education and links. Made from the same content as the site.
export const GET: APIRoute = async ({ site: base }) => {
  const site = (await getEntry('site', 'site'))!.data;
  const stops = await getStops();
  const work = new Map((await getWork()).map((w) => [w.data.slug, w.data]));
  const url = (path: string) => new URL(path, base).href;
  const start = stops.find((s) => s.type === 'start')!;
  const of = (...types: string[]) => stops.filter((s) => types.includes(s.type));
  const history = (s: (typeof stops)[number]) => `- ${[s.title, s.meta].filter(Boolean).join(' · ')}`;
  const body = [
    `# ${site.name}`,
    `> ${site.jobTitle}. ${site.description}`,
    `${start.headline!.replace(/\*|\.\*?$/g, '')}. ${start.tagline}`,
    site.guide.map((n) => `- ${n}`).join('\n'),
    '## Projects',
    of('door').map((s) => `- [${s.title}](${url(`/work/${s.slug}.md`)}): ${s.meta}. ${work.get(s.slug!)!.description}`).join('\n'),
    '## Career',
    of('door', 'office', 'desk').map(history).join('\n'),
    '## Education',
    of('gate', 'books').map(history).join('\n'),
    '## Contact and links',
    [`- [Website](${url('/')})`, ...of('contact').flatMap((s) => s.links ?? []).map((l) => `- [${l.label.replace(/\s*↗$/, '')}](${url(l.href)})`)].join('\n'),
  ].join('\n\n');
  return new Response(`${body}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
