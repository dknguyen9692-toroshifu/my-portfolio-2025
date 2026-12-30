import { getEntry } from 'astro:content';
import { getStops } from './content';
import { shareCard } from './share';

// Structured data (schema.org JSON-LD) from the site's own content: Khiem as a Person on the home
// page, and each case study as a CreativeWork by the same Person.

/** "Staff product designer · 2024–26" → its role and years, one entry per stretch in `exact` ("2017–20 & 2021") if given; "present" has no end. */
function tenures(meta = '', exact?: string) {
  const [roleName, metaYears = ''] = meta.split(' · ');
  const years = exact ?? metaYears;
  return years.split(' & ').map((stretch) => {
    const [startDate, end = startDate] = stretch.split('–');
    const endDate = /^\d+$/.test(end) ? (end.length === 2 ? startDate.slice(0, 2) + end : end) : undefined;
    return { roleName, startDate, endDate };
  });
}

export async function personSchema(base: URL) {
  const site = (await getEntry('site', 'site'))!.data;
  const stops = await getStops();
  const jobs = stops.filter((s) => s.type === 'door' || s.type === 'office').flatMap((s) => tenures(s.meta, s.years).map((t) => ({ name: s.title, ...t })));
  const links = stops.flatMap((s) => s.links ?? []).filter((l) => l.href.startsWith('https:'));
  const schools = new Set(stops.filter((s) => s.type === 'gate' || s.type === 'books').map((s) => s.title.replace(/ \(.*\)$/, '')));
  return {
    '@type': 'Person',
    '@id': new URL('/#khiem', base).href,
    name: site.name,
    url: new URL('/', base).href,
    jobTitle: site.jobTitle,
    description: site.description,
    sameAs: links.map((l) => l.href),
    worksFor: jobs.map(({ name, ...role }) => ({ '@type': 'EmployeeRole', ...role, worksFor: { '@type': 'Organization', name } })),
    alumniOf: [...schools].map((name) => ({ '@type': 'CollegeOrUniversity', name })),
  };
}

export async function homeSchema(base: URL) {
  return { '@context': 'https://schema.org', '@type': 'ProfilePage', url: new URL('/', base).href, mainEntity: await personSchema(base) };
}

export async function workSchema(base: URL, d: { title: string; slug: string; summary: string; description?: string }) {
  const site = (await getEntry('site', 'site'))!.data;
  const url = (path: string) => new URL(path, base).href;
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: d.title,
    headline: d.summary,
    description: d.description ?? d.summary,
    url: url(`/work/${d.slug}/`),
    image: url(shareCard(`/og/${d.slug}.jpg`)),
    author: { '@type': 'Person', '@id': url('/#khiem'), name: site.name, url: url('/') },
    encoding: { '@type': 'MediaObject', encodingFormat: 'text/markdown', contentUrl: url(`/work/${d.slug}.md`) },
  };
}
