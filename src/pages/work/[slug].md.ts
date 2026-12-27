import type { APIRoute, InferGetStaticPropsType } from 'astro';
import { getStops, getWork } from '../../lib/content';
import { bodyToMarkdown } from '../../lib/markdown';

// Each case study as plain Markdown, for AI agents (linked from the page's <head> and from /llms.txt).
export async function getStaticPaths() {
  await getStops();
  return (await getWork()).map((entry) => ({ params: { slug: entry.data.slug }, props: { entry } }));
}

export const GET: APIRoute<InferGetStaticPropsType<typeof getStaticPaths>> = ({ props, site }) => {
  const { entry } = props;
  const d = entry.data;
  const url = (path: string) => new URL(path, site).href;
  const head = [
    `# ${d.title}`,
    `> ${d.description ?? d.summary}`,
    ...(d.description && !d.soon && !d.description.includes(d.summary.replace(/\.$/, '')) ? [d.summary] : []),
    [`- Designer: Khiem Nguyen, ${d.role} (in the role ${d.tenure})`, ...(d.year === d.tenure ? [] : [`- Project year: ${d.year}`]), `- Focus: ${d.focus}`, `- Web page: ${url(`/work/${d.slug}/`)}`, `- All projects: ${url('/llms.txt')}`].join('\n'),
    ...(d.hero ? [`![${d.hero.alt}](${url(d.hero.src)})`] : []),
  ];
  const body = [...head, bodyToMarkdown(entry.body ?? '', d, { url })].join('\n\n');
  return new Response(`${body}\n`, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
};
